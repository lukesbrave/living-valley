import {watershed} from './watershed.js';
import {preserve,pools,plots,streamY,bank} from './landforms.js';
import {shops,legs} from './trade.js';
import * as T from 'three';
import {sequence,river,width,height,villages,pastureHeight,cascades,channel,shoreline} from './county.js';
import {roads as lines,places,at,doors,nearLane} from './lanes.js';
import {settlements} from './hamlets.js';
const {sin,cos,abs,max,min,hypot,PI,floor}=Math;
const size=640;

// Clip each pasture to the bisectors between it and its neighbours. Fields
// share a boundary, so hedges and the rows of the crop meet without gaps.
function parcels(rnd){
 const seeds=[];
 for(let y=-370;y<370;y+=46)for(let x=-370;x<370;x+=44){
    seeds.push([x+rnd()*40,y+rnd()*42]);
 }
 return seeds.map(([x,y])=>{
   let p=[[x-80,y-80],[x+80,y-80],[x+80,y+80],[x-80,y+80]];
   for(const [u,v] of seeds){
      const dx=u-x,dy=v-y;
      if((!dx&&!dy)||abs(dx)>136||abs(dy)>136)continue;
      const next=[],edge=(dx*dx+dy*dy)*.5;
      let [a,b]=p.at(-1),s=(a-x)*dx+(b-y)*dy-edge;
      for(const [i,j] of p){
         const t=(i-x)*dx+(j-y)*dy-edge;
         if(s*t<0)next.push([a+(i-a)*s/(s-t),b+(j-b)*s/(s-t)]);
         if(t<=0)next.push([i,j]);
         a=i;b=j;s=t;
      }
      p=next;
   }
   return p;
 });
}

function terrain(mesh,map){
 // A close grid keeps lanes flush with the ground. The spacing increases
 // beyond the valley so the horizon can extend well past the visible peaks.
 const axis=[0];
 for(let x=0;x<970;){
    x+=x<190?1.45:x<340?2.72:x<510?5.1:16;
    axis.push(x);axis.unshift(-x);
 }
 // Refine just the two inlets. Add vertices inside the existing cells,
 // matching the projection of each shared edge outside the inlets.
 // Extra cross-sections cut the falls into the rock without changing
 // any samples through the old villages, footpaths or pond patches.
 const latitudes=[...axis,-179,-178,-177];
 for(const [y] of cascades)for(let j=-13;j<=13;j++)latitudes.push(y+j*.16);
 for(let y=187.4;y<270;y+=1.19)latitudes.push(y);
 latitudes.sort((a,b)=>a-b);
 const n=axis.length,m=latitudes.length;
 const pos=new Float32Array(n*m*3),ix=new Uint32Array((n-1)*(m-1)*6);
 let k=0,j=0;
 for(let row=0;row<m;row++)for(let col=0;col<n;col++){
    const x=axis[col],y=latitudes[row];
    pos[k++]=x;pos[k++]=y;pos[k++]=height(x,y);
    if(col&&row){
       const b=row*n+col;
       if(pools.some(p=>x>p.x-p.reach-5&&x<p.x+17&&abs(y-p.y)<14))continue;
       ix[j++]=b-1-n;ix[j++]=b-n;ix[j++]=b;ix[j++]=b;ix[j++]=b-1;
       ix[j++]=b-1-n;
    }
 }
 // Adjacent patches share the exact grid endpoints with the county.
 for(const p of pools){
    const xs=axis.filter(x=>x>p.x-p.reach-5&&x<p.x+17),ys=axis.filter(y=>abs(y-p.y)<14);
    const X=xs[0]-1.45,Y=ys[0]-1.45;
    const m=xs.length*5,l=ys.length*5;
    const patch=new T.PlaneGeometry(m*.29,l*.29,m,l),a=patch.attributes.position;
    for(let t=0;t<a.count;t++){
       const x=a.getX(t)+X+m*.145,y=a.getY(t)+Y+l*.145;
       let z=height(x,y);
       if(t%(m+1)===0||t%(m+1)===m||t<m+1||t>=(m+1)*l){
          const u=(x-X)/1.45,v=(y-Y)/1.45,i=floor(u),j=floor(v);
          const h=(i,j)=>height(X+i*1.45,Y+j*1.45);
          z=(h(i,j)*(i+1-u)+h(i+1,j)*(u-i))*(j+1-v)+(h(i,j+1)*(i+1-u)+h(i+1,j+1)*(u-i))*(v-j);
       }
       a.setXYZ(t,x,y,z);
    }
    patch.computeVertexNormals();
    const tile=mesh(patch,'MEADOW',null,false);
    tile.material.uniforms={...tile.material.uniforms,fields:{value:map}};
    tile.material.defaultAttributeValues.dye=[0,0,0,0];
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setIndex(new T.BufferAttribute(ix.subarray(0,j),1));geo.computeVertexNormals();
 const land=mesh(geo,'MEADOW',null,false);
 land.material.uniforms={...land.material.uniforms,fields:{value:map}};
 land.material.defaultAttributeValues.dye=[0,0,0,0];
}

export function countryside(mesh,leaves){
 const rnd=sequence(34211),pick=a=>a[floor(rnd()*a.length)];
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=matchMedia('(pointer:coarse)').matches?2048:3072;
 const ctx=canvas.getContext('2d'),k=canvas.width/size;
 ctx.setTransform(k,0,0,-k,canvas.width/2,canvas.height/2);
 ctx.fillStyle='#899649';ctx.fillRect(-320,-320,640,640);
 const palette=['#9ca44a','#c69c4d','#c1ab4a','#979c43','#819643','#7a933d','#667e38','#95a343','#b2a240','#d7ab4b','#aab054','#a9a94c','#839d4d','#d9b860','#749340','#af8b48'];
 function trace(arr){
    ctx.beginPath();ctx.moveTo(...arr[0]);for(const p of arr.slice(1))ctx.lineTo(...p);
 }
 function stroke(col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
 function oval(x,y,w,d,ang,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,d,ang,0,PI*2);ctx.fill();
 }
 const hedges=[];
 for(const poly of parcels(rnd)){
    if(!poly.length)continue;
    const [x,y]=poly[0];
    trace(poly);ctx.closePath();ctx.fillStyle=pick(palette);ctx.fill();
    stroke('rgba(52,62,20,.32)',.86);
    ctx.save();ctx.clip();ctx.translate(x,y);ctx.rotate(rnd()*PI);
    const stripe=rnd()*.9+1.23;
    ctx.fillStyle=rnd()>.6?'rgba(255,232,133,.126)':'rgba(63,57,16,.096)';
    for(let j=-140;j<140;j+=stripe)ctx.fillRect(j,-140,stripe*.32,280);
    ctx.restore();
    for(let j=0;j<poly.length;j++){
       const [a,b]=poly[j],[u,v]=poly[(j+1)%poly.length];
       if(a>u||rnd()<.3)continue;
       const n=hypot(u-a,v-b);
       for(let t=0;t<n;t+=1.35)hedges.push([a+(u-a)*t/n,b+(v-b)*t/n]);
    }
 }
 // Field margins, seed drills and the tawny edges of the two ponds.
 const ink=sequence(556);
 for(const [i,p] of plots.entries()){
    ctx.fillStyle=['#9f6833','#b88936','#87923a','#91a446'][i];
    ctx.fillRect(p.x-p.w,p.y-p.h,2*p.w,2*p.h);
    for(let j=-p.h+.45;j<p.h;j+=.68){
       ctx.fillStyle=ink()<.5?'#fff0a82b':'#53290324';
       ctx.fillRect(p.x-p.w+.17,p.y+j,2*p.w-.34,.33);
    }
 }
 for(const p of pools){
    for(let i=0;i<175;i++){
       const a=i*.036,r=bank(p,a);
       oval(p.x+r*cos(a)*p.rx,p.y+r*sin(a)*p.ry,1.39,1,0,'#728139');
       const x=p.x-p.reach*i/175;
       oval(x,streamY(p,x),1.97,1.97,0,'#667835');
    }
 }
 ctx.lineJoin=ctx.lineCap='round';
 const roads=[];
 for(const v of villages.slice(1)){
    oval(v.x,v.y,25,24,v.angle,'#95a043');
    oval(v.x,v.y,14.4,13.4,v.angle,'#7e973c');
    const {hero,well,lots}=places[villages.indexOf(v)];
    const xy=p=>[p.x,p.y];
    for(const h of [...lots,hero]){
       const x=h.hero?0:doors[h.type];
       const gate=at(h,x,-6.4);
       trace([xy(at(h,x,-3.65)),xy(gate),xy(at(h,x,-8.34)),xy(v)]);
       stroke('#a18c48',1.86);stroke('#e3c28a',1.39);
       oval(h.x,h.y,5.1,3.8,h.a,'#635527');
    }
    oval(well.x,well.y,3.2,3.15,0,'#cfb889');
 }
 for(const line of lines){
    const p=line.map(v=>[v.x,v.y]);
    roads.push(...p);
    trace(p);stroke('#998043',4.65);stroke('#c5a764',4.06);stroke('#f1d49d',3.36);
    stroke('#dfc18c',.68);
 }
 // Packed gravel and a narrow worn track connect each business to its lane.
 for(const s of shops){
    const p=at(s,0,-1.9);
    oval(p.x,p.y,s.i===1?5.24:3.43,3.16,s.a,'#ceb27e');
    oval(p.x,p.y,s.i===1?5.03:3.21,2.97,s.a,'#e3c796');
    oval(s.x,s.y,2.43,1.04,s.a,'#947445');
 }
 const bend=legs[5].path.getSpacedPoints(294).filter(p=>p.x>-7&&p.x<14&&p.y<-43);
 trace(bend.map(a=>[a.x,a.y]));stroke('#a48c52',4.23);stroke('#e6c691',3.7);
 for(const leg of legs){
    for(const i of [leg.i,leg.j]){
       const v=villages[i],p=leg.path.points.filter(a=>hypot(a.x-v.x,a.y-v.y)<(i===4?14:9.1));
       trace(p.map(a=>[a.x,a.y]));stroke('#e5c792',2.16);
    }
 }
 function shade(x,y,r,h){
    // Soft contacts and a longer cast away from the raking sun.
    oval(x+h*.41,y-h*.26,r+.54*h,r*.91,-.574,'rgba(32,37,18,.29)');
    oval(x+h*.37,y-h*.24,r*.88+.43*h,r*.76,-.574,'rgba(37,37,11,.25)');
    oval(x,y,r*1.24,r*1.14,0,'rgba(37,38,11,.23)');
 }
 const geom=new T.IcosahedronGeometry(1,0).attributes.position.array;
 const pos=[],dye=[],normals=[];
 function mass(x,y,z,r,h,c,light=1){
    const a=rnd()*6.28;
    for(let j=0;j<geom.length;j+=3){
       const nx=cos(a)*geom[j]-sin(a)*geom[j+1],ny=sin(a)*geom[j]+cos(a)*geom[j+1],nz=geom[j+2];
       pos.push(x+nx*r,y+ny*r,z+nz*h);
       const l=light*(.9+nz*.22);
       dye.push(min(255,(c>>16)*l),min(255,(c>>8&255)*l),min(255,(c&255)*l),0);
       normals.push(nx,ny,nz,0);
    }
 }
 // Keep leaf detail independent of where trees, paths and hedges are planted.
 const tip=sequence(21375),leafRand=sequence(8877);
 function flock(x,y,z,r,h,kind,n){
    for(let j=0;j<n;j++){
       const a=j*2.39996,t=(j+.5)*2/n-1,b=Math.sqrt(1-t*t);
       const u=b*cos(a),v=b*sin(a),l=(.87+t*.18-.21*u+.103*v)*(.76+leafRand()*.49);
       const reach=.93+leafRand()*.21;
       leaves.dustPos.push(x+r*u*reach,y+r*v*reach,z+h*t*reach);
       leaves.dustSize.push(r*(.286+leafRand()*.31));
       leaves.dustColor.push(min(255,(kind>>16)*l),min(255,(kind>>8&255)*l),min(255,(kind&255)*l));
    }
 }
 const leaf=[0x5d742b,0xa0a333,0x729432,0x557633,0xc78123,0xf4a026,0xd15d1e,0xbd4315,0x9c6b1b,0x3b6128];
 const hedge=[0x4c6321,0x66832a,0x708935,0x61732c];
 const fir=[0x21472f,0x2e522d,0x355329,0x527236,0x204831,0x497036];
 // Keep the original sampling sequence so villagers' baked paths still
 // match the trees. Consume the same random numbers for drowned stands.
 const submerged=(x,y)=>y< -145&&(y<shoreline(x)+4||(x>76&&x<124&&y< -155)||abs(x-river(y))<channel(y)+1.8)
    || y>151&&y<281&&abs(x-river(y))<channel(y)+(y>172?16:4.7);
 function tree(x,y,h,kind,evergreen=false){
    if(submerged(x,y)){
       // Crown, upper crown or five near branches, then two draws
       // for each of the large tufts. Fine leaf noise has its own seed.
       const count=1+(evergreen?1:0)+(hypot(x,y)<215?(evergreen?1:6):0)+(evergreen?12:32);
       for(let i=0;i<count;i++)rnd();
       return;
    }
    const g=height(x,y),r=h*(evergreen?.235:.337);
    if(hypot(x,y)<214)leaves.trees.push({x,y,r:.25+h*.057});
    shade(x,y,r,h);
    mass(x,y,g+h*.601,r*.92,h*.343,kind);
    if(evergreen)mass(x,y,g+h*.82,r*.66,h*.31,kind,1.04);
    // The same flocked paint as the original garden softens silhouettes.
    const near=hypot(x,y)<215;
    const orchard=villages.some(v=>hypot(v.x-x,v.y-y)<35);
    const roadside=near&&(orchard||nearLane(x,y,14));
    if(roadside){
       if(!orchard)flock(x,y,g+h*.6,r,h*.38,kind,376);
       if(evergreen)flock(x,y,g+h*.82,r*.68,h*.31,kind,210);
    }
    if(near){
       mass(x,y,g+h*.19,.034*h,.27*h,0x65452c);
       if(!evergreen)for(let j=0;j<5;j++){
          const a=tip()*.28+j*1.2566;
          const u=x+cos(a)*r*.58,v=y+sin(a)*r*.58,z=g+h*(.45+tip()*.23);
          mass(u,v,z,.52*r,.265*h,kind,.87+tip()*.24);
          if(roadside)flock(u,v,z,.54*r,.269*h,kind,119);
       }
    }
    if(orchard){
       for(let k=0;k<1324;k++){
          const a=k*2.39996,t=k/662-1,b=Math.sqrt(1-t*t);
          const u=b*cos(a),v=b*sin(a),l=(.87+t*.18-.21*u+.103*v)*(.8+tip()*.42);
          const reach=.93+tip()*.2;
          leaves.dustPos.push(x+r*u*reach,y+r*v*reach,g+(.593+.37*t*reach)*h);
          leaves.dustSize.push(r*(.159+tip()*.244));
          leaves.dustColor.push(min(255,(kind>>16)*l),min(255,(kind>>8&255)*l),min(255,(kind&255)*l));
       }
    }
    const n=evergreen?6:16;
    for(let j=0;j<n+(near?36:0);j++){
       const random=j<n?rnd:tip;
       const a=j*2.39996,t=((j<n?j:j-n)+.5)/(j<n?n:36)*2-1,b=Math.sqrt(1-t*t);
       const u=b*cos(a),v=b*sin(a),l=(.87+t*.18-.21*u+.103*v)*(.78+random()*.42);
       leaves.dustPos.push(x+r*u*.92,y+r*v*.92,g+(.59+.4*t)*h);
       leaves.dustSize.push(r*(.56+random()*.47));
       leaves.dustColor.push(min(255,(kind>>16)*l),min(255,(kind>>8&255)*l),min(255,(kind&255)*l));
    }
 }
 const free=(x,y,r)=>!preserve(x,y)&&abs(x-river(y))>width(y)+r&&
   villages.every(v=>(x-v.x)**2+(y-v.y)**2>(v.landmark?32:45)**2)&&!nearLane(x,y,r);
 for(const [x,y] of hedges){
    if(hypot(x,y)>222||!free(x,y,3.25))continue;
    if(rnd()<.082)tree(x,y,3+rnd()*4.8,pick(leaf));
    else{
       const r=.68+.43*rnd();
       if(submerged(x,y)){pick(hedge);rnd();continue;}
       oval(x+.56,y-.36,r*1.6,r*.94,-.57,'#526229');
       const colour=pick(hedge),z=height(x,y)+.39;
       mass(x,y,z,r,r,colour);
       if(nearLane(x,y,18))flock(x,y,z,r,r,colour,155);
       leaves.trees.push({x,y,r:r*.76});
    }
 }
 // Pockets of deciduous woodland follow the meadows. Evergreen stands
 // gather at higher elevations, becoming sparse near the bare rock.
 for(let i=0;i<385;i++){
    const a=rnd()*PI*2,d=49+Math.sqrt(rnd())*292;
    const X=d*cos(a),Y=d*sin(a),conifer=d>187||rnd()<.19;
    const kind=pick(conifer?fir:leaf),n=conifer?32:14,spread=conifer?19:12;
    for(let j=0;j<n;j++){
       const x=X+spread*(rnd()+rnd()-1),y=Y+spread*(rnd()+rnd()-1);
       if(pastureHeight(x,y)>67+rnd()*13||!free(x,y,5.25))continue;
       tree(x,y,4.1+rnd()*6.7,rnd()<.61?kind:pick(conifer?fir:leaf),conifer);
    }
 }
 for(let y=-199;y<192;y+=2.65){
    for(const side of [-1,1]){
       const x=river(y)+side*(width(y)+rnd()*6.5+2);
       if(rnd()<.24||!free(x,y,4.85))continue;
       tree(x,y,2+rnd()*5.79,pick(leaf));
    }
 }
 for(const [i,p] of roads.entries()){
    if(i%5||!((i*17)%41<21))continue;
    const [x,y]=p,[a,b]=roads[i+1]||p;
    const sign=rnd()>.5?-1:1;
    const u=x+sign*(b-y)*4.8,v=y-sign*(a-x)*4.8;
    if(free(u,v,3.5))tree(u,v,4.2+rnd()*4.6,pick(leaf),rnd()<.29);
 }
 function verge(x,y,colour,r){
    const z=height(x,y);
    mass(x,y,z+r*.55,r,r*.94,colour);
    flock(x,y,z+r*.55,r,r*.94,colour,181);
    oval(x+.2,y-.2,r*1.21,r,-.42,'#524f20');
 }
 const update=settlements(mesh,shade,tree,nearLane,verge);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('dye',new T.Uint8BufferAttribute(dye,4,true));
 geo.setAttribute('growth',new T.Float32BufferAttribute(normals,4));
 mesh(geo,'FOLIAGE COUNTRY',null,true);
 const atlas=new T.CanvasTexture(canvas);
 atlas.anisotropy=4;
 terrain(mesh,atlas);
 const flow=watershed(mesh);
 return time=>{update(time);flow(time);};
}
