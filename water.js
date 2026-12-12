// One ray per pixel, intersecting a curved bridge in course space.
// The sky reflection, wet microtexture, lighting and ship shadow all move with the camera.
(()=>{
const sceneCode=`
float sat(float a){return clamp(a,0.0,1.0);}
float sq(float a){return a*a;}
float path(float z){float a=z+pathOffset;return pathScale*(15.0*sin(a*.0084)+6.8*sin(a*.014+2.3)+2.2*cos(a*.026));}
float glow(float x){return 1.0/(1.0+x*x);}
vec3 asphalt(float x,float z,float d){
 float u=(x+8.42)*.05938,v=z*.055;
 float wear=sampleRoad(u,v);
 float grain=sampleRoad(.295*x,z*.225);
 float next=sampleRoad(u,v+.004+d*.00021);
 float n=clamp((wear-.247)*3.1+(grain-.237)*.79,-.66,.93);
 float damp=sat(.45+4.1*(sampleRoad(.04*x+.317,z*.0175)-.242)-n*.36);
 float e=abs(x);
 float px=.48*d/f;
 float seam=smoothstep(.028+px,.056+px,abs(fract(z/37.0)-.5)*37.0);
 float gravel=.79+n*.56;
 float lev=1.0-sat(night)*.67;
 vec3 base=rgb(.165,.173,.215)*gravel*lev;
 float lane=(1.0-smoothstep(.025,.072+px,abs(e-2.47)))*(1.0-smoothstep(.19,.197+px*.11,abs(fract(z*.109)-.5)));
 float edge=1.0-smoothstep(.058,.083+px,abs(e-7.51));
 float paint=max(edge,lane)*sat(1.6+4.0*(wear-.3));
 float curbs=step(7.93,e);
 base=mix(base,rgb(.76,.80,.81)*(.72+n*.58)*lev,paint);
 base=mix(base,mix(rgb(.19,.23,.27),rgb(.89,.92,.95),step(.5,fract(z*.251)))*lev*(.75+n*.45),curbs);
 float mirrY=oy - (f*elev/d)*co+(x+path(z)-x0-aim*(z-p))*f/d*si;
 float mirrX=ox + (x+path(z)-x0-aim*(z-p))*f/d*co+(f*elev/d)*si;
 float jx=(wear-next)*.061, jy=(grain-.236)*.62;
 float thin=clamp(.6+.0034*d,0.0,1.0);
 vec3 refl=sight(mirrX/W+jx,mirrY/H+jy);
 refl+=sight(mirrX/W+jx*1.47,mirrY/H-jy*.9);
 refl+=sight(mirrX/W-jx,mirrY/H+jy*.26);
 refl*=.33333;
 float shine=(.16+damp*.49)*(.65+.35*thin);
 shine=shine*(1.0-.69*dry)+.11*storm*sat(1.7*damp-.23);
 vec3 outc=base*(1.0-shine*.7)*(.58+.42*seam)+refl*shine*1.32;
 // Tree and cloud shadows cross the racing line in course coordinates.
 float cloud=sin(z*.018+tm*.29+x*.04)+.38*cos(z*.036-x*.12);
 float broken=sampleRoad(.063*x+.012*z,z*.031)-.237;
 float shade=smoothstep(-.31,.82,cloud+broken*1.76);
 outc*=1.0-(1.0-night)*(.065+shade*.34);
 outc+=rgb(.13,.083,.023)*sunlit*(1.0-shade)*(.61+n);
 if(cold>0.0){
   float drift=smoothstep(6.82,8.5,e+.32*sin(z*.52)+.86*n+broken*2.56);
   outc=mix(outc,rgb(.75,.868,.945)*(.97+.28*n)*lev,drift*.96);
 }
 if(dry>0.0){
   float dust=smoothstep(4.45,8.4,e+2.4*n+sin(z*.24)*.72);
   outc=mix(outc,rgb(.64,.362,.19)*gravel,dust*.47);
 }
 float Z=z-p, skid=glow(.66*(e-8.28));
 vec3 side=rgb(rd,gn,bl);
 outc+=side*(.09+(.12+.21*night)*glow((fract((z-2.)/12.0)-.5)*7.0))*skid*(.84+damp);
 float shift=sat(boost*6.0);
 vec3 power=mix(rgb(.02,.65,1.0),rgb(.83,.057,1.0),shift);
 float lampX=(x-pilot)*.61;
 float engine=glow(lampX)*glow((Z+3.1)*.28);
 outc*=1.0-.73*glow(sq((x-pilot)*.52))*glow(Z*.61);
 outc+=power*engine*(.28+shift*.39)*(.77+damp);
 float delta=gateZ-z;
 float cx=x-gateX;
 float haloL=glow((delta-3.7)*.124);
 float spread=glow(cx*.54);
 float edgeL=glow((abs(cx)-2.36)*1.48);
 outc*=1.0-.55*glow(delta*.72)*wall;
 outc+=rgb(.014,.97,1.0)*(spread*.62+edgeL*.49)*haloL*(.44+1.08*damp);
 float goldLight=glow((x-extraX)*.66);
 outc+=mix(rgb(.98,.04,.013),power,shift)*smoothstep(1.47,3.52,abs(cx))*(wall*haloL*(.46+damp*.61))*(1.0-goldLight);
 outc+=rgb(1.0,.57,.02)*goldLight*haloL*(.94+damp);
 float track=glow((fract((z-12.0)*.03125)-.5)*32.0);
 outc+=side*skid*track*.15;
 float tunnel=glow((z-spanZ)*.087);
 outc*=1.0-tunnel*.28;
 return outc;
}
vec3 trace(float i,float j){
 float dx=i-ox,dy=j-oy;
 float x=dx*co+dy*si,y=dy*co-dx*si;
 float u=i/W,v=j/H;
 float ripple=.0;
 if(heat>0.0&&abs(y)<H*.27)ripple=heat*.0046*sampleRoad(u*2.6-tm*.26,v*1.72+tm*.68)*sin(56.0*v+tm*6.0);
 vec3 color=sight(u+ripple,v);
 float sx=x/f,sy=y/f;
 if(y>0.0){
  float d=elev/sy;
  float z=p+d-eye;
  float lane=sx*d-path(z)+x0+aim*(d-eye);
  float dist=abs(lane);
  if(dist<8.55 && d<452.0){
   vec3 road=asphalt(lane,z,d);
   color=mix(road,color,smoothstep(172.0,451.0,d));
  } else {
   float ed=(elev+4.7)/sy;
   float X=ed*sx+x0+aim*(ed-eye);
   float Z=p+ed-eye;
   float q=sat((y/H-.009)*8.5);
   float a=sampleRoad(X*.035+tm*.008,Z*.074+tm*.046)-.24;
   float b=sampleRoad(X*.13-.032*tm,Z*.37+tm*.06)-.24;
   float offset=(a+.52*b)*q*.56;
   vec3 sea=sight(u+offset*.106,v+offset*.309);
   vec3 reflection=sight((i+2.0*y*si)/W+offset*.16,(j-2.0*y*co)/H+offset*.71);
   float seaFoam=smoothstep(.61,1.66,(a+b)*4.6)*q;
   float nearQ=sat(y/H*4.);
   vec3 tint=mix(rgb(.001,.32,.394),rgb(.025,.095,.158),min(1.,cold+.74*night));
   vec3 water=mix(sea,reflection,.13+.26*q);
   water=mix(water,tint,.45*nearQ);
   color=mix(color,water*(1.0+offset*1.25)+rgb(.68,.84,.92)*seaFoam*(.205-.12*night),q);
  }
 }
 // Beads on the lens refract the view. Keep the central flight line optically clear.
 if(rain>.001&&(abs(u-.5)>.26||abs(v-.43)>.24)){
   float size=min(W,H)*.081;
   float X=(i-W*.5)/size,Y=(j-H*.43)/size;
   float key=fract(floor(X)*.749+floor(Y)*.1328);
   float rnd=fract(key*(73.69+key*17.11));
   float life=fract(key*5.96+p*.0046*(1.0+rnd));
   float e=fract(X)-(.46+.24*sin(key*332.6))-.022*X*sq(life);
   float h=fract(Y)-(.45+.19*cos(key*24.21))+.12*sq(life);
   float radius=.032+.104*sq(rnd);
   float a=e/radius,b=(h-.024*sq(e))/(radius*(1.11+.9*sq(life)));
   float len=sq(a)+sq(b);
   if(len<1.0){
     float fade=rain*smoothstep(.0,.13,life)*(1.0-smoothstep(.51,.8,life));
     vec3 bead=sight(u+.036*a,v+.037*b-.036);
     bead=bead*.77+rgb(.023,.044,.072);
     bead+=rgb(.72,.82,.92)*glow((sq(a-.23)+sq(b-.56))*17.8);
     bead+=rgb(.31,.33,.4)*glow((len-.81)*14.0)*sat(.8-b);
     color=mix(color,bead,fade*(1.0-smoothstep(.9,1.0,len)));
   }
 }
 float lensV=1.0-.19*(sq(u-.5)+sq(v-.5));
 return color*lensV;
}`;
const labels='W H f ox oy co si p x0 aim elev eye tm pilot boost night cold rd gn bl gateZ gateX wall spanZ pathScale pathOffset extraX dry sunlit storm rain heat'.split(' ');
const vert='attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';
const frag='precision highp float;uniform sampler2D viewMap,grainMap;uniform float '+labels.join(',')+';\n'+`
vec3 rgb(float a,float b,float c){return vec3(a,b,c);}
vec3 sight(float u,float v){return texture2D(viewMap,clamp(vec2(u,v),vec2(0.),vec2(1.))).rgb;}
float sampleRoad(float u,float v){return texture2D(grainMap,vec2(u,v)).r;}
`+sceneCode+'\nvoid main(){gl_FragColor=vec4(trace(gl_FragCoord.x,H-gl_FragCoord.y),1.0);}';
class Water{
 constructor(bg,images,aux){
  this.bg=bg;this.scene=aux(2,2);this.ctx=this.scene.getContext('2d',{alpha:false});
  const g=this.gl=bg.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if(!g){this.fallback=bg.getContext('2d',{alpha:false});return}
  let prog=g.createProgram();
  for(let [type,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
   const shader=g.createShader(type);g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   g.attachShader(prog,shader)
  }
  g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
  g.useProgram(prog);let a=g.getAttribLocation(prog,'position');g.enableVertexAttribArray(a);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
  this.u=labels.map(q=>g.getUniformLocation(prog,q));
  for(let i=1;i>=0;i--){
    g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());
    g.uniform1i(g.getUniformLocation(prog,i?'grainMap':'viewMap'),i);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,i?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    for(let e of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,e,i?g.MIRRORED_REPEAT:g.CLAMP_TO_EDGE);
    if(i){
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,images.tarmac);g.generateMipmap(g.TEXTURE_2D);
     const ext=g.getExtension('EXT_texture_filter_anisotropic');if(ext)g.texParameterf(g.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    }
  }
 }
 begin(){
  let b=this.scene.raw||this.scene;
  if(b.width!==this.bg.width||b.height!==this.bg.height){b.width=this.bg.width;b.height=this.bg.height}
  return this.ctx
 }
 finish(v,r,atlas){
  const {w,h}=v,def=r.course||Rift.levels[r.sector],gt=r.list[r.i],color=parseInt(def.color.slice(1),16),city=def.theme==='harbour',burn=def.theme==='caldera';
  let vals=[w,h,v.f,v.ox,v.oy,v.c,v.b,v.p,v.x0,v.aim,v.elev,v.eye,r.time,r.x,r.warp,city?1:burn?.72:def.theme==='polar'?.69:0,(def.theme==='ice'||def.theme==='polar')?1:0,(color>>16)/255,((color>>8)&255)/255,(color&255)/255,gt?gt.z:1e6,gt?Rift.gateX(gt,r.z):0,gt&&!gt.open?1:0,v.closest??1e6,v.bend,v.shift,
   gt?.gold??100,def.theme==='canyon'?1:0,(def.theme==='islands'||def.theme==='canyon')?v.light:0,city?1:0,v.s*(v.wx?.rain||0),burn?v.s:0];
  let g=this.gl;
  if(g){
   g.viewport(0,0,w,h);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.scene);
   for(let i=0;i<vals.length;i++)g.uniform1f(this.u[i],vals[i]);
   g.drawArrays(g.TRIANGLES,0,3)
  }else if(this.offline)this.offline(vals);
  else{
    let c=this.fallback;c.drawImage(this.scene,0,0);c.save();
    for(let j=300;j>-15;){
     let z=r.z+j,u=Math.max(.06,(j+v.eye)*.02),p=v.at(-8.55,0,z),q=v.at(8.55,0,z),n=v.at(-8.55,0,z-u);
     c.setTransform((q[0]-p[0])/1024,(q[1]-p[1])/1024,n[0]-p[0],n[1]-p[1],p[0],p[1]);
     c.drawImage(atlas,0,((z%16+16)%16)*63,1024,Math.min(15,1+u*62),0,0,1024,1.5);
     j-=u
    }
    c.restore()
  }
 }
}
Object.assign(Rift,{Water,sceneCode,labels,frag});
})();
