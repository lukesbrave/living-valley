import {bindGuide} from './guide.js';
import {downstream} from './river-tour.js';
import {plough} from './husbandry.js';
import {pools,crops,orchard,meadow} from './landforms.js';
import {shops,period,rest} from './trade.js';
import {places,posts,doors} from './lanes.js';
import {bounds} from './paths.js';
import {villages,height,smooth,closest,ground} from './county.js';
import * as T from 'three';
import {walker,depth,floor,rim} from './walk.js';

const {sin,cos,min,max,hypot,PI}=Math;
const limit=(v,low=0,high=1)=>max(low,min(high,v));
const ease=s=>{const t=limit(s);return t*t*t*(10+t*(-15+t*6))};
const lerp=(a,b,t)=>a+(b-a)*t;
const delta=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
const interpolate=(a,b,t)=>({
 x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),
 yaw:a.yaw+delta(a.yaw,b.yaw)*t,pitch:lerp(a.pitch,b.pitch,t),d:lerp(a.d,b.d,t)
});
const wide={x:0,y:1.4,z:1.33,d:47.8,pitch:.755,yaw:.088};
const duration=6.55;

export function direct(canvas,camera,homes,buttons,reduced,trees,signs=[],market=null){
 const stroll=walker(homes,trees,reduced,market);
 const finishing=new Set();
 const landmarks=places.slice(1).flatMap(({hero,well},i)=>{
    const {landmark,z}=villages[i+1];
    const mill=landmark==='mill';
    return [{...hero,w:mill?3.46:6.53,d:mill?4.13:4.56,roof:z+(mill?14:landmark==='spire'?18:13)},
       {...well,a:0,w:1.76,d:1.7,roof:z+4.31}];
 });
 let localRise=null,ride=null,closeUp=0;
 let pose={...wide},selected=-1,flight=null,building=null,changed=true;
 let auto=false,idle=0,frozen=false,free=false;
 const status=document.querySelector('main');
 function mark(i){
    selected=i;
    buttons.forEach((button,j)=>{
       if(i===j)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
    });
    document.title=i<0?'The Living Valley':(i<4?buttons[i].ariaLabel:villages[homes[i].i].name)+' · The Living Valley';
    status.dataset.home=String(i);
 }
 // Frame the valley on both landscape screens and tall phones.
 function region(){
    const narrow=smooth(.99,.44,camera.aspect);
    return {x:0,y:-28,z:4,yaw:.035,pitch:.611+.339*narrow,d:498+72*narrow};
 }
 // Leave the fingerpost within reach at the right of the frame, even on
 // narrow screens. Free zoom and a return flight keep the user's heading.
 function approach(v){
    const i=villages.indexOf(v);
    return i>0?posts[i].a+limit(.25+.42*(camera.aspect-.46),.25,.663):wide.yaw;
 }
 function leaveRide(){
    if(!ride)return;
    ride=null;delete status.dataset.delivery;
    document.querySelector('#manifest').hidden=true;
    free=true;changed=true;
 }
 function follow(id,instant=false){
    if(onFoot())stroll.anchor(pose);
    stroll.stop();release();pressed.clear();brake();mark(-1);
    if(building){finishing.add(building.id);building=null;}
    free=auto=frozen=false;
    ride={id,from:{...pose},t:instant?3:0};
    document.querySelector('#manifest').hidden=false;
 }
 function nearestVan(here){
    let best=Infinity,id=0;
    for(const v of market.state){
       const d=hypot(here.x-v.x,here.y-v.y);
       if(d<best){best=d;id=v.id;}
    }
    return id;
 }
 function track(dt){
    const v=market.state[ride.id];
    const {clock}=v;
    const arrival=clock>period-4;
    const s=shops[arrival?v.j:v.i];
    const source=shops[v.product],target=shops[clock<3.71?v.i:v.j];
    const label=source.goods+' from '+source.name+' to '+target.name;
    if(status.dataset.delivery!==label){
       status.dataset.delivery=label;
       document.querySelector('#manifest span').textContent=source.goods;
       document.querySelector('#manifest small').textContent=source.name+'  →  '+target.name;
    }
    const town=v.near;
    const phase=arrival?clock-period:clock;
    const front=s.i===2||s.i===3;
    const yard=s.a-(front?.18:s.dir*.55)+(front?.25:s.dir*.31)*smooth(-.8,rest+1,phase);
    const road=v.a-PI/2+.18;
    const heading=road+delta(road,yard)*town;
    const yaw=ride.yaw===undefined||reduced.matches?heading:
       ride.yaw+limit(delta(ride.yaw,heading)*(1-Math.exp(-dt*(town>.98?6:2.25))),-dt*1.35,dt*1.35);
    ride.yaw=yaw;
    const next={x:v.x-1.81*sin(s.a)*town,y:v.y+1.81*cos(s.a)*town,
       z:v.z+1.23+.035*town,d:lerp(21.4,13.26,town),pitch:lerp(.753,.279+.07*smooth(5,12,phase),town),yaw};
    ride.t+=dt;
    const k=reduced.matches?1:ease(ride.t/2.25);
    // Unwrap the heading while joining a vehicle that is already turning.
    const turn=ride.turn===undefined?delta(ride.from.yaw,yaw):
       ride.turn+delta(ride.from.yaw+ride.turn,yaw);
    ride.turn=turn;
    pose=interpolate(ride.from,next,k);pose.yaw=ride.from.yaw+k*turn;
    if(ride.from.d<rim){
       const launch=reduced.matches?1:ease(ride.t/.89);
       pose.d=lerp(ride.from.d,max(rim,pose.d),launch);
    }
    pose.d+=sin(PI*k)*min(38,hypot(next.x-ride.from.x,next.y-ride.from.y)*.49);
    ride.zoom=town*k;
    changed=true;
 }
 // The binoculars take the existing camera to a corner of the valley.
 // A free gesture always releases the view, including a moving subject.
 const viewpoints={
    source:[52.8,255,42,46,.548,-.38],falls:[62.2,209,16.65,33,.335,.32],
    estuary:[32,-169,0,96,.67,2.84],harbour:[97.7,-184.2,2.1,41,.52,.42],
    ducks:[95,-194.4,-.52,14,.36,-.35],whales:[91,-227,1.6,26,.24,2.96]
 };
 const spots=['tractor','pond','orchard','creek','wheat','bees','market','door','mill','eastmere',...Object.keys(viewpoints),'river'];
 let riverStart=null;
 let spot=-1,watching=false;
 function lookout(i,t){
    const name=spots[i];
    if(name==='river'){
       if(riverStart===null&&!flight)riverStart=t;
       return downstream(reduced.matches?11:t-(riverStart??t));
    }
    if(viewpoints[name]){
       const [x,y,z,d,pitch,yaw]=viewpoints[name];
       return {x,y,z,d,pitch,yaw};
    }
    if(name==='door'){
       const h=homes[17],p=h.front(doors[h.type],-5.39);
       return {x:p.x,y:p.y,z:h.z+1.31,d:13.39,pitch:.432,yaw:h.a+.075};
    }
    if(spots[i]==='mill'||spots[i]==='eastmere'){
       const m=places[spots[i]==='mill'?4:3].hero;
       return {x:m.x+sin(m.a)*2.91,y:m.y-cos(m.a)*2.91,z:m.z+8.31,d:31,pitch:.227,yaw:m.a+.31};
    }
    if(spots[i]==='market'){
       const s=shops[1];
       return {x:s.x+.72,y:s.y-1.14,z:s.z+1.34,d:15.9,pitch:.406,yaw:s.a-.36};
    }
    const site=[plough(t),pools[0],orchard,pools[1],crops,meadow][i];
    const x=site.x+[0,-1,5,1,8,0][i],y=site.y+[0,-1,-9,0,0,0][i];
    const z=(site.z??ground(x,y))+[1.04,.39,.89,.35,1.31,1.2][i];
    const yaw=[.39,.55,-.19,-.49,.55,.38][i],pitch=[.343,.544,.282,.694,.218,.26][i];
    return {x,y,z,d:[14.1,20.1,14.7,19.9,14.3,14.8][i],pitch,yaw};
 }
 function discover(i=(spot+1)%spots.length,instant=false){
    if(onFoot())stroll.anchor(pose);
    stroll.stop();release();brake();pressed.clear();mark(-1);
    if(building){finishing.add(building.id);building=null;}
    auto=free=frozen=false;
    const dest=lookout(i,0);
    spot=i;riverStart=null;
    if(instant)pose=dest;
    else fly(dest,3.14,Math.min(68,.38*hypot(dest.x-pose.x,dest.y-pose.y)));
    watching=true;
 }
 function county(){
    if(onFoot())stroll.anchor(pose);
    stroll.stop();pressed.clear();brake();mark(-1);
    auto=free=frozen=false;
    if(building){finishing.add(building.id);building=null;}
    fly(region(),pose.d<29?3.55:2.55,0);
    flight.region=true;
 }
 function stance(id,progress=1){
    if(id<0)return {...wide};
    const h=homes[id],i=h.type??id,sgn=i%2?-1:1;
    const front=h.front(0,-1.42);
    const ready=ease((progress-.565)/.411);
    const arrival=1-ease(progress/.411);
    const yaw=h.a+sgn*(arrival*.136+ready*[.30,.25,.23,.159][i]+(i===3?.156:-.031));
    return {x:front.x,y:front.y,z:(h.z||0)+2.895+.48*arrival+.49*ready,
       d:[14.43,15.34,14.49,15.78][i]+arrival*1.95+ready*[4.17,4.45,3.59,4.09][i],pitch:.109+arrival*.164+ready*.183,yaw};
 }
 function fly(to,duration,arc,newBuild=-1){
    watching=false;
    if(ride){leaveRide();free=false;}
    flight={from:{...pose},to,duration,arc,elapsed:0,newBuild};
    if(reduced.matches)flight.elapsed=duration;
    changed=true;
 }
 function visit(i,manual=true){
    if(manual)auto=false;
    if(onFoot())stroll.anchor(pose);
    stroll.stop();
    idle=0;free=false;frozen=false;brake();pressed.clear();
    if(i>=homes.length||i<0)i=-1;
    if(localRise){
       for(const h of localRise.lots)h.clock.value=1;
       localRise=null;
    }
    if(building!==null&&building.id===i){
       mark(i);
       fly(stance(i,homes[i].clock.value),1.1,.7);flight.track=i;return;
    }
    mark(i);
    const fresh=i>=0&&homes[i].clock.value===0;
    if(building&&building.id!==i){
       finishing.add(building.id);building=null;
    }
    const dest=stance(i,fresh?0:1);
    const distance=hypot(dest.x-pose.x,dest.y-pose.y);
    const initial=homes.every(h=>h.clock.value===0)&&i===0;
    const length=pose.d>130?2.7:initial?1.94:limit(1.12+distance*.06+Math.abs(delta(dest.yaw,pose.yaw))*.31,1.16,3.08);
    fly(dest,length,min(14.,distance*.654)*(pose.d>32?.29:1),fresh?i:-1);
 }
 function rebuild(){
    const at=onFoot()?stroll.feet:pose;
    const area=closest(at.x,at.y);
    if(!area||pose.d>150){reset();return;}
    if(onFoot())stroll.anchor(pose);
    stroll.stop();pressed.clear();brake();mark(-1);
    auto=free=frozen=false;
    const v=villages[area];
    const lots=homes.filter(h=>h.i===area);
    for(const h of lots)h.clock.value=0;
    localRise={lots,t:0};
    fly({x:v.x,y:v.y,z:v.z+2.5,yaw:pose.yaw,pitch:.798,d:70},1.7,1);
 }
 function reset(){
    finishing.clear();building=null;flight=null;pose={...wide};lift=0;
    for(const h of homes)h.clock.value=h.i?1:0;
    visit(0);
 }
 function skip(n){
    const next=selected<0||selected>=4?(n>0?0:3):selected+n;
    visit(next>=4?-1:next);
 }
 function release(){
    watching=false;
    leaveRide();
    if(flight?.newBuild>=0&&!building)building={id:flight.newBuild,elapsed:0};
    auto=false;free=true;flight=null;changed=true;
 }
 // Dragging carries the ground under the pointer. Match foreshortening at
 // shallow angles while keeping the horizon reachable on a small screen.
 const drive={vx:0,vy:0,spin:false,wheel:0,px:0,py:0};
 let discovered=-1,dwell=0,lift=0;
 function brake(){
    drive.vx=drive.vy=drive.wheel=dwell=0;drive.dive=false;
 }
 const pixel=()=>2*pose.d*Math.tan(camera.fov*PI/360)/innerHeight;
 function pan(dx,dy){
    const units=pixel(),vx=-dx*units,vy=dy*units/max(.465,sin(pose.pitch));
    const x=pose.x,y=pose.y;
    const {west,east,north}=bounds;
    const south=pose.d<rim?bounds.south:-265;
    pose.x=limit(pose.x+cos(pose.yaw)*vx-sin(pose.yaw)*vy,west,east);
    pose.y=limit(pose.y+sin(pose.yaw)*vx+cos(pose.yaw)*vy,south,north);
    if(pose.d<rim)stroll.shift(pose.x-x,pose.y-y);
 }
 function zoom(logStep,px=innerWidth/2,py=innerHeight/2){
    if(!logStep)return;
    drive.inward=logStep<0;
    const prev=pose.d,sky=region();
    const range=max(Math.abs(pose.x),Math.abs(pose.y));
    const next=limit(prev*Math.exp(logStep),floor,sky.d);
    const before=max(prev,rim),after=max(next,rim),k=Math.log(after/before);
    if(next>prev&&prev<floor+.045){
       stroll.anchor(pose);
       stroll.stop();
    }
    if(k){
       const local=1-ease((before-28)/32);
       const cursor=logStep<0?ease((before-51)/73):0;
       const shift=(1-after/before)*max(local,cursor)*(prev<rim?0:1);
       const ratio=(1-2*py/innerHeight)*Math.tan(camera.fov*PI/360)/Math.tan(pose.pitch);
       const scale=shift/max(.59,1-ratio*cursor);
       pan((innerWidth/2-px)*scale,(innerHeight/2-py)*scale);
       const out=ease((after-65)/(sky.d*.85-65));
       const center=1-Math.exp(-Math.abs(k)*4.8);
       if(k>0){
          const reset=1-Math.exp(-k*5*ease((after-26)/38));
          const settle=max(ease((after/sky.d-.78)/.22),reset*(1-smooth(50,92,after))*(1-smooth(19,39,range)));
          pose.x=lerp(pose.x,0,settle);pose.y=lerp(pose.y,lerp(1,sky.y,out),settle);
          const high=1.102+.272*ease((1.15-camera.aspect)/.7);
          pose.pitch=lerp(limit(pose.pitch+k*.48*local,.079,1.47),lerp(high,sky.pitch,out),max(settle,reset));
       }else{
          pose.pitch=lerp(limit(pose.pitch+k*.39*local,.079,1.47),lerp(.868,sky.pitch,out),center*(1-local));
       }
    }
    if(prev>=rim&&next<rim){
       pose.z=max(pose.z,ground(pose.x,pose.y)+1.24);
       stroll.land(pose);
    }
    if(next>6.55&&prev<=6.55)stroll.stop();
    pose.d=next;changed=true;
 }
 function drop(){
    if(flight?.square){flight.descend=true;return;}
    if(onFoot()){
       const {x,y}=stroll.feet;
       if(hypot(x,y)<26){visit(-1);return;}
       stroll.anchor(pose);stroll.stop();brake();pressed.clear();
       auto=free=frozen=false;mark(-1);
       fly({x,y,z:ground(x,y)+1.89,d:61,pitch:.885,yaw:pose.yaw},1.94,.44);
       return;
    }
    if(pose.d>145&&hypot(pose.x,pose.y)<36){
       visit(-1);flight.descend=true;return;
    }
    release();brake();
    drive.px=innerWidth*.5;drive.py=innerHeight*.5;
    drive.wheel=Math.log(floor/pose.d);drive.dive=true;
 }
 function onFoot(){return pose.d<=6.55&&!flight&&!ride;}
 function rotate(dx,dy){
    if(onFoot()){stroll.look(dx,dy,pose);return;}
    pose.yaw-=dx*.0065;pose.pitch=limit(pose.pitch+dy*.005,.079,1.47);
 }
 function coast(dt){
    if(!free||flight)return;
    if(Math.abs(drive.wheel)>1e-5){
       const k=reduced.matches?drive.wheel:limit(drive.wheel*(1-Math.exp(-dt*(drive.dive?5:12))),-dt*2.43,dt*2.43);
       zoom(k,drive.px,drive.py);drive.wheel-=k;changed=true;
       if(Math.abs(drive.wheel)<.001){
          drive.wheel=0;drive.dive=false;
       }
    }
    if(drive.inward&&pose.d<6.55&&pose.d!==floor&&drive.wheel<=0&&touches.size<2){
       pose.d=lerp(pose.d,floor,reduced.matches?1:1-Math.exp(-dt*13));
       if(pose.d-floor<.004)pose.d=floor;
       changed=true;
    }
    if(!touches.size&&!reduced.matches&&hypot(drive.vx,drive.vy)>3){
       const amount=1-Math.exp(-dt*13.4);
       const x=drive.vx*amount/13.4,y=drive.vy*amount/13.4;
       if(drive.spin||onFoot())rotate(x,y);else pan(x,y);
       drive.vx*=1-amount;drive.vy*=1-amount;changed=true;
    }
 }
 // Find a new plot in free play without seizing the camera or rewinding a build.
 function explore(dt){
    let nearest=-1,d=Infinity;
    const walking=onFoot();
    const focus=walking?stroll.feet:pose;
    homes.forEach((home,i)=>{
       const dx=home.x-focus.x,dy=home.y-focus.y;
       const gap=hypot(dx,dy);
       // A cottage across the lane can enter view before you reach the gate.
       const facing=(dy*cos(pose.yaw)-dx*sin(pose.yaw))/max(.01,gap);
       if(walking&&gap>7.3&&facing<.34)return;
       if(gap<d){nearest=i;d=gap;}
    });
    if(d>(walking?14.7:4.85)||pose.d>27)nearest=-1;
    if(discovered!==nearest){discovered=nearest;dwell=0;}
    if(nearest>=0&&(dwell+=dt)>.31&&!localRise){
       if(selected!==nearest)mark(nearest);
       if(!homes[nearest].clock.value&&building?.id!==nearest){
          if(building)finishing.add(building.id);
          building={id:nearest,elapsed:0};changed=true;
       }
    }
    if(pose.d<rim)return;
    // Drop to the walkers' height when the focus moves off a house.
    const z=lerp(3.28,1.23,ease((d-3.1)/5.3))+max(0,height(pose.x,pose.y));
    if(Math.abs(pose.z-z)>.004){
       pose.z=lerp(pose.z,z,reduced.matches?1:1-Math.exp(-5*dt));changed=true;
    }
 }
 function point(px,py){
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),camera);
    if(onFoot()&&signs.length){
       const hit=ray.intersectObjects(signs,false)[0];
       if(hit&&hit.distance<14){stroll.travel(hit.object.userData.to);return;}
    }
    if(market&&pose.d<105){
       const target=ray.intersectObjects(market.aim,false)[0];
       if(target&&target.distance<(onFoot()?21:pose.d+16)){
          const {shop,van}=target.object.userData;
          follow(van??market.state.find(v=>v.i===shop).id);return;
       }
    }
    let near=Infinity,hit=-1;
    const p=new T.Vector3();
    for(const [i,h] of homes.entries()){
       const box=new T.Box3(new T.Vector3(h.x-4.2,h.y-3.38,h.z||0),new T.Vector3(h.x+4.2,h.y+3.38,(h.z||0)+(h.clock.value?7.5:.28)));
       if(ray.ray.intersectBox(box,p)){
          const d=p.distanceTo(camera.position);
          if(d<near){near=d;hit=i;}
       }
    }
    if(onFoot()){
       // Ground picking must follow the hills and the tops of the bridges.
       for(let t=.18;t<min(near,55);t+=.105){
          ray.ray.at(t,p);
          if(p.z<=ground(p.x,p.y)+.018){stroll.go(p);return;}
       }
       if(hit>=0&&near<55)stroll.door(hit);
       else stroll.go(ray.ray.at(5.5,p));
       return;
    }
    if(pose.d>51&&(hit<0||pose.d>154||hypot(pose.x,pose.y)>36)){
       // March along the viewing ray so raised settlements stay tappable
       // even at a low angle. Pick the village square or a point in a field.
       let found=false;
       for(let t=2;t<1250;t+=1.25){
          ray.ray.at(t,p);
          if(p.z<=height(p.x,p.y)+1){found=true;break;}
       }
       if(!found)return;
       if(hypot(p.x-98,p.y+182)<23){discover(spots.indexOf('harbour'));return;}
       if(hypot(p.x-60,p.y-249)<18){discover(spots.indexOf('source'));return;}
       if(hypot(p.x-62,p.y-207)<28){discover(spots.indexOf('falls'));return;}
       if(p.y< -198){discover(spots.indexOf('whales'));return;}
       const v=villages.find(v=>hypot(p.x-v.x,p.y-v.y)<(v.landmark?26:23));
       if(v===villages[0]){visit(-1);return;}
       const x=limit(v?.x??p.x,bounds.west,bounds.east),y=limit(v?.y??p.y,-265,bounds.north);
       release();mark(-1);brake();
       const z=max(0,height(x,y));
       const close=v&&pose.d<=94&&hypot(pose.x-x,pose.y-y)<24;
       if(close){drop();return;}
       fly({x,y,z:z+2.55,d:v?83:min(106,pose.d),pitch:.817,yaw:v?approach(v):pose.yaw},1.89,5.5);
       flight.square=!!v;
       return;
    }
    if(hit>=0){
       if(hit===selected&&!free&&!flight&&!building){
          const to=stance(hit);to.d*=.798;to.pitch=.181;to.z=3.68;
          fly(to,1.27,0);free=true;
       }else visit(hit);
    }else if(hypot(pose.x,pose.y)>33){
       release();brake();
       for(let t=.1;t<150;t+=.35){
          ray.ray.at(t,p);
          if(p.z<=ground(p.x,p.y)){
             const x=limit(p.x,bounds.west,bounds.east),y=limit(p.y,-265,bounds.north);
             fly({...pose,x,y,z:ground(x,y)+1.65,d:min(pose.d,24)},1.17,1.3);
             return;
          }
       }
    }else if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),0),p)){
       release();
       fly({...pose,x:limit(p.x,-22,22),y:limit(p.y,-23,24),z:1.2,d:min(27,pose.d)},1.39,1.13);
    }
 }
 const touches=new Map();
 let gesture=null;
 function pair(){
    const [a,b]=Array.from(touches.values());
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:max(2,hypot(a.x-b.x,a.y-b.y)),
      angle:Math.atan2(a.y-b.y,a.x-b.x)};
 }
 canvas.addEventListener('pointerdown',e=>{
    if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
    brake();stroll.cancel();
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size===1)gesture={x:e.clientX,y:e.clientY,spin:e.shiftKey||e.button!==0,time:e.timeStamp,moved:false};
    if(touches.size===2){gesture={pair:pair(),moved:true};release();}
 });
 canvas.addEventListener('pointermove',e=>{
    const a=touches.get(e.pointerId);
    if(!a||!gesture)return;
    const X=e.clientX,Y=e.clientY;
    touches.set(e.pointerId,{x:X,y:Y});
    if(gesture.pair){
       if(touches.size!==2)return;
       const prev=gesture.pair,g=pair();
       zoom(Math.log(prev.r/g.r),g.x,g.y);
       if(pose.d>=rim)pan(g.x-prev.x,0);
       rotate(0,g.y-prev.y);
       pose.yaw-=delta(prev.angle,g.angle);
       gesture.pair=g;changed=true;return;
    }
    if(!gesture.moved&&hypot(X-gesture.x,Y-gesture.y)<3)return;
    const dx=X-(gesture.moved?a.x:gesture.x),dy=Y-(gesture.moved?a.y:gesture.y);
    release();
    if(gesture.spin||onFoot())rotate(dx,dy);else pan(dx,dy);
    const rate=1000/max(7,e.timeStamp-gesture.time);
    const cap=innerHeight*(gesture.spin?.95:1.42);
    drive.spin=gesture.spin||onFoot();
    drive.vx=lerp(drive.vx,limit(dx*rate,-cap,cap),.5);
    drive.vy=lerp(drive.vy,limit(dy*rate,-cap,cap),.5);
    gesture.time=e.timeStamp;gesture.moved=true;
 });
 function up(e){
    if(!touches.delete(e.pointerId)||!gesture)return;
    const g=gesture;
    if(touches.size===1){
       const [a]=touches.values();
       gesture={...a,moved:true,time:e.timeStamp};brake();
    }else if(!touches.size){
       gesture=null;
       if(e.type!=='pointerup'||g.pair||e.timeStamp-g.time>65)brake();
       if(e.type==='pointerup'&&!g.moved&&!g.forward&&!g.spin&&hypot(e.clientX-g.x,e.clientY-g.y)<5)point(e.clientX,e.clientY);
    }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,up);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('wheel',e=>{
    if(document.querySelector('#guide[open]')||(!e.deltaY&&!e.deltaX))return;
    e.preventDefault();release();
    const factor=e.deltaMode===1?15:e.deltaMode===2?innerHeight:1;
    drive.dive=false;
    if(e.shiftKey){rotate((e.deltaX||e.deltaY)*factor*.56,0);return;}
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*.65&&!e.ctrlKey){
       if(onFoot())rotate(e.deltaX*factor*.71,0);else pan(-e.deltaX*factor,0);
    }
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)*.65){
       drive.px=e.clientX;drive.py=e.clientY;
       const k=e.deltaY*factor*(e.ctrlKey?.009:.00192);
       if(k*drive.wheel<0)drive.wheel=0;
       drive.wheel=limit(drive.wheel+k,-3.,3.);
    }
 },{passive:false});
 buttons.forEach((b,i)=>b.addEventListener('click',()=>{
    if(selected===i&&!free&&!flight&&!building)visit(-1);
    else visit(i);
 }));
 const pressed=new Set();
 addEventListener('blur',()=>{pressed.clear();touches.clear();gesture=null;brake();});
 addEventListener('keyup',e=>pressed.delete(e.code));
 addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
    if(onFoot()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){
       release();pressed.add(e.code);e.preventDefault();return;
    }
    if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Equal','Minus','NumpadAdd','NumpadSubtract'].includes(e.code)){
       release();pressed.add(e.code);e.preventDefault();return;
    }
    if(e.repeat)return;
    switch(e.code){
       case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4': visit(+e.code.at(-1)-1);break;
       case 'ArrowDown':case 'ArrowRight':skip(1);break;
       case 'ArrowUp':case 'ArrowLeft':skip(-1);break;
       case 'Escape':case 'End':visit(-1);break;
       case 'KeyR':rebuild();break;
       case 'Home':reset();break;
       case 'KeyG':discover();break;
       case 'KeyJ':discover(spots.indexOf('river'));break;
       case 'KeyT':if(market){if(ride)leaveRide();else follow(nearestVan(onFoot()?stroll.feet:pose));}break;
       case 'KeyN':if(onFoot()){release();stroll.onward();}break;
       case 'KeyF':drop();break;
       case 'KeyM':county();break;
       case 'KeyP':frozen=!frozen;break;
       case 'Space':
          auto=!auto;idle=0;
          if(auto&&(!building&&!flight)){visit(selected>=3?-1:selected+1,false);}
          break;
       default:return;
    }
    e.preventDefault();
 });
 function advance(dt,age=0){
    if(watching){
       if(flight)flight.to=lookout(spot,age);else pose=lookout(spot,age);
    }
    const motion=dt;
    coast(dt);
    if(free&&!flight)explore(dt);
    if(frozen)dt=0;
    for(const id of finishing){
       const h=homes[id];
       h.clock.value=reduced.matches?1:min(1,h.clock.value+dt*.442);
       if(h.clock.value===1)finishing.delete(id);
    }
    changed=!!(flight||building||pressed.size)||changed;
    if(gesture&&touches.size===1&&onFoot()&&!gesture.spin&&!gesture.moved){
       gesture.held=(gesture.held||0)+motion;
       if(gesture.held>.29)gesture.forward=true;
    }
    if(onFoot()){
       if(stroll.walk(pose,motion,pressed,!!gesture?.forward)){
          changed=true;
          // A small residual wheel motion must not leave us hovering as we walk.
          if(drive.wheel===0&&!pressed.has('Minus')&&!pressed.has('NumpadSubtract'))drive.inward=true;
       }
    }
    if(pressed.size){
       const key=k=>Number(pressed.has(k));
       if(!onFoot()){
          pan((key('KeyA')-key('KeyD'))*motion*innerHeight*.79,(key('KeyW')-key('KeyS'))*motion*innerHeight*.54);
          rotate((key('KeyQ')-key('KeyE'))*motion*195,0);
       }
       zoom((key('Minus')+key('NumpadSubtract')-key('Equal')-key('NumpadAdd'))*motion*1.61);
    }
    if(flight){
       const f=flight;
       f.elapsed+=dt;
       const q=reduced.matches?1:limit(f.elapsed/f.duration);
       const t=ease(q),arc=sin(PI*t)*f.arc;
       if(f.region)f.to=region();
       pose=interpolate(f.from,f.track===undefined?f.to:stance(f.track,homes[f.track].clock.value),t);
       // A longer focal move needs more time at the human scale. Use a
       // geometric progression on the ascent out of the original village.
       if(f.region&&f.from.d<45){
          const a=f.from.d+18,b=f.to.d+18;
          pose.d=a*Math.pow(b/a,t)-18;
       }
       pose.pitch+=Math.min(.537,arc*.043);pose.d+=arc*.74;
       if(q===1){
          flight=null;
          if(f.descend)drop();
          if(f.newBuild>=0){
             if(building)homes[building.id].clock.value=1;
             building={id:f.newBuild,elapsed:0};
          }
       }
    }
    if(building){
       const b=building;
       b.elapsed+=dt;
       const q=reduced.matches?1:limit(b.elapsed/duration);
       // Linger on the furnished rooms, then let the near wall and roof arrive.
       const p=q<.511?q/.511*.567:q<.629?.567+(q-.511)/.118*.072:.639+(q-.629)/.371*.361;
       homes[b.id].clock.value=p;
       if(!free&&!flight&&selected===b.id)pose=stance(b.id,p);
       if(q===1){homes[b.id].clock.value=1;building=null;}
    }
    if(!building&&!flight&&auto&&(idle+=dt)>2.4){
       if(selected===-1)auto=false;else visit(selected>=3?-1:selected+1,false);
    }
    if(localRise&&!flight){
       localRise.t+=dt;
       localRise.lots.forEach((h,j)=>{h.clock.value=reduced.matches?1:limit((localRise.t-j*.47)/duration);});
       if(localRise.lots.every(h=>h.clock.value===1))localRise=null;
       changed=true;
    }
    if(ride)track(dt);
    const busy=!!(building||flight||localRise);
    const state=flight?'travelling':building?'building':free?'exploring':'settled';
    if(state!==status.dataset.view){status.dataset.view=state;status.setAttribute('aria-busy',String(busy));}
    const mode=onFoot()?'street':pose.d<rim?'approach':'air';
    if(status.dataset.camera!==mode)status.dataset.camera=mode;
    if(watching)status.dataset.spot=spots[spot];else if(status.dataset.spot)delete status.dataset.spot;
    const here=onFoot()?stroll.feet:pose;
    const place=villages[closest(here.x,here.y)];
    const area=pose.d>154?'county':hypot(here.x,here.y)>35?'hills':'green';
    const village=area==='county'?'Valley':hypot(place.x-here.x,place.y-here.y)<30?place.name:'Lane';
    if(status.dataset.village!==village)status.dataset.village=village;
    const to=villages[stroll.destination]?.name||'';
    if(status.dataset.walkingTo!==to)status.dataset.walkingTo=to;
    if(status.dataset.area!==area)status.dataset.area=area;
    closeUp=ride?ride.zoom:closeUp*(reduced.matches?0:Math.exp(-dt*6));
    if(closeUp>.001)changed=true;
    const extension=max(pose.d,rim)-3.47*closeUp;
    const h=extension*cos(pose.pitch);
    camera.position.set(pose.x+h*sin(pose.yaw),pose.y-h*cos(pose.yaw),pose.z+extension*sin(pose.pitch));
    // Measure the height needed to look over a foreground house. Ease
    // the correction independently of the pointer, keeping the same target.
    let extra=0;
    if(free&&h>.1)for(const home of homes){
       if(home.clock.value===0)continue;
       const dx=home.x-pose.x,dy=home.y-pose.y;
       const along=dx*sin(pose.yaw)-dy*cos(pose.yaw);
       const cross=Math.abs(dx*cos(pose.yaw)+dy*sin(pose.yaw));
       const obstruction=ease((along-4.3)/5)*(1-ease((along-h)/5))*(1-ease((cross-2.5)/4));
       const needed=pose.z+((home.z||0)+home.height+.16-pose.z)*h/max(along-.65,4.);
       extra=max(extra,(needed-camera.position.z)*obstruction*ease(home.clock.value/.33));
    }
    lift=lerp(lift,extra,reduced.matches?1:1-Math.exp(-motion*8.5));
    camera.position.z+=lift;
    // Lift the lens over occupied plots when crossing them in free flight.
    // A smooth clearance field also applies when returning to a guided shot.
    for(const h of homes){
       if(h.clock.value===0)continue;
       const dx=camera.position.x-h.x,dy=camera.position.y-h.y;
       const x=dx*cos(h.a)+dy*sin(h.a),y=dy*cos(h.a)-dx*sin(h.a);
       const away=hypot(max(0,Math.abs(x)-4.4),max(0,Math.abs(y)-3.72));
       const roof=(h.z||0)+(h.height+.25)*ease(h.clock.value/.36);
       camera.position.z+=max(0,roof-camera.position.z)*(1-ease(away/3.55));
    }
    if(hypot(camera.position.x,camera.position.y)>26){
       for(const site of landmarks){
          const dx=camera.position.x-site.x,dy=camera.position.y-site.y;
          const x=dx*cos(site.a)+dy*sin(site.a),y=dy*cos(site.a)-dx*sin(site.a);
          const away=hypot(max(0,Math.abs(x)-site.w),max(0,Math.abs(y)-site.d));
          camera.position.z+=max(0,site.roof-camera.position.z)*(1-ease(away/4.4));
       }
       const base=max(-1.33,ground(camera.position.x,camera.position.y));
       camera.position.z=max(camera.position.z,base+1.6+11.4*smooth(29,58,pose.d));
    }
    const dist=hypot(h,camera.position.z-pose.z);
    const p=building?homes[building.id].clock.value:1;
    const rooms=free?0:ease(p/.25)*(1-ease((p-.617)/.231));
    const back=ease((pose.d-23)/24);
    const amount=depth(pose.d);
    if(amount>0)stroll.view(camera,pose,amount);
    else camera.lookAt(pose.x,pose.y,pose.z);
    const aerial=.351*max(1,1.12/camera.aspect);
    const frame=lerp(aerial,min(aerial,.63),ease((pose.d-38)/30));
    const framing=lerp(frame,limit(.422/camera.aspect,.408,.838),smooth(68,313,pose.d));
    const fov=lerp(2*Math.atan(framing)*180/PI,
       2*Math.atan(.572*max(1,.92/camera.aspect))*180/PI,amount);
    const near=lerp(.26+.008*max(0,pose.d-23),.078,amount);
    if(camera.fov!==fov||camera.near!==near){
       camera.fov=fov;camera.near=near;camera.updateProjectionMatrix();
    }
    if(ride||watching)return dist;
    return lerp(max(2,dist-.79-2.53*back+1.38*rooms),6.35,amount);
 }
 // The walking link opens in the requested square with every cottage already built.
 // The normal URL and R always retain the original assembly sequence.
 const start=new URLSearchParams(location.search);
 if(market){
    const pass=document.querySelector('#manifest');
    pass.addEventListener('click',leaveRide);
    pass.addEventListener('keydown',e=>{
       if(e.code==='Enter'||e.code==='Space'){e.stopPropagation();e.preventDefault();leaveRide();}
    });
 }
 document.querySelector('#discover')?.addEventListener?.('click',()=>discover());
 bindGuide({
    map: county,
    walk: drop,
    river: () => discover(spots.indexOf('river')),
    market: () => discover(spots.indexOf('market')),
    bread: () => follow(market.state.find(v=>v.i===0).id),
    replay: rebuild
 }, onFoot);
 if(spots.includes(start.get('spot'))){
    for(const home of homes)home.clock.value=1;
    discover(spots.indexOf(start.get('spot')),true);
 }else if(market&&start.has('trade')){
    for(const home of homes)home.clock.value=1;
    const name=start.get('trade').toLowerCase();
    const id=market.state.find(v=>shops[v.i].name.toLowerCase()===name||(name==='green'&&v.i===0))?.id??0;
    follow(id,true);
 }else if(start.has('map')){
    for(const home of homes)home.clock.value=1;
    mark(-1);pose=region();
 }else if(start.has('walk')){
    for(const home of homes)home.clock.value=1;
    const requested=start.get('walk').toLowerCase();
    const v=villages.find(v=>v.name.toLowerCase()===requested);
    if(requested==='dock')pose={...wide,x:98,y:-173.72,z:1.8,yaw:PI};
    if(v)pose={...wide,x:v.x,y:v.y,z:v.z+1.8,yaw:approach(v)};
    mark(-1);drop();
 }else reset();
 return {advance,dispatch(i){follow(market.state.find(v=>v.i===i).id);},get watching(){return watching;},get riding(){return !!ride;},reframe(){if(!free&&!flight&&pose.d>350)pose=region();},get target(){return onFoot()?stroll.target:null;},get street(){return depth(pose.d);},get free(){return free;},get busy(){return !!(building||flight||localRise);},get frozen(){return frozen;},
   get changed(){const c=changed;changed=false;return c;}};
}
