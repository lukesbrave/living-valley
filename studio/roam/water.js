import * as T from 'three';
import {ground,sequence,smooth} from './county.js';
import {pools,bank,streamY,wetland,onPier,pier} from './landforms.js';
import {kit,locate,oak,pine,cream,iron,dark} from './workshop.js';
const {sin,cos,PI,atan2}=Math,tau=2*PI;
const white=0xfff1c9,orange=0xf2871f;
const rnd=sequence(7703);
function surface(mesh,p){
 // A shallow bath and a sloping ribbon of water. The terrain cuts through
 // both meshes at the shoreline, including between the wet bank stones.
 const g=new T.PlaneGeometry(1,1,129,65),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
    const x=p.x+(a.getX(i)+.5)*(p.rx+2+p.reach+1.5)-p.reach-1.5,y=p.y+a.getY(i)*16.5;
    const w=wetland(x,y);
    a.setXYZ(i,x,y,(w?.z??p.z)-.006);
 }
 const o=mesh(g,'POOL',null,false);
 o.material.defaultAttributeValues.dye=[0,0,0,0];
 const wakes={value:Array.from({length:5},()=>new T.Vector2())};
 o.material.uniforms={...o.material.uniforms,wakes,basin:{value:new T.Vector4(p.x,p.y,p.rx,p.ry)}};
 return wakes.value;
}
function bankGarden(p,k){
 const {x,y,rx,ry,z}=p;
 for(let i=0;i<198;i++){
    const a=i*2.39996,r=bank(p,a)+.166*rnd()-.032;
    const u=x+rx*r*cos(a),v=y+ry*r*sin(a),h=ground(u,v);
    if(h<z-.32||onPier(u,v))continue;
    const size=.07+rnd()**2*.37;
    k.egg(u,v,h-.03,size,size*.81,size*.746,[0x8e8b71,0xd4b980,0x7a795f,0x5a5d48][i%4],a);
    if(i%3||sin(4*a)<-.24)continue;
    for(let j=0;j<16;j++){
       const w=u+rnd()-.5,q=v+rnd()-.5,base=ground(w,q)-.1;
       const l=rnd()*.48+.39,shift=.35*(rnd()-.5);
       k.face(j%3?0x74822a:0x536d2d,[w-.047,q,base],[w+.047,q,base],[w+shift,q+.26*sin(j),base+l]);
       if(j%6)continue;
       const tip=[w+shift,q,base+l+.12];
       k.rod([w,q,base],tip,.018,0x795c22,5);
       k.rod(tip,[w+shift*1.24,q,base+l+.32],.044,0x763926,7);
    }
 }
 for(let i=0;i<63;i++){
    const a=(i%3)*2.27+rnd()*.51,r=bank(p,a)-.13-rnd()*.21;
    const X=x+rx*r*cos(a),Y=y+ry*r*sin(a);
    if(onPier(X,Y))continue;
    k.egg(X,Y,z+.018,.132+rnd()*.179,.22,.026,i%2?0x718937:0x46763d,a);
    if(i%5===0){
       for(let n=0;n<7;n++)k.egg(X+.07*cos(n*.897),Y+.07*sin(n*.897),z+.077,.081,.043,.059,0xffc8c4,n*.897);
       k.egg(X,Y,z+.134,.061,.061,.046,0xffb728);
    }
 }
 for(let i=0;i<73;i++){
    const u=x-rx-(p.reach-rx)*rnd(),v=streamY(p,u)+(i%2?-1:1)*(.98+rnd()*.42);
    const r=.08+rnd()*.26;
    k.egg(u,v,ground(u,v),r*1.16,r,r*.69,i%2?0x7e836b:0x997d52,i);
 }
}
function jetty(p,k){
 const d=pier(p),{x,y,z}=d;
 for(let j=-6;j<=6;j++)k.box(x,y+j*.342,z-.099,2.13,.324,.18,j%3?pine:0xb17238,(rnd()-.5)*.023);
 for(const s of [-1,1])for(const j of [-1,0,1]){
    const u=x+s*.958,v=y+j*2;
    k.rod([u,v,z-1.8],[u,v,z+.48],.106,oak);
    k.rod([u,v,z+.337],[u,v,z+.406],.117,cream);
 }
 // Forgotten picnic, a leather-handled basket and two enamel cups.
 for(let i=0;i<10;i++)for(let j=0;j<8;j++)
    k.box(x-.76+i*.142,y+.32+j*.142,z+.008,.142,.142,.018,(i+j)%2?0xf8e2b3:0xc43521);
 k.round(x-.35,y+.78,z+.202,.57,.358,.416,oak);
 for(let j=0;j<5;j++)k.round(x-.35,y+.78,z+.073*j+.072,.599,.38,.049,0xd18a3a);
 for(let j=0;j<10;j++){
    const pt=n=>[x-.35+.21*cos(n*PI/10),y+.78,z+.413+.204*sin(n*PI/10)];
    k.rod(pt(j),pt(j+1),.022,dark);
 }
 for(let j=0;j<2;j++){
    const u=x+.246+j*.29,v=y+.57+j*.52;
    k.rod([u,v,z],[u,v,z+.192],.098,j?white:0x236178);
    k.rod([u,v,z+.185],[u,v,z+.196],.084,oak);
    k.egg(u+.104,v,z+.091,.052,.034,.046,cream);
 }
 for(let j=0;j<3;j++)k.egg(x+.15+j*.165,y+1.36,z+.093,.085,.085,.091,0xd83d20);
 // Slender fishing pole with a cork float.
 k.rod([x-.76,y+.02,z+.079],[x-.68,y+3.83,z+1.62],.041,dark,6,.34);
 k.rod([x-.68,y+3.83,z+1.62],[x-.68,y+4.14,p.z],.006,0x9c987b,4);
 k.egg(x-.68,y+4.14,p.z+.056,.067,.067,.102,0xf04216);
}
function boat(mesh,p){
 const k=kit();
 for(const s of [-1,1]){
    const wall=(i,top)=>[i*.196,s*(.632-.462*(i/9)**2)*(top?1:.72),top?.469+.18*(i/9)**2:-.16];
    for(let i=-9;i<9;i++){
       k.face(0x18535d,wall(i,0),wall(i,1),wall(i+1,1),wall(i+1,0));
       k.rod(wall(i,1),wall(i+1,1),.049,cream,6);
    }
    for(const j of [-1,1])k.face(0x1a5761,wall(j*9,0),wall(j*9,1),[j*1.774,0,.65],[j*1.774,0,-.16]);
    k.rod([1.27,s*.103,.42],[-.81,s*.81,.51],.036,oak);
    k.egg(-.99,s*.879,.53,.36,.104,.053,pine,s*.31);
 }
 k.egg(0,0,.071,1.76,.514,.058,dark);
 for(let j=-1;j<=1;j++)k.box(j*.916,0,.39,.286,j?.987:1.16,.074,pine);
 const o=k.finish(mesh);o.rotation.order='ZXY';
 return t=>{
    o.rotation.x=.061*sin(1.69*t);o.rotation.y=.031*sin(t);
    locate(o,{x:p.x+4.91,y:p.y-2.51,z:p.z+.042*sin(t*2.09),a:.41+.087*sin(t*.61)});
 };
}
export function bird(mesh,i){
 const k=kit(),c=i?0xffce54:0x835332;
 k.egg(0,0,.094,.473,.247,.214,c);
 k.egg(-.35,0,.173,.206,.126,.108,i?0xf8a323:0x2b393b,[0,.36,0]);
 for(const s of [-1,1]){
    k.egg(-.088,s*.167,.174,.306,.111,.144,i?0xee9c22:0x73614b);
    if(!i)k.egg(-.129,s*.241,.197,.145,.052,.059,0x295a83);
 }
 k.egg(.266,0,.239,.187,.183,.187,i?c:white);
 k.egg(.318,0,.407,.201,.183,.206,i?c:0x17503c);
 for(const s of [-1,1])k.egg(.392,s*.161,.437,.028,.022,.031,iron);
 k.egg(.54,0,.368,.159,.099,.046,orange);
 const o=k.finish(mesh);o.rotation.order='ZXY';o.scale.setScalar(i?.548:1);
 return o;
}
function ducks(mesh,p,wakes){
 const flock=Array.from({length:5},(_,j)=>bird(mesh,j));
 return t=>{
    for(const [i,o] of flock.entries()){
       const a=t*.18-.308*i+(p===pools[0]?-.98:1.28),s=sin(a),c=cos(a);
       const r=i?.38*sin(1.78*i+.62*t):0;
       const x=p.x+(.42*p.rx+r)*c,y=p.y+.75+(2.69+r)*s;
       wakes[i].set(x,y);
       o.rotation.y=.065*sin(4*t+i)+.82*smooth(.93,.999,sin(t*.58+i));
       locate(o,{x,y,z:p.z+.023*sin(4*t+i),a:atan2(2.69*c,-.42*p.rx*s)});
    }
 };
}
export function water(mesh){
 const k=kit(),updates=[];
 for(const [i,p] of pools.entries()){
    const wakes=surface(mesh,p);
    bankGarden(p,k);
    if(!i)jetty(p,k);else updates.push(boat(mesh,p));
    updates.push(ducks(mesh,p,wakes));
 }
 k.finish(mesh);
 return t=>{for(const update of updates)update(t);};
}
