"""Build the valley and film the five chapters of The Digital Village.
blender -b --factory-startup -P studio/hamlet.py -- test 1280 12 0 1 2 3 4
"""
import bpy as b
from pathlib import Path
import time,os,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'studio'))
b.ops.wm.read_factory_settings(use_empty=True)
from cottages import *
from verge import flowers,bush
from orchard import tree
from pasture import sheep
from pedestrian import pedestrian
args=sys.argv[sys.argv.index('--')+1:]
mode,width,ns=args[:3]
dest=root/'tmp/honey'/mode
dest.mkdir(exist_ok=True,parents=True)
prefs=b.context.preferences.addons['cycles'].preferences
if sys.platform=='darwin':
    prefs.compute_device_type='METAL';prefs.refresh_devices()
    for d in prefs.devices:d.use=d.type=='METAL'
    if any(d.use for d in prefs.devices):s.cycles.device='GPU'
s.render.engine='CYCLES'
s.cycles.samples=int(ns);s.cycles.max_bounces=3;s.cycles.diffuse_bounces=2
s.cycles.use_denoising=True;s.cycles.denoising_use_gpu=True;s.cycles.denoiser='OPENIMAGEDENOISE'
s.cycles.denoising_prefilter='FAST';s.cycles.use_animated_seed=False
s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.12;s.cycles.adaptive_min_samples=3
s.render.resolution_percentage=100;s.render.resolution_x=int(width);s.render.resolution_y=2*round(int(width)*.3125)
s.render.use_persistent_data=True;s.render.fps=24
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.29
s.world=b.data.worlds.new('The Windrush valley');s.world.use_nodes=True
bg=s.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.50,.728,1.,1);bg.inputs[1].default_value=.54
def aim(o,p):o.rotation_euler=(V(p)-o.location).to_track_quat('-Z','Y').to_euler()
sun=obj('Evening sun',b.data.lights.new('Daylight','SUN'))
sun.data.angle=.089;sun.data.energy=12.1;sun.data.color=(1,.74,.408)
sun.location=(-5.6,4,6.05);aim(sun,(0,0,0))
sun2=obj('Fill',b.data.lights.new('Fill','SUN'));sun2.data.angle=1.3;sun2.data.energy=1.20;sun2.data.color=(.93,.94,1)
sun2.location=(4,-8,6);aim(sun2,(0,0,0))
cam=obj('Macro',b.data.cameras.new('Village lens'));s.camera=cam
cam.data.lens=58;cam.data.clip_end=600;cam.data.dof.use_dof=True;cam.data.dof.aperture_blades=11
plots=[(-10,-6,.24),(9,-5,-.52),(-8.5,10,.48),(8.5,11,-.31)]
cut=mode in ('roam','doors','reveal','interior','peek','collection')
houses=[cottage(i,*lot,opening=cut,assembly=mode=="roam") for i,lot in enumerate(plots)]
print('COTTAGES READY',flush=True)
soil=Builder()
meadow=mat('87923c',.84);gravel=mat('c6aa88',9);rim=mat('97814d',6.4)
stonepath=palette('b39471 f3dfc1 e7d0ad c3ad92 b2966b')
cedar=mat('905833',6);stump=mat('704220',7)
def plane(name,v,f,m,smooth=False):
    a=b.data.meshes.new(name);a.from_pydata(v,[],f);a.materials.append(m)
    if smooth:a.polygons.foreach_set('use_smooth',[True]*len(f))
    return obj(name,a)
soil.box((0,0,-.19),(310,310,.34),meadow,0)
# Distant folds of the valley.
for n in range(5):
    h=6+n*4;ys=26+n*9
    pts=[];fs=[]
    for j in range(10):
        for i in range(81):
            x=3*i-120;y=ys+j*1.5
            z=(h+2.12*sin(.169*x+n)+2.13*cos(.084*x+1.52*n))*sin(j/9*pi/2)
            pts.append((x,y,z-.14))
            p=len(pts)-1
            if i*j:fs.append((p-82,p-81,p,p-1))
    plane('Wolds',pts,fs,palette('9a9e49 84964b a2a34e 57753e 5d7661')[n],True)
def curve(pts,k=9):
    a=pts[:1]+pts+pts[-1:];out=[]
    for i in range(1,len(a)-2):
        for j in range(k):
            t=j/k
            out.append(tuple(.5*(2*B+(C-A)*t+(2*A-5*B+4*C-D)*t*t+(3*(B-C)+D-A)*t**3) for A,B,C,D in zip(*a[i-1:i+3])))
    return out+[pts[-1]]
def way(pts,w,z):
    arr=curve(pts,13)
    for j,mm in enumerate([rim,gravel]):
        v=[];f=[]
        for i,(x,y) in enumerate(arr):
            x1,y1=arr[max(i-1,0)];x2,y2=arr[min(i+1,len(arr)-1)]
            ang=atan2(y2-y1,x2-x1)
            for k in [-1,1]:
                wd=w*(.56-.067*j)+u(-.105,.105)
                a=x-k*wd*sin(ang);q=y+k*wd*cos(ang)
                v.append((a,q,z+j*.003))
                if j:
                    for m in range(3 if mode=="roam" else 16):
                        size=u(.018,.083)
                        soil.box((a+u(-.32,.32),q+u(-.32,.32),z+.004),(size,.7*size,size*.47),ch(stonepath),0,rot(u(0,pi)))
            if i:f.append((2*i-2,2*i,2*i+1,2*i-1))
        plane('Gravel',v,f,mm)
def lane(y):return 1.55*sin(.29*y+.26)
way([(lane(y),y) for y in range(-40,50,3)],3.28,-.012)
def fence(B,x,y,x2,y2,height=.86,spacing=1.25):
    d=math.hypot(x2-x,y2-y);N=math.ceil(d/spacing)
    for j in range(N+1):
        a=x+(x2-x)*j/N;q=y+(y2-y)*j/N
        B.box((a,q,height*.5),(.097,.099,height+.045),cedar,.011)
        if j:
            for z in [.35,.84]:B.beam((a,q,z*height),(a-(x2-x)/N,q-(y2-y)/N,z*height),.083,stump,.073)
            if N<=4:
                B.beam((a,q,height*.35),(a-(x2-x)/N,q-(y2-y)/N,height*.84),.064,cedar)
def wall(B,a,q,p):
    length=p-a
    for k in range(5):
        x=a
        while x<p-.01:
            end=min(p,x+u(.24,.59))
            if end>p-.13:end=p
            B.box(((x+end)/2,q+u(-.02,.02),k*.142+.061),(end-x-.009,.36+u(-.025,.025),.14),ch(stone),.018)
            x=end
    for i in range(round(length/.244)):
        B.box((a+.122+i*.244,q,.752),(.213,.41,.213+u(-.06,.04)),ch(stone),.023,rot(u(-.22,.22),'Y'))
def point(i,x,y):
    X,Y,a=plots[i];return (X+x*cos(a)-y*sin(a),Y+x*sin(a)+y*cos(a))
entrance=[1.71,-1.57,.1,1.04]
def garden(i):
    x,y,a=plots[i];e=entrance[i]
    B=Builder((x,y,0),a)
    P=lambda x,y:point(i,x,y)
    sign=1 if x<0 else -1
    gate=P(e,-6.48);endY=gate[1]+2.62
    way([P(e,-3.58),gate,P(e+.39*sign,-7.68),P(3.95*sign,-8.34),(lane(endY),endY)],1.28,.006+i*.004)
    for j in range(7):
        B.box((e+u(-.06,.06),-4.27-j*.439,.037),(.99,.392,.097),ch(stonepath),.025,rot(u(-.065,.065)))
    for left,right in [(-5.19,e-.97),(e+.97,5.31)]:
        if i%2:wall(B,left,-6.28,right)
        else:fence(B,left,-6.28,right,-6.28,.875,1.47)
    for j in (-1,1):
        B.box((e+j*.9,-6.28,.54),(.21,.21,1.08),cedar,.018)
        B.box((e+j*.9,-6.28,1.106),(.26,.26,.1),oak,.016)
    T=B.T;B.T=T@offset((e-.81,-6.28,0))@rot(-.91).to_4x4()
    fence(B,0,0,1.36,0,.87,1.56)
    B.T=T
    fence(B,-5.18,-6.28,-5.18,2.88)
    fence(B,5.32,-6.28,5.32,2.9)
    for j in range(24):
        q=u(-4.81,5.21);g=abs(q-e)
        if g<1.10:continue
        xx,yy=P(q,ch([-6.59,-5.85,-3.78,-3.55]))
        flowers(xx,yy,u(.3,.79),i*78+j)
    for j in range(21):
        q=u(-4.9,4.93);d=u(-5.5,1.5)
        if j%2:q=ch([-4.86,5.1])
        else:d=u(-4.04,-3.44)
        if abs(q-e)<1.44:continue
        bush(*P(q,d),u(.36,.82),30*i+j)
    for j,(x1,y1,h,k) in enumerate([(-5.44,.9,5.3,'green'),(5.69,2.16,4.1,'gold'),(-4.19,3.83,9.71 if i>=2 else 6.8,'poplar'),(3.98,4.56,8.2 if i>=2 else 5.2,'poplar'),(-5.61,-4.84,2.8,'amber'),(5,-4.33,2.44,'gold')]):
        tree(*P(x1,y1),h,k,j+7*i)
    B.finish()
if mode=='roam':
    from roam import export
    flowers, bush, tree = export.flowers, export.bush, export.tree
for i in range(4):garden(i)
if mode=='roam':
    soil.finish()
    export.village(plots,houses,root)
    sys.exit(0)
# Each little plot has a view across the hedgerows.
for j in range(18):
    tree(-39+j*3.35,33,12+j%4*3,'poplar' if j%4 else 'green',681+j)
for j in range(8):
    tree(u(-3.9,3.1),u(22,25.8),u(6.5,12.2),ch(['poplar','green','gold']),411+j)
r.seed(601)
for idx in range(47):
    x=u(-33,33);y=u(18.4,32)
    if abs(x)<2.2:continue
    tree(x,y,u(5.2,15),ch(['green','poplar','poplar','gold','green','amber']),idx)
for j in (-1,1):
    fence(soil,17*j,-33,17*j,18,.96,1.57)
    for i in range(23):
        tree(j*u(18,26),u(-22,18),u(3.2,11.35),ch(['green','poplar','amber','gold']),i+47)
    for i in range(8):
        sheep(j*u(14,21),u(-21,20),u(0,tau),i+j)
r.seed(4875)
for x,y,k,h in [(-1.97,-16,'amber',2.7),(4.1,-18,'green',4.3),(4,-11,'gold',3.13),(-2.74,-1,'green',3.31),(4.8,-.3,'amber',2.64),(-2.7,7,'gold',2.35),(4.45,9,'green',4.5),(-12.61,-16.1,'amber',3.56),(5.9,-15.6,'green',3.9)]:
    tree(x,y,h,k,int((x+9)*23))
for j in range(92):
    y=u(-21,22)
    x=lane(y)+ch([-1,1])*u(2.2,3.25)
    if min(abs(y-y0) for y0 in [-12,-9,2,5])<1.5:continue
    flowers(x,y,u(.29,.96),j)
    if j%3==2:bush(x,y,u(.42,.85),j)
# Individually faced grass, warm meadow to each side of the lane.
random0=r.getstate()
for idx in range(4):
    patch=Builder()
    warm=idx>=2
    blades=palette('839230 9ea739 cdac4c c9a53a d29f31 d7ba47 c6973d' if warm else '647a26 495d19 889528 546e28 97a836 8b9122 b2b256')
    for j in range(694):
        px=u(-.51,.51);py=u(-.51,.51)
        k=u(.044,.119)*(2.09 if warm else 1.0)
        d=u(0,tau);w=u(.006,.017)
        xx=w*cos(d);yy=w*sin(d)
        patch.geom([(px-xx,py-yy,-.024),(px+xx,py+yy,-.024),(px+k*u(-.5,.7),py+k*u(-.4,.4),k)],[(0,1,2)],ch(blades))
    patch.finish()
    temp=patch.parts[0][0];temp.hide_render=True
    if idx==0:tiles=[]
    tiles.append(temp.data)
for i in range(-26,27):
    for j in range(-24,21):
        x=i+.5;y=j+.5
        if abs(x-lane(y))<2:continue
        if any(abs(y-ly)<3 and abs(x-lx)<4.6 for lx,ly,_ in plots):continue
        if any(abs(y-lift)<1.14 and abs(x)<10.2 for lift in (-13.5,-10.7,2.4,4.6)):continue
        if any(abs(y-yy)<2.2 and abs(x-xx)<1 for xx,yy in (point(k,entrance[k],-6.55) for k in range(4))):continue
        o=obj('Tuft',tiles[r.randrange(2)+(2 if abs(x)>16 else 0)])
        o.location=(x,y,-.013)
        o.rotation_euler.z=ch([0,pi/2,pi,3*pi/2])
        o.scale.z=u(.88,1.1)
r.setstate(random0)
# Scaled-up, soft out-of-focus flowerbanks in the foreground.
for i in range(68):
    x=u(-16.,16.)
    if abs(x)<2.4:continue
    y=u(-21,-15.4)
    flowers(x,y,u(.39,1.1),477+i)
    if i%4==1:bush(x,y,u(.64,1.56),46+i)
# Old orchard and pasture beyond the lane.
for k,(x,y,h) in enumerate([(-16,-11,5),(-18,-5,6.7),(18,-10,7.2),(20,0,7.4),(-16,6,6.8),(-22,13,8.9),(-13,-17,4.6)]):
    tree(x,y,h,ch(['amber','gold','green']),789+k)
for i in range(12):
    xx=ch([-1,1])*u(8.2,17.6)
    yy=u(-20,-14.55)
    sheep(xx,yy,u(0,tau),i+31,.95)
for i in range(4):
    for j in range(13):
        x=ch([-1,1])*u(1.6,4.9)
        if abs(x-entrance[i])<1.14:continue
        flowers(*point(i,x,-6.7-u(0,.49)),u(.36,.83),i*63+j)
    for j in range(4):
        xx,yy=point(i,entrance[i]+ch([-1,1])*.86,-[4,3.89,4.38,4.76][i])
        flowers(xx,yy,.34,888+i*4+j).location.z=.36

for i in [0,1,2,3]:
    for j in range(6):
        x1,y1=point(i,(-1)**j*4.85,-4.9-.29*j)
        flowers(x1,y1,.72,j+13*i)
for i in range(40):
    x1,y1=u(-14,14),u(-17,-13.52)
    if abs(x1-lane(y1))>2.62:flowers(x1,y1,u(.33,.7),i)
soil.finish()
print('GARDENS READY',flush=True)
actors=[]
for i,xy in enumerate([point(0,2.71,-7.74),point(1,-1.83,-7.07),point(2,.22,-7.48),point(3,1.32,-7.24)]):
    actors.append(pedestrian([3,0,1,2][i],*xy,[1.32,-1.09,.73,-.49][i],.22,height=1.48))
for j,y in enumerate([-14.8,-9,-4,1.4,7,16]):
    actors.append(pedestrian((j+1)%4,lane(y)+(-1)**j*.59,y,pi*(j%2),.36+(j%3)*.21,1.54))
print('WALKERS READY',flush=True)
def camera(i):
    for n in range(2):
        for o,*_ in houses[n].parts:o.visible_camera=i not in (2,3)
    if i<4:
        cx,cy=[(6.35,-21),(-6.5,-20),(3.42,-17.8),(-4.2,-17.2)][i]
        x,y=point(i,cx,cy);tx,ty=point(i,0,0)
        cam.location=(x,y,[7.66,7.9,6.7,7.1][i])
        aim(cam,(tx,ty,3.08))
        cam.data.lens=[34,32,28,27][i];cam.data.shift_x=-.132
        cam.data.dof.focus_distance=math.hypot(cx,cy)-2.55
        cam.data.dof.aperture_fstop=.038
    else:
        cam.location=(.7,-42,30.7)
        aim(cam,(0,-.5,.91));cam.data.lens=35;cam.data.shift_x=0.
        cam.data.dof.focus_distance=48.5
        cam.data.dof.aperture_fstop=.031
def render(label):
    s.render.filepath=str(dest/(label+'.png'))
    b.ops.render.render(write_still=True)
    print('FILMED',label,flush=True)
def show_houses(idx,progress=1.):
    for i,h in enumerate(houses):
        h.pose(1 if i<idx else progress if i==idx else 0)
    for p in actors:p.object.hide_render=True
def flight(q):
    camera(0)
    first=cam.location.copy()
    cam.location=first.lerp(V((.7,-42,30.7)),q)
    aim(cam,V((-10,-6,3.08)).lerp(V((0,-.5,.91)),q))
    cam.data.shift_x=-.132*(1-q);cam.data.lens=34+q
    cam.data.dof.focus_distance=19.39+29.11*q
    cam.data.dof.aperture_fstop=.038-.007*q
def projection(index):
    from bpy_extras.object_utils import world_to_camera_view
    import json
    b.context.view_layer.update()
    def project(x,y,z):
        p=world_to_camera_view(s,cam,V((x,y,z)))
        return [round(p.x*1600,3),round(1000-1000*p.y,3)]
    def marker(x,y):
        pt=project(x,y,.03)
        return pt+[round(pt[1]-project(x,y,1.52)[1],3)]
    walks=[]
    for i in range(4):
        e=entrance[i];gate=point(i,e,-6.48);endY=gate[1]+2.62
        sign=1 if i%2==0 else -1
        p=curve([point(i,e,-5.39),gate,point(i,e+.39*sign,-7.68),point(i,3.95*sign,-8.34),(lane(endY),endY)],6)
        walks.append([marker(*p0) for p0 in p])
    lane_path=[marker(lane(j/4),j/4) for j in range(-84,69)]
    chim=[];roofs=[]
    for i in range(4):
        x,y=point(i,[2.32,-2.43,2.56,2.27][i],.42)
        chim.append(project(x,y,[8.665,9.194,7.943,9.39][i]))
        roofs.append(project(*plots[i][:2],5.39))
    data=dict(lanes=walks,road=lane_path,roofs=roofs,chimneys=chim,market=marker(1.28,-.3))
    (dest/f'view{index}.json').write_text(json.dumps(data,separators=(',',':')))
if cut:
    from rooms import House
    requested=set(n//100 if mode in ('peek','reveal') else n for n in map(int,args[3:]))
    if mode=='collection':requested=range(4)
    interiors={j:House(j,plots[j],houses[j]) for j in requested}
    for m in interiors.values():m.pose(0)
    # The orchard on the near side is on a removable strip of scenery.
    skirts=[(o,o.location.copy()) for o in s.objects if o.name.startswith('Orchard •')]
def inside(index,q):
    camera(index)
    if inside.last!=index:
        show_houses(0 if not index else 3)
        for j,m in interiors.items():
            if j!=index:m.pose(0)
            if not index and j:
                for o,*_ in houses[j].parts:o.hide_render=True
        inside.last=index
    interiors[index].pose(q)
    # Move the focal plane under the eaves as the dollhouse opens.
    t=clamp(q/.73);u=t*t*(3-2*t)
    x,y=point(index,[2.32,-1.78,1.62,-2.14][index],[-18.92,-18.76,-16.7,-16.44][index])
    centre=V((*point(index,0,-.5),3.42))
    front=V((x,y,5.65))
    cam.location=cam.location.lerp(front,u)
    aim(cam,V((*point(index,0,0),3.08)).lerp(centre,u))
    cam.data.dof.focus_distance=(1-u)*cam.data.dof.focus_distance+u*((front-centre).length-.41)
    cam.data.dof.aperture_fstop+=u*.031
    for o,p in skirts:
        px=p.x
        if index==3 and abs(p.x-4.45)<.05 and abs(p.y-9)<.1:px-=2.8*u
        if index==1 and abs(p.y+11)<.1 and abs(p.x-4)<.1:px-=2.52*u
        if index==1 and abs(p.y+18)<.1 and abs(p.x-4.1)<.1:px+=3.7*u
        if abs(o.location.x-px)>1e-6:o.location.x=px
inside.last=None
if mode=='collection':
    from valley import bake
    bake(s,dest,cam,camera,inside,interiors,houses,skirts)
if mode=='portrait':
    from valley import portrait
    camera(4);show_houses(3)
    portrait(s,root/'tmp/honey/master')
for number in map(int,args[3:]):
    if cut:
        i,f=divmod(number,100) if mode in ('reveal','peek') else (number,40)
        inside(i,f/(32 if mode=='reveal' else 40))
        if mode=='reveal' and (dest/f'{number:03}.png').exists():continue
        if mode=='interior':
            projection(i)
        render(f'{number:03}')
        continue
    if mode in ('rise','build','taking'):
        if mode=='rise' or 50<=number<=82:
            show_houses(0);flight((number-50 if number>=50 else number)/32)
        else:
            idx=number//100;f=number%100
            camera(4 if idx else 0);show_houses(idx,f/42)
        s.render.use_border=s.render.use_crop_to_border=False
        if mode=='build' and number>=100:
            # Keep the terrain pixel-locked between shots, with room for the eaves and shadows.
            bounds=[None,(.465,1.,.198,.783),(.166,.612,.425,1.),(.468,.876,.45,1.)][idx]
            s.render.use_border=s.render.use_crop_to_border=True
            s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=bounds
        if not (dest/f'{number:03}.png').exists():render(f'{number:03}')
    else:
        camera(min(4,number))
        show_houses(0 if number==0 else number-5 if number>4 else 3)
        projection(number)
        if mode=='master' and number==4:
            # Preserve each part's timing for the editable village timeline.
            for j,house in enumerate(houses):
                for ob,t,d,z,h in house.parts:
                    ob['assembly']=[float(j),float(t),float(d),float(z),float(h)]
            b.context.preferences.filepaths.save_version=0
            b.ops.wm.save_as_mainfile(filepath=str(dest/'The Common.blend'),compress=True)
        render(str(number))
