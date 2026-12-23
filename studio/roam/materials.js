import {atmosphere} from './atmosphere.js';
// Scene light is worked out in linear space. Store a square-root encoding
// with headroom for speculars and practical lights in the colour buffer.
export const space=`
// Clear foreground branches at the lens, retaining their cast shadows.
uniform float clearance;
void keepClear(){
 float z=1./gl_FragCoord.w;
 if(z<clearance){
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(z<clearance*(.78+seed*.22))discard;
 }
}
`;
export const fragmentShader=`
precision highp sampler2DShadow;
precision highp sampler3D;
${space}
varying vec4 tint;
varying vec3 point;
varying float materialId;
uniform sampler2DShadow shadow;
uniform sampler2D speckle, contact;
uniform vec3 sun;
uniform vec4 climate;
uniform mat4 sunMatrix;
uniform float pixel;
${atmosphere}
#ifdef MEADOW
uniform sampler2D fields;
varying vec3 slope;
#endif
#ifdef TILLED
uniform float phase;
#endif
#ifdef POOL
uniform vec2 wakes[5];
uniform vec4 basin;
#endif
uniform float time;

#ifdef BUILD
uniform highp sampler3D lighting;
uniform vec4 cottage;
uniform float houseLevel;
uniform vec3 wash;
#ifndef ROOM
uniform vec3 entrance;
#endif
uniform float clock;
varying float completeness;
#endif
#ifdef FOLIAGE
varying vec3 canopy;
#endif
float noiseAt(vec2 uv){return texture2D(speckle,uv).r-.5;}
float diffuseShadow(vec3 n){
 float facing=max(0.,dot(n,sun));
 vec3 q=(sunMatrix*vec4(point+n*(.02-.012*facing),1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.499)return 1.;
 float bias=.00013+.00045*(1.-facing);
 float sum=0.;
 // The nearest blockers produce a crisp contact shadow. Widen the penumbra
 // on the ground beneath the tree canopy, keeping the samples fixed in space.
 float w=mix(1.75,3.8,1.-smoothstep(.0,.54,point.z))*pixel;
 vec2 r=vec2(1.,0.);
 for(int i=0;i<12;i++){
   float k=(float(i)+.33)/12.;
   sum+=texture(shadow,vec3(q.xy+r*sqrt(k)*w,q.z-bias));
   r=mat2(-.737369,.67549,-.67549,-.737369)*r;
 }
 return mix(sum/12.,1.,smoothstep(.402,.493,edge));
}
void main(){
 #if defined(FOLIAGE) || defined(TRUNK)
 keepClear();
 #endif
 vec3 n=normalize(cross(dFdx(point),dFdy(point)));
 vec3 eye=normalize(cameraPosition-point);
 float d=length(cameraPosition-point);
 #ifdef NEIGHBOUR
 if(d<.36)discard;
 #endif
 vec3 base=tint.rgb;
 vec2 uv=vec2(point.x+.437*point.y,point.z+.812*point.y-point.x*.38);
 float grain=noiseAt(uv*.269);
 float small=noiseAt(uv*.048);
 float broad=noiseAt(uv*.009);
 float variance=.162*small+.096*broad+.12*grain;
 float occlusion=1.,lamp=0.,roughness=.83,spec=.017;
 vec3 highlights=vec3(1.);
 #ifdef FOLIAGE
 n=normalize(canopy+n*.14);
 #endif
 #ifdef BUILD
 vec3 offset=point-vec3(cottage.xy,0.);
 vec2 local=mat2(cottage.z,-cottage.w,cottage.w,cottage.z)*offset.xy;
 vec2 facing=mat2(cottage.z,-cottage.w,cottage.w,cottage.z)*n.xy;
 vec3 location=vec3(local,point.z-houseLevel);
 vec3 nor=vec3(facing,n.z);
 vec3 volume=(location+nor*.146+vec3(6.,5.,.2))/vec3(12.,10.,10.4);
 vec2 field=texture(lighting,volume).rg;
 float built=smoothstep(.41,.96,completeness);
 float enclosure=smoothstep(.305,.86,field.r)*built;
 occlusion=1.-.586*enclosure;
 lamp=field.g*built;
 vec2 st=vec2(local.x+local.y*.82,point.z+.463*local.y-.12*local.x);
 float fine=noiseAt(st*.196);
 float flake=noiseAt(st*.0385);
 float soft=noiseAt(st*.0061);
 float relief=.055;
 if(materialId> .5 && materialId<1.5){
    // Limewash, stone and thin calcite seams.
    base*=wash;
    variance=.12*soft+.123*flake+.107*fine+.068*grain;
    float pore=smoothstep(.21,.46,-fine-.35*grain);
    variance-=pore*.064;relief=.102;
 }else if(materialId>1.5 && materialId<2.5){
    // Slate flakes run across the pitch of each roof.
    vec2 strip=mat2(.9,-.438,.438,.9)*st;
    variance=.172*soft+.197*flake+.075*noiseAt(strip*vec2(.026,.21));
    base*=vec3(1.039,1.056,1.072);
    relief=.145;roughness=.55;spec=.054;
 }else if(materialId>2.5 && materialId<3.5){
    vec2 board=vec2(local.x+.63*local.y,point.z);
    if(abs(nor.z)>.63)board=local.yx;
    float fibre=noiseAt(board*vec2(.171,.004)+soft*.004);
    float ring=sin(48.*board.x+soft*6.+flake*1.31);
    variance=.181*fibre+.082*soft+.034*ring+.056*grain;
    relief=.063;roughness=.57;spec=.026;
 }else if(materialId>3.5 && materialId<4.5){
    vec3 reflected=reflect(-eye,n);
    float trees=noiseAt((reflected.xy+reflected.z*.76)*.045+local*.0048);
    trees+=.43*noiseAt(reflected.xy*.2+st*.021);
    float sky=smoothstep(-.59,.155,reflected.z+.515*trees);
    float fresnel=pow(1.-max(0.,dot(eye,n)),3.);
    base=mix(base, mix(vec3(.184,.215,.16),vec3(.749,.852,.902),sky),
       ((.153+.249*sky)+.438*fresnel)*(1.-tint.a*.73));
    variance=.064*trees;relief=.002;roughness=.215;spec=.24;
 }else if(materialId>4.5 && materialId<5.5){
    roughness=.254;highlights=base*1.27;spec=.41;relief=.016;variance=.071*fine;
 }else if(materialId>5.5){
    variance=grain*.21+fine*.067;relief=.067;spec=.009;
 }
 n=normalize(n+relief*vec3(grain+small,fine-flake,noiseAt(st*.146+.52)));
 #elif defined(MEADOW)
 vec2 st=point.xy;
 float h=noiseAt(st*.0018);
 float moss=noiseAt(st*.013);
 float warm=smoothstep(11.,32.,max(abs(st.x),abs(st.y)) + h*9.);
 base=mix(vec3(.393,.445,.185),vec3(.867,.687,.316),warm);
 base+=vec3(.14,.082,.018)*moss;
 variance=.55*h+.23*moss+.324*noiseAt(st*.108)+grain*.33;
 n=normalize(slope);
 float radial=length(st);
 vec3 crops=texture2D(fields,.5+st/640.).rgb;
 float fringe=smoothstep(24.,39.,radial+h*4.);
 if(abs(st.x)<5.&&abs(st.y)<48.)fringe*=smoothstep(26.,41.,radial);
 base=mix(base,crops,fringe);
 variance*=1.-.53*fringe;
 float grove=smoothstep(173.,260.,radial+17.*h);
 float gorge=smoothstep(151.,197.,point.y)*(1.-smoothstep(20.,46.,abs(point.x-63.)));
 grove=max(grove,gorge*smoothstep(.12,.74,1.-n.z));
 vec3 hillside=mix(vec3(.29,.412,.229),vec3(.469,.547,.212),.55+h);
 vec3 rock=mix(vec3(.255,.29,.288),vec3(.582,.546,.452),.45+moss*.47+h*.68+.31*n.z);
 float cliff=smoothstep(30.,85.,point.z+(1.-n.z)*59.+h*24.);
 cliff=max(cliff,gorge*smoothstep(.34,.74,1.-n.z));
 float snow=smoothstep(89.,114.,point.z+36.*h+22.*moss+27.*(n.z-.7));
 base=mix(base,mix(mix(hillside,rock,cliff),vec3(.939,.944,.937),snow),grove);
 base=mix(base,vec3(.705,.659,.421),1.-smoothstep(-1.45,.58,point.z));
 if(st.y< -148.){
    float beach=(1.-smoothstep(.03,1.95,point.z+moss*.53+h*.35))*smoothstep(148.,169.,-st.y);
    base=mix(base,mix(vec3(.662,.53,.354),vec3(.931,.815,.597),smoothstep(-1.36,-.45,point.z)),beach);
 }
 #elif defined(TILLED)
 float age=fract(phase-materialId);
 float depth=1.-smoothstep(.12,.91,age);
 base=mix(vec3(.684,.458,.194),vec3(.328,.153,.075),depth);
 float grainField=noiseAt(point.xy*vec2(.11,.19));
 variance+=.34*grainField+.12*broad;
 n=normalize(n+.32*vec3(grainField,small,0.));
 #elif defined(POOL)
 vec2 uvWater=point.xy-basin.xy;
 // At the eastern confluence the pool mesh reaches over the river.
 // Clip the apron to the winding outlet up to the last bank stones.
 if(basin.x>0. && uvWater.x< -10.){
    float bankY=-.34+1.43*sin(.44*uvWater.x)+.7*sin(.91*uvWater.x);
    if(abs(uvWater.y-bankY)>1.11+.17*sin(point.x*1.6))discard;
 }
 float r=length(uvWater/basin.zw);
 float choppy=noiseAt(uvWater*vec2(.019,.087)+time*.007)+.56*noiseAt(uvWater.yx*.029-time*.012);
 vec3 refl=reflect(-eye,normalize(vec3(choppy*.092,small*.061,1.)));
 float sparkle=pow(max(0.,dot(sun,refl)),39.);
 float reeds=noiseAt(refl.xy*.018+point.xy*.002);
 float depth=smoothstep(.42,1.,r+choppy*.17);
 base=mix(vec3(.148,.483,.514),vec3(.165,.337,.183),depth);
 base+=mix(vec3(.081,.119,.076),vec3(.27,.315,.351),smoothstep(-.44,.65,refl.z+reeds))*(.71+choppy*.55);
 base+=vec3(.435,.448,.391)*smoothstep(.39,.62,choppy)+sparkle*.46;
 for(int i=0;i<5;i++){
    float w=length(point.xy-wakes[i]);
    float rings=sin(w*24.-time*5.6);
    base+=.256*smoothstep(.57,1.,rings+choppy)*(1.-smoothstep(.18,1.12,w));
    base*=.56+.44*smoothstep(.1,.51,w);
 }
 spec=.13;variance=.114*choppy;
 #elif defined(BROOK) || defined(OCEAN)
 // A single moving surface across the mouth. Along the river the
 // noise follows the current. Off the coast it stretches into swells.
 float y=point.y;
 float salt=1.-smoothstep(-150.,-119.,y);
 vec2 swash=point.xy*vec2(.0098,.032);
 float swell=noiseAt(swash-vec2(.0021,.009)*time);
 float chop=noiseAt(swash.yx*1.63+time*.008)+.52*noiseAt(swash*4.1-time*.019);
 float sparkle=smoothstep(.28,.74,swell+.73*chop);
 float bay=1.-smoothstep(-231.,-174.,y);
 vec3 ocean=mix(vec3(.103,.531,.568),vec3(.084,.309,.49),bay+.16*swell);
 ocean+=vec3(.036,.088,.128)*swell+vec3(.121,.142,.114)*chop;
 ocean+=vec3(.459,.472,.434)*sparkle;
 float crest=noiseAt(point.xy*vec2(.003,.029)+vec2(.001,-.005)*time);
 float coast=0.;
 #ifdef OCEAN
 coast=materialId;
 #else
 float center=55.+13.*sin(.045*y+.3)+5.5*sin(.088*y+.65)+.047*y;
 float radius=materialId;
 vec2 flow=vec2((point.x-center)*.029,(y+point.z)*.102+time*.062);
 float ripple=noiseAt(flow)+noiseAt(flow.yx*.28+time*.012);
 float shade=1.-smoothstep(0.,5.6,min(min(abs(y+75.),abs(y-21.)),abs(y-116.)));
 float rippleBand=noiseAt(point.xy*.0031+time*.0008);
 base=mix(vec3(.063,.302,.336),vec3(.379,.652,.726),.69+ripple*.37+rippleBand*.56);
 base=mix(base,vec3(.077,.368,.309),.75*smoothstep(.48,.963,radius+ripple*.18));
 base+=smoothstep(.4,.53,ripple+rippleBand*.51)*vec3(.63,.64,.52);
 base*=1.-.53*shade;
 base+=vec3(.28,.29,.21)*smoothstep(.39,.78,ripple);
 // White ribbons, broken by falling streaks, foaming at the foot.
 if(y>175.){
    float steep=1.-smoothstep(.29,.96,n.z);
    float lip=min(abs(y-183.),min(abs(y-209.),abs(y-238.)));
    float toe=min(abs(y-181.),min(abs(y-206.8),abs(y-235.6)));
    vec2 jet=vec2((point.x-center)*.022,(point.z+y)*.0039+.027*time);
    float strand=noiseAt(jet)+.62*noiseAt(jet*vec2(2.5,3.9));
    float water=clamp(steep+.31*(1.-smoothstep(.3,2.24,lip)),0.,1.);
    float foam=1.-smoothstep(.3,2.8,toe+ripple*.84);
    base=mix(base,mix(vec3(.205,.512,.624),vec3(.923,.961,.976),
        smoothstep(-.29,.411,strand+.035)),water);
    base=mix(base,vec3(.958,.98,.969),foam*(.69+.31*ripple));
    n=normalize(mix(n,vec3(0.,-.281,.96),water*.84));
 }
 #endif
 #ifdef OCEAN
 float shore=coast+.82*swell+.25*chop;
 float surf=smoothstep(-.93,.26,shore)*(1.-smoothstep(1.,7.,shore));
 float sandbar=smoothstep(-1.,.25,shore)*(1.-smoothstep(2.,23.,shore+crest*8.));
 float wave=sin(shore*2.68+time*1.9+crest*3.);
 ocean=mix(ocean,vec3(.285,.705,.676),.41*sandbar);
 ocean+=vec3(.68,.64,.521)*surf*smoothstep(.52,.998,wave+.44*chop)*smoothstep(9.,24.,abs(point.x-30.));
 ocean+=vec3(.259,.272,.239)*smoothstep(.75,.97,crest+chop)*sandbar;
 base=ocean;
 #else
 base=mix(base,ocean,salt);
 #endif
 float gleam=pow(max(0.,dot(normalize(sun+eye),normalize(vec3(swell*.147,chop*.084,1.)))),35.);
 base+=gleam*vec3(.39,.294,.2)+pow(1.-max(0.,dot(eye,n)),4.)*vec3(.125,.198,.215);
 variance=.057*chop;spec=.14;
 #elif defined(COUNTRY)
 // Small courses in the slates and stones stay legible on approach.
 float tile=abs(fract(point.z*2.4)-.54);
 float courses=(1.-smoothstep(.031,.107,tile))*(1.-smoothstep(39.,137.,d));
 float roof=smoothstep(.41,.64,n.z)*(1.-smoothstep(.92,.98,n.z));
 variance+=.12*broad-.18*courses*roof;
 #elif defined(GRAVEL)
 variance=.086*small+.34*grain+.11*broad;
 base=mix(base,vec3(.859,.783,.682),.28);
 #endif

 #if defined(BROOK) || defined(POOL) || defined(OCEAN)
 vec2 dropTile=point.xy*1.09;
 vec2 cell=floor(dropTile);
 vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
 seed+=dot(seed,seed.yzx+33.33);
 seed=fract((seed.xxy+seed.yzz)*seed.zyx);
 float moment=fract(time*1.268+seed.z);
 vec2 centre=.31+.38*seed.xy;
 float ring=1.-smoothstep(.0,.034,abs(length(fract(dropTile)-centre)-moment*.3));
 base+=vec3(.351)*climate.z*ring*(1.-moment);
 #endif
 #if defined(BROOK)
 float light=y< -119.?mix(1.,diffuseShadow(n),salt):1.;
 #else
 float light=diffuseShadow(n);
 #endif
 float day=climate.x,dusk=climate.y,rain=climate.z,mist=climate.w;
 float lamps=1.-smoothstep(.24,.87,day-.24*dusk-.08*rain);
 float ndl=dot(n,sun);
 #if defined(MEADOW) || defined(GRAVEL) || defined(BUILD) || defined(TILLED)
 float wet=rain*smoothstep(.05,.73,n.z);
 base*=1.-.131*wet;
 spec+=wet*.112;roughness-=wet*.393;
 #endif
 vec3 c=pow(max(base*(1.+variance),vec3(.0)),vec3(2.2));
 vec3 skyLight=mix(vec3(.20,.148,.089),vec3(.679,.798,.913),n.z*.5+.5);
 vec3 bounce=vec3(.16,.147,.119)*(1.-max(0.,n.z));
 vec3 key=vec3(1.92,1.525,1.04);
 vec3 ambient=mix(vec3(.093,.166,.321),vec3(1.),day);
 skyLight*=ambient*mix(vec3(1.),vec3(.97,.638,.643),.86*dusk);
 skyLight*=mix(vec3(1.),vec3(.76,.853,.996),rain);
 bounce*=ambient;
 key=mix(vec3(.114,.193,.37),mix(key,vec3(2.64,1.074,.39),dusk),day);
 key*=1.-.88*rain-.31*mist*(1.-rain);
 float cloud=texture2D(speckle,point.xy*.000098+vec2(.00051,.00016)*time).r;
 light*=1.-smoothstep(.562,.946,cloud)*(.188+.331*rain);
 vec3 direct=light*key*max(ndl,0.);
 #ifdef FOLIAGE
 float back=pow(max(0.,dot(-eye,sun)),3.);
 float edge=pow(max(0.,1.-abs(dot(n,eye))),2.);
 c*=skyLight*.735+bounce*.55+light*key*(.16+.853*max(ndl,0.)+.35*back);
 c+=ambient*vec3(.184,.131,.035)*light*(.45+.5*back)*edge;
 #else
 #ifdef ROOM
 vec3 warm=vec3(1.,.609,.314)*lamp;
 c*=(.68*skyLight+bounce+vec3(.187,.131,.093)+warm*.81)*occlusion+direct*.18;
 c+=warm*.021;
 #else
 c*=(skyLight+bounce)*occlusion+direct*mix(1.,occlusion,.29);
 #endif
 vec3 halfSun=normalize(sun+eye);
 float glint=pow(max(dot(n,halfSun),0.),mix(12.,230.,pow(1.-roughness,2.)));
 c+=highlights*spec*(key*glint*light+.33*pow(1.-abs(dot(n,eye)),3.));
 vec3 fire=pow(tint.rgb,vec3(1.51))*vec3(2.23,2.03,1.62);
 c+=tint.a*fire*(1.+.39*lamps);
 #ifdef BUILD
 #ifndef ROOM
 if(materialId>3.5&&materialId<4.5){
    float pane=.688+.24*sin(dot(cottage.xy,vec2(2.7,1.3))+floor(location.x*.57)+floor(location.z*.38)*2.);
    c+=vec3(1.99,.842,.182)*lamps*pane*built;
 }
 c+=lamp*lamps*.23*vec3(1.,.438,.151);
 // The oak reveal is in shadow beyond the moving door. A small pool of
 // hall light falls across the stone steps as a neighbour comes home.
 if(entrance.z>0.){
    vec3 q=location-vec3(entrance.xy,1.24);
    if(abs(q.x)<.54 && abs(q.z)<.99 && q.y>.012 && q.y<.24)
       c=mix(c,vec3(.054,.021,.007)+vec3(.25,.083,.017)*lamps,entrance.z);
    c+=vec3(.78,.326,.069)*entrance.z*(.25+lamps)*exp(-1.8*dot(q,q));
 }
 #endif
 #endif
 #ifdef LANTERN
 if(materialId>6.5)c+=lamps*vec3(3.6,1.75,.39);
 #endif
 #endif
 float ao=texture2D(contact,clamp(.5+point.xy/64.,.001,.999)).r;
 c*=1.-(1.-ao)*.886*(1.-smoothstep(0.,.715,point.z));
 float sunHaze=pow(max(dot(sun,-eye),0.),3.);
 float hazeDistance=length(cameraPosition.xy-point.xy)+.084*d;
 vec4 air=airBetween(point,climate,time);
 c+=vec3(1.,.83,.623)*(.011+.165*sunHaze)*smoothstep(6.,44.,hazeDistance)*day*(1.-rain);
 c=mix(c,air.rgb,air.a);
 gl_FragColor=vec4(sqrt(max(c,vec3(0.)))*.49,1.);
}`;
