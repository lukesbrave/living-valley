import {shops,round,period,next,previous,stops,delivery} from './trade.js';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {footpaths,doors,eye} from './paths.js';
import {direct} from './move.js';
import {walker} from './walk.js';
import {villages,ground,crossings,deck} from './county.js';
const {sin,cos,hypot,abs}=Math;
import {paths,homes,trees,noop} from './grounds.mjs';
for(const [i,h] of homes.entries()){
   const home=villages[h.i],goal=h.front(doors[h.type]+.15,-5.64),position={x:home.x,y:home.y};
   const route=paths.route(position,goal.x,goal.y);
   assert.ok(route.length,'Missing path to '+i);
   for(const target of route){
      for(let j=0;j<1600;j++){
         const dx=target.x-position.x,dy=target.y-position.y,d=hypot(dx,dy);
         if(d<.075)break;
         const scale=Math.min(d,.065)/d;
         paths.move(position,dx*scale,dy*scale);
      }
   }
   if(hypot(goal.x-position.x,goal.y-position.y)>=.09)console.log(i,position,goal,route,trees.filter(t=>hypot(t.x-position.x,t.y-position.y)<1.2));
   assert.ok(hypot(goal.x-position.x,goal.y-position.y)<.09,'Blocked gate '+i);
   // Repeated strides toward a door must stop at its threshold.
   for(let j=0;j<30;j++)paths.move(position,-sin(h.a)*.19,cos(h.a)*.19);
   assert.ok(hypot(h.x-position.x,h.y-position.y)>4,'Entered a cottage');
}

const events={},status={dataset:{},setAttribute(){}};
Object.assign(globalThis,{location:{search:''},innerWidth:1360,innerHeight:828,document:{querySelector:selector=>selector==='main'?status:
     selector==='#guide[open]'?null:{addEventListener(){}}},
   addEventListener(type,fn){events[type]=fn;}});
const canvas={addEventListener},buttons=homes.map(()=>({setAttribute(){},removeAttribute(){},addEventListener(){}}));
const camera=new PerspectiveCamera(39,innerWidth/innerHeight,.2,165);
camera.up.set(0,0,1);
const reduced={matches:true};
const tour=direct(canvas,camera,homes,buttons,reduced,trees);
const tick=(n=1)=>{
   for(let j=0;j<n;j++){tour.advance(1/60);camera.updateMatrixWorld();}
};
const down=code=>events.keydown({code,preventDefault(){}});
const up=code=>events.keyup({code});
const press=code=>{down(code);up(code);};
const wheel=deltaY=>events.wheel({deltaY,deltaX:0,clientX:680,clientY:414,preventDefault(){}});
tick();
for(let j=1;j<=4;j++){press('Digit'+j);tick();}
for(let j=1;j<=5;j++){
   press(j===5?'Escape':'Digit'+j);tick();reduced.matches=false;
   wheel(-1680);
   let last=camera.position.clone();
   for(let k=0;k<150;k++){
      tick();
      assert.ok(camera.position.distanceTo(last)<3,'Descent jumped');
      last.copy(camera.position);
   }
   assert.equal(status.dataset.camera,'street');
   assert.ok(abs(camera.position.z-eye)<.01,'Camera above the walker');
   const at=camera.position.clone();down('KeyQ');tick(50);up('KeyQ');
   assert.ok(camera.position.distanceTo(at)<.01,'Orbit on foot');
   if(j===5){
      down('KeyW');tick(55);up('KeyW');tick(30);
      assert.ok(camera.position.distanceTo(at)>1.1,'No ground movement');
   }
   wheel(1690);tick(145);
   assert.equal(status.dataset.camera,'air');
   assert.ok(camera.position.z>45,'Did not leave the lane');
   reduced.matches=true;
}
console.log('Passed all cottage gate routes, door collision, five continuous descents, eye height, pivot, walking and ascent');

// Every outlying square must be visible at maximum zoom, selectable at
// its actual elevation, and safe to explore without clipping through a roof.

const {Vector3}=await import('three');
const center=new Vector3(),direction=new Vector3();
for(const [width,h] of [[1440,900],[390,844],[915,854]]){
   globalThis.innerWidth=width;globalThis.innerHeight=h;
   camera.aspect=width/h;camera.far=1800;camera.updateProjectionMatrix();
   for(const v of villages.slice(1)){
      press('KeyM');tick();
      assert.equal(status.dataset.area,'county');
      const p=center.set(v.x,v.y,v.z+1).project(camera);
      assert.ok(Math.max(abs(p.x),abs(p.y))<.94,'Outside frame '+v.name);
      const e={pointerId:18,clientX:(p.x+1)*width/2,clientY:(1-p.y)*h/2,button:0,timeStamp:1234,type:'pointerup'};
      events.pointerdown(e);events.pointerup(e);tick();
      assert.equal(status.dataset.area,'hills',v.name);
      const ray=camera.getWorldDirection(direction);
      center.copy(camera.position).addScaledVector(ray,83);
      assert.ok(hypot(v.x-center.x,v.y-center.y)<.15,'Missed '+v.name);
      events.wheel({deltaY:-1860,deltaX:0,clientX:width/2,clientY:h/2,preventDefault(){}});
      tick(4);
      assert.equal(status.dataset.camera,'street');
      assert.equal(status.dataset.village,v.name);
      assert.ok(abs(camera.position.z-v.z-eye)<.04);
      press('KeyF');tick(3);
      assert.equal(status.dataset.camera,'air');
      assert.equal(status.dataset.village,v.name);
   }
   press('KeyM');tick();press('KeyF');tick(3);
   assert.equal(status.dataset.camera,'street');
   reduced.matches=false;
   const spin=deltaY=>events.wheel({deltaY,deltaX:0,clientX:width/2,clientY:h/2,preventDefault(){}});
   for(let j=0;j<48;j++){spin(55);tick(4);}
   tick(68);
   assert.equal(status.dataset.area,'county');
   const pulledBack=camera.position.clone();
   press('KeyM');tick(170);
   assert.ok(abs(pulledBack.z-camera.position.z)<7,'Wheel stopped short of the panorama');
   for(let j=0;j<48;j++){spin(-55);tick(4);}
   tick(80);
   assert.equal(status.dataset.camera,'street');
   reduced.matches=true;
}
console.log('Passed six villages at three aspect ratios, map picks, terrain clearance and full wheel range');

for(const c of crossings){
   const a={x:c.x,y:c.y};
   for(let k=0;k<120;k++)paths.move(a,0,.06);
   assert.ok(a.y<c.y+1.95&&a.y>c.y+1.3,'Escaped the bridge parapet');
   assert.equal(ground(a.x,a.y),.56);
}
const seen=new Set();
for(const [i,start] of villages.entries()){
   for(const [j,end] of villages.entries()){
      if(i===j)continue;
      const hiker=walker(homes,trees,reduced),p={yaw:0};
      Object.assign(hiker.feet,{x:start.x,y:start.y,z:start.z+eye});
      hiker.travel(j);
      assert.equal(hiker.destination,j,'No walk from '+start.name+' to '+end.name);
      const keys=new Set(['ShiftLeft']);
      for(let k=0;k<5200&&hiker.destination>=0;k++){
         const before={...hiker.feet};
         hiker.walk(p,1/30,keys,false);
         const {x,y,z}=hiker.feet;
         assert.ok(hypot(x-before.x,y-before.y)<.19,'Walk jumped');
         assert.ok(abs(z-before.z)<.21,'Vertical jump '+x+' '+y);
         const bridge=deck(x,y);if(bridge)seen.add(bridge.y);
      }
      const {x,y}=hiker.feet;
      assert.ok(hypot(x-end.x,y-end.y)<.15,'Stopped between '+start.name+' and '+end.name+' at '+x+', '+y);
   }
}
assert.equal(seen.size,3);
console.log('Reached all 30 village pairs on foot. Verified deck height and rails on all three crossings.');

// Sweep the full vehicle footprint through the same obstacles as walkers.
// Track one van for a whole lap and check continuity through every handoff.
const display={hidden:true,addEventListener:noop};
document.querySelector=s=>s==='main'?status:s==='#guide[open]'?null:display;
location.search='?trade=alderford';
const market={state:round.map((_,id)=>delivery(0,id)),aim:[]};
// A walker can see past the parked lorry, and a manual approach stops
// outside the cab even with reduced motion keeping it at the counter.
const onGreen=walker(homes,trees,reduced,market);
onGreen.land({x:0,y:1.4,yaw:.088});
const parked=stops[0];
assert.ok(onGreen.feet.x-parked.x>1.7,'Van obscures the start of the lane');
Object.assign(onGreen.feet,{x:parked.x+2,y:parked.y});
for(let n=0;n<60;n++)onGreen.walk({yaw:0},1/60,new Set(['KeyA']),false);
assert.ok(Math.abs(onGreen.feet.x-parked.x-1.03)<.01,'Walked into the parked van');
const ride=direct(canvas,camera,homes,buttons,{matches:false},trees,[],market);
const delivered=[],businesses=new Set();
let before,orientation;
for(let k=0;k<round.length*period*30;k++){
   const v=market.state[0]=delivery(k/30,0);
   assert.equal(v.j,next(v.i));
   for(const u of [-1,0,1])for(const w of [-.59,0,.59]){
      const x=v.x+u*cos(v.a)-w*sin(v.a),y=v.y+u*sin(v.a)+w*cos(v.a);
      assert.ok(paths.clear(x,y),'Van blocked near '+x+','+y);
   }
   ride.advance(1/30);camera.updateMatrixWorld();
   if(k){
      assert.ok(camera.position.distanceTo(before)<1.67,'Camera jumped on the round at '+k);
      assert.ok(camera.quaternion.angleTo(orientation)<.108,'Sharp camera rotation at '+k);
   }
   before=camera.position.clone();orientation=camera.quaternion.clone();
   if(k%(30*period)===0){
      assert.equal(v.product,previous(v.i));
      assert.ok(hypot(stops[v.i].x-v.x,stops[v.i].y-v.y)<.01);
   }
   if(k%(30*period)===6*30){
      assert.equal(v.product,v.i);
      assert.equal(status.dataset.delivery,shops[v.i].goods+' from '+shops[v.i].name+' to '+shops[v.j].name);
      businesses.add(v.i);delivered.push(shops[v.i].goods);
   }
}
assert.equal(businesses.size,6);
assert.deepEqual(delivered,['Wheat','Flour','Bread','Produce','Wool','Cloth']);
press('KeyT');assert.ok(!ride.riding);
press('KeyT');assert.ok(ride.riding);
press('KeyM');assert.ok(!ride.riding);
console.log('All six loads reached the next business, with vehicle clearance, camera continuity and manual takeover.');

for(let j=0;j<150;j++){ride.advance(1/30);camera.updateMatrixWorld();}
press('KeyF');
for(let j=0;j<210;j++){ride.advance(1/30);camera.updateMatrixWorld();}
assert.equal(status.dataset.camera,'street');
const feet=camera.position.clone();
press('KeyT');ride.advance(1/30);
assert.ok(feet.distanceTo(camera.position)<.16,'Following a van jumped on departure');
press('KeyT');assert.ok(!ride.riding);

// Check every pedestrian route against the swept footprint of every van,
// independently of its timetable. A parked or passing van must never have
// to displace a passer-by, even on the shared two-way spur.
const {verges,ramble}=await import('./verges.js');
const {plough}=await import('./husbandry.js');
const {wetland,pools}=await import('./landforms.js');
const pathsides=verges(homes,trees);
assert.ok(pathsides.length>=50);
const traffic=round.flatMap((_,id)=>Array.from({length:720},(_,i)=>delivery(9+i/36,id)));
let clearance=Infinity;
for(const [i,track] of pathsides.entries()){
   for(const p of track.curve.getSpacedPoints(Math.ceil(track.length/.197))){
      assert.ok(paths.clear(p.x,p.y),'Obstructed footway '+i);
      for(const v of traffic){
         const dx=p.x-v.x,dy=p.y-v.y;
         if(abs(dx)>4||abs(dy)>4)continue;
         const u=abs(dx*cos(v.a)+dy*sin(v.a)),w=abs(dy*cos(v.a)-dx*sin(v.a));
         clearance=Math.min(clearance,hypot(Math.max(0,u-1.27),Math.max(0,w-.68)));
      }
   }
   const q=new Vector3(),tan=new Vector3(),start=new Vector3();
   for(let k=0;k<30*174;k++){
      ramble(track,i,k/30,q,tan);
      if(k)assert.ok(hypot(q.x-start.x,q.y-start.y)<.034&&abs(q.z-start.z)<.075,'Walker jumped on path '+i);
      start.copy(q);
   }
}
assert.ok(clearance>.365,'Walkway too close to traffic '+clearance);
for(const p of pools){
   assert.ok(wetland(p.x,p.y).edge<0&&!paths.clear(p.x,p.y));
   const shore=paths.safe(p.x,p.y,.36);
   assert.ok(paths.clear(shore.x,shore.y));
}
for(let j=0;j<5400;j++){
   const a=plough(j/30),b=plough((j+1)/30);
   assert.ok(hypot(b.x-a.x,b.y-a.y)<.085,'Tractor jumped at the headland');
}
console.log(pathsides.length+' pedestrian paths clear all six vans. Minimum sampled clearance '+clearance.toFixed(2)+' m. Checked turnarounds and pond banks.');
