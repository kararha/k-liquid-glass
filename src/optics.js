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
uniform vec2 resolution;
uniform vec4 box,optic,surface,touch,shape,finish,light;
uniform bool offscreen;
float sq(float x){return x*x;}
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c)*p;}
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
 return length(max(q,vec2(0.)))+min(0.,max(q.x,q.y))-r;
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
 float ds=field(pix-vec2(0.,rad*.077),h,radius,rad);
 vec3 base=original*(1.-.245*exp(-max(ds,0.)/(rad*.19)));
 vec2 z=local(pix,rad,h)/h;
 float pulse=surface.z;
 float spreadScale=mix(1.95,.66,light.z);
 float widthScale=.55+.45*spreadScale;
 vec2 u=(z-vec2(-.016,1.01))*vec2(widthScale,spreadScale);
 vec3 fire=mix(vec3(1.,.44,.02),vec3(.97,.065,.54),smoothstep(-.53,-.135,u.x));
 fire=mix(fire,vec3(.035,.67,1.),smoothstep(-.065,.51,u.x));
 float haze=exp(-sq(u.x*1.88)-sq(u.y*1.49));
 base+=fire*finish.z*pulse*haze*.64;
 if(d>1.15){outColor=vec4(mix(original,base,shape.w),1.);return;}
 vec2 dx=vec2(.75,0.);
 vec2 n=normalize(vec2(
   field(pix+dx,h,radius,rad)-field(pix-dx,h,radius,rad),
   field(pix+dx.yx,h,radius,rad)-field(pix-dx.yx,h,radius,rad))+vec2(.00001));
 float border=max(-d,0.),e=clamp(border/rad,0.,1.);
 float depth=optic.x;
 float b=surface.w;
 float profile=.79*exp(-e*mix(19.,5.8,b))+.21*pow(1.-e,3.);
 float edgeProfile=sin(3.14159*pow(1.-e,mix(9.,2.8,b)));
 // A bevel bends back on itself at grazing angles. Limit the footprint
 // close to the boundary to keep the bevel visible over fine patterns.
 float bend=mix(-profile*1.04, .39*edgeProfile-.91*profile,finish.y);
 vec2 pos=mix(pix,box.xy,optic.w*.50)+n*rad*depth*bend;
 float falloff=exp(-e*5.5), fresnel=exp(-e*25.);
 float blur=log2(1.+rad*optic.y*.168*(1.-fresnel*.68)+edgeProfile*depth*.52);
 float spread=optic.z*rad*.096*(.93*profile+.33*edgeProfile);
 // Blend extra half-texel samples to avoid stair steps from coarse mip levels.
 vec3 glass=vec3(readAt(pos+n*spread,blur).r,readAt(pos,blur).g,readAt(pos-n*spread,blur).b);
 if(blur>1.4) {
   float stepPx=exp2(blur)*.6;
   vec2 t=vec2(stepPx,.33*stepPx);
   vec3 filtered=(readAt(pos+t,blur)+readAt(pos-t,blur)+readAt(pos+vec2(t.y,-t.x),blur)+readAt(pos-vec2(t.y,-t.x),blur))*.25;
   glass=mix(glass,filtered,.6*smoothstep(1.4,3.,blur)*(1.-profile));
 }
 float luminance=dot(glass,vec3(.213,.715,.072));
 glass=mix(vec3(luminance),glass,1.09);
 glass=mix(glass,vec3(.80,.87,1.),.025+.12*optic.y);
 vec2 lamp=mix(normalize(touch.xy-box.xy+vec2(.01)),vec2(cos(light.x),sin(light.x)),light.y);
 float a=dot(n,lamp);
 float gleam=pow(max(a,0.),3.1)+.78*pow(max(-a,0.),6.);
 float hot=exp(-length((pix-touch.xy)/rad)*2.9);
 float rim=exp(-sq((border-max(.64,rad*.011))/max(.83,rad*.012)));
 float secondary=exp(-abs(e-.038)*94.);
 float deep=finish.x;
 float side=clamp(dot(z,lamp)*.61+.49,0.,1.);
 glass=mix(glass,vec3(.06,.093,.182),deep*(.97-.26*side));
 glass+=deep*(pow(side,3.)*.58+.008)*vec3(.96,.98,1.);
 glass*=1.-.19*exp(-abs(e-.068)*23.)-.18*fresnel;
 float silver=surface.y;
 float outer=exp(-abs(e-.024)*48.);
 float softRing=exp(-abs(e-.08)*17.);
 float shoulder=pow(max(0.,1.-abs(a)),3.);
 glass*=1.-silver*(outer*(.4+.4*shoulder)+.26*softRing*shoulder);
 glass+=silver*vec3(.62,.72,.99)*(.045*falloff+.18*fresnel)*(.36+gleam);
 glass+=silver*vec3(.64,.77,1.)*(optic.z*.14*secondary+deep*.32*exp(-abs(e-.06)*16.));
 float spec=surface.y*((.08+.96*gleam)*rim+(.014+.19*gleam)*fresnel+
        .23*pow(max(0.,a),4.)*profile+hot*(.026+profile*.21));
 glass+=vec3(.96,.99,1.)*spec;
 float stroke=exp(-sq((e-.149)/.045))*pow(max(0.,-a),17.);
 glass+=silver*(.17*stroke+.12*secondary*gleam)*vec3(.76,.88,1.);
 glass+=silver*hot*exp(-abs(e-.26)*27.)*.34;
 float tension=length(touch.zw);
 vec2 stretch=(pix-touch.xy)/rad;
 float streak=exp(-sq((stretch.x-.46)*2.15)-sq((e-.155)*26.));
 glass+=streak*tension*silver*.53*vec3(.74,.89,1.);
 vec2 jewel=turn((pix-box.xy)/rad,-light.x)-vec2(-.723,.18);
 glass+=finish.w*(.77*exp(-sq(jewel.x*45.)-sq(jewel.y*17.))+.21*exp(-dot(jewel,jewel)*74.));
 vec2 sineGlow=(z-vec2(-.006,1.02))*vec2(widthScale,spreadScale);
 float emission=exp(-sq(sineGlow.x*1.53)-sq(sineGlow.y*1.38));
 float glowStrength=clamp(pulse*emission*1.2,0.,1.);
 glass=mix(glass,fire+.16*glass,.86*glowStrength);
 glass+=glowStrength*vec3(.26,.239,.32);
 glass+=pulse*sq(emission)*vec3(.07,.08,.12);
 glass+=deep*vec3(.12,.15,.24)*pow(max(-a,0.),5.)*falloff*silver;
 vec3 finalColor=mix(base,glass,1.-smoothstep(-.87,.87,d));
 outColor=vec4(mix(original,finalColor,shape.w),1.);
}`;
