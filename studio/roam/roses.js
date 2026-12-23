// Retain the planting positions and stems from Blender. The bevel-free
// export uses eight corners per bud. Use the local axes of those corners
// for a folded leaf or a small cup of five petals at close range.
export function train(part){
 const {name,xyz,idx,dye}=part;
 if(!['Window box','Climbing rose'].includes(name)||idx.length*2!==xyz.length*3)return part;
 const leaves=dye[1]>dye[0]&&name==='Climbing rose';
 if(!leaves&&dye[0]<168)return part;
 const points=[],colour=[],tri=[];
 for(let k=0;k<xyz.length;k+=24){
    const j=k/3*4;
    const centre=[0,1,2].map(i=>(xyz[k+i]+xyz[k+18+i])*.5);
    const axis=n=>[0,1,2].map(i=>(xyz[k+i+3*n]-xyz[k+i])*.5);
    const u=axis(1),v=axis(3),w=axis(4);
    function vertex(x,y,z,m){
       for(let i=0;i<3;i++){
          points.push(centre[i]+x*u[i]+y*v[i]+z*w[i]);
          colour.push(Math.min(255,dye[j+i]*m));
       }
       colour.push(0);
       return points.length/3-1;
    }
    if(leaves){
       for(let i=0;i<2;i++){
          const a=i?1.09:-.152,r=i?.72:1.;
          function leaf(x,z,lift,m){
             return vertex((x*Math.cos(a)-z*Math.sin(a))*r+i*.69,lift-i*.68,(x*Math.sin(a)+z*Math.cos(a))*r+i*.47,m);
          }
          const base=leaf(0,0,-1.,1.);
          for(let q=0;q<=8;q++){
             const angle=q*Math.PI/4;
             const n=leaf(.91*Math.sin(angle),Math.cos(angle)*1.24,-.2,.91+.22*Math.cos(angle));
             if(q)tri.push(base,n-1,n);
          }
       }
    }else{
       const core=vertex(0,-1.14,.12,.72);
       for(let t=0;t<5;t++){
          const a=t*Math.PI*.4+.19*k;
          const rim=(offset,r,m)=>vertex(Math.sin(a+offset)*r,-.83-.31*r,Math.cos(a+offset)*r,m);
          const a1=rim(-.67,.81,.94),a2=rim(-.28,1.37,1.16),a3=rim(.28,1.37,1.26),a4=rim(.67,.81,1.);
          tri.push(core,a1,a2,core,a2,a3,core,a3,a4);
          const b=vertex(0,.67,0,.69);tri.push(b,a2,a1,b,a3,a2,b,a4,a3);
       }
    }
 }
 return {...part,xyz:Int16Array.from(points),dye:Uint8Array.from(colour),idx:Uint16Array.from(tri)};
}
