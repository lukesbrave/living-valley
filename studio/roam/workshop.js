// Hand-painted miniature carpentry. Batch each stationary set into one
// indexed mesh, keeping the curves of pottery, fruit and turned oak.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {at} from './lanes.js';
import {sequence} from './county.js';
const {PI,sin,cos}=Math;
const cube=new T.BoxGeometry(),pill=new RoundedBoxGeometry(1,1,1,1,.13);
const pebble=new T.SphereGeometry(1,10,7),seed=new T.SphereGeometry(1,6,4);
const axis=new T.Vector3(0,1,0),unit=new T.Vector3(0,0,1),tubes=new Map();
export const oak=0x88502e,pine=0xc48951,cream=0xffebbb,iron=0x3a3633,dark=0x532e1c,gold=0xd5993f;
export const rnd=sequence(1147);
export function kit(){
 const coords=[],indices=[],dye=[],surfaces=[];
 const p=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler();
 function vertex(x,y,z,c,style=0){
    coords.push(x,y,z);dye.push(c>>16,c>>8&255,c&255,0);surfaces.push(style);
 }
 function form(g,x,y,z,w,d,h,c,r=0,style=0){
    const n=coords.length/3,a=g.attributes.position;
    if(typeof r==='number')q.setFromAxisAngle(unit,r);
    else if(r.isQuaternion)q.copy(r);
    else q.setFromEuler(euler.set(...r,'ZXY'));
    for(let i=0;i<a.count;i++){
       p.set(a.getX(i)*w,a.getY(i)*d,a.getZ(i)*h).applyQuaternion(q);
       vertex(p.x+x,p.y+y,p.z+z,c,style);
    }
    if(g.index)for(const i of g.index.array)indices.push(i+n);
    else for(let i=0;i<a.count;i++)indices.push(i+n);
 }
 const box=(...args)=>form(cube,...args),round=(...args)=>form(pill,...args);
 const egg=(x,y,z,w,d,h,c,r)=>form(w+d+h<.31?seed:pebble,x,y,z,w,d,h,c,r);
 function rod(a,b,r,c,sides=9,top=1){
    const key=sides+'/'+top;
    if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(top,1,1,sides));
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),d=dir.length();
    form(tubes.get(key),a[0]+dir.x/2,a[1]+dir.y/2,a[2]+dir.z/2,r,d,r,c,
       new T.Quaternion().setFromUnitVectors(axis,dir.normalize()));
 }
 function face(c,...points){
    const n=coords.length/3;
    for(const xyz of points)vertex(...xyz,c);
    for(let i=1;i<points.length-1;i++)indices.push(n,n+i,n+i+1);
 }
 function finish(mesh){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('dye',new T.Uint8BufferAttribute(dye,4,true));
    g.setAttribute('surface',new T.Uint8BufferAttribute(surfaces,1));
    g.setIndex(indices);g.computeBoundingSphere();
    return mesh(g);
 }
 return {box,egg,round,rod,face,finish};
}
export function locate(o,p,a=p.a||0){
 o.position.set(p.x,p.y,p.z);o.rotation.z=a;o.updateMatrix();
 if(o.userData.cast)o.userData.cast.matrixWorldNeedsUpdate=true;
 return o;
}
export function show(o,visible){
 o.visible=visible;
 if(o.userData.cast)o.userData.cast.visible=visible;
}
// Painted lettering is mounted on physical boards and seen through the
// same lens as the model. The two lines stay readable from across a square.
export function enamel(scene,s,x,y,z,w,h,title,subtitle,ink=s.paint){
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=Math.round(1024*h/w);
 const ctx=canvas.getContext('2d'),H=canvas.height;
 ctx.fillStyle='#'+ink.toString(16).padStart(6,'0');ctx.fillRect(0,0,1024,H);
 ctx.strokeStyle='#ebc273';ctx.lineWidth=4;ctx.strokeRect(12,11,1000,H-22);
 ctx.lineWidth=1.5;ctx.strokeRect(20,18,984,H-36);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#fff1c9';ctx.font='bold '+Math.floor(H*(subtitle?.448:.68))+'px Georgia,serif';
 ctx.fillText(title,512,H*(subtitle?.375:.516),888);
 if(subtitle){
    ctx.fillStyle='#ffde92';ctx.font='bold '+Math.floor(H*.194)+'px Georgia,serif';
    ctx.fillText(subtitle.toUpperCase().split('').join(' '),512,H*.757,894);
 }
 for(const i of [45,979]){
    ctx.fillStyle='#f0bd63';ctx.beginPath();ctx.arc(i,H/2,7,0,2*PI);ctx.fill();
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=8;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:new T.Color(.56,.55,.51)}));
 o.rotation.order='ZXY';o.rotation.x=PI/2;
 locate(o,{...at(s,x,y),z:s.z+z,a:s.a});
 scene.add(o);
 return o;
}
export function wheat(k,x,y,z,size){
 for(let j=-3;j<=3;j++){
    const a=j*.09,v=y+size*(rnd()-.5)*.3;
    const u=x+size*sin(a),h=z+size*(.8+rnd()*.24);
    k.rod([x-a*size*.31,y,z],[u,v,h],size*.023,0xe8ac42,5);
    k.egg(u,v,h,size*.068,size*.072,size*.195,j%2?0xffcf5e:0xd69021,[0,a,0]);
 }
 k.rod([x,y,z+size*.32],[x,y,z+size*.39],size*.143,oak,8);
}
export function sack(k,x,y,z,h){
 k.egg(x,y,z+h*.43,.34*h,.3*h,.47*h,0xe0c18b);
 k.rod([x,y,z+.71*h],[x,y,z+h*.99],.178*h,0xf4dbae,9,1.36);
 k.rod([x,y,z+.79*h],[x,y,z+h*.86],.205*h,oak);
 k.egg(x,y-h*.281,z+.46*h,h*.132,h*.02,h*.163,0xaf7341);
}
export function loaf(k,x,y,z,r){
 k.egg(x,y,z+r*.55,r,r*.62,r*.57,0xcf7422);
 for(const j of [-1,0,1])k.egg(x+j*r*.46,y,z+(j?.99:1.08)*r,r*.083,r*.397,.069*r,0xffd780,-.42);
}
export const colours=[0x993448,0xffb839,0x30978a,0x4a638c,0xf78a5b,0xeddb9b];
export function stock(k,i,x,y,z,r=1){
 if(i===0)for(let j=-1;j<=1;j++)loaf(k,x,y+j*.113*r,z,.182*r);
 if(i===1)for(let j=0;j<12;j++){
    const a=x+(j%4-1.5)*r*.1,b=y+(Math.floor(j/4)-1)*r*.113;
    k.egg(a,b,z+.047*r,.058*r,.057*r,.058*r,[0xbc311d,0xe9521c,0xf19e2b,0xb72520][j%4]);
    k.egg(a+.021,b,z+.103*r,.047*r,.021*r,.013*r,0x44712c,.84);
 }
 if(i===2)for(let j=0;j<11;j++){
    k.egg(x+(rnd()-.5)*r*.32,y+(rnd()-.5)*r*.23,z+r*(.05+rnd()*.1),
       r*.105,r*.093,r*.097,[0xfff2cb,0xe4cda5,0xfffceb][j%3]);
 }
 if(i===3)for(let j=0;j<4;j++){
    k.round(x,y,z+r*(.038+j*.076),r*.406,r*.317,r*.084,colours[j]);
    k.box(x+.105*r,y-.161*r,z+r*(.038+j*.076),.014*r,.012*r,.075*r,cream);
 }
 if(i===4)for(const j of [-1,1])sack(k,x+j*r*.113,y,z-.1*r,.358*r);
 if(i===5)for(const j of [-1,1])wheat(k,x+j*r*.089,y,z-.122*r,.412*r);
}
export function crate(k,x,y,z,r=1){
 k.box(x,y,z+.018*r,.44*r,.35*r,.036*r,pine);
 for(const s of [-1,1]){
    for(const d of [-1,1])k.box(x+s*.185*r,y+d*.146*r,z+.127*r,.035*r,.036*r,.25*r,oak);
    for(let j=0;j<3;j++){
       k.box(x,y+s*.17*r,z+(.047+j*.083)*r,.42*r,.023*r,.067*r,j===1?pine:0xdda059);
       k.box(x+s*.215*r,y,z+(.047+j*.083)*r,.026*r,.36*r,.067*r,j===1?pine:0xd69b52);
    }
    for(const d of [-1,1])k.egg(x+s*.18*r,y+d*.183*r,z+.214*r,.011,.006,.011,iron);
 }
}
export function barrel(k,x,y,z,r){
 k.rod([x,y,z],[x,y,z+.69*r],r*.45,0x9a592b,13,1.12);
 k.rod([x,y,z+.69*r],[x,y,z+1.38*r],r*.502,0xb67537,13,.911);
 for(const j of [.09,.46,.94,1.31])k.rod([x,y,z+j*r],[x,y,z+(j+.053)*r],r*(j<.2||j>1?.481:.513),iron,13);
}
export function bunting(k,a,b,n){
 const p=t=>a.map((v,i)=>v+(b[i]-v)*t-(i===2?.43*sin(PI*t):0));
 for(let j=0;j<n;j++){
    const l=p(j/n),r=p((j+1)/n),m=p((j+.5)/n);m[2]-=.29;
    k.rod(l,r,.013,dark,5);
    k.face(colours[j%6],p((j+.1)/n),p((j+.9)/n),m);
 }
}
