import * as T from 'three';
import {villages,routes,river,width,sequence} from './county.js';

const {abs,hypot,cos,sin,PI}=Math;
export const lane=y=>1.55*sin(.29*y+.26);
export const junctions=[...villages,...[47,-39].map(y=>({x:lane(y),y}))];
const id=([x,y])=>junctions.findIndex(p=>abs(x-p.x)<.001&&abs(y-p.y)<.001);
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const v3=([x,y])=>new T.Vector3(x,y,0);
// Split at actual junctions. The paths on the ground, the walkers and
// the route finder all follow the same continuous centre lines.
export const roads=[],edges=[];
function connect(from,to,points){
 const length=points.reduce((d,p,i)=>d+(i?distance(p,points[i-1]):0),0);
 edges.push({from,to,points,length},{from:to,to:from,points:points.slice().reverse(),length});
}
for(const route of routes){
 const curve=new T.CatmullRomCurve3(route.map(v3));
 const pts=[];
 let source=-1,start=0;
 for(let i=0;i<route.length;i++){
    const key=id(route[i]);
    const p=v3(route[i]);
    pts.push(p);
    if(key!==-1){
       if(source!==-1)connect(source,key,pts.slice(start));
       source=key;start=pts.length-1;
    }
    if(i+1===route.length)break;
    const n=Math.ceil(distance(p,v3(route[i+1]))/.71);
    for(let j=1;j<n;j++)pts.push(curve.getPoint((i+j/n)/(route.length-1)));
 }
 roads.push(pts);
}
for(const [i,end] of [[6,47],[7,-39]]){
 const pts=Array.from({length:101},(_,j)=>{
    const y=end*j/100;return new T.Vector3(lane(y),y,0);
 });
 connect(0,i,pts);
}
export const traces=roads.flat();
export const nearLane=(x,y,r)=>traces.some(p=>abs(p.x-x)<r&&abs(p.y-y)<r&&(p.x-x)**2+(p.y-y)**2<r*r);
export const at=(p,x,y)=>({x:p.x+x*cos(p.a)-y*sin(p.a),y:p.y+x*sin(p.a)+y*cos(p.a)});
export const doors=[1.71,-1.57,.1,1.04];

// A cottage plot includes the garden and the open gate. Test the four
// sides against through lanes so a hedge can never close off a junction.
function layout(v,i){
 const random=sequence(i*812+721),plots=[];
 const offsets=traces.filter(p=>distance(v,p)<32);
 const candidates=[];
 for(let j=0;j<360;j++){
    const theta=j*PI/180+v.angle;
    const ux=cos(theta),uy=sin(theta);
    for(const r of [13.6,15.8,18.25,19.55,21.8,23.5,24.5]){
       const x=v.x+r*ux,y=v.y+r*uy,a=theta-PI/2+(random()-.5)*.29;
       if(abs(x-river(y))-width(y)<14)continue;
       if(offsets.some(p=>abs((p.x-x)*cos(a)+(p.y-y)*sin(a))<7.86&&
          abs(-(p.x-x)*sin(a)+(p.y-y)*cos(a)+1.15)<7.03))continue;
       candidates.push({x,y,a,z:v.z,i,theta});
    }
 }
 // Spread the roofs around the green, reserving the first lot for a landmark.
 const score=p=>{
    const clearance=plots.reduce((d,q)=>Math.min(d,distance(p,q)-(q.hero?1.6:0)),32);
    if(clearance<13.82)return -1;
    if(!plots.length)return 40+5*sin(p.theta+v.angle)+2*cos(p.theta*3);
    return Math.min(16,clearance)+.43*sin(p.theta*5+v.angle)-abs(distance(p,v)-17.5)*.06;
 };
 for(let j=0;j<9;j++){
    let best=-1,site;
    for(const q of candidates){const w=score(q);if(w>best){best=w;site=q;}}
    if(!site)break;
    plots.push({...site,hero:!j,type:(i+j)%4});
 }
 const find=(r,extra=0)=>{
    let best=-Infinity,result;
    for(let j=0;j<96;j++){
       const a=2*PI*j/96;
       const p={x:v.x+r*cos(a),y:v.y+r*sin(a),a:a-PI/2};
       const d=offsets.reduce((d,q)=>Math.min(d,distance(q,p)),10);
       const w=d+extra*sin(a);
       if(w>best){result=p;best=w;}
    }
    return result;
 };
 const well=find(6.4,1.3);
 return {hero:plots[0],lots:plots.slice(1),well};
}
export const places=villages.map((v,i)=>i?layout(v,i):null);
export const lots=places.slice(1).flatMap(v=>v.lots);

// A shortest walk through the junctions, expressed in actual road samples.
export function directions(start,end){
 const cost=junctions.map(()=>Infinity),via=[],done=new Set();
 cost[start]=0;
 for(;;){
    let i=-1,best=Infinity;
    cost.forEach((c,j)=>{if(c<best&&!done.has(j)){i=j;best=c;}});
    if(i===-1||i===end)break;
    done.add(i);
    for(const e of edges)if(e.from===i&&best+e.length<cost[e.to]){
       cost[e.to]=best+e.length;via[e.to]=e;
    }
 }
 const path=[];
 for(let i=end;i!==start;i=via[i].from)path.unshift(via[i]);
 return path;
}

// Site a fingerpost just off the carriageway. The faces look towards the
// centre of the square, with a second painted face for people coming in.
export const posts=villages.map((v,i)=>{
 if(!i)return {x:3.06,y:7.44,a:-.31,z:0};
 if(i===5)return {x:v.x-3.24,y:v.y-4.31,a:2.497,z:v.z};
 const {well}=places[i];
 let best=-Infinity,post;
 for(let j=0;j<96;j++){
    const theta=PI*2*j/96;
    const x=v.x+5.15*cos(theta),y=v.y+5.15*sin(theta);
    if(distance({x,y},well)<4.7||nearLane(x,y,2.39))continue;
    const score=sin(theta)+.27*cos(theta);
    if(score>best){post={x,y,z:v.z,a:theta-PI/2};best=score;}
 }
 return post??{...well,x:well.x+2.9,z:v.z};
});

// The red pillar boxes sit beside the boards, leaving the sightline open.
export const boxes=posts.map((p,i)=>at(p,1.68,i===2?1.25:.46));
