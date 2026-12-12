// Distance-indexed terrain. Each 64 m survey section owns its triangles in
// course coordinates. The camera and both reflection passes reuse the buffers.
(()=>{
'use strict';
const {floor,ceil,abs,sin,cos,max,min,PI,sqrt}=Math;
const {soft,mix,clamp,rng,center}=Rift;
const types={islands:0,ice:1,canyon:2,caldera:3,polar:1};
const fogs={islands:[.72,.83,.81],canyon:[.94,.65,.45],ice:[.68,.82,.92],polar:[.087,.264,.357],caldera:[.31,.25,.32],harbour:[.175,.207,.336]};
const vert=`
attribute vec3 point,axes;
attribute vec4 data;
uniform vec4 camera,look,frame;
uniform float flip;
varying vec4 tex;
varying highp vec3 location3,normal;
varying vec2 travel;
void main(){
 float z=point.z-camera.x;
 float d=z+camera.y;
 vec2 ray=vec2(point.x-camera.z-look.x*z,camera.w-point.y*flip)*look.y;
 vec2 delta=mat2(look.z,look.w,-look.w,look.z)*ray;
 gl_Position=vec4(frame.xy*d+frame.zw*delta,d-2.,d);
 travel=vec2(d,point.y);
 tex=data;location3=point;normal=axes;
}`;
const frag=`precision highp float;
uniform sampler2D art;
uniform vec3 air,grade;
uniform float time,kind,light;
varying vec4 tex;
varying highp vec3 location3,normal;
varying vec2 travel;
vec3 rock(vec2 coordinates,vec2 origin){
  vec2 st=1.-abs(2.*fract(coordinates*.5)-1.);
  return texture2D(art,origin+.009+.482*st).rgb;
}
void main(){
 float d=travel.x,h=travel.y;
 if(h<0.||d>672.)discard;
 vec2 uv=tex.xy;
 if(kind==2.){
   float stream=smoothstep(.25,.4,uv.x)*(1.-smoothstep(.66,.76,uv.x))*smoothstep(.22,.35,uv.y);
   uv.x+=stream*(.0021*sin(uv.y*63.-time*13.)+.0019*cos(uv.y*21.-time*8.));
   uv.y+=stream*.005*sin(time*9.-uv.y*87.+uv.x*43.);
 }
 vec4 mat=texture2D(art,uv);
 if(mat.a<.46)discard;
 vec3 base=mat.rgb;
 if(kind==1.){
   vec2 offset=floor(uv*2.)*.5;
   // Triplanar material projection in metres keeps seams and stretched
   // textures off the sides of spires, roofs and undercut vertical faces.
   vec3 P=location3*vec3(.036,-.032,.034);
   P.y+=.051*sin(.89*P.z+2.1*P.x)+.026*sin(3.7*P.z-1.9*P.x);
   vec3 weight=abs(normal);weight*=weight;weight*=weight;
   weight/=max(.0001,dot(weight,vec3(1.)));
   vec3 rockFace=rock(P.zy,offset)*weight.x+rock(P.xz,offset)*weight.y+rock(P.xy,offset)*weight.z;
   vec3 grit=rock(vec2(P.x+P.z*.89,P.y-.093*P.z)*3.23,offset);
   base=rockFace*(.92+.19*base);
   base*=1.+(dot(grit,vec3(.25,.55,.20))-.38)*.64*(1.-smoothstep(22.,165.,d));
   base*=.87+.23*abs(dot(normal,vec3(.29,.76,-.61)))+.08*abs(normal.y);
   if(offset.x>.4&&offset.y<.4){
     float frost=smoothstep(.69,.97,abs(normal.y))*.62*smoothstep(1.,4.,h);
     base=mix(base,vec3(.87,.93,1.),frost);
   }
 }
 if(kind==3.){
   // Pools of dock lighting, warehouse shadows and reflections in the glass.
   float lamp=pow(max(0.,cos(.21*location3.z+.29*location3.x)),8.);
   float night=.49+.18*sin(.51*h+.16*location3.x+location3.z*.048);
   float window=smoothstep(.49,.98,dot(base,vec3(.27,.61,.12)));
   base*=mix(vec3(.42,.57,.71)+night*.32,vec3(1.35,1.28,1.22),window);
   base+=vec3(.26,.108,.037)*lamp*exp(-abs(h-5.)*.12)+.07*vec3(.23,.48,.87)*max(0.,sin(h*.31+location3.z*.093));
 }
 if(kind==2.){
   float rim=1.-smoothstep(0.,5.,h);
   base+=vec3(.15,.22,.26)*rim*(.8+.2*sin(uv.x*65.+time*8.));
 }
 if(light>0.){
   float hot=smoothstep(.25,.75,base.r-base.g);
   base+=vec3(.33,.095,.013)*hot*(.7+.2*sin(uv.y*21.+time*4.)+.12*sin(uv.x*28.+time*9.));
 }
 vec3 c=base*tex.z*grade;
 c*=.79+.21*smoothstep(0.,2.6,h);
 c+=air*.11*(1.-smoothstep(0.,.31,h));
 float fog=(1.-exp(-d*.00160))*.92;
 c=mix(c,air,fog);
 gl_FragColor=vec4(c,tex.w*(1.-smoothstep(302.,668.,d)));
}`;
const quad=(B,m,a,b,c,d)=>{B.tri(m,a,b,c);B.tri(m,c,d,a)};
const atlas=(k,u,v)=>[(k%2)*.5+.013+.474*u,floor(k/2)*.5+.013+.474*v];
const fold=x=>abs(2*(x-floor(x)) - 1);
// Asymmetric cross sections. Noise is evaluated in world metres at shared
// vertices, including the last column of one section and the first of the next.
function bank(map,z,side,k){
 const [a,b,t]=map.zone(z,side),param=data=>mix(data[a],data[b],t);
 const q=z+map.seed%8527+side*1791.62,noise=sin(q*.047)+.63*cos(q*.135+2)+.34*sin(q*.419)+.13*cos(q*1.29);
 let y=param([-14,5,23,42,1,-3])*(k===2?1.28:map.key==='polar'?.81:1);
 y+=noise*min(4.4,abs(y)*.097+1.8)+sin(q*.023)*3.89;
 let x=param([67,22,26,15.5,26,39])+noise*1.34+cos(q*.031)*3.21;
 for(const e of map.spans)if(side===e.side){
   const m=soft((abs(e.z-z)-24)/62);
   y=mix(-6,y,m);x=mix(46,x,m)
 }
 return {x:max(13.7,x),y,z,q}
}
function scarp(B,lo,side,k){
 let prev;
 const map=B.map;
 for(let z=lo;z<=lo+64;z+=2){
   const {x,y,q}=bank(map,z,side,k),curr=[];
   const bias=.5+.5*sin(q*.034+.31*cos(q*.073));
   const cap=max(0,y),layers=9;
   for(let j=0;j<=layers;j++){
     const t=j/layers,crest=j===layers,step=j===layers-1;
     const r=sin(.373*q+2*t)+sin(q*.156-t*4.9)*.8+.35*cos(q*1.17+t*23);
     const yy=crest?y*.91-1:step?y:-3.5+t*(y+3.5);
     const retreat=crest?13:step?3.3:0;
     const xx=max(12.22,x+retreat+t*cap*(k===2?.079:.19)+r*(k===1?1.37:1.02)+1.4*cos(t*6.4+q*.055));
     const u=fold(q*.0096+.025*sin(.059*q)+t*.025),v=fold((yy-4)*.0091-.051+.027*sin(q*.021));
     const sun=clamp(.79+.13*r+.095*side+.14*t+.10*bias,.48,1.23);
     curr.push([xx*side,yy,z,...atlas(k,u,v),sun]);
     if(j>0&&prev&&max(y,prev[layers-1][1])>0)quad(B,'ledges',prev[j-1],curr[j-1],curr[j],prev[j])
   }
   prev=curr
 }
}
// Fractured sea stacks with buried feet, independently sheared strata and
// sloped caps. The ridge profile depends on geology, sun and local exposure.
function stack(B,x,z,r,h,k,rand){
 const n=h>13?17:10,a0=rand()*5,taper=rand(),lean=(rand()-.5)*.55;
 const cuts=Array.from({length:n},()=>[.87+rand()*.29,rand(),rand()]);
 const profile=[[0,1.13],[.18,1.01],[.51,.76+taper*.19],[.74,.5+taper*.37],[.95,.11+.51*taper],[1,.001]];
 const u0=rand()*.40,v0=rand()*.15;
 let prev;
 for(const [t,rad] of profile){
  const row=[];
  for(let j=0;j<=n;j++){
    const a=a0+2*PI*j/n,[shape,pit,g]=cuts[j%n];
    let w=rad*(1+(k===2?.01:-.22)*t+t*taper*.12);
    if(t===1)w=.001;
    const size=w*shape*r*(.97+.09*cos(t*24+g*13));
    const X=x+size*cos(a)+t*lean*r,Z=z+size*1.16*sin(a);
    const Y=-1.9+(h+1.9)*t*(1+(g-.5)*.33*(1-abs(2*t-1))+(pit-.52)*.19*(t===1?0:1));
    const sun=clamp(.83+.26*cos(a+.9)+.24*t+.14*(g-.5),.49,1.24);
    row.push([X,Y,Z,...atlas(k,u0+.59*fold(.5*j/n+.09*t),.96-t*(.91-v0)),sun]);
    if(j&&prev)quad(B,'ledges',prev[j-1],prev[j],row[j],row[j-1])
  }
  prev=row
 }
}
// Displace the photographed canopy along both the bank and the depth of
// the underlying rock. Silhouettes and undergrowth share that rock's roots.
function grove(B,x,y,z,w,h,side,k,material,rand){
 const fall=material==='cataract',N=fall?18:8,M=fall?9:4;
 const direction=rand()<.5,turn=fall?.73:.46+rand()*.68,phase=rand()*6;
 const tex=material==='banks'?[k%2*.5+.003,floor(k/2)*.5+.003,.492,.483]:[.003,.004,.994,.988];
 let last;
 for(let j=0;j<=M;j++){
  const t=j/M,row=[];
  for(let i=0;i<=N;i++){
   const a=i/N,b=direction?1-a:a;
   const X=x+side*w*a+side*t*w*(.04+.026*sin(a*5+phase));
   const Y=y+h*t;
   const Z=z+w*((a-.43)*turn+.094*sin(a*3.8+3.21)+.028*sin(a*7+t*3+phase)+.016*cos(a*19+t*4));
   const sun=(fall?.98:.8)+.093*cos(4*a+phase)+.11*t;
   row.push([X,Y,Z,tex[0]+b*tex[2],tex[1]+(1-t)*tex[3],sun]);
   if(i&&j)quad(B,material,last[i-1],last[i],row[i],row[i-1])
  }
  last=row
 }
}
function district(B,n){
 const {map}=B,k=types[map.key],lo=map.from+n*64;
 for(const side of [-1,1]){
  const seed=map.seed+107711*n+side*326287;
  if(map.key==='harbour'){
    Rift.quayMesh(B,lo+32,side,map.zone(lo+32,side)[0],seed);
    continue
  }
  scarp(B,lo,side,k);
  const rand=rng(seed);
  for(let i=0;i<3;i++){
    const z=lo+(i+.16+rand()*.69)*64/3;
    const [a,b,t]=map.zone(z,side),style=rand()<t?b:a;
    const {x,y}=bank(map,z,side,k);
    if(map.spans.some(e=>e.side===side&&abs(e.z-z)<42))continue;
    const groveChance=[.02,.81,.62,.27,.23,.05][style]*(k===3?.28:k===2?.56:map.key==='polar'?.24:k===1?.57:1);
    const trees=rng(seed-67813*i);
    const prominent=(floor((z-map.from)/91)+map.i)%2===0?1:-1;
    if(rand()<groveChance&&(side===prominent||style===1&&trees()<.27)){
     const w=12+rand()*17,m=max(11.21,min(22,x-10+rand()*5));
     const H=w*(.66+rand()*.49);
     grove(B,m*side,-H*(.10+.15*trees()),z,w,H,side,k,'banks',rand);
     // Rock terraces and water-worn shingle under the tree line.
     for(let j=0;j<3;j++){
       let size=w*(.15+.09*trees()),dz=w*(j-1)*.26;
       stack(B,side*max(11.8+size*1.36,m+w*(j*.21+.12)),z+dz-1.41,size,size*(.46+.53*trees()),k,trees);
     }
     
    }
    if(style===4||style===5||rand()<(style===0?.095:.27)){
     const size=style===4?5+rand()*9:1.26+rand()*5.3;
     const pos=max(11.65,min(x-3,14+rand()*17))+size*1.41;
     const h=style===4?size*(1.16+rand()*3.01):style===5?size*(.25+rand()*.43):size*(.65+rand()*.98);
     stack(B,pos*side,z,size,h,k,rand);
     if(style===4||style===5)stack(B,(pos+size*1.42)*side,z+4+rand()*11,size*.68,h*(.79+rand()),k,rand)
    }
    if(i===0&&style!==3&&rand()<.52){
      const r=11+rand()*32;
      stack(B,side*(r+51+rand()*92),z+rand()*25,r,r*(.34+rand()*2.56),k,rand)
    }
  }
  for(const e of map.spans){
    if(e.z<lo||e.z>=lo+64||e.side!==side)continue;
    const w=e.width*(k===3?.66:1);
    grove(B,side*11.3,-1.48,e.z,w,w*(k===3?.91:.76),side,k,k===3?'banks':'cataract',rand)
  }
 }
 for(const e of map.vaults)if(e.z>=lo&&e.z<lo+64)
   Rift.vaultMesh(B,k,e.z,e.width,e.squash,e.flip,e.depth,e.seed)
}
class Landforms{
 constructor(g,images){
  this.gl=g;this.images=images;
  this.blocks=new Map();this.maps={};
  const p=this.p=g.createProgram();
  for(const [type,src] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,frag]]){
   let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(p,s)
  }
  g.bindAttribLocation(p,0,'point');g.bindAttribLocation(p,1,'data');g.bindAttribLocation(p,2,'axes');
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  this.u={};
  for(let key of 'camera look frame flip art air grade time kind light'.split(' '))this.u[key]=g.getUniformLocation(p,key);
  this.aniso=g.getExtension('EXT_texture_filter_anisotropic');
  this.targets=[3,4].map(unit=>({unit,fbo:g.createFramebuffer(),texture:g.createTexture(),depth:g.createRenderbuffer()}))
 }
 target(t,w,h){
  const g=this.gl,F=g.FRAMEBUFFER,T=g.TEXTURE_2D,R=g.RENDERBUFFER;
  g.bindFramebuffer(F,t.fbo);g.viewport(0,0,w,h);
  if(t.w===w&&t.h===h)return;
  t.w=w;t.h=h;
  g.activeTexture(g.TEXTURE0+t.unit);g.bindTexture(T,t.texture);
  g.texImage2D(T,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
  for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(T,k,g.CLAMP_TO_EDGE);
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR);
  g.framebufferTexture2D(F,g.COLOR_ATTACHMENT0,T,t.texture,0);
  g.bindRenderbuffer(R,t.depth);g.renderbufferStorage(R,g.DEPTH_COMPONENT16,w,h);
  g.framebufferRenderbuffer(F,g.DEPTH_ATTACHMENT,R,t.depth);
  if(g.checkFramebufferStatus(F)!==g.FRAMEBUFFER_COMPLETE)throw Error('Terrain framebuffer incomplete')
 }
 material(name){
  const g=this.gl,T=g.TEXTURE_2D;
  if(this.maps[name])return this.maps[name];
  const im=name==='quay'?Rift.quayAtlas(this.images):this.images[name];
  const m=this.maps[name]=g.createTexture();
  g.activeTexture(g.TEXTURE0+5);g.bindTexture(T,m);
  const size=name==='quay'?1024:min(name==='ledges'||name==='banks'?1024:2048,g.getParameter(g.MAX_TEXTURE_SIZE));
  let cv=im;
  if(im.width!==size||im.height!==size){
    cv=document.createElement('canvas');cv.width=cv.height=size;
    const c=cv.getContext('2d');c.drawImage(im,0,0,size,size)
  }
  g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);
  g.generateMipmap(T);g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(T,k,g.CLAMP_TO_EDGE);
  const ext=this.aniso;
  if(ext)g.texParameterf(T,ext.TEXTURE_MAX_ANISOTROPY_EXT,min(4,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return m
 }
 build(n,map,v){
   const g=this.gl,parts={};
   const tri=(name,a,b,c)=>{
     const out=parts[name]||(parts[name]=[]);
     let nx=0,ny=0,nz=0;
     if(name==='ledges'){
       const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
       nx=v*z-w*y;ny=w*x-u*z;nz=u*y-v*x;
       const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
       nx*=inv;ny*=inv;nz*=inv
     }
     for(const pt of [a,b,c]){
       let x=pt[0]+v.bend*center(pt[2]+v.shift);
       out.push(x,pt[1],pt[2],pt[3],pt[4],pt[5]??1,pt[6]??1,nx,ny,nz)
     }
   };
   district({tri,map,images:this.images},n);
   const calls=[];
   for(const key in parts){
     let data=new Float32Array(parts[key]),buf=g.createBuffer(),lo=Infinity,hi=-Infinity;
     for(let j=2;j<data.length;j+=10){lo=min(lo,data[j]);hi=max(hi,data[j])}
     g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
     calls.push({key,buf,lo,hi,count:data.length/10,texture:this.material(key)})
   }
   this.blocks.set(n,calls)
 }
 paint(v,map){
   const g=this.gl,u=this.u,theme=map.key;
   const near=floor((v.p-map.from-207)/64),far=floor((v.p-map.from+721)/64);
   for(const [n,calls] of this.blocks)if(n<near||n>far||map!==this.map){
     for(const call of calls)g.deleteBuffer(call.buf);
     this.blocks.delete(n)
   }
   this.map=map;
   for(let i=max(-2,near);i<=far;i++)if(!this.blocks.has(i))this.build(i,map,v);
   const draws={};
   for(const calls of this.blocks.values())for(const d of calls)if(d.hi>v.p-v.eye&&d.lo<v.p+669)
     (draws[d.key]||(draws[d.key]=[])).push(d);
   g.useProgram(this.p);
   g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.disable(g.CULL_FACE);
   g.enableVertexAttribArray(0);g.enableVertexAttribArray(1);g.enableVertexAttribArray(2);
   g.uniform4f(u.camera,v.p,v.eye,v.x0,v.elev);
   g.uniform4f(u.look,v.aim,v.f,v.c,v.b);
   g.uniform4f(u.frame,2*v.ox/v.w-1,1-2*v.oy/v.h,2/v.w,-2/v.h);
   g.uniform3fv(u.air,fogs[theme]);
   const grade=theme==='polar'?[.31,.56,.69]:theme==='ice'?[1.03,1.03,1.03]:theme==='caldera'?[1.04,.88,.94]:[1.05,1.01,.96];
   g.uniform3fv(u.grade,grade);g.uniform1f(u.time,v.t);g.uniform1f(u.light,theme==='caldera'?1:0);
   g.uniform1i(u.art,5);
   for(const t of this.targets){
     const mirror=t.unit===4;
     this.target(t,mirror?ceil(v.w*.48):v.w,mirror?ceil(v.h*.48):v.h);
     g.activeTexture(g.TEXTURE0+5);
     g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
     g.uniform1f(u.flip,mirror?-1:1);
     for(let key of ['ledges','quay','causeway','banks','cataract']){
       if(!draws[key])continue;
       g.uniform1f(u.kind,key==='ledges'?1:key==='cataract'?2:key==='quay'?3:0);
       g.bindTexture(g.TEXTURE_2D,draws[key][0].texture);
       for(let d of draws[key]){
         if(mirror&&d.lo>v.p+402)continue;
         g.bindBuffer(g.ARRAY_BUFFER,d.buf);
         g.vertexAttribPointer(0,3,g.FLOAT,false,40,0);g.vertexAttribPointer(1,4,g.FLOAT,false,40,12);g.vertexAttribPointer(2,3,g.FLOAT,false,40,28);
         g.drawArrays(g.TRIANGLES,0,d.count)
       }
     }
   }
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST);g.disableVertexAttribArray(1);g.disableVertexAttribArray(2);
   g.activeTexture(g.TEXTURE0);g.viewport(0,0,v.w,v.h)
 }
}
Object.assign(Rift,{Landforms,district});
})();
