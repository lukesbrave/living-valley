import * as T from 'three';
import {smooth,sequence} from './county.js';
const {cos,sin,PI,max,exp}=Math;
const times={auto:0,sunset:.547,night:.765,morning:.036,noon:.235};
const skies=['auto','rain','mist','sun'];
const valid=(arr,v)=>arr.includes(v)?v:'auto';
const icons={
 auto:'<path d="M7 6a8 8 0 1 1-2 9M7 2v5H2M12 7v5l3 2"/>',
 noon:'<circle cx="12" cy="12" r="5" fill="#efae3b"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 sunset:'<path d="M6 15a6 6 0 0 1 12 0" fill="#ef883a"/><path d="M2 15h20M5 19h14M12 2v4M2 7l3 3m17-3-3 3"/>',
 night:'<path d="M18 17A9 9 0 0 1 8 4a9 9 0 1 0 10 13Z" fill="#426382"/><path d="M18 3v6m-3-3h6M13 11h1"/>',
 sun:'<circle cx="15" cy="8" r="5" fill="#ffc643"/>',
 rain:'<path d="m8 18-2 4m7-4-2 4m7-4-2 4" stroke="#346984"/>',
 mist:'<path d="M3 6h11M6 10h15M2 14h13M8 18h12"/>',
 cloud:'<path d="M6 16a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 1 1 0 6Z" fill="#a5c8cd"/>'
};
export function almanac(scene,sun,climate,reduced,calendar){
 const search=new URLSearchParams(location.search),clock=document.querySelector('#daylight'),sky=document.querySelector('#weather');
 const names=Object.keys(times);
 let time=valid(names,search.get('time')),weather=valid(skies,search.get('weather')),dirty=true;
 const next=(arr,v)=>arr[(arr.indexOf(v)+1)%arr.length];
 const label=v=>v==='auto'?'automatic':v;
 const main=document.querySelector('main');
 function paint(b,html,title){
    b.title=title;b.setAttribute('aria-label',title);
    b.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#503723" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+html+'</svg>';
 }
 function sync(){
    main.dataset.time=time;main.dataset.weather=weather;
    paint(clock,time==='morning'?icons.sunset.replace('#ef883a','#f7ca67'):icons[time],'Time of day • '+label(time)+' (L). Switch to '+label(next(names,time)));
    paint(sky,({mist:icons.mist,sun:icons.noon,auto:icons.sun+icons.cloud,rain:icons.cloud+icons.rain})[weather],
        'Weather • '+label(weather)+' (V). Switch to '+label(next(skies,weather)));
    dirty=true;
 }
 clock.onclick=()=>{time=next(names,time);sync();};
 sky.onclick=()=>{weather=next(skies,weather);sync();};
 addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.code==='KeyL')clock.click();else if(e.code==='KeyV')sky.click();
 });
 sync();
 const rain=shower(scene,climate);
 const target=new T.Vector4(),direction=new T.Vector3();
 // Offer a morning arrival on the market link. Other entrances keep
 // the late morning light of the original tour.
 const start=search.get('spot')==='market'?.027:.163;
 let initial=true;
 return (age,dt,camera)=>{
    // The clock only advances with the village. Manual choices also work
    // when the OS requests a still image or the simulation is paused.
    const phase=time==='auto'?(start+age/360)%1:times[time];
    const h=sin(phase*PI*2)+.185;
    const day=smooth(-.34,.39,h),warm=1-smooth(.08,.937,Math.abs(h));
    const light=day+.37*(1-day)*warm;
    const dusk=warm*(1-smooth(.1,.4,-h));
    const cycle=(age%189);
    const rainTime=smooth(73,94,cycle)*(1-smooth(108,126,cycle));
    const rainLevel=weather==='auto'?rainTime:Number(weather==='rain');
    const fog=weather==='auto'?max(.72*smooth(97,128,cycle)*(1-smooth(131,165,cycle)),.53*(1-smooth(.015,.122,phase))):Number(weather==='mist');
    target.set(light,dusk,rainLevel,fog);
    direction.set(-cos(phase*2*PI-.48),.545+.14*sin(phase*2*PI),.19+.63*Math.abs(h)).normalize();
    const blend=initial||reduced.matches?1:1-exp(-dt*2.12);
    const changed=dirty||sun.distanceToSquared(direction)>.000001||
        Math.abs(climate.value.x-light)+Math.abs(climate.value.y-dusk)+Math.abs(climate.value.z-rainLevel)+Math.abs(climate.value.w-fog)>.001;
    sun.lerp(direction,blend).normalize();climate.value.lerp(target,blend);
    calendar.phase=phase;calendar.time=time;calendar.rain=climate.value.z;
    calendar.still=reduced.matches;
    rain(age,camera);
    initial=dirty=false;
    return changed;
 };
}

// Slanted strokes fall through a camera-centred volume in world space.
// Keep the same drops when turning. Sheltered views still have depth testing.
function shower(scene,climate){
 const rand=sequence(7762),points=[],side=[];
 for(let i=0;i<3900;i++){
    const p=[rand()*46,rand()*46,rand()*24];
    points.push(...p,...p);side.push(0,1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('tip',new T.Float32BufferAttribute(side,1));
 const time={value:0};
 const o=new T.LineSegments(g,new T.ShaderMaterial({uniforms:{time,climate},transparent:true,depthWrite:false,
    vertexShader:`uniform float time;attribute float tip;varying float fade;
    void main(){
       vec3 box=vec3(46.,46.,24.);
       vec3 falling=position+vec3(2.68,.44,-14.)*time;
       vec3 d=mod(falling-cameraPosition+box*.5,box)-box*.5;
       fade=smoothstep(1.,4.,length(d))*(1.-smoothstep(12.,23.,length(d)))*(.31+.69*tip);
       vec3 p=cameraPosition+d+vec3(.053,.009,-.297)*tip;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform vec4 climate;varying float fade;
    void main(){gl_FragColor=vec4(vec3(.33,.395,.46)*(.67+.33*climate.x),fade*climate.z*.48);}`}));
 o.frustumCulled=false;scene.add(o);
 return (age,camera)=>{time.value=age;o.visible=climate.value.z>.012&&camera.position.z<84;};
}
