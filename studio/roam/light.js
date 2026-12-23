import {fragmentShader} from './materials.js';
import {meter,gather,finish} from './optics.js';
import * as T from 'three';

// All object positions, including the shadow camera, stay in Blender's Z-up space.
const vertexShader=`
attribute vec4 dye;
attribute float surface;
varying float materialId;
#if defined(BUILD)
attribute vec4 cue;
varying float completeness;
uniform float clock;
#ifndef ROOM
uniform vec4 cottage;
uniform vec3 entrance;
#endif
#endif
#if defined(FOLIAGE)
attribute vec4 growth;
varying vec3 canopy;
#endif
uniform float time;uniform vec4 climate;
#ifdef MEADOW
varying vec3 slope;
#endif
varying vec4 tint;
varying vec3 point;
void main(){
 vec3 p=position;
 #ifdef BUILD
 float dt=clock-cue.x;
 float q=clamp(dt/cue.y,0.,1.)-1.;
 completeness=1.+q;
 float amount=1.+q*q*(1.92*q+.92);
 p.z=cue.z+(p.z-cue.z)*amount+cue.w*(1.-amount);
 if(dt<0.){gl_Position=vec4(-2.,0.,0.,1.);return;}
 #endif
 #ifdef FOLIAGE
 canopy=growth.xyz;
 p.xy+=(1.+climate.z*1.94)*growth.w*vec2(.038*sin(.85*time+.23*p.x+.46*p.y+.52*p.z),.021*sin(1.13*time+.54*p.x+.51*p.z));
 #endif
 #ifdef WHEAT
 p.x+=.093*sin(time*1.8+p.x*.58+p.y*.41)*smoothstep(0.,.2,dye.r-.79);
 #endif
 point=(modelMatrix*vec4(p,1.)).xyz;
 #if defined(BUILD) && !defined(ROOM)
 if(entrance.z>0. && abs(cue.x-.849)<.0001){
    vec2 hinge=cottage.xy+mat2(cottage.z,cottage.w,-cottage.w,cottage.z)*(entrance.xy-vec2(.531,0.));
    vec2 arm=point.xy-hinge;
    float x=dot(arm,cottage.zw);
    if(x>-.024&&x<1.084){
       float a=-1.47*entrance.z;
       point.xy=hinge+mat2(cos(a),sin(a),-sin(a),cos(a))*arm;
    }
 }
 #endif
 #ifdef MEADOW
 slope=normal;
 #endif
 tint=dye;materialId=surface;
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;

function texture(){
 const size=256, pixels=new Uint8Array(size*size);
 let a=25;
 for(let i=0;i<pixels.length;i++){a=Math.imul(a,1664525)+1013904223|0;pixels[i]=a>>>24;}
 const tex=new T.DataTexture(pixels,size,size,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.needsUpdate=true;return tex;
}

export function light(renderer,scene,camera,ground){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const depth=(w,h)=>new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});
 const size=mobile?2048:3072;
 const shadow=depth(size,size),target=depth(1,1);
 const sun=new T.Vector3(-.864,.56,.946).normalize();
 Object.assign(shadow.depthTexture,{compareFunction:T.LessEqualCompare,magFilter:T.LinearFilter,minFilter:T.LinearFilter});
 const half=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const key=new T.OrthographicCamera(-30,30,30,-30,1,100);
 key.position.copy(sun).multiplyScalar(51);key.up.set(0,0,1);key.lookAt(0,0,0);key.updateMatrixWorld();
 const clearance={value:0};
 const climate={value:new T.Vector4(1,0,0,0)};
 const uni={climate,clearance,sun:{value:sun},sunMatrix:{value:new T.Matrix4().multiplyMatrices(key.projectionMatrix,key.matrixWorldInverse)},
    pixel:{value:1/size},time:{value:0},shadow:{value:shadow.depthTexture},speckle:{value:texture()},contact:{value:ground}};
 const depthOnly='void main(){gl_FragColor=vec4(1.);}';
 // Painted horizon behind the hills, kept at the far depth of the lens.
 const sky=new T.Mesh(new T.SphereGeometry(119,32,16),
    new T.ShaderMaterial({uniforms:uni,side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*dir,1.);}`,
      fragmentShader:`varying vec3 dir;uniform vec3 sun;uniform float time;uniform vec4 climate;uniform sampler2D speckle;
      void main(){
        vec3 eye=normalize(dir);
        vec3 sky=mix(vec3(.844,.808,.634),vec3(.227,.496,.789),smoothstep(-.07,.51,eye.z));
        sky=mix(sky,vec3(.743,.818,.877),smoothstep(24.,116.,cameraPosition.z)*(1.-smoothstep(.0,.28,eye.z)));
        float day=climate.x,warm=climate.y,wet=climate.z,mist=climate.w;
        sky=mix(vec3(.019,.041,.107)+vec3(.054,.067,.118)*(1.-smoothstep(.0,.59,eye.z)),sky,day);
        sky=mix(sky,mix(vec3(1.37,.475,.159),vec3(.273,.202,.427),smoothstep(.06,.72,eye.z)),warm*.84);
        float towards=max(0.,dot(eye,sun));
        sky+=vec3(1.,.718,.462)*pow(towards,6.)*day+vec3(2.3,1.74,.96)*smoothstep(.9988,.9993,towards);
        vec2 uv=eye.xy/max(.062,.2+eye.z)*.014+time*.00023;
        float cloud=texture2D(speckle,uv).r+.37*texture2D(speckle,uv*2.3).r+.13*texture2D(speckle,uv*6.4).r;
        sky=mix(sky,mix(vec3(.065,.067,.101),vec3(1.,.888,.697),day),smoothstep(.74,1.21,cloud)*.47);
        vec2 stars=vec2(atan(eye.x,eye.y),asin(eye.z))*vec2(85.94367,86.);
        vec2 cell=floor(stars);
        vec3 seed=fract(cell.xyx*vec3(.133,.103,.087));
        seed+=dot(seed,seed.yzx+33.33);
        seed=fract((seed.xxy+seed.yzz)*seed.zyx);
        vec2 gap=fract(stars)-.19-seed.xy*.62;
        float star=1.-smoothstep(.035,.166,length(gap));
        sky+=star*step(.941,seed.z)*smoothstep(.07,.39,eye.z)*(1.-day)*(1.55+.39*sin(time*1.8+seed.x*36.));
        sky=mix(sky,vec3(.28,.383,.467)*(.19+.81*day)*(.71+.31*cloud),wet*.946);
        sky=mix(sky,vec3(.717,.779,.781)*(.17+.83*day),mist*.88);
        gl_FragColor=vec4(sqrt(sky)*.49,1.);
      }`}));
 sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
 const shadowScene=new T.Scene();
 function mesh(geo,style='',clock=null,cast=true){
    const defs={};for(const tag of style.split(' '))if(tag)defs[tag]=1;
    const uniforms=clock?{...uni,clock}:uni;
    const make=code=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:code,defines:defs,side:T.DoubleSide,defaultAttributeValues:{surface:[0]}});
    const o=new T.Mesh(geo,make(fragmentShader));scene.add(o);
    if(cast){
       const s=new T.Mesh(geo,make(depthOnly));shadowScene.add(s);
       s.matrixAutoUpdate=false;s.matrix=o.matrix;
       o.userData.cast=s;
    }
    return o;
 }
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const one=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 let previous=one(),next=one(),tracking=false;
 const params={lastLens:{value:previous.texture},track:{value:0},respond:{value:1},lens:{value:half.texture},image:{value:target.texture},zMap:{value:target.depthTexture},stepSize:{value:new T.Vector2()},
   nearPlane:{value:camera.near},farPlane:{value:camera.far},focus:{value:15},blur:{value:6},aperture:{value:3}};
 const pass=fragmentShader=>new T.ShaderMaterial({uniforms:params,defines:{TAPS:mobile?26:42},
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader,depthTest:false,depthWrite:false});
 const spot=pass(meter),close=pass(gather),resolve=pass(finish);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),resolve);
 quad.frustumCulled=false;post.add(quad);
 function resize(scale=1){
   const w=innerWidth,h=innerHeight;
   const ratio=Math.min(Math.max(1.15,devicePixelRatio),2,Math.sqrt((mobile?1200000:2300000)/(w*h)))*scale;
   const x=Math.round(w*ratio),y=Math.round(h*ratio);
   renderer.setSize(x,y,false);target.setSize(x,y);half.setSize(Math.ceil(x/2),Math.ceil(y/2));
   params.stepSize.value.set(1/x,1/y);
 }
 function render(t,focus,dirty,free,dt,street,riding){
   clearance.value=T.MathUtils.lerp(clearance.value,free?T.MathUtils.lerp(Math.min(15,focus*.64),.42,street):0,dt?1-Math.exp(-dt*14):1);
   params.nearPlane.value=camera.near;
   params.track.value=Number(free);
   params.respond.value=dt&&tracking?1-Math.exp(-dt*12):1;
   tracking=free;
   uni.time.value=t;params.focus.value=focus;
   params.aperture.value=T.MathUtils.lerp(T.MathUtils.clamp(44/focus,2.43,3.86),.39,street);
   const county=T.MathUtils.smoothstep(focus,60,212);
   params.aperture.value*=1-.61*county;
   params.blur.value=(1-.74*county)*Math.min(27,Math.min(target.height,target.width*1.22)*.022)*(1-.61*street);
   if(riding){
      // Hold both faces of the exchange in focus, from the tailgate to
      // the back of the counter. Keep the closer hills soft on the road.
      params.aperture.value=.97;
      params.blur.value*=.61;
      clearance.value=focus*.55;
   }
   if(dirty||dt===0){
     // Keep the high resolution sun map around the walker, wherever they
     // are. Quantised movement avoids shimmering when standing still.
     const axis=camera.getWorldDirection(new T.Vector3());
     const aim=camera.position.clone().addScaledVector(axis,street>.5?10:focus);
     if(focus>140||Math.hypot(aim.x,aim.y)<11)aim.set(0,0,0);
     aim.x=Math.round(aim.x*2)/2;aim.y=Math.round(aim.y*2)/2;
     aim.z=Math.round(Math.max(0,aim.z));
     key.position.copy(aim).addScaledVector(sun,51);key.lookAt(aim);key.updateMatrixWorld();
     uni.sunMatrix.value.multiplyMatrices(key.projectionMatrix,key.matrixWorldInverse);
     renderer.setRenderTarget(shadow);renderer.render(shadowScene,key);
   }
   renderer.setRenderTarget(target);renderer.render(scene,camera);
   quad.material=spot;renderer.setRenderTarget(next);renderer.render(post,ortho);
   [previous,next]=[next,previous];params.lastLens.value=previous.texture;
   quad.material=close;renderer.setRenderTarget(half);renderer.render(post,ortho);
   quad.material=resolve;renderer.setRenderTarget(null);renderer.render(post,ortho);
 }
 return {mesh,resize,render,clearance,climate,sun};
}
