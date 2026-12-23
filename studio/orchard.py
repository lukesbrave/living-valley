"""Tiny deciduous trees for Fold. Importing does not touch scene data.

tree(x, y, height, kind, seed) returns a single mesh object rooted on z=0.
Only five mesh templates are built, with independent material overrides per
species and local random streams. No operators, global random or scene setup.
"""
import bpy
from math import cos, sin, pi, sqrt
from random import Random
from mathutils import Vector

_TONES = {
    'amber': ('9c2812','b7360e','ce4a12','e75f12','ed771d','ff9030','ffae49'),
    'gold': ('aa570d','c87a13','d99514','eaae16','f1bf25','ffce48','ffe692'),
    'green': ('305526','416c25','58842b','709632','86a638','a1bb4a','c4d76a'),
    'poplar': ('133b28','205035','2e5c32','3e7135','508139','639045','7da449'),
}
_BARK = ('453327','6a442b','865634')

def _material(species, idx):
    trunk = idx < 3
    name = 'Orchard • '+('bark' if trunk else species)+' %02d'%idx
    known = bpy.data.materials.get(name)
    if known is not None:
        return known
    code = _BARK[idx] if trunk else _TONES[species][idx-3]
    col = tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
    m = bpy.data.materials.new(name)
    m.diffuse_color=col
    m.use_nodes=True
    nt=m.node_tree
    p=nt.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=col
    p.inputs['Roughness'].default_value=.85
    p.inputs['Specular IOR Level'].default_value=.27
    if not trunk:
        tx=nt.nodes.new('ShaderNodeBsdfTranslucent')
        tx.inputs['Color'].default_value=tuple(min(1.,v*1.36) for v in col)
        tx.location=(-320,-300)
        mix=nt.nodes.new('ShaderNodeMixShader')
        mix.inputs[0].default_value=.32
        mix.location=(120,0)
        nt.links.new(p.outputs[0],mix.inputs[1])
        nt.links.new(tx.outputs[0],mix.inputs[2])
        nt.links.new(mix.outputs[0],nt.nodes['Material Output'].inputs[0])
        p.inputs['Emission Color'].default_value=col
        p.inputs['Emission Strength'].default_value=.033
    return m

def _geometry(is_poplar,variant):
    name='Orchard • '+('Spire' if is_poplar else 'Crown')+' %02d'%variant
    known=bpy.data.meshes.get(name)
    if known is not None:
        return known
    rng=Random(1421+variant*53+int(is_poplar)*700);rnd=rng.uniform
    tau=2*pi
    verts=[];faces=[];colors=[]
    def branch(path,radii,n=6):
        """Interpolate a softly wandering, tapering timber branch."""
        first=len(verts)
        normal=Vector((.74,-.2,0))
        for i,p in enumerate(path):
            axis=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
            binormal=axis.cross(normal).normalized()
            normal=binormal.cross(axis).normalized()
            for j in range(n):
                t=tau*j/n
                q=p+(normal*cos(t)+binormal*sin(t))*(radii[i]*rnd(.91,1.09))
                verts.append((q.x,q.y,max(q.z,-.0002)))
            if not i:continue
            base=first+(i-1)*n
            for j in range(n):
                a,b=base+j,base+(j+1)%n
                faces.append((a,b,b+n,a+n))
                colors.append(rng.choice([0,1,1,1,2]))
        faces.append(tuple(range(len(verts)-n,len(verts))))
        colors.append(1)
    def twig(a,b,r,side=1):
        d=b-a
        offset=Vector((-d.y,d.x,0))*side*rnd(.043,.146)
        path=[a,a.lerp(b,.29)-offset*.5-Vector((0,0,.011)),a.lerp(b,.67)+offset,b]
        branch(path,[r,.79*r,.48*r,.12*r],6 if r>.008 else 4)
        return path
    def horizontal(a):return Vector((cos(a),sin(a),0))
    # Exposed roots taper quickly at ground level.
    trunk=[Vector((0,0,.0001))]
    thickness=.017 if is_poplar else .021
    phase=rnd(0,tau)
    for k in range(1,14):
        angle=phase+k*1.12
        t=k/13
        w=.009 if is_poplar else .029
        trunk.append(Vector((w*(sin(angle)*.42+t*.88),w*cos(angle*.63),t*.902)))
    branch(trunk,[.036]+[thickness*(1-.89*(k-1)/12) for k in range(1,14)],10)
    for k in range(6):
        a=k*tau/6+rnd(-.17,.17)
        v=horizontal(a)
        branch([trunk[1],v*.018+Vector((0,0,.024)),v*rnd(.047,.073)],[.013,.016,.0025])
    # Each twig holds small groups of three-dimensional folded leaves. Variations
    # in leaf angle, hue, position and cluster spacing retain negative space.
    def bunch(center,r,axis,count):
        dx=r*rnd(.83,1.22)
        dy=r*rnd(.90,1.15)
        dz=r*(rnd(1.15,1.5) if is_poplar else rnd(.71,1.08))
        hue=rnd(-1.2,.98)
        lobes=[]
        for t in range(7):
            a=t*tau/7+axis
            lobes.append((.586*cos(a),.586*sin(a),rnd(-.44,.53)))
        lobes.append((0,0,.486))
        for j in range(count):
            lx,ly,lz=rng.choice(lobes)
            theta=rnd(0,tau)
            z=rnd(-1,1)
            r0=.668*rng.random()**.35
            radius=sqrt(1-z*z)*r0
            x=center.x+dx*(lx+radius*cos(theta))
            y=center.y+dy*(ly+radius*sin(theta))
            z0=lz+z*r0
            z=center.z+dz*z0
            angle=theta+rnd(-1.22,1.22)
            length=rnd(.012,.025) if not is_poplar else rnd(.009,.019)
            width=length*rnd(.38,.75)
            pitch=rnd(-.5,1.07)
            c,s=cos(angle),sin(angle)
            vx=length*cos(pitch)*c
            vy=length*cos(pitch)*s
            vz=length*sin(pitch)
            wx=-width*s; wy=width*c
            tilt=rnd(-.69,.69)*width
            # The axis is a midrib. Polymer-like creases catch the skylight.
            a=len(verts)
            verts.extend([(x-vx*.54,y-vy*.54,z-vz*.54),(x-wx*.55,y-wy*.55,z-width*.19-tilt),
                          (x+vx*.58,y+vy*.58,z+vz*.58),(x+wx*.55,y+wy*.55,z-width*.19+tilt)])
            faces.extend([(a,a+1,a+2),(a,a+2,a+3)])
            shade=max(0,min(6,int(3+z0*1.45+(z-.55)*1.2+hue+rnd(-1.8,1.81))))
            colors.extend([3+shade,3+shade])
    levels=25 if is_poplar else 19
    for i in range(levels):
        t=i/(levels-1)
        a=phase+i*2.39996+rnd(-.27,.27)
        u=horizontal(a)
        v=horizontal(a+pi/2)
        if is_poplar:
            start=.138+t*.619
            radius=.111*(1-t*.68)*rnd(.88,1.18)
            rise=.104+t*.582+.134
            rad=.063*(1-.417*t)
            per=188
        else:
            start=.215+t*.495
            radius=(.175+.082*sin(pi*t)-.085*t*t)*rnd(.824,1.16)
            rise=.423+.456*t+rnd(-.021,.025)
            rad=.091*(1-.136*t)
            per=174
        index=min(11,int(start/.902*13))
        p=trunk[index].lerp(trunk[index+1],start/.902*13-index)
        b=p+u*radius;b.z=rise
        path=twig(p,b,rnd(.009,.014)*(1-.47*t),1 if i%2 else -1)
        for j,side in enumerate((-1,1,0,0)):
            attach=path[2] if j<3 else path[1]
            q=attach+v*side*rad+rnd(.14,.821)*u*rad
            q.z+=rad*rnd(.51,1.24)
            if j==2:q=b
            if j==3:q+=v*(rad*.26)
            twig(attach,q,.0048,side or 1)
            bunch(q,rad*rnd(.864,1.112),a,per)
    for k in range(4):
        a=k*tau/4
        b=trunk[-1]+horizontal(a)*(.032 if is_poplar else .06)
        twig(trunk[-2],b,.0037)
        bunch(b,.044 if is_poplar else .086,a,218)
    top=max(p[2] for p in verts)
    verts=[(v[0]/top,v[1]/top,v[2]/top) for v in verts]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    for i in range(10):mesh.materials.append(_material('poplar' if is_poplar else 'green',i))
    mesh.polygons.foreach_set('material_index',colors)
    return mesh

def tree(x,y,height,kind,seed):
    """Add a linked, artist-editable miniature tree and return its root object."""
    if kind not in _TONES:raise ValueError('tree kind must be amber, gold, green or poplar')
    if height<=0:raise ValueError('height must be positive')
    rand=Random(seed)
    poplar=kind=='poplar'
    mesh=_geometry(poplar,rand.randrange(2 if poplar else 3))
    obj=bpy.data.objects.new('Orchard • '+kind.capitalize(),mesh)
    obj.location=(x,y,0)
    obj.rotation_euler.z=rand.uniform(0,2*pi)
    spread=rand.uniform(.945,1.065)
    obj.scale=(height*spread,height*rand.uniform(.93,1.08),height)
    for i in range(3,10):
        obj.material_slots[i].link='OBJECT'
        obj.material_slots[i].material=_material(kind,i)
    bpy.context.collection.objects.link(obj)
    return obj
