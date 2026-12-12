// FLINCH | Right-handed local solids. +Z faces the lens, +Y points down.
// The WebGL and software pipelines share projected vertices, UVs and normals.
(()=>{
'use strict';
const {sin,cos,sqrt,abs,max,min,hypot,pow,PI}=Math, tau=2*PI, clamp=a=>max(0,min(1,a));
function mesh(cols,rows,fn,reverse=false) {
  const n=(cols+1)*(rows+1), xyz=new Float32Array(n*8), idx=new Uint16Array(6*cols*rows);
  let k=0;
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
    let a=j*(cols+1)+i,b=a+cols+1,p=fn(i/cols,j/rows);
    xyz.set(p,a*8);
    if(i<cols&&j<rows){
      if(reverse)idx.set([a,b,a+1,a+1,b,b+1],k); else idx.set([a,a+1,b,b,a+1,b+1],k);
      k+=6;
    }
  }
  return {xyz,idx,screen:new Float32Array(n*8)};
}
function solid(id,asp) {
  if(id<=4||id===18) {
    // Two hemispheres with matched equatorial UVs. The sphere actually rolls.
    return mesh(72,42,(u,v)=>{
      let a=u*tau,b=(v-.5)*PI,x=sin(a)*cos(b),y=sin(b),z=cos(a)*cos(b);
      return [x,y,z,.5+x*.475,.5+y*.475,x,y,z];
    });
  }
  if(id===20) return mesh(84,36,(u,v)=>{
    let a=u*tau,b=v*tau,r=.636+.347*cos(b),x=cos(a)*r,y=sin(a)*r;
    return [x,y,.342*sin(b),.5+x*.5,.5+y*.499,cos(a)*cos(b),sin(a)*cos(b),sin(b)];
  });
  // Construct two surfaces for each form. Curvature is also used for specular lighting.
  const ell=(x,y,rx,ry,z=1)=>z*sqrt(max(0,1-(x/rx)**2-(y/ry)**2));
  const bell=(x,y,rx,ry)=>Math.exp(-((x/rx)**2+(y/ry)**2));
  const surface=(x,y)=>{
    let X=abs(x),Y=abs(y);
    switch(id){
      case 5: case 6: case 7: case 8: case 9: {
        let train=id===8,truck=id===7||id===9;
        let roof=clamp((y+.9)/(truck?1.16:1.1)), grille=(truck?.56:.8)*(1-(1-roof)**2);
        return train?.08+1.04*ell(x*.92,y-.30,1.1,1.3):.05+grille*(1-.56*X**3)-.19*max(0,y-.69)+.034*cos(12*x)+.044*cos(6*y);
      }
      case 10:return .05+.75*ell(x,y,.79,.92)+.20*bell(x,y-.07,.18,.22);
      case 11:return .03+.93*ell(x,y+.05,.53,.68)+.21*bell(x,y+.18,.3,.23)-.3*bell(x,y-.16,.23,.21);
      case 12:return .06+.65*ell(x,y-.12,.93,.7)-.34*bell(x,y-.22,.58,.35)+.13*bell(x-.41,y+.6,.28,.3);
      case 13:return .05+.6*ell(x,y+.45,.44,.56)+.12*(1+sin(10*x+7*y))*clamp(y+.52);
      case 14:return .02+.94*ell(x,y-.12,.68,.65)+.18*bell(x,y,.42,.29)-.11*bell(x,y-.33,.35,.12);
      case 15:return .06+.79*ell(x,y,.98,.97)+.069*sin(10*x+cos(y*14))*cos(9*y+4*x)+.028*sin(32*x+10*y);
      case 16:return .04+.46*ell(x,y,.5,.54)+.03*bell(x,y,.3,.3);
      case 17:return .05+.68*ell(x,y,1,.92)+.17*bell(x,y+.6,.33,.4);
      case 22:return .042+.115*ell(x,y,1.1,1.2)+.212*ell(abs(x)-.28,y-.35,.188,.54)+.16*bell(x,y+.26,.142,.75)+.06*x*x;
      case 23:return .022+.132*ell(x,y,1.045,1.12)+.263*ell(abs(x)-.306,y-.34,.182,.681)+.18*bell(x,y+.321,.095,.8);
      case 24:return .033+.078*ell(x,y,1.15,1.3)+.256*ell(abs(x)-.259,y-.34,.196,.55)+.178*bell(x,y+.34,.129,.665)+.051*bell(abs(x)-.65,y,.28,.5);
      case 21:return .02+.12*ell(x,y,1.06,1.14)+.23*ell(abs(x)-.266,y-.31,.198,.71)+.14*bell(x,y+.34,.128,.66)-.14*bell(x,y+.87,.38,.34);
      case 19:return .03+max(.75*ell(x,y-.45,1.04,.56),.63*ell(x+.06,y+.36,.68,.6))+.31*bell(x+.14,y+.32,.37,.17);
    }
  };
  // Front/back volume with the contour cut by the object's coverage texture.
  return mesh(60,104,(u,v)=>{
    let x=2*u-1,y=1-abs(v*4-2),front=v<=.5,s=front?1:-1;
    let z=surface(x,y),nx=(surface(x-.013,y)-surface(x+.013,y))/.026,
        ny=(surface(x,y-.013)-surface(x,y+.013))/.026/asp,
        len=hypot(nx,ny,1);
    return [x,y*asp,s*z,u,.5+y*.5,nx/len,ny/len,s/len];
  });
}
function set(id) {
  // Inverse project a photograph onto road, stand, reef and sky geometry.
  return mesh(60,44,(u,v)=>{
    let x=u-.5,y=v-.5,side=abs(x)*2, d=.08;
    if(id===0||id===1) d+=clamp((y-.025)*2.13)*.87+clamp((side-.45)*1.9)*.16*clamp((.06-y)*7);
    if(id===2)d+=side**2*(.66+.1*sin(v*17))+abs(y)*.22;
    if(id===3)d+=max(0,y-.22)*1.3+side**5*.7;
    if(id===4)d+=.83*sqrt(max(0,1-(x/.227)**2-((y+.165)/.356)**2))+.15*side;
    let z=1/(.14+d);
    return [x*z,y*z,z,u,v,0,0,0];
  });
}
const vs='attribute vec3 pos;attribute vec2 uv;attribute vec3 light;varying vec2 t;varying vec3 l;uniform vec2 unit;void main(){gl_Position=vec4(pos.xy*unit+vec2(-1.,1.),pos.z,1.);t=uv;l=light;}';
const fs='precision mediump float;uniform sampler2D photo;uniform vec3 specular; varying vec2 t;varying vec3 l;void main(){vec4 c=texture2D(photo,t);if(c.a<0.11)discard;gl_FragColor=vec4(c.rgb*l.x+specular*l.y+vec3(0.07,0.43,0.66)*l.z,c.a);}';
class Lens {
  constructor(canvas,images,aux,alpha=false){
    this.alpha=alpha;
    this.canvas=canvas;this.images=images;this.aux=aux;this.cache={};
    let g=this.gl=canvas.getContext('webgl',{alpha:alpha,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!g) {this.ctx=canvas.getContext('2d',{alpha:alpha});return}
    let p=this.program=g.createProgram();
    for(let [kind,source] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
      let s=g.createShader(kind);g.shaderSource(s,source);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(p,s);
    }
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    g.useProgram(p);this.unit=g.getUniformLocation(p,'unit');
    this.specular=g.getUniformLocation(p,'specular');
    this.vbo=g.createBuffer();this.ibo=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.vbo);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ibo);
    for(const [name,n,off] of [['pos',3,0],['uv',2,12],['light',3,20]]) {
      let a=g.getAttribLocation(p,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,n,g.FLOAT,false,32,off);
    }
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  }
  prep(key){
    if(this.cache[key])return this.cache[key];
    let img=this.images[key],w=img.width,h=img.height,g=this.gl,tex;
    if(!w||!h)return;
    if(g) {
      tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      for(let t of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,t,g.CLAMP_TO_EDGE);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
    } else {
      let c=this.aux(w,h),ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      tex=ctx.getImageData(0,0,w,h).data;
    }
    let shape=typeof key==='number'?solid(key,h/w):set(['stadium','tokyo','sea','space','hero'].indexOf(key));
    return this.cache[key]={tex,w,h,...shape};
  }
  begin(){
    let w=this.w=this.canvas.width,h=this.h=this.canvas.height,g=this.gl;
    if(g){
      g.viewport(0,0,w,h);g.uniform2f(this.unit,2/w,-2/h);
      g.clearColor(.01,.025,.04,this.alpha?0:1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    }else{
      if(this.buf?.width!==w||this.buf?.height!==h){this.buf=this.ctx.createImageData(w,h);this.depth=new Float32Array(w*h)}
      this.depth.fill(2);this.buf.data.fill(0);
    }
  }
  world(key,p){
    let item=this.prep(key);if(!item)return;
    let {xyz:t,screen:b}=item,w=this.w,h=this.h;
    let width=max(w,h*1.5)*p.zoom,height=width/1.5;
    if(p.sky){height=.865*h;width=max(1.76*h,w*1.17)}
    let c=cos(p.roll),s=sin(p.roll),y0=h*.5+p.offset*height;
    for(let i=0;i<t.length;i+=8){
      let d=t[i+2],u=t[i+3],v=t[i+4],inv=1/(d-p.forward);
      let x=(t[i]+p.cx)*inv*width+p.dx,y=(t[i+1]+p.cy)*inv*height+p.dy;
      b[i]=w*.5+x*c-y*s;b[i+1]=y0+y*c+x*s;b[i+2]=.75+d*.022;b[i+3]=u;b[i+4]=v;
      let l=1;
      if(p.shadow){
        let a=(b[i]-p.shadow.x)/p.shadow.r,e=(b[i+1]-p.shadow.y)/p.shadow.ry;
        l-=.89*clamp(1-(a*a+e*e));
        l+=.53*clamp(1-abs(abs(a)-.64)*4)*clamp(1-abs(e-1.5)*.32);
      }
      b[i+5]=l;b[i+6]=b[i+7]=0;
    }
    this.paint(item);
  }
  model(id,p) {
    let item=this.prep(id);if(!item)return;
    const {xyz:t,screen:b}=item,ca=cos(p.yaw),sa=sin(p.yaw),cb=cos(p.pitch),sb=sin(p.pitch),cc=cos(p.spin),sc=sin(p.spin);
    let a=ca*cc-sa*sb*sc,j=-cb*sc,k=sa*cc+ca*sb*sc,d=ca*sc+sa*sb*cc,e=cb*cc,f=sa*sc-ca*sb*cc,g=-sa*cb,h=sb,l=ca*cb;
    item.tint=p.tint||null;
    const water=id>=10&&id<=14,fog=water?.54*clamp((p.ms-90)/1350):0,turn=water?sin(p.time*6)*.17:0;
    for(let i=0;i<t.length;i+=8){
      let x=t[i],y=t[i+1],z=t[i+2],nx=t[i+5],ny=t[i+6],nz=t[i+7];
      if(water){y+=turn*x*x*x;z+=turn*x*x;if(id===13)y+=.1*sin(7*x+p.time*5)*clamp(y+.25)}
      let zz=g*x+h*y+l*z,r=p.r/(1-zz*p.lens);
      b[i]=p.x+r*(a*x+j*y+k*z);b[i+1]=p.y+r*(d*x+e*y+f*z);b[i+2]=-.39*zz;
      b[i+3]=t[i+3];b[i+4]=t[i+4];
      let X=a*nx+j*ny+k*nz,Y=d*nx+e*ny+f*nz,Z=g*nx+h*ny+l*nz;
      let key=-X*.37-Y*.74+Z*.56,rim=clamp(X*.93-Y*.22-Z*.17);
      let gloss=clamp(-X*.27-Y*.47+Z*.839);
      let sun=water?sin(x*16+p.time*2+sin(y*12+p.time))*sin(y*22+sin(x*6+p.time*3))*.075:0;
      b[i+5]=(p.light+.135*key+sun)*(1-fog);
      b[i+6]=.24*rim**3+(id>=3&&id<=9?.4:.125)*gloss**25;
      if(p.tint){
        const sky=clamp(X*p.azimuth-Y*.43+Z*.773);
        b[i+6]+=.074*clamp(.45-Y)+p.glint*(sky**18*.43+rim**4*.25)
      }
      b[i+7]=fog*.62;
    }
    this.paint(item);
  }
  paint(item){
    let g=this.gl;
    if(!g)return this.raster(item);
    g.uniform3fv(this.specular,item.tint||[.74,.91,1]);
    g.bindTexture(g.TEXTURE_2D,item.tex);
    g.bufferData(g.ARRAY_BUFFER,item.screen,g.STREAM_DRAW);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER,item.idx,g.STREAM_DRAW);
    g.drawElements(g.TRIANGLES,item.size??item.idx.length,g.UNSIGNED_SHORT,0);
  }
  // Portable z-buffer fallback. Same mesh data on devices without WebGL.
  raster({screen:s,idx,tex,w,h,size=idx.length,tint}) {
    const [red,green,blue]=tint||[.74,.91,1];
    let W=this.w,H=this.h,dst=this.buf.data,z=this.depth;
    for(let q=0;q<size;q+=3){
      let a=idx[q]*8,b=idx[q+1]*8,c=idx[q+2]*8;
      let x=s[a],y=s[a+1],x1=s[b],y1=s[b+1],x2=s[c],y2=s[c+1];
      let dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
      if(abs(det)<.00001)continue;
      let i0=max(0,Math.floor(min(x,x1,x2))),i1=min(W-1,Math.ceil(max(x,x1,x2)));
      let j0=max(0,Math.floor(min(y,y1,y2))),j1=min(H-1,Math.ceil(max(y,y1,y2)));
      if(i0>i1||j0>j1)continue;
      let db=ey/det,dc=-dy/det;
      for(let j=j0;j<=j1;j++){
        let B=((i0+.5-x)*ey-(j+.5-y)*ex)/det,C=((j+.5-y)*dx-(i0+.5-x)*dy)/det;
        for(let i=i0;i<=i1;i++,B+=db,C+=dc){
          let A=1-B-C;if(A<-.00001||B<-.00001||C<-.00001)continue;
          let pt=j*W+i,D=A*s[a+2]+B*s[b+2]+C*s[c+2];if(z[pt]<D)continue;
          let u=clamp(A*s[a+3]+B*s[b+3]+C*s[c+3])*(w-1),v=clamp(A*s[a+4]+B*s[b+4]+C*s[c+4])*(h-1);
          let t=(Math.round(u)+Math.round(v)*w)*4;
          if(tex[t+3]<58)continue;
          let L=A*s[a+5]+B*s[b+5]+C*s[c+5],K=255*(A*s[a+6]+B*s[b+6]+C*s[c+6]),F=255*(A*s[a+7]+B*s[b+7]+C*s[c+7]);
          z[pt]=D;let o=pt*4;
          if(D<.7){
            let U=u|0,V=v|0,l=(U+w*V)*4,r=U<w-1?l+4:l,bot=V<h-1?w*4:0,fx=u-U,fy=v-V;
            let q0=(1-fx)*(1-fy)*L,q1=fx*(1-fy)*L,q2=(1-fx)*fy*L,q3=fx*fy*L;
            dst[o]=tex[l]*q0+tex[r]*q1+tex[l+bot]*q2+tex[r+bot]*q3+red*K+.07*F;
            dst[o+1]=tex[l+1]*q0+tex[r+1]*q1+tex[l+1+bot]*q2+tex[r+1+bot]*q3+green*K+.43*F;
            dst[o+2]=tex[l+2]*q0+tex[r+2]*q1+tex[l+2+bot]*q2+tex[r+2+bot]*q3+blue*K+.66*F;
          }else{dst[o]=tex[t]*L;dst[o+1]=tex[t+1]*L;dst[o+2]=tex[t+2]*L}
          dst[o+3]=255;
        }
      }
    }
  }
  finish(){if(!this.gl)this.ctx.putImageData(this.buf,0,0)}
}
globalThis.FlinchLens=Lens;
})();
