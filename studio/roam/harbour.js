import {Vector3} from 'three';
// Duck Dock. The houses and the pier share a draw call. Launches roll
// independently of the quay and the mooring lines follow their fairleads.
import {kit,locate,show,cream,iron,oak,pine,gold,dark,crate,barrel,bunting} from './workshop.js';
import {sequence,smooth} from './county.js';
import {bird} from './water.js';
import {harbourBlocks} from './quay.js';
const {PI,cos,sin,atan2,hypot,abs,min,max}=Math,tau=PI*2;
const sea=-1.33,red=0xbc3924,navy=0x1e4052,teal=0x24736e,yellow=0xffb933;
const hemp=0xd2ad75,glass=0x417789,slate=0x425262,white=0xfff7dc;
const lit=mesh=>g=>mesh(g,'LANTERN');
const signs={
 D:'0010 1031 3135 3516 1606 0600',U:'0005 0516 1626 2635 3530',
 C:'3020 2010 1001 0105 0516 1636',K:'0006 0430 1236',
 O:'1020 2031 3135 3526 2616 1605 0501 0110',
 F:'0006 0030 0323',S:'3010 1001 0102 0223 2334 3435 3526 2606',H:'0006 3036 0333',
 1:'0110 1016 0626',7:'0030 3016',2:'0110 1020 2031 3132 3205 0506 0636',
 3:'0020 2031 3132 3223 2313 2334 3435 3526 2606'
};
function lettering(k,x,y,z,text,size,s=1){
 const ink=(a,b,c,d)=>k.rod([x+s*a*size,y,z+(3-b)*size],[x+s*c*size,y,z+(3-d)*size],size*.47,cream,6);
 x-=s*size*(5*text.length-2)*.5;
 for(const ch of text){
    if(ch==='I'){ink(0,0,3,0);ink(0,6,3,6);ink(1.5,0,1.5,6);}
    else if(signs[ch])for(const stroke of signs[ch].split(' '))ink(...stroke.split('').map(Number));
    x+=5*s*size;
 }
}
function ring(k,x,y,z,r,vertical=true){
 const p=a=>[x+r*cos(a),y+(vertical?0:r*sin(a)),z+(vertical?r*sin(a):0)];
 for(let j=0;j<24;j++)k.rod(p(tau*j/24),p(tau*(j+1)/24),r*.245,j%6<2?white:0xf54c18,8);
}
function catchBox(k,x,y,z,s=1.6){
 crate(k,x,y,z,s);
 for(let j=-2;j<=2;j++){
    const a=x+j*.07*s,b=y+j%2*.018*s,h=z+.216*s;
    k.egg(a,b,h,.041*s,.115*s,.049*s,j%2?0x719a97:0xb8cec6);
    k.egg(a,b-.06*s,h+.033*s,.013*s,.012*s,.012*s,navy);
    k.face(0x477479,[a,b+.071*s,h],[a-.044*s,b+.159*s,h+.024*s],[a+.044*s,b+.159*s,h+.024*s]);
 }
}
function beacon(k){
 const {x,y}=harbourBlocks[0];
 const band=(z,r,h,paint,top=r)=>k.rod([x,y,z],[x,y,z+h],r,paint,30,top/r);
 band(.22,2.27,.63,0x80664d);
 for(let i=0;i<5;i++)band(.85+1.68*i,1.99-.151*i,1.68,i%2?red:white,1.99-.151*(i+1));
 band(9.25,1.37,.42,navy,1.93);band(9.67,1.99,.18,navy);
 band(9.85,1.14,.61,red);
 for(let i=0;i<18;i++){
    const p=(j,z)=>[x+1.87*cos(tau*j/18),y+1.87*sin(tau*j/18),z];
    k.rod(p(i,9.84),p(i,10.74),.036,navy);
    for(const z of [10.21,10.74])k.rod(p(i,z),p(i+1,z),.042,navy);
 }
 for(let j=0;j<10;j++){
    const a=tau*j/10,u=x+1.03*cos(a),v=y+1.03*sin(a);
    k.rod([u,v,10.45],[u,v,12.01],.069,navy);
 }
 k.box(x,y,11.17,1.35,1.35,1.4,0xffd16b,0,7);
 band(11.95,1.42,.15,navy);band(12.1,1.4,1,red,.13);
 band(13.06,.14,.54,navy);k.egg(x,y,13.62,.17,.17,.17,gold);
 k.box(x,y-1.91,1.94,1.33,.2,2.26,navy);
 k.box(x,y-2.01,1.92,1.02,.17,2.04,red);
 k.egg(x+.37,y-2.1,1.93,.071,.056,.071,gold);
 for(let i=0;i<3;i++)k.box(x,y-2.61+i*.25,.43+i*.14,1.76,.48,.19,0xb69978);
 for(let i=0;i<2;i++){
    const v=y-1.68+.31*i,z=4.87+3.2*i;
    k.box(x,v,z,.82,.18,1.21,navy);
    k.box(x,v-.086,z,.61,.09,.94,0xffdc86,0,7);
    k.box(x,v-.17,z,.056,.055,.96,navy);
    k.box(x,v-.17,z,.67,.055,.06,navy);
 }
}
// Feather-edge cladding, fishmonger's trestles and a pair of net lofts.
function shed(k,{x,y,w,d},i){
 const c=[teal,red,0x376481][i],h=[3.63,4.09,3.48][i],r=1.87,f=y-d*.5;
 k.box(x,y,h/2+.16,w,d,h-.32,c);
 for(let j=0;j<18;j++)k.box(x,f-.058,.5+(h-.48)*j/18,w+.075,.13,(h-.48)/18-.012,c);
 for(const s of [-1,1]){
    const u=x+s*(w/2-.052);
    for(const b of [-1,1])k.box(u,y+b*(d/2-.019),h/2+.16,.23,.28,h-.32,cream);
    k.face(c,[x-w/2,y+s*d/2,h],[x+w/2,y+s*d/2,h],[x,y+s*d/2,h+r]);
    for(let j=0;j<9;j++){
       const tile=(n,b)=>[x+s*(w/2+.35)*n/9,y+b*(d/2+.35),h+r-(r+.19)*n/9];
       k.face((i+j)%3?slate:0x4c5b6c,tile(j,-1),tile(j,1),tile(j+1,1),tile(j+1,-1));
       k.rod(tile(j,-1),tile(j,1),.045,0x293542,6);
    }
    for(const b of [-1,1])k.rod([x,y+b*(d/2+.35),h+r],[x+s*(w/2+.4),y+b*(d/2+.35),h-.25],.127,cream,6);
    for(const t of [-1,1]){
       const u=x+s*w/2,v=y+t*1.27;
       k.box(u,v,2,.21,1.44,1.67,cream);
       k.box(u+.08*s,v,2,.11,1.24,1.47,0x4c7585);
       for(const a of [-1,1])k.box(u+.16*s,v,2+a*.255,.056,1.24,.059,cream);
       k.box(u+.16*s,v,2,.056,.06,1.47,cream);
    }
 }
 k.rod([x,y-1-d*.5+.56,h+r],[x,y+d*.5+.41,h+r],.116,0x27373e);
 k.rod([x,f-.04,h+.57],[x,f-.21,h+.57],.492,cream,20);
 k.rod([x,f-.205,h+.57],[x,f-.23,h+.57],.393,navy,20);
 if(!i){
    k.box(x,f-.15,1.96,3.96,.136,2.48,dark);
    k.box(x,f-.275,2.99,3.77,.13,.69,navy);
    lettering(k,x,f-.35,2.98,'FISH',.08);
    for(let j=-5;j<=5;j++){
       const u=x+j*.413,paint=j%2?red:cream;
       k.box(u,f-.68,2.59,.415,1.29,.085,paint,[.16,0,0]);
       k.egg(u,f-1.31,2.43,.208,.051,.152,paint);
    }
    k.box(x,f-.64,.758,3.97,.95,.82,oak);
    k.box(x,f-.64,1.16,4.13,1.04,.13,pine);
    for(let j=-2;j<=2;j++)catchBox(k,x+j*.752,f-.65,1.23);
 }else{
    for(const j of [-1,1]){
       const u=x+j*.921;
       k.box(u,f-.17,1.75,1.792,.14,2.7,0x35454a);
       k.box(u,f-.25,1.75,1.61,.04,2.51,c);
       for(const s of [-1,1]){
          k.box(u+s*.779,f-.3,1.75,.12,.1,2.61,cream);
          k.box(u,f-.3,1.75+s*1.24,1.62,.1,.12,cream);
          k.rod([u-.76,f-.306,1.75+s*1.22],[u+.76,f-.306,1.75-s*1.22],.073,cream,5);
       }
    }
 }
 ring(k,x+w/2-.47,f-.29,2.16,.344);
}
function coast(k,rnd){
 // Close the masonry with worn coping stones. At both ends the wall
 // disappears into low shelves of sea thrift and weathered boulders.
 for(let i=0;i<28;i++)k.box(80.6+i*1.42,-177.97,.364,1.408,.64,.061,0xcdba97);
 for(const s of [-1,1]){
    const x=s<0?80:119.9;
    for(let j=0;j<37;j++){
       const u=x+(rnd()-.5)*5.3,v=-178.3+1.54*(rnd()-.5);
       const radius=.16+.68*rnd();
       k.egg(u,v,v<-178.34?sea:-.041,radius,radius*.91,radius*.79,[0x988471,0x887c70,0xb4a383,0x837b67][j%4],rnd()*PI);
    }
    for(let i=0;i<100;i++){
       const u=x-s*rnd()*2.31,v=-176.96+rnd()*9.6,h=.28+.55*rnd();
       for(let j=0;j<5;j++){
          const a=u+.116*cos(j*2.4),b=v+.126*sin(j*2.4);
          k.face(j%2?0x818745:0xbab449,[a-.059,b,.32],[a+.055,b,.32],[a+h*.24,b+.155*sin(j),.38+h*(.61+rnd()*.39)]);
       }
       if(i%4===0){
          k.rod([u,v,.35],[u,v,.36+h],.018,0x57702c,4);
          k.egg(u,v,.37+h,.101,.089,.092,i%3?0xff90a2:cream);
       }
    }
 }
 // Hemp coils and coloured cork floats drying on a loft wall.
 for(const [x,y,z] of [[89.83,-190.77,.47],[105.17,-192.12,.47],[112.71,-176.43,.396]]){
    for(let j=0;j<3;j++){
       const p=n=>[x+.335*cos(tau*n/15),y+.303*sin(tau*n/15),z+.063*j];
       for(let n=0;n<15;n++)k.rod(p(n),p(n+1),.041,hemp,5);
    }
 }
 for(let j=0;j<4;j++){
    const x=110.76+j*.18,z=1.36+.19*(j%3);
    k.rod([x,-175.99,z],[x,-176.01,2.88],.019,hemp,5);
    k.egg(x,-176.06,z,.138,.124,.277,j%2?yellow:0xef5432);
    k.egg(x,-176.06,z,.14,.128,.105,cream);
 }
 // A herring gull is keeping a sharp eye on the catch.
 const x=89.92,y=-191.4,z=1.475;
 for(const s of [-1,1]){
    k.rod([x,y+s*.066,z],[x-.017,y+s*.066,z+.22],.018,0xeb9c42);
    k.egg(x+.045,y+s*.066,z+.01,.082,.039,.021,yellow);
 }
 k.egg(x,y,z+.266,.271,.139,.14,white);
 k.egg(x+.165,y,z+.422,.112,.108,.122,white);
 k.egg(x+.297,y,z+.41,.087,.041,.037,0xef9e2f);
 for(const s of [-1,1]){
    k.egg(x+.211,y+s*.094,z+.445,.017,.013,.016,navy);
    k.egg(x-.064,y+s*.088,z+.298,.226,.069,.081,0x899ba1);
    k.egg(x-.264,y+s*.071,z+.314,.104,.046,.031,navy);
 }
}
function quay(k){
 const rnd=sequence(427);
 coast(k,rnd);
 beacon(k);
 for(let j=0;j<3;j++)shed(k,harbourBlocks[j+1],j);
 // Seawall built around the original gravel road.
 for(let j=0;j<4;j++)for(let i=0;i<37;i++){
    k.box(80+i*1.09+.49*(j%2),-177.94,-1.14+j*.418,1.072,.61,.403,[0x887863,0xb8a383,0xb19676,0x85705c][(i+j*3)%4]);
 }
 for(let i=0;i<40;i++){
    k.box(98,-177.035-i*.326,.297,3.92,.318,.226,[0xb77949,0xbc8553,0xc99356,0xc79462][i%4]);
 }
 for(let j=0;j<10;j++)k.box(97.5,-189.98-j*.323,.3,17.04,.311,.24,j%3?0xbe8652:0xc79264);
 function post(x,y){
    const h=.9+.264*rnd();
    k.rod([x,y,-2.26],[x,y,h],.146,oak,10);
    k.rod([x,y,h-.26],[x,y,h-.16],.151,cream,10);
    k.rod([x,y,h-.015],[x,y,h+.024],.157,0xb79560,10);
 }
 for(const s of [-1,1]){
    for(let i=0;i<5;i++)post(98+1.81*s,-177.66-i*2.6);
    for(let j=0;j<=6;j++)if(s===-1||j!==3)post(89.17+j*2.77,-191.4+1.47*s);
 }
 for(const x of [96.23,99.77]){
    k.box(x,-178.03,2.37,.19,.19,4.05,oak);
    k.rod([x,-178.03,4.34],[x,-178.03,4.53],.176,gold);
    k.box(x,-178.03,3.18,.36,.36,.58,cream,0,7);
    for(const z of [2.9,3.46])k.box(x,-178.03,z,.45,.45,.071,navy);
 }
 k.box(98,-178.03,3.943,3.82,.208,.784,navy);
 for(const y of [-178.149,-177.911]){
    for(const z of [3.594,4.289])k.box(98,y,z,3.81,.042,.045,gold);
 }
 lettering(k,98,-178.16,3.95,'DUCK DOCK',.077);
 lettering(k,98,-177.9,3.95,'DUCK DOCK',.077,-1);
 bunting(k,[92,-175.8,4.79],[96.23,-178.03,4.34],11);
 bunting(k,[99.77,-178.03,4.34],[106.2,-176.3,5.41],16);
 for(const [x,y] of [[96.64,-181.5],[99.28,-186.8],[90,-192.1],[89.92,-191.4],[108.51,-176.68],[113.7,-176.45]]){
    barrel(k,x,y,.42,.763);
 }
 for(const [x,y] of [[96.64,-180.76],[99.26,-187.62],[90.77,-192.2],[103.84,-192.3],[111.65,-176.56]])catchBox(k,x,y,.42);
 ring(k,90.83,-191.44,.52,.32,false);ring(k,96.23,-178.169,1.93,.39);
 for(let j=0;j<4;j++)k.rod([96.2,-184.18,-1.53+j*.39],[96.2,-183.5,-1.53+j*.39],.045,iron);
 for(const y of [-184.18,-183.5])k.rod([96.2,y,-1.8],[96.2,y,.64],.053,iron);
}
// The launch is built around a shallow keel. The gunwales flare at the
// bow and a row of fenders protects the hull alongside the timber piles.
function launch(mesh,i){
 const k=kit(),paint=i?teal:red;
 const ends=[[-3.7,1.03,.89],[-3.08,1.34,.91],[-1.93,1.46,.95],[.83,1.49,.98],[2.13,1.31,1.1],[3.18,.86,1.32],[4.16,0,1.62]];
 const layers=[[-.73,.62,navy],[.09,.88,paint],[.61,.981,white],[.71,.989,paint],[1,1,oak]];
 for(let j=0;j<ends.length;j++){
    const pt=(n,s,l)=>[ends[n][0],ends[n][1]*s*layers[l][1],ends[n][2]*layers[l][0]];
    const deck=(n,s)=>[ends[n][0],ends[n][1]*s*.961,.742];
    if(j){
       k.face(pine,deck(j-1,-1),deck(j,-1),deck(j,1),deck(j-1,1));
       for(const s of [-1,1]){
          for(let l=0;l<4;l++)k.face(layers[l][2],pt(j-1,s,l),pt(j,s,l),pt(j,s,l+1),pt(j-1,s,l+1));
          k.rod(pt(j-1,s,4),pt(j,s,4),.068,white,7);
          k.face(oak,deck(j-1,s),deck(j,s),pt(j,s,4),pt(j-1,s,4));
       }
    }else{
       for(let l=0;l<4;l++)k.face(layers[l][2],pt(j,-1,l),pt(j,1,l),pt(j,1,l+1),pt(j,-1,l+1));
       k.rod(pt(j,-1,4),pt(j,1,4),.068,white,7);
    }
 }
 k.round(.59,0,1.43,2.57,2.24,1.49,cream);
 k.round(.59,0,2.26,2.83,2.51,.22,navy);
 k.round(.59,0,2.36,2.91,2.58,.131,white);
 for(const s of [-1,1]){
    for(const j of [-1,0,1]){
       k.box(.59+j*.698,s*1.114,1.72,.618,.06,.661,navy);
       k.box(.59+j*.698,s*1.144,1.72,.541,.033,.575,glass);
       k.box(.59+s*1.284,j*.641,1.72,.056,.553,.661,navy);
       k.box(.59+s*1.32,j*.641,1.72,.037,.495,.575,glass);
    }
    k.box(.59,s*1.126,1.164,1.512,.082,.446,paint);
    const label=i?'DD 23':'DD 17';
    lettering(k,.59,s*1.18,1.163,label,.054,-s);
    for(const j of [-2.22,-1.39,1.59]){
       const y=s*1.57;
       k.rod([j,y*.9,1.13],[j,y,.54],.026,hemp);
       k.egg(j,y,.439,.164,.14,.313,j<0?white:yellow);
       k.egg(j,y,.68,.102,.111,.115,navy);
    }
    k.rod([2.13,s*1.31,1.13],[2.13,s*1.31,1.68],.037,iron);
    k.rod([2.13,s*1.31,1.68],[3.18,s*.86,1.86],.037,iron);
    k.rod([3.18,s*.86,1.86],[4.16,0,2.08],.037,iron);
    k.rod([-1.35,0,5.35],[-3.45,s*1.08,.951],.018,iron,5);
    k.rod([-1.35,0,5.35],[3.2,s*.869,1.39],.018,iron,5);
    k.box(.34,s*1.06,2.518,.158,.173,.213,s===1?0x47945c:0xf42a14);
    catchBox(k,-2.82,s*.63,.747);
 }
 ring(k,-2.1,0,.79,.289,false);
 k.rod([-1.35,0,.74],[-1.35,0,5.62],.083,oak,9,.64);
 k.rod([-1.35,-1.26,3.95],[-1.35,1.26,3.95],.069,cream,8);
 k.rod([-1.35,0,3.02],[-3.61,0,3.68],.063,pine,8);
 k.rod([-1.35,0,4.76],[-3.61,0,3.68],.023,iron,5);
 k.egg(-1.35,0,5.69,.121,.121,.135,gold);
 k.face(i?yellow:teal,[-1.35,0,5.48],[-1.35,0,4.94],[-2.41,.18,5.26]);
 k.rod([.32,0,2.33],[.32,0,3.24],.158,red,12);
 k.rod([.32,0,3.17],[.32,0,3.42],.186,navy,12);
 k.box(1.32,0,2.7,.24,.24,.484,cream,0,7);
 k.rod([1.32,0,2.87],[1.32,0,3.94],.023,iron,6);
 const o=k.finish(lit(mesh));o.rotation.order='ZXY';
 const ropes=[-1,1].map(sign=>{
    const line=kit();
    line.rod([0,0,0],[0,0,1],.027,hemp,6);
    const obj=line.finish(mesh),up=new Vector3(0,0,1);
    const target=new Vector3(i?99.81:96.19,-182.86+sign*2.6,.664);
    const end=new Vector3();
    return ()=>{
       end.set((i?sign:-sign)*2.1,1.27,1.035).applyMatrix4(o.matrix);
       obj.position.copy(end);end.subVectors(target,end);
       obj.scale.z=end.length();
       obj.quaternion.setFromUnitVectors(up,end.normalize());obj.updateMatrix();
       if(obj.userData.cast)obj.userData.cast.matrixWorldNeedsUpdate=true;
    };
 });
 return t=>{
    const shift=t*.898+2.61*i;
    o.rotation.x=.046*sin(shift*1.72);
    o.rotation.y=.021*sin(shift*1.13);
    locate(o,{x:(i?102.2:93.8)+.067*cos(shift*.91),y:-184.2+.18*sin(shift*.57),
       z:sea+.086*sin(shift*2),a:(i?1:-1)*PI*.5+.055*cos(shift*.84)});
    for(const line of ropes)line();
 };
}
function family(mesh){
 const flock=Array.from({length:5},(_,i)=>{
    const o=bird(mesh,i),k=kit(),s=i?.36:.611;
    for(const j of [-1,1])for(const b of [0,1]){
       const p=n=>[-s*(n*.21+.11+b*.39),j*s*(.34+.055*n+.053*b+.13*sin(n*.301)),.021];
       for(let n=0;n<9;n++)k.rod(p(n),p(n+1),.013*(1-n/10),0xa0cfbd,4);
    }
    return {o,wake:k.finish(g=>mesh(g,'',null,false))};
 });
 return t=>{
    for(const [j,{o,wake}] of flock.entries()){
       // Arc length compensation keeps the ducklings well spaced on
       // the tight turns at each end of the oval.
       const u=.232*t-.272*j-.73;
       const phase=u+.18*sin(2*u),s=sin(phase),c=cos(phase);
       const x=95+4.08*c,y=-196.47+1.87*s+.08*sin(j*3.68+t);
       const a=atan2(1.87*c,-4.08*s);
       o.rotation.y=.048*cos(4*t+j)+.83*smooth(.915,.999,sin(.77*t+2.5*j));
       locate(o,{x,y,z:sea+.034*sin(3.15*t+j),a});
       locate(wake,{x,y,z:sea+.009,a});
    }
 };
}
// Distance along the deck, measured from the red boathouse. Turning a
// shower on or off changes destination, never the person's position.
function shift(route){
 const distances=[0];
 for(let i=1;i<route.length;i++)distances.push(distances.at(-1)+hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
 const length=distances.at(-1);
 function sample(d){
    let j=1;
    while(j+1<route.length&&d>distances[j])j++;
    const r=(d-distances[j-1])/(distances[j]-distances[j-1]);
    const [x,y]=route[j-1],[u,v]=route[j];
    return {x:x+(u-x)*r,y:y+(v-y)*r,z:.42};
 }
 let d,angle=0,stride=0;
 return (target,speed,dt,snap,idle)=>{
    const dest=length*target;
    if(snap)d=dest;
    const delta=dest-d;
    const sign=Math.sign(delta);
    const p=sample(d),q=sample(d+sign*min(abs(delta),.48));
    const to=sign?atan2(q.x-p.x,p.y-q.y):idle;
    angle+=atan2(sin(to-angle),cos(to-angle))*(snap?1:1-Math.exp(-7.6*dt));
    const pace=min(speed,Math.sqrt(5*abs(delta)))*smooth(-.33,.91,cos(to-angle));
    const step=min(pace*dt,abs(delta));
    d+=step*sign;stride+=step;
    return {p:sample(d),d,stride,length,angle,walking:smooth(0,.59,pace)};
 };
}
function fisher(mesh,actor){
 const fisherman=actor(0,0xf4ad29),porter=actor(1,0x345f69);
 const k=kit();
 k.rod([0,-.23,.81],[0,-3.91,2.18],.038,dark,7,.29);
 k.egg(.049,-.49,.951,.054,.112,.118,gold);
 const pole=k.finish(mesh),line=kit();
 line.rod([0,0,0],[0,0,1],.008,0xf2e4be,4);
 const thread=line.finish(g=>mesh(g,'',null,false));
 const cork=kit();
 cork.egg(0,0,.034,.079,.079,.15,red);
 cork.egg(0,0,.038,.085,.085,.064,white);
 const bobber=cork.finish(mesh),load=kit();
 catchBox(load,0,0,0,1.05);
 const fish=load.finish(mesh);
 const out=shift([[105.36,-175.54],[105.36,-176.44],[104.86,-177.1],[98.12,-177.1],[97.53,-177.73],[97.53,-190.98],[97.94,-191.47],[102.1,-191.47],[102.46,-191.86],[102.46,-192.59]]);
 const carry=shift([[106.31,-175.54],[106.31,-176.36],[105.77,-176.68],[98.99,-176.68],[98.47,-177.51],[98.47,-189.16]]);
 let previous,unloading=false,dwell=0;
 return (t,eye,day)=>{
    const snap=previous===undefined||day.still,dt=snap?0:max(0,t-previous);
    previous=t;
    const wet=day.rain>.44,open=day.phase<.527&&!wet;
    const f=out(open?1:0,wet?2.19:1.32,dt,snap,0);
    const shoulder=carry(!open?0:unloading?.39:1,wet?2.04:1.35,dt,snap,unloading?-PI/2:0);
    if(open&&abs(shoulder.d-(unloading?.39:1)*shoulder.length)<.01){
       dwell+=dt;
       if(dwell>1.66){unloading=!unloading;dwell=0;}
    }else dwell=0;
    if(!open)unloading=false;
    const near=hypot(eye.x-98,eye.y+185,eye.z)<108;
    const grip=smooth(.39,.425,shoulder.d/shoulder.length)*(unloading?1:0);
    const cast=smooth(f.length-.63,f.length,f.d);
    for(const o of [pole,thread,bobber])show(o,near&&cast>0);
    show(fish,near&&grip>.001);
    if(!near){fisherman(null);porter(null);return;}
    const {p}=f;
    fisherman(f.d>0?p:null,f.angle,f.stride,f.walking,cast);
    const dip=.067*sin(t*1.476)+.192*smooth(.89,1,sin(t*.82));
    pole.rotation.x=dip;
    pole.scale.set(cast,cast,.358*cast+.642);
    locate(pole,{...p,z:p.z+.31*dip});
    const end={x:p.x,y:p.y-3.91*cast*cos(dip)-2.18*pole.scale.z*sin(dip),z:sea+.082*cos(t*2.54)};
    locate(bobber,end);
    thread.scale.z=p.z+.31*dip+2.18*pole.scale.z*cos(dip)-3.91*cast*sin(dip)-end.z;
    locate(thread,end);
    const {p:q,angle,stride,walking,d}=shoulder;
    porter(d>0?q:null,angle,stride,walking,grip);
    fish.scale.setScalar(grip);
    locate(fish,{x:q.x+.338*sin(angle),y:q.y-.338*cos(angle),z:1.302+.024*sin(7.03*stride)**2},angle);
 };
}
export function harbour(mesh,actor){
 const k=kit();quay(k);k.finish(lit(mesh));
 const move=[launch(mesh,0),launch(mesh,1),family(mesh),fisher(mesh,actor)];
 return (t,eye,day)=>{for(const f of move)f(t,eye,day);};
}
