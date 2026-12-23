// The camera pulls back downriver from the tarn, then crosses the bay
// and turns out to sea. All positions share the valley's one Z-up lens.
import {CatmullRomCurve3,Vector3} from 'three';
import {smooth} from './county.js';
const shots=[
 [0,52.8,255,42,46,.56,-.38],
 [4,55,245,36,55,.48,-.17],
 [8,62.2,209,16.65,34,.34,.32],
 [11,61,193,13,53,.42,.51],
 [15,69,144,7,99,.66,.32],
 [20,64,40,1,139,.86,.21],
 [25,49,-58,1,145,.86,-.23],
 [30,32,-148,0,118,.82,-.09],
 [34,42,-176,0,88,.73,.22],
 [38,85,-181,1,61,.56,.28],
 [41,97.7,-184.2,2.1,41,.52,.42],
 [44,98,-185,2.1,42,.51,.55],
 [49,97,-191,1,46,.68,2.15],
 [52,91,-227,1.6,26,.24,2.96],
 [54,91,-227,1.6,26,.24,2.96]
];
const curve=k=>new CatmullRomCurve3(shots.map(s=>new Vector3(s[k],s[k+1],s[k+2])),false,'catmullrom',.45);
const centre=curve(1),lens=curve(4);
export function downstream(t){
 let i=1;
 while(i<shots.length-1&&shots[i][0]<t)i++;
 const a=shots[i-1][0],b=shots[i][0],v=Math.min(1,Math.max(0,(t-a)/(b-a)));
 // Match velocity at the knots so the river stays in motion throughout.
 const left=i===1?0:2*(b-a)/(b-shots[i-2][0]);
 const right=i===shots.length-1?0:2*(b-a)/(shots[i+1][0]-a);
 const f=(i-1+smooth(0,1,v)+v*(1-v)*(left*(1-v)-right*v))/(shots.length-1);
 const {x,y,z}=centre.getPoint(f),l=lens.getPoint(f);
 return {x,y,z,d:l.x,pitch:l.y,yaw:l.z};
}
