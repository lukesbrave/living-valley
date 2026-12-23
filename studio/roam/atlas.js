// Small painted shop signs on the far view. Their positions come from the
// same perspective camera as the village, including on rotated phone views.
import {Vector3} from 'three';
import {shops,next} from './trade.js';
import {villages,smooth} from './county.js';
const drawings=[
 '<ellipse cx="15" cy="18" rx="13" ry="8" fill="#b66122"/><ellipse cx="15" cy="16.3" rx="12.8" ry="7" fill="#f5ae43"/><path d="M7 12q1 6 4 7m2-8q1 6 4 7m2-7q1 5 4 6" stroke="#fff1af" stroke-width="2.6"/>',
 '<path d="M6 12v13h19V12" fill="#865035"/><path d="M8 13v7h15v-7" fill="#4f422c"/><path d="M5 6h21l3 8H2Z" fill="#bd383a"/><path d="M10 6H7l-2 8h4zm4 0h3v8h-3zm7 0h3l2 8h-4z" fill="#fff2bd" stroke="none"/><path d="M6 21h19v3H6Z" fill="#d48f47"/><circle cx="10" cy="18" r="2" fill="#cd3824"/><circle cx="15" cy="18" r="2" fill="#9ab54d"/><circle cx="20" cy="18" r="2" fill="#ffcb3b"/>',
 '<path d="M9 19v6m11-6v6" stroke-width="3"/><path d="M6 18q-7-6 1-8 1-7 7-4 5-4 8 2 6-1 5 6 4 5-3 6-5 6-11 1-6 2-7-3" fill="#fffdf5"/><ellipse cx="22" cy="15" rx="5" ry="6" fill="#49362e"/><path d="m17 11-3 1m12-1 3 1" stroke-width="3"/><circle cx="21" cy="14" r=".92" fill="#ffffff" stroke="none"/>',
 '<rect x="3" y="18" width="24" height="7" rx="3" fill="#338989"/><rect x="5" y="12" width="23" height="6" rx="3" fill="#f6bd41"/><rect x="3" y="5" width="23" height="7" rx="3" fill="#b74742"/><path d="M10 6v5m3 2v4m-3 2v5" stroke="#fff1cb" stroke-width="2"/>',
 '<path d="m9 27 3-16h7l3 16z" fill="#fff5da"/><path d="m10 11 5-6 6 6" fill="#b85833"/><path d="M14 26v-5h3v5z" fill="#744133"/><path d="m6 3 18 18M6 21 24 3" stroke-width="4" stroke="#8c462e"/><path d="m6 3 18 18M6 21 24 3" stroke-width="1.6" stroke="#ffe598"/><circle cx="15" cy="12" r="2" fill="#744133"/>',
 '<path d="M16 27 8 9m8 18V4m0 23 7-18" stroke="#9e6322" stroke-width="2.1"/><path d="M15 20Q3 17 4 6q8 2 11 14M16 17Q10 7 16 2q6 5 0 15m1 3q2-11 10-14 1 11-10 14" fill="#eba829"/><path d="m7 10 4 6m5-11v7m9-2-4 6" stroke="#ffe59a" stroke-width="2"/><path d="M12 22h8" stroke="#b13e29" stroke-width="3"/>'
];
function motif(i){
 return '<svg aria-hidden="true" viewBox="0 0 31 30" fill="none" stroke="#583b25" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round">'+drawings[i]+'</svg>';
}
export function atlas(camera,tour){
 const host=document.querySelector('#atlas'),pt=new Vector3();
 const pass=document.querySelector('#manifest i');
 const markers=shops.map(s=>{
    const b=document.createElement('button');
    b.type='button';b.className='merchant';b.style.setProperty('--paint','#'+s.paint.toString(16).padStart(6,'0'));
    const title='Follow '+s.goods.toLowerCase()+' from '+s.name+' to '+shops[next(s.i)].name;
    b.title=title;b.setAttribute('aria-label',title);
    b.innerHTML=motif(s.i)+'<span>'+s.name+'</span>';
    b.onclick=()=>tour.dispatch(s.i);
    return b;
 });
 let last='';
 return ()=>{
    const current=document.querySelector('main').dataset.delivery;
    if(current&&current!==last){
       const shop=shops.find(s=>current.startsWith(s.goods));
       if(shop)pass.innerHTML=motif(shop.i);
       last=current;
    }
    const level=smooth(123,207,camera.position.z);
    if(level<=0||current){
       if(host.childElementCount)host.replaceChildren();
       return;
    }
    if(!host.childElementCount)host.append(...markers);
    camera.updateMatrixWorld();
    host.style.opacity=String(level);
    const drawn=[];
    for(const [i,v] of villages.entries()){
       const b=markers[i];
       pt.set(v.x,v.y,v.z+5).project(camera);
       const x=Math.round((1+pt.x)*innerWidth/2);
       const y=Math.round((1-pt.y)*innerHeight/2-Math.min(46,innerHeight*.052));
       const tight=innerWidth<640,edge=tight?49:64;
       const off=pt.z>1||x<edge-8||x>innerWidth-edge+8||y<24||y>innerHeight-88||
          drawn.some(p=>Math.abs(p.x-x)<(tight?99:124)&&Math.abs(p.y-y)<38);
       b.hidden=off;
       if(!off){
          b.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
          drawn.push({x,y});
       }
    }
 };
}
