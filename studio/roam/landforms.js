// Insets for two small watercourses, and land kept clear of random woods.
// The pool and its runnel have the same water level where they meet.
const {abs,sin,cos,max,min,hypot}=Math;
export const pools=[
 {x:-54,y:30,rx:9.8,ry:6.6,z:5.43,reach:21,rise:.74},
 {x:96,y:10,rx:8.4,ry:6.25,z:.63,reach:27,rise:-1.96}
];
export const till={x:-38,y:-68.6,w:16,h:9.6};
export const crops={x:97,y:-27,w:14,h:12};
export const orchard={x:-55,y:77,w:14,h:10};
export const meadow={x:9,y:116,w:11,h:8};
export const plots=[till,crops,orchard,meadow];
export const bank=(p,a)=>1+.082*sin(3*a+.3)+.044*cos(5*a)+.031*sin(7*a-.17);
export const streamY=(p,x)=>p.y+.34*(p===pools[0]?1:-1)+1.43*sin(.44*(x-p.x))+.7*sin(.91*(x-p.x));
export function streamZ(p,x){
 const t=max(0,min(1,(p.x-x-p.rx)/(p.reach-p.rx)));
 return p.z+p.rise*t*t*(3-2*t);
}
export function wetland(x,y){
 for(const p of pools){
    const u=x-p.x,v=y-p.y;
    if(abs(v)>13||u>16||u< -p.reach-5)continue;
    const a=u/p.rx,b=v/p.ry;
    const pond=(hypot(a,b)-bank(p,Math.atan2(b,a)))*p.ry;
    const stream=hypot(max(0,-u-p.reach,u),y-streamY(p,x))-1.08-.17*sin(x*1.6);
    return {edge:min(pond,stream),z:pond<=stream?p.z:streamZ(p,x)};
 }
}
export function preserve(x,y){
 if(plots.some(p=>abs(x-p.x)<p.w+2.7&&abs(y-p.y)<p.h+2.7))return true;
 return wetland(x,y)?.edge<3.2;
}
export function earth(x,y,z){
 const w=wetland(x,y);if(!w||w.edge>=3.7)return z;
 const r=max(0,w.edge-.76)/2.94;
 const bank=w.z+max(-.82,min(.32,w.edge*.43));
 return bank+(z-bank)*r*r*(3-2*r);
}
export const pier=p=>({x:p.x-3.6,y:p.y-5.96,z:p.z+.435});
export function onPier(x,y){
 const d=pier(pools[0]);
 return Math.abs(x-d.x)<.91&&Math.abs(y-d.y)<2.19;
}
