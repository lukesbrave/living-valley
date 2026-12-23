import {kit,locate,show,oak,gold,cream,dark,iron,pine,crate} from './workshop.js';
import {posts,boxes,at} from './lanes.js';
import {shops} from './trade.js';
import {smooth,ground} from './county.js';
const {PI,sin,cos,hypot,abs}=Math,tau=PI*2;

// The envelope is made of alternating stitched gores. Ropes run from
// the lower seam to the four corners of the wicker basket.
function balloon(mesh){
 const k=kit(),red=0xc13f25,blue=0x185654;
 const pt=(a,b)=>{
    const w=6.69*sin(b)*(1+.232*cos(b))*(1.-.027*cos(a*16));
    return [w*cos(a),w*sin(a),14+9.04*cos(b)];
 };
 for(let i=0;i<64;i++)for(let j=0;j<22;j++){
    const a=tau*i/64,b=2.79*j/22;
    const c=j<2||j===18||j===21?blue:j===2||j===17||j===19?gold:i%8<4?red:cream;
    k.face(c,pt(a,b),pt(a+tau/64,b),pt(a+tau/64,b+2.79/22),pt(a,b+2.79/22));
 }
 for(const x of [-1,1])for(const y of [-1,1]){
    k.rod([x*.95,y*.727,1.62],[x*1.36,y*1.31,6.1],.069,dark,5);
    k.rod([x*1.36,y*1.31,6.1],[x*2.694,y*2.68,7.77],.042,oak,5);
    k.egg(x,y*.684,1.16,.224,.235,.436,0xdec187);
 }
 for(let j=0;j<7;j++)k.round(0,0,.24+j*.212,2.16,1.73,.243,j%2?pine:oak);
 k.round(0,0,1.65,2.23,1.816,.178,dark);
 k.rod([0,0,4.63],[0,0,5.78],1.06,blue,19,1.59);
 k.egg(0,0,3.8,.366,.343,.834,0xff9f23);
 for(const s of [-1,1]){
    k.egg(.454*s,0,1.814,.304,.241,.43,s>0?red:blue);
    k.egg(.454*s,0,2.34,.217,.207,.238,0xd79050);
    k.egg(.454*s,0,2.478,.26,.26,.13,dark);
 }
 const o=k.finish(g=>mesh(g,'',null,false));
 o.rotation.order='ZXY';
 return t=>{
    o.rotation.x=.032*sin(.58*t);o.rotation.y=.019*cos(.51*t);
    locate(o,{x:-94+44*sin(t*.0156),y:127+19*cos(t*.023),z:42+4.6*sin(.089*t),a:.1*t});
 };
}
function post(mesh){
 const k=kit(),red=0xb72619;
 k.rod([0,0,-.09],[0,0,.31],.344,iron,20);
 k.rod([0,0,.27],[0,0,1.39],.305,red,24);
 k.rod([0,0,1.38],[0,0,1.47],.379,red,24);
 k.egg(0,0,1.45,.32,.32,.103,red);
 k.egg(0,0,1.54,.068,.068,.11,red);
 k.round(0,-.297,1.207,.396,.058,.116,red);
 k.round(0,-.334,1.212,.352,.036,.048,iron);
 k.box(0,-.306,.893,.234,.023,.316,cream);
 for(let i=-2;i<=2;i++)k.box(0,-.321,.888+i*.047,.148,.014,.009,iron);
 k.egg(0,-.309,.572,.044,.017,.042,gold);
 const box=k.finish(g=>g),bird=kit();
 bird.egg(-.014,0,.166,.196,.136,.134,0x704327);
 bird.egg(.096,0,.241,.133,.125,.144,0x69331a);
 bird.egg(.157,0,.205,.093,.118,.104,0xe74d0b);
 bird.rod([.207,0,.24],[.327,0,.246],.047,gold,6,.12);
 bird.egg(-.231,0,.177,.151,.052,.037,dark,[0,.29,0]);
 for(const i of [-1,1]){
    bird.egg(.155,i*.11,.292,.021,.023,.019,iron);
    bird.rod([0,.051*i,0],[0,.051*i,.12],.01,dark,4);
 }
 const body=bird.finish(g=>g),wing=kit();
 wing.egg(-.067,.129,0,.126,.194,.038,0x77503e,.3);
 const feather=wing.finish(g=>g);
 const perches=posts.map((p,i)=>{
    const {x,y}=boxes[i];
    const z=ground(x,y);
    locate(mesh(box),{x,y,z,a:p.a});
    const robin=mesh(body),wings=[mesh(feather),mesh(feather)];
    for(const w of wings)w.rotation.order='ZXY';
    let start=-10,near=false;
    return (t,eye)=>{
       const d=hypot(x-eye.x,y-eye.y,z+1.5-eye.z);
       const close=d<38;
       for(const o of [robin,...wings])show(o,close);
       if(!close){near=false;return;}
       if(!near&&d<3.68&&t-start>5.4){start=t;near=true;}
       if(d>6.5)near=false;
       const u=smooth(0,4.21,t-start),a=u*tau;
       const lift=sin(u*PI),theta=p.a-.93;
       const v=at({x,y,a:theta},1.97*sin(a),2.16*(1-cos(a)));
       const h=z+1.61+lift*(2.83+.239*sin(a*3))+.093*maxHop(t+i);
       const yaw=theta+a+.72*sin(t*1.82+i)*((1-lift)**4);
       const origin={...v,z:h,a:yaw};
       locate(robin,origin);
       for(const [j,w] of wings.entries()){
          w.scale.y=j?1:-1;
          w.rotation.x=(j?1:-1)*(.98*sin(41*t)*smooth(0,.12,lift)-.176);
          locate(w,{...origin,z:h+.174});
       }
    };
 });
 return (t,eye)=>perches.forEach(update=>update(t,eye));
}
const maxHop=t=>Math.max(0,sin(t*2.04)-.91)*11.1;
function bakeryCat(mesh){
 const k=kit(),tail=kit(),amber=0xc56422,fur=0xe4862a;
 crate(k,0,0,0,2.2);k.box(0,0,.589,1,.79,.099,pine);
 k.egg(-.069,0,.801,.419,.235,.179,amber);
 for(const x of [-.306,-.15,0])k.egg(x,0,.873,.056,.213,.14,fur);
 k.egg(.238,-.112,.899,.216,.187,.209,fur);
 for(const s of [-1,1]){
    k.rod([.238+.124*s,-.12,.985],[.228+.163*s,-.12,1.186],.091,amber,5,.06);
    k.egg(.229+s*.082,-.284,.909,.044,.018,.011,dark,s*.1);
    k.egg(.248+s*.047,-.276,.84,.065,.044,.037,cream);
    k.egg(.21+s*.077,-.277,.692,.069,.095,.045,cream);
 }
 k.egg(.235,-.318,.873,.023,.021,.021,dark);
 for(let j=0;j<9;j++)tail.egg(-.174*sin(j*.27),-.043*j,-.034*j,.068,.069,.066,j===8?cream:j%4<2?amber:fur);
 const cat=k.finish(mesh),tip=tail.finish(mesh);
 const s=shops[0],p={...at(s,2.61,-.59),z:s.z,a:s.a+.21};
 locate(cat,p);tip.rotation.order='ZXY';
 return t=>{
    tip.rotation.x=.28*sin(2.47*t)+.38*sin(.71*t);
    locate(tip,{...at(p,-.348,-.03),z:p.z+.82,a:p.a+.41*sin(t*1.47)});
 };
}
export function visitors(mesh){
 const float=balloon(mesh),fly=post(mesh),cat=bakeryCat(mesh);
 return (t,eye)=>{float(t);fly(t,eye);cat(t);};
}
