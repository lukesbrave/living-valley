"""Bake the miniature into native keyframes, including the villagers and focus pulls."""
from math import sin,cos,pi
import bpy as b
import math,random
from orchard import tree
from pasture import sheep
from verge import flowers
from pedestrian import pedestrian

def portrait(s,out):
    cam=s.camera
    r=random.Random(111)
    s.render.use_border=False
    # Preserve the landscape field of view and open the frame above and below.
    cam.data.sensor_fit='HORIZONTAL'
    for j in range(26):
        x=r.choice((-1,1))*r.uniform(3.9,14.5);y=r.uniform(-33,-21)
        tree(x,y,r.uniform(2.9,6.4),r.choice(['amber','gold','green']),j+200)
    for i in range(20):
        x=r.choice((-1,1))*r.uniform(3.5,10)
        y=r.uniform(-26.5,-20.7)
        sheep(x,y,r.uniform(0,6.28),i+613,1.)
    for j in range(22):
        x=r.choice((-1,1))*r.uniform(2.6,8)
        y=r.uniform(-30,-22.)
        flowers(x,y,.81,j+903)
    s.cycles.samples=12
    s.render.resolution_x=1344;s.render.resolution_y=2100
    s.render.filepath=str(out/'portrait.png')
    b.ops.render.render(write_still=True)

def show(o,flag,frame):
    o.hide_viewport=o.hide_render=not flag
    for name in ('hide_render','hide_viewport'):
        o.keyframe_insert(name,frame=frame)

def villagers(s):
    for o in list(s.objects):
        if o.name.startswith('Neighbour '):
            b.data.objects.remove(o,do_unlink=True)
    # Walkers in the printable model use ten native blend shapes per complete stride.
    for j,y in enumerate([-17,-11.7,-5.8,-2.4,3.5,8.1,13.9]):
        direction=(-1)**j
        walker=pedestrian((j+2)%4,0,0,0,None,1.58)
        o=walker.object
        o.name='Villager '+str(j+1)
        o.shape_key_add(name='Standing')
        for k in range(10):
            import pedestrian as maker
            maker.verts=[];maker.faces=[];maker.ids=[]
            maker.pose(walker.who,k*.8,0,(0,0,0))
            phase=o.shape_key_add(name='Stride '+str(k))
            phase.data.foreach_set('co',[value for p in maker.verts for value in p])
            # Bake the stride. Opening the project never needs script execution.
            for cycle in range(-2,45):
                frame=1-j*3+cycle*22+k*2.2
                for shift,amount in ((-2.2,0.),(0,1.),(2.2,0.)):
                    phase.value=amount
                    phase.keyframe_insert('value',frame=frame+shift)
            for key in o.data.shape_keys.animation_data.action.fcurves[-1].keyframe_points:
                key.interpolation='LINEAR'
        for frame in list(range(1,s.frame_end,4))+[s.frame_end]:
            p=(y+direction*(frame-184)/24*.92+29)%58-29
            x=1.55*sin(.29*p+.26)+.628*direction
            dx=1.55*.29*cos(.29*p+.26)
            o.location=(x,p,.011)
            o.rotation_euler.z=(pi if direction==1 else 0)-math.atan(dx)
            o.keyframe_insert('location',frame=frame);o.keyframe_insert('rotation_euler',frame=frame)

        for f,visible in [(1,True),(205,False),(845,True)]:
            show(o,visible,f)

def bake(s,out,cam,camera,inside,interiors,houses,skirts):
    s.frame_start=1;s.frame_end=916;s.render.fps=24
    names=['Rose Cottage','Mill House','Poppy House','Orchard End']
    camera(4)
    wide=cam.copy();wide.data=cam.data.copy();wide.name='On the green'
    s.collection.objects.link(wide)
    s.timeline_markers.new('The lane',frame=1).camera=wide
    s.timeline_markers.new('The commons',frame=845).camera=wide
    for j,house in enumerate(houses):
        start=1+46*j
        s.timeline_markers.new('Build · '+names[j],frame=start)
        for o,t,d,z,h in house.parts:
            f=start+round(t*44)
            count=max(3,round(d*44))
            show(o,False,f);show(o,True,f+1)
            for n in range(count+1):
                a=n/count-1
                rise=1+a*a*(2.36*a+1.36)
                o.scale.z=max(.0001,rise);o.location.z=z+h*(1-rise)
                o.keyframe_insert('scale',index=2,frame=f+n)
                if h:o.keyframe_insert('location',index=2,frame=f+n)
    # Each panel, bookcase and lamp keeps its own editable tracks.
    for j,model in interiors.items():
        start=205+j*160
        inside(j,0)
        lens=cam.copy();lens.data=cam.data.copy();lens.name=names[j]
        s.collection.objects.link(lens)
        s.timeline_markers.new(names[j],frame=start).camera=lens
        s.timeline_markers.new('Inside · '+names[j],frame=start+62)
        moved=[(obj,p) for obj,p in skirts if (j==1 and (abs(p.x-4.)<.01 or abs(p.x-4.1)<.01)) or (j==3 and abs(p.x-4.45)<.01)]
        for k in range(33):
            inside(j,k/32)
            for f in [start+18+k,start+149-k]:
                lens.location=cam.location;lens.rotation_euler=cam.rotation_euler
                lens.data.dof.focus_distance=cam.data.dof.focus_distance
                lens.data.dof.aperture_fstop=cam.data.dof.aperture_fstop
                for prop in ('location','rotation_euler'):lens.keyframe_insert(prop,frame=f)
                for prop in ('focus_distance','aperture_fstop'):lens.data.dof.keyframe_insert(prop,frame=f)
                for o,_ in moved:o.keyframe_insert('location',frame=f)
                for o,_ in model.closed:
                    o.keyframe_insert('location',frame=f)
                    o.keyframe_insert('scale',frame=f)
                    show(o,not o.hide_render,f)
                for _,(o,*_) in model.furniture:
                    o.keyframe_insert('location',index=2,frame=f)
                    o.keyframe_insert('scale',index=2,frame=f)
                    show(o,not o.hide_render,f)
                for o,_,_ in model.lamps:o.data.keyframe_insert('energy',frame=f)
    # Clear the view through the two front plots only for the rear macro shots.
    for house in houses[:2]:
        for o,*_ in house.parts:
            o.visible_camera=True
            show(o,False,525)
            show(o,True,845)
    villagers(s)
    s.frame_set(286)
    s.camera=b.data.objects[names[0]]
    s.cycles.samples=36
    s.render.resolution_x=2224;s.render.resolution_y=1390
    s.render.filepath='//renders/miniature-'
    for screen in b.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
                view.shading.color_type='MATERIAL'
    b.context.preferences.filepaths.save_version=0
    b.ops.wm.save_as_mainfile(filepath=str(out/'The Cotswolds.blend'),compress=True)
