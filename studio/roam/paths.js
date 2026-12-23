import {wetland,onPier,meadow,orchard,till,crops} from './landforms.js';
import {shops} from './trade.js';
// Walking and road navigation in Blender's Z-up coordinates.
import {onQuay,harbourBlocks} from './quay.js';
import {villages,river,channel,shoreline,deck,crossings,closest} from './county.js';
import {doors,directions,places,edges,at,posts,boxes} from './lanes.js';
export {doors};
const {sin,cos,abs,hypot,min,max,round,ceil,PI,floor}=Math;
const clamp=(x,a,b)=>max(a,min(b,x));
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
export const eye=1.38;
export const bounds={west:-179,east:182,south:-193,north:267};
const {west,east,south,north}=bounds;
export function footpaths(homes,trees){
 const radius=.23;
 // Index obstacles once. A step only examines its own four-metre cell.
 const cells=new Map(),empty=[];
 const key=(x,y)=>floor(x/4)+256*floor(y/4);
 function add(p,r){
    for(let j=floor((p.y-r)/4);j<=floor((p.y+r)/4);j++)
    for(let i=floor((p.x-r)/4);i<=floor((p.x+r)/4);i++){
       const k=i+256*j;
       if(!cells.has(k))cells.set(k,[]);
       cells.get(k).push(p);
    }
 }
 function box(p,angle,w,d){
    add({x:p.x,y:p.y,c:cos(angle),s:sin(angle),w:w+radius,h:d+radius},hypot(w+radius,d+radius));
 }
 homes.forEach((home,index)=>{
    const i=home.type??index;
    const w=[7.65,7.16,8.45,7.5][i],d=[5.36,5.97,5.1,5.85][i];
    const e=doors[i],a=home.a;
    const place=(x,y,width,depth)=>box(home.front(x,y),a,width/2,depth/2);
    place(0,0,w+.56,d+.63);
    place(e,-d/2-.69,2.25,2.05);
    if(i%2)place(w*.49,.514,3.73,6.01);
    place(-5.18,-1.7,.13,9.18);place(5.32,-1.7,.13,9.18);
    for(const [l,r] of [[-5.23,e-.78],[e+.78,5.37]])place((l+r)/2,-6.28,r-l,i%2?.42:.19);
    box(home.front(e-.81+.68*cos(.91),-6.28-.68*sin(.91)),a-.91,.71,.064);
 });
 for(const t of trees)add(t,t.r);
 for(const b of harbourBlocks)box(b,0,b.w*.5,b.d*.5);
 for(const s of shops){
    box(s,s.a,1.76,1.0);
    if(s.i===1)for(const j of [-1,1])box(at(s,j*3.54,1.62),s.a,1.36,1.07);
    if(s.i===5){
       box(at(s,0,2.79),s.a,2.78,1.47);
       box(at(s,8.79,-.27),s.a,4.97,.08);
    }
 }
 for(const [i,p] of posts.entries()){
    add({...p,r:.39},.39);
    add({...boxes[i],r:.56},.56);
 }
 box(at(shops[0],2.61,-.59),shops[0].a,.48,.43);
 for(let i=0;i<5;i++)box({x:meadow.x+(i-2)*1.84,y:meadow.y+.23*(i-2)**2},0,.56,.53);
 box({x:orchard.x+5.51,y:orchard.y-9},0,1.99,.52);
 box({x:orchard.x-6.3,y:orchard.y-10},0,8.04,.26);
 for(let j=0;j<3;j++)for(let i=0;i<5;i++)add({x:orchard.x-10.5+i*5.36,y:orchard.y-5.5+j*6,r:.86},.86);
 for(const x of [till.x-9.81,till.x+7.91])box({x,y:till.y+9.74},0,6.49,.26);
 box({x:crops.x-1,y:crops.y+12.45},0,13.71,.25);

 for(const {hero,well} of places.slice(1)){
    const kind=villages[hero.i].landmark;
    add({...well,r:1.92},1.92);
    if(kind==='mill')add({...hero,r:3.92},3.92);
    else if(kind==='keep')box(at(hero,0,-.8),hero.a,7.5,5.3);
    else box(at(hero,0,1.22),hero.a,3.55,6.91);
 }
 for(const b of crossings)for(const s of [-1,1]){
    box({x:b.x,y:b.y+s*2.18},0,b.w,.33);
    for(const t of [-1,1])box({x:b.x+t*(b.w-1),y:b.y+s*2.18},0,.49,.49);
 }
 function bank(x,y){
    if(onQuay(x,y))return false;
    if(y<shoreline(x)+.46)return true;
    if(!onPier(x,y)&&wetland(x,y)?.edge<.36)return true;
    if(x< -20||x>118||deck(x,y)||y>266)return false;
    return abs(x-river(y))<channel(y)+1.3;
 }
 function clear(x,y){
    if(x<west||x>east||y<south||y>north||bank(x,y))return false;
    for(const b of cells.get(key(x,y))||empty){
       const u=x-b.x,v=y-b.y;
       if(b.r?u*u+v*v<b.r*b.r:abs(u*b.c+v*b.s)<b.w&&abs(v*b.c-u*b.s)<b.h)return false;
    }
    return true;
 }
 function push(point){
    for(const b of cells.get(key(point.x,point.y))||empty){
       const x=point.x-b.x,y=point.y-b.y;
       if(b.r){
          if(abs(x)>b.r||abs(y)>b.r)continue;
          const length=hypot(x,y);
          if(length<b.r){
             point.x=b.x+(length?x/length:1)*(b.r+.002);
             point.y=b.y+(length?y/length:0)*(b.r+.002);
          }
          continue;
       }
       const u=x*b.c+y*b.s,v=y*b.c-x*b.s;
       const dx=b.w-abs(u),dy=b.h-abs(v);
       if(dx<=0||dy<=0)continue;
       if(dx<dy){
          const shift=(dx+.001)*(u<0?-1:1);point.x+=b.c*shift;point.y+=b.s*shift;
       }else{
          const shift=(dy+.001)*(v<0?-1:1);point.x-=b.s*shift;point.y+=b.c*shift;
       }
    }
 }
 function safe(x,y,margin=.08){
    x=clamp(x,west+.2,east-.2);y=clamp(y,south+.2,north-.2);
    if(y<=shoreline(x)+.5&&!onQuay(x,y)){
       if(x>83&&x<109&&y< -183){x=clamp(x,91.9,101.5);y=-191.43;}
       else y=shoreline(x)+.91;
    }
    if(bank(x,y)&&!wetland(x,y)){
       const b=crossings.find(b=>abs(b.y-y)<5);
       if(b){x=b.x;y=b.y;}
       else x=river(y)+(x<river(y)?-1:1)*(channel(y)+2);
    }
    for(let i=0;i<110;i++){
       const r=.13*i,n=1+i*6;
       for(let j=0;j<n;j++){
          const a=j*2*PI/n,u=x+r*cos(a),v=y+r*sin(a);
          if(clear(u,v)&&clear(u+margin,v)&&clear(u-margin,v)&&clear(u,v+margin)&&clear(u,v-margin))return {x:u,y:v};
       }
    }
    const v=villages[closest(x,y)];return {x:v.x,y:v.y};
 }
 function move(p,dx,dy){
    const n=max(1,ceil(hypot(dx,dy)/.085));
    for(let i=0;i<n;i++){
       const x=p.x,y=p.y;
       p.x=clamp(x+dx/n,west,east);p.y=clamp(y+dy/n,south,north);
       push(p);push(p);
       if(!clear(p.x,p.y)){p.x=x;p.y=y;}
    }
 }
 function direct(a,b){
    const n=ceil(distance(a,b)/.073);
    for(let i=1;i<n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
 }
 // Solve only the local detour around a building, hedge or gate. A
 // fine grid for the entire valley would stall the first tap.
 function route(p,x,y){
    const end=safe(x,y,.13);
    if(direct(p,end))return [end];
    const step=distance(p,end)<36?.14:.28,pad=12;
    const X=floor(min(p.x,end.x))-pad,Y=floor(min(p.y,end.y))-pad;
    const n=ceil((abs(p.x-end.x)+2*pad)/step)+1,m=ceil((abs(p.y-end.y)+2*pad)/step)+1;
    if(n*m>370000)return [];
    const point=k=>({x:X+k%n*step,y:Y+floor(k/n)*step});
    const index=q=>round((q.y-Y)/step)*n+round((q.x-X)/step);
    function nearest(q){
       const base=index(q);
       for(let r=0;r<6;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          const k=base+i+j*n,t=point(k);
          if(clear(t.x,t.y)&&direct(q,t))return k;
       }
       return -1;
    }
    const start=nearest(p),goal=nearest(end);
    if(start<0||goal<0)return [];
    const via=new Int32Array(n*m).fill(-1),queue=new Int32Array(n*m);
    via[start]=start;queue[0]=start;
    let read=0,write=1;
    while(read<write&&via[goal]===-1){
       const k=queue[read++];
       for(const off of [1,-1,n,-n]){
          const b=k+off;
          if(via[b]!==-1||abs(k%n-b%n)>1)continue;
          const t=point(b);
          if(!clear(t.x,t.y)){via[b]=-2;continue;}
          if(!direct(point(k),t))continue;via[b]=k;queue[write++]=b;
       }
    }
    if(via[goal]<0)return [];
    const back=[end];
    for(let i=goal;i!==start;i=via[i])back.push(point(i));
    back.push(point(start));
    const result=[];
    let from=p;
    while(back.length){
       const first=back.findIndex(q=>direct(from,q));
       if(first<0)return [];
       from=back[first];result.push(from);back.length=first;
    }
    return result;
 }
 function journey(feet,to){
    // Join the closest stretch, travelling in whichever direction has
    // the shorter remaining walk. This also works halfway across a bridge.
    let best=Infinity,start;
    for(const e of edges){
       const tail=directions(e.to,to),cost=tail.reduce((n,t)=>n+t.length,0);
       let rest=0;
       for(let i=e.points.length-1;i>=0;i--){
          const p=e.points[i],d=distance(p,feet);
          const score=d*5+cost+rest;
          if(score<best){best=score;start={e,i,p,tail};}
          if(i)rest+=distance(p,e.points[i-1]);
       }
    }
    const {e,i,p,tail}=start;
    const approach=route(feet,p.x,p.y);
    if(!approach.length)return [];
    const samples=e.points.slice(i+1).concat(...tail.map(t=>t.points.slice(1)));
    for(let k=0;k<samples.length;k++){
       const ref=samples[k],prev=approach.at(-1);
       // Take the gravel shoulder. Merge into the squares gradually and
       // keep to the inside of the bridge parapets when the lane narrows.
       const a=samples[max(0,k-3)],b=samples[min(samples.length-1,k+3)];
       const arm=min(1,k/9,(samples.length-k-1)/10,...villages.map(v=>clamp((distance(ref,v)-3.4)/7,0,1)));
       const r=arm*(deck(ref.x,ref.y)?1.32:1.84)/max(.1,distance(a,b));
       const edge={x:ref.x+(b.y-a.y)*r,y:ref.y-(b.x-a.x)*r};
       const q=clear(edge.x,edge.y)&&direct(prev,edge)?edge:ref;
       if(!clear(q.x,q.y))continue;
       if(!direct(prev,q)){
          const bypass=route(prev,q.x,q.y);
          if(!bypass.length)return [];
          approach.push(...bypass);
       }else approach.push(q);
    }
    const end=villages[to];
    if(distance(approach.at(-1),end)>.03)approach.push(...route(approach.at(-1),end.x,end.y));
    return approach;
 }
 return {safe,move,route,clear,journey};
}
