// No browser required. Check the real door, verge, shop and dock geometry.
import assert from 'node:assert/strict';
import {homes,paths} from './grounds.mjs';
import {households} from './routines.js';
import {places} from './lanes.js';
import {millRotor} from './hamlets.js';
import {delivery,shops} from './trade.js';
import {downstream} from './river-tour.js';
import {ground,river,height,waterLevel,cascades} from './county.js';
import {Mesh,Vector3} from 'three';
const {sin,cos,hypot,min,max,abs,PI}=Math;
homes.forEach(h=>{h.clock.value=1;h.entrance={value:new Vector3()};});
const traffic=shops.flatMap((_,id)=>Array.from({length:600},(_,j)=>delivery(9+j/30,id)));
const residents=households(homes);
let room=100;
for(const {way,h,role,key} of residents.people){
 const vans=traffic.filter(v=>hypot(v.x-h.x,v.y-h.y)<way.length+10);
 for(let d=0;d<=way.length;d+=.045){
    const {x,y}=way.pose(d);
    // The interior steps and the sellers' bays are off limits to the camera.
    if(d>2.17&&!(role==='seller'&&way.length-d<1.21))
       assert.ok(paths.clear(x,y),'Obstruction on route '+key+' at '+x+','+y);
    for(const v of vans){
       const dx=x-v.x,dy=y-v.y;
       if(abs(dx)>4||abs(dy)>4)continue;
       const u=abs(dx*cos(v.a)+dy*sin(v.a)),w=abs(dy*cos(v.a)-dx*sin(v.a));
       room=min(room,hypot(max(0,u-1.27),max(0,w-.68)));
    }
 }
}
assert.ok(room>.38,'Too close to a delivery van');
console.log(residents.people.length+' daily walks, minimum vehicle clearance '+room.toFixed(2));
const loop=households(homes);
const outside=()=>loop.people.filter(p=>p.d>0);
let t=0;
function play(seconds,phase,time,rain){
 let seen=0,umbrellas=0,waves=0,purchases=0;
 for(let i=0;i<seconds*20;i++){
    const before=loop.people.map(r=>r.p);
    loop.update(t,{time,phase,rain,still:false});
    for(const p of loop.people){
       const b=before[p.key],d=hypot(p.p.x-b.x,p.p.y-b.y);
       if(t>0)assert.ok(d<.155,'Unexpected jump at '+t+' on '+p.key);
       assert.ok(Number.isFinite(p.angle+p.p.z+p.stride));
       if(p.bag>.95&&p.returning)purchases++;
       if(p.cover>.85)umbrellas++;
       if(p.guestAt>=0&&p.atShop>1&&homes[p.guestAt].entrance.value.z>.75)waves++;
    }
    if(homes.some(h=>h.entrance.value.z>.5))seen++;
    t+=.05;
 }
 return {seen,umbrellas,waves,purchases};
}
play(2,.765,'night',0);
assert.equal(outside().length,0);
assert.deepEqual(loop.stalls,[0,0]);
const morning=play(51,.036,'morning',0);
assert.ok(morning.seen&&morning.waves);
assert.deepEqual(loop.stalls,[1,1]);
assert.ok(morning.purchases>0);
const wet=play(75,.235,'noon',1);
assert.ok(wet.umbrellas);
assert.equal(outside().length,2,'Only covered stallholders should remain out');
play(40,.235,'noon',0);
assert.ok(outside().length>30);
play(115,.547,'sunset',0);
assert.deepEqual(loop.stalls,[0,0]);
assert.equal(outside().length,0);
loop.update(t,{time:'noon',phase:.235,rain:0,still:true});
assert.deepEqual(loop.stalls,[1,1]);
console.log('Passed shop opening, greetings, purchases, shelter, returning after rain, closing and reduced motion');
for(const i of [3,4]){
 const {x,y,z,a}=places[i].hero;
 let wheel;
 const spin=millRotor(g=>{wheel=new Mesh(g);wheel.userData.cast={};return wheel;},x,y,z,a);
 const anchor=wheel.position.clone(),axis=new Vector3(sin(a),-cos(a),0);
 const point=new Vector3(0,8,0),tip=new Vector3();
 for(let k=0;k<360;k++){
    spin(k*PI/180);
    const arm=point.clone().applyMatrix4(wheel.matrix).sub(anchor);
    assert.ok(abs(arm.dot(axis))<.00001&&abs(arm.length()-8)<.00001);
    if(k)assert.ok(abs(arm.distanceTo(tip)-.13962)<.0001);
    tip.copy(arm);
 }
}
console.log('Both mills stayed on their fixed shafts for a full rotation');
let level=Infinity;
for(let y=264;y>=-204;y-=.05){
 assert.ok(waterLevel(y)<=level+.0001);
 level=waterLevel(y);
 assert.ok(level-height(river(y),y)>.95,'Channel obstruction at '+y);
}
assert.equal(cascades.length,3);
const feet={x:98,y:-161};
for(let i=0;i<420;i++){
 paths.move(feet,0,-.08);
 assert.ok(abs(ground(feet.x,feet.y)-.4)<.03,'Lost the pier');
}
assert.ok(feet.y<=-192.65&&feet.y>=-192.81,'Missed the end of Duck Dock');
let previous;
for(let i=0;i<=62*30;i++){
 const pose=downstream(i/30);
 assert.ok(Object.values(pose).every(Number.isFinite));
 if(previous)assert.ok(hypot(pose.x-previous.x,pose.y-previous.y,pose.z-previous.z)<1.18);
 previous=pose;
}
console.log('Passed mountain source to ocean gradient, dock access, water edges and flight path');
