// Real-time planet. Terrain is a local heightfield on the sphere, with its own normals,
// parallel-transported camera, dynamic atmosphere and a separate illuminated cloud shell.
(()=>{
'use strict';
const {R,dot,mul,add,norm,cross,blend,mixn,dist,sphere,east,project}=Atlas;
const {PI,min,max,sin,cos,abs,hypot}=Math;
const {clamp,mix,soft}=Rift;
const vertex=`
precision highp float;
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aTex;
uniform vec3 eye,F,U,S;
uniform vec2 focus,offset;
uniform float kind;
varying vec3 P,N;
varying vec2 T;
void main(){
 T=aTex;P=aPos;N=aNormal;
 if(kind<0.0){
   gl_Position=vec4(aPos.xy,.999998,1.);
 }else{
   vec3 q=aPos-eye;
   float z=dot(F,q);
   gl_Position=vec4(dot(S,q)*focus.x,dot(U,q)*focus.y,z*1.000047-1.9,z);gl_Position.xy+=offset*z;
 }
}`;
const fragment=`
precision highp float;
uniform vec3 eye,F,U,S,sun;
uniform vec2 focus,offset;
uniform sampler2D photo,clouds,grain;
uniform float kind,radius,now,orbit,sector,aurora;
varying vec3 P,N;
varying vec2 T;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float wave(vec3 p){
 vec3 v=normalize(p);
 vec3 m=abs(v);m=m*m*m;
 vec3 s=vec3(texture2D(clouds,v.zy*.87+vec2(.19+now*.00074,.54)).r,texture2D(clouds,v.xz*1.033+vec2(.064,.61+now*.00061)).r,texture2D(clouds,v.xy*.731+vec2(.72+now*.00087,.45)).r);
 return dot(m,s)/max(.001,m.x+m.y+m.z);
}
vec3 sky(vec3 dir,vec3 up){
 float h=sat(dot(dir,up)+.22);
 float day=smoothstep(-.27,.32,dot(sun,up));
 float a=max(dot(dir,sun),0.);
 vec3 dusk=mix(vec3(.042,.071,.19),vec3(.89,.52,.33),day);
 vec3 blue=mix(vec3(.032,.16,.394),vec3(.17,.56,.948),day);
 vec3 horizon=mix(vec3(.019,.092,.23),vec3(.77,.898,1.),day);
 horizon=mix(horizon,dusk,(1.-smoothstep(.07,.61,abs(dot(sun,up))))*.63);
 blue*=.22+.78*day;
 vec3 col=mix(horizon,blue,pow(h,.63));
 col+=vec3(1.,.65,.27)*(pow(a,9.)*.32+pow(a,220.)*.8+pow(a,2300.)*2.1);
 return col;
}
vec3 space(vec3 dir){
 vec3 q=dir+vec3(0.,.0001,.0);
 vec2 uv=vec2(atan(q.z,q.x),asin(clamp(q.y,-.9999,.9999)));
 vec2 b=uv*328.;
 float a=hash(floor(b));
 float lum=smoothstep(.989,1.,a)*pow(sat(1.-length(fract(b)-.5)*2.1),2.);
 b=uv*111.;
 float fl=smoothstep(.993,1.,hash(floor(b)))*pow(sat(1.-length(fract(b)-.5)*2.),3.);
 float dust=texture2D(clouds,uv*.61).r;
 float band=exp(-abs(dir.y+.56*dir.x-.14)*4.6);
 return vec3(.004,.009,.037)+vec3(.095,.153,.29)*band*(dust+.09)+lum*.87+fl*vec3(.86,1.27,1.67);
}
void main(){
 vec3 V=normalize(eye),beam=normalize(F+S*((T.x-offset.x)/focus.x)+U*((T.y-offset.y)/focus.y));
 float above=length(eye)-radius;
 float thin=smoothstep(530.,2880.,above);
 if(kind<0.){
   float b=dot(eye,beam);
   float h=length(eye+beam*max(0.,-b))-radius;
   vec3 rimDir=normalize(eye+beam*max(0.,-b));
   float day=smoothstep(-.29,.28,dot(rimDir,sun));
   vec3 atmosphere=mix(vec3(.06,.18,.56),vec3(.21,.61,1.),day);
   float a=sat(dot(beam,sun));
   vec3 vacuum=space(beam)+vec3(1.,.789,.491)*(.14*pow(a,14.)+.34*pow(a,146.)+2.1*pow(a,3260.));
   vec3 outc=mix(sky(beam,V),vacuum,thin);
   float glow=exp(-max(0.,h)*.012);
   outc+=glow*atmosphere*mix(.24,1.52,thin);
   float storm=wave(beam*1.35+V*.51);
   outc=mix(outc,vec3(1.,.954,.926)*(.21+.79*day),storm*(1.-thin)*.77);
   if(aurora>.0){
    float u=beam.x*8.+beam.z*7.+now*.24;
    float arc=abs(dot(beam,V)-.24-.089*sin(u)-.06*sin(u*2.39));
    outc+=vec3(.08,.83,.55)*exp(-arc*12.)*(.55+.19*sin(u*27.)+.22*sin(u*14.+now))*aurora;
   }
   gl_FragColor=vec4(outc,1.);return;
 }
 vec3 p=normalize(P),n=normalize(N),toEye=normalize(eye-P);
 float viewAngle=sat(dot(p,toEye));
 float daylight=dot(sun,p),day=smoothstep(-.24,.25,daylight);
 float direct=max(0.,dot(n,sun));
 float height=length(P)-radius;
 float range=length(eye-P);
 float shadow=wave(p+sun*.043);
 float scatter=pow(1.-viewAngle,4.8);
 float noon=sat(daylight*1.65);
 vec3 ambient=mix(vec3(.22,.267,.43),vec3(.59,.663,.761),day);
 vec3 lit=ambient+vec3(1.,.88,.684)*direct*.718*day;
 vec3 albedo=texture2D(photo,T).rgb;
 vec3 outc;
 if(kind>2.5){
   bool roof=T.y<0.;
   vec3 refl=reflect(-toEye,n);
   float pattern=hash(floor(T));
   vec2 u=fract(T);
   float windowPane=smoothstep(.028,.127,min(u.x,1.-u.x))*smoothstep(.082,.17,min(u.y,1.-u.y));
   outc=roof?vec3(.476,.498,.538)*lit:mix(vec3(.107,.117,.14)*lit,sky(refl,p)*.59+vec3(.026,.051,.085),windowPane);
   outc+=pow(sat(dot(refl,sun)),120.)*vec3(1.,.697,.34);
   if(!roof){
    outc+=windowPane*step(.64,pattern)*mix(vec3(.39,.89,1.),vec3(1.,.64,.258),hash(floor(T/4.)))*(.98-.81*day);
    outc+=vec3(.14,.75,1.)*step(.978,hash(vec2(floor(T.x),0.)))*(.53-.37*day);
   }
 }else if(kind>1.5){
   float a=wave(P);
   float up=dot(p,toEye);
   float shading=wave(P+sun*135.);
   float coverage=(1.-exp(-a*2.43))*mix(.43,1.,thin);
   vec3 tint=mix(vec3(.128,.202,.36),vec3(.67,.813,.98),day);
   outc=tint+(day*.42+.08)*vec3(1.,.864,.782)*(1.-shading);
   gl_FragColor=vec4(outc,coverage*sat(abs(up)*5.7));return;
 }else{
   float wet=kind<.5?1.:1.-smoothstep(-.25,3.8,height);
   vec2 uv=vec2(P.x+.48*P.y,P.z+P.y*.54);
   float m=texture2D(grain,uv*.012).r;
   vec3 terrain=albedo*lit*clamp(1.+(m-.224)*1.17,.75,1.31);
   if(sector>2.5&&sector<3.5){
    float lava=smoothstep(.18,.57,albedo.r-albedo.b);
    terrain+=vec3(.84,.24,.021)*lava*(.78+.088*sin(now*3.4+uv.x*.037));
   }
   if(sector>1.5&&sector<2.5)terrain+=vec3(.95,.54,.24)*step(.778,hash(floor(uv*.22)))*sat(.8-day)*albedo.r;
   float w1=texture2D(grain,uv*.004+vec2(now*.012,now*.004)).r;
   float w2=texture2D(grain,uv.yx*.029+vec2(-now*.031,now*.013)).r;
   vec3 oceanN=normalize(p+vec3(w1-.243,m-.243,w2-.243)*1.84*(1.-thin*.88));
   vec3 ray=reflect(-toEye,oceanN);
   float spec=sat(dot(sun,ray));
   vec3 sea=mix(vec3(.004,.039,.119),vec3(.002,.188,.362),day);
   float edge=smoothstep(.0,.052,min(min(1.-T.x,T.x),min(1.-T.y,T.y)));
   float shallows=smoothstep(.12,.75,albedo.g);
   if(kind>.5)sea=mix(sea,albedo*vec3(.74,1.03,1.04)*(.26+.74*day),edge*shallows*.97);
   sea+=vec3(.825,.98,1.)*(pow(spec,570.)*1.45+pow(spec,39.)*.22)*day;
   sea+=vec3(.102,.269,.37)*sat(.32+(w1+w2-.49)*1.86)*day*(1.-thin)*.42;
   sea=mix(sea,sky(ray,p),pow(1.-viewAngle,3.2)*.42*(1.-thin));
   outc=mix(terrain,sea,wet)*(1.-shadow*.36);
 }
 float mist=(1.-exp(-range*.000316))*(1.-thin);
 mist*=1.-.39*sat(height*.002);
 outc=mix(outc,sky(-toEye,p),mist*.79);
 outc+=vec3(.124,.409,.95)*scatter*(.33+.59*day)*thin;
 outc=pow(max(outc,vec3(0.)),vec3(1.025,1.017,1.01));
 gl_FragColor=vec4(outc,1.);
}`;
function camera(eye,F,up,fov,roll=0){
 F=norm(F);
 let a=norm(cross(F,up)),b=norm(cross(a,F)),S=add(mul(a,cos(roll)),b,sin(roll)),U=cross(S,F);
 return {eye,F,U,S,fov}
}
function mapCamera(lon,lat,w,h){
 let n=sphere(lon,lat),up=cross(n,east(lon));
 let focal=min(w,h)*.974,dist=R*hypot(focal/(min(w,h)*(w>h*1.2?.374:.393)),1);
 return camera(mul(n,dist),mul(n,-1),up,focal)
}
function flightCamera(r,w,h,fp){
 let v=r.face,n=r.pos,bank=r.roll*(fp?-.51:-.205);
 let s=norm(add(n,v,-.037)),ground=r.ground(s);
 let height=max(r.alt+(fp?1:54),ground+44);
 let eye=add(mul(n,R+height),v,fp?0:-128);
 let drop=max(-.58,min(-.028,-.28-(r.alt-148)*.00039+r.pitch*.64));
 if(fp)drop+=.112;
 return camera(eye,add(v,n,drop),n,min(h*.89,w*1.034)*(1-r.boost*.13),bank)
}
function projectXY(C,obj,w,h){
 let p=add(obj,C.eye,-1),z=dot(p,C.F),s=C.fov/max(.1,z);
 return [w*.5*(1+(C.off?.[0]||0))+s*dot(C.S,p),h*.5*(1-(C.off?.[1]||0))-s*dot(C.U,p),s,z];
}
class Planet{
 constructor(canvas,pics,isles){
  const g=this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!g)throw Error('WebGL unavailable');
  const p=g.createProgram();
  for(let [type,src]of[[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
    let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(p,s)
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  g.useProgram(p);this.canvas=canvas;
  this.uniforms=Object.fromEntries('eye F U S focus offset sun kind radius orbit now sector aurora photo grain clouds'.split(' ').map(k=>[k,g.getUniformLocation(p,k)]));
  this.attrib=['aPos','aNormal','aTex'].map(k=>g.getAttribLocation(p,k));
  for(let i of this.attrib)g.enableVertexAttribArray(i);
  this.tex={};
  for(let key of ['wild','icecap','delta','ember','vapor','tarmac']){
    const t=this.tex[key]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,pics[key]);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    for(let key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.MIRRORED_REPEAT)
  }
  const U=this.uniforms;
  g.uniform1i(U.photo,0);g.uniform1i(U.clouds,1);g.uniform1i(U.grain,2);g.uniform1f(U.radius,R);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tex.vapor);
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.tex.tarmac);
  g.activeTexture(g.TEXTURE0);
  const mesh=m=>{
   let v=g.createBuffer(),i=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,m.v,g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.idx,g.STATIC_DRAW);
   return {v,i,count:m.idx.length}
  };
  this.sky=mesh({v:new Float32Array([-1,-1,0,0,0,1,-1,-1,3,-1,0,0,0,1,3,-1,-1,3,0,0,0,1,-1,3]),idx:new Uint16Array([0,1,2])});
  let sea=Atlas.lod();this.sea=mesh(sea);
  for(let i=0;i<sea.v.length;i+=8)for(let j=0;j<3;j++)sea.v[i+j]=sea.v[i+3+j]*(R+963);
  this.clouds=mesh(sea);
  this.land=isles.map(x=>mesh(x.mesh));this.city=mesh(isles[2].blocks);this.isles=isles;
  g.depthFunc(g.LEQUAL);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
 }
 piece(mesh,key,kind,sector=-1){
   const g=this.gl;
   g.uniform1f(this.uniforms.kind,kind);g.uniform1f(this.uniforms.sector,sector);
   g.bindTexture(g.TEXTURE_2D,this.tex[key]);
   g.bindBuffer(g.ARRAY_BUFFER,mesh.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,mesh.i);
   for(let i=0;i<3;i++)g.vertexAttribPointer(this.attrib[i],i===2?2:3,g.FLOAT,false,32,i*12);
   g.drawElements(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0)
 }
 draw(C,tm,sun,aurora=0){
   const g=this.gl,U=this.uniforms,{width:w,height:h}=this.canvas;
   g.viewport(0,0,w,h);g.clearColor(.01,.018,.053,1);
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   for(let name of ['eye','F','S','U'])g.uniform3fv(U[name],C[name]);
   g.uniform2fv(U.offset,C.off||[0,0]);g.uniform3fv(U.sun,sun);g.uniform2f(U.focus,2*C.fov/w,2*C.fov/h);
   g.uniform1f(U.now,tm);g.uniform1f(U.aurora,aurora);
   g.disable(g.DEPTH_TEST);this.piece(this.sky,'vapor',-1);
   g.enable(g.DEPTH_TEST);
   let n=norm(C.eye),above=Math.sqrt(dot(C.eye,C.eye))-R;
   this.piece(this.sea,'wild',0);
   for(let i=0;i<this.land.length;i++){
    let land=this.isles[i];
    if(dot(land.up,n)<(above>1700?-.75:above>600?-.21:.005))continue;
    this.piece(this.land[i],land.name,1,i);
    if(i===2)this.piece(this.city,'delta',3)
   }
   g.depthMask(false);g.enable(g.BLEND);
   this.piece(this.clouds,'vapor',2);g.depthMask(true);g.disable(g.BLEND)
 }
}
Object.assign(Atlas,{Planet,vertex,fragment,mapCamera,flightCamera,projectXY,camera});
})();
