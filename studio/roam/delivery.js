import {neighbours} from './neighbours.js';
import * as T from 'three';
import {sizes,payload} from './carriers.generated.js';
import {inflate} from './model.js';
import {kit,locate,show,cream,iron,pine,oak,gold,dark,stock,crate,colours} from './workshop.js';
import {shops,previous,period,rest,delivery} from './trade.js';
import {workshops} from './stalls.js';
import {at} from './lanes.js';
import {mix,smooth,ground,deck} from './county.js';
const {PI,sin,cos,abs,max,min,floor}=Math;
const tau=PI*2;
function lorry(k,c){
 // A little flatbed with a contrasting roof, enamel lamps, mesh grille,
 // a drop-side load bed and a driver visible through the cab.
 k.round(0,0,.412,2.27,1.076,.26,0x3e3429);
 k.round(.419,0,.637,1.35,1.109,.486,c);
 k.round(.877,0,.836,.549,.966,.319,c);
 k.round(.257,0,.994,.796,1.038,.216,c);
 k.round(.21,0,1.57,.929,1.24,.132,cream);
 k.round(.21,0,1.64,.8,1.12,.06,c);
 k.round(-.132,0,1.231,.072,1.064,.696,c);
 k.round(.27,0,1.147,.31,.41,.44,0x466565);
 k.egg(.29,.154,1.376,.112,.102,.138,0xc27d50);
 k.egg(.27,.154,1.452,.124,.114,.079,0x4b2c1d);
 k.egg(.313,.154,1.479,.16,.119,.051,cream);
 k.round(.543,0,1.09,.091,1.081,.102,dark);
 k.round(1.134,0,.694,.048,.61,.433,iron);
 for(let j=-4;j<=4;j++)k.round(1.17,j*.059,.697,.024,.026,.336,0xb4a780);
 k.egg(1.182,0,.842,.019,.043,.058,gold);
 k.round(1.168,0,.436,.121,1.208,.114,0xdbcdad);
 k.box(-.663,0,.682,1.15,1.141,.134,oak);
 for(const s of [-1,1]){
    for(const x of [-.139,.605])k.round(x,s*.507,1.288,.074,.081,.49,c);
    k.round(.27,.541*s,.818,.762,.077,.398,c);
    k.round(.073,s*.584,.96,.135,.034,.035,gold);
    k.egg(.31,s*.583,.8,.151,.012,.117,cream);
    k.egg(.31,s*.597,.8,.093,.009,.074,c);
    k.rod([.556,s*.517,1.22],[.58,s*.662,1.28],.014,iron,6);
    k.egg(.581,s*.664,1.29,.031,.047,.073,iron);
    k.rod([1.043,s*.436,.804],[1.151,s*.436,.804],.116,0xdba44c,14);
    k.egg(1.151,s*.436,.804,.042,.094,.094,0xfff3b3);
    for(const x of [-.787,.767])k.round(x,.525*s,.598,.735,.224,.152,c);
    k.box(-.662,.544*s,.767,1.136,.065,.132,pine);
    k.box(-1.227,s*.426,.617,.083,.126,.076,0xcf2520);
 }
 for(const x of [-1.207,-.124]){
    for(const y of [-.508,.508])k.box(x,y,.906,.067,.075,.392,oak);
    for(const z of [.832,.996])k.box(x,0,z,.068,1.124,.132,pine);
 }
 crate(k,-.957,0,.753,1.016);
 k.round(-.947,.012,.98,.381,.347,.116,0xaea26c);
}
function tyres(k){
 for(const s of [-1,1]){
    k.rod([0,s*.457,0],[0,s*.646,0],.293,0x2b2a28,22);
    k.rod([0,s*.643,0],[0,s*.662,0],.19,cream,20);
    k.rod([0,s*.659,0],[0,s*.686,0],.13,0x804125,16);
    k.egg(0,s*.69,0,.072,.031,.072,0xecc577);
    for(let j=0;j<5;j++)k.egg(.104*cos(j*tau/5),s*.688,.104*sin(j*tau/5),.014,.012,.014,gold);
 }
}
function boxOf(mesh,i){
 const k=kit();crate(k,0,0,0);stock(k,i,0,0,.209);
 return k.finish(mesh);
}
async function cast(mesh){
 const bytes=await inflate(payload);
 let cursor=0;
 const read=(Type,count)=>{const data=new Type(bytes,cursor,count);cursor+=data.byteLength;return data;};
 const people=sizes.map(([n,count])=>{
    const paint=read(Uint8Array,4*n),index=read(Uint16Array,count);
    const poses=Array.from({length:21},()=>read(Int16Array,3*n));
    return {n,paint,index,poses};
 });
 // Only the two tiny shared pose banks are stored. Interpolate gait, arm
 // position and the shift of weight onto a planted foot independently.
 return (who,colour)=>{
    const {n,paint,index,poses}=people[who];
    const tint=paint.slice(),shirt=who?0x67a797:0xb5532c;
    for(let j=0;j<tint.length;j+=4)if((paint[j]<<16|paint[j+1]<<8|paint[j+2])===shirt){
       tint[j]=colour>>16;tint[j+1]=colour>>8&255;tint[j+2]=colour&255;
    }
    const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3);
    g.setIndex(new T.BufferAttribute(index,1));
    g.setAttribute('dye',new T.BufferAttribute(tint,4,true));
    g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
    g.boundingSphere=new T.Sphere(new T.Vector3(0,0,.8),1.18);
    const o=mesh(g);
    return (pt,angle,stride,walking,grip,wave=0)=>{
       show(o,!!pt);if(!pt)return;
       const phase=(stride/.894*8)%8,b=floor(phase),f=phase-b;
       const weights=[(1-grip)*(1-walking),(1-grip)*walking*(1-f),(1-grip)*walking*f,
          grip*(1-walking),grip*walking*(1-f),grip*walking*f];
       const ids=[0,b+1,1+(b+1)%8,9,10+b,10+(b+1)%8];
       if(wave>0){
          const w=min(wave,2.999),l=floor(w);
          ids.splice(0,6,l===0?0:l+17,l+18);weights.splice(0,6,1-(w-l),w-l);
       }
       pos.array.fill(0);
       for(let j=0;j<ids.length;j++)if(weights[j]){
          const src=poses[ids[j]],w=weights[j]*.0145/220;
          for(let l=0;l<pos.array.length;l++)pos.array[l]+=src[l]*w;
       }
       pos.needsUpdate=true;
       locate(o,pt,angle);
    };
 };
}
const width=1.87;
function station(s,merchant,porter,incoming,outgoing){
 const sign=s.dir,load=-.438*sign,send=.359*sign;
 const origin=(x,y,z=0)=>({...at(s,x,y),z:s.z+z});
 function place(o,p,a,scale=1){o.scale.setScalar(max(.001,scale));locate(o,p,s.a+a);}
 return (t,eye,age,open)=>{
    const near=Math.hypot(s.x-eye.x,s.y-eye.y,s.z-eye.z)<92;
    if(!near||open===0){
       merchant(null);porter(null);show(incoming,false);show(outgoing,false);return;
    }
    const f=(a,b)=>smooth(a,b,t);
    const walk=(a,b)=>f(a,a+.17)*(1-f(b-.17,b));
    const step=(a,b)=>min(1,max(0,(t-a)/(b-a)));
    const pick=f(1.06,1.39),put=f(3.52,3.9),grab=f(4.54,4.93),drop=f(6.98,7.38);
    const y=-1.138-width*(step(0,1.29)-step(1.97,3.49)+step(5.33,6.96)-step(7.83,9.33));
    const x=mix(load,send,step(3.88,4.56)-step(5.33,6.96));
    const angle=PI*(f(1.4,1.97)-f(4.93,5.33)+f(7.38,7.83)-f(9.36,9.92));
    const weight=walk(0,1.29)+walk(1.97,3.49)+walk(3.88,4.56)+walk(5.33,6.96)+walk(7.83,9.33);
    const dist=width*(step(0,1.29)+step(1.97,3.49)+step(5.33,6.96)+step(7.83,9.33))+
       .78*step(3.88,4.56);
    const grip=pick-put+grab-drop;
    const turn=.16*sin(1.58*age+s.i)*f(10,11)*(1-f(27,28));
    const bob=.025*weight*sin(dist*PI/.447)**2;
    porter(origin(x,y),s.a+angle+turn,dist,weight,grip);
    const hand=origin(x+.337*sin(angle),y-.337*cos(angle),.866+bob);
    // Cargo stays in the same hands throughout the turn, and settles onto
    // the actual shelf before the next parcel is picked up.
    const deck=origin(load,-3.358,.754),back=origin(load,-.797,.831),front=origin(send,-.797,.831);
    function pass(o,a,b,r,h,scale){
       const u=mix3(a,hand,r),p=mix3(u,b,h);
       place(o,p,angle*(1-h),scale);
    }
    show(incoming,t<rest&&t<5.36);
    show(outgoing,t>=3.19&&t<rest);
    if(incoming.visible)pass(incoming,deck,back,pick,put,1-f(4.82,5.36));
    if(outgoing.visible)pass(outgoing,front,deck,grab,drop,f(3.19,3.75));
    // A shopkeeper behind the counter acknowledges the driver and serves
    // arriving neighbours while the van is on the road.
    const wave=(f(7.08,7.65)-f(9.68,10.42))*(2.25+.67*sin(t*9));
    const chat=f(11,15)-f(21,24);
    merchant(origin(.17*sin(age*.79),.29),s.a+.16*sin(age)+chat*.69,0,0,0,wave);
 };
}
function mix3(a,b,t){return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)};}
export async function trading(scene,mesh,world,homes){
 const stands=workshops(scene,mesh,world);
 const actor=await cast(mesh);
 const shopsAt=shops.map(s=>station(s,actor(s.i%2,s.paint),actor(1-s.i%2,colours[(s.i+1)%6]),
    boxOf(mesh,previous(s.i)),boxOf(mesh,s.i)));
 const residents=neighbours(mesh,actor,homes);
 const wheel=kit();tyres(wheel);
 const tyre=wheel.finish(g=>g);
 const cargo=shops.map(s=>boxOf(mesh,s.i));
 const vans=shops.map((s,id)=>{
    const k=kit();lorry(k,[0x285d55,0xad4227,0x30637b,0x9c3444,0xbb762a,0x479783][id]);
    const cab=k.finish(mesh),wheels=[mesh(tyre),mesh(tyre)];
    const shadow=new T.Mesh(new T.PlaneGeometry(3.72,2.23),new T.ShaderMaterial({
       transparent:true,depthWrite:false,
       vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:'varying vec2 st;void main(){vec2 p=abs(st-.5);float d=length(max(p-vec2(.195,.14),vec2(0.)));gl_FragColor=vec4(.11,.084,.042,.49*(1.-smoothstep(.0,.315,d)));}'}));
    scene.add(shadow);
    return {cab,wheels,shadow};
 });
 const state=vans.map((_,id)=>delivery(0,id));
 const aim=stands.flatMap(({building,plaque},i)=>[building,plaque].map(o=>{
    o.userData.shop=i;return o;
 }));
 vans.forEach(({cab},id)=>{cab.userData.van=id;aim.push(cab);});
 // Finish any round already on the road before parking for the night.
 // An explicit delivery ride can still run outside trading hours.
 let lastTick,roadTime=0;
 const openings=shops.map(()=>0);
 const morningView=new URLSearchParams(location.search).get('spot')==='market';
 function schedule(t,day,riding){
    const first=lastTick===undefined,dt=first?0:t-lastTick;
    lastTick=t;
    const operating=riding||day.phase<.534;
    if(first||day.still)roadTime=operating?t+(morningView?10.5:0):0;
    else if(operating)roadTime+=dt;
    else if(roadTime%period>.00001)roadTime=min(roadTime+dt,Math.ceil(roadTime/period)*period);
    const unloading=roadTime%period>0&&roadTime%period<rest+.35;
    for(let id=0;id<6;id++){
       state[id]=delivery(roadTime,id);
       const dayStart=day.time==='morning'||day.time==='auto'&&day.phase<.06;
       const serving=operating||unloading;
       const delay=[0,1.72,.76,1.26,.43,.12][id];
       if(first||day.still)openings[id]=day.still?Number(serving):
           Number(serving&&(!dayStart||riding||!morningView)||day.time==='sunset');
       else if(serving)openings[id]=min(1,openings[id]+(t<delay&&!riding&&morningView?0:dt*.73));
       else openings[id]=max(0,openings[id]-dt*.58);
    }
 }
 function update(t,eye,street,day){
    const neighbours=residents.walk(t,eye,day);
    for(let i=0;i<6;i++)stands[i].shutters(smooth(0,1,openings[i]),residents.stalls);
    // Keep to the passing side until the rear axle clears the viewer.
    // The bridge has less verge, so bound the offset by the actual kerb.
    if(street>.1)for(const v of state){
       const truck=vans[v.id],dx=eye.x-v.x,dy=eye.y-v.y;
       const c=cos(v.a),s=sin(v.a),along=dx*c+dy*s,side=dy*c-dx*s;
       if(v.loading||along>12||along<-6||abs(side)>2.6){truck.passing=0;continue;}
       if(!truck.passing)truck.passing=side>0?-1:1;
       const ease=(1-smooth(1.85,12,along))*smooth(-6,-1.7,along);
       // Reserve the footway even if the viewer stands in a lane.
       let room=1.32;
       for(const p of neighbours){
          const u=p.x-v.x,w=p.y-v.y;
          if(abs(u)>10||abs(w)>10)continue;
          const across=(w*c-u*s)*truck.passing;
          if(across<=0)continue;
          const gap=abs(u*c+w*s);
          room=min(room,max(0,across-1.07)+1.32*smooth(1.7,8.35,gap));
       }
       const shift=truck.passing*min(room,max(0,1.2+side*truck.passing))*ease*street*(1-v.near);
       const b=deck(v.x,v.y);
       v.x-=s*shift;v.y+=c*shift;
       if(b)v.y=min(b.y+1.24,max(b.y-1.24,v.y));
       v.z=ground(v.x,v.y);
    }
    for(let id=0;id<6;id++){
       const v=state[id];
       const {i,j,clock,x,y,z,a,slope}=v,{cab,wheels,shadow}=vans[id];
       shopsAt[i](clock,eye,t,openings[i]);
       const close=Math.hypot(eye.x-x,eye.y-y,eye.z-z)<116;
       cab.rotation.order='ZXY';cab.rotation.y=-slope;
       locate(cab,v);
       shadow.rotation.order='ZXY';shadow.rotation.y=-slope;
       locate(shadow,{x,y,z:z+.034,a});
       const pos=(u,w,h)=>new T.Vector3(u,w,h).applyMatrix4(cab.matrix);
       for(const [b,o] of wheels.entries()){
          show(o,close);if(!close)continue;
          o.rotation.order='ZXY';o.rotation.y=-slope+v.travel/.293;
          locate(o,pos(b?.767:-.787,0,.299),a);
       }
       cab.userData.route=shops[i].goods+' to '+shops[j].name;
       const box=cargo[i];
       show(box,clock>=rest&&close);
       if(box.visible){
          const side=mix(shops[i].dir,shops[j].dir,smooth(.12,.88,v.f));
          box.rotation.order='ZXY';box.rotation.y=-slope;
          locate(box,pos(-.438,.412*side,.754),a);
       }
    }
 }
 return {aim,state,schedule,update,actor};
}
