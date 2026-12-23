"""Six little emblems for the village. Blender 4.5 + cwebp.
Run blender -b --factory-startup --python-exit-code 1 -P studio/trades.py
Optionally append -- ring letter etc. to rebuild just those objects.
"""
from pathlib import Path
import bpy as b
from math import sin, cos, pi, tau, radians
from mathutils import Vector
import shutil, subprocess, sys

root=Path(__file__).resolve().parents[1]
dest=root/'docs/art'
tmp=root/'tmp/docs/trades'
for d in [dest,tmp]:
    d.mkdir(exist_ok=True,parents=True)
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=24
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.render.resolution_x=scene.render.resolution_y=320
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=b.data.worlds.new('Daylight')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.85,.88,1,1)
bg.inputs[1].default_value=.53

def make(name,h,rough=.46,metal=0,power=0):
    m=b.data.materials.new(name)
    c=tuple((int(h[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1,)
    m.diffuse_color=c
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=c
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if power:
        p.inputs['Emission Color'].default_value=c
        p.inputs['Emission Strength'].default_value=power
    return m

navy=make('Midnight leather','252e40',.39)
ink=make('Enamel','10151d',.26)
silver=make('Nickel','d9e3ea',.23,.82)
metal=make('Gunmetal','424753',.29,.44)
glass=make('Optical coating','27446d',.16,.55)
gold=make('Gold leaf','ffb82f',.21,.82)
ivory=make('Ivory','ffefd0')
cream=make('Vellum','ffdfac')
paper=make('Paper','fff6e9')
edge=make('Edge','c39767')
kraft=make('Kraft','ce8648',.83)
tea=make('Parcel paper','e3a365',.75)
red=make('Poppy','df200b',.32)
wax=make('Seal','710308',.38)
rouge=make('Crimson','840d21',.6)
velvet=make('Raspberry velvet','be1447',.73)
pink=make('Rose suede','ff9498',.76)
tang=make('Mandarin','ff742d')
mustard=make('Marigold','ef9c0c')
lagoon=make('Teal','006c71')
jade=make('Sea green','09b0a9')
sand=make('Lead wood','fdcb85')
rose=make('Petal','fa4e76')
white=make('Glint','fffaba',.3,0,2)
led=make('Tally','ff210e',.31,0,1.3)

def add(name,data=None,loc=(0,0,0),parent=None):
    o=b.data.objects.new(name,data)
    scene.collection.objects.link(o)
    o.location=loc
    o.parent=parent
    return o

def finish(o,p,m,parent=None,bevel=0):
    o.parent=parent
    o.location=p
    o.data.materials.append(m)
    if bevel:
        mod=o.modifiers.new('Soft corners','BEVEL')
        mod.width=bevel;mod.segments=6;mod.harden_normals=True
        o.modifiers.new('Polish','WEIGHTED_NORMAL')
    return o

def box(p,size,m,parent=None,w=.025):
    b.ops.mesh.primitive_cube_add(size=1)
    o=b.context.object
    for v in o.data.vertices:
        v.co.x*=size[0];v.co.y*=size[1];v.co.z*=size[2]
    return finish(o,p,m,parent,min(w,min(size)*.49))

def cyl(p,r,h,m,parent=None,axis='z',r2=None,n=48,w=.014):
    b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    o=finish(b.context.object,p,m,parent,min(h*.36,w))
    if axis=='x':o.rotation_euler.y=pi*.5
    if axis=='y':o.rotation_euler.x=pi*.5
    return o

def tor(p,r,w,m,parent=None,axis='z'):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=64,minor_segments=16)
    o=finish(b.context.object,p,m,parent)
    for f in o.data.polygons:f.use_smooth=True
    if axis=='y':o.rotation_euler.x=pi*.5
    if axis=='x':o.rotation_euler.y=pi*.5
    return o

def ball(p,d,m,parent=None):
    b.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=22)
    o=finish(b.context.object,p,m,parent)
    for f in o.data.polygons:f.use_smooth=True
    o.scale=d
    return o

def poly(p,vs,fs,m,parent=None,w=0):
    mesh=b.data.meshes.new(m.name);mesh.from_pydata(vs,[],fs);mesh.update()
    return finish(add(m.name,mesh),p,m,parent,w)

def prism(p,xy,height,m,parent=None,w=.022):
    n=len(xy)
    vs=[(x,y,z) for z in (-height*.5,height*.5) for x,y in xy]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    fs.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    return poly(p,vs,fs,m,parent,w)

def tube(points,w,m,parent=None,curved=False):
    data=b.data.curves.new(m.name,'CURVE');data.dimensions='3D';data.bevel_depth=w;data.bevel_resolution=4;data.use_fill_caps=True
    if curved:
        sp=data.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
        for pt,pos in zip(sp.bezier_points,points):
            pt.co=pos;pt.handle_left_type=pt.handle_right_type='AUTO'
    else:
        sp=data.splines.new('POLY');sp.points.add(len(points)-1)
        for pt,pos in zip(sp.points,points):pt.co=tuple(pos)+(1,)
    return finish(add(m.name,data),(0,0,0),m,parent)

def camera():
    box((-.21,0,.04),(1.76,.82,1.22),navy,w=.18)
    box((-.21,-.415,.055),(1.45,.063,.947),metal,w=.03)
    box((-.21,-.46,.055),(1.376,.065,.866),ink,w=.03)
    for k in range(4):box((-.71,-.514,.247-.13*k),(.39,.053,.054),metal)
    box((-.27,0,-.602),(.84,.59,.16),metal,w=.068)
    box((-1.15,.09,.201),(.32,.58,.462),metal,w=.082)
    box((-1.355,.09,.201),(.163,.632,.53),ink,w=.062)
    for x in (-.776,.268):
        cyl((x,0,.975),.51,.412,ink,axis='y')
        cyl((x,-.218,.975),.477,.058,silver,axis='y')
        tor((x,-.259,.975),.438,.021,metal,axis='y')
        for i in range(5):
            a=pi*.5+i*tau/5
            cyl((x+.271*cos(a),-.251,.975+.271*sin(a)),.116,.025,ink,axis='y')
        cyl((x,-.276,.975),.103,.071,metal,axis='y')
        cyl((x,-.317,.975),.049,.05,silver,axis='y')
    cyl((.754,0,.063),.311,.328,silver,axis='x')
    cyl((1.127,0,.063),.272,.539,metal,axis='x',r2=.541)
    cyl((1.396,0,.063),.566,.124,ink,axis='x')
    cyl((1.457,0,.063),.487,.033,glass,axis='x')
    tor((1.469,0,.063),.47,.029,silver,axis='x')
    cyl((1.476,0,.063),.317,.018,ink,axis='x')
    ball((1.484,0,.063),(.035,.247,.247),glass)
    ball((1.513,-.101,.186),(.012,.061,.061),ivory)
    ball((1.508,-.178,.105),(.01,.028,.028),silver)
    cyl((.177,-.52,.099),.223,.107,silver,axis='y')
    ball((.177,-.574,.099),(.173,.068,.173),led)
    return (5.1,-10,2.89)

def swatches():
    for i,(angle,colors) in enumerate([(-49,['b8106f','ed4279','fe82a2','ffc5cd']),(-14,['e54a10','ff782e','ffb244','ffdc71']),(24,['007575','00b2b0','43dfc3','a2edd7'])]):
        fan=add('Fan',loc=(0,0,.115*i))
        fan.rotation_euler.z=rad(angle)
        box((0,.905,0),(.871,2.696,.12),ivory,fan,.059)
        for j,colour in enumerate(reversed(colors)):
            box((0,.517+j*.47,.069),(.776,.456,.024),make('Ink',colour),fan,.01)
    cyl((0,-.053,.33),.145,.087,gold)
    cyl((0,-.053,.376),.065,.018,edge)
    return (-.59,-4.13,10)

def notebook():
    book=add('Journal')
    book.rotation_euler.z=-.07
    box((0,0,.01),(1.79,2.23,.163),mustard,book,.078)
    box((0,0,.217),(1.73,2.14,.361),ivory,book,.13)
    box((0,0,.41),(1.8,2.23,.166),mustard,book,.081)
    box((-.81,0,.213),(.214,2.216,.549),tang,book,.103)
    box((.163,-1.166,.309),(.183,.388,.058),rose,book,.02)
    box((.68,0,.502),(.078,2.217,.042),tang,book,.021)
    cyl((-.071,.089,.498),.513,.038,ivory,book)
    stroke=[(-.38,.092,.57),(-.156,-.118,.57),(.218,.318,.57)]
    tube(stroke,.078,lagoon,book)
    for u in stroke:ball(u,(.078,)*3,lagoon,book)
    pen=add('Pencil',loc=(.784,-.092,.688))
    pen.rotation_euler.z=-.47
    cyl((0,0,0),.127,1.66,jade,pen,'y',n=8)
    cyl((0,-.983,0),.127,.31,sand,pen,'y',r2=.041,n=8)
    cyl((0,-1.19,0),.045,.121,ink,pen,'y',r2=.002)
    cyl((0,.88,0),.139,.154,silver,pen,'y')
    cyl((0,1.024,0),.124,.154,pink,pen,'y',w=.038)
    return (.77,-4.2,10)

def ring():
    box((0,0,.22),(1.99,1.56,.637),velvet,w=.258)
    box((0,0,.446),(1.967,1.542,.153),gold,w=.073)
    box((0,0,.531),(1.85,1.438,.183),rouge,w=.087)
    for y in [-.302,.302]:
        box((0,y,.584),(1.72,.65,.224),pink,w=.11)
    lid=add('Open box',loc=(0,.682,.49))
    lid.rotation_euler.x=rad(-13)
    box((0,.136,.74),(1.989,.493,1.586),velvet,lid,.22)
    box((0,-.074,.74),(1.85,.129,1.496),rouge,lid,.063)
    box((0,-.162,.74),(1.696,.154,1.318),velvet,lid,.076)
    tor((0,-.066,.88),.452,.095,gold,axis='y')
    for side in [-1,1]:
        tube([(side*.432,-.066,.935),(side*.294,-.078,1.326),(side*.201,-.09,1.385)],.072,gold,curved=True)
    cyl((0,-.089,1.353),.146,.203,gold,r2=.298,n=8)
    hues=['ebffff','95deff','2998df','c2edff','326dba','ffffff']
    mats=[make('Facet',c,.148,.182,.38) for c in hues]
    vs=[(0,0,-.347)];fs=[];n=8
    for w,z,off in [(.445,0,0),(.223,.225,.39)]:
        vs.extend((w*cos(i*tau/n+off),w*sin(i*tau/n+off),z) for i in range(n))
    for i in range(n):
        j=(i+1)%n
        fs.extend([(0,j+1,i+1),(i+1,j+1,n+i+1),(n+i+1,j+1,n+j+1)])
    fs.append(tuple(n+i+1 for i in range(n)))
    stone=poly((0,-.131,1.641),vs,fs,mats[0]);stone.rotation_euler.x=rad(-2)
    for m in mats[1:]:stone.data.materials.append(m)
    for i,p in enumerate(stone.data.polygons):p.material_index=[0,4,1,4,0,2,1,5,3,0,1,3,4,0,2,5,2,0,1,4,5,0,1,4,5][i]
    for x,y,z,W in [(.577,-.289,1.994,.207),(-.404,-.262,1.531,.103)]:
        xy=[(W*cos(i*pi/4)*(1 if i%2==0 else .251),1.28*W*sin(i*pi/4)*(1 if i%2==0 else .251)) for i in range(8)]
        prism((x,y,z),xy,.043,white,w=.005).rotation_euler.x=1.295
    return (3.55,-10,4.2)

def letter():
    box((0,0,0),(2.71,1.947,.162),cream,w=.078)
    prism((0,0,.093),[(-1.33,-.932),(1.33,-.932),(.096,.133),(-.096,.133)],.056,ivory,w=.018)
    prism((0,0,.146),[(-1.337,.939),(-.103,-.168),(.103,-.168),(1.337,.939)],.067,paper,w=.023)
    disc=[((.369+.019*sin(i*.72))*cos(i*tau/72),(.369+.019*sin(i*.72))*sin(i*tau/72)) for i in range(72)]
    prism((.016,-.032,.223),disc,.124,red,w=.029)
    cyl((.016,-.032,.288),.288,.027,wax)
    tor((.016,-.032,.305),.281,.022,red)
    xy=[]
    for i in range(72):
        a=-i*tau/72
        xy.append((.013*16*sin(a)**3,.013*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))))
    prism((.016,-.002,.32),xy,.055,make('Love','ff4733',.33),w=.02)
    return (-1.64,-4.86,10)

def parcel():
    box((0,0,.58),(2.044,1.797,1.163),kraft,w=.121)
    box((0,0,1.147),(2.11,1.856,.306),tea,w=.072)
    for z,H,W,D in [(.572,1.166,2.063,1.827),(1.153,.338,2.153,1.896)]:
        box((0,0,z),(W,.223,H),red,w=.023)
        box((0,0,z+.013),(.231,D,H),red,w=.024)
    for side in [-1,1]:
        # Each loop is a leaf of broad curling silk with a satin edge.
        vs=[];fs=[]
        for j in range(57):
            a=tau*j/56
            t=.5-.5*cos(a);x=side*.683*t;z=1.398+.286*t+.163*sin(a)
            for y in [-.132,.132]:vs.append((x,y+.108*t,z))
            if j:fs.append((2*j-2,2*j-1,2*j+1,2*j))
        o=poly((0,0,0),vs,fs,red)
        o.rotation_euler.z=.16
        mod=o.modifiers.new('Ribbon','SOLIDIFY');mod.thickness=.057
        bevel=o.modifiers.new('Selvedge','BEVEL');bevel.width=.024;bevel.segments=4
        tail=box((side*.33,-.298,1.353),(.758,.188,.056),red,w=.025)
        tail.rotation_euler.z=-side*.717
    box((0,0,1.496),(.305,.328,.264),red,w=.118)
    return (5.75,-10,6.45)

def render(name,draw):
    for obj in list(scene.objects):b.data.objects.remove(obj,do_unlink=True)
    view=Vector(draw())
    b.context.view_layer.update()
    direction=(-view).to_track_quat('-Z','Y')
    inv=direction.to_matrix().transposed()
    graph=b.context.evaluated_depsgraph_get()
    verts=[]
    for obj in scene.objects:
        if obj.type not in ['MESH','CURVE']:continue
        evaluated=obj.evaluated_get(graph)
        verts.extend(inv@(evaluated.matrix_world@v.co) for v in evaluated.to_mesh().vertices)
        evaluated.to_mesh_clear()
    low=Vector(tuple(map(min,zip(*verts))));high=Vector(tuple(map(max,zip(*verts))))
    center=direction@((low+high)*.5)
    data=b.data.cameras.new(name);data.type='ORTHO';data.ortho_scale=max((high-low).xy)/.868
    scene.camera=add(name,data,center+view)
    scene.camera.rotation_euler=direction.to_euler()
    for i,(offset,r,power,color) in enumerate([((-3,-3,5),3.43,514,(1,.885,.726)),((2.5,3.5,3),2.17,398,(1,.898,.774)),((4,-2,1),3.8,119,(.68,.84,1))]):
        l=b.data.lights.new('Softbox','AREA');l.energy=power;l.shape='DISK';l.size=r;l.color=color
        o=add('Softbox',l,center+Vector(offset))
        o.rotation_euler=(-Vector(offset)).to_track_quat('-Z','Y').to_euler()
    path=tmp/(name+'.png')
    scene.render.filepath=str(path)
    b.ops.render.render(write_still=True)
    subprocess.run([shutil.which('cwebp') or '/opt/homebrew/bin/cwebp','-quiet','-lossless','-m','6',str(path),'-o',str(dest/(name+'.webp'))],check=True)

rad=radians
targets=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for fn in [camera,swatches,notebook,ring,letter,parcel]:
    if not targets or fn.__name__ in targets:render(fn.__name__,fn)
