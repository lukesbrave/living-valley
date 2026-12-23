import {kit,locate,show,stock,oak,cream,iron,gold} from './workshop.js';
import {doors} from './lanes.js';
import {households,threshold} from './routines.js';
import {smooth} from './county.js';
const {sin,cos,PI,min,max}=Math;
const coats=[0x346866,0xa23b39,0xdd9233,0x507095,0x994955,0xcc5431,0x537442,0x307489,0xab7659];

// Turned finial, curved cloth panels and a brass ferrule at each rib.
function brolly(paint){
 const k=kit();
 k.rod([0,0,.91],[0,0,2.29],.018,iron,7);
 k.egg(0,0,2.29,.036,.036,.066,gold);
 for(let j=0;j<10;j++){
    function vertex(a,u){
       const t=(j+a)*PI/5;
       return [.643*u*cos(t),.653*u*sin(t),2.27-.268*u*u+.037*sin(PI*a)*u];
    }
    const colour=j%5===0?cream:paint;
    for(const a of [0,.5])for(const u of [0,.34,.68]){
       const r=min(1,u+.34);
       k.face(colour,vertex(a,u),vertex(a,r),vertex(a+.5,r),vertex(a+.5,u));
    }
    k.egg(...vertex(0,1),.02,.02,.02,gold);
 }
 return k.finish(g=>g);
}
function shopping(mesh,r){
 const k=kit(),flowers=r.shop===1&&(r.counter===2||r.counter===5);
 k.rod([0,0,0],[0,0,.184],.183,oak,14,1.23);
 for(let j=0;j<4;j++)k.rod([0,0,.05*j],[0,0,.05*j+.024],.193+j*.013,0xe5b86e,14);
 if(flowers)for(let j=0;j<11;j++){
    const x=.19*cos(4*j),y=.16*sin(4*j),z=.34+.083*sin(j);
    k.rod([0,0,.098],[x,y,z],.013,0x426127,4);
    k.egg(x,y,z,.062,.061,.07,[0xffecb8,0xea4b54,0xffb935][j%3]);
 }else stock(k,r.shop,0,0,.168,.81);
 return k.finish(mesh);
}
export function neighbours(mesh,actor,homes){
 const town=households(homes);
 const parasols=coats.map(brolly),nearby=[];
 const cast=town.people.map(r=>{
    const c=r.key%coats.length;
    const draw=actor(r.key%2,coats[c]);
    const host=r.guestAt>=0?actor(1-r.key%2,coats[(c+3)%coats.length]):null;
    const b=mesh(parasols[(c+2)%coats.length]);
    const bag=r.role==='shopper'?shopping(mesh,r):null;
    return (t,eye)=>{
       const {p,d,angle,stride,pace,atShop,seed,vendor}=r;
       const visible=d>0&&r.h.clock.value>.98&&eye.distanceToSquared(p)<10404;
       const cover=visible&&r.cover>.001,carrying=bag&&visible&&r.bag>.001;
       if(bag)show(bag,!!carrying);
       show(b,cover);
       if(host){
          const h=homes[r.guestAt],v=h.entrance.value.z;
          // A second person steps into the light to return the greeting.
          const reach=smooth(.74,1.18,atShop)*(1-smooth(2.04,2.49,atShop));
          const point=visible&&reach&&v>.1?h.front(doors[h.type]+.137,-threshold(h.type)+.47-.649*reach,.292):null;
          host(point,h.a+.13,reach*.64,4*reach*(1-reach),0,reach===1?2.16+.56*sin(8*t):0);
       }
       if(!visible){draw(null);return;}
       nearby.push(p);
       const bob=.024*min(1,pace)*sin(stride*PI/.447)**2;
       const hand={x:p.x+.32*sin(angle),y:p.y-.32*cos(angle),z:p.z+bob};
       if(cover){
          const v=smooth(0,1,r.cover);
          b.scale.set(v,v,.67+.33*v);
          locate(b,{x:hand.x,y:hand.y,z:hand.z+.31*(1-v)},angle);
       }
       if(carrying){
          bag.scale.setScalar(.94*smooth(0,1,r.bag));
          locate(bag,{...hand,z:hand.z+.865},angle);
       }
       const grip=max(r.cover,r.bag);
       const hello=vendor?max(0,sin(t*.65+seed*12)-.81)*13:
          (smooth(.26,.91,atShop)-smooth(1.79,2.38,atShop))*(1.96+.62*sin(t*8));
       draw(p,angle,stride,min(1,pace*1.9),grip,grip||!atShop||r.local||r.hiker?0:hello);
    };
 });
 return {stalls:town.stalls,walk(t,eye,day){
    town.update(t,day);
    nearby.length=0;
    for(const update of cast)update(t,eye);
    return nearby;
 }};
}
