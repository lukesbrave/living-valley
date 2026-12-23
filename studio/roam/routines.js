// A day is six minutes, with dawn near zero and sunset just past .5.
// Each person keeps their distance along a path even while out of view.
// A shower, a time change or a break reverses the same walk, mid-stride.
import {visits,lanes,calls} from './addresses.generated.js';
import {shops} from './trade.js';
import {at,doors} from './lanes.js';
import {smooth,ground,mix} from './county.js';
const {sin,cos,atan2,hypot,min,max,PI,abs,exp}=Math;
export const threshold=type=>[5.36,5.97,5.1,5.85][type]/2+1.394;
const step=(a,b,k)=>a+min(k,max(-k,b-a));
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;
const hash=i=>((i+1)*.61803399)%1;
function path(home,id,route,host){
 const x=doors[home.type],y=threshold(home.type);
 const points=[[0,y-.59],[0,y+.68],[.23,6.04],[.36,6.61],[.56,7.28],[id===23?.77:.54,7.96]]
    .map(([u,v])=>home.front(x+u,-v));
 if(route.length===0)points.length=4;
 for(const [x,y] of route)points.push({x,y});
 if(host){
    const e=doors[host.type];
    for(const [u,v] of [[.56,7.28],[.36,6.61],[.23,6.04],[0,threshold(host.type)+.96]])points.push(host.front(e+u,-v));
 }
 const distances=[0];
 for(let i=1;i<points.length;i++){
    const p=points[i],q=points[i-1];
    distances.push(distances[i-1]+hypot(p.x-q.x,p.y-q.y));
 }
 const length=distances.at(-1);
 function sample(d){
    d=min(length,max(0,d));
    let k=1;
    while(k<distances.length-1&&d>distances[k])k++;
    const r=(d-distances[k-1])/(distances[k]-distances[k-1]);
    const p=points[k-1],q=points[k];
    return {x:mix(p.x,q.x,r),y:mix(p.y,q.y,r)};
 }
 function pose(d){
    const p=sample(d),a=sample(d-.33),b=sample(d+.33);
    p.z=ground(p.x,p.y)+.024+.285*(1-smooth(.63,1.46,d));
    if(host)p.z+=.142*(1-smooth(0,.42,length-d));
    p.a=atan2(b.x-a.x,a.y-b.y);
    return p;
 }
 return {length,pose};
}
export function households(homes){
 const people=[],stalls=[0,0],used=new Set();
 function add(id,route,role,shop=-1,counter=-1,guestAt=-1){
    const h=homes[id],key=people.length,seed=hash(key),way=path(h,id,route,homes[guestAt]);
    const vendor=role==='seller',hiker=role==='hiker',local=role==='local';
    const start=vendor?.005+counter*.011:local?.03+.13*seed:hiker?.015+seed*.148:.031+.006*counter;
    // Longer walks finish earlier so even the far side of the valley is quiet by night.
    const end=vendor?.515+counter*.014:hiker?.508-.00112*way.length-.03*seed:.458+.055*seed;
    const speed=(vendor?1.42:hiker?1.04:1.13)+.19*seed;
    const r={id,h,key,guestAt,role,shop,counter,seed,way,start,end,speed,vendor,hiker,local,
       d:0,angle:h.a,stride:0,pace:0,wet:false,wait:0,rest:0,returning:false,atShop:0,
       cover:0,bag:0,door:0,away:false,p:way.pose(0)};
    people.push(r);used.add(id);
 }
 for(let [shop,j,id,pts] of visits){
    const seller=shop===1&&j<2;
    if(seller){
       const p=at(shops[1],j?3.54:-3.54,1.97);
       pts=[...pts,[p.x,p.y]];
    }
    add(id,pts,seller?'seller':'shopper',shop,j);
 }
 // A short social call ends on the front step. Only a resident enters
 // the house. The visitor waits, greets their host, then retraces the walk.
 for(const [id,to,pts] of calls)add(id,pts,'caller',-1,-1,to);
 for(const [id,pts] of lanes)add(id,pts,'hiker');
 homes.forEach((_,id)=>{if(!used.has(id))add(id,[],'local');});
 const gates=homes.map(()=>({owner:null,light:0}));
 let previous,mode;
 function update(t,day){
    const first=previous===undefined,dt=first?0:max(0,t-previous);
    const dawn=day.time==='morning'||day.time==='auto'&&day.phase<.069;
    const closing=day.time==='sunset',still=day.still;
    const snap=first||still;
    previous=t;
    for(const g of gates)g.light=0;
    for(const r of people){
       const {id,h,way,seed,start,end,vendor,hiker,local,counter}=r;
       const guest=r.guestAt>=0,host=gates[r.guestAt];
       const gate=gates[id],length=way.length;
       const wet=day.rain>(r.wet?.09:.18+.28*seed);
       const retiring=day.phase>=end||day.phase<start;
       const working=day.time==='morning'||!retiring;
       // The vendors stay dry under their awnings. Everyone else reacts
       // individually, some hurrying home at the first few drops.
       const away=working&&(!wet||vendor)&&h.clock.value>.98&&(!guest||homes[r.guestAt].clock.value>.98);
       if(snap){
          const open=still?away:(away&&!dawn||closing&&!wet);
          const portion=hiker||local?.22+.76*seed:guest&&!still?1-4/length:1;
          // On a morning arrival, catch the stallholders already on the
          // lane. On subsequent mornings they leave from their own doors.
          r.d=open?length*portion:vendor&&away&&dawn?max(0,length-(counter?5.1:10.5)):0;
          r.atShop=r.d===length?4+seed*4:0;
          r.returning=open&&hiker&&seed>.69;
          r.p=way.pose(r.d);
          r.angle=r.atShop&&!guest?shops[r.shop].a+(vendor?0:PI):r.p.a+(r.returning?PI:0);
          r.wait=0;r.rest=0;r.pace=0;
          r.cover=0;r.bag=0;r.door=0;
          if(r.d===0)r.returning=false;
       }
       if(snap||r.away!==away||day.time!==mode){
          r.wait=away?(vendor?counter*.85:hiker?seed*10.7:local?seed*6.8:.5+counter*.83):
              wet?.11+.49*seed:vendor?4.1+2.4*counter:seed*3.1;
          if(away&&r.d>0)r.wait=0;
          if(!away)r.rest=0;
          if(away&&r.d===0)r.returning=false;
       }
       r.wet=wet;r.away=away;
       const past=r.d;
       if(!still&&dt>0){
          r.wait=max(0,r.wait-dt);r.rest=max(0,r.rest-dt);
          if(!r.wait&&!away&&r.d>0)r.returning=true;
          if(r.d>=length){
             r.atShop+=dt;
             const dwell=guest?3.18+seed:hiker?1.4:local?6+seed*9:8+seed*8;
             if(!vendor&&r.atShop>dwell)r.returning=true;
          }
          if(r.d===0&&!r.rest&&away)r.returning=false;
          const speed=r.speed*(wet&&!vendor?1.72:r.returning&&retiring?1.17:1);
          let target=r.returning?0:away&&!r.wait&&!r.rest?length:r.d;
          // Take turns at a shared garden entrance.
          if(guest){
             if(!r.returning&&r.d>length-5.2){
                if(!host.owner)host.owner=r;
                else if(host.owner!==r)target=min(target,max(r.d,length-4.5));
             }
             if(host.owner===r&&r.d<length-5.21)host.owner=null;
          }
          if(target>0&&r.d===0&&gate.owner&&gate.owner!==r)target=0;
          if(guest){
             if(!r.returning&&r.d>length-5.2){
                if(!host.owner)host.owner=r;
                else if(host.owner!==r)target=min(target,max(r.d,length-4.5));
             }
             if(host.owner===r&&r.d<length-5.21)host.owner=null;
          }
          if(target>0&&r.d===0&&gate.owner===null)gate.owner=r;
          if(r.returning&&r.d>=4.2&&r.d<5.8&&gate.owner&&gate.owner!==r)target=4.2;
          if(r.returning&&r.d<5.85&&!gate.owner)gate.owner=r;
          if(r.d===0&&target>0&&r.door<.78){
             r.door=min(1,r.door+dt*2.44);
          }else{
             const distance=abs(target-r.d);
             const goal=r.returning?r.p.a+PI:r.p.a;
             const facing=smooth(-.34,.88,cos(r.angle-goal));
             const pace=min(speed,Math.sqrt(6.3*distance))*facing;
             r.pace=step(r.pace,pace,dt*5.4);
             r.d=step(r.d,target,dt*r.pace);
             if(abs(r.d-target)<.001)r.d=target;
             if(r.d===0&&past>0){
                r.rest=guest?17+seed*15:hiker?10+13*seed:local?9+9*seed:3+seed*5;
                r.atShop=0;r.bag=0;
             }
             const opening=r.d>0&&r.d<2.05;
             r.door=step(r.door,Number(opening),dt*2.3);
          }
          if(gate.owner===r&&(r.d===0&&target===0||!r.returning&&r.d>=min(length,4)))gate.owner=null;
          r.stride+=abs(r.d-past);
          r.p=way.pose(r.d);
          const looking=r.atShop>0&&!r.returning&&r.d===length;
          const face=looking&&!hiker&&!local&&!guest?shops[r.shop].a+(vendor?0:PI)+.26*sin(t*1.39+seed*24):
             r.p.a+PI*Number(r.returning&&r.d>0);
          r.angle=turn(r.angle,face,1-exp(-dt*(looking?4:8)));
          if(r.d<length)r.atShop=0;
          r.cover=step(r.cover,Number(wet&&r.d>2.4&&(!vendor||length-r.d>1.65)),dt*2.74);
          if(r.role==='shopper'){
             const collected=r.atShop>4||r.bag>0;
             r.bag=step(r.bag,Number(collected&&r.d>1.63),dt*2.5);
          }
       }
       gate.light=max(gate.light,smooth(.01,.95,r.door));
       if(guest&&r.atShop>0&&host.owner===r){
          host.light=max(host.light,smooth(.38,.96,r.atShop)*(1-smooth(2.32,3.06,r.atShop)));
       }
       if(vendor)stalls[counter]=snap?Number(r.d===length):step(stalls[counter],
          Number(r.d===length&&r.atShop>.28&&!r.returning),dt*.91);
    }
    homes.forEach((h,i)=>{if(h.entrance)h.entrance.value.z=h.clock.value>.98?gates[i].light:0;});
    mode=day.time;
 }
 return {people,update,stalls};
}
