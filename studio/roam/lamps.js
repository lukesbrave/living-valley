import * as T from 'three';
import {kit,cream,iron,gold} from './workshop.js';
import {at,doors} from './lanes.js';
import {shops} from './trade.js';
import {crossings,ground,sequence} from './county.js';
import {pools,orchard,meadow} from './landforms.js';

// Emissive glass, soft pools of light on the ground and lens halos are
// separate. The geometry occludes each halo when you walk behind a wall.
export function lamps(scene,mesh,homes,climate){
 const k=kit(),rays=[],fireflies=[],rand=sequence(102);
 const pos=[],tint=[],indices=[];
 function lantern(x,y,z,h=2.48){
    const H=z+h;
    k.rod([x,y,z-.08],[x,y,H-.26],.071,iron,8,.73);
    k.rod([x,y,z],[x,y,z+.43],.139,0x263137,9,.75);
    k.rod([x,y,z+.411],[x,y,z+.482],.118,gold);
    k.rod([x,y,H-.391],[x,y,H-.229],.082,iron,8,2.45);
    k.box(x,y,H,.281,.281,.427,0xffda89,0,7);
    for(const i of [-1,1])for(const j of [-1,1])
       k.box(x+.138*i,y+.138*j,H,.029,.029,.48,iron);
    k.box(x,y,H+.236,.419,.419,.077,iron);
    k.rod([x,y,H+.265],[x,y,H+.447],.284,iron,4,.18);
    k.egg(x,y,H+.477,.065,.065,.085,gold);
    rays.push(x,y,H);
    const start=pos.length/3;
    for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
       const X=x+(i-4)*.77,Y=y+(j-4)*.77;
       const n=pos.length/3;
       pos.push(X,Y,ground(X,Y)+.063);tint.push((i-4)/4,(j-4)/4);
       if(i&&j)indices.push(n-10,n-9,n,n,n-1,n-10);
    }
 }
 for(const h of homes){
    const p=h.front(doors[h.type]+1.16,-6.48);
    lantern(p.x,p.y,h.z,2.29);
 }
 for(const s of shops){
    const l=at(s,-1.91,-.83);
    lantern(l.x,l.y,s.z,2.46);
    // Small warm bulbs follow the pennant line over the market.
    if(s.i===1)for(let j=0;j<16;j++){
       const p=at(s,(j/15-.5)*10.06,1.49),z=s.z+4.39-.435*Math.sin(j*Math.PI/15);
       k.box(p.x,p.y,z-.095,.115,.115,.174,cream,0,7);
       rays.push(p.x,p.y,z-.12);
    }
 }
 for(const b of crossings)for(const i of [-1,1])for(const j of [-1,1]){
    lantern(b.x+i*(b.w-1),b.y+j*2.17,1.36,1.49);
 }
 lantern(pools[0].x-4.56,pools[0].y-7.96,pools[0].z+.43,1.64);
 k.finish(g=>mesh(g,'LANTERN'));
 const g=new T.BufferGeometry();g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('local',new T.Float32BufferAttribute(tint,2));
 const glow=new T.Mesh(g,new T.ShaderMaterial({uniforms:{climate},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 local; varying vec2 st;
    void main(){st=local;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform vec4 climate;
    void main(){
       float a=1.-smoothstep(.26,.86,climate.x-.18*climate.y);
       gl_FragColor=vec4(.33,.152,.045,a*max(0.,1.-length(st))*.706);
    }`}));
 scene.add(glow);
 const time={value:0},scale={value:1};
 function sparks(pos,bugs){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    const o=new T.Points(g,new T.ShaderMaterial({uniforms:{climate,time,scale},depthWrite:false,transparent:true,
       blending:T.AdditiveBlending,defines:bugs?{INSECT:1}:{},
       vertexShader:`uniform vec4 climate;uniform float time,scale;varying float opacity;
       void main(){
          vec3 p=position;
          float seed=p.x*33.2+p.y*71.33;
          opacity=1.-smoothstep(.26,.89,climate.x-.215*climate.y);
          #ifdef INSECT
          p+=vec3(.76*sin(time*.84+seed),.68*cos(time*.67+seed),.34*sin(time*1.71+seed));
          opacity*=(1.-climate.z)*smoothstep(-.46,.96,sin(seed+2.87*time))*(1.-smoothstep(32.,62.,distance(p,cameraPosition)));
          #endif
          vec4 v=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          #ifdef INSECT
          gl_PointSize=clamp(.51*scale/-v.z,2.,31.);
          #else
          gl_PointSize=clamp(2.33*scale/-v.z,15.,141.);
          #endif
       }`,
       fragmentShader:`varying float opacity;
       void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float halo=exp(-r*r*4.51);
          #ifdef INSECT
          gl_FragColor=vec4(.95,.886,.31,(.291*halo+.87*exp(-r*r*50.))*opacity);
          #else
          gl_FragColor=vec4(1.,.586,.18,(.26*halo+.87*exp(-r*r*52.))*opacity);
          #endif
       }`}));
    scene.add(o);return o;
 }
 for(const p of [...pools,meadow,orchard,...shops])for(let j=0;j<61;j++){
    const x=p.x+rand()*17-8.5,y=p.y+rand()*17-8.5;
    fireflies.push(x,y,Math.max(ground(x,y),p.z||0)+.43+rand()*1.84);
 }
 const lanterns=sparks(rays,false),bugs=sparks(fireflies,true);
 return (t,k)=>{
    time.value=t;scale.value=k;
    glow.visible=lanterns.visible=bugs.visible=climate.value.x-.22*climate.value.y<.89;
 };
}
