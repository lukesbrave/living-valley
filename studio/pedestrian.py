"""Handcrafted village adults for Blender, modelled in a local ~110-unit space.

    from pedestrian import pedestrian
    walker = pedestrian(0, 2, 3, 0.0, .25, height=1.76)
    walker.pose(2, 2.8, 0.0, .45)
    walker.object.location.z = road_height

Angles are radians around the Z-axis, zero is -Y, pi/2 is +X. Phase is a
fraction of a two-step stride, or None to stand. A stride spans about 0.56
times the adult's height. The function updates meshes immediately and can be
called before rendering each frame. Importing this file leaves the scene intact.
"""
import bpy as B
from mathutils import Vector as V, Matrix as M
from functools import lru_cache
from math import pi,sin,cos,sqrt,copysign,radians as rad
mats=[]
colors={}
verts=[]
faces=[]
ids=[]
TAU=2*pi
tilt=rad(28)
def trans(x=0,y=0,z=0):
    return M.Translation((x,y,z))
def rx(a): return M.Rotation(rad(a),4,'X')
def ry(a): return M.Rotation(rad(a),4,'Y')
def rz(a): return M.Rotation(rad(a),4,'Z')
def rgb(code):
    return tuple((int(code[k:k+2],16)/255)**2.2 for k in [0,2,4])+(1.,)
ivory='f2e7ce';brass='c59d5b';oak='684734';black='343434'
def color(code):
    if code in colors:return colors[code]
    m=B.data.materials.new("Fold neighbour " + code);m.diffuse_color=rgb(code);m.use_nodes=True
    shader=m.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value=rgb(code)
    shader.inputs['Roughness'].default_value=.87
    shader.inputs['Specular IOR Level'].default_value=.18
    colors[code]=len(mats)
    mats.append(m)
    return len(mats)-1
def signed(v,power):return copysign(abs(v)**power,v)
@lru_cache(None)
def shell(squash,n):
    # Rounded superellipsoids. A low power gives a padded cuboid.
    l=n//2
    v=[]
    for j in range(1,l):
        theta=pi*(j/l-.5)
        z=signed(sin(theta),squash);r=signed(cos(theta),squash)
        for i in range(n):
            phi=TAU*i/n
            v.append((signed(cos(phi),squash)*r,signed(sin(phi),squash)*r,z))
    v.extend([(0,0,-1),(0,0,1)])
    f=[]
    for i in range(n):
        nxt=(i+1)%n
        f.append((len(v)-2,nxt,i))
        for j in range(l-2):
            a=j*n+i;b=j*n+nxt
            f.append((a,b,b+n,a+n))
        f.append((len(v)-1,(l-2)*n+i,(l-2)*n+nxt))
    return v,f
def glob(g,position,dims,m,sq=1,n=12):
    grid,polys=shell(sq,n)
    if isinstance(dims,(float,int)):dims=(dims,)*3
    basis=g@trans(*position)@M.Diagonal((*dims,1))
    start=len(verts)
    verts.extend(basis@V(pt) for pt in grid)
    faces.extend(tuple(i+start for i in p) for p in polys)
    ids.extend([color(m)]*len(polys))
def between(g,a,b,size,m,sq=.64,n=10):
    delta=V(b)-V(a)
    t=g@M.Translation((V(a)+V(b))/2)@delta.to_track_quat('Z','Y').to_matrix().to_4x4()
    wide,deep=size if isinstance(size,tuple) else (size,size)
    glob(t,(0,0,0),(wide,deep,delta.length*.5+min(wide*.56,deep*.64)),m,sq,n)
def mould(g,rings,m,n=14):
    """Lathed clay profiles. Rings record z, horizontal radius, depth, and optional forward offset."""
    start=len(verts)
    for j,ring in enumerate(rings):
        z,w,d=ring[:3]
        y=ring[3] if len(ring)>3 else 0
        for k in range(n):
            t=k*TAU/n
            verts.append(g@V((cos(t)*w,sin(t)*d+y,z)))
            if j:
                a=start+(j-1)*n+k;b=start+(j-1)*n+(k+1)%n
                faces.append((a,b,b+n,a+n))
    faces.append(tuple(start+n-1-k for k in range(n)))
    faces.append(tuple(start+(len(rings)-1)*n+k for k in range(n)))
    ids.extend([color(m)]*(n*(len(rings)-1)+2))
def limb(g,a,b,profile,m):
    delta=V(b)-V(a)
    t=g@M.Translation(V(a))@delta.to_track_quat('Z','Y').to_matrix().to_4x4()
    mould(t,[(p*delta.length,r,r*1.03) for p,r in profile],m,12)
def panel(g,points,m):
    start=len(verts)
    verts.extend(g@V(p) for p in points)
    faces.append(tuple(start+i for i in range(len(points))))
    ids.append(color(m))
def cap(g,m,who):
    # A sweeping, sculpted part drawn around the nape and temples.
    start=len(verts);n=32;k=8
    for j in range(k):
        for i in range(n):
            a=i*TAU/n
            brow=rad(-19+56*cos(a)+5*cos(2*a)+6*sin(a))
            t=brow+(rad(87)-brow)*j/(k-1)
            w=[6.71,7.02,6.42,6.56][who]
            h=[8.52,8.62,8.34,8.08][who]
            verts.append(g@V((w*cos(t)*sin(a),1.06-7.16*cos(t)*cos(a),.97+h*sin(t))))
            if j:
                u=start+(j-1)*n+i;v=start+(j-1)*n+(i+1)%n
                faces.append((u,v,v+n,u+n))
    faces.append(tuple(start+(k-1)*n+i for i in range(n)))
    ids.extend([color(m)]*((k-1)*n+1))
def pose(who,i,row,loc,carrying=False):
    skin=['ce9169','8b523c','e4b68e','bc7b53'][who]
    shade=['483328','302827','746860','382b27'][who]
    top=['b5532c','67a797','d39535','77485e'][who]
    dark=['91401f','3f7768','a97527','5e324a'][who]
    leg=['304449','efe4ce','4c5147','d29a77'][who]
    kick=['744229','945033','593d2c','5b3037'][who]
    step=i<8;wave=i>8;feminine=who%2
    phase=TAU*i/8
    sway=sin(phase) if step else [-.8,1,.85,-.75][who]
    stride=cos(phase) if step else [.25,-.22,.18,-.2][who]
    sideShift=1.17*sway
    hip=54.51+(2.52*sin(phase)**2 if step else 2.4)+(.48 if i==10 else 0)
    # Smoothed contralateral turns of pelvis, shoulders, and head.
    axis=M.Translation(loc)@rz(45*row)
    pelvis=axis@trans(sideShift,0,hip)@rz(-8*stride)@ry(2.5*sway)
    trunk=axis@trans(sideShift,0,hip)@rz(8.2*stride if step else -6.39*sway)@ry(-2.06*sway)@rx(3.7 if step else 1.6)
    if carrying:
        # Keep the hands and box steady while the pelvis follows the stride.
        trunk=axis@trans(.42*sideShift,0,hip)@rz(1.35*stride)@rx(-2)
    # The ankle rolls about heel contact, then passes beneath a flexed knee.
    shin=[3.15,4.31,3.24,2.36][who]
    knees=[];boots=[]
    for side in (-1,1):
        q=phase+(pi if side<0 else 0)
        advance=14.85*cos(q) if step else side*stride*13
        lift=max(-sin(q),0) if step else 0
        toe=(12*cos(q)-23*lift) if step else 0
        slope=rad(toe)
        ankle=V((side*(4.14 if step else 5.74),-advance,4.03+4.5*lift+max(sin(slope)*3.54,-sin(slope)*8.15)))
        foot=axis@M.Translation(ankle)@rz(side*(4.5 if step else 9.3))@rx(-toe)
        glob(foot,(0,-2.68,-3.29),(3.02,6.59,.85),ivory if who==1 else '392e29',.57)
        glob(foot,(0,-2.98,-2.15),(3.07,6.51,1.65),kick,.67)
        glob(foot,(0,-.11,-.46),(2.96,3.28,2.64),kick,.81)
        if who==0:
            glob(foot,(0,-.17,1.88),(3.12,3.01,2.16),kick,.68)
            for k in range(2):glob(foot,(0,-3.75-1.41*k,.11-k*.56),(1.91,.42,.43),'c6a47f',.64,8)
        thigh=V((sideShift+side*5.28,-side*stride*1.0,hip-.26))
        delta=ankle-thigh
        direction=V((0,-1,0));normal=(direction-direction.project(delta)).normalized()
        knee=(thigh+ankle)/2 + normal*sqrt(max(.09,26.48**2-delta.length**2/4))
        knees.append(knee);boots.append(ankle)
        if who!=3:
            limb(axis,thigh,knee,[(-.16,4.46),(.025,4.77),(.22,4.96),(.68,4.36),(.91,4.02),(1.07,3.74)],leg)
            glob(axis,knee,(3.84,3.94,3.33),leg)
            limb(axis,knee,ankle,[(-.056,3.69),(.14,3.84),(.43,3.6),(.82,shin),(.93,shin+.15),(.98,shin-.11)],leg)
            if who==1:limb(axis,knee,ankle,[(.72,4.33),(.91,4.53),(.935,4.34)],'dbcfb7')
        else:
            limb(axis,knee,ankle,[(-.11,2.67),(.07,2.79),(.27,3.04),(.52,2.5),(.84,1.74),(1,1.61)],skin)
    # Slightly flared skirt, pleats following the knees instead of scaling rigidly.
    if who==3:
        N=40;first=len(verts)
        for j,(z,w,d) in enumerate([(-32,13.52,12.1),(-31,13.6,12.2),(-15,12.54,10.11),(-3,11.38,8.08),(7,9.58,6.88),(9,9.13,6.88)]):
            for k in range(N):
                a=k*TAU/N
                pleat=1+.033*sin(8*a+.72*sway)
                blend=.5+.5*cos(a)
                knee=boots[0].lerp(knees[0],.84)*(1-blend)+boots[1].lerp(knees[1],.84)*blend
                shift=min(1,max(0,-z/32))
                verts.append(axis@V((sideShift+cos(a)*w*pleat,sin(a)*d*pleat+shift*(knee.y+min(sin(a),0)*.36*abs(knees[1].y-knees[0].y)),hip+z+shift*(knee.z-hip+30)*.34)))
                if j:
                    u=first+N*(j-1)+k;v=first+N*(j-1)+(k+1)%N
                    faces.append((u,v,v+N,u+N));ids.append(color(dark if j==1 else top))
    else:
        mould(pelvis,[(-5,8.61,5.71),(-3,9.45,6.69),(.2,9.71,6.92),(8,9.4,6.21)],leg)
    # Garments made as contoured shells, a little broader than the anatomy.
    width=.91 if feminine else 1
    shirt=trunk@M.Diagonal((width,1,1,1))
    if who in (0,2):
        mould(shirt,[(-3,11.52,8.63,.37),(-2,11.79,8.84,.37),(6,10.56,7.62),(15,10.66,7.75),(23.51,11.54,8.11),(29.38,12.02,7.31),(31,11.08,6.54),(33,4.73,4.67)],top)
        panel(shirt,[(-5.5,-7.71,31.04),(0,-9.62,12.77),(5.5,-7.71,31.04),(0,-7.13,33)],ivory)
        for j in (-1,1):
            panel(shirt,[(j*7.7,-5.92,31.66),(j*2.14,-8.63,23.34),(j*.4,-7.88,28.6),(j*3.56,-4.8,34.2)],dark)
        for k in range(3):glob(shirt,(0,-8.16,1.88+k*5.02),.58,oak,n=8)
    elif who==1:
        mould(shirt,[(4.6,10.79,6.99),(6,11.58,7.28),(10.05,10.75,7.16),(23,11.67,8.33,-.72),(29,11.75,6.74),(31,9.92,6.48),(33,4.64,4.38)],top)
        mould(pelvis,[(4,10.41,7.04),(6,10.23,7.11)],oak)
        panel(shirt,[(-3.42,-6.59,31.64),(0,-8.55,26.37),(3.42,-6.59,31.64),(0,-7.83,32.82)],ivory)
        # folded scarf caught by the wearer's stride
        glob(shirt,(2,-7.42,29.43),(2.03,1.66,2.36),'af5c39')
        panel(shirt,[(1,-8.43,29.5),(4.86,-9.79,21.57),(7.99,-9.59,22.85),(3,-8.14,29.9)],'c97546')
    else:
        mould(shirt,[(6,10.58,7.29),(13,9.23,6.12),(22,11.92,8.29,-.62),(27,11.71,7.39),(30.6,10.27,6.93),(32,4.82,4.22)],top)
        apron='c59481'
        panel(shirt,[(-6.43,-9.18,24.16),(6.43,-9.18,24.16),(7.21,-5.81,9.33),(-7.21,-5.81,9.33)],apron)
        for j in (-1,1):between(shirt,(j*5.72,-8.24,24),(j*6.72,-4.61,31.34),.78,apron)
        mould(shirt,[(7.4,10.44,7.72),(9.55,10.61,7.89)],'976351')
        glob(shirt,(0,-9.34,23),1.32,brass)
    if who==0:
        # Leather straps and a small vintage camera.
        for j in (-1,1):
            between(shirt,(j*6.08,-6.38,31),(j*5.57,-10.76,11.06),.8,'3b322c')
        lens=shirt@trans(0,-10.59,10.78+.2*(hip-55))@ry(3*sway)
        glob(lens,(0,0,0),(6.94,2.52,4.17),'242a2c',.37)
        glob(lens,(0,0,4.08),(2.49,1.76,1.13),'546262',.44)
        glob(lens,(1,-3.32,.06),(3.76,2.52,3.76),'697272',.79)
        glob(lens,(1,-4.21,.06),(3.06,2.46,3.06),'1c2627',.85)
        glob(lens,(.48,-6.23,.83),(1.27,.55,1.2),'718b85')
        glob(lens,(-4.71,-2.51,1.76),(1.46,.55,.86),ivory,.43)
    # Natural counter-swing, one relaxed wrist bends more than the other.
    for side in (-1,1):
        shoulder=V((side*11.14*width,.08,28.18))
        isGreeting=wave and side==(-1 if row in (1,2,3) else 1)
        if carrying:
            elbow=V((side*15.7,-5.7,13.51))
            wrist=V((side*15.8,-19.85,14.75))
        elif isGreeting:
            elbow=V((side*22.54,-5.32,22.12))
            angle=rad([50,73,95][i-9])
            wrist=elbow+V((side*13.39*cos(angle),-4.15,13.41*sin(angle)))
        else:
            a=rad(21.6*stride*side+2.32)
            elbow=shoulder+V((side*3.83,16.02*sin(a),-16.02*cos(a)))
            b=a-rad(16.1 if side==1 else 22.3)
            wrist=elbow+V((side*1.15,14.05*sin(b),-14.05*cos(b)))
        sleeve=3.61 if feminine else 4.05
        glob(trunk,shoulder,(sleeve,sleeve+.35,sleeve+.31),top)
        limb(trunk,shoulder,elbow,[(-.11,sleeve*.85),(.04,sleeve*1.06),(.34,sleeve),(.85,sleeve*.84),(1.04,sleeve*.84)],top)
        glob(trunk,elbow,sleeve*.84,top)
        if who==0 or who==2:
            limb(trunk,elbow,wrist,[(-.05,3.34),(.17,3.26),(.62,2.94),(.88,2.84),(1,2.7)],top)
            limb(trunk,elbow,wrist,[(.86,2.94),(.99,2.88)],dark)
        else:
            limb(trunk,elbow,wrist,[(-.06,2.46),(.16,2.44),(.7,1.83),(1,1.46)],skin)
            limb(trunk,shoulder,elbow,[(.88,3.58),(1.04,3.65)],dark)
            if who==3:limb(trunk,elbow,wrist,[(.8,1.84),(.86,1.92)],brass)
        u=(wrist-elbow).normalized()
        palm=wrist+u*2.83
        limb(trunk,wrist,wrist+u*6.35,[(-.14,1.54),(.3,1.97),(.62,1.83),(.86,1.56),(1,1.03)],skin)
        glob(trunk,palm+V((-side*.91,-1.41,0)),(1.07,.94,1.69),skin)
        if who==2 and side==-1 and not isGreeting:
            case=trunk@M.Translation(palm)
            for j in (-1,1):between(case,(0,3.72*j,0),(0,3.72*j,-5.71),.71,oak)
            glob(case,(0,0,-10.16),(2.71,9.42,5.64),oak,.48)
            glob(case,(-2.71,0,-8.06),(.55,9.21,2.31),'926142',.47)
            glob(case,(-3.03,0,-9.97),(.87,1.13,.89),brass)
    # Spare, hand-painted facial features and small sculpted curls.
    mould(trunk,[(30,4,4),(35,3.21,3.3),(39,3.56,3.72)],skin)
    head=axis@trans(sideShift-1.1*sway,-1.76,hip+43.82)@rz(-4*stride if step else 7*sway)@ry(-2.7*sway)@rx(-6.5 if not wave else -11.5)
    mould(head,[(-7.94,2.52,2.84,-2.22),(-6.93,4.01,4.18,-1.28),(-4.72,5.35,5.58,-.47),(-1.5,6.09,6.25,-.16),(1.33,6.08,6.46),(4.72,5.76,5.86,.4),(6.42,4.17,4.26,.46),(7.7,1.41,1.41,.47)],skin,20)
    for side in (-1,1):
        glob(head,(side*5.84,.01,-1.72),(1.08,.98,1.76),skin,n=10)
        glob(head,(side*2.64,-5.9,-.81),(.48,.37,.39),'453124',n=8)
        if who==3:glob(head,(side*6.08,-.42,-3.51),.85,brass,n=8)
    glob(head,(0,-6.17,-2.36),(.91,1.32,1.74),skin,n=10)
    cap(head,shade,who)
    if who==0:
        for j in range(7):
            a=j*.723
            glob(head,((j-3)*1.53,-3.45+abs(j-3)*.58,6.53+.61*cos(a)),(2.89,2.8,2.51),shade)
        for j in (-1,1):
            between(head,(5.81*j,-1.19,-1.42),(3.85*j,-4.03,-6.58),.94,shade)
            between(head,(3.94*j,-4.11,-6.52),(.46*j,-5.06,-7.41),1.26,shade)
        glob(head,(0,-5.28,-7.12),(2.69,1.36,1.38),shade)
    if who==1:
        glob(head,(0,3.98,-.71),(7.03,5.53,8.23),shade,n=16)
        for j in (-1,1):glob(head,(j*5.82,-.46,-.08),(1.87,4.22,7.51),shade)
        glob(head@ry(-24),(-2.41,-3.18,5.62),(4.92,3.15,2.47),shade)
    if who==2:
        glob(head@ry(-16),(-1.16,-2.99,6.68),(6.23,3.15,2.67),shade)
        for j in (-1,1):glob(head,(j*5.53,.01,1.31),(1.11,3.26,3.08),'92877a')
    if who==3:
        bun=head@trans(.03,7.81,3.26)@rx(28)
        glob(bun,(0,0,0),(4.98,4.41,4.08),shade)
        glob(bun,(0,-2.46,1.99),(4.37,1.87,1.17),'946371')

class _Walker:
    def __init__(self, who, height):
        self.who = int(who) % 4
        mesh = B.data.meshes.new("Hand-painted adult")
        self.object = B.data.objects.new("Neighbour %d" % self.who, mesh)
        B.context.scene.collection.objects.link(self.object)
        self.object.scale = (height / 110.0,) * 3

    def pose(self, x, y, heading, phase):
        global verts, faces, ids, mats, colors
        verts, faces, ids = [], [], []
        # Blender can invalidate material pointers after a scene reset.
        if mats and not B.data.materials.get("Fold neighbour " + next(iter(colors))):
            mats, colors = [], {}
        index = 8 if phase is None else 8 * (phase % 1.0)
        pose(self.who, index, 0, (0,0,0))
        obj = self.object
        obj.location = (x,y,obj.location.z)
        obj.rotation_euler.z = heading
        mesh = obj.data
        if len(mesh.vertices) != len(verts):
            mesh.clear_geometry()
            mesh.from_pydata(verts,[],faces)
            mesh.materials.clear()
            for m in mats:
                mesh.materials.append(m)
            mesh.polygons.foreach_set("material_index",ids)
            mesh.polygons.foreach_set("use_smooth",[True]*len(ids))
        else:
            mesh.vertices.foreach_set("co",[v for p in verts for v in p])
        mesh.update()
        verts, faces, ids = [], [], []
        return self

def pedestrian(who, x, y, heading, phase, height=1.68):
    """Create and pose one pedestrian. Returns a handle with .object and .pose()."""
    return _Walker(who, height).pose(x,y,heading,phase)
