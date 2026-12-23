// Place the existing Blender joinery against the rear elevation. This runs
// identically when baking the light field and when assembling the live mesh.
// The plots, openings and porch offset are in studio/cottages.py.
module.exports=function rear(id,plot,name,timing,xyz,scale){
 const [x0,y0,a]=plot,c=Math.cos(a),s=Math.sin(a);
 const [first,second,door,depth]=[[-2.44,-.54,1.71,5.36],[.43,2.39,-1.57,5.97],
    [-2.64,2.56,.1,5.1],[-2.24,2.83,1.04,5.85]][id];
 const wing=id%2;
 const [start,,pivot,lift]=timing;
 const plans=[];
 if(name==='Entrance'||name==='Oak door'||name==='Geraniums'){
    plans.push([door,wing?-.67:0,.88,-(1.33*.29+.835),name==='Entrance'?.21:name==='Oak door'?.247:.321]);
 }else if(name==='Stone reveals'||name==='Window box'){
    const box=name==='Window box',t=start-(box?.8385:.693);
    if(Math.abs(t)<.0001)plans.push([first,wing?-2.31:-2.26,id===2?.76:.87,0,box?.326:.195]);
    else if(Math.abs(t-(box?.02585:.053185))<.0001){
       plans.push([second,wing?1.02:2.26,id===2?.76:.87,0,box?.361:.221]);
       if(wing)plans.push([second,id===1?3.51:3.675,.92,3.234-depth/2,box?.903:.846]);
    }
 }else if(name==='Climbing rose'){
    if(!wing||start<.86)plans.push([0,0,1,0,.29]);
 }
 return plans.map(([from,to,stretch,project,at])=>{
    const vertices=new Int16Array(xyz.length);
    for(let j=0;j<xyz.length;j+=3){
       const dx=xyz[j]/scale-x0,dy=xyz[j+1]/scale-y0;
       const x=(dx*c+dy*s-from)*stretch+to;
       const y=dx*s-dy*c+project;
       vertices[j]=Math.round(scale*(x0+x*c-y*s));
       vertices[j+1]=Math.round(scale*(y0+x*s+y*c));
       vertices[j+2]=xyz[j+2];
    }
    return {xyz:vertices,timing:[at,.085,pivot,lift]};
 });
};
