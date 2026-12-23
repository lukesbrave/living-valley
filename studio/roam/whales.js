import * as T from 'three';
import {kit,locate,show} from './workshop.js';
import {sequence,smooth,seaLevel as sea} from './county.js';
const {PI,cos,sin,abs,sqrt}=Math;
const tau=2*PI,ink=0x172b3a,white=0xf5f2dc,blue=0x35556b;

// Loft the spine from the tailstock towards the blunt tip of the rostrum.
// The pale lower jaw and throat are scored with longitudinal pleats.
function humpback(mesh,calf){
 const k=kit(),slate=calf?0x53788a:blue;
 const sections=[[-4.76,.21,.13,.02],[-4.29,.22,.29,.04],[-3.76,.27,.43,.05],
    [-3.11,.42,.61,.1],[-2.34,.68,.84,.12],[-1.48,.92,1.12,.12],[-.49,1.13,1.27,.08],
    [.55,1.24,1.35,0],[1.59,1.2,1.29,-.03],[2.5,1.16,1.12,-.09],[3.39,1.01,.91,-.08],
    [4.1,.79,.72,-.05],[4.59,.46,.47,0],[4.83,.17,.24,.06],[4.88,0,0,.11]];
 const point=(i,a,offset=0)=>{
    const [x,w,h,z]=sections[i];
    return [x,(w+offset)*sin(a),z+(h+offset)*cos(a)];
 };
 // Parameterise every ring around the same two colour seams so that
 // the countershading follows the curve from the chin to the flukes.
 const edge=i=>2.88-1.11*smooth(1,12,i);
 function ring(i,j){
    const side=j<=16?1:-1,u=side===1?j:32-j;
    const angle=u<=10?edge(i)*u/10:edge(i)+(PI-edge(i))*(u-10)/6;
    return point(i,side*angle);
 }
 for(let j=0;j<32;j++)for(let i=0;i<sections.length-1;i++){
    const belly=j>=10&&j<22;
    const shade=belly?(i>6&&j%2?0xdbe4df:white):j<4||j>27?slate:calf?0x436476:0x29475a;
    k.face(shade,ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1));
 }
 for(const side of [-1,1]){
    const s=side;
    for(let i=8;i<14;i++){
       const angle=j=>s*(1.77-.11*(j-8)+.07*sin(j-8));
       k.rod(point(i,angle(i),.013),point(i+1,angle(i+1),.013),.036,ink,6);
       for(let j=0;j<3;j++){
          const p=point(i,s*(.21+.37*j),.006);
          const r=.068+.018*cos(i*3+j);
          k.egg(...p,r,r,r,calf?0x7d9ba5:0x536f7e);
       }
    }
    for(let j=0;j<7;j++)for(let i=6;i<13;i++){
       const pleat=row=>point(row,s*(PI-(PI-edge(row))*(.061+j*.14)),.003);
       k.rod(pleat(i),pleat(i+1),.014,0xa3bfc4,5);
    }
    k.egg(1.86,1.166*s,-.218,.202,.057,.165,slate);
    k.egg(1.88,1.201*s,-.221,.141,.085,.127,0x101d25);
    k.egg(1.932,1.281*s,-.174,.037,.021,.037,white);
    k.egg(1.86,.102*s,1.207,.173,.075,.025,ink,[0,.21,0]);
 }
 for(const s of [-1,1]){
    const base=[-2.74,.1*s,.79],peak=[-2.52,0,1.54],front=[-1.21,.13*s,1.06];
    k.face(slate,base,[-2.36,.074*s,1.07],peak,front);
    k.face(slate,peak,front,[-1.21,0,1.08]);
    k.face(slate,peak,[-2.36,.074*s,1.07],[-2.36,0,1.07]);
 }
 // Each foil has a rounded leading edge, swept trailing edge and a
 // subtly scalloped pale underside. The two flukes meet at a V notch.
 function foil(s,rows,fluke){
    for(let j=0;j<rows.length-1;j++){
       const pt=(i,u)=>{
          const [y,x,w,z,h]=rows[i];
          return [x+w*cos(u),s*y,z+h*sin(u)];
       };
       for(let i=0;i<10;i++){
          const a=tau*i/10,b=tau*(i+1)/10;
          const tint=i<5?(fluke||j<2?slate:0xa8c2ca):i===5||i===9?ink:white;
          k.face(tint,pt(j,a),pt(j+1,a),pt(j+1,b),pt(j,b));
       }
    }
 }
 for(const s of [-1,1]){
    foil(s,[[0,-4.7,.39,0,.13],[.33,-4.99,.74,.02,.156],[.76,-5.15,.88,.067,.152],
       [1.28,-5.28,.76,.125,.116],[1.78,-5.53,.56,.196,.085],[2.28,-5.82,.36,.228,.073],
       [2.68,-6.11,.18,.27,.046],[2.88,-6.33,.015,.31,.004]],true);
    foil(s,[[.93,.74,.5,-.28,.164],[1.34,.65,.51,-.29,.21],[1.89,.38,.47,-.31,.169],
       [2.48,-.06,.477,-.39,.13],[3.22,-.71,.406,-.48,.109],[3.69,-1.24,.282,-.46,.075],
       [4.04,-1.69,.14,-.4,.044],[4.23,-2.02,0,-.32,0]],false);
 }
 const whale=k.finish(mesh),attr=whale.geometry.attributes.position,rest=attr.array.slice();
 attr.setUsage(T.DynamicDrawUsage);
 whale.rotation.order='ZYX';
 // Bend the tailstock and flap the long pectorals about their roots.
 // Both the colour and shadow passes read this same deformed skin.
 const skin=[];
 for(let i=0;i<attr.count;i++){
    const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2];
    if(x< -2.31)skin.push({i,x,y,z,weight:smooth(2,4.75,-x)});
    else if(x>=-2.02&&abs(y)>1.24)skin.push({i,x,y,z,weight:0});
 }
 return (p,size,pitch,roll,tail,fin)=>{
    show(whale,!!p);
    if(!p)return;
    for(const {i,x,y,z,weight} of skin){
       if(weight){
          const a=weight*tail;
          attr.setXYZ(i,-2.31+(x+2.31)*cos(a)+z*sin(a),y,z*cos(a)-(x+2.31)*sin(a));
       }else{
          const a=fin*(y<0?-1:1),r=y-(y<0?-1.24:1.24);
          attr.setXYZ(i,x,y+r*(cos(a)-1)-(z+.29)*sin(a),-.29+r*sin(a)+(z+.29)*cos(a));
       }
    }
    attr.needsUpdate=true;
    whale.scale.setScalar(size);
    whale.rotation.x=roll;whale.rotation.y=pitch;
    locate(whale,p);
 };
}

// A low crown at the waterline breaks up into progressively smaller
// droplets on ballistic paths. All droplets share one dynamic mesh.
function spray(mesh,seed,spout=false,delay=0.51){
 const k=kit(),rand=sequence(seed),drops=[];
 for(let i=0;i<(spout?58:132);i++){
    const a=i*2.39996,v=rand(),r=.04+.17*v*v;
    if(spout)drops.push([cos(a),sin(a),rand()*.23,.23+rand()*.75,4.81+rand()*3.04,.038,r/.107]);
    else drops.push([cos(a),sin(a),rand()*delay,1.61+rand()*2,2.2+(1-v)*4.86,.63+1.35*rand(),r/.05]);
    k.egg(0,0,0,.05,.05,.082,i%4?0xfffef4:0xa9d8db);
 }
 const o=k.finish(g=>mesh(g,'',null,false));
 const pos=o.geometry.attributes.position,shape=pos.array.slice();
 pos.setUsage(T.DynamicDrawUsage);
 o.geometry.boundingSphere=new T.Sphere(new T.Vector3(),11);
 return (t,x,y,size,altitude=0)=>{
    show(o,t>=0&&t<(spout?1.32:delay+1.49));
    if(!o.visible)return;
    let index=0;
    for(const [dx,dy,delay,speed,lift,base,radius] of drops){
       const elapsed=t-delay;
       const z=elapsed*(lift-4.91*elapsed),r=base+speed*elapsed;
       const width=radius*smooth(-.04,.15,z)*(spout?1-smooth(.58,1.32,t):1);
       const count=pos.count/drops.length;
       for(let j=0;j<count;j++,index++){
          const k=index*3;
          pos.setXYZ(index,r*dx+(spout?t*1.22:0)+shape[k]*width,r*dy+shape[k+1]*width,z+shape[k+2]*width);
       }
    }
    pos.needsUpdate=true;o.scale.setScalar(size);locate(o,{x,y,z:sea+altitude});
 };
}

// Three foam rings leave a broken edge that spreads beyond the splash.
function wake(mesh,seed){
 const k=kit(),rand=sequence(seed);
 for(let j=0;j<3;j++){
    const n=107,r=1-.183*j;
    for(let i=0;i<n;i++){
       if(rand()<.27+j*.095)continue;
       const a=tau*i/n,b=a+.066*rand()+.009;
       const u=r+.12*rand()+.035*sin(5*a)+.023*sin(13*a);
       const v=u-.009-.043*rand();
       const p=(r,a)=>[1.26*r*cos(a),r*sin(a),.026*rand()];
       k.face(i%3?0xe8faf3:0x9dced1,p(u,a),p(v,a),p(v+.033*rand(),b),p(u+.012,b));
    }
 }
 const ring=k.finish(g=>mesh(g,'',null,false));
 return (t,x,y,size)=>{
    show(ring,t>0&&t<4.9);
    if(!ring.visible)return;
    const r=(1.12+2.62*sqrt(t))*size;
    ring.scale.set(r,r,1);
    locate(ring,{x,y,z:sea+.047-.076*smooth(1.91,4.91,t)});
 };
}

function swimmer(mesh,small){
 const size=small?.568:1,scale=sqrt(size),phase=small?5.7:2.65;
 const body=humpback(mesh,small),takeoff=spray(mesh,201,false,1.24),landing=spray(mesh,107);
 const blow=spray(mesh,401,true);
 const froth=wake(mesh,307),swirl=wake(mesh,409),dive=wake(mesh,202);
 return t=>{
    const u=(t+14-phase+2.3)%14-2.3,leap=u/scale;
    const x=small?94:90,y=small?-223.7:-228;
    // The climb starts nose first. She rolls over the near flipper
    // at the apex and comes down on her side, with the flukes trailing.
    if(abs(leap)<2.24){
       const pitch=-.49+.99*Math.atan(1.61*leap);
       const roll=-.11-1.56*smooth(-1.31,.86,leap);
       const p={x:x-3.96*leap*size,y:y+.49*leap*size,z:sea+(3.68-2.94*leap**2)*size,a:PI-.123};
       body(p,size,pitch,roll,.29*sin(leap*3.46-.75),.36*cos(leap*2.17+.46)-.116);
    }else if(u>5&&u<10.85){
       const r=u-8;
       const p={x:x+3.76*r*scale,y:y-3.4+r*.48,
          z:sea-size*(.53+.19*r*r+4*smooth(1.73,2.85,r)+4*smooth(-1.42,-2.62,r)),a:.127};
       const pitch=-.23+1.21*smooth(-.27,1.95,r);
       body(p,size,pitch,0,.26*sin(2.4*r+.43),-.21);
    }else body(null);
    takeoff(leap+1.54,x+5.27*size,y-.75*size,.91*size);
    landing(leap-.79,x-4.93*size,y+.64*size,1.25*size);
    froth(leap+1.61,x+5.68*size,y-.78*size,size);
    swirl(leap-.91,x-4.67*size,y+.64*size,1.03*size);
    // A brief puff on the cruising pass drifts downwind.
    blow((u-7.46)/scale,x-2.03*scale+1.52*size,y-3.49,size,.91*size);
    dive((u+14-7.17)%14,x+1.4,y-3.4,.71*size);
 };
}
function gull(mesh,i){
 const k=kit();
 k.egg(0,0,0,.4,.119,.146,white);
 k.egg(.277,0,.078,.146,.119,.122,white);
 k.rod([.39,0,.07],[.516,0,.07],.037,0xffbc37,5,.24);
 k.face(white,[-.21,0,0],[-.54,.15,0],[-.54,-.15,0]);
 const bird=k.finish(mesh),wings=[-1,1].map(s=>{
    const w=kit();
    w.face(white,[-.22,0,0],[.14,0,0],[.11,s*.55,.23],[-.18,s*.63,.16]);
    w.face(0xc8d5dc,[-.18,s*.63,.16],[.11,s*.55,.23],[-.2,.94*s,.11],[-.33,.92*s,.086]);
    w.face(ink,[-.33,.92*s,.086],[-.2,.94*s,.11],[-.49,s*1.17,-.036]);
    const wing=w.finish(mesh);wing.rotation.order='ZXY';return wing;
 });
 return t=>{
    const a=t*.34+i*2.61;
    const p={x:91+13*cos(a),y:-229+9*sin(a),z:6.33+i*1.21+.96*sin(a*2),a:Math.atan2(9*cos(a),-13*sin(a))};
    locate(bird,p);
    const flap=.56*sin(t*8+i)*smooth(.27,.74,sin(2*a));
    wings.forEach((o,j)=>{o.rotation.x=.23+flap*(j?1:-1);locate(o,p);});
 };
}
export function whales(mesh){
 const parts=[];
 function part(...args){
    const o=mesh(...args);parts.push(o);return o;
 }
 const pod=[swimmer(part,false),swimmer(part,true),gull(part,0),gull(part,1)];
 let hidden=false;
 return (t,eye,climate)=>{
    const far=(eye.x-90)**2+(eye.y+228)**2+eye.z**2>330**2;
    if(far!==hidden){
       hidden=far;
       for(const o of parts)show(o,!far);
    }
    if(!far)for(const update of pod)update(t);
 };
}
