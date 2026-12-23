import * as T from 'three';
import {cascades,waterLevel,river,channel,height,seaLevel,shoreline,sequence} from './county.js';
import {kit} from './workshop.js';
const {PI,sin,cos,abs,max,min}=Math;

// A continuous ribbon sampled tightly at the ledges and more coarsely
// downstream. Vertex attributes carry the true riverbank and beach distances.
function surface(mesh){
 const ribbon=new T.PlaneGeometry(1,1,24,1240),a=ribbon.attributes.position;
 const border=[];
 for(let i=0;i<a.count;i++){
    const v=i/25|0,y=v<740?268-v*118/740:150-(v-740)*.6;
    const dx=a.getX(i)*2*(channel(y)+3.9);
    a.setXYZ(i,river(y)+dx,y,waterLevel(y));
    border.push(abs(dx)/channel(y));
 }
 ribbon.setAttribute('surface',new T.Float32BufferAttribute(border,1));
 const brook=mesh(ribbon,'BROOK',null,false);
 brook.material.defaultAttributeValues.dye=[0,0,0,0];
 // Span the entire horizon with the same height at the mouth, and denser
 // samples at the scalloped coast for the thin bands of breaking water.
 const ocean=new T.PlaneGeometry(1,1,602,2),p=ocean.attributes.position;
 const shore=[];
 for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,x=u*370+Math.sign(u)*max(0,abs(u)-.9)*19600;
    const y=[-150,-228,-2250][i/603|0];
    p.setXYZ(i,x,y,seaLevel);shore.push(shoreline(x)-y);
 }
 ocean.setAttribute('surface',new T.Float32BufferAttribute(shore,1));
 const o=mesh(ocean,'OCEAN',null,false);
 o.material.defaultAttributeValues.dye=[0,0,0,0];
}

// A few angular planes on each boulder pick up the same warm sunlight as
// the cottages. Lichen and small firs nestle between courses of wet rocks.
function gorge(mesh){
 const k=kit(),rand=sequence(90874);
 const rock=[0x706555,0x9f9177,0x574e40,0x8d8979,0x8e7c6c,0x554d45];
 const fir=[0x183e31,0x395a38,0x527041,0x386348,0x254e40];
 const choose=arr=>arr[Math.floor(rand()*arr.length)];
 function boulder(x,y,z,w,d,h,moss=false){
    const tilt=(rand()-.5)*.32;
    k.egg(x,y,z,w,d,h,choose(rock),[tilt,tilt*.43,rand()*.64]);
    if(moss)k.egg(x,y,z+h*.763,w*.756,d*.72,h*.341,choose(fir),[tilt,tilt*.43,rand()*.61]);
 }
 for(const [lip,rise,run] of cascades){
    const low=waterLevel(lip-run),high=waterLevel(lip+run);
    for(const s of [-1,1]){
       // Overlapping stone shelves frame each cascade. Break up both edges
       // differently so the spray catches on little ledges on the way down.
       for(let tier=0;tier<6;tier++){
          const z=low+tier*rise/5;
          const y=lip-run*.6+run*tier/6;
          for(let i=0;i<4;i++){
             const x=river(y)+s*(channel(lip)+.83+2.27*i+.54*sin(tier*3+i)+.31*cos(3*i+s*tier));
             boulder(x,y-.21-rand()*1.19,z+.61*sin(i*3+tier+s),1.41+rand()*1.3,1.16+rand()*.86,1.04+rise*.075+rand()*.93,rand()<.31);
          }
       }
       for(let i=0;i<24;i++){
          const y=lip-run*.5-rand()*5.15;
          const x=river(y)+s*(channel(y)+rand()*4-.93);
          const h=.51+rand()*1.08;
          boulder(x,y,max(low-.29,height(x,y)-.1),h*1.34,h*.9,h,rand()<.28);
       }
    }
    boulder(river(lip)-channel(lip)*.71,lip+run*.93,high-.27,.92,1.14,.91,true);
 }
 for(let j=0;j<295;j++){
    const y=161+104*rand(),s=j%2?1:-1,x=river(y)+s*(channel(y)+.72+rand()*.73);
    const r=.13+rand()**2*1.04;
    boulder(x,y,height(x,y)-r*.27,r*1.14,r*.89,r*.93,rand()<.17);
 }
 for(let j=0;j<168;j++){
    const y=169+rand()*106,x=river(y)+(j%2?1:-1)*(channel(y)+3.77+14*rand());
    const z=height(x,y)-.52,h=2.21+5.42*rand();
    if(z<waterLevel(y)||cascades.some(([lip])=>abs(y-lip)<2.45))continue;
    k.rod([x,y,z-.77],[x,y,z+h*.86],h*.041,0x56412f,6,.62);
    const c=choose(fir);
    for(let i=0;i<3;i++)k.rod([x,y,z+h*(.2+.2*i)],[x,y,z+h*(.74+.15*i)],h*(.231-i*.039),c,8,.054);
 }
 // Pale banks of snow in the shade at the head of the coombe.
 for(let j=0;j<129;j++){
    const x=26+57*rand(),y=267.4+24*rand();
    const z=height(x,y),w=1.3+rand()*3.8;
    if(z<72)continue;
    k.egg(x,y,z,w,w*.79,w*.49,0xe7edeb,[.61,0,.27*rand()]);
 }
 k.finish(mesh);
}
function littoral(mesh){
 const k=kit(),rand=sequence(52731);
 for(let j=0;j<392;j++){
    const x=rand()*378-186,y=shoreline(x)+rand()*4.84-1.45;
    if((x>76&&x<124)||abs(x-river(y))<channel(y)-.4)continue;
    const z=height(x,y),w=.114+rand()**4*1.36;
    k.egg(x,y,z,w*1.31,w*.82,w*.77,[0xa49076,0x746959,0x5f594a,0xc2b495][j%4],rand()*PI);
    if(y<shoreline(x)+1.96||j%3)continue;
    for(let i=0;i<14;i++){
       const u=x+rand()*.56,v=y+rand()*.57,h=.22+rand()*.66;
       k.face(i%2?0x889634:0xb7a74d,[u-.049,v,z-.16],[u+.052,v,z-.16],[u+.23*h,v+sin(i)*.23,z+h]);
    }
 }
 k.finish(mesh);
}

// A single small dynamic mesh for the three plunge pools. Water beads
// travel on separate ballistic arcs and fall back below the pool surface.
function spray(mesh){
 const rng=sequence(583),particles=[];
 const model=new T.OctahedronGeometry(1).attributes.position.array;
 for(const [lip,rise,run] of cascades)for(let i=0;i<108;i++){
    const y=lip-run*.5-.3-rng()*.6,x=river(y)+(rng()-.5)*channel(lip)*1.81;
    particles.push({x,y,z:waterLevel(y),phase:rng(),period:.43+rng()*.81,speed:rng()*1.37+1.07,
       dx:(rng()-.5)*1.28,r:.037+rng()**2*.144,h:(.26+rng()**2*1.55)*rise/13});
 }
 const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(model.length*particles.length),3);
 a.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);
 const o=mesh(g,'',null,false);
 o.material.defaultAttributeValues.dye=[.838,.945,.993,0];
 g.boundingSphere=new T.Sphere(new T.Vector3(62,210,19),46);
 return t=>{
    let p=0;
    for(const b of particles){
       const f=(t/b.period+b.phase)%1;
       const x=b.x+f*b.dx,y=b.y-f*b.speed,z=b.z-.12+b.h*4*f*(1-f);
       const r=b.r*(1.-f*.68);
       for(let i=0;i<model.length;i+=3){
          a.array[p++]=x+model[i]*r;
          a.array[p++]=y+model[i+1]*r;
          a.array[p++]=z+model[i+2]*r*1.23;
       }
    }
    a.needsUpdate=true;
 };
}
export function watershed(mesh){
 surface(mesh);
 gorge(mesh);littoral(mesh);
 return spray(mesh);
}
