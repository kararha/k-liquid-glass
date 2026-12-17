// All distances are in drawing-buffer pixels. Input positions use a top-left origin.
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
uniform vec4 box;
uniform vec4 optic;
uniform vec4 surface;
uniform vec4 touch;
float field(vec2 p,vec2 h,float r,vec2 light,float rad){
 vec2 b=p-box.xy;
 float local=exp(-dot(p-light,p-light)/max(1.,rad*rad*1.43));
 b-=touch.zw*rad*.53*local;
 vec2 q=abs(b)-h+r;
 return length(max(q,vec2(0.)))+min(0.,max(q.x,q.y))-r;
}
vec3 readAt(vec2 pt,float lod){
 return textureLod(scene,clamp(pt/resolution,vec2(0.),vec2(1.)),lod).rgb;
}
void main(){
 vec2 pix=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);
 vec2 halfSize=box.zw*.5;
 float rad=max(1.,min(halfSize.x,halfSize.y));
 float radius=max(.01,rad*surface.x);
 vec2 light=touch.xy;
 float d=field(pix,halfSize,radius,light,rad);
 float shadeField=field(pix-vec2(0.,rad*.13),halfSize,radius,light,rad);
 vec3 sceneColor=readAt(pix,0.);
 vec3 base=sceneColor*(1.-.28*exp(-max(0.,shadeField)/(rad*.2)));
 if(d>1.25){outColor=vec4(base,1.);return;}
 vec2 dx=vec2(.75,0.);
 vec2 n=normalize(vec2(
   field(pix+dx,halfSize,radius,light,rad)-field(pix-dx,halfSize,radius,light,rad),
   field(pix+dx.yx,halfSize,radius,light,rad)-field(pix-dx.yx,halfSize,radius,light,rad))+vec2(.00001));
 float border=max(-d,0.);
 float e=border/rad;
 float falloff=exp(-e*4.8);
 float bevel=pow(max(0.,1.-e),2.6);
 float profile=.85*exp(-e*11.8)+.15*bevel;
 float fresnel=exp(-e*26.);
 vec2 shift=n*rad*optic.x*profile*1.19;
 vec2 pos=mix(pix,box.xy,optic.w*.47)-shift;
 float blur=log2(1.+rad*optic.y*.155*(1.-fresnel*.88));
 float spread=optic.z*rad*.057*profile;
 vec3 glass=vec3(readAt(pos+n*spread,blur).r,readAt(pos,blur).g,readAt(pos-n*spread,blur).b);
 float luminance=dot(glass,vec3(.213,.715,.072));
 glass=mix(vec3(luminance),glass,1.06);
 glass=mix(glass,vec3(.83,.91,1.),.025+.23*optic.y);
 vec2 lightVector=normalize(light-box.xy+vec2(.01));
 float a=dot(n,lightVector);
 float gleam=pow(max(a,0.),3.5)+.94*pow(max(-a,0.),5.);
 float hot=exp(-length((pix-light)/rad)*2.6);
 float rim=exp(-pow(abs(border-max(.65,rad*.012))/max(.9,rad*.012),2.));
 float secondary=exp(-abs(e-.055)*95.);
 float darkBand=exp(-abs(e-.092)*24.);
 glass*=1.-.27*darkBand-.11*fresnel;
 glass+=vec3(.74,.88,1.)*(.06*falloff+.32*fresnel)*(.28+gleam);
 glass+=vec3(1.,.995,.96)*optic.z*.09*secondary;
 glass+=optic.z*.02*vec3(.25,.47,1.);
 float sheen=pow(max(0.,dot(n,normalize(vec2(-.4,.91)))),13.);
 glass+=vec3(.55,.75,.94)*surface.y*sheen*falloff*.27;
 glass+=surface.y*((.225+.94*gleam)*rim+(.014+.23*gleam)*fresnel+
        .18*pow(max(0.,a),4.)*profile+hot*(.09+profile*.37));
 float caustic=exp(-abs(e-.15)*10.)*pow(max(0.,-a),5.);
 glass+=vec3(.37,.64,.9)*caustic*.36*surface.y;
 vec2 z=(pix-box.xy)/halfSize;
 float g=exp(-4.8*dot(z-vec2(0.,.85),z-vec2(0.,.85)));
 glass+=surface.z*g*(vec3(.83,.19,.6)+vec3(-.63,.29,.4)*z.x);
 outColor=vec4(mix(base,glass,1.-smoothstep(-.9,.9,d)),1.);
}`;
