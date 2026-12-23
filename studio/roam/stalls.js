import {smooth} from './county.js';
import {shops,next} from './trade.js';
import {at} from './lanes.js';
import {kit,locate,show,enamel,cream,iron,pine,oak,gold,dark,loaf,wheat,sack,stock,crate,barrel,bunting,colours,rnd} from './workshop.js';
const {PI,sin,cos}=Math;
function canopy(k,x,y,w,d,z,paint,cloth=k){
 for(const i of [-1,1])for(const j of [-1,1]){
    const a=x+i*(w*.5-.27),b=y+j*(d*.5-.24);
    k.box(a,b,z/2,.097,.097,z+.1,oak);
    k.egg(a,b,z+.12,.087,.087,.121,gold);
 }
 for(const side of [-1,1]){
    k.box(x,y+side*(d*.5-.24),z-.11,w-.25,.115,.125,dark);
    for(let j=0;j<13;j++){
       const a=x-w/2+j*w/13,b=a+w/13,c=j%2?0xffedbd:paint;
       for(let t=0;t<4;t++){
          const pt=(x,p)=>[x,y+side*d*.5*p,z+.71*(1-p)-.075*sin(p*PI)];
          cloth.face(c,pt(a,t/4),pt(b,t/4),pt(b,(t+1)/4),pt(a,(t+1)/4));
       }
       cloth.box((a+b)/2,y+side*d/2,z-.086,w/13,.033,.18,c);
       cloth.egg((a+b)/2,y+side*d/2,z-.153,w/26,.024,.13,c);
    }
 }
 k.box(x,y,z+.7,w+.08,.088,.082,oak);
}
function table(k,x,y,w){
 for(const j of [-1,1])for(const b of [-1,1])k.box(x+j*(w/2-.13),y+b*.29,.4,.11,.11,.8,oak);
 k.box(x,y,.77,w,.8,.116,pine);
 for(let j=0;j<15;j++)k.box(x+w*((j+.5)/15-.5),y-.355,.46,w/15-.009,.045,.52,j%3?oak:0x995c32);
 k.box(x,y-.39,.27,w,.036,.062,dark);
}
function roof(k,x,y,w,d,z,r,tint){
 for(const j of [-1,1]){
    k.face(tint,[x-w/2,y+j*d/2,z],[x+w/2,y+j*d/2,z],[x,y+j*d/2,z+r]);
    for(let b=0;b<12;b++){
       const p=(t,u)=>[x+j*(w/2+.17)*t,y+u*(d/2+.24),z+r-(r+.13)*t];
       k.face(b%3?0x44545d:0x3b484c,p(b/12,-1),p(b/12,1),p((b+1)/12,1),p((b+1)/12,-1));
       k.rod(p(b/12,-1),p(b/12,1),.044,0x5e6264,6);
    }
    k.rod([x,y-d/2-.25,z+r],[x+j*(w/2+.2),y-d/2-.25,z-.14],.11,cream,7);
 }
}
function bakery(k){
 // Round bread oven with a segmental arch and hot bricks behind the loaves.
 k.box(0,1.13,.7,3,.76,1.43,0xb6865a);
 k.egg(0,1.09,1.39,1.24,.76,.99,0x96532b);
 k.box(0,1.11,2.54,.56,.55,2.42,0xb76d41);
 for(let j=0;j<8;j++)k.box(0,1.11,2.42+.17*j,.58,.57,.036,0xd6ad7b);
 k.box(0,1.11,3.69,.75,.71,.12,cream);
 k.egg(0,.39,1.29,.68,.126,.625,0x442518);
 for(let j=0;j<13;j++){
    const a=PI*j/12;
    k.box(.74*cos(a),.343,1.29+.74*sin(a),.218,.281,.168,j%2?0xd69762:0xf7c48d,[0,-a,0]);
 }
 for(let j=0;j<6;j++)k.egg((j-2.5)*.15,.267,1.36,.08,.05,.16+rnd()*.12,0xff8525);
 for(let j=0;j<4;j++)loaf(k,-1.21+j*.089,-.58,.88+j*.128,.318);
}
function fair(k,s,mesh,world,motions){
 // Tiered fruit and flower sellers flank the central produce counter.
 for(const j of [-1,1]){
    const x=j*3.54;
    const cloth=kit(),index=j>0?1:0;
    canopy(k,x,1.62,3.02,2.33,2.28,j>0?0x2d806d:0xe89527,cloth);
    const roof=cloth.finish(mesh);
    roof.geometry.translate(0,-1.62,-2.99);
    motions.push((_,stalls)=>{
       const v=smooth(0,.69,stalls[index]);
       roof.scale.set(1,.092+v*.908,.122+.878*v);
       locate(roof,{...at(s,0,1.62),z:s.z+2.99,a:s.a});
    });
    table(k,x,1.24,2.55);
    for(let b=0;b<3;b++){
       const display=kit(),u=x+(b-1)*.78;
       if(j>0){
          crate(display,u,1.21,.84,1.53);
          for(let n=0;n<16;n++)display.egg(u+(n%4-1.5)*.15,1.21+(Math.floor(n/4)-1.5)*.131,1.22,.098,.083,.084,[0x91ac3e,0xf39925,0xa62418][b]);
       }else{
          display.rod([u,1.21,.84],[u,1.21,1.21],.153,0xb05936,9,1.27);
          for(let n=0;n<17;n++){
             const a=u+.53*(rnd()-.5),c=1.21+.34*(rnd()-.5),h=1.48+.36*rnd();
             display.rod([u,1.21,1.1],[a,c,h],.012,0x436335,4);
             display.egg(a,c,h,.082,.072,.062,[0xe76447,cream,0xd83f59,0xf7b134][n%4]);
          }
       }
       const tray=display.finish(mesh);
       tray.geometry.translate(-u,-1.21,-.84);
       motions.push((_,stalls)=>{
          const v=smooth(.34+.139*b,.715+.139*b,stalls[index]);
          show(tray,v>0);
          tray.scale.setScalar(v*(1+.149*sin(PI*v)));
          locate(tray,{...at(s,u,1.21),z:s.z+.84+.11*sin(v*PI),a:s.a});
       });
    }
 }
 for(const x of [-5.03,5.03])k.rod([x,1.52,0],[x,1.52,4.46],.068,oak);
 bunting(k,[-5.03,1.52,4.42],[5.03,1.52,4.39],27);
}
function pasture(k,s,mesh,world){
 for(const j of [-1,1]){
    k.box(j*1.1,.81,1.13,.115,.12,2.3,oak);
    k.rod([j*1.1,.81,1.81],[j*.49,.81,2.32],.047,oak);
 }
 k.box(0,.81,2.29,2.34,.11,.14,pine);
 for(let j=0;j<9;j++)k.egg((j-4)*.22,.78,1.91,.127,.133,.31,j%2?0xe6cfa9:0xfff1d5);
 for(const [x,y,a] of [[-2.24,-.21,-.4],[2.33,.32,1.94],[1.94,2.61,.9],[-2.03,2.78,1.37],[.36,3.62,-1.27],[-.73,4.57,.28]]){
    const sheep=mesh(world.batches.get('sheep'+Number(y>2)).geo);
    sheep.scale.setScalar(1.28);
    locate(sheep,{...at(s,x,y),z:s.z,a:s.a+a});
 }
 for(let j=0;j<9;j++){
    const x=(j-4)*.84;
    k.box(x,5.28,.41,.12,.12,.87,oak);
 }
 for(const z of [.28,.69])k.box(0,5.28,z,6.86,.08,.09,pine);
}
function cloth(k){
 // Indigo bath, drying silks and the warp of the hand loom.
 for(const x of [-2.69,2.69])k.rod([x,1.74,0],[x,1.74,3.68],.075,oak);
 k.rod([-2.69,1.74,3.52],[2.69,1.74,3.52],.031,dark);
 for(let j=0;j<6;j++){
    const x=(j-2.5)*.85;
    for(let b=0;b<10;b++){
       const pt=(n,z)=>[x+(n-5)*.076,1.67+.054*sin(n*1.4)+z*.015,z];
       const h=.96+.41*sin(j*2.8);
       k.face(colours[j],pt(b,h),pt(b+1,h),pt(b+1,3.51),pt(b,3.51));
       k.face(cream,pt(b,h+.11),pt(b+1,h+.11),pt(b+1,h+.145),pt(b,h+.145));
    }
 }
 for(let j=0;j<15;j++)k.rod([(j-7)*.067,.56,.87],[(j-7)*.067,.58,2.15],.016,j%3?cream:0x9c3f31,5);
 for(const z of [.97,2.14])k.rod([-.61,.55,z],[.61,.55,z],.068,oak);
 barrel(k,1.94,.14,0,.78);
 k.rod([1.94,.14,1.07],[1.94,.14,1.096],.31,0x32458b,21);
}
function mill(k){
 for(let j=0;j<6;j++)sack(k,-1.84-.4*(j%3),.35+Math.floor(j/3)*.56,0,.78+rnd()*.19);
 for(let j=0;j<2;j++)barrel(k,1.86+j*.73,.56,0,.66);
 for(const [x,y,r] of [[-2.09,-.61,.64],[2.24,-.12,.49]]){
    k.rod([x,y,r],[x,y-.23,r],r,0xab9c84,30);
    k.rod([x,y-.23,r],[x,y-.24,r],.123,dark,16);
    for(let j=0;j<16;j++){
       const a=j*PI/8;
       k.rod([x+cos(a)*.15,y-.234,r+.15*sin(a)],[x+cos(a+.34)*r*.95,y-.234,r+sin(a+.34)*r*.95],.012,0x705c4a,5);
    }
 }
 k.box(0,1.23,1.22,2.7,.27,2.48,0xab8054);
 for(let n=0;n<5;n++)sack(k,(n-2)*.476,.84,1.46,.67);
 k.box(0,.91,1.42,2.63,.62,.12,pine);
}
function farm(k){
 // An open threshing barn with white cross-braced doors, and rows of corn.
 const sun=0xa53720;
 k.box(0,2.79,1.75,5.47,2.87,3.52,sun);
 roof(k,0,2.79,5.5,2.96,3.51,1.52,sun);
 for(let j=-12;j<=12;j++)k.box(j*.218,1.32,1.78,.196,.091,3.43,j%3?0xc54a28:sun);
 for(const s of [-1,1]){
    k.box(2.63*s,1.19,1.77,.16,.14,3.63,cream);
    k.box(1.19*s,1.18,1.5,.126,.14,3.01,cream);
    for(const z of [.24,2.95])k.box(.61*s,1.16,z,1.22,.14,.118,cream);
    k.rod([.04*s,1.13,.23],[1.16*s,1.13,2.95],.072,cream,6);
    k.box(s*.43,1.24,3.91,.81,.13,.68,0x54291b);
 }
 for(const z of [3.54,4.26])k.box(0,1.13,z,1.85,.16,.096,cream);
 for(let j=0;j<6;j++){
    const x=2.04+.79*(j%3),z=Math.floor(j/3)*.72+.4;
    k.rod([x,.88,z],[x,.13,z],.39,0xe5a834,18);
    for(const y of [.26,.76])k.rod([x,y,z],[x,y+.046,z],.403,oak,18);
 }
 for(let j=0;j<8;j++)wheat(k,-1.82-(j%4)*.35,-.51+.57*Math.floor(j/4),.02,.94+rnd()*.34);
 for(let j=0;j<36;j++)for(let m=0;m<13;m++){
    const x=4.11+.27*j,y=.2+m*.52;
    k.box(x,y,.052,.27,.53,.12,0xbb7823);
    for(let n=0;n<5;n++){
       const a=x+(rnd()-.5)*.3,b=y+.47*(rnd()-.5),h=.65+rnd()*.35;
       k.rod([a,b,.1],[a+.058,b,h],.024,0xe5a830,4);
       k.rod([a+.058,b,h-.16],[a+.113,b,h+.08],.058,n%2?0xffcf43:0xf5a52c,5,.26);
    }
 }
 for(let j=0;j<10;j++)k.box(4+j*1.06,-.27,.46,.12,.12,.98,oak);
 for(const z of [.25,.68])k.box(8.79,-.27,z,9.81,.085,.106,pine);
}
export function workshops(scene,mesh,world){
 return shops.map(s=>{
    const {i,paint}=s,k=kit(),motions=[];
    [bakery,fair,pasture,cloth,mill,farm][i](k,s,mesh,world,motions);
    if(i!==5&&i!==4)canopy(k,0,.04,3.74,2.34,2.29,paint);
    else{
       for(const x of [-1.73,1.73])k.box(x,0,1.22,.12,.12,2.56,oak);
       k.box(0,0,2.6,3.63,.15,.14,oak);
       if(i===4)roof(k,0,0,3.72,2.21,2.48,.97,oak);
    }
    table(k,0,-.44,3.33);
    for(const side of [-1,1]){
       const x=side*1.125;
       crate(k,x,-.44,.84,1.65);
       stock(k,i,x,-.44,1.18,1.62);
       k.box(x,-.856,.47,.64,.036,.283,paint);
       k.box(x,-.881,.47,.56,.016,.027,gold);
    }
    const z=i===4?2.42:i===5?2.43:2.26;
    const d=i===5?-.14:i===4?-1.58:-1.2;
    k.box(0,d,z,3.34,.14,.725,dark);
    const plaque=enamel(scene,s,0,d-.076,z,3.266,.663,s.title,s.goods+'  •  to '+shops[next(i)].name);
    const building=locate(k.finish(mesh),s);
    // The roll-down shopfront covers the central counter after the
    // last delivery. Its lower rail stays level as the slats gather.
    const slats=kit();
    for(let j=0;j<12;j++){
       slats.box(0,0,-.081-j*.153,3.41,.105,.147,j%2?paint:0x86502f);
    }
    slats.box(0,-.065,-1.839,3.46,.091,.104,oak);
    slats.round(0,-.129,-1.744,.37,.046,.081,gold);
    const blind=slats.finish(mesh),anchor={...at(s,0,-1.49),a:s.a,z:z+s.z-.22};
    motions.push(open=>{
       show(blind,open<1);
       blind.scale.z=1-open;
       locate(blind,anchor);
    });
    return {building,plaque,shutters(open,stalls){for(const f of motions)f(open,stalls);}};
 });
}
