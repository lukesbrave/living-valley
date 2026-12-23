import * as T from 'three';
import {posts,directions} from './lanes.js';
import {villages} from './county.js';

// Route choices live on timber fingerposts instead of a fixed overlay.
export function fingerposts(scene,mesh){
 const signs=[];
 function timber(post,z,w,d,h,paint){
    const shape=new T.BoxGeometry(w,d,h);
    const dye=[];
    for(let i=0;i<shape.attributes.position.count;i++)dye.push(paint>>16,paint>>8&255,paint&255,0);
    shape.setAttribute('dye',new T.Uint8BufferAttribute(dye,4,true));
    const body=mesh(shape);
    body.position.set(post.x,post.y,post.z+z);
    body.rotation.z=post.a;body.updateMatrix();
    return body;
 }
 const names=['The Green','Bellwick','Highcombe','Eastmere','Stanton','Alderford'];
 const links=[[1,2,3,4,5],[2,0,4],[1,3,0],[2,0,5],[1,0,5],[4,0,3]];
 const plane=new T.PlaneGeometry(2.18,.365);
 for(const [i,p] of posts.entries()){
    const list=links[i],top=1.39+list.length*.435;
    timber(p,top/2,.142,.115,top+.17,0x755331);
    timber(p,.216,.314,.31,.46,0x9b8a64);
    timber(p,top+.08,.234,.238,.121,0x966a39);
    timber(p,top+.164,.146,.146,.084,0xd39f41);
    for(const [index,to] of list.entries()){
       const path=directions(i,to),aim=path[0].points[13],v=villages[i];
       const right=(aim.x-v.x)*Math.cos(p.a)+(aim.y-v.y)*Math.sin(p.a)>0;
       const z=top-.279-index*.435;
       const board=timber(p,z,2.26,.161,.411,0x533924);
       for(const side of [1,-1]){
          const canvas=document.createElement('canvas');
          canvas.width=512;canvas.height=86;
          const ctx=canvas.getContext('2d');
          ctx.fillStyle='#f6e8bc';ctx.fillRect(0,0,512,86);
          ctx.strokeStyle='#887046';ctx.lineWidth=2;ctx.strokeRect(6,6,500,74);
          ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.font='bold 51px Georgia,serif';ctx.fillStyle='#243a30';
          ctx.fillText(names[to],256,45,344);
          const dir=side*(right?1:-1);
          ctx.save();ctx.translate(256+dir*205,43);ctx.scale(dir,1);
          ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(-1,-18);ctx.lineTo(-1,-5);ctx.lineTo(-25,-5);
          ctx.lineTo(-25,5);ctx.lineTo(-1,5);ctx.lineTo(-1,18);ctx.closePath();ctx.fill();ctx.restore();
          ctx.fillStyle='#947044';ctx.beginPath();ctx.arc(256-dir*207,43,6,0,2*Math.PI);ctx.fill();
          const map=new T.CanvasTexture(canvas);map.anisotropy=4;
          const face=new T.Mesh(plane,new T.MeshBasicMaterial({map,color:new T.Color(.54,.51,.476)}));
          face.rotation.order='ZXY';face.rotation.z=p.a+(side===1?0:Math.PI);face.rotation.x=Math.PI*.5;
          face.position.copy(board.position);
          face.position.x+=side*.088*Math.sin(p.a);face.position.y-=side*.088*Math.cos(p.a);
          face.userData.to=to;
          scene.add(face);signs.push(face);
       }
    }
 }
 return signs;
}
