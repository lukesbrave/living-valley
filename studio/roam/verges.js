// Keep walkers on a permanent footway. Sample both the wheel tracks and
// the extremities of the loading bays once, independently of the traffic clock.
import {Vector3,CatmullRomCurve3} from 'three';
import {edges,at,doors} from './lanes.js';
import {legs,shops} from './trade.js';
import {ground,crossings,smooth} from './county.js';
import {footpaths} from './paths.js';
const {abs,min,max,hypot,floor}=Math;
export function verges(homes,trees){
 const paths=footpaths(homes,trees),cells=new Map(),walks=[];
 const key=(x,y)=>floor(x/3)+512*floor(y/3);
 function reserve({x,y},r){
    for(let i=floor((x-r)/3);i<=floor((x+r)/3);i++)
    for(let j=floor((y-r)/3);j<=floor((y+r)/3);j++){
       const k=i+512*j;
       if(!cells.has(k))cells.set(k,[]);
       cells.get(k).push({x,y,r:r*r});
    }
 }
 for(const {path,length} of legs)
    for(const p of path.getSpacedPoints(Math.ceil(length/.33)))reserve(p,1.34);
 for(const s of shops){
    for(const u of [-.45,.45,1.51])for(const y of [-1.17,-2.14,-2.97])reserve(at(s,u,y),.89);
 }
 const clear=p=>paths.clear(p.x,p.y)&&!cells.get(key(p.x,p.y))?.some(q=>(p.x-q.x)**2+(p.y-q.y)**2<q.r);
 function add(points,short=false){
    let best=[],run=[];
    for(const p of points){
       if(!clear(p))run=[];
       else{run.push(p);if(run.length>best.length)best=run;}
    }
    if(best.length<(short?10:23))return;
    const curve=new CatmullRomCurve3(best.filter((_,i)=>i%3===0));
    const length=curve.getLength();
    if(length<2.42)return;
    for(const p of best)reserve(p,.72);
    walks.push({curve,length,garden:short});
 }
 // Leave the door via the gate, then turn towards the green. Stop short
 // of the carriageway even at the two busiest cottage entrances.
 for(const h of homes){
    const e=doors[h.type],side=h.type%2?-1:1;
    const pts=[h.front(e,-4.91),h.front(e,-6.55),h.front(e+.18*side,-7.9),h.front(3.86*side,-8.85)];
    add(new CatmullRomCurve3(pts.map(p=>new Vector3(p.x,p.y,0))).getSpacedPoints(39),true);
 }
 for(const {from,to,points} of edges){
    if(from>=to)continue;
    const road=new CatmullRomCurve3(points);
    const pts=road.getSpacedPoints(Math.ceil(road.getLength()/.32));
    for(const s of [-1,1]){
       const line=pts.map((p,i)=>{
          const prev=pts[max(0,i-3)],next=pts[min(i+3,pts.length-1)];
          const dx=next.x-prev.x,dy=next.y-prev.y;
          const off=(from===0?2.07:from===4&&to===7?2.32:2.05)*s/hypot(dx,dy);
          let x=p.x+dy*off,y=p.y-dx*off;
          for(const b of crossings){
             if(abs(y-b.y)>8)continue;
             const fade=smooth(0,5,abs(x-b.x)-b.w);
             y+=(b.y-Math.sign(dx)*s*1.39-y)*(1-fade);
          }
          return new Vector3(x,y,0);
       });
       const count=Math.max(1,Math.round(road.getLength()/48));
       for(let i=0;i<count;i++)add(line.slice(floor(line.length*i/count),floor(line.length*(i+1)/count)));
    }
 }
 return walks;
}

// A neighbour slows near the end of a walk, pivots, then moves off again.
// The feet use distance travelled, including the deceleration into each turn.
export function ramble(track,i,t,p,tan){
 const {curve,length}=track;
 const speed=.766+.044*(i%4),ramp=.53,move=length/speed+ramp,period=move+1.29;
 const u=(t+period*((i*.618+.36)%2))%(2*period),dt=u%period;
 const travel=dt<ramp?.5*speed*dt*dt/ramp:dt<move-ramp?speed*(dt-ramp*.5):
       length-.5*speed*max(0,move-dt)**2/ramp;
 const back=u>=period;
 const f=back?1-travel/length:travel/length;
 curve.getPointAt(f,p);curve.getTangentAt(f,tan);
 p.z=ground(p.x,p.y)+.024;
 const angle=Math.atan2(tan.x,-tan.y)+Math.PI*(Number(back)+smooth(move+.17,period-.15,dt));
 // Fit a whole number of strides between pivots. Both ends use the
 // same foot plant, even when a short garden walk starts its next lap.
 const step=travel/length*Math.round(length/.873)*8%8;
 return {angle,step};
}
