// Offline light probes for each furnished interior and finished shell.
// Voxelise the actual indexed Blender meshes. Each occupied plot gets its own
// two volumes so the unbuilt front cannot cast shadows into the open rooms.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const directory=path.resolve(__dirname,'../../docs');
const src=fs.readFileSync(path.join(directory,'miniatures.js'),'utf8');
const meta=JSON.parse(src.split('\n')[0].slice('window.foldModels='.length,-1));
const raw=zlib.gunzipSync(Buffer.from(src.split('window.foldBytes="')[1].split('"')[0],'base64'));
const X=120,Y=100,Z=104,XY=X*Y,N=XY*Z,unit=10;
const volumes=[];
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
let offset=0;
const unpack=meta.chunks.map(([i,kind,n,m,s,t,name])=>{
 const xyz=new Int16Array(raw.buffer,raw.byteOffset+offset,n*3);
 const index=raw.subarray(offset+10*n,offset+10*n+(n<65536?2:4)*m);
 const tri=n<65536?new Uint16Array(index.buffer,index.byteOffset,m):new Uint32Array(index.slice().buffer,index.byteOffset,m);
 offset+=n*10+index.length+(kind==='walker'?7*n*6:0);
 return {i,kind,n,s,t,name,xyz,tri};
});
if(offset!==raw.length)throw Error('Mesh buffer length mismatch');
const rear=require('./rear.cjs');
for(const b of unpack.slice())if(b.kind==='shell'){
 for(const p of rear(b.i,meta.plots[b.i],b.name,b.t,b.xyz,b.s)){
    unpack.push({...b,xyz:p.xyz,t:p.timing});
 }
}
const rays=Array.from({length:76},(_,i)=>{
 const z=2*(i+.5)/76-1,a=i*2.39996323,r=Math.sqrt(1-z*z);
 const x=Math.cos(a)*r,y=Math.sin(a)*r;
 return Array.from({length:24},(_,k)=>{
    const d=k+1;
    return [Math.round(x*d),Math.round(y*d),Math.round(z*d)];
 });
});
for(let id=0;id<4;id++)for(const rooms of [false,true]){
 const [x0,y0,yaw]=meta.plots[id],cs=Math.cos(yaw),sn=Math.sin(yaw);
 const grid=new Uint8Array(N);
 const probe=new Uint8Array(N*2);
 const pos=(x,y,z,dy=0)=>[((x-x0)*cs+(y-y0)*sn)*unit+60,
    ((y-y0)*cs-(x-x0)*sn+dy)*unit+50,z*unit+2];
 function scan(a,b,c){
   const ab=Math.max(1,Math.ceil(1.8*Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),Math.abs(b[2]-a[2]),
       Math.abs(c[0]-a[0]),Math.abs(c[1]-a[1]),Math.abs(c[2]-a[2]))));
   const bc=Math.max(1,Math.ceil(1.8*Math.max(Math.abs(c[0]-b[0]),Math.abs(c[1]-b[1]),Math.abs(c[2]-b[2]))));
   for(let j=0;j<=ab;j++){
      const r=j/ab,steps=Math.max(1,Math.ceil(bc*r));
      for(let k=0;k<=steps;k++){
         const f=r*k/steps,g=r-f;
         const x=(1-r)*a[0]+g*b[0]+f*c[0],y=(1-r)*a[1]+g*b[1]+f*c[1],z=(1-r)*a[2]+g*b[2]+f*c[2];
         if(x>=0&&x<X&&y>=0&&y<Y&&z>=0&&z<Z)grid[(x|0)+X*(y|0)+XY*(z|0)]=1;
      }
   }
 }
 for(const b of unpack){
    if(b.i!==id||!['shell','rooms'].includes(b.kind))continue;
    if(!rooms&&b.kind==='rooms'||rooms&&b.kind==='shell'&&b.t[0]>.60)continue;
    const v=Array.from({length:b.n},(_,j)=>pos(b.xyz[3*j]/b.s,b.xyz[3*j+1]/b.s,b.xyz[3*j+2]/b.s,b.kind==='rooms'?.164:0));
    for(let j=0;j<b.tri.length;j+=3)scan(v[b.tri[j]],v[b.tri[j+1]],v[b.tri[j+2]]);
 }
 const lights=rooms?meta.lamps[id].map(([x,y,z,power])=>[...pos(x,y,z,.164),power]):[];
 const dark=new Float32Array(N),illum=new Float32Array(N);
 const near=new Uint8Array(N);
 for(let i=XY;i<N-XY;i++)if(grid[i]){
    for(let z=-3;z<=3;z++)for(let y=-3;y<=3;y++){
       const a=i+XY*z+X*y;
       if(a>3&&a+4<N)near.fill(1,a-3,a+4);
    }
 }
 // Precompute the integer ray steps. The one-voxel shell is opaque.
 const w=Float32Array.from({length:24},(_,d)=>.67*Math.exp(-d/5.5)+.33*(1-d/25));
 const pad=24,P=X+pad*2,layer=(Y+pad*2)*P;
 const occ=new Uint8Array(layer*(Z+pad*2));
 const jumps=Int32Array.from(rays.flatMap(r=>r.map(([x,y,z])=>x+y*P+z*layer)));
 for(let z=0;z<Z;z++)for(let y=0;y<Y;y++){
    const k=z*XY+y*X;
    occ.set(grid.subarray(k,k+X),(z+pad)*layer+(y+pad)*P+pad);
 }
 for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++){
   const i=x+y*X+z*XY;
   if(!near[i]||grid[i])continue;
   const base=x+pad+(y+pad)*P+(z+pad)*layer;
   let sum=0;
   for(let k=0;k<jumps.length;k+=24){
      for(let d=0;d<24;d++)if(occ[base+jumps[k+d]]){sum+=w[d];break;}
   }
   dark[i]=sum/rays.length;
   for(const [ax,ay,az,power] of lights){
      const dx=ax-x-.5,dy=ay-y-.5,dz=az-z-.5;
      const sq=dx*dx+dy*dy+dz*dz;
      if(sq>1296)continue;
      let reach=Math.sqrt(sq),shadow=1;
      for(let j=1;j<reach-2.8;j++){
         const t=j/reach;
         if(grid[i+Math.round(dx*t)+Math.round(dy*t)*X+Math.round(dz*t)*XY]){shadow=.09;break;}
      }
      illum[i]+=shadow*(power*.036)/(sq*.01+power*.012+.12);
   }
 }
 // Extrapolate air into the solid surface to prevent seams at corners.
 const blur=(a,b)=>{
   for(let i=XY+X+1;i<N-XY-X-1;i++){
      if(!near[i])continue;
      let sum=0,total=0;
      for(const d of [0,1,-1,X,-X,XY,-XY]){
         if(grid[i+d])continue;
         const w=d===0?3:1;sum+=a[i+d]*w;total+=w;
      }
      b[i]=total?sum/total:0;
   }
 };
 let a=new Float32Array(N),b=new Float32Array(N);
 blur(dark,a);blur(illum,b);
 for(let i=0;i<N;i++){
   if(!near[i])continue;
   probe[2*i]=Math.round(clamp(a[i])*124)*2;
   probe[2*i+1]=Math.round(clamp(b[i]*.52)*62)*4;
 }
 volumes.push(probe);
 console.log('Baked',id,rooms?'interior':'stone',lights.length);
}
const blob=zlib.gzipSync(Buffer.concat(volumes),{level:7}).toString('base64');
fs.writeFileSync(path.join(directory,'lightmaps.js'),'window.foldLight="'+blob+'";\n');
console.log('Packed',blob.length,'bytes');
