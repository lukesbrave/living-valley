// A six-pass plough circuit. Both wheels and turned earth follow distance
// along the headland, so a slower turn doesn't let a furrow overtake the plough.
import * as T from 'three';
import {till,crops,orchard} from './landforms.js';
import {ground,sequence} from './county.js';
import {kit,locate,gold,iron,oak,dark,pine,crate,barrel} from './workshop.js';
const {cos,sin,atan2,hypot,PI}=Math,tau=2*PI;
const red=0xbb2e18,brass=0xe7a842,black=0x2a2625,rim=0xf8da9c;
function tractor(mesh){
 const k=kit();
 k.round(0,0,.66,2.5,.84,.34,iron);
 k.round(.626,0,1.13,1.56,.85,.787,red);
 k.round(.59,0,1.54,1.54,.79,.107,0xd7381e);
 k.round(1.413,0,1.126,.054,.706,.59,black);
 for(let j=-4;j<=4;j++)k.rod([1.451,j*.074,.86],[1.451,j*.074,1.39],.016,rim,6);
 k.egg(1.459,0,1.34,.018,.082,.056,brass);
 k.box(1.46,0,.638,.29,1.19,.159,iron);
 k.rod([.82,.28,1.4],[.82,.28,2.51],.056,black);
 k.rod([.82,.28,1.7],[.82,.28,2.22],.094,iron);
 k.rod([.82,.28,2.51],[.905,.28,2.59],.056,black);
 k.rod([.446,-.18,1.48],[.446,-.18,1.857],.066,iron);
 k.egg(.446,-.18,1.86,.123,.123,.051,iron);
 k.box(-.73,0,1.04,.58,.55,.126,dark);
 k.round(-.96,0,1.27,.14,.57,.44,dark);
 k.rod([0,0,1.07],[-.254,0,1.59],.035,black);
 k.rod([-.254,0,1.59],[-.264,0,1.61],.192,black,19);
 // A driver in blue dungarees, with rolled sleeves and a straw boater.
 k.egg(-.703,0,1.425,.217,.246,.347,0x215266);
 k.egg(-.654,0,1.878,.164,.16,.188,0xc37b4e);
 k.egg(-.744,0,1.927,.144,.17,.156,dark);
 k.egg(-.634,0,2.015,.31,.28,.034,0xe8ac4d);
 k.rod([-.66,0,2.019],[-.66,0,2.155],.184,0xe8ac4d,16,.88);
 k.rod([-.66,0,2.04],[-.66,0,2.092],.185,oak,16,.96);
 for(const s of [-1,1]){
    k.egg(-.506,.072*s,1.9,.015,.014,.019,dark);
    k.rod([-.702,.218*s,1.57],[-.496,.279*s,1.406],.09,0xdd9844);
    k.rod([-.498,.28*s,1.408],[-.257,.153*s,1.617],.058,0xbd754a);
    k.egg(-.254,.153*s,1.617,.072,.066,.067,0xc48561);
    k.rod([-.71,.118*s,1.15],[-.247,.194*s,1.066],.111,0x334c54);
    k.rod([-.247,.194*s,1.066],[-.36,.24*s,.77],.095,0x374858);
    k.egg(-.254,.24*s,.765,.186,.112,.075,dark);
    k.rod([1.156,s*.49,1.376],[1.325,s*.49,1.376],.125,iron);
    k.egg(1.319,s*.49,1.376,.054,.104,.102,0xffedb5);
    for(let j=0;j<7;j++)k.box(.57+j*.077,.431*s,1.13,.033,.021,.269,0x712421);
    k.box(.59,.433*s,1.395,1.27,.022,.041,rim);
    k.round(-.784,.664*s,1.561,1.511,.52,.102,red);
    k.round(-.784,.46*s,1.259,1.29,.067,.665,red);
    k.rod([-1.05,.36*s,.679],[-1.94,.88*s,.235],.061,0x456658);
 }
 k.box(-1.946,0,.25,.12,2.5,.121,0x547566);
 for(let i=-2;i<=2;i++){
    k.rod([-1.93,i*.491,.26],[-2.071,i*.49,.112],.051,iron);
    k.egg(-2.14,i*.49,.106,.164,.236,.116,0x76624b,-.45);
 }
 const body=k.finish(mesh);
 body.rotation.order='ZYX';
 const axles=[[-.79,.701],[.976,.411]].map(([x,r])=>{
    const w=kit(),n=r>.5?20:14;
    for(const s of [-1,1]){
       const y=s*(r>.5?.725:.603);
       w.rod([0,y-.29*r,0],[0,y+.29*r,0],.923*r,black,26);
       for(let i=0;i<n;i++){
          const a=i*tau/n;
          for(const d of [-1,1])w.box(.925*r*cos(a),y+d*.16*r,.925*r*sin(a),r*.14,r*.368,r*.111,0x423a32,[d*.419,-a,0]);
       }
       for(const [rad,start,end,c] of [[.616,.289,.317,rim],[.49,.317,.339,red],[.237,.339,.407,brass]]){
          w.rod([0,y+s*r*start,0],[0,y+s*r*end,0],rad*r,c,24);
       }
       for(let i=0;i<6;i++)w.egg(r*.34*cos(i*PI/3),y+s*r*.35,r*.34*sin(i*PI/3),.033,.03,.033,iron);
    }
    return {o:w.finish(mesh),x,r};
 });
 return (x,y,a,travel)=>{
    const z=ground(x,y),c=cos(a),s=sin(a);
    const pitch=atan2(ground(x+c,y+s)-ground(x-c,y-s),2);
    const roll=atan2(ground(x-s,y+c)-ground(x+s,y-c),2);
    body.rotation.set(roll,-pitch,a);
    locate(body,{x,y,z,a});
    for(const axle of axles){
       const {o,x:u,r}=axle;
       o.quaternion.copy(body.quaternion);
       o.position.set(u,0,r).applyQuaternion(o.quaternion).add(body.position);
       o.rotateY(travel/r);
       o.updateMatrix();o.userData.cast.matrixWorldNeedsUpdate=true;
    }
 };
}
const straight=11.56;
const point=(x,y)=>new T.Vector3(till.x+x,till.y+y,0);
function circuit(){
 const pts=[];
 for(let j=0;j<6;j++){
    const sign=j%2?-1:1,y=-6.5+2.6*j;
    for(let i=0;i<=12;i++)pts.push(point(sign*straight*(i/6-1),y));
    if(j<5)for(let k=1;k<8;k++){
       const a=k*PI/8;
       pts.push(point(sign*(straight+1.3*sin(a)),y+1.3-1.3*cos(a)));
    }
 }
 pts.push(point(-13.4,6.37),point(-14.6,5.36),point(-14.89,3),point(-14.89,-3),point(-14.6,-5.36),point(-13.4,-6.37));
 const path=new T.CatmullRomCurve3(pts,true);
 path.arcLengthDivisions=1500;
 return path;
}
const path=circuit(),span=path.getLength();
export function plough(t){
 const travel=t*1.95+span*.39;
 const p=path.getPointAt((travel%span)/span),tan=path.getTangentAt((travel%span)/span);
 return {x:p.x,y:p.y,a:atan2(tan.y,tan.x),travel};
}
function ridges(mesh){
 const pos=[],id=[],col=[],ix=[];
 for(let j=0;j<6;j++)for(let b=0;b<5;b++){
    const y=till.y-6.5+2.6*j+.503*(b-2);
    for(let k=0;k<=72;k++){
       const u=(k/36-1)*straight,x=till.x+u;
       const progress=(j*(straight*2+PI*1.3)+straight+(j%2?-u:u)+2.13)/span;
       for(let l=-1;l<=1;l++){
          const row=y+l*.258,z=ground(x,row);
          const n=id.length;
          pos.push(x,row,z+(l?.008:.087+.021*sin(x*8.04+y*21)));
          col.push(135,78,42,0);id.push(progress);
          if(k&&l>-1)ix.push(n-4,n-1,n,n-4,n,n-3);
       }
    }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);
 g.setAttribute('surface',new T.Float32BufferAttribute(id,1));
 g.setAttribute('dye',new T.Uint8BufferAttribute(col,4,true));
 const phase={value:0},o=mesh(g,'TILLED',null,false);
 o.material.uniforms={...o.material.uniforms,phase};
 return phase;
}

function hay(k,x,y,s){
 const z=ground(x,y);
 k.rod([x,y-s*.72,z+s*.73],[x,y+s*.72,z+s*.73],s*.73,0xe4a538,24);
 for(const d of [-1,1]){
    k.rod([x,y+d*s*.4,z+s*.73],[x,y+d*s*.462,z+s*.73],s*.749,0xaf6826,24);
    for(const r of [.61,.478,.364,.246,.11]){
       k.rod([x,y+d*s*(.772-r*.08),z+s*.73],[x,y+d*s*(.78-r*.08),z+s*.73],r*s,r===.478||r===.246?0xf2b545:0xc78829,22);
    }
 }
}
function wall(k,x,y,n){
 const rand=sequence(470),stone=[0x9e845d,0xb99e7a,0xe7bf89,0xccaf7a];
 for(let j=0;j<n;j++)for(let l=0;l<4;l++){
    const X=x+j*.71+l%2*.329;
    const z=ground(X,y);
    k.box(X,y,z+.079+l*.196,.696,.41,.198,stone[Math.floor(rand()*4)],(rand()-.5)*.065);
    if(l===3)for(let b=0;b<2;b++)k.box(X+.348*b,y,z+.844,.34,.468,.187,stone[j%4],[(rand()-.5)*.12,.08,0]);
 }
}
function scarecrow(k,x,y){
 const z=ground(x,y);
 k.rod([x,y,z],[x,y,z+2.07],.068,oak);
 k.rod([x-.95,y,z+1.86],[x+.95,y,z+1.74],.064,pine);
 k.egg(x,y,z+1.54,.298,.195,.5,0x274556);
 for(const d of [-1,1]){
    k.rod([x,y,z+1.81],[x+d*.758,y,z+1.81-.05*d],.131,0x344d65,8,.8);
    k.egg(x+d*.074,y-.178,z+2.16,.022,.03,.028,dark);
 }
 k.egg(x,y,z+2.14,.21,.19,.214,0xdb9d56);
 k.egg(x,y,z+1.927,.255,.218,.085,red);
 k.egg(x-.07,y-.167,z+1.728,.132,.049,.31,red,.26);
 k.egg(x,y,z+2.311,.39,.359,.036,0xdfa93d);
 k.rod([x,y,z+2.312],[x,y,z+2.485],.207,gold,14,.87);
}
function growing(mesh,leaves){
 const rnd=sequence(642);
 const field=kit(),k=kit(),{x,y}=crops;
 for(let j=0;j<32;j++)for(let i=0;i<86;i++){
    const u=x-13+j*.799,v=y-11.3+i*.263;
    for(let l=0;l<3;l++){
       const a=u+rnd()*.4,b=v+rnd()*.24,z=ground(a,b),h=.58+.37*rnd();
       const c=[0xfbcc56,0xe29825,0xeaba39,0xf6b443][i%4];
       const r=.49+rnd()*2;
       field.face(c,[a-.043,b-.014,z-.11],[a+.05,b+.023,z-.11],[a+.14,b,z+h]);
       field.face(c,[a+.053,b,z+h-.22],[a+.078+.064*cos(r),b+.066*sin(r),z+h-.092],
          [a+.148,b,z+h+.073],[a+.098-.064*cos(r),b-.066*sin(r),z+h-.12]);
    }
 }
 field.finish(g=>mesh(g,'WHEAT'));
 for(const [i,j] of [[-10,-9],[-8,-9],[-6,-9],[10,8.25],[8,8.25]])hay(k,till.x+i,till.y+j*1.05,.92);
 for(let i=0;i<6;i++)hay(k,x-10+i*3.61,y-12.79,.92+rnd()*.38);
 wall(k,x-14,y+12.45,38);wall(k,till.x-15.8,till.y+9.74,17);wall(k,till.x+1.62,till.y+9.74,18);
 scarecrow(k,x+9,y+.4);
 const a=orchard;
 // Gnarled trunks, red apples, windfalls and stacked picking crates.
 for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    const u=a.x-11+i*5.36+rnd(),v=a.y-6+j*6+rnd(),z=ground(u,v);
    k.rod([u,v,z-.2],[u+.12,v,z+2.8],.209,oak,7,.51);
    for(let n=0;n<5;n++){
       const w=u+1.04*cos(n*1.257),h=v+1.04*sin(n*1.257);
       k.rod([u,v,z+1.36],[w,h,z+2.66],.105,oak,6,.51);
       k.egg(w,h,z+2.79,1.27,1.32,1.07,[0x89942e,0x7c8f20,0x6a8422,0x758b26,0x768e23][n]);
    }
    k.egg(u,v,z+3.66,1.727,1.638,1.21,0x849632);
    const leaf=sequence(122+j*211+i*97);
    for(let n=0;n<2080;n++){
       const a=n*2.39996,t=leaf()*1.62-.62,b=Math.sqrt(1-t*t);
       const r=b*(1.89+.512*leaf());
       const paint=(1+t*.27)*(.74+.34*leaf()-.142*cos(a));
       leaves.dustPos.push(u+cos(a)*r,v+sin(a)*r,z+2.97+1.94*t);
       leaves.dustSize.push(.24+.272*leaf());
       leaves.dustColor.push(128*paint,152*paint,36*paint);
    }
    for(let n=0;n<30;n++){
       const b=tau*rnd(),r=n%6?2.14:1.58;
       const X=u+r*cos(b),Y=v+r*sin(b);
       k.egg(X,Y,n%6?z+2.36+.49*rnd():ground(X,Y)+.134,.138,.152,.154,n%3?0xbd2816:0xff8920);
    }
 }
 wall(k,a.x-14,a.y-10,22);
 barrel(k,a.x+7,a.y-9,ground(a.x+7,a.y-9),.76);
 for(let j=0;j<3;j++){
    const X=a.x+4+j*.89,Y=a.y-9,z=ground(X,Y);
    crate(k,X,Y,z,1.83);
    for(let n=0;n<12;n++)k.egg(X+(n%4-1.5)*.169,Y+(Math.floor(n/4)-1)*.172,z+.42,.11,.116,.103,red);
 }
 k.finish(mesh);
}
export function husbandry(mesh,leaves){
 const update=tractor(mesh),phase=ridges(mesh);
 growing(mesh,leaves);
 return t=>{
    const p=plough(t);phase.value=p.travel/span;
    update(p.x,p.y,p.a,p.travel);
 };
}
