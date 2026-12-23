import {lots,doors} from './lanes.js';
import {threshold} from './routines.js';
import * as T from 'three';
import {train} from './roses.js';
import rear from './rear.cjs';

// An individual slate has many bevel vertices. Give all vertices in a
// connected piece the very same start time so the edges stay together.
function ripple(part,cue,v,centre){
 const n=part.xyz.length/3,ids=part.idx;
 const parents=Uint32Array.from({length:n},(_,i)=>i);
 function find(k){
    while(parents[k]!==k){parents[k]=parents[parents[k]];k=parents[k];}
    return k;
 }
 for(let j=0;j<ids.length;j+=3){
    const k=find(ids[j]);parents[find(ids[j+1])]=k;parents[find(ids[j+2])]=k;
 }
 for(let k=0;k<n;k++){
    const base=find(k),x=part.xyz[3*base]/part.scale-centre;
    const delay=.036*T.MathUtils.clamp(.5+x*.099,0,1)+.004*Math.sin(base*552.271);
    cue[(v+k)*4]+=delay;
 }
}

export async function inflate(text){
 const bin=atob(text),raw=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)raw[i]=bin.charCodeAt(i);
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// Values shared with the surface shader. Preserve the individual paint swatches
// on mixed pieces such as the casements and timber window surrounds.
const timber=new Set([0x593520,0x744029,0x764328,0x633923,0x6c3f2a,0x69351e,0xa45b34,0x985d35,0x905833,0x704220,0x864a2c]);
function surface(kind,name,c){
 if(c===0x23313b||c===0x455655||c===0x82421e||c===0xe9944d)return 4;
 if(c===0xc49545||c===0x292928)return 5;
 if(timber.has(c)||name==='Oak door'||name==='Sarking'||name==='Verge')return 3;
 if(name==='Stone slates'||name==='Ridge')return 2;
 if(kind==='shell')return ['Climbing rose','Geraniums','Window box'].includes(name)?0:1;
 if(kind==='rooms'&&/upholstery|quilt|velvet|pillow|settee|chair|sofa|bed|wool|carpet|cushion/i.test(name))return 6;
 return 0;
}
export async function loadWorld(){
 const meta=window.foldModels;
 const [source,light]=await Promise.all([inflate(window.foldBytes),inflate(window.foldLight)]);
 delete window.foldBytes;delete window.foldModels;delete window.foldLight;
 const stride=120*100*104*2;
 if(light.byteLength!==stride*8)throw Error('Incomplete cottage light field');
 meta.probes=Array.from({length:8},(_,i)=>{
    const data=new T.Data3DTexture(new Uint8Array(light,i*stride,stride),120,100,104);
    data.format=T.RGFormat;data.type=T.UnsignedByteType;
    data.minFilter=data.magFilter=T.LinearFilter;data.needsUpdate=true;return data;
 });
 let at=0;
 const read=(Type,count)=>{
   const start=at;at+=count*Type.BYTES_PER_ELEMENT;
   if(start%Type.BYTES_PER_ELEMENT)return new Type(source.slice(start,at));
   return new Type(source,start,count);
 };
 const batches=new Map();
 let gravel=0;
 for(const [i,kind,n,indices,scale,timing,name] of meta.chunks){
    let type=kind;
    if(type==='garden'&&name==='Gravel'){type='lane';gravel++;}
    const tag=type+i;
    if(!batches.has(tag))batches.set(tag,{id:i,type,parts:[],size:0,count:0});
    const b=batches.get(tag);
    const xyz=read(Int16Array,n*3),dye=read(Uint8Array,n*4);
    const idx=read(n<65536?Uint16Array:Uint32Array,indices);
    function add(vertices){
       const part=train({dye,idx,name,scale,...vertices});
       if(type==='garden'&&indices<10000)part.bed=gravel/2-2;
       b.parts.push(part);
       b.size+=part.xyz.length/3;b.count+=part.idx.length;
    }
    add({xyz,timing});
    if(kind==='shell')for(const part of rear(i,meta.plots[i],name,timing,xyz,scale))add(part);
    if(kind==='walker'){
       b.steps=[xyz];for(let j=1;j<8;j++)b.steps.push(read(Int16Array,n*3));
    }
 }
 if(at!==source.byteLength)throw Error('Unexpected village mesh length');
 for(const b of batches.values()){
    const geo=new T.BufferGeometry(),pos=new Float32Array(b.size*3),dye=new Uint8Array(b.size*4);
    const animated=['rooms','shell'].includes(b.type);
    const paint=new Uint8Array(b.size);
    const cue=animated?new Float32Array(b.size*4):null;
    const indices=b.size<65536?new Uint16Array(b.count):new Uint32Array(b.count);
    const fences=[[],[],[],[]];
    let v=0,j=0;
    for(const part of b.parts){
       for(let k=0;k<part.xyz.length;k++)pos[v*3+k]=part.xyz[k]/part.scale;
       dye.set(part.dye,v*4);
       for(let k=0;k<part.dye.length;k+=4){
          const c=(part.dye[k]<<16)|(part.dye[k+1]<<8)|part.dye[k+2];
          paint[v+k/4]=surface(b.type,part.name,c);
       }
       for(let k=0;k<part.idx.length;k++)indices[j++]=v+part.idx[k];
       if(part.bed>=0){
          for(const k of part.idx)fences[part.bed].push(v+k);
       }
       if(animated){
          const count=part.xyz.length/3;
          for(let k=0;k<count;k++)cue.set(part.timing,(v+k)*4);
          if(['Stone slates','Limestone','Ridge'].includes(part.name))ripple(part,cue,v,meta.plots[b.id][0]);
       }
       v+=part.xyz.length/3;
    }
    geo.setIndex(new T.BufferAttribute(indices,1));
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('dye',new T.BufferAttribute(dye,4,true));
    geo.setAttribute('surface',new T.BufferAttribute(paint,1));
    if(cue)geo.setAttribute('cue',new T.BufferAttribute(cue,4));
    geo.computeBoundingSphere();
    // Distant roofs share positions with the full models. Skip the tiny
    // bevels and petal triangles once they are smaller than a pixel.
    function subset(index){
       const out=new T.BufferGeometry();
       for(const [name,attr] of Object.entries(geo.attributes))out.setAttribute(name,attr);
       out.setIndex(index);out.boundingSphere=geo.boundingSphere;return out;
    }
    if(b.type==='garden')b.fences=fences.map(subset);
    if(b.type==='shell'){
       const keep=[],a=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
       for(let i=0;i<indices.length;i+=3){
          a.fromArray(pos,indices[i]*3);
          u.fromArray(pos,indices[i+1]*3).sub(a);v.fromArray(pos,indices[i+2]*3).sub(a);
          if(u.cross(v).lengthSq()>.00035)keep.push(indices[i],indices[i+1],indices[i+2]);
       }
       b.far=subset(keep);
    }
    b.geo=geo;delete b.parts;
 }
 return {batches,...meta};
}

export function cottages(model,mesh){
 const original=model.plots.map(([x,y,a],type)=>({x,y,a,z:0,type,i:0}));
 const homes=[...original,...lots].map((site,id)=>{
    const {x,y,a,z,type:i}=site;
    const clock={value:site.i?1:0};
    const modelShell=model.batches.get('shell'+i);
    const shell=mesh(modelShell.geo,'BUILD',clock);
    const rooms=mesh(model.batches.get('rooms'+i).geo,'BUILD ROOM',clock,false);
    const source=original[i],turn=a-source.a;
    // Reuse the exact Blender models, including their joinery, light probes,
    // per-piece timing and rooms, without duplicating the vertex data.
    function place(o,dy=0){
       o.rotation.z=turn;
       o.position.set(x-source.x*Math.cos(turn)+source.y*Math.sin(turn)-dy*Math.sin(a),
          y-source.x*Math.sin(turn)-source.y*Math.cos(turn)+dy*Math.cos(a),z);
       o.updateMatrix();
       if(o.userData.cast)o.userData.cast.matrixWorldNeedsUpdate=true;
    }
    place(shell);place(rooms,.164);
    if(site.i)place(mesh(model.batches.get('garden-1').fences[i]));
    const wash=[0xffffff,0xfff6db,0xefd9bc,0xffe1c5,0xf3eccc,0xf2eed4][site.i];
    for(const o of [rooms,shell]){
       Object.assign(o.material.uniforms,{
          cottage:{value:new T.Vector4(x,y,Math.cos(a),Math.sin(a))},
          houseLevel:{value:z},wash:{value:new T.Color(wash).convertLinearToSRGB()},
          lighting:{value:model.probes[i*2+Number(o===rooms)]}
       });
    }
    const front=(nx,ny,dz=0)=>new T.Vector3(x+nx*Math.cos(a)-ny*Math.sin(a),y+nx*Math.sin(a)+ny*Math.cos(a),z+dz);
    // The original Blender batch also includes the porch pots and lamps.
    // Rotate only the panel and its hardware, including in the shadow pass.
    const entrance={value:new T.Vector3(doors[i],-threshold(i),0)};
    shell.material.uniforms.entrance=entrance;
    shell.userData.cast.material.uniforms.entrance=entrance;
    shell.userData.cast.material.uniforms.cottage=shell.material.uniforms.cottage;
    const home={...site,clock,shell,rooms,front,entrance,height:[8.68,9.185,7.955,9.395][i],
       chimney:front([2.318,-2.434,2.56,2.272][i],.42,[8.68,9.185,7.955,9.395][i]),
       detail(eye){
          shell.geometry=Math.hypot(eye.x-x,eye.y-y,eye.z-z)>109?modelShell.far:modelShell.geo;
       }};
    return home;
 });
 mesh(model.batches.get('garden-1').geo);
 mesh(model.batches.get('lane-1').geo,'GRAVEL',null,false);
 return homes;
}
