// The round is a single continuous road. Each van leaves one crate and
// collects the next. The same six vehicles circulate for the entire session.
import * as T from 'three';
import {villages,ground,smooth,crossings} from './county.js';
import {at,directions} from './lanes.js';
const {PI,sin,cos,atan2,min,max,hypot}=Math;
export const round=[5,4,0,1,2,3];
export const next=i=>round[(round.indexOf(i)+1)%6];
export const previous=i=>round[(round.indexOf(i)+5)%6];
// Shop centres, rotation in degrees and direction of travel at the counter.
// Frontages face local -Y. The open loading bays are part of the square.
export const shops=[
 ['The Green','Green Bakehouse','Bread',0x35665e,-4.55,1.12,90,1],
 ['Bellwick','Bellwick Market','Produce',0xa22f37,-1.75,6.18,25,1],
 ['Highcombe','Highcombe Wool','Wool',0x536642,-.64,5.68,-5,1],
 ['Eastmere','Eastmere Cloth','Cloth',0x35517e,4.94,4.68,-51,1],
 ['Stanton','Stanton Mill','Flour',0x336474,7.96,10.58,-8,-1],
 ['Alderford','Alderford Farm','Wheat',0xa34c26,1.4,-5.55,178,1]
].map(([name,title,goods,paint,x,y,deg,dir],i)=>{
 const v=villages[i],a=deg*PI/180;
 return {name,title,goods,paint,x:x+v.x,y:y+v.y,z:v.z,a,dir,i};
});
export const stop=i=>at(shops[i],0,-3.77);
export const stops=shops.map((s,i)=>({...stop(i),a:s.a+(s.dir<0?PI:0),z:s.z}));
// Town-specific turning space on either side of the loading bay.
const entrances=[
 [],[[1.3,-.9],[-1.67,-.25],[-3.24,1.22]],[],[[-1.71,4.62],[-.51,3.65]],
 [[11.36,5.32],[9.86,6.18]],[[2.73,2.21],[3.23,-.65]]
];
const exits=[
 [],[[2.51,3.87]],[],[[2.74,.42],[2.67,-2.23]],[[4.94,6.51],[4.5,4.86],[4.81,3.28],[6.61,3.05],[8.72,4.37]],[]
];
const local=(i,pts)=>pts.map(([x,y])=>({x:villages[i].x+x,y:villages[i].y+y}));
function trace(i){
 const j=next(i);
 const route=directions(i,j);
 const points=route.flatMap((e,k)=>e.points.slice(k?1:0));
 // Let the lorry take the broad bend across the south fork, instead of
 // driving up to the apex and trying to turn back on its own wheelbase.
 if(i===5){
    const fork=route[0].points.length-1;
    points.splice(fork-18,34,new T.Vector3(6.22,-49.77,0),new T.Vector3(1.6,-48.75,0));
 }
 const dist=(p,v)=>hypot(p.x-v.x,p.y-v.y);
 const lane=[];
 for(let k=1;k<points.length-1;k++){
    const p=points[k];
    if(dist(p,villages[i])<(i===4?12:8)||dist(p,villages[j])<(j===4?13:8))continue;
    const a=points[k-1],b=points[k+1],d=dist(a,b);
    // Use the left of the road, particularly on the two-way spur to Stanton.
    const side=(i===4||j===4)&&p.x<-4&&p.y<-38?.83:.59;
    const q=new T.Vector3(p.x+(a.y-b.y)*side/d,p.y+(b.x-a.x)*side/d,0);
    for(const bridge of crossings){
       if(Math.abs(q.y-bridge.y)>6)continue;
       const r=Math.abs(q.x-bridge.x)-bridge.w;
       q.y=bridge.y+(q.y-bridge.y)*smooth(.3,6.6,r);
    }
    lane.push(q);
 }
 if(i===0){
    // Round the corner at the north junction without cutting across the hedge.
    for(let pass=0;pass<14;pass++){
       const copy=lane.map(p=>p.clone());
       lane.forEach((p,n)=>{
          if(n&&n+1<lane.length&&Math.abs(p.x)<6&&Math.abs(p.y-47)<6)
             p.lerp(copy[n-1].lerp(copy[n+1],.5),.94);
       });
    }
 }
 const pts=[stops[i],at(stops[i],1.42,0),...local(i,exits[i]),...lane,
    ...local(j,entrances[j]),at(stops[j],-1.42,0),stops[j]];
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p.x,p.y,0)));
 path.arcLengthDivisions=pts.length*6;
 // Budget a little more time for every bend. Ease into it over a few
 // metres so a load of fruit stays on the bed as the van turns.
 const length=path.getLength(),samples=path.getSpacedPoints(520);
 const turns=samples.map((p,n)=>{
    const a=samples[Math.max(0,n-5)],b=samples[Math.min(520,n+5)];
    return atan2(b.y-a.y,b.x-a.x);
 });
 const times=new Float64Array(521);
 for(let n=1;n<=520;n++){
    const d=turns[n]-turns[n-1];
    times[n]=times[n-1]+length/520+8*Math.abs(atan2(sin(d),cos(d)));
 }
 const travel=new Float64Array(521);
 let n=1;
 for(let k=0;k<=520;k++){
    const t=k*times[520]/520;
    while(n<520&&times[n]<t)n++;
    travel[k]=(n-1+(t-times[n-1])/(times[n]-times[n-1]))/520;
 }
 return {path,length,travel,i,j};
}
export const legs=shops.map((_,i)=>trace(i));
export const rest=9,period=29;
const lap=6*period;
export function delivery(t,id){
 const phase=((t+id*period)%lap+lap)%lap;
 const leg=legs[round[Math.floor(phase/period)]];
 const {path,length,i,j}=leg,clock=phase%period;
 const dt=max(0,clock-rest),duration=period-rest;
 // Quadratic departure and braking, constant cruise speed between them.
 const ramp=3.85;
 const distance=dt<ramp?.5*dt*dt/ramp:dt>duration-ramp?
    duration-ramp-.5*(duration-dt)**2/ramp:dt-.5*ramp;
 const u=min(520,distance/(duration-ramp)*520),a0=Math.floor(u);
 const f=leg.travel[a0]+(u-a0)*(leg.travel[min(a0+1,520)]-leg.travel[a0]);
 const p=path.getPointAt(f);
 const a=path.getPointAt(max(0,f-1/length)),b=path.getPointAt(min(1,f+1/length));
 const yaw=atan2(b.y-a.y,b.x-a.x);
 const z=ground(p.x,p.y),slope=atan2(ground(b.x,b.y)-ground(a.x,a.y),hypot(b.x-a.x,b.y-a.y));
 return {id,i,j,clock,x:p.x,y:p.y,z,a:yaw,slope,travel:length*f,f,loading:clock<rest,
    product:clock<3.71?previous(i):i,near:max(1-smooth(0,3.7,dt),smooth(duration-3.7,duration,dt))};
}

// Clear the working forecourts of verge planting and low hedges.
export function loadingBay(x,y){
 return shops.some(s=>{
    const dx=x-s.x,dy=y-s.y;
    if(Math.abs(dx)>7||Math.abs(dy)>7)return false;
    const a=dx*cos(s.a)+dy*sin(s.a),b=dy*cos(s.a)-dx*sin(s.a);
    return Math.abs(a)<(s.i===1?4.96:2.24)&&b>-4.94&&b<1.04;
 });
}
