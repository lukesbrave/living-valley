// One column of air per sightline. Integrate an exponential layer from
// the lower endpoint upwards, including the limit for a horizontal ray.
// The thin upper haze softens ridges above the denser ground mist.
export const atmosphere=`
vec4 airBetween(vec3 p, vec4 sky, float t){
 vec3 ray=cameraPosition-p;
 float d=length(ray),height=max(0.,cameraPosition.z);
 float low=max(0.,min(cameraPosition.z,p.z));
 float span=abs(ray.z)/28.;
 float column=d*exp(-low/28.)*(span<.01?1.-span*.5:(1.-exp(-span))/span);
 float farAir=d/(1.+.024*max(0.,height-19.));
 float rim=smoothstep(320.,690.,length(p.xy));
 float base=max(.956*rim,.61*smoothstep(47.,188.,farAir));
 // Slowly moving banks stay attached to the meadows through zooms and
 // focus pulls. Look part-way up the ray within the lower layer.
 vec2 uv=p.xy+ray.xy*min(.42,11./max(1.,abs(ray.z)))-vec2(.54,.19)*t;
 float bank=1.+.24*sin(dot(uv,vec2(.045,.023))+.78*sin(.083*uv.y))
              +.13*sin(dot(uv,vec2(-.092,.118)));
 float mist=sky.w*(1.-exp(-.0122*bank*max(0.,column-2.)-.00031*d));
 float rain=sky.z*.82*(1.-exp(-.0075*max(0.,column-6.)-.00017*d));
 float coverage=1.-(1.-base)*(1.-mist)*(1.-rain);
 vec3 veil=mix(vec3(.394,.555,.66),mix(vec3(.843,.807,.651),vec3(.743,.818,.877),
             smoothstep(24.,116.,height)),smoothstep(343.,609.,length(p.xy)));
 veil=mix(veil,vec3(1.,.558,.308),sky.y*.74);
 veil=mix(veil,vec3(.45,.527,.59),sky.z*.831);
 veil=mix(veil,vec3(.751,.783,.764),sky.w);
 veil*=mix(vec3(.089,.133,.264),vec3(1.),sky.x);
 return vec4(veil,coverage);
}`;
