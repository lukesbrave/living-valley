import {readFileSync} from 'node:fs';
import {footpaths} from './paths.js';
import {lots,at} from './lanes.js';
import {landscape} from './valley.js';
import {countryside} from './fields.js';

const file=readFileSync(new URL('../../docs/miniatures.js',import.meta.url),'utf8');
const meta=JSON.parse(file.split('\n')[0].slice('window.foldModels='.length,-1));
const {sin,cos}=Math;
const homes=meta.plots.map(([x,y,a],i)=>({x,y,a,height:[8.68,9.185,7.955,9.395][i],
   front:(u,v)=>({x:x+u*cos(a)-v*sin(a),y:y+u*sin(a)+v*cos(a)}),clock:{value:0}}));
homes.forEach((h,i)=>Object.assign(h,{type:i,i:0,z:0}));
for(const p of lots)homes.push({...p,height:9.38,front:(x,y)=>at(p,x,y),clock:{value:1}});
// Use the actual generated forest and fences for path checks without a GPU.
const noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.matchMedia=()=>({matches:false});
const mesh=()=>({material:{defaultAttributeValues:{}},position:{set:noop},rotation:{},scale:{setScalar:noop}});
const model={...meta,batches:{get:()=>({geo:null})}};
const flora=landscape(model,mesh,homes,{image:document.createElement()});
countryside(mesh,flora);
const trees=flora.trees;
const paths=footpaths(homes,trees);
export {paths,homes,trees,noop};
