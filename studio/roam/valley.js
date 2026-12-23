import {atmosphere} from './atmosphere.js';
import {loadingBay} from './trade.js';
import {nearLane,roads,doors} from './lanes.js';
import {height,ground,deck,villages} from './county.js';
import {space} from './materials.js';
import * as T from 'three';

export function landscape(model,mesh,homes,contact){
 const ctx=contact.image.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024);
 ctx.setTransform(16,0,0,-16,512,512);
 let seed=805,level=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const range=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
 const {cos,sin,PI}=Math,tau=2*PI;
 function stain(x,y,r,power){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(0,0,0,'+power+')');g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 for(const home of homes){
    for(let j=-4;j<=4;j++)for(const side of [-1,1]){
       const p=home.front(j,side*2.55);stain(p.x,p.y,1.6,.30);
    }
 }
 const ico=new T.IcosahedronGeometry(1,0).attributes.position.array;
 const medium=new T.IcosahedronGeometry(1,1).attributes.position.array;
 const soft=new T.IcosahedronGeometry(1,2).attributes.position.array;
 // A shared palette and a few hand-shaped clumps give each tree its own silhouette.
 const tone=h=>[h>>16&255,h>>8&255,h&255];
 const palettes={
   gold:[0xcf781c,0xec9f22,0xf9bd38,0xffce4a,0xe5961c],
   green:[0x456426,0x62812b,0x848f39,0x617624,0x869636],
   amber:[0xb6401d,0xe06d2a,0xe3511d,0xf08739,0xd14d1b],
   poplar:[0x294c26,0x4b7427,0x365d2a,0x618830,0x44652a]
 };
 function batch(style,cast=true){
   const coords=[],colors=[],growth=[];
   function vert(x,y,z,h,l=1,nx=0,ny=0,nz=1){
      coords.push(x,y,z+level);
      colors.push(Math.min(255,(h>>16&255)*l),Math.min(255,(h>>8&255)*l),Math.min(255,(h&255)*l),0);
      if(style==='FOLIAGE')growth.push(nx,ny,nz,Math.min(1,z*.43));
   }
   function blob(x,y,z,w,d,h,color,l=1,rough=.065){
      const a=range(0,6.28);
      const buf=w>10?soft:w>.184?medium:ico;
      for(let j=0;j<buf.length;j+=3){
         const vx=buf[j],vy=buf[j+1],vz=buf[j+2];
         const nx=vx*cos(a)-vy*sin(a),ny=vx*sin(a)+vy*cos(a);
         const f=1.+rough*sin(nx*52+ny*38+vz*65+a);
         vert(x+nx*w*f,y+ny*d*f,z+vz*h*f,color,l*(.95+vz*.115),nx,ny,vz);
      }
   }
   function sprig(x,y,z,w,h,color,drift=0){
      const theta=range(0,tau),dx=cos(theta)*w,dy=sin(theta)*w;
      vert(x-dx,y-dy,z,color,.73);vert(x+dx,y+dy,z,color,.92);
      vert(x-dy+drift,y+dx,z+h,color,1.08);
   }
   function finish(){
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
     geo.setAttribute('dye',new T.Uint8BufferAttribute(colors,4,true));
     if(growth.length)geo.setAttribute('growth',new T.Float32BufferAttribute(growth,4));
     mesh(geo,style,null,cast);
   }
   return {vert,blob,sprig,finish};
 }
 const bough=batch('TRUNK'),crown=batch('FOLIAGE'),garden=batch('FOLIAGE',false);
 const grass=batch('FOLIAGE',false);
 const dustPos=[],dustColor=[],dustSize=[],trees=[];
 // Forks supporting the hanging crown taper down to a few millimetres.
 function branch(x,y,z,x1,y1,z1,r,s){
    const ring=(a,top,l)=>{
       const radius=top?s:r;
       bough.vert((top?x1:x)+radius*cos(a),(top?y1:y)+radius*sin(a),top?z1:z,0x725037,l);
    };
    for(let j=0;j<7;j++){
       const a=j*tau/7,b=(j+1)*tau/7,l=.92+.09*cos(a*5);
       ring(a,0,l);ring(b,0,l);ring(b,1,l);ring(b,1,l);ring(a,1,l);ring(a,0,l);
    }
 }
 function tree(x,y,h,kind){
    const lane=1.55*sin(.29*y+.26);
    const roadEdge=2.08+Math.min(1.45,h*.188);
    const side=x>lane?1:-1;
    if(!level&&Math.abs(x-lane)<roadEdge)x=lane+side*roadEdge;
    if(!level&&Math.hypot(x,y)>25&&nearLane(x,y,3.35))return;
    trees.push({x,y,r:.28+h*.048});
    const saved=level;
    if(!level)level=ground(x,y);
    const tall=kind==='poplar',palette=palettes[kind];
    const r=h*(tall?.157:.313),height=h*(tall?.397:.338),z=h-height;
    const near=Math.hypot(x,y)<25||saved>0;
    const lush=near||Math.hypot(x,y)<32;
    const angle=range(0,tau),knee=h*.19,dx=.023*h*cos(angle),dy=.023*h*sin(angle);
    branch(x,y,-.02,x+dx,y+dy,knee,h*.035,h*.02);
    branch(x+dx,y+dy,knee,x-dx*.8,y+dy,z,h*.023,h*.007);
    if(near){
       for(let j=0;j<4;j++){
          const a=angle+j*2.4;
          branch(x+dx,y+dy,knee,x+.57*r*cos(a),y+.57*r*sin(a),z*(.73+.116*(j%2)),h*.014,h*.003);
       }
       stain(x,y,r*1.6,.68);
    }
    const size=near?19:9;
    for(let j=-1;j<size;j++){
       const lat=2*(j+.5)/size-1,ang=2.398*j;
       const factor=Math.sqrt(Math.max(0,1-lat*lat));
       const nx=factor*cos(ang),ny=factor*sin(ang);
       const X=j<0?x:x+nx*r*.66,Y=j<0?y:y+ny*r*.66,Z=j<0?z:z+lat*height*.655;
       const f=j<0?.89:range(.39,.56)*(near?1:1.15);
       const c=pick(palette),br=j<0?.71:.89+lat*.21;
       const core=lush?.76:.873;
       crown.blob(X,Y,Z,r*f*core,r*f*core,height*f*core,c,br,.059);
       // Tiny clusters of leaves around the core. Each has a sun-facing
       // side and a dark side, with lighter tips on the edge of the crown.
       let save;
       const count=near?128: lush?86:41;
       for(let k=0;k<count;k++){
          if(k===(near?109:24)){save=seed;seed^=871;}
          const theta=range(0,tau),v=range(-1,1),cr=Math.sqrt(1-v*v);
          const reach=f*range(.885,1.148);
          const u=cos(theta)*cr,w=sin(theta)*cr;
          dustPos.push(X+u*r*reach,Y+w*r*reach,Z+v*height*reach+level);
          const t=tone(random()>.6?pick(palette):c);
          const nl=-.61*u+.417*w+.662*v;
          const exposure=Math.max(0,nl*.52+lat*.31+v*.18-.26*nx+.14*ny);
          const value=br*(.82+exposure*.51+v*.109)*range(.8,1.22);
          dustColor.push(...t.map((col,i)=>Math.min(255,(col+(i?13:0))*value)));
          dustSize.push(r*range(.169,.337)*(tall?1.26:1)*(near?.92:1.34));
       }
       seed=save;
    }
    level=saved;
 }
 for(const [x,y,h,kind] of model.garden.trees){
   // Keep the sightline from the green to the two uphill cottages clear.
   const clear=(y<0&&Math.abs(x)<6)||(x>7&&x<8&&y<1);
   tree(x,y,clear?Math.min(2.23,h):h,kind);
 }
 for(const args of [[-2.6,6.7,2.22,'gold'],[4.8,-.4,2.11,'amber'],[-3.3,-1.7,2.9,'green'],
     [-1.99,-17.1,2.83,'amber'],[4.12,-18,3.69,'green'],[3.77,-11,1.73,'gold'],
     [-15.85,-12.28,4.44,'amber'],[17,-12,5.67,'poplar'],[-13.3,-17,4.73,'gold'],
     [13,-17,3.6,'green'],[-2.42,15,5.57,'amber']])tree(...args);
 for(let i=0;i<138;i++){
    const theta=2.399*i,r=range(20,41),x=cos(theta)*r,y=sin(theta)*r;
    if(Math.abs(x)<17.7&&Math.abs(y)<21)continue;
    if(Math.abs(x)<2.1||y<-17.5&&y>-27&&Math.abs(x)<12.5)continue;
    tree(x,y,range(5.,13.6),pick(['poplar','green','poplar','gold','amber','green']));
 }
 // A second layer of woodland closes the horizon from both the lane and the air.
 const savedSeed=seed;
 for(let j=0;j<86;j++){
    const a=2.399*j,r=range(33,48);
    tree(cos(a)*r,sin(a)*r,range(6.2,12.1),pick(['poplar','green','gold','amber','green']));
 }
 seed=savedSeed;
 function bush(x,y,h){
    stain(x,y,h*1.25,.62);
    for(let i=0;i<6;i++)garden.blob(x+range(-.35,.35)*h,y+range(-.28,.28)*h,h*range(.25,.66),
       h*.46,h*.36,h*.42,pick([0x47682a,0x334e23,0x638427,0x506425]));
 }
 function flowers(x,y,h){
   const petals=pick([0xf69c22,0xc93e23,0xffe7cc,0xffda65,0xf76347,0xf99796,0xd8a8cb,0xf5f1db]);
   stain(x,y,h,.46);
   for(let j=0;j<26;j++){
      const xx=x+range(-.48,.48)*h,yy=y+range(-.42,.42)*h,z=h*range(.26,.91);
      garden.sprig(xx,yy,-.01,h*.104,z,pick([0x33582d,0x638738,0x466e1c,0x8b9c36]));
      if(j%3===0)garden.blob(xx,yy,z*.85,h*.084,h*.082,h*.077,petals,1.15);
   }
 }
 for(const a of model.garden.bushes)bush(...a);
 for(const a of model.garden.flowers)flowers(...a);
 for(let i=0;i<110;i++){
    const y=range(-24,23),side=random()>.5?-1:1;
    if([-11,-9,2,4].some(n=>Math.abs(n-y)<1.4))continue;
    const x=1.55*sin(.29*y+.26)+side*range(2.2,3.61);
    flowers(x,y,range(.26,.69));
    if(i%5===0)bush(x,y,range(.48,1.11));
 }
 for(let i=0;i<41;i++){
    flowers(range(-16,16),range(-20,-15.6),range(.65,1.167));
 }
 // The low planting has its own seed so a changed flower bed never moves a tree.
 let bed=152;
 const rand=()=>((bed=Math.imul(bed,1664525)+1013904223|0)>>>0)/4294967296;
 function flock(x,y,z,h,n,palette,petals=false){
   for(let i=0;i<n;i++){
      const a=tau*rand(),r=h*Math.sqrt(rand()),rise=Math.sqrt(Math.max(0,h*h-r*r));
      const xx=x+r*cos(a),yy=y+r*sin(a),zz=z+rise*(.51+.42*rand());
      dustPos.push(xx,yy,zz+level);
      dustSize.push(petals?.081+.105*rand():.105+h*(.29+.39*rand()));
      const lum=.68+.46*rand()+.27*rise/h;
      dustColor.push(...tone(palette[Math.floor(palette.length*rand())]).map(v=>Math.min(255,v*lum)));
   }
 }
 const green=[0x344c29,0x395330,0x607332,0x344d25,0x505a20,0x213d2d];
 for(const [x,y,h] of model.garden.bushes)flock(x,y,h*.28,h*.77,127,green);
 const petals=[[0xce3b1c,0xf37a3c,0xe14529],[0xfff5e5,0xfef4bf,0xffc567],[0x9388d6,0x5671b6,0xd4b2f1],[0xdd3b38,0xfff8eb,0xf6b643]];
 function border(x,y,h,c){
   if(loadingBay(x,y))return;
   stain(x,y,h*1.43,.49);
   flock(x,y,.039,h,86,green);
   flock(x,y,.071+h*.275,h*.91,62,petals[c],true);
 }
 for(const [x,y,h,id] of model.garden.flowers)border(x,y,h*.77,id%4);
 for(const h of homes){
   const i=h.type;
   level=h.z;
   if(h.i){
      for(const [x,y,size,kind] of [[-5.42,1,5.74,'green'],[5.75,2.25,4.8,'gold'],[-3.95,4,8.27,'poplar'],[5,-4.34,2.69,'amber']]){
         const p=h.front(x,y);
         if(!nearLane(p.x,p.y,3.6))tree(p.x,p.y,size,kind);
      }
      for(let k=0;k<22;k++){
         const x=rand()*9.7-4.81;
         if(Math.abs(x-doors[i])<1.2)continue;
         const p=h.front(x,k%2?-5.84:-3.68);
         flock(p.x,p.y,.24,.31+rand()*.43,87,green);
         flowers(p.x,p.y,.36+rand()*.43);
      }
   }
   for(let j=0;j<15;j++){
      const x=(j/14-.5)*7.37;
      if(Math.abs(x+(i%2?.67:0))<1.07)continue;
      const p=h.front(x,[3.32,3.65,3.22,3.58][i]+.21*rand());
      border(p.x,p.y,.32+.25*rand(),j%4);
   }
   for(let j=0;j<41;j++){
      const x=rand()*9.5-4.75;
      if(Math.abs(x-[1.71,-1.57,.1,1.04][i])<1.18)continue;
      const y=(j%2?-6.81:-3.88)+.45*(rand()-.5);
      const p=h.front(x,y);border(p.x,p.y,.24+.33*rand(),Math.floor(rand()*4));
   }
 }
 level=0;
 for(let i=0;i<70;i++){
    const y=rand()*44-21,side=i%2?1:-1;
    if([-11,-9,2,4].some(n=>Math.abs(n-y)<1.54))continue;
    border(1.55*sin(.29*y+.26)+side*(2.46+rand()*1.27),y,.27+rand()*.48,i%4);
 }
 for(let i=0;i<85000;i++){
   const x=range(-24,24),y=range(-24,25);
   if(Math.abs(x-1.55*sin(.29*y+.26))<1.81)continue;
   if(Math.abs(x)<14 && [-13.5,-10.7,2.4,4.6].some(z=>Math.abs(y-z)<1.13))continue;
   const warm=Math.max(Math.abs(x),Math.abs(y))>16.4;
   const top=range(.061,.22)*(warm?1.76:1);
   grass.sprig(x,y,-.025,range(.011,.036),top,pick(warm?[0xc8a23a,0xefbe54,0xd2a64a]:[0x929c2e,0x859531,0xb3b84b,0x647b21]),top*.37);
 }
 // Gravel flecks, verge grass and drifts of lupins and poppies on both
 // sides of the lane are placed at the same height as the walking surface.
 for(const road of roads)for(let j=1;j<road.length;j++){
    const p=road[j],a=road[j-1];
    if(Math.hypot(p.x,p.y)>202||deck(p.x,p.y))continue;
    const angle=Math.atan2(p.y-a.y,p.x-a.x);
    for(const side of [-1,1]){
       const point=d=>[p.x-side*d*sin(angle),p.y+side*d*cos(angle)];
       const [x,y]=point(2.43+rand()*.61);
       if(!nearLane(x,y,2.54))for(let n=0;n<16;n++){
          const u=x+rand()*.81-.4,v=y+rand()*.81-.4;
          grass.sprig(u,v,height(u,v)-.047,.009+rand()*.022,.09+rand()*.16,pick([0x6c7d2a,0x79913c,0xc3a048,0x8a9233]),.056);
       }
       if(rand()<.153&&!nearLane(x,y,2.15)){
          level=ground(x,y);
          border(x,y,.29+rand()*.34,Math.floor(rand()*4));
          level=0;
       }
       // Pebbles are small, flattened stones. Keep them off crossing lanes.
       if(j%2===0){
          const [u,v]=point(1.49+rand()*.33);
          const size=.025+rand()*.057;
          garden.blob(u,v,ground(u,v)-.013,size,size*.78,size*.46,pick([0xd7b682,0x997843,0xeee2bb,0xc99864]));
       }
    }
 }
 // Fill the house plots with lawn and bring the sculpted tree treatment
 // used on the original green into each new square.
 for(const v of villages.slice(1)){
    level=v.z;
    for(let k=0;k<15700;k++){
       const a=rand()*tau,d=25*Math.sqrt(rand());
       const x=v.x+cos(a)*d,y=v.y+sin(a)*d;
       if(d<4||nearLane(x,y,2.28)||loadingBay(x,y))continue;
       grass.sprig(x,y,-.03,.008+rand()*.019,.06+rand()*.096,pick([0x89953f,0x879a37,0x799032,0xa7b54a]),.048);
    }
    level=0;
 }
 for(const b of [bough,crown,garden,grass])b.finish();
 for(let k=0;k<14;k++){
    const o=mesh(model.batches.get('sheep'+(k%3===0?0:1)).geo,'',null,false);
    const x=(k%2===0?1:-1)*range(7.1,15.5),y=(k<8?-1:1)*range(15.89,19.9);
    o.position.set(x,y,0);o.rotation.z=range(0,tau);o.scale.setScalar(range(.93,1.31));
    stain(x,y,.94,.82);
 }
 contact.needsUpdate=true;
 return {dustPos,dustColor,dustSize,trees};
}

export function living(scene,homes,leaves,clearance,climate){
 const scale={value:1},time={value:0};
 const {dustPos,dustColor,dustSize}=leaves;
 // Keep large clusters in the skyline. Split finer leaves into local tiles so
 // a walker doesn't send the entire valley's gardens to the GPU every frame.
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(dustPos,3));
 geo.setAttribute('tint',new T.Uint8BufferAttribute(dustColor,3,true));
 geo.setAttribute('radius',new T.Float32BufferAttribute(dustSize,1));
 // Small painted flecks are rendered in 3D around each branch. The mip chain
 // preserves the soft silhouette as the camera rises above the tree line.
 const sheet=document.createElement('canvas');sheet.width=sheet.height=96;
 const ctx=sheet.getContext('2d');
 let sequence=563;
 const rnd=()=>((sequence=Math.imul(sequence,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<104;i++){
    const ang=2*Math.PI*rnd(),r=Math.sqrt(rnd())*41;
    const x=48+Math.cos(ang)*r,y=48+Math.sin(ang)*r;
    const val=80+175*rnd(),s=(1-r*.009)*(.55+.67*rnd());
    ctx.fillStyle='rgb('+val+','+val+','+val+')';
    ctx.beginPath();ctx.ellipse(x,y,7.65*s,4.26*s,ang+2*rnd(),0,2*Math.PI);ctx.fill();
 }
 const flock=new T.CanvasTexture(sheet);
 const material=new T.ShaderMaterial({uniforms:{scale,time,clearance,climate,flock:{value:flock}},vertexShader:`
    uniform float scale,time;
    ${atmosphere}
    varying vec4 air;uniform vec4 climate;
    attribute vec3 tint;attribute float radius;
    varying vec3 dye;varying vec2 rot;
    void main(){
       vec3 p=position;
       p.xy+=(1.+1.94*climate.z)*min(1.,p.z*.43)*vec2(.038*sin(.85*time+.23*p.x+.46*p.y+.52*p.z),.021*sin(1.13*time+.54*p.x+.51*p.z));
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(radius*scale/-v.z,1.,76.);
       #ifdef LOCAL_LEAVES
       float distanceFade=smoothstep(53.,110.,distance(p,cameraPosition));
       if(distanceFade>fract(13.745*p.x+43.27*p.y+61.842*p.z)){gl_Position=vec4(2.,2.,2.,1.);return;}
       #endif
       float angle=19.*position.x+23.*position.z;
       rot=vec2(cos(angle),sin(angle));
       air=airBetween(p,climate,time);
       dye=tint;
       dye*=mix(vec3(.271,.357,.541),vec3(1.),climate.x)*mix(vec3(1.),vec3(1.,.761,.623),climate.y)*mix(vec3(1.),vec3(.594,.719,.826),climate.z);
       if(length(p.xy)>180.)gl_PointSize*=.72;
    }`,fragmentShader:`
    varying vec3 dye;varying vec2 rot;
    ${space}
    uniform sampler2D flock;varying vec4 air;
    void main(){
       keepClear();
       vec2 xy=gl_PointCoord-.5;
       vec2 uv=mat2(rot.x,rot.y,-rot.y,rot.x)*xy+.5;
       vec4 leaves=texture2D(flock,uv);
       if(leaves.a<.36)discard;
       float l=.46+.94*leaves.r-xy.y*.26;
       vec3 glint=max(0.,leaves.r-.867)*vec3(1.07,.89,.55);
       vec3 light=(dye*l+glint)*.971;
       gl_FragColor=vec4(sqrt(mix(light*light,air.rgb,air.a))*.49,1.);
    }`});
 const tiles=new Map(),backdrop=[];
 const tileSize=45;
 for(let i=0;i<dustSize.length;i++){
    if(i%6===0||dustSize[i]>1.25){backdrop.push(i);continue;}
    const x=Math.floor(dustPos[i*3]/tileSize),y=Math.floor(dustPos[i*3+1]/tileSize);
    const id=x+64*y;
    let tile=tiles.get(id);
    if(!tile){tile={x,y,indices:[]};tiles.set(id,tile);}
    tile.indices.push(i);
 }
 geo.setIndex(backdrop);
 scene.add(new T.Points(geo,material));
 const local=material.clone();
 local.uniforms=material.uniforms;
 local.defines={LOCAL_LEAVES:1};
 for(const tile of tiles.values()){
    const part=new T.BufferGeometry();
    part.attributes=geo.attributes;
    part.setIndex(tile.indices);
    const centre=new T.Vector3((tile.x+.5)*tileSize,(tile.y+.5)*tileSize,0);
    let low=Infinity,high=-Infinity;
    for(const i of tile.indices){const z=dustPos[i*3+2];low=Math.min(low,z);high=Math.max(high,z);}
    centre.z=(low+high)/2;
    part.boundingSphere=new T.Sphere(centre,Math.hypot(tileSize*.71,high-centre.z)+1);
    tile.cloud=new T.Points(part,local);
    scene.add(tile.cloud);
    tile.indices=null;
 }
 dustPos.length=dustColor.length=dustSize.length=0;
 const smoke=new T.BufferGeometry();
 const pos=new Float32Array(homes.length*12*3),phase=new Float32Array(homes.length*12);
 for(let j=0;j<phase.length;j++)phase[j]=j/12;
 smoke.setAttribute('position',new T.BufferAttribute(pos,3));
 smoke.setAttribute('phase',new T.BufferAttribute(phase,1));
 const mist=new T.Points(smoke,new T.ShaderMaterial({uniforms:{time,scale},transparent:true,depthWrite:false,
  vertexShader:`
   attribute float phase;uniform float time,scale;varying float age;
   void main(){
     age=fract(time*.286+phase);
     vec3 p=position+vec3(age*(1.2+.309*sin(time*1.36+phase*2.2)),.23*sin(age*9.+.76*time)*age,2.39*age);
     vec4 view=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*view;gl_PointSize=(.35+age*1.31)*scale/-view.z;
   }`,
  fragmentShader:`
    varying float age;
    void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(.56,.514,.443,a*a*.269*sin(age*3.14159));}`}));
 mist.frustumCulled=false;scene.add(mist);
 return (t,k,view)=>{
   for(const {cloud} of tiles.values()){
      const b=cloud.geometry.boundingSphere;
      cloud.visible=view.distanceToSquared(b.center)<(110+b.radius)**2;
   }
   time.value=t;scale.value=k;
   homes.forEach((home,i)=>{
      const {x,y,z}=home.chimney;
      for(let j=12*i;j<12*(i+1);j++){pos[j*3]=x;pos[j*3+1]=y;pos[j*3+2]=home.clock.value>.984?z:-100;}
   });
   smoke.attributes.position.needsUpdate=true;
 };
}
