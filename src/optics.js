// Coordinates use the top-left of the supplied scene, in drawing-buffer pixels.
export const vertex = `#version 300 es
void main(){
 vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(2.*pos-1.,0.,1.);
}`;
export const fragment = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D scene;
uniform sampler2D environment;
uniform vec4 lighting,wave;
uniform float inkContrast;
uniform vec2 resolution;
uniform vec4 box,optic,surface,touch,shape,finish,volume;
uniform vec3 light;
uniform vec2 velocity;
uniform bool offscreen;
float sq(float x){return x*x;}
vec2 direction(vec2 p){return p/max(.0001,length(p));}
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c)*p;}
// Finite wave packet. Its front travels in radius units and fades to zero
// at one second. Time is an explicit input, so skipping frames is safe.
float ripple(vec2 p,float rad){
 if(wave.w<=0. || wave.z<=0. || wave.z>=1.) return 0.;
 float phase=length(p-wave.xy)/rad-6.4*wave.z;
 float energy=smoothstep(0.,.055,wave.z)*sq(1.-wave.z);
 return wave.w*energy*exp(-sq(phase*1.3))*cos(phase*7.6);
}
vec2 local(vec2 p,float rad,vec2 h){
 vec2 delta=(p-touch.xy)/rad;
 vec2 v=turn(p-box.xy-touch.zw*rad*.54*exp(-dot(delta,delta)*.91),-shape.x);
 v.x-=v.y*shape.y;
 float waist=1.-smoothstep(0.,1.,abs(v.x)/max(1.,h.x));
 v.y*=1.+shape.z*waist;
 return v;
}
float field(vec2 p,vec2 h,float r,float rad){
 vec2 q=abs(local(p,rad,h))-h+r;
 return length(max(q,vec2(0.)))+min(0.,max(q.x,q.y))-r-rad*.057*ripple(p,rad);
}
// Return the ray's displacement in radii for a given position on the cap.
vec2 transmitted(float s,float power,vec2 n,vec2 flow,out vec3 normal){
 float cap=pow(max(.00001,1.-pow(s,power)),1./power);
 vec2 slope=vec2(pow(s,power-1.),pow(cap,power-1.));
 normal=normalize(vec3(n*slope.x-flow*.18*slope.y,slope.y));
 vec3 ray=refract(vec3(0.,0.,-1.),normal,1./volume.y);
 float strain=clamp(dot(flow,n),-1.,1.)*s;
 float path=volume.x*(.56+.44*cap)*mix(1.8,3.78,finish.y)*(1.-.22*strain);
 float shoulder=.24+1.22*s*s*s-.62*sin(3.14159265*s);
 return ray.xy/max(.18,-ray.z)*path*optic.x*mix(1.,shoulder,finish.y);
}
vec3 readAt(vec2 pt,float lod){
 // Mirror off-canvas samples to avoid smearing a single edge texel.
 vec2 v=1.-abs(mod(pt/resolution,2.)-1.);
 return textureLod(scene,v,lod).rgb;
}
void main(){
 vec2 pix=vec2(gl_FragCoord.x,offscreen?gl_FragCoord.y:resolution.y-gl_FragCoord.y);
 vec2 h=box.zw*.5;
 float rad=max(1.,min(h.x,h.y)), radius=max(.01,rad*surface.x);
 float d=field(pix,h,radius,rad);
 vec3 original=readAt(pix,0.);
 float thick=volume.x, ior=volume.y, mirror=volume.z, response=volume.w;
 vec2 motion=velocity*response;
 float ds=field(pix-vec2(0.,rad*(.034+.047*thick)),h,radius,rad);
 vec3 base=original*(1.-(.09+.18*thick)*exp(-max(ds,0.)/(rad*(.11+.085*thick))));
 vec2 z=local(pix,rad,h)/h;
 float pulse=surface.z;
 vec2 u=(z-vec2(-.035,1.02))*vec2(mix(1.32,.9,light.z),mix(1.93,.62,light.z));
 vec3 fire=mix(vec3(1.,.52,.055),vec3(1.,.13,.54),smoothstep(-.34,.01,u.x));
 fire=mix(fire,vec3(.025,.71,1.),smoothstep(-.08,.48,u.x));
 float haze=exp(-sq(u.x*1.93)-sq(u.y*1.48));
 base+=fire*finish.z*pulse*haze*.72;
 if(d>1.15){outColor=vec4(mix(original,base,shape.w),1.);return;}

 // Differentiate the deformed outline in screen space, including shear and pull.
 vec2 dx=vec2(.75,0.);
 // Round the normal field a little on sharp panels without changing coverage.
 float nr=max(radius,rad*.34);
 vec2 n=direction(vec2(field(pix+dx,h,nr,rad)-field(pix-dx,h,nr,rad),
                 field(pix+dx.yx,h,nr,rad)-field(pix-dx.yx,h,nr,rad)));
 float border=max(-d,0.), e=clamp(border/rad,0.,1.);
 float depth=optic.x, frost=optic.y, silver=surface.y, deep=finish.x;
 vec2 stretch=(pix-touch.xy)/rad;
 float load=exp(-dot(stretch,stretch)*.94);
 vec2 flow=motion+touch.zw*load*response*.68;
 float swell=ripple(pix,rad);
 flow+=direction(pix-wave.xy)*swell*.86;

 // Superellipse cross-section. The cap meets the flat face with zero slope.
 // Fade before the SDF's inside corners where the normal is ambiguous.
 float power=mix(6.4,2.05,surface.w);
 float span=mix(.46,1.,finish.y)*max(.34,surface.x);
 float s=max(0.,1.-e/span);
 vec3 normal;
 vec2 travel=transmitted(s,power,n,flow,normal);
 float strain=clamp(dot(flow,n),-1.,1.)*s;
 vec2 offset=rad*travel;
 vec2 pos=mix(pix,box.xy,optic.w*.50)+offset;
 // Estimate the spacing of adjacent rays across the bevel. Concentrate
 // illumination only where they converge, with a bounded peak at a fold.
 float focus=0.;
 if(lighting.z>0. && s>0. && depth*thick>0. && ior>1.){
   float stepS=min(s,max(.017,.95/(span*rad)));
   vec3 unused;
   vec2 adj=transmitted(s-stepS,power,n,flow,unused);
   float spacing=abs(1.+dot(travel-adj,n)/max(stepS*span,.00001));
   focus=(1.-smoothstep(.08,.93,spacing))*smoothstep(0.,.1,s);
 }

 // Sample the transmitted ray with a narrow spectrum and softer interior.
 float grazing=clamp(1.-normal.z,0.,1.);
 float rough=rad*frost*mix(.116,.025,grazing);
 float blur=log2(1.+rough+length(offset)*.011+grazing*grazing*depth*thick*2.);
 vec2 spread=-offset*optic.z*(.041+.043*grazing);
 vec3 glass=vec3(readAt(pos+spread,blur).r,readAt(pos,blur).g,readAt(pos-spread,blur).b);
 if(blur>1.4){
   vec2 t=exp2(blur)*vec2(.49,.22), b=vec2(t.y,-t.x);
   float fine=blur-.68;
   vec3 filtered=(readAt(pos+t,fine)+readAt(pos-t,fine)+readAt(pos+b,fine)+readAt(pos-b,fine))*.25;
   glass=mix(glass,filtered,.68*smoothstep(1.4,2.4,blur)*(1.-grazing));
 }
 float luminance=dot(glass,vec3(.213,.715,.072));
 glass=mix(vec3(luminance),glass,1.07);
 glass=mix(glass,vec3(.8,.87,1.),.014+.10*frost);
 glass=mix(glass,vec3(.067,.082,.149),deep*(.87+.12*thick));

 // The local low-frequency exposure comes only from the transmitted scene.
 // It stays independent of the brightness of the optional lighting texture.
 vec3 nearby=readAt(pix,log2(1.+rad*.42));
 float ambient=dot(nearby,vec3(.213,.715,.072));
 float bright=lighting.w*smoothstep(.36,.91,ambient);
 float shade=lighting.w*(1.-smoothstep(.09,.43,ambient));
 glass*=1.-bright*(.055+.25*deep);
 vec3 bounced=reflect(vec3(0.,0.,-1.),normal);
 vec2 envUV=pix+rad*(bounced.xy*(.6+thick)+.27*flow);
 vec3 env=readAt(envUV,log2(1.+rad*(.04+frost*.13)));
 if(lighting.x>0. && mirror>0.){
   vec2 pano=vec2(.5+(atan(bounced.x,bounced.z+.000001)+lighting.y)/6.2831853,
                  .5+asin(clamp(bounced.y,-1.,1.))/3.14159265);
   float mapWidth=float(textureSize(environment,0).x);
   vec3 studio=textureLod(environment,pano,log2(1.+mapWidth*(.002+frost*.012))).rgb;
   env=mix(env,studio,lighting.x);
 }
 float f0=sq((ior-1.)/(ior+1.));
 float fresnel=f0+(1.-f0)*pow(grazing,5.);
 float band=exp(-e*mix(42.,16.,thick));
 glass=mix(glass,env,mirror*min(.94,fresnel+.46*grazing+.20*band));

 // A long key light rolls around the cap. The far rim catches the fill.
 vec2 toLight=touch.xy-box.xy;
 vec2 lamp=mix(direction(toLight),vec2(cos(light.x),sin(light.x)),light.y);
 lamp=direction(lamp+.42*flow);
 vec2 face=turn(z,shape.x);
 vec2 edge=direction(n+face*.47);
 float a=clamp(dot(edge,lamp),-1.,1.);
 float key=pow(max(0.,a),3.), fill=pow(max(0.,-a),5.);
 float side=clamp(dot(face,lamp)*.58+.45,0.,1.);
 float canopy=smoothstep(.44,1.20,side)*(.77+.23*thick);
 float rim=exp(-sq((border-max(.72,rad*.015))/max(.78,rad*(.011+.005*deep))));
 float inside=exp(-sq((e-.037-.035*thick)/(.009+.019*thick)));
 float bevel=exp(-e*8.);
 float line=exp(-abs(e-.039)*58.);
 float hot=exp(-length(stretch)*2.9);
 vec3 ice=vec3(.72,.84,1.);
 glass*=max(.1,1.-(.31+.53*thick+.16*bright)*band-.44*line*(1.-key));
 glass*=1.-.44*deep*mirror*exp(-sq((e-.046)/.023));
 glass+=silver*deep*(.78*canopy*vec3(1.,.975,.95)+.16*fill*bevel*ice);
 vec3 specular=silver*vec3(.96,.99,1.)*((.32+.22*deep+.45*key+1.14*fill)*rim+
       (.016+.11*key+.035*fill)*band+.22*key*bevel+hot*(.012+.16*grazing));
 specular+=silver*ice*(.16*inside*(.18+fill+.45*key)+.065*line*key+.025*bevel);
 // A second, slightly dispersed internal reflection gives the rim a bright
 // partner and a dark gap. Its separation scales with the path through glass.
 float distanceToLip=border-rad*(.025+.052*thick)*(1.-strain*.3);
 float fringe=rad*optic.z*.032;
 vec3 caustic=(vec3(distanceToLip)+vec3(fringe,.0,-fringe))/max(.83,rad*.012);
 specular+=exp(-caustic*caustic)*mirror*silver*(.19+.32*key+.43*fill)*ice*thick;
 // Limit the concentrated bands on long flat edges. Curved ends focus
 // along both axes, while straight runs behave like cylindrical lenses.
 vec2 corner=abs(z*h)-h+radius;
 float curved=smoothstep(-.24,.36,min(corner.x,corner.y)/rad);
 vec3 lit=mix(ice,env,.52);
 specular+=focus*lighting.z*thick*(.08+.92*curved)*(.1+.27*key+.21*fill)*lit;
 specular+=mirror*env*(rim*.36+inside*.12+bevel*.09);
 // Local stress catches a short streak just inside a pulled boundary.
 float tension=min(1.,length(touch.zw))*response;
 float arc=dot(stretch,vec2(-n.y,n.x))-.88;
 float streak=exp(-sq(arc*1.97)-sq((e-.28-flow.y*.03-.08*arc)*32.));
 specular+=streak*tension*silver*1.5*ice*sqrt(load);
 specular+=max(0.,swell)*silver*ice*(.13+.44*bevel);
 specular*=1.+.28*shade-.34*bright;
 vec2 jewel=vec2(dot(face,lamp),dot(face,vec2(-lamp.y,lamp.x)))-vec2(-.65,.19);
 glass+=finish.w*(.74*exp(-sq(jewel.x*47.)-sq(jewel.y*31.))+.18*exp(-dot(jewel,jewel)*94.));

 // Soft emission sits behind the front reflection and stays off the ink layer.
 float emission=exp(-sq((u.x+.065)*1.3)-sq(u.y*1.25));
 float glow=clamp(pulse*emission*1.96,0.,1.)*(1.-.6*band);
 vec3 lightColor=mix(fire,vec3(1.,.89,.93),.51*sq(emission));
 glass=mix(glass,lightColor+.19*glass,.91*glow)+glow*vec3(.13,.14,.19);
 // Optional local contrast for light text. Reduce the bright transmitted
 // background, leaving the specular rim and the separate ink layer alone.
 float limit=lighting.w*inkContrast*smoothstep(.53,.84,ambient)*smoothstep(.04,.3,e);
 glass*=1.-vec3(.645,.605,.535)*limit;
 glass+=specular;
 vec3 finalColor=mix(base,glass,1.-smoothstep(-.87,.87,d));
 outColor=vec4(mix(original,finalColor,shape.w),1.);
}`;
