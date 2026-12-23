// Half-resolution gather in lens space. Negative circle of confusion is
// foreground. Far pixels must never contribute over an in-focus silhouette.
const cameraMath=`
varying vec2 st;
uniform sampler2D image, zMap;
uniform vec2 stepSize;
uniform float nearPlane,farPlane,focus,blur,aperture;
float depth(vec2 q){
 float z=texture2D(zMap,q).x;
 return (nearPlane*farPlane)/(farPlane-z*(farPlane-nearPlane));
}
uniform sampler2D lastLens;
float readFocus(){
 vec2 f=texture2D(lastLens,vec2(.5)).rg;
 return 1152.*(f.r+f.g/255.);
}
float focal;
float circle(float z){
 float d=(1.-focal/z);
 float edge=.101;
 return sign(d)*clamp((abs(d)-edge)*aperture,0.,1.);
}
float hash(vec2 co){
 vec3 p=fract(vec3(co.xyx)*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
`;
// Focus is metered on the GPU. Estimate a depth from the central spot and
// move the lens towards it in dioptres, without reading back pixels to the CPU.
export const meter=cameraMath+`
uniform float respond,track;
void main(){
 float center=depth(vec2(.5)),result=0.,total=.0;
 vec2 arm=vec2(1.,0.);
 mat2 twist=mat2(-.737369,.67549,-.67549,-.737369);
 for(int i=0;i<36;i++){
    vec2 uv=vec2(.5)+arm*sqrt(float(i))*.0104;
    float z=depth(uv);
    float w=1./(1.+10.*abs(z-center)/max(1.,z));
    w*=smoothstep(.095,.28,z/focus);
    w*=1.-smoothstep(1.36,2.4,z/focus);
    result+=w/z;total+=w;
    arm=twist*arm;
 }
 float target=clamp((total+1.)/(result+1./focus),.245*focus,1.42*focus);
 float prev=readFocus();
 float f=mix(focus,mix(prev,target,respond),track);
 float value=clamp(f/1152.,0.,.9999)*255.;
 gl_FragColor=vec4(floor(value)/255.,fract(value),0.,1.);
}`;
export const gather=cameraMath+`
void main(){
 focal=readFocus();
 float z=depth(st),coc=circle(z);
 float r=abs(coc);
 // Search around the centre for a potential nearby object overlapping the
 // focus plane. The colour is gathered only from the corresponding lens discs.
 vec2 dir=vec2(1.,0.);
 mat2 twist=mat2(-.737369,.67549,-.67549,-.737369);
 for(int i=0;i<8;i++){
   float k=.18+.092*float(i);
   float front=-circle(depth(st+dir*stepSize*blur*k));
   if(front>k)r=max(r,front);
   dir=twist*dir;
 }
 float seed=hash(floor(gl_FragCoord.xy*.5));
 vec2 arm=vec2(cos(seed*1.8),sin(seed*1.8));
 vec3 center=texture2D(image,st).rgb;
 vec3 same=center*center,front=vec3(0.);
 float total=1.,nearSum=0.;
 if(r*blur>1.05){
   for(int j=0;j<TAPS;j++){
     float dist=sqrt((float(j)+.5)/float(TAPS))*r;
     vec2 q=st+arm*dist*stepSize*blur;
     float testZ=depth(q);
     float f=circle(testZ);
     vec3 v=texture2D(image,q).rgb;
     v*=v;
     float bloom=1.+2.35*max(0.,dot(v,vec3(.2,.69,.11))-.207);
     float mask=smoothstep(dist-.102,dist+.033,abs(f));
     if(f<-.055&&testZ<z*.915){
        nearSum+=mask;front+=v*mask*bloom;
     }else{
        float w=smoothstep(dist-.128,dist+.012,abs(coc));
        if(coc>.0)w*=smoothstep(-.028,.024,f);
        if(coc<-.05&&testZ>z*1.13)w*=.051;
        same+=w*v*bloom;total+=w;
     }
     arm=twist*arm;
   }
 }
 float cover=smoothstep(.038,.683,nearSum/float(TAPS));
 vec3 c=mix(same/total,front/max(nearSum,.0001),cover);
 gl_FragColor=vec4(sqrt(max(vec3(0.),c)),cover);
}`;
export const finish=cameraMath+`
uniform sampler2D lens;
vec3 film(vec3 col){
 // A shoulder preserves the colour of hot highlights and roll-off on plaster.
 col=max(vec3(0.),col);
 return (col*(1.76*col+.096))/(col*(1.73*col+.706)+.167);
}
void main(){
 focal=readFocus();
 float z=depth(st),coc=abs(circle(z)),seed=hash(gl_FragCoord.xy);
 vec4 blurred=texture2D(lens,st);
 float r=coc*blur;
 // Reconstruct the soft discs from adjacent samples, leaving the sharp
 // image untouched at the plane of focus.
 vec2 stepLens=stepSize*vec2(1.67,1.67);
 vec2 diagonal=stepLens*vec2(1.,-1.);
 vec3 soft=texture2D(lens,st+stepLens).rgb+texture2D(lens,st-stepLens).rgb
          +texture2D(lens,st+diagonal).rgb+texture2D(lens,st-diagonal).rgb;
 blurred.rgb=mix(blurred.rgb,soft*.25,.711*smoothstep(2.,9.,r));
 vec3 direct=texture2D(image,st).rgb;
 // Mild edge antialiasing also steadies fine window bars in motion.
 vec3 side=texture2D(image,st+.52*stepSize).rgb+texture2D(image,st-.52*stepSize).rgb;
 vec2 alt=vec2(stepSize.x,-stepSize.y);
 side+=texture2D(image,st+.52*alt).rgb+texture2D(image,st-.52*alt).rgb;
 float mixAmount=max(smoothstep(.35,3.,r),smoothstep(.026,.84,blurred.a));
 vec3 encoded=mix(direct*.61+side*.0975,blurred.rgb,mixAmount);
 vec3 col=encoded*encoded*4.165;
 float ao=0.;
 vec3 glow=vec3(0.);
 vec2 arm=vec2(cos(seed*1.92),sin(seed*1.92));
 mat2 twist=mat2(-.737369,.67549,-.67549,-.737369);
 for(int i=0;i<10;i++){
    vec2 uv=st+arm*stepSize*(1.8+float(i)*.84);
    float dz=(z-depth(uv))/max(.56,z*.055);
    ao+=smoothstep(.018,.11,dz)*(1.-smoothstep(.16,.71,dz));
    vec3 sampleColor=texture2D(lens,uv).rgb;
    glow+=max(sampleColor*sampleColor-vec3(.237),vec3(0.));
    arm=twist*arm;
 }
 col+=glow*.039;
 col*=1.-.041*ao*(1.-.83*mixAmount);
 vec2 v=st-.5;
 col*=1.047-.51*dot(v,v);
 col=pow(film(col*vec3(.921,.878,.842)),vec3(.49));
 col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.007);
 col+=vec3(.015,.008,.003)+.012*(seed-.5);
 gl_FragColor=vec4(col,1.);
}`;
