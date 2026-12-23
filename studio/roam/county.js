import {onQuay} from './quay.js';
import {earth,pools,onPier,pier} from './landforms.js';
// World coordinates stay in the same Z-up metres as the original green.
const {abs,sin,cos,min,max,hypot,floor}=Math;
export const villages=[
 {x:0,y:0,z:0,name:'The Green'},
 {x:-123,y:54,z:9,name:'Bellwick',landmark:'spire',angle:-.45},
 {x:-16,y:143,z:14,name:'Highcombe',landmark:'keep',angle:.17},
 {x:129,y:69,z:7,name:'Eastmere',landmark:'mill',angle:.51},
 {x:-89,y:-75,z:5,name:'Stanton',landmark:'mill',angle:.76},
 {x:95,y:-76,z:4,name:'Alderford',landmark:'tower',angle:-.25}
];
export const smooth=(a,b,x)=>{
 const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t);
};
export const mix=(a,b,t)=>a+(b-a)*t;
export function sequence(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
}
const random=sequence(985);
const table=Float32Array.from({length:65536},random);
function noise(x,y){
 const i=floor(x),j=floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 const a=(j&255)<<8,b=((j+1)&255)<<8,c=i&255,d=(i+1)&255;
 return mix(mix(table[a+c],table[a+d],u),mix(table[b+c],table[b+d],u),v);
}
export const river=y=>55+13*sin(.045*y+.3)+5.5*sin(.088*y+.65)+.047*y;
export const width=y=>6.55+1.22*sin(.066*y)+.8*sin(.11*y)+7*(1-smooth(0,27,abs(y-75)))+10*(1-smooth(0,23,abs(y+204)));
// Low fells, rocky ridges and high summits are part of the terrain mesh.
// One height function also grounds the architecture, roads and foliage.
export function pastureHeight(x,y){
 const r=hypot(x,y);
 if(r<30||abs(x)<3.5&&abs(y)<51)return -.022;
 const v=abs(x-river(y))-width(y);
 let h=2.4+6.1*noise(x/67,y/67)+1.65*sin(.042*x+.024*y)+1.44*sin(.071*y-.035*x)+1.75*noise(x/26,y/26);
 // Ease up the two approach roads on long, gentle grades.
 h*=smooth(0,36,hypot(max(0,abs(x)-4.5),max(0,abs(y)-51)));
 h*=smooth(29,57,r);
 h=mix(-3.6,mix(.33,h,smooth(2,29,v)),smooth(-3,2,v));
 const range=r+24*sin(x*.036+y*.015)+18*cos(y*.037-x*.012);
 if(range>172){
    const t=smooth(173,394,range);
    const ridge=(u,w)=>1-abs(2*noise(u,w)-1);
    const ridges=ridge(x*.011+3,y*.012+9)*.52+ridge(x*.027,y*.03)*.26+
       ridge(x*.074,y*.068)*.14+ridge(x*.163,y*.134)*.08;
    const peaks=45+83*noise(x/128+3.1,y/131)+36*noise(x/70,y/76+2.5);
    const lift=t*(.47+ridges*ridges*.64)*peaks;
    h+=lift+smooth(180,247,range)*7*noise(x/19,y/22);
 }
 // Village plots and their thresholds share a level foundation, including
 // the two towns closest to the river and the high edge of the valley.
 for(const p of villages){
    if(!p.landmark||abs(p.x-x)>65||abs(p.y-y)>65)continue;
    const w=(1-smooth(31,65,hypot(x-p.x,y-p.y)))*smooth(2.6,9,v);
    h=mix(h,p.z,w);
 }
 for(const span of crossings){
    if(abs(y-span.y)>38)continue;
    const distance=hypot(max(0,abs(x-span.x)-span.w),max(0,abs(y-span.y)-2.5)*(span.y===-74?1.71:1.06));
    const run=span.y===117&&x<span.x?31.2:21;
    const w=(1-smooth(.7,run,distance))*smooth(.55,2.5,v);
    h=mix(h,.56,w);
 }
 return earth(x,y,h-.022);
}
// Water falls from a high tarn through three rock lips. The same profiles
// carve the bed, locate the spray and set the height of the surface mesh.
export const seaLevel=-1.33;
export const cascades=[[183,9,2.1],[209,14,2.46],[238,17,2.9]];
export function waterLevel(y){
 if(y<151)return seaLevel;
 let z=seaLevel+3.12*smooth(151,249,y);
 for(const [lip,drop,run] of cascades)z+=drop*smooth(lip-run*.5,lip+run*.5,y);
 return z;
}
const harbour=x=>1-smooth(20,33,abs(x-100));
export function shoreline(x){
 const coast=-176+9.5*sin(x*.035)+4.6*cos(x*.084)+1.67*sin(x*.222+.8);
 return mix(coast,-178,harbour(x));
}
export function channel(y){
 if(y< -137)return width(y)+18*smooth(-137,-181,y);
 if(y<151)return width(y);
 const tarn=9.85*(1-smooth(1,12,abs(y-255)));
 let w=3.7+.72*cos(y*.3)+tarn;
 for(const [lip] of cascades)w+=2.46*(1-smooth(0,7.2,abs(y-lip+5)));
 return mix(width(y),w,smooth(151,176,y));
}
export function height(x,y){
 const h=pastureHeight(x,y);
 if(y<-121){
    const dist=y-shoreline(x),quay=harbour(x);
    if(dist< -10)return seaLevel-6;
    const edge=abs(x-river(y))-channel(y);
    // Low headlands and pale sandy coves replace the southern mountain wall.
    const inland=mix(Math.min(h,9),h,smooth(0,55,dist));
    const slope=seaLevel+mix(.223,.43,noise(x/31,y/12))*dist;
    let sand=mix(slope,inland,smooth(2,28,dist));
    sand=mix(sand,mix(-4.5,.358,smooth(-1,0,dist)),quay*(1-smooth(-159,-140,y)));
    const bed=mix(-4.15,sand,smooth(-2.4,1.7,edge));
    return mix(h,bed,max(smooth(-121,-153,y),1-smooth(7,27,dist)));
 }
 // Keep the main channel open where the eastern pond's runnel joins it.
 if(y>2&&y<20&&x>60&&x<83){
    const depth=1-smooth(3.7,6.45,abs(x-river(y)));
    return min(h,mix(h,seaLevel-1.23,depth*smooth(2,7,y)*smooth(20,15,y)));
 }
 if(y<144||y>327||x< -31||x>177)return h;
 const edge=abs(x-river(y))-channel(y),u=y-255;
 const reach=max(edge,(u-10)*1.73);
 // Let the cliff faces taper back into rolling slopes. The upper
 // edges of the gullies wind up the hillside, well clear of the water.
 let level=waterLevel(y);
 if(reach>2.6){
    let grade=seaLevel+3.12*smooth(151,249,y);
    const bend=4.6*sin(x*.31)+2.4*cos(x*.69);
    for(const [lip,drop] of cascades)grade+=drop*smooth(lip-13,lip+14,y+bend);
    level=mix(level,grade,smooth(2.6,15.8,reach));
 }
 const slope=1.25+.27*sin(x*.61+y*.47)+.47*noise(x*.78,y*.63);
 const ravine=mix(-2.64,slope,smooth(-1.76,1.55,reach));
 const walls=(4+18*noise(x*.061,y*.059)+3.37*noise(x*.22,y*.21))*smooth(1.35,23,reach);
 const peaks=48*smooth(9,36,u)*(1.+.45*sin(x*.157+1.7)+.21*sin(x*.421))*(.63+.59*noise(x*.052,y*.053));
 const bank=level+ravine+walls+peaks;
 const extent=1-smooth(19,72,reach);
 return mix(h,bank,extent*smooth(144,165,y));
}

export const bridges=[-74,22,117];
export const crossings=bridges.map(y=>({x:river(y),y,w:width(y)+4.4}));
export function deck(x,y){
 return crossings.find(b=>abs(y-b.y)<2.34&&abs(x-b.x)<=b.w);
}
export function ground(x,y){
 if(onQuay(x,y))return .42;
 if(onPier(x,y))return pier(pools[0]).z;
 return deck(x,y)?.56:height(x,y)+.022;
}
export function closest(x,y){
 let which=0,d=Infinity;
 villages.forEach((v,i)=>{const r=hypot(v.x-x,v.y-y);if(r<d){d=r;which=i;}});
 return which;
}
// The two junctions pick up the ends of the winding Blender lane.
const n=[1.55*sin(.29*47+.26),47],s=[1.55*sin(.29*-39+.26),-39];
const [a,b,c]=bridges.map(y=>[river(y),y]);
export const routes=[
 [s,[-3,-48],[-23,-56],[-47,-54],[-72,-66],[-89,-75],[-120,-75],[-140,-94],[-166,-128],[-222,-150]],
 [s,[10,-51],[a[0]-14,-74],a,[a[0]+17,-74],[95,-76],[131,-95],[167,-91],[192,-119],[244,-134]],
 [[-89,-75],[-112,-47],[-107,-20],[-136,17],[-123,54],[-139,80],[-175,96],[-201,121],[-256,116]],
 [n,[-12,52],[-39,40],[-65,51],[-91,44],[-123,54]],
 [n,[4,64],[-13,83],[-8,109],[-16,143],[-9,164],[-26,184],[-35,225]],
 [n,[22,44],[37,28],[b[0]-15,22],b,[b[0]+15,22],[108,29],[129,69],[164,80],[182,112],[234,121]],
 [[-123,54],[-105,78],[-80,84],[-66,112],[-42,121],[-16,143],[10,139],[c[0]-17,117],c,[c[0]+16,117],[100,111],[129,69]],
 [[129,69],[146,45],[140,12],[116,-17],[118,-47],[95,-76],[90,-115],[105,-143],[95,-192]],
 [[-89,-75],[-72,-104],[-36,-122],[-24,-161],[-46,-205]]
];
