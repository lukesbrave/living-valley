import {meadow,orchard,pools,bank,onPier,streamY,crops} from './landforms.js';
import {kit,locate,oak,iron,cream,pine,dark} from './workshop.js';
import {ground,sequence,smooth} from './county.js';
const {cos,sin,PI,max,abs,hypot}=Math,tau=2*PI;
const rnd=sequence(8723);
const green=[0x748326,0x8ba434,0x57722b,0xa1a539];
const petals=[0xf8edd6,0xe7a91a,0xc9341b,0x89689b,0xf9de86];
function drift(k,x,y,n=7,colour=0xffd436){
 for(let i=0;i<n;i++){
    const a=rnd()*tau,r=rnd()*.78,u=x+r*cos(a),v=y+r*sin(a),z=ground(u,v);
    const h=.16+.33*rnd();
    k.face(0x63772a,[u-.023,v,z-.074],[u+.023,v,z-.074],[u+.03,v,z+h]);
    k.egg(u+.03,v,z+h,.078,.062,.042,colour,a);
    k.egg(u+.034,v-.004,z+h+.033,.032,.031,.027,0xef8e0c);
 }
}
function garden(mesh){
 const k=kit(),blades=kit();
 function tufts(x,y,r,count){
    for(let j=0;j<count;j++){
       const a=rnd()*tau,d=rnd()*r,u=x+d*cos(a),v=y+d*sin(a),z=ground(u,v)-.059;
       if(onPier(u,v))continue;
       const h=.119+rnd()*.235;
       for(let i=0;i<3;i++)blades.face(green[i],[u-.024,v,z],[u+.029,v+.033,z],[u+.15*cos(a+i*2),v+.15*sin(a+i*2),z+h]);
    }
 }
 for(const p of pools){
    for(let i=0;i<109;i++){
       const a=2.39996*i,r=bank(p,a)+.1+rnd()*.24;
       const x=p.x+r*p.rx*cos(a),y=p.y+r*p.ry*sin(a);
       tufts(x,y,1.31,86);
       if(i%2&&!onPier(x,y))drift(k,x,y,8,petals[i%5]);
    }
    for(let j=0;j<31;j++){
       const x=p.x-p.rx-j*(p.reach-p.rx)/32;
       tufts(x,streamY(p,x)+1.79*(j%2?1:-1),.94,47);
    }
 }
 for(const p of [orchard,meadow]){
    for(let j=0;j<150;j++){
       const u=p.x+(rnd()-.5)*p.w*1.88,v=p.y+(rnd()-.5)*p.h*1.95;
       tufts(u,v,1.63,56);
       if(j%2)drift(k,u,v,8,petals[j%5]);
    }
 }
 for(let j=0;j<63;j++){
    const x=crops.x+13.89,y=crops.y+rnd()*23-11.5;
    tufts(x,y,.61,31);
    drift(k,x,y,5,petals[j%3]);
 }
 // A ladder against the tree with a loose apple.
 const x=orchard.x+4,y=orchard.y-8.34,z=ground(x,y);
 for(const d of [-1,1])k.rod([x+d*.39,y,z],[x+d*.39,y+1.45,z+3.95],.061,pine);
 for(let j=1;j<=10;j++)k.rod([x-.43,y+.127*j,z+.35*j],[x+.43,y+.127*j,z+.35*j],.046,oak);
 k.finish(mesh);blades.finish(g=>mesh(g,'WHEAT',null,false));
}

function hives(mesh){
 const k=kit(),points=[];
 for(let i=0;i<5;i++){
    const x=meadow.x+(i-2)*1.84,y=meadow.y+.23*(i-2)**2,z=ground(x,y);
    points.push({x,y,z});
    const c=[0x517976,0xf7d780,0xc74524,0x7a988e,0x8a6898][i];
    for(const side of [-1,1])for(const d of [-1,1])
       k.box(x+.364*side,y+.328*d,z+.142,.132,.132,.716,oak);
    k.box(x,y-.116,z+.474,1.09,1.12,.099,pine);
    for(let j=0;j<4;j++){
       k.round(x,y,z+.654+j*.322,.978,.879,.32,j%2===0?cream:c);
       k.box(x,y-.45,z+.71+j*.322,.296,.05,.047,oak);
    }
    k.box(x,y-.45,z+.56,.62,.054,.046,iron);
    k.box(x,y,z+1.811,1.176,1.094,.15,iron);
    k.box(x,y,z+1.893,1.151,1.092,.065,c);
    k.egg(x,y,z+1.993,.19,.15,.12,0x91866c,i);
 }
 // A drift of sunflowers and lavender around the hive stands.
 for(let j=0;j<79;j++){
    const x=meadow.x+15*(rnd()-.5),y=meadow.y+3+3*rnd(),z=ground(x,y),h=1.15+1.36*rnd();
    k.rod([x,y,z-.06],[x,y,z+h],.031,0x678426,4);
    for(const s of [-1,1])k.egg(x+.151*s,y,z+.58*h+s*.187,.217,.086,.064,0x789527,[0,-.461*s,.27]);
    for(let i=0;i<10;i++){
       const a=i*tau/10;
       k.egg(x+.18*cos(a),y,z+h+.18*sin(a),.13,.038,.072,0xffb21e,[0,-a,0]);
    }
    k.egg(x,y-.049,z+h,.142,.059,.143,0x6f391d);
 }
 for(let j=0;j<280;j++){
    const x=meadow.x+randSide(j),y=meadow.y-1.-3*rnd(),z=ground(x,y);
    const top=z+.42+.56*rnd();
    k.rod([x,y,z-.09],[x,y,top],.025,0x507534,4);
    k.egg(x,y,top,.071,.072,.183,j%3?0x8862ae:0xce9db4);
 }
 function randSide(j){return (j%2?1:-1)*(1.52+rnd()*3.02);}
 k.finish(mesh);
 const b=kit();b.egg(0,0,0,.095,.06,.063,0xe29d13);
 for(const x of [-.05,.014])b.rod([x,0,0],[x+.021,0,0],.062,0x2e261b,7);
 b.egg(.077,0,0,.043,.049,.049,iron);
 for(const d of [-1,1])b.egg(-.019,d*.066,.063,.044,.086,.022,0xf6f4cc,.49*d);
 const geo=b.finish(g=>g);
 const bees=Array.from({length:26},()=>mesh(geo,'',null,false));
 return (t,eye,sky)=>{
    const close=hypot(eye.x-meadow.x,eye.y-meadow.y,eye.z-12)<56;
    for(const [i,o] of bees.entries()){
       const h=points[i%5],a=t*(1.1+.19*(i%4))+3.1415*i+.2*i;
       const flight=sky.x*(1-sky.z)*(.52+.48*sin(.7*t+i));
       o.visible=close&&flight>.036;
       if(!o.visible)continue;
       const x=h.x+1.11*flight*sin(a),y=h.y-.54-2.8*flight;
       const z=h.z+.568+flight*(1.11+.43*cos(2.87*a));
       o.rotation.x=.49*sin(t*28+i);
       locate(o,{x,y,z,a:Math.atan2(-cos(.7*t+i),cos(a))});
    }
 };
}

function windfall(mesh){
 const fruit=kit(),k=kit(),fur=0xb07342;
 fruit.egg(0,0,0,.143,.137,.143,0xe83419);
 fruit.rod([0,0,.11],[.034,0,.225],.019,dark);
 fruit.egg(.079,0,.195,.082,.041,.019,0x617528,.22);
 const apple=fruit.finish(mesh);
 k.egg(0,0,.27,.412,.231,.26,fur);
 k.egg(-.382,0,.263,.116,.104,.119,0xf8e3c1);
 k.egg(.29,0,.46,.225,.201,.234,fur);
 k.egg(.436,0,.406,.117,.147,.119,0xd9ac76);
 k.egg(.553,0,.437,.038,.054,.032,0x562f29);
 for(const s of [-1,1]){
    k.egg(.355,.182*s,.538,.036,.024,.035,0x211c18);
    k.egg(.23,s*.131,.812,.071,.084,.269,fur,[-.196*s,-.29,0]);
    k.egg(.263,s*.131,.83,.051,.064,.216,0xe7a185,[-.196*s,-.29,0]);
    k.egg(.264,s*.118,.068,.17,.091,.067,0xf5d7a5);
    k.egg(-.15,s*.138,.085,.195,.088,.091,0xd3a470);
 }

 const bun=k.finish(mesh);bun.rotation.order='ZYX';
 const X=orchard.x+5.76,Y=orchard.y-10.43;
 return t=>{
    const v=t%14;

    // Three little hops in each direction with a pause to sniff the apple.
    const h=max(0,Math.min(3,(v-1.39)/.57))-max(0,Math.min(3,(v-7.39)/.57));
    const x=X+3.8-h*.961,y=Y-.21;
    const bob=abs(sin(PI*h));
    bun.rotation.y=.22*sin(h*tau)+.17*sin(5*t)*(1-bob);
    locate(bun,{x,y,z:ground(x,y)+.337*bob,a:PI*(1-smooth(5.27,6.53,v)+smooth(11.3,12.69,v))});
    const f=max(0,v-.49),fall=max(0,2.42-4.893*f*f),bounce=max(0,1.56*(f-.704)-4.9*(f-.704)**2);
    const step=smooth(1.,2.3,v),u=X+step*.25,w=Y+1.94*(1-smooth(.49,1.46,v));
    apple.rotation.y=step*2.96;
    apple.scale.setScalar(1-smooth(11.69,12.23,v)+smooth(12.23,14,v));
    locate(apple,{x:u,y:w,z:ground(u,w)+.138+fall+bounce+(v>12.23?2.42:0)});
 };
}
export function wildlife(mesh){
 garden(mesh);
 const bees=hives(mesh),hop=windfall(mesh);
 return (t,eye,sky)=>{bees(t,eye,sky);hop(t);};
}
