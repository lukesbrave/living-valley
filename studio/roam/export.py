"""Export the miniature for one camera. See README.md for build instructions."""
import base64, gzip, json
import bpy
import numpy as np
from rooms import House
from pedestrian import pedestrian
from pasture import sheep

garden = dict(flowers=[], bushes=[], trees=[])
def flowers(*args): garden['flowers'].append(args)
def bush(*args): garden['bushes'].append(args)
def tree(*args): garden['trees'].append(args)

def timing(o, start, duration, pivot, lift, side):
    """One forward sequence per home. Front and near roof are the final trades."""
    n=o.name.split('.')[0]
    layer=o.get('layer','fixed')
    if side>=0:
        if n=='Exposed floor joists': return .081,.119,0,0
        if n=='Room lining': return .086+side*.018,.114,pivot,0
        if n=='Exposed attic': return .198,.094,3.295,0
        base=[.14,.183,.283][side]
        return base+start*.306,max(.061,duration*.41),pivot,min(.46,lift+.13)
    if n=='Foundations':return 0,.107,0,0
    if layer=='wing':return .616+start*.32, max(.055,duration*.42),pivot,lift
    if layer=='face':
        if n=='Limewash':return .638+start,.092,0,0
        if n=='Geraniums':return .912+(start-.69)*.55,.068,pivot,.16
        if n=='Stone reveals':return .693+(start-.331)*.967,.097,pivot,lift
        if n=='Window box':return .838+(start-.54)*.47,.088,pivot,lift
        if n=='Limestone' and start<.26:return .653+start*.376,.066,pivot,lift
        if n=='Climbing rose':return .85+(start-.6)*.46,.103,0,0
        if n=='Oak door':return .849,.087,pivot,lift
        return .693+start*.236,max(.052,duration*.373),pivot,lift
    if layer=='lid':
        if n=='Sarking' and start==.343:return .742,.115,pivot,.43
        if n=='Stone slates' and start<.59:return .776+(start-.381)*.766,.065,pivot,.47
        if n=='Verge' and start<.59:return .825,.084,pivot,lift
        return .716+start*.235,max(.048,duration*.32),pivot,lift
    if n=='Chimney':return .799+(start-.59),.113,pivot,lift
    if n=='Pot':return .895+(start-.74),.065,pivot,lift
    if n=='Ridge':return .897,.084,pivot,.65
    if n=='Gable':return .167,.117,pivot,0
    if n=='Cottage':return .033,.132,0,0
    if n=='Limestone':return .034+start*.55,.073,pivot,lift
    if n=='Quoins':return .06,.128,pivot,0
    if n in ('Sarking','Stone slates','Verge'):return .181+(start-.343)*.47,.084,pivot,lift
    return .11+start*.34,.102,pivot,lift

def array(seq,key,k,dtype=np.float32):
    a=np.empty(len(seq)*k,dtype=dtype)
    seq.foreach_get(key,a)
    return a.reshape(-1,k)

def vertices(mesh):
    return array(mesh.vertices,'co',3)
def quantized(x,k):
    assert np.max(np.abs(x))*k<32767
    return np.round(x*k).astype('<i2')

def village(plots,houses,root):
    data=bytearray()
    meta=dict(plots=plots, garden=garden, chunks=[], lamps=[])
    objects={p[0] for h in houses for p in h.parts}
    rest=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in objects and not o.name.startswith('Wolds')]
    # Single material per solid in the Blender builders. Positions share indices.
    parts=[]
    for i,(lot,h) in enumerate(zip(plots,houses)):
        room=House(i,lot,h)
        meta['lamps'].append([list(o.location)+[power] for o,power,_ in room.lamps])
        parts.extend((o,i,'shell',timing(o,t,d,z,l,-1)) for o,t,d,z,l in h.parts)
        parts.extend((o,i,'rooms',timing(o,t,d,z,l,j)) for j,(o,t,d,z,l) in room.furniture)
    parts.extend((o,-1,'garden',None) for o in rest)
    for o,i,kind,t in parts:
        for m in o.modifiers:
            m.segments=1
            if m.width<.013 or o.name.startswith(('Climbing','Detail','Limestone','Quoins','Window box')):m.show_viewport=False
    deps=bpy.context.evaluated_depsgraph_get()
    def write(o,i,kind,t,actor=None):
        ev=o.evaluated_get(deps) if kind not in ('walker','sheep') else o
        mesh=ev.data
        v=vertices(mesh)
        if kind=='garden' and len(v)==8 and v[:,0].min()<-120:return
        if kind=='garden' and v[:,0].min()<-120:
            # Discard the large backing plane. The live meadow is textured.
            v[:8]=0
        if kind not in ('walker','sheep'):
            v+=np.array(o.location)
        tris=array(mesh.loop_triangles,'vertices',3,np.int32)
        ids=array(mesh.loop_triangles,'material_index',1,np.int32)
        colors=np.zeros((len(v),4),np.uint8)
        palette=[]
        for m in mesh.materials:
            rgb=[round(min(1,max(0,float(c)))**(1/2.2)*255) for c in m.diffuse_color[:3]]
            p=m.node_tree.nodes.get('Principled BSDF')
            glow=p.inputs['Emission Strength'].default_value if p else 0
            palette.append(rgb+[int(min(255,glow*112))])
        colors[tris.ravel()]=np.asarray(palette,np.uint8)[np.repeat(ids.ravel(),3)]
        k=220 if kind=='walker' else 16000 if kind=='sheep' else 630 if kind=='garden' else 1710
        pos=quantized(v,k)
        tri=tris.astype('<u2' if len(v)<65536 else '<u4')
        meta['chunks'].append([i,kind,len(v),len(tri)*3,k,t,o.name.split('.')[0]])
        data.extend(pos.tobytes());data.extend(colors.tobytes());data.extend(tri.tobytes())
        if actor:
            for j in range(1,8):
                actor.pose(0,0,0,j/8)
                data.extend(quantized(vertices(actor.object.data),k).tobytes())
    for p in parts:write(*p)
    for i in range(4):
        actor=pedestrian(i,0,0,0,0)
        write(actor.object,i,'walker',None,actor)
    for i in (0,1):write(sheep(0,0,0,i),i,'sheep',None)
    meta['chunks']=[list(x) for x in meta['chunks']]
    payload=base64.b64encode(gzip.compress(data,compresslevel=6,mtime=0)).decode('ascii')
    target=root/'docs'/'miniatures.js'
    target.write_text('window.foldModels='+json.dumps(meta,separators=(',',':'))+';\nwindow.foldBytes="'+payload+'";\n')
    for label in ['rooms','shell','garden','walker','sheep']:
        chunks=[x for x in meta['chunks'] if x[1]==label]
        print(label,len(chunks),sum(x[2] for x in chunks),'verts',sum(x[3] for x in chunks)//3,'tris')
    print('Exported',len(data),len(payload),flush=True)
