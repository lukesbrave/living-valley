"""Cotswold courses, joinery and stone slates. All dimensions are metres."""
import bpy as b, random, math
from mathutils import Vector as V, Matrix as M
from math import sin,cos,sqrt,atan2,pi,tau
from functools import lru_cache
s=b.context.scene
r=random.Random(607)
u=r.uniform
ch=r.choice
def col(h):return tuple((int(h[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1,)
@lru_cache(None)
def mat(h,grain=0,emission=0,gloss=.71):
    m=b.data.materials.new(h);m.use_nodes=True;m.diffuse_color=col(h)
    t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=col(h)
    p.inputs['Roughness'].default_value=gloss
    if grain:
        noise=t.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=grain;noise.inputs['Detail'].default_value=4
        t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
        cr=t.nodes.new('ShaderNodeValToRGB')
        for i,v in enumerate([.54,1.33]):
            cr.color_ramp.elements[i].color=tuple(q*v for q in col(h)[:3])+(1,)
            cr.color_ramp.elements[i].position=[.19,.8][i]
        t.links.new(noise.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],p.inputs['Base Color'])
        bump=t.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.41;bump.inputs['Distance'].default_value=.035
        t.links.new(noise.outputs[0],bump.inputs['Height']);t.links.new(bump.outputs[0],p.inputs['Normal'])
        # Fine pits pick up grazing light on the model's painted surfaces.
        speck=t.nodes.new('ShaderNodeTexNoise')
        speck.inputs['Scale'].default_value=68 if grain>1 else 23
        speck.inputs['Detail'].default_value=3
        t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Object'],speck.inputs['Vector'])
        grit=t.nodes.new('ShaderNodeBump')
        grit.inputs['Strength'].default_value=.33
        grit.inputs['Distance'].default_value=.014
        t.links.new(speck.outputs[0],grit.inputs['Height'])
        t.links.new(bump.outputs[0],grit.inputs['Normal'])
        t.links.new(grit.outputs[0],p.inputs['Normal'])
    if emission:p.inputs['Emission Color'].default_value=col(h);p.inputs['Emission Strength'].default_value=emission
    return m
def palette(a,grain=0):return [mat(h,grain) for h in a.split()]
def obj(name,data=None):
    o=b.data.objects.new(name,data);s.collection.objects.link(o);return o
def rot(a,ax='Z'):return M.Rotation(a,3,ax)
def offset(p):return M.Translation(V(p))
def clamp(x):return min(1,max(0,x))
def pop(x):
    t=clamp(x)-1
    return 1+t*t*(2.36*t+1.36)
class Builder:
    def __init__(self,origin=(0,0,0),angle=0):
        self.T=offset(origin)@rot(angle).to_4x4();self.home=self.T.copy()
        self.parts=[];self.meshes={};self.layer='fixed'
        self.timing=('Detail',0.,.28,0.,0.)
    def part(self,name,t,length=.26,base=0,lift=0):
        self.timing=(name,t,length,base,lift)
    def geom(self,verts,faces,m,bevel=0,smooth=False):
        vs,fs,materials,ids=self.meshes.setdefault((self.timing,bevel,smooth,self.layer),([],[],[],[]))
        a=len(vs);vs.extend(self.T@V(p) for p in verts)
        if m not in materials:materials.append(m)
        ix=materials.index(m)
        for f in faces:
            fs.append(tuple(j+a for j in f));ids.append(ix)
    def box(self,p,size,m,bevel=.012,R=None):
        x,y,z=(q*.5 for q in size);P=V(p)
        v=[(a*x,b*y,c*z) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        points=[P+(R@V(q) if R else V(q)) for q in v]
        self.geom(points,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,bevel)
    def beam(self,p,q,w,m,d=None,bevel=.009):
        v=V(q)-V(p)
        self.box((V(q)+V(p))*.5,(w,d or w,v.length),m,bevel,v.to_track_quat('Z','Y').to_matrix())
    def tube(self,p,q,d,m,d2=None,N=10):
        v=V(q)-V(p);R=v.to_track_quat('Z','Y').to_matrix()
        pts=[V(a)+R@V((rad*cos(j*tau/N),rad*sin(j*tau/N),0)) for a,rad in [(p,d),(q,d2 if d2 is not None else d)] for j in range(N)]
        self.geom(pts,[list(reversed(range(N))),list(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)],m)
    def finish(self):
        for (mark,w,smooth,layer),(verts,faces,mats,ids) in self.meshes.items():
            name,t,d,z,h=mark
            mesh=b.data.meshes.new(name);mesh.from_pydata([(v.x,v.y,v.z-z) for v in verts],[],faces)
            for m in mats:mesh.materials.append(m)
            if len(mats)>1:mesh.polygons.foreach_set('material_index',ids)
            if smooth:mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
            o=obj(name,mesh);o.location.z=z
            if layer!='fixed':o['layer']=layer
            if w:
                a=o.modifiers.new('Rounded edges','BEVEL');a.segments=2;a.width=w;a.harden_normals=True;a.use_clamp_overlap=False
            self.parts.append((o,t,d,z,h))
        self.meshes.clear()
    def pose(self,time):
        for o,t,d,z,h in self.parts:
            u=clamp((time-t)/d)
            o.hide_render=u==0
            o.scale.z=max(.0001,pop(u))
            o.location.z=z+h*(1-pop(u))
stone=palette('bd945f ccab72 d7b681 cfa567 ddbe8c deb984 dec392 c7a271 cda46b',9)
brick=palette('9d4c2a b96840 995038 ab5931 c57550',10)
slates=[palette(h,6) for h in ('43515b 505c68 35424c 414c56 515a60','9b754e 846341 775a3d 83694c a3835c','99503a a95332 b9633a a95435 b36142','4c5954 52625e 434f4d 384644 526461')]
oak=mat('593520',5);iron=mat('292928',0,0,.35);gold=mat('c49545',0,0,.24);paint=mat('f9ebcb',6)
plaster=mat('ebd8ab',8);lintel=mat('e0c493',11);mortar=mat('ac8f66',9)
pane=mat('23313b',0,.065,.16);lamplight=mat('ffa444',0,2.42)
pane.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.68
pane.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value=.14
gold.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.76
grass=palette('487134 466b29 6f8737 36552f 294c2a')
doors=palette('526e62 9d4024 396476 5a6443',5)
def cottage(who,x,y,a,opening=False,assembly=False):
    B=Builder((x,y,0),a);box=B.box;beam=B.beam;tube=B.tube
    paint2=doors[who];roof=slates[who]
    def walls(w,d,h,rise,facade,delay):
        gable=[(-w/2,-d/2,h),(w/2,-d/2,h),(w/2,0,h+rise),(-w/2,0,h+rise),(-w/2,d/2,h),(w/2,d/2,h)]
        B.part('Gable',delay+.22,.23,h)
        main=opening and not delay
        if main:
            # Side gables are thin at the cut edge. The loft has usable volume.
            for edge in [-w/2,w/2]:
                dx=.17 if edge<0 else -.17
                pts=[(edge+q,ty,tz) for q in (0,dx) for ty,tz in [(-d/2,h),(0,h+rise),(d/2,h)]]
                B.geom(pts,[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],plaster if facade else mortar,.01)
        else:B.geom(gable,[(0,1,2,3),(3,2,5,4),(4,5,1,0),(0,3,4),(1,5,2)],plaster if facade else mortar,.015)
        B.part('Cottage',delay+.03,.28)
        if main:
            for j in (-1,1):
                box((j*(w*.5-.093),0,h/2),(.186,d,h),plaster if facade else mortar,.022)
            box((0,d/2-.1,h/2),(w-.31,.2,h),plaster if facade else mortar,.026)
            B.layer='face';B.part('Limewash',.03,.28)
            if assembly:
                # Independent bays arrive in the order of the windows.
                width=(w-.34)/5
                for bay in range(5):
                    B.part('Limewash',bay*.021,.097)
                    box(((bay-2)*width,-d/2+.055,h/2),(width+.0008,.11,h),plaster if facade else mortar,0)
            else:
                box((0,-d/2+.055,h/2),(w-.34,.11,h),plaster if facade else mortar,.018)
            B.layer='fixed'
        else:box((0,0,h/2),(w,d,h),plaster if facade else mortar,.036)
        # Individually dressed Cotswold stone courses.
        for side in [0,1,2,3]:
            if main:B.layer='face' if not side else 'fixed'
            T=B.T;B.T=T@rot(side*pi/2).to_4x4()
            W,D=(w,d) if side%2==0 else (d,w)
            H=h+rise if side%2 else h
            for row in range(round(H/.205)):
                z=.205*row+.103
                if facade and row>2:break
                xlim=W/2*(1-max(0,z-h)/rise)
                if xlim<.10:continue
                p=-xlim
                B.part('Limestone',delay+.035+.22*z/H,.15,max(0,z-.12),.19)
                while p<xlim-.006:
                    end=min(p+u(.25,.65),xlim)
                    if end>xlim-.18:end=xlim
                    box(((p+end)/2,-D/2,z),(end-p-.008,u(.063,.099),u(.182,.199)),ch(stone),.012)
                    p=end
            B.T=T
        for sx in (-1,1):
            for sy in (-1,1):
                B.part('Quoins',delay+.13,.25)
                for j in range(int(h/.28)):
                    box((sx*(w*.5-.1),sy*(d*.5-.1),.14+.28*j),(.42 if j%2 else .36,.36 if j%2 else .42,.269),ch(stone),.013)
    def cover(w,d,h,rise,t,scale=1):
        A=atan2(rise,d*.5);L=math.hypot(rise,d*.5);edge=.24*scale
        N=max(4,round(L/(.324*scale)));step=(L+edge)/N
        for side in [-1,1]:
            if opening and t==.343:B.layer='lid' if side==-1 else 'fixed'
            R=rot(-side*A,'X')
            def at(x,l,z=0):return V((x,0,h+rise))+R@V((0,side*l,z))
            B.part('Sarking',t,.2,h,.59)
            box(at(0,(L+edge)/2,-.055),(w+edge*1.85,L+edge,.13),oak,.018,R)
            for row in range(N):
                B.part('Stone slates',t+.038+row/N*.158,.16,h+rise-(L+edge-row*step)*sin(A),.66)
                l=L+edge-step*(row+.5);p=-w/2-edge
                while p<w/2+edge-.01:
                    q=min(p+u(.31,.56)*scale,w/2+edge)
                    if q>w/2+edge-.14*scale:q=w/2+edge
                    box(at((p+q)/2,l+u(-.029,.029),.078+row*.007+u(-.014,.014)),(q-p-.011,step+.073,.094),ch(roof),.014,R@rot(-side*.195,'X'))
                    p=q
            B.part('Verge',t+.145,.15,h,.32)
            for i in (-1,1):
                box(at(i*(w/2+edge),.5*(L+edge),-.022),(.116,L+edge,.215),oak,.015,R)
            # End grain of the cut oak rafters under the gutters.
            for j in range(round(w/.54)+1):
                box(at(w*(j/round(w/.54)-.5),(L+edge)-.17,-.148),(.101,.41,.153),oak,.012,R)
            p=at(0,L+edge,-.06)
            tube(p+V((-w*.5-.13,0,0)),p+V((w*.5+.13,0,0)),.062*scale,iron)
        B.part('Ridge',t+.182,.145,h+rise,.85)
        n=round((w+.5)/.51)
        for j in range(n):
            x=(w+.5)*(j/n-.5)
            tube((x,0,h+rise+.139),(x+(w+.5)/n-.008,0,h+rise+.139),.142,ch(roof),N=12)
    def window(x,y,z,w,h,t,shutters=False,glow=False):
        B.part('Stone reveals',t,.16,z-h/2,.32)
        box((x,y-.04,z),(w+.26,.15,h+.22),lintel)
        box((x,y-.116,z),(w+.076,.132,h+.07),oak)
        box((x,y-.187,z),(w-.04,.025,h-.03),mat('e9944d',0,1.52,.16) if glow else pane,.005)
        if glow:
            for k in (-1,1):
                box((x+k*w*.35,y-.204,z),(w*.237,.012,h-.091),mat('b76c39',0,.65),.003)
                box((x+k*w*.109,y-.204,z-h*.12),(.067,.012,.31),lamplight,.005)
        if not glow:
            # The window is a little shadow box with curtains and reflected sky.
            for k in (-1,1):
                box((x+k*w*.18,y-.202,z+h*.329),(w*.30,.01,h*.28),mat('455655',0,.1,.12),.002)
                box((x+k*w*.16,y-.202,z-h*.29),(w*.30,.01,h*.275),mat('82421e',0,.34,.22),.002)
            for i in (-1,1):
                box((x+i*w*.397,y-.204,z),(w*.145,.012,h-.091),mat('886052' if who!=2 else 'a16142',4),.002)
        for k in (-1,1):
            box((x+w*.5*k,y-.192,z),(.074,.075,h+.062),paint,.008)
            box((x,y-.192,z+h*.5*k),(w,.075,.074),paint,.008)
            if shutters:
                box((x+k*(w*.5+.223),y-.127,z),(.34,.094,h+.04),paint2)
                for j in (-1,1):box((x+k*(w*.5+.223),y-.18,z+h*.34*j),(.33,.025,.092),oak,.004)
        for k in (-.25,0,.25):box((x+k*w,y-.212,z),(.065 if k==0 else .025,.041,h),paint,.005)
        for k in (-1,1):box((x,y-.21,z+k*h/6),(w,.04,.03),paint,.005)
        box((x,y-.112,z+h*.5+.135),(w+.385,.243,.20),ch(stone),.011)
        box((x,y-.146,z-h*.5-.072),(w+.31,.315,.112),lintel,.013)
        if z<2.0:
            B.part('Window box',t+.21,.17,z-h/2-.32,.24)
            box((x,y-.247,z-h/2-.212),(w+.11,.235,.227),paint2)
            for j in range(29):
                p=x+u(-w/2,w/2);q=y-.32+u(-.08,.06);v=z-h/2-.117
                tube((p,q,v-.081),(p+u(-.11,.11),q-.063,v+u(.024,.189)),.051,ch(grass),.007,N=5)
                if j%2:box((p,q-.055,v+u(.04,.13)),(.075,.073,.082),ch([paint,mat('d14433'),mat('dd7b73')]),.023)
    def flue(x,y,z,t):
        B.part('Chimney',t,.18,z-2.4,.4)
        box((x,y,z-1.23),(.68,.76,2.46),mortar,.02)
        for i in range(14):
            for j in (-1,1):
                box((x+j*.185,y,z-2.36+i*.176),(.36,.825,.163),ch(stone if who!=2 else brick),.012)
        for k in (0,.22):box((x,y,z+k),(.878,.932,.14),stone[6],.016)
        for j in (-1,1):
            B.part('Pot',t+.129+j*.02,.12,z,.73)
            tube((x+j*.203,y,z+.28),(x+j*.203,y,z+.752),.159,brick[1],.13,N=16)
            tube((x+j*.203,y,z+.708),(x+j*.203,y,z+.802),.173,brick[0],N=16)
            tube((x+j*.203,y,z+.802),(x+j*.203,y,z+.807),.123,iron,N=16)
    W=[7.65,7.16,8.45,7.5][who];D=[5.36,5.97,5.1,5.85][who]
    H=[3.94,4.12,3.46,4.42][who];R=[2.96,3.29,2.72,3.2][who]
    B.part('Foundations',0,.17)
    box((0,0,.15),(W+.25,D+.21,.35),ch(stone),.041)
    walls(W,D,H,R,who in (0,2),.0);cover(W,D,H,R,.343)
    entry=[1.71,-1.57,.1,1.04][who]
    if opening:B.layer='face'
    for j,x1 in enumerate([[-2.44,-.54],[.43,2.39],[-2.64,2.56],[-2.24,2.83]][who]):
        window(x1,-D*.5,1.48,1.39 if who!=2 else 2.06,1.49,.331+j*.055,who==2,who==1 and j==0)
    B.layer='fixed'
    for j in (-1,1):
        B.T=B.home@rot(j*pi/2).to_4x4()
        for k in (-1,1):window(k*D*.235,-W*.5,1.55,1.035,1.37,.35+.046*k)
        window(0,-W*.5,H+.42,1.06,1.36,.46,True,who==3)
    B.T=B.home
    # Gabled entry, panelled front door, oak steps and porch light.
    if opening:B.layer='face'
    f=-D*.5;project=1.33
    B.T=B.home@offset((entry,f-project*.29,0))@rot(pi*.5).to_4x4()
    walls(1.67,1.96,2.39,1.21,True,.16);cover(1.67,1.96,2.39,1.21,.51,.69)
    B.T=B.home
    face=f-project*.29-.835
    B.part('Entrance',.28,.24)
    for i in range(3):
        box((entry,face-.60+i*.197,.057+i*.094),(1.76-.085*i,.70,.122),ch(stone),.015)
    box((entry,face-.06,1.247),(1.27,.18,2.15),oak)
    B.part('Oak door',.59,.18,.278,.44)
    for i in range(7):box((entry+(i-3)*.153,face-.173,1.24),(.148,.096,1.95),paint2,.008)
    box((entry,face-.238,1.88),(.72,.052,.4),pane)
    for i in (-1,0,1):box((entry+i*.182,face-.27,1.88),(.04,.045,.4),paint,.005)
    box((entry,face-.239,1.22),(.354,.04,.094),gold)
    tube((entry+.395,face-.2,1.1),(entry+.395,face-.31,1.1),.07,gold)
    for j in (-1,1):
        q=entry+j*.816
        box((q,face-.24,1.885),(.125,.175,.266),lamplight)
        box((q,face-.24,2.035),(.199,.223,.08),iron)
        box((q,face-.24,1.743),(.175,.21,.065),iron)
        box((q,face-.32,.371),(.38,.35,.52),brick[1],.03)
        if assembly:
            B.part('Geraniums',.69+j*.03,.2,.6)
            box((q,face-.32,.614),(.434,.398,.091),brick[3],.019)
            for k in range(22):
                a0=tau*k/22
                p=V((q+cos(a0)*.21,face-.32+sin(a0)*.198,.74+.17*(k%4)/4))
                tube((q,face-.32,.64),p,.064,grass[k%5],.026,N=6)
                if k%3:
                    box(p,(.098,.09,.083),mat(['d64539','fff7db','e67c50'][who%3]),.032)
    # Dormers interlock with the slate courses.
    if opening:B.layer='lid'
    dormers=[[-1.7],[1.92],[-2.65,2.48],[-1.93,1.32]][who]
    for j,dx in enumerate(dormers):
        side=1.61 if who!=3 else 1.46
        B.T=B.home@offset((dx,f+.986,H-.22))@rot(pi*.5).to_4x4()
        walls(2.13,side,1.42,.903,True,.294+j*.05)
        cover(2.13,side,1.42,.903,.594+j*.045,.59)
        B.T=B.home
        window(dx,f-.079,H+.465,.884,.994,.661+j*.04,False,who==0)
    B.layer='fixed'
    flue(W*.303 if who!=1 else -W*.34,.42,H+R+.975,.61)
    if who==2:flue(-W*.306,.33,H+R+.69,.59)
    if who==1 or who==3:
        if opening:B.layer='wing'
        # Lower attached workshop under its own cross ridge.
        B.T=B.home@offset((W*.49,.514,0))@rot(pi/2).to_4x4()
        walls(5.44,3.18,2.6,1.78,who==1,.08);cover(5.44,3.18,2.6,1.78,.476,.84)
        window(.32,-1.59,1.34,1.43,1.25,.618)
        B.T=B.home
        window(W*.49,-2.206,1.37,1.68,1.42,.58)
    if opening:B.layer='face'
    # Climbing stems and leaves at the corners, away from the entry.
    for j in (-1,1):
        B.part('Climbing rose',.646+.043*j,.26)
        for n in range(4):
            tx=j*(W*.5-.11-.079*n)
            z=0
            while z<H-.2-n*.46:
                tz=tx+u(-.106,.105);v=z+u(.121,.239)
                tube((tx,f-.16,z),(tz,f-.16,v),.015,grass[3],.011,N=5)
                for h0 in (-1,1):
                    x1=tz+h0*u(.058,.145)
                    box((x1,f-u(.18,.29),v),(.152,.052,.138),ch(grass),.02,rot(u(-1.2,1.2),'Y')@rot(u(-.62,.62),'X'))
                    if u(0,1)<.15:box((x1,f-.30,v),(.083,.082,.087),ch([paint,mat('b73d46')]),.025)
                tx=tz;z=v
    B.finish()
    return B
