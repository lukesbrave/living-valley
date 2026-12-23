import {ground,closest,smooth} from './county.js';
import {footpaths,doors,eye} from './paths.js';

const {min,max,sin,cos,hypot,log,exp}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
const mix=(a,b,t)=>a+(b-a)*t;
export const rim=13.15,floor=5.3;
export function depth(d){
 const t=clamp(log(rim/d)/log(rim/floor),0,1);
 return t*t*(3-2*t);
}

export function walker(homes,trees,reduced,market=null){
 const paths=footpaths(homes,trees);
 const feet={x:0,y:0,z:eye,pitch:0};
 let route=[],vx=0,vy=0,steps=0,weight=0,destination=-1,stall=0;
 let leanX=0,leanY=0;
 function cancel(){
    if(leanX||leanY)paths.move(feet,leanX,leanY);
    leanX=leanY=0;
    route=[];destination=-1;stall=0;
 }
 function travel(to){
    const next=paths.journey(feet,to);
    if(next.length){route=next;destination=to;stall=0;}
 }
 function onward(){
    if(destination>=0){cancel();return;}
    travel([1,2,3,5,0,4][closest(feet.x,feet.y)]);
 }
 function stop(){
    cancel();vx=vy=weight=0;feet.z=ground(feet.x,feet.y)+eye;
 }
 // Walk around a parked van. On a guided route, let the eye ease out to
 // the side without moving the underlying waypoint onto the other kerb.
 function clearance(p,guided){
    if(!market)return;
    for(const v of market.state){
       const x=p.x-v.x,y=p.y-v.y;
       if(!v.near||Math.abs(x)>4||Math.abs(y)>4)continue;
       const c=cos(v.a),s=sin(v.a),u=x*c+y*s,w=y*c-x*s;
       const end=1.54-Math.abs(u),side=1.03-Math.abs(w);
       if(side<=0)continue;
       if(guided){
          const offset=(1-smooth(1.54,3.44,Math.abs(u)))*v.near*side*(w<0?-1:1);
          paths.move(p,-s*offset,c*offset);
       }else if(v.loading&&end>0){
          const du=end<side?Math.sign(u||1)*end:0;
          const dw=end<side?0:Math.sign(w||1)*side;
          paths.move(p,du*c-dw*s,du*s+dw*c);
       }
    }
 }
 function land(p){
    stop();
    // Aim for the forecourt on a cottage approach. On the common, land
    // near the point under the lens rather than a full orbit radius away.
    const dist=min(...homes.map(h=>hypot(h.x-p.x,h.y-p.y)));
    const near=clamp((8.55-dist)/3.7,0,1);
    const arm=mix(2.2,10.1,near);
    let x=p.x+sin(p.yaw)*arm,y=p.y-cos(p.yaw)*arm;
    const lane=1.55*sin(.29*y+.26);
    if(near<.1&&Math.abs(y)<44&&Math.abs(lane-x)<1.85)x=mix(x,lane,.7);
    if(market&&near<.1&&hypot(p.x,p.y)<3.6&&cos(p.yaw)>.8){
       // Leave a view past the bakehouse bay and up to the fingerpost.
       x=1.39;y=-2.72;
    }
    Object.assign(feet,paths.safe(x,y,.54));
    clearance(feet,false);
    feet.z=ground(feet.x,feet.y)+eye;
    feet.pitch=mix(.028,-.158,near);
 }
 function look(dx,dy,p){
    const sensitivity=clamp(3.74/innerWidth,.0032,.0067);
    p.yaw-=dx*sensitivity;
    feet.pitch=clamp(feet.pitch+dy*sensitivity,-1.25,1.19);
 }
 function go(point){
    cancel();route=paths.route(feet,point.x,point.y);
 }
 function door(i){
    const p=homes[i].front(doors[homes[i].type??i]+.15,-5.64);
    go(p);
 }
 function walk(p,dt,pressed,forward){
    const key=k=>Number(pressed.has(k));
    const turn=key('KeyQ')+key('ArrowLeft')-key('KeyE')-key('ArrowRight');
    const side=key('KeyD')-key('KeyA');
    const up=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+Number(forward);
    p.yaw+=turn*dt*1.65;
    const speed=key('ShiftLeft')||key('ShiftRight')?4.47:1.97;
    if(turn)cancel();
    let x=0,y=0;
    if(up||side){
       cancel();
       const k=speed/hypot(up,side);
       x=(side*cos(p.yaw)-up*sin(p.yaw))*k;
       y=(side*sin(p.yaw)+up*cos(p.yaw))*k;
    }else if(route.length){
       let target=route[0];
       let d=hypot(target.x-feet.x,target.y-feet.y);
       while(route.length&&d<.075){
          route.shift();if(!route.length){vx=vy=0;cancel();break;}
          target=route[0];d=hypot(target.x-feet.x,target.y-feet.y);
       }
       if(route.length){
          let pace=speed*1.18;
          if(destination>=0){
             const next=route[min(4,route.length-1)];
             const dx=next.x-feet.x,dy=next.y-feet.y;
             const turn=Math.atan2(-dx,dy)-p.yaw;
             const error=Math.atan2(sin(turn),cos(turn));
             p.yaw+=clamp(error*(1-exp(-dt*6)),-dt*2.6,dt*2.6);
             const grade=Math.atan2(ground(next.x,next.y)+eye-feet.z,max(2.1,hypot(dx,dy)));
             feet.pitch+=dt*3.9*(clamp(.065-grade*.8,-.34,.47)-feet.pitch);
             pace*=clamp(1.15-Math.abs(error)*.53,.09,1);
          }
          const k=min(pace,d/max(.001,dt))/max(.001,d);
          x=(target.x-feet.x)*k;y=(target.y-feet.y)*k;
       }
    }
    const drag=reduced.matches||route.length?1:1-exp(-dt*16);
    vx=mix(vx,x,drag);vy=mix(vy,y,drag);
    const beforeX=feet.x,beforeY=feet.y;
    paths.move(feet,vx*dt,vy*dt);
    if(!route.length&&(vx||vy))clearance(feet,false);
    if(route.length&&market){
       const edge={x:feet.x,y:feet.y};
       clearance(edge,true);
       // Limit lateral speed even when a waypoint crosses the van's axis.
       const dx=edge.x-feet.x-leanX,dy=edge.y-feet.y-leanY;
       const k=min(1,dt*2.42/max(.001,hypot(dx,dy)));
       leanX+=dx*k;leanY+=dy*k;
    }
    const moved=hypot(feet.x-beforeX,feet.y-beforeY);
    if(route.length&&moved<.0001){
       if((stall+=dt)>.22){
          const q=route[min(2,route.length-1)],detour=paths.route(feet,q.x,q.y);
          if(detour.length)route.splice(0,3,...detour);else cancel();
          stall=0;
       }
    }else stall=0;
    steps+=moved*4.69;
    weight=mix(weight,min(1,moved/(dt*1.27+.00001)),1-exp(-dt*14));
    feet.z=ground(feet.x,feet.y)+eye+(reduced.matches?0:weight*.016*sin(steps*2));
    return !!(turn||moved>.00001||weight>.001||route.length);
 }
 function view(camera,p,t){
    const z=feet.z;
    const a=camera.position;
    // The same perspective lens descends continuously. At eye height it
    // turns around the walker instead of circling the building.
    const down=Math.atan2(a.z-p.z,hypot(a.x-p.x,a.y-p.y));
    const pitch=mix(down,feet.pitch,t);
    // Rise before retreating, then approach the landing horizontally before
    // descending. This keeps the lens clear when a wall is behind our back.
    const slide=1-(1-t)*(1-t);
    a.set(mix(a.x,feet.x+leanX,slide),mix(a.y,feet.y+leanY,slide),mix(a.z,z,t));
    camera.lookAt(a.x-sin(p.yaw)*cos(pitch),a.y+cos(p.yaw)*cos(pitch),a.z-sin(pitch));
 }
 // Reconstruct an orbit looking forward from our new walking location.
 function anchor(p){
    p.z=ground(feet.x,feet.y)+2.4;p.pitch=clamp(.573+feet.pitch*.38,.42,.865);
    const arm=rim*cos(p.pitch);
    p.x=feet.x-sin(p.yaw)*arm;p.y=feet.y+cos(p.yaw)*arm;
 }
 return {feet,stop,land,look,go,door,walk,view,anchor,onward,travel,get destination(){return destination;},shift(dx,dy){paths.move(feet,dx,dy);},get target(){return route[route.length-1];},cancel};
}
