"""Small, hand-painted English sheep for the Fold landscape.

Use sheep(x,y,heading,seed) inside Blender. Angles in radians, facing -Y at zero.
The return value is one mesh object with its origin on the turf between the hooves.
Pass seeds 0,3,6,... for heads up, the rest of the flock graze. The generator
uses local random streams so adding a flock does not alter other scenery.
"""
from math import cos, sin, pi, radians
from random import Random

import bpy
from mathutils import Matrix, Vector

def _clay(tone):
    name = 'Pasture · ' + tone
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = tuple((int(tone[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1.,)
        mat.use_nodes = True
        node = mat.node_tree.nodes.get('Principled BSDF')
        node.inputs['Base Color'].default_value = mat.diffuse_color
        node.inputs['Roughness'].default_value = .88
        node.inputs['Specular IOR Level'].default_value = .17
    return mat

def sheep(x, y, heading, seed, size=1.0):
    """Add one lightweight model sheep to the current scene, without any operators."""
    pick = Random(seed)
    d = pick.uniform
    grazing = seed % 3 != 0
    wool = pick.choice(['e9dec3', 'e8dbc1', 'efe5ce'])
    light = pick.choice(['ece1ca', 'eee5d0', 'f1e6cf'])
    sock = '39312f'
    hoof = '242125'
    cheek = '463933'
    vertices, faces, materials, indices = [], [], {}, []
    identity = Matrix.Identity(4)
    move = Matrix.Translation
    def rot(deg, axis):
        return Matrix.Rotation(radians(deg), 4, axis)
    def blob(centre, dims, tone, space=identity, n=8, puff=0.):
        # Latitude rings with a slight uneven, hand-felted relief.
        t = space @ move(centre)
        start = len(vertices)
        orig = len(faces)
        m = n // 2
        for j in range(1,m):
            phi = pi * (j/m-.5)
            for i in range(n):
                angle = 2*pi*i/n
                uneven = 1. + (puff * d(-1,1) if puff else 0.)
                pt = Vector((dims[0]*cos(phi)*cos(angle), dims[1]*cos(phi)*sin(angle), dims[2]*sin(phi)))
                vertices.append(t @ (pt * uneven))
        bottom = len(vertices)
        for sign in (-1,1):
            vertices.append(t @ Vector((0,0,dims[2]*sign)))
        for k in range(n):
            a = start+k
            b = start+(k+1)%n
            faces.append((bottom,b,a))
            for j in range(m-2):
                faces.append((a,b,b+n,a+n))
                a += n
                b += n
            faces.append((bottom+1,a,b))
        idx = materials.setdefault(tone, len(materials))
        indices.extend([idx] * (len(faces)-orig))
    def taper(start, end, width, tone):
        a,b = Vector(start),Vector(end)
        basis = move((a+b)/2) @ (b-a).to_track_quat('Z','Y').to_matrix().to_4x4()
        blob((0,0,0), (width,width, (b-a).length*.59), tone, basis)

    # Pointed pasterns, black socks and split hooves. Offset the front legs on a grazer.
    for side in (-1,1):
        for end in (-1,1):
            elbow = (.146*side, end*.323, .312)
            foot = (.158*side, end*.339 + d(-.038,.038) + (.081*side if grazing and end<0 else 0.), .041)
            fetlock = (foot[0], foot[1]+.021,.102)
            taper(elbow,fetlock,.036,sock)
            taper(fetlock,foot,.031,sock)
            blob((foot[0],foot[1]-.012,.034), (.037,.046,.034),hoof)
            blob((elbow[0],elbow[1],.326),(.081,.091,.117),wool)
    spread = d(.985,1.045)
    blob((0,.005,.566),(.315*spread,.538,.333),wool,n=22,puff=.045)
    # Scalloped tips, each low puff buried well into the main fleece.
    for band in range(6):
        t = (band-2.5)*.157
        arc = (1-(t/.53)**2)**.5
        count = round(8*arc)
        for i in range(count):
            a = pi*1.48*(i/(count-1)-.5) + d(-.08,.08)
            r = d(.092,.125)
            blob(((.313*spread*arc-r*.69)*sin(a),
                  t + d(-.036,.036), .566+(.339*arc-r*.71)*cos(a)),
                 (r,1.25*r,r),pick.choice([wool,wool,light]),puff=.065)
    blob((0,.513,.583),(.079,.081,.128),light,n=10,puff=.06)

    # Offset the head and neck in one frame. The muzzle reaches the grass in a graze.
    neck = move((0,-.30,.56)) @ rot(d(-15,15),'Z')
    tilt = d(39.,43.) if grazing else d(1.,10.)
    offset = (0,-.353,.222-.56) if grazing else (0,-.288,.187)
    head = neck @ move(offset) @ rot(d(-16,16),'Z') @ rot(tilt,'X') @ rot(d(-7,7),'Y')
    pivot = Vector(offset)
    tx = neck @ move(pivot*.53) @ pivot.to_track_quat('Z','Y').to_matrix().to_4x4()
    blob((0,0,0),(.165,.162,.51*pivot.length),wool,tx,14,.05)
    blob((0,.038,.008),(.119,.155,.133),sock,head,14)
    blob((0,-.069,-.043),(.097,.141,.093),cheek,head,12)
    blob((0,-.167,-.066),(.077,.058,.058),sock,head,10)
    for side in (-1,1):
        ear = head @ move((.089*side,.071,.055)) @ rot(side*d(-4,22),'Y') @ rot(side*d(5,20),'Z')
        blob((.076*side,0,0),(.109,.054,.034),sock,ear,10)
        blob((.087*side,-.018,.018),(.079,.031,.014),'856354',ear,8)
        blob((.094*side,-.074,.011),(.014,.015,.015),'151418',head)
        blob((.034*side,-.216,-.053),(.011,.009,.009),hoof,head,6)
    for i in (-1,0,1):
        blob((i*.063,.061,.117-.014*abs(i)),(.084,.117,.064),light,head,10,.09)

    mesh = bpy.data.meshes.new('Pasture fleece')
    mesh.from_pydata(vertices, [], faces)
    for tone in materials:
        mesh.materials.append(_clay(tone))
    mesh.polygons.foreach_set('material_index',indices)
    mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
    mesh.update()
    obj = bpy.data.objects.new('Grazing ewe' if grazing else 'Standing ewe',mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location=(x,y,0)
    obj.scale=(size,)*3
    obj.rotation_euler.z=heading
    return obj
