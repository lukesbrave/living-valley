import * as T from 'three';
import {kit,iron,gold} from './workshop.js';
import {places,at} from './lanes.js';
import {villages,sequence,crossings,height} from './county.js';
const {cos,sin,PI,hypot}=Math;

// The stone landmarks, timber wells and bridge parapets share one mesh.
function joinery(mesh){
 const coords=[],dye=[];
 let x=0,y=0,z=0,u=1,v=0;
 function origin(a,b,c,r){
    x=a;y=b;z=c;u=cos(r);v=sin(r);
 }
 function face(c,points){
    for(const i of (points.length===4?[0,1,2,2,3,0]:[0,1,2])){
       const [a,b,h]=points[i];
       coords.push(x+a*u-b*v,y+a*v+b*u,z+h);
       dye.push(c>>16,c>>8&255,c&255,0);
    }
 }
 function box(a,b,c,w,d,h,tint){
    const l=a-w/2,r=a+w/2,f=b-d/2,k=b+d/2,q=c+h;
    const base=[[l,f,c],[r,f,c],[r,k,c],[l,k,c]],top=base.map(([i,j])=>[i,j,q]);
    for(let j=0;j<4;j++){
       const m=(j+1)%4;face(tint,[base[j],base[m],top[m],top[j]]);
    }
    face(tint,top);
 }
 function gable(a,b,w,d,h,r,stone,roof){
    for(const side of [-1,1]){
       const edge=a+side*w*.5;
       face(stone,[[edge,b-d*.5,h],[edge,b+d*.5,h],[edge,b,h+r]]);
       const y=b+side*(d*.5+.4),x=a+w*.5+.32,l=a-w*.5-.32;
       face(roof,[[l,y,h-.22],[x,y,h-.22],[x,b,h+r+.16],[l,b,h+r+.16]]);
       box(a,y,h-.42,w+.65,.18,.26,0x624834);
    }
    box(a,b,h+r+.06,w+.79,.31,.25,0x865339);
 }
 function taper(h,w,end,r,c,n=8){
    for(let j=0;j<n;j++){
       const a=j*PI*2/n+PI/4,b=(j+1)*PI*2/n+PI/4;
       face(c,[[w*cos(a),w*sin(a),h],[w*cos(b),w*sin(b),h],
          [end*cos(b),end*sin(b),h+r],[end*cos(a),end*sin(a),h+r]]);
    }
 }
 function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('dye',new T.Uint8BufferAttribute(dye,4,true));
    return mesh(geo,'COUNTRY');
 }
 return {box,origin,face,gable,taper,finish};
}
export function settlements(mesh,shade,tree,nearLane,verge){
 const {box,origin,gable,taper,finish}=joinery(mesh);
 const rnd=sequence(17471),pick=a=>a[Math.floor(rnd()*a.length)];
 const bed=sequence(462),sails=[];
 const stone=[0xf6daa6,0xf4e7c7,0xceb381,0xe7bf89,0xdbbb8e,0xe5c18b,0xf5e1c5];


 function cottage(x,y,a,w,d,h,s,roof){
    const z=height(x,y);
    origin(x,y,z,a);
    shade(x,y,w*.69,h+1.25);
    box(0,0,-1.21,w+.19,d+.12,1.63,0x887352);
    box(0,0,.36,w,d,h-.36,s);
    gable(0,0,w,d,h,d*.51,s,roof);
    const chimney=w*(rnd()>.5?-.33:.33);
    box(chimney,.22,h+1,.94,1.12,d*.51+.19,0xab7956);
    box(chimney,.22,h+d*.51+1,1.15,1.36,.31,0xedd0a0);
    for(const dx of [-.21,.21])box(chimney+dx,.15,h+d*.51+1.31,.28,.33,.53,0x713e28);
    // Quoins around the gable ends and casements on the upper landings.
    for(const side of [-1,1]){
       for(let j=0;j<2;j++)for(const s of [-1,1]){
          box(side*w*.5,s*(d*.5-.12),.43+j*1.82,.35,.64,.76,0xeedab5);
       }
       box(side*w*.5,0,h-.85,.19,1.49,1.73,0x765441);
       box(side*(w*.5+.112),0,h-.71,.083,1.16,1.39,0x413b2e);
       box(side*(w*.5+.18),0,h-.71,.06,.14,1.39,0xf1d7a1);
    }
    for(const j of [-1,1]){
       for(let i=0;i<7;i++){
          const u=j*(1.31+.41*i),v=-(d*.5+.51+bed()*.37);
          const colour=i%3===1?(j===1?0xb62e25:0xe1a735):0x435925;
          verge(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),colour,.33+.45*bed());
       }
       const edge=j*(w*.5+.7);
       box(edge,0,-.53,.31,d+2,.98,0x9b825b);
       for(let k=0;k<7;k++){
          const along=k-3;
          verge(x+edge*cos(a)-along*sin(a),y+edge*sin(a)+along*cos(a),0x506c2b,.53+.42*bed());
       }
    }
    const paint=pick([0x465735,0x225561,0x843929,0x6b442e]);
    for(const f of [-1,1]){
       box(.15,f*d*.5,.26,1.42,.2,2.61,paint);
       for(const i of [-1,1])for(let j=0;j<(h>5?2:1);j++){
          const a=i*w*.31,c=.94+j*2.28;
          box(a,f*d*.502,c,1.48,.24,1.69,0x725740);
          box(a,f*(d*.5+.15),c+.16,1.18,.09,1.39,rnd()<.23?0xf3ad49:0x353532);
          box(a,f*(d*.5+.22),c+.12,.115,.1,1.47,0xdcc299);
          box(a,f*(d*.5+.22),c-.12,1.69,.36,.19,0xffe0a7);
       }
    }
    box(0,-d*.5-.39,0,1.85,1.1,.36,0xa78765);
    gable(0,-d*.5-.5,2,1.06,3,.58,s,roof);
    for(const f of [-1,1])for(let j=0;j<3;j++)box(-.57+.57*j,f*(d*.5+.15),2.89,.62,.82,.17,0x644336);
    if(w>7.6){
       box(.5,-d*.29,h-.1,1.87,1.25,1.72,s);
       box(.5,-d*.29-.67,h+.25,1.09,.14,.99,0x3a3531);
       gable(.5,-d*.29,1.94,1.48,h+1.59,.68,s,roof);
    }
 }
 function door(y,w){
    box(0,y,.06,w+.53,.26,3.19,0xeed6a8);
    box(0,y-.16,.07,w+.21,.28,2.93,0x493327);
    for(let j=0;j<9;j++)box((j-4)*w/9,y-.32,.12,w/9-.018,.12,2.71,j%3?0x36504a:0x2a463d);
    for(const z of [.58,2.39])box(0,y-.409,z,w,.073,.119,0x462f21);
    box(w*.3,y-.457,1.3,.14,.111,.191,0xc2953d);
    box(0,y-.25,.015,w+.66,1.1,.18,0xb79c77);
    box(0,y-.19,3.18,w+.88,.49,.26,0xbfa577);
 }
 function stonework(r,y,h){
    const paint=[0xa88962,0xb79065,0xccad83,0xc7a277,0xd9ba92];
    for(let j=0;j<h/.34;j++){
       let x=-r;
       while(x<r-.025){
          const w=Math.min(r-x,.48+bed()*.71);
          box(x+w*.5,y,j*.34,w-.016,.083+bed()*.049,.321,paint[Math.floor(bed()*paint.length)]);
          x+=w;
       }
    }
 }
 function landmark(v,x,y,ang){
    const z=height(x,y);
    origin(x,y,z,ang);
    shade(x,y,5.45,14);
    if(v.landmark==='mill'){
       taper(-.46,3.35,2.14,10.74,0xf6e7cc,10);
       taper(10.18,2.79,.03,3.42,0x653e2b,10);
       for(let j=0;j<3;j++)box(0,-3+j*.28,.1+j*3,1.04,.48,1.68,0x4d3a2b);
       box(0,-2.78,8.75,.77,2,.72,0x603821);
       door(-3.29,1.53);
       for(let i=0;i<5;i++){
          const z=2.72+i*1.86,w=3.37-z*.117;
          taper(z,w,w,.18,0x7a5841,10);
       }
       for(let j=0;j<10;j++){
          origin(x,y,z,ang+j*PI/5);
          for(let i=0;i<2;i++){
             const d=-2.84+i*.32;
             box(0,d,3.82+i*3.16,1.16,.24,1.64,0x5d3d27);
             box(0,d-.14,3.95+i*3.16,.88,.12,1.37,0x384048);
             box(0,d-.218,3.96+i*3.16,.083,.094,1.37,0xe0b786);
             box(0,d-.218,4.62+i*3.16,.98,.094,.094,0xe0b786);
          }
       }
       sails.push(millRotor(mesh,x,y,z,ang));
       return;
    }
    if(v.landmark==='keep'){
       cottage(x,y,ang,12,7,7,0xc39f70,0x484c4c);
       origin(x,y,z,ang);stonework(5.8,-3.49,6.89);door(-3.76,2.16);
       for(const s of [-1,1]){
          origin(x+s*5*cos(ang)+3*sin(ang),y+s*5*sin(ang)-3*cos(ang),z,ang);
          taper(-.4,2.52,2.44,10.76,0xe2c08c);
          taper(10.21,2.85,.08,5.67,0x314256);
          for(const h of [0,1.14,5.28,9.54,10.03])taper(h,2.625,2.614,.26,0xac895b);
          for(let i=0;i<8;i++){
             origin(x+s*5*cos(ang)+3*sin(ang),y+s*5*sin(ang)-3*cos(ang),z,ang+i*PI/4);
             for(const row of [2.47,6.66]){
                box(0,-2.31,row,1.08,.34,1.99,0xf1c998);
                box(0,-2.51,row+.17,.74,.099,1.68,0x443227);
                box(0,-2.576,row+.18,.095,.11,1.66,0xc99f71);
                box(0,-2.596,row+1.19,.78,.095,.114,0xd7b986);
                box(0,-2.49,row,1.23,.47,.18,0xb18059);
             }
          }
       }
       return;
    }
    const spire=v.landmark==='spire';
    box(0,2,-.6,6.6,12,6.79,0xe0c69b);
    origin(x-2*sin(ang),y+2*cos(ang),z,ang+PI/2);
    gable(0,0,12,6.61,6.12,3.51,0xe0c69b,0x454843);
    origin(x+2.6*sin(ang),y-2.6*cos(ang),z,ang);
    box(0,0,0,5.34,5.34,12.44,0xd2b387);
    stonework(2.64,-2.676,12);door(-2.79,2.23);
    for(const z of [.1,3.76,8.56,11.46])box(0,0,z,5.67,5.67,.24,0xb3976b);
    for(const side of [-1,1])for(let j=0;j<3;j++){
       box(side*3.32,3.16+j*3.07,1.58,.25,1.59,3.41,0x704d36);
       box(side*3.47,3.16+j*3.07,1.73,.15,1.28,3.05,0x35414b);
       box(side*3.54,3.16+j*3.07,1.71,.13,.124,3.11,0xd9b384);
       for(const z of [1.64,3.25,4.83])box(side*3.55,3.16+j*3.07,z,.18,1.46,.098,0xdaba89);
    }
    for(const i of [-1,1]){
       for(const j of [-1,1])box(i*2.54,j*2.54,.2,.73,.73,13.92,0xecd7ac);
       for(const j of [-.51,.51]){
          box(j,2.67*i,9,.59,.18,2.22,0x443728);
          box(i*2.67,j,9,.18,.59,2.22,0x443728);
       }
    }
    box(0,0,12.22,6.04,6.04,.83,0xeed4a3);
    if(spire){
       taper(12.99,3.77,.09,9.84,0x35424b,4);
       box(0,0,22.72,.19,.19,1.69,0x93582a);
       box(0,0,23.75,1.21,.19,.18,0x93582a);
    }else{
       for(let k=0;k<3;k++)for(const i of [-1,1]){
          box((k-1)*1.54,i*2.73,13,.83,.51,.69,0xbd9d68);
          box(i*2.73,(k-1)*1.54,13,.51,.83,.69,0xbd9d68);
       }
    }
 }
 for(const [i,v] of villages.entries()){
    if(!v.landmark)continue;
    // A stone well, posts and a little pitched timber canopy in the square.
    const {hero,lots,well}=places[i];
    origin(well.x,well.y,v.z,v.angle);
    taper(-.1,1.47,1.47,1.13,0x948670);
    taper(1.03,1.62,1.62,.26,0xecd2a0);
    for(const side of [-1,1])box(side*1.19,0,1.02,.22,.22,1.98,0x805633);
    gable(0,0,2.87,2.18,3.1,1.23,0xbe8e5a,0x87412d);
    for(let j=0;j<16;j++){
       const a=j*PI/8;origin(well.x,well.y,v.z,a);
       for(let k=0;k<5;k++)box(0,1.38,k*.207,.552,.19,.193,pick(stone));
       box(0,1.51,1.03,.58,.28,.24,pick(stone));
    }
    origin(well.x,well.y,v.z,v.angle);
    box(0,0,2.35,2.91,.14,.14,0x6d422b);
    box(.21,0,1.33,.046,.046,1.04,0x97703c);
    box(.21,0,1.18,.5,.49,.46,0x915431);
    for(const z of [1.21,1.58])box(.21,0,z,.52,.52,.063,0x473a30);
    shade(well.x,well.y,1.78,3.11);
    landmark(v,hero.x,hero.y,hero.a);
    const spots=[...lots,hero,well];
    for(const h of lots)shade(h.x,h.y,4.65,5.68);
    for(let j=0;j<24;j++){
       const p=at(hero,(j%2?1:-1)*(4.45+rnd()),rnd()*10-5);
       verge(p.x,p.y,pick([0x345733,0x42702b,0x405628,0x779633]),.3+rnd()*.65);
    }
    for(let j=0;j<76;j++){
       const a=j*2.39996,d=5+21*rnd(),x=v.x+d*cos(a),y=v.y+d*sin(a);
       if(d<10||nearLane(x,y,4.4)||spots.some(p=>hypot(p.x-x,p.y-y)<(p.hero?8.85:8.9)))continue;
       tree(x,y,3.61+rnd()*5.67,pick([0x375121,0x5d8028,0xc5461c,0xeea526,0xfdc435,0x538322]),j%3===0);
    }
 }
 for(const {x,y,w} of crossings){
    origin(x,y,0,0);
    box(0,0,-.48,w*2,4.67,.97,0xb2a187);
    box(0,0,.48,w*2,4.02,.08,0xe4c695);
    for(let j=-w+.32;j<w;j+=.64){
       for(const side of [-1,1])for(let k=0;k<4;k++){
          box(j,side*2.18,.57+k*.22,.622,k===3?.686:.53,.213,pick(stone));
       }
    }
    for(const k of [-1,1]){
       box(0,k*2.18,.49,w*2,.51,.78,0xc5ab85);
       box(0,k*2.18,1.24,w*2,.63,.185,0xe4d1ac);
       for(const j of [-1,1])box((w-1)*j,k*2.18,.49,.93,.96,1.4,0xb4936c);
       box(k*w*.45,0,-3.6,1.64,5,3.25,0x90866a);
    }
 }
 finish();
 return time=>sails.forEach((spin,i)=>spin(time*(.28+.063*i)+.56));
}

// The sail frame is modelled in XY. Its local +Z shaft must always point
// out of the cap, even when the two towers face in different directions.
export function millRotor(mesh,x,y,z,ang){
 const k=kit();
 for(let i=0;i<4;i++){
    const a=i*PI/2;
    function timber(u,v,h,w,d,r,c){
       k.box(u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),h,w,d,r,c,a);
    }
    timber(0,4.17,0,.308,8.44,.318,0x62351e);
    timber(.82,5.46,.045,1.34,5.56,.088,0xfff0cc);
    timber(1.52,5.46,.107,.078,5.79,.125,0x89572f);
    timber(.066,1.47,.041,.363,.21,.38,iron);
    for(let j=0;j<9;j++)timber(.79,2.72+j*.687,.131,1.64,.073,.086,0x985836);
 }
 k.rod([0,0,-1.24],[0,0,.22],.37,0x62351e,12);
 k.rod([0,0,-.23],[0,0,.36],.704,0x854c26,16);
 k.rod([0,0,.32],[0,0,.43],.62,iron,16);
 k.rod([0,0,.43],[0,0,.62],.32,gold,12,.71);
 for(let j=0;j<8;j++)k.egg(.478*cos(j*PI/4),.478*sin(j*PI/4),.44,.069,.069,.046,gold);
 const wheel=k.finish(mesh);
 wheel.position.set(x+sin(ang)*3.71,y-cos(ang)*3.71,z+9.08);
 const mount=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,ang,'ZXY'));
 const shaft=new T.Vector3(0,0,1),spin=new T.Quaternion();
 return angle=>{
    wheel.quaternion.copy(mount).multiply(spin.setFromAxisAngle(shaft,angle));
    wheel.updateMatrix();
    wheel.userData.cast.matrixWorldNeedsUpdate=true;
 };
}
