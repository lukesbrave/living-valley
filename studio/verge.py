"""Instanced verge planting for Blender 4.5. Import is inert.

flowers(x, y, radius, seed) and bush(x, y, radius, seed) each link one
mesh object to the current scene and return it. Dimensions are in metres.
The same handful of reusable meshes can cover an entire village.
"""
import bpy
from mathutils import Vector as V
from math import cos, sin, tau, sqrt
from random import Random

_UP = V((0, 0, 1))
_WILD = ('26432b','3e612b','487538','668338','73923c','89a948','a6be57','c2c96a')
_SHRUBS = (
    ('15362a','234930','285435','466e37','56813d','689040','8fa84e','b4be63'),
    ('1a3620','354e20','426326','5b792d','6e8e39','8fa648','adbf54','ccce6e'),
    ('143c34','27543f','2b6350','447759','568e56','74a26c','8eaf6c','b2c588'),
    ('283320','4a5023','63622b','736d2d','8f873b','bc9e48','d49e4a','ecbe60'))
# petal palette, pollen, count, width, cup, diameter scale
_BLOOMS = {
    'linen': (('fff7d9','fffefa','fff2c6'),'ef9314',11,.17,.08,1.0),
    'gold': (('ffb212','ffcc26','ffe85d'),'813a11',9,.21,.11,1.03),
    'coral': (('ff673f','ff8764','ee5834'),'ffca3d',7,.31,.22,1.19),
    'poppy': (('e32b10','ff4022','f72b12'),'401c24',5,.46,.41,1.22),
    'flax': (('6963d8','888aff','9b9afc'),'ffe987',6,.35,.09,.89),
    'lace': (('fff5d1','fffafa','fff7ed'),'ffce49',6,.32,.17,.7),
}
# Uneven drifts rather than an even mix of all the species in a patch.
_DRIFTS = (
    ('linen','linen','gold','lace'), ('spike','spike','flax','lace'),
    ('poppy','poppy','coral','linen'), ('gold','gold','coral','linen'),
    ('coral','coral','lace','poppy'), ('lace','lace','linen','spike'),
    ('linen','linen','spike','gold'), ('flax','lace','flax','linen'),
    ('spike','spike','linen','coral'), ('gold','gold','linen','poppy'),
    ('coral','coral','linen','gold'), ('poppy','poppy','linen','flax'))

def _dir(a):
    return V((cos(a),sin(a),0))

def _paint(hexcode):
    name='Verge • '+hexcode
    existing=bpy.data.materials.get(name)
    if existing is not None:
        return existing
    m=bpy.data.materials.new(name)
    c=tuple((int(hexcode[k:k+2],16)/255.)**2.2 for k in (0,2,4))+(1,)
    m.diffuse_color=c
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=c
    p.inputs['Roughness'].default_value=.63
    p.inputs['Specular IOR Level'].default_value=.27
    p.inputs['Sheen Weight'].default_value=.045
    return m

class _Patch:
    def __init__(self, seed, palette):
        self.v=[]; self.f=[]; self.paints=[]; self.idx={}
        self.u=Random(12281+seed).uniform
        self.pick=Random(71953+seed).choice
        self.g=palette

    def add(self, verts, faces, colour):
        start=len(self.v)
        self.v.extend(verts)
        index=self.idx.setdefault(colour,len(self.idx))
        for face in faces:
            self.f.append(tuple(start+n for n in face))
            self.paints.append(index)

    def save(self,name):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for c in self.idx:
            me.materials.append(_paint(c))
        me.polygons.foreach_set('material_index',self.paints)
        me.update()
        return me

    def twig(self, a, b, width, c):
        d=b-a
        u=d.orthogonal().normalized()*width
        v=d.normalized().cross(u)
        r=[u, v*.864-u*.5, -v*.864-u*.5]
        self.add([a+x for x in r]+[b+.7*x for x in r],
                 ((0,1,4,3),(1,2,5,4),(2,0,3,5)),c)

    def leaf(self,a,d,w,c):
        # A crimped central vein catches stripes of light at low camera angles.
        side=_UP.cross(d).normalized()
        side.z=self.u(-.52,.52)
        side*=w
        mid=a+d*.46+_UP*w*.41
        self.add([a,mid-side,mid+_UP*w*.5,mid+side,a+d],
                 ((0,1,2),(0,2,3),(1,4,2),(2,4,3)),c)

    def bud(self,p,axis,r,c):
        u=axis.orthogonal().normalized()*r
        v=axis.normalized().cross(u)
        self.add([p+axis,p+u,p+v,p-u,p-v,p-axis],
                 ((0,1,2),(0,2,3),(0,3,4),(0,4,1),
                  (5,2,1),(5,3,2),(5,4,3),(5,1,4)),c)

    def flower(self,p,species):
        u=self.u
        petals,centre,n,w,cup,scale=_BLOOMS[species]
        normal=(_UP*u(.47,1.26)+_dir(u(0,tau))*u(.1,1.09)).normalized()
        radius=u(.033,.053)*scale
        root=normal.orthogonal().normalized()*radius
        second=normal.cross(root)
        # Seven vertices per cupped petal, tapered to the seed head.
        for j in range(n):
            a=(j+u(-.08,.08))*tau/n
            d=root*cos(a)+second*sin(a)
            side=normal.cross(d)*w*u(.9,1.21)
            mid=p+d*.64+normal*radius*cup*.34
            tip=p+d*u(.85,1.03)+normal*radius*(cup+u(-.15,.2))
            lip=normal*radius*.091
            self.add([p,mid-side+lip,mid,mid+side+lip,tip-side*.6,tip+d*.082,tip+side*.6],
                     ((0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3)),self.pick(petals))
        peak=p+normal*radius*.155
        disc=[p+.29*(root*cos(i*tau/7)+second*sin(i*tau/7)) for i in range(7)]
        self.add([peak]+disc,[(0,j+1,(j+1)%7+1) for j in range(7)],centre)
        if species in ['poppy','linen','gold']:
            for k in range(4):
                t=k*1.57
                self.bud(p+normal*.004+.16*(root*sin(t)+second*cos(t)),normal*.003,.003,'ffce55')

    def spire(self,tip,axis):
        # Alternating whorls become smaller and paler towards new growth.
        u=self.u
        h=u(.11,.19)
        self.twig(tip,tip+axis*h,.0027,self.g[4])
        for j in range(9):
            size=.017-.00088*j
            for k in range(3):
                v=_dir(j*1.77+k*tau/3)
                c=self.pick(('6050b4','7863d2','9a85ff','955acb') if j<6 else ('c3adff','9987fd','b69aee'))
                p=tip+axis*h*(j/9)+v*size*.84
                self.bud(p,(axis*.8+v)*size,size*.67,c)
        self.bud(tip+axis*h,axis*.012,.009,'e2c4ff')

    def bloom_drift(self,variant):
        u=self.u
        drift=_DRIFTS[variant]
        for k in range(10):
            bearing=k*2.4
            dist=.435*sqrt((k+u(.05,.93))/10)
            root=_dir(bearing)*dist
            root.z=-.018
            plant=self.pick(drift) if k%3 else drift[0]
            # An understorey of spreading basal leaves hides the stem roots.
            for j in range(35):
                d=_dir(j*2.391+bearing)*u(.05,.213)+_UP*u(.052,.183)
                self.leaf(root+_dir(u(0,tau))*u(0,.08),d,u(.009,.03),self.pick(self.g[:6]))
            for j in range(4+(k%3)):
                ray=_dir(j*2.41+bearing)
                base=root+ray*u(.01,.082)
                height=u(.27,.531)*(1.14-.68*dist)
                kind=plant if j else self.pick(drift)
                if kind=='spike':
                    height*=.96
                if kind=='lace':
                    height*=.78
                direction=ray*u(.037,.162)+_UP*height
                elbow=base+direction*.52+_dir(u(0,tau))*u(.007,.03)
                tip=base+direction
                self.twig(base,elbow,.004,self.g[3])
                self.twig(elbow,tip,.003,self.g[4])
                for z in range(6):
                    pos=base.lerp(elbow,.24+.235*z) if z<4 else elbow.lerp(tip,.14+.22*(z-4))
                    d=_dir(z*2.402+j+bearing)*u(.044,.103)+_UP*u(.021,.096)
                    self.leaf(pos,d,u(.009,.021),self.pick(self.g[1:6]))
                if kind=='spike':
                    self.spire(tip,(tip-elbow).normalized())
                else:
                    self.flower(tip,kind)
                    if kind=='lace':
                        for n in range(2):
                            end=tip+_dir(n*2.52+j)*.046+_UP*u(-.047,.045)
                            self.twig(elbow.lerp(tip,.57),end,.002,self.g[3])
                            self.flower(end,kind)

    def shrub(self,variant):
        u=self.u
        g=self.g
        # Unequal branch lengths and layered sprays break up the outer profile.
        for i in range(42):
            a=i*2.39996+u(-.15,.15)
            rho=sqrt((i+.4)/42)
            top=_dir(a)*(.448*rho*u(.79,1.1))
            top.z=.601*sqrt(1.08-rho*rho)*u(.78,1.22)
            base=_dir(a)*u(.015,.16)-_UP*.025
            fork=base.lerp(top,.48)+_UP*u(-.04,.057)
            self.twig(base,fork,.012,'6c482a')
            for j in range(5):
                end=top+_dir(a+j*2.39996)*u(.042,.112)+_UP*u(-.1,.084)
                self.twig(fork,end,.0058,self.g[1])
                for n in range(11):
                    t=.09+n*.09
                    p=fork.lerp(end,t)
                    ray=_dir(n*2.397+j*1.91+a)
                    d=ray*u(.04,.112)+(end-fork)*.078+_UP*u(-.028,.078)
                    w=u(.014,.031)
                    tone=min(7,max(0,int(u(-1.4,2.3)+t*3.12+end.z*3.76)))
                    self.leaf(p,d,w,g[tone])
                if variant in (1,4) and u(0,1)<.23:
                    # Sparse creamy buds mark the brighter tips of the shrub.
                    for k in range(4):
                        off=_dir(k*1.57)*.013
                        self.bud(end+off+_UP*.014,_UP*.014,.012,self.pick(('fff6ce','fff2b9','fffbed')))

def _instance(kind,x,y,radius,seed):
    rand=Random(seed)
    is_bush=kind=='Woodland'
    idx=rand.randrange(7 if is_bush else len(_DRIFTS))
    name=f'Verge • {kind} {idx:02d}'
    mesh=bpy.data.meshes.get(name)
    if mesh is None:
        if is_bush:
            patch=_Patch(idx+44,_SHRUBS[(0,1,2,0,2,1,3)[idx]])
            patch.shrub(idx)
        else:
            patch=_Patch(idx,_WILD)
            patch.bloom_drift(idx)
        mesh=patch.save(name)
    item=bpy.data.objects.new(name,mesh)
    item.location=(x,y,0)
    item.rotation_euler.z=rand.uniform(0,tau)
    factor=radius/.6
    h=(factor**(.8 if is_bush else .48))*rand.uniform(.84,1.04)
    item.scale=(factor,factor*rand.uniform(.81,1.02),h)
    bpy.context.scene.collection.objects.link(item)
    return item

def flowers(x,y,radius,seed):
    """A linked mixed wildflower drift rooted on z=0."""
    return _instance('Meadow',x,y,radius,seed)

def bush(x,y,radius,seed):
    """A linked leafy shrub rooted on z=0."""
    return _instance('Woodland',x,y,radius,seed)
