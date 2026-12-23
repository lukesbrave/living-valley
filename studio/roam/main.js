import {harbour} from './harbour.js';
import {whales} from './whales.js';
import {visitors} from './visitors.js';
import {wildlife} from './wildlife.js';
import {lamps} from './lamps.js';
import {almanac} from './almanac.js';
import {husbandry} from './husbandry.js';
import {water} from './water.js';
import {atlas} from './atlas.js';
import {trading} from './delivery.js';
import {fingerposts} from './signposts.js';
import {ground as surface} from './county.js';
import {countryside} from './fields.js';
import * as T from 'three';
import {light} from './light.js';
import {loadWorld,cottages} from './model.js';
import {landscape,living} from './valley.js';
import {direct} from './move.js';

const canvas=document.querySelector('#green'),buttons=[...document.querySelectorAll('nav button')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function problem(e){
 console.error(e);
 document.querySelector('#progress').hidden=true;
 const label=document.querySelector('output');
 label.textContent='This village needs WebGL 2. Open it in a browser with graphics acceleration enabled.';
 label.hidden=false;
}

async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.085,1800);
 camera.up.set(0,0,1);
 scene.background=new T.Color().setRGB(.317,.411,.498);
 const ground=new T.CanvasTexture(document.createElement('canvas'));
 ground.image.width=ground.image.height=1024;
 const film=light(renderer,scene,camera,ground);
 const day={};
 const weather=almanac(scene,film.sun,film.climate,reduced,day);
 const world=await loadWorld();
 const homes=cottages(world,film.mesh);
 const flora=landscape(world,film.mesh,homes,ground);
 const county=countryside(film.mesh,flora);
 const wild=wildlife(film.mesh),farm=husbandry(film.mesh,flora),ponds=water(film.mesh);
 const villageLife=visitors(film.mesh);
 const afterDark=lamps(scene,film.mesh,homes,film.climate);
 const life=living(scene,homes,flora,film.clearance,film.climate);
 const market=await trading(scene,film.mesh,world,homes);
 const boats=harbour(film.mesh,market.actor),pod=whales(film.mesh);
 const tour=direct(canvas,camera,homes,buttons,reduced,flora.trees,fingerposts(scene,film.mesh),market);
 const map=atlas(camera,tour);
 // A small ivory ring sits directly on the ground at a tapped destination.
 const goal=new T.Mesh(new T.RingGeometry(.174,.211,48),
    new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'void main(){gl_FragColor=vec4(.92,.835,.679,.82);}'}));
 goal.visible=false;scene.add(goal);
 const onRound=new URLSearchParams(location.search).has('trade');
 let previous,age=reduced.matches?5.88:(onRound?3.87:0),dirty=true,stamp=-1,shadeAge=-1,quality=1,samples=0,average=0;
 function resize(){
   camera.aspect=innerWidth/innerHeight;
   camera.updateProjectionMatrix();tour.reframe();film.resize(quality);
   dirty=true;
 }
 addEventListener('resize',resize);resize();
 document.addEventListener('visibilitychange',()=>{previous=undefined;});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();previous=undefined;});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 let arrival=document.querySelector('#arrival');
 function tick(now){
   if (arrival) {
      try {
         frame(now);
         if (!document.hidden) {
            arrival.remove();arrival=null;
            document.querySelector('main').inert=false;
         }
      } catch (error) { problem(error); }
   } else frame(now);
 }
 function frame(now){
   if(document.hidden){requestAnimationFrame(tick);return;}
   const dt=previous===undefined?0:Math.max(0,Math.min(.096,(now-previous)*.001));
   previous=now;
   if(!reduced.matches&&!tour.frozen)age+=dt;
   // Let the live shadow map keep its regular cadence. Still frames
   // also need a redraw when a time or weather control changes.
   if(weather(age,dt,camera)&&(reduced.matches||tour.frozen))dirty=true;
   market.schedule(age,day,tour.riding);
   const lens=tour.advance(dt,age);
   let change=false;
   for(const home of homes){
      home.detail(camera.position);
      const p=home.clock.value;
      if(home.drawn!==p){
         home.drawn=p;change=true;
         home.shell.userData.cast.visible=home.shell.visible=p>0;
         home.rooms.visible=p>.078&&p<.985;
      }
   }
   if(change&&(now-stamp>54||!tour.busy)){dirty=true;stamp=now;}
   if(!tour.busy&&change)dirty=true;
   if((!reduced.matches&&!tour.frozen)||tour.changed||dirty||change){
      const destination=tour.target;
      goal.visible=!!destination;
      if(destination)goal.position.set(destination.x,destination.y,surface(destination.x,destination.y)+.098);
      market.update(age,camera.position,tour.street,day);map();
      villageLife(age,camera.position);
      boats(age,camera.position,day);pod(age,camera.position,film.climate.value);
      if(age-shadeAge>.071||dirty){shadeAge=age;dirty=true;}
      county(age);farm(age);ponds(age);wild(age,camera.position,film.climate.value);
      const scale=canvas.height*camera.projectionMatrix.elements[5]*.5;
      life(age,scale,camera.position);afterDark(age,scale);
      film.render(age,lens,dirty,tour.free,reduced.matches||tour.frozen?0:dt,tour.street,tour.riding||tour.watching);dirty=false;
   }
   if(dt>0&&age>1.4&&!reduced.matches&&quality>.57){
      average+=dt;samples++;
      if(samples===32){
        if(average/samples>.039){quality*=.82;resize();}
        average=0;samples=0;
      }
   }
   requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}
start().catch(problem);
