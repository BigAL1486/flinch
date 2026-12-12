// One ray per pixel, intersecting the water or the elevated harbour course.
// The sky reflection, wet microtexture, lighting and ship shadow all move with the camera.
(()=>{
const {sin,PI,min,max}=Math;
// Reuse the main WebGL context for a depth-correct rock pass. Clip-space W
// is camera distance, so the rock strata retain their scale through the turns.
class Relief{
 constructor(g,atlas){
   const prog=this.prog=g.createProgram();
   const vert=`
    attribute vec3 clip;
    attribute vec4 data;
    varying vec4 surface;
    varying float range;
    void main(){
      range=clip.z;
      gl_Position=vec4(clip.xy*clip.z,0.,clip.z);
      surface=data;
    }`;
   const frag=`precision highp float;
    uniform sampler2D rocks;
    uniform vec4 hue;
    uniform vec3 haze;
    uniform float heat;
    varying vec4 surface;
    varying float range;
    void main(){
      vec2 uv=surface.xy;
      vec2 origin=floor(uv*2.)*.5;
      vec3 base=texture2D(rocks,uv).rgb;
      // A second, finer layer of the same material keeps close faces detailed.
      vec2 coord=1.-abs(2.*fract((uv-origin)*4.32)-1.);
      vec3 detail=texture2D(rocks,origin+.009+.482*coord).rgb;
      float grain=dot(detail,vec3(.31,.54,.15))-.37;
      float relief=texture2D(rocks,uv+vec2(.0016,-.001)).g-texture2D(rocks,uv-vec2(.0016,-.001)).g;
      float proximity=1.-smoothstep(27.,104.,range);
      vec3 color=base*(1.+proximity*(grain*.37+relief*.43));
      float occlusion=(1.-smoothstep(0.,5.3,surface.w))*.41;
      color=mix(color,hue.rgb,clamp(hue.a+surface.z+occlusion,0.,.89));
      color+=heat*vec3(1.,.26,.015)*smoothstep(.32,.8,base.r-base.b);
      color=mix(color,haze,clamp((range-16.)*.0017,0.,.47));
      float fade=1.-smoothstep(95.,275.,range);
      gl_FragColor=vec4(color*fade,fade);
    }`;
   for(const [kind,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
    const sh=g.createShader(kind);g.shaderSource(sh,src);g.compileShader(sh);
    if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
    g.attachShader(prog,sh);g.deleteShader(sh)
   }
   g.bindAttribLocation(prog,0,'clip');g.bindAttribLocation(prog,1,'data');
   g.linkProgram(prog);
   if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
   g.useProgram(prog);
   const u=n=>g.getUniformLocation(prog,n);
   this.hue=u('hue');this.haze=u('haze');this.heat=u('heat');
   this.buf=g.createBuffer();this.verts=new Float32Array(7*6*14*80);
   g.activeTexture(g.TEXTURE2);
   g.bindTexture(g.TEXTURE_2D,g.createTexture());
   g.uniform1i(u('rocks'),2);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,atlas);
   for(let p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE);
   for(let p of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.LINEAR);
   g.activeTexture(g.TEXTURE0);
   this.g=g;this.n=0
 }
 reset(v){this.n=0;this.v=v}
 strip(bank,f,side,U,V,span,height,shade,k,m){
   const v=this.v,verts=this.verts;
   const h=k===2?55:47;
   // Erode each ridgeline with deterministic sub-metre variations. The feet
   // and crests of adjacent sections share positions, depth and UVs.
   const col=(j)=>{
     let t=j/12,z=bank.z+8*t;
     let foot=bank.x+(f.x-bank.x)*t;
     let slope=bank.incline+(f.incline-bank.incline)*t;
     const edge=j===0||j===12?0:sin(t*PI);
     const cut=sin((m*12+j)*57.778+side*53);
     const groove=sin((m*12+j)*.69+side*1.7);
     const size=max(.02,5.25+bank.y+(f.y-bank.y)*t);
     const rise=max(.02,size-edge*min(2.64,.22*size)*(.57+.34*cut+.21*groove));
     const dx=side*edge*(.22*cut+.49*groove);
     const u=(U+span*t)/1254;
     const a=v.at(foot+dx,-5.25,z);
     const b=v.at(foot+dx+slope*rise,rise-5.25,z);
     const lighting=shade+edge*(groove*.046+cut*.041);
     return {a,b,u,rise,range:max(1.75,z-v.p+v.eye),lighting}
   };
   const push=(o,up)=>{
     const P=up?o.b:o.a,H=up?o.rise:0;
     let i=this.n;
     verts[i]=P[0]*(2/v.w)-1;verts[i+1]=1-P[1]*(2/v.h);verts[i+2]=o.range;
     verts[i+3]=o.u;verts[i+4]=(V+height*(1-H/h))/1254;
     verts[i+5]=o.lighting;verts[i+6]=H;this.n=i+7
   };
   let A=col(12);
   for(let j=11;j>=0;j--){
     const B=col(j);
     push(A,0);push(B,0);push(A,1);
     push(A,1);push(B,0);push(B,1);A=B
   }
 }
 paint(c,key,k,t){
   if(!this.n)return;
   let g=this.g,polar=key==='polar';
   g.viewport(0,0,g.drawingBufferWidth,g.drawingBufferHeight);
   g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
   g.useProgram(this.prog);
   g.bindBuffer(g.ARRAY_BUFFER,this.buf);
   g.bufferData(g.ARRAY_BUFFER,this.verts.subarray(0,this.n),g.STREAM_DRAW);
   g.enableVertexAttribArray(0);g.enableVertexAttribArray(1);
   g.vertexAttribPointer(0,3,g.FLOAT,false,28,0);
   g.vertexAttribPointer(1,4,g.FLOAT,false,28,12);
   g.uniform4fv(this.hue,polar?[.0,.08,.19,.49]:k===2?[.154,.085,.132,.05]:[.009,.057,.127,k===1?.12:.055]);
   g.uniform3fv(this.haze,polar?[.14,.32,.42]:k===2?[.82,.62,.5]:k===3?[.39,.21,.18]:[.71,.83,.89]);
   g.uniform1f(this.heat,k===3?.24+.09*sin(t*3.91):0);
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
   g.drawArrays(g.TRIANGLES,0,this.n/7);
   g.disableVertexAttribArray(1);g.disable(g.BLEND);
   c.drawImage(g.canvas,0,0)
 }
}
Rift.Relief=Relief;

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
// A planar mirror through the moving camera. Short capillary waves are
// stretched along the wind. Larger gravity waves travel across it independently.
vec3 channel(float x,float z,float d,float X,float sx,float sy,float i,float j){
 float day=1.0-sat(1.39*night);
 float lava=(1.0-day)*(1.0-cold);
 float ice=cold*day;
 float rough=1.0-.39*cold-.37*dry+.21*lava;
 float rip=1.0-smoothstep(24.0,120.0,d);
 float fine=1.0-smoothstep(11.0,65.0,d);
 float side=x<0.0?-1.0:1.0;
 float land=z+tideOffset;
 // Follow the same river bends and headlands as the relief pass.
 float tide=sin(.013*land+side*1.42+.84*cos(land*.006+2.0*side))+.32*cos(.03*land+2.0*side);
 float head=smoothstep(0.0,1.0,(tide+.36)*.88);
 float bank=15.0+4.0*(1.0+cos(.028*land+1.5*side))+16.0*(1.0-head);
 float shore=bank-abs(x);
 float wakeZ=p-z;
 float turn=x-pilot+wakeZ*slip;
 float width=abs(turn);
 float wake=smoothstep(-.8,2.0,wakeZ)*glow((wakeZ-3.0)*.12);
 float curl=width-1.49-.46*wakeZ;
 // All sampling is in world metres. Suppress subpixel frequencies at grazing angles.
 float longWave=sin(X*.72+z*2.84+tm*4.19+.52*sin(.88*z+2.3*X));
 float crossWave=sin(X*2.47-z*1.49-tm*3.42+.72*longWave);
 float swell=(.56*longWave+.44*crossWave)*rough;
 float fold=sampleRoad(.0022*X-.0008*z-.0014*tm,.005*z+.0023*tm+.00026*swell)-.258;
 float chop=sampleRoad(.005*X+.0013*z+.0014*tm,.027*z-.002*X-.004*tm+.0027*fold+.00031*swell)-.258;
 float cap=sampleRoad(.021*X+.026*z-.004*tm,.087*z-.01*X+.012*tm+.028*fold)-.258;
 float white=sat((chop+cap)*8.83+.37);
 float crest=glow(3.8*(curl+chop*3.7+.077*swell));
 float disturbance=wake*(crest+.51*glow(curl))+.56*glow((shore-.56)*1.38);
 float longSlope=clamp(fold*5.2+chop*4.0+swell*.27,-.87,.87);
 float pressure=rip*(rough+1.16*disturbance);
 float dy=pressure*(.046*longSlope+.24*cap*fine);
 float dx=pressure*(.07*chop-.039*fold+.0017*crossWave+.082*cap*fine);
 // Reflect from the local waterline rather than the skyline near a wall.
 float bankRatio=clamp(side*(x-pilot*.35)/bank,0.0,1.0)*head;
 float bounce=(2.0*sy*(1.0-.88*bankRatio)-dy)*f;
 float mirrorX=(i+si*bounce+dx*f*co)/W;
 float mirrorY=(j-co*bounce+dx*f*si)/H;
 float spread=.0039*pressure;
 vec3 reflected=sight(mirrorX,abs(mirrorY));
 reflected=reflected*.68+sight(mirrorX+spread*.42,abs(mirrorY+spread*1.53))*.32;
 #ifdef MESH
 reflected=surfaceMirror(reflected,i/W+dx*f/W,(j+dy*f)/H);
 #endif
 // Depth colour fades towards bronze silt, reef-green or ice at the margins.
 float bottom=sampleRoad(.021*X+.008*z,.018*z)-.258;
 float shoal=sat(.56-.35*cos(z*.13+X*.22)+6.0*bottom+fold*2.1);
 float shallow=shoal*smoothstep(1.3,15.3,abs(x)+2.0*swell+.37*head);
 vec3 deep=rgb(.009,.254,.319);
 deep=mix(deep,rgb(.047,.213,.163),dry);
 deep=mix(deep,rgb(.016,.174,.282),cold);
 deep=mix(deep,rgb(.009,.064,.118),1.0-day);
 vec3 shoals=mix(rgb(.012,.646,.597),rgb(.58,.32,.148),dry);
 shoals=mix(shoals,rgb(.28,.615,.76),cold);
 shoals=mix(shoals,rgb(.032,.132,.177),1.0-day);
 vec3 body=mix(deep,shoals,shallow*.69);
 float b=sat(.96-sy+dy*1.7);
 float fresnel=.185+.79*b*b*b;
 vec3 col=mix(body,reflected,fresnel);
 col+=rgb(.12,.23,.37)*(.3+day*.7)*sat((.28+.53*shallow+longSlope*.76+cap*2.0)*rip)*.37;
 col*=clamp(1.0+(.34*longSlope+.86*cap*fine)*pressure,.52,1.34);
 // A glancing path of sunlight breaks into pinpoints on crests.
 float source=(1.0-cold)*max(sunlit,lava);
 float along=(sx-sunX+dx*2.4);
 float rise=sy-sunY-dy*3.46;
 float streak=glow(along*21.0)*glow(rise*7.3);
 float rays=glow(along*39.0)*glow(rise*21.0);
 vec3 shine=mix(rgb(1.0,.547,.184),rgb(1.0,.229,.049),lava);
 col+=shine*source*(.49*streak+(1.32+white*1.35)*rays);
 // Turbulence at the water's edge and patches of floating ice.
 float bankside=smoothstep(5.4,13.5,abs(x)+swell+chop*5.8);
 float froth=glow((shore-.42+swell*.49+2.8*chop)*1.83);
 vec3 pale=mix(rgb(.34,.52,.59),rgb(.84,.95,.97),day);
 col=mix(col,pale,head*froth*sat(.12+white*.77+fold*4.3)*sat(rip+.18));
 if(cold>.5){
   float floes=smoothstep(.047,.083,fold*.56+bottom+.19*chop+swell*.022);
   col=mix(col,pale*(.82+chop),bankside*floes*(.43+ice*.49));
 }
 if(lava>.5){
   float deposit=fract((land-397.0)/1648.0+.5)-.5;
   float plumeX=x+15.5+3.8*swell;
   float vent=glow(deposit*148.0)*glow(plumeX*.26);
   col+=rgb(.96,.238,.038)*vent*(.38+white);
 }
 // Shadow under each crossing and a moving penumbra under the fuselage.
 col*=1.0-.42*glow((z-spanZ)*.137);
 col*=1.0-.62*glow(sq(turn*.49))*glow(wakeZ*.66);
 float delta=gateZ-z;
 float cx=x-gateX+pressure*(chop*4.7+.061*crossWave);
 float streakZ=glow((delta-2.4)*.269);
 float ringLight=glow((abs(cx)-2.08)*2.38)+.26*glow(cx*.58);
 float goldLight=glow((x-extraX)*.83);
 float shift=sat(boost*6.0);
 vec3 power=mix(rgb(.02,.65,1.0),rgb(.83,.057,1.0),shift);
 vec3 gates=rgb(.07,.95,1.0)*ringLight+rgb(1.0,.52,.043)*goldLight;
 gates+=mix(rgb(.86,.026,.01),power,shift)*smoothstep(1.9,3.52,abs(cx))*wall*(1.0-goldLight)*.72;
 col+=gates*streakZ*glow(sq(x*.117))*(.22+white*.54);
 // Twin exhaust footprints widen into a curling wake.
 float plume=glow((width-.71)*2.21)*glow((wakeZ-2.3)*.39);
 float frothWake=wake*(.53*crest+.29*glow(curl+.83)+.21*plume);
 col=mix(col,pale,sat(frothWake*(.32+white*1.41+5.1*cap)));
 col+=plume*power*(.29+shift*.43)*(.45+white);
 return col;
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
  float d=min(elev/sy,8192.0);
  float z=p+d-eye;
  float lane=sx*d-path(z)+x0+aim*(d-eye);
  float dist=abs(lane);
  if(storm<.5){
    if(d<265.0){
      float X=sx*d+x0+aim*(d-eye);
      vec3 water=channel(lane,z,d,X,sx,sy,i,j);
      color=mix(water,color,smoothstep(88.0,265.0,d));
    }
  }else if(dist<8.55 && d<452.0){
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
 #ifdef MESH
 if(y>0.0){
   vec4 cover=land(vec2(u+ripple,v));
   color=mix(color,cover.rgb,cover.a);
   if(cover.a<.5&&storm<.5&&abs(sx)>.105){
      // Follow the measured base of the cliff rather than the horizon.
      float surf=land(vec2(u,v-min(.009,sy*.008))).a;
      color+=vec3(.31,.36,.41)*surf*(.67+.28*sin(i*.21+tm*5.));
   }
 }
 #endif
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
const labels='W H f ox oy co si p x0 aim elev eye tm pilot boost night cold rd gn bl gateZ gateX wall spanZ pathScale pathOffset extraX dry sunlit storm rain heat sunX sunY slip tideOffset'.split(' ');
const vert='attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';
const frag='#define MESH\nprecision highp float;uniform sampler2D viewMap,grainMap,landMap,mirrorMap;uniform float terrain,exposure;uniform float '+labels.join(',')+';\n'+`
vec3 rgb(float a,float b,float c){return vec3(a,b,c);}
vec4 land(vec2 uv){return texture2D(landMap,vec2(uv.x,1.-uv.y))*terrain;}
vec3 sight(float u,float v){
 vec2 uv=clamp(vec2(u,v),vec2(0.),vec2(1.));vec4 m=land(uv);
 return mix(texture2D(viewMap,uv).rgb,m.rgb,m.a);
}
vec3 surfaceMirror(vec3 c,float u,float v){
 vec4 m=texture2D(mirrorMap,vec2(u,1.-v))*terrain;
 return mix(c,m.rgb,m.a);
}
float sampleRoad(float u,float v){return texture2D(grainMap,vec2(u,v)).r;}
`+sceneCode+`\nvoid main(){vec3 color=trace(gl_FragCoord.x,H-gl_FragCoord.y);
 if(exposure>.5&&exposure<1.5){
   color=color*vec3(.93,1.018,1.085)+.014;
 }else if(exposure>1.5){
   color=pow(max(vec3(0.),color),vec3(1.035,1.088,1.031))*vec3(1.119,.967,1.014);
 }
 gl_FragColor=vec4(color,1.0);}`;
class Water{
 constructor(bg,images,aux){
  this.bg=bg;this.scene=aux(2,2);this.ctx=this.scene.getContext('2d',{alpha:false});
  const g=this.gl=bg.getContext('webgl',{alpha:true,antialias:false,powerPreference:'high-performance'});
  if(!g){this.fallback=bg.getContext('2d',{alpha:false});return}
  let prog=g.createProgram();
  for(let [type,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
   const shader=g.createShader(type);g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   g.attachShader(prog,shader)
  }
  g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
  this.program=prog;this.quad=g.createBuffer();
  g.useProgram(prog);let a=this.pos=g.getAttribLocation(prog,'position');g.enableVertexAttribArray(a);g.bindBuffer(g.ARRAY_BUFFER,this.quad);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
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
  if(Rift.Landforms)try{this.mesh=new Rift.Landforms(g,images)}
    catch(e){console.warn('Using shoreline renderer',e)}
  g.useProgram(prog);
  this.terrain=g.getUniformLocation(prog,'terrain');this.exposure=g.getUniformLocation(prog,'exposure');
  g.uniform1i(g.getUniformLocation(prog,'landMap'),this.mesh?3:0);
  g.uniform1i(g.getUniformLocation(prog,'mirrorMap'),this.mesh?4:0);
  if(images.ledges&&!this.mesh)try{this.relief=new Rift.Relief(g,images.ledges)}
   catch(e){g.activeTexture(g.TEXTURE0);console.warn('Using canvas terrain',e)}
 }
 begin(){
  let b=this.scene.raw||this.scene;
  if(b.width!==this.bg.width||b.height!==this.bg.height){b.width=this.bg.width;b.height=this.bg.height}
  return this.ctx
 }
 // Canvas-only devices reflect the composited landscape across the same
 // banked horizon in narrow strips. The wave phase is anchored to the course.
 reflect(c,v,r,theme){
   const {w,h,ox,oy,f,elev,eye,bank}=v,m=Math.min(w,h),extent=h+Math.abs(v.b)*w;
   const shade={islands:'#016774',ice:'#184369',polar:'#052042',canyon:'#344132',caldera:'#1d1531'}[theme]||'#174168';
   c.save();c.translate(ox,oy);c.rotate(bank);
   const field=c.createLinearGradient(0,0,0,extent*.7);
   field.addColorStop(0,shade+'00');field.addColorStop(.15,shade+'84');field.addColorStop(1,shade+'eb');
   c.fillStyle=field;c.fillRect(-2*w,0,4*w,extent);
   const stride=max(1,Math.round(h/242)),rough=theme==='canyon'?.38:.87;
   const edge=extent*.7;
   for(let a=0;a<edge;a+=stride){
     const z=r.z+elev*f/(a+.5)-eye;
     const d=min(1,a/(.18*h)),j=sin(z*2.81+r.time*3.2)+.53*sin(z*13.1-r.time*6.71);
     const y=1.61*a+rough*m*.011*j*d;
     c.save();
     c.beginPath();c.rect(-2*w,a,4*w,stride+1);c.clip();
     c.globalAlpha=.78*d*max(0,1-a/edge);
     c.translate(j*d*m*.004,y);c.rotate(-bank);
     c.drawImage(this.scene.raw||this.scene,-ox,-oy);c.restore()
   }
   c.rotate(-bank);c.translate(-ox,-oy);
   for(let side of [-1,1]){
     c.lineWidth=max(.65,.0028*m);c.strokeStyle='#cbf4ff96';
     for(let i=0;i<44;i++){
       const d=((i*.584+r.z*.093)%1)*min(10,eye*.71);
       const x=r.x+side*(1.49+.46*d+.23*sin(i*23.46));
       const a=v.at(x,0,r.z-d),b=v.at(x+side*.12,0,r.z-d-.3);
       c.globalAlpha=max(0,1-d/10);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
     }
   }
   c.restore()
 }
 finish(v,r,atlas){
  const {w,h}=v,def=r.course||Rift.levels[r.sector],gt=r.list[r.i],color=parseInt(def.color.slice(1),16),city=def.theme==='harbour',burn=def.theme==='caldera';
  let vals=[w,h,v.f,v.ox,v.oy,v.c,v.b,v.p,v.x0,v.aim,v.elev,v.eye,r.time,r.x,r.warp,city?1:burn?.72:def.theme==='polar'?.69:0,(def.theme==='ice'||def.theme==='polar')?1:0,(color>>16)/255,((color>>8)&255)/255,(color&255)/255,gt?gt.z:1e6,gt?Rift.gateX(gt,r.z):0,gt&&!gt.open?1:0,v.closest??1e6,v.bend,v.shift,
   gt?.gold??100,def.theme==='canyon'?1:0,(def.theme==='islands'||def.theme==='canyon')?v.light:0,city?1:0,v.s*(v.wx?.rain||0),burn?v.s:0,
   v.sun?((v.sun[0]-v.ox)*v.c+(v.sun[1]-v.oy)*v.b)/v.f:2,
   v.sun?((v.oy-v.sun[1])*v.c+(v.sun[0]-v.ox)*v.b)/v.f:0,
   max(-.42,min(.42,(r.vx||0)/max(100,r.velocity||0))),
   (v.wx?.idx||0)*183-(v.wx?.origin||0)];
  let g=this.gl;
  if(g){
   if(this.mesh)try{this.mesh.paint(v,v.wx.map)}
   catch(error){
     // Low-memory contexts may reject a framebuffer after a rotation.
     // Release the targets and resume with the software shore on the next frame.
     console.warn('Falling back to canvas shoreline',error);
     g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST);
     for(const n of [1,2])g.disableVertexAttribArray(n);
     for(const t of this.mesh.targets){
       g.deleteFramebuffer(t.fbo);g.deleteRenderbuffer(t.depth);g.deleteTexture(t.texture)
     }
     for(const calls of this.mesh.blocks.values())for(const d of calls)g.deleteBuffer(d.buf);
     for(const tex of Object.values(this.mesh.maps))g.deleteTexture(tex);
     g.activeTexture(g.TEXTURE0);g.useProgram(this.program);
     for(const name of ['landMap','mirrorMap'])g.uniform1i(g.getUniformLocation(this.program,name),0);
     this.mesh=null
   }
   g.viewport(0,0,w,h);
   g.useProgram(this.program);g.uniform1f(this.terrain,this.mesh?1:0);g.uniform1f(this.exposure,v.wx?.idx||0);g.bindBuffer(g.ARRAY_BUFFER,this.quad);
   g.enableVertexAttribArray(this.pos);g.vertexAttribPointer(this.pos,2,g.FLOAT,false,0,0);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.scene);
   for(let i=0;i<vals.length;i++)g.uniform1f(this.u[i],vals[i]);
   g.drawArrays(g.TRIANGLES,0,3)
  }else if(this.offline)this.offline(vals);
  else{
    let c=this.fallback;c.drawImage(this.scene.raw||this.scene,0,0);
    if(!city)return this.reflect(c,v,r,def.theme);
    c.save();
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
