// Scenery is expressed in metres in the same moving reference frame as the ship.
(()=>{
'use strict';
const {abs,min,max,sin,cos,sqrt,PI,floor}=Math;
const {rng,soft,clamp,levels,skies,TAU,halo,flare,line,poly}=Rift;
const props={
 banks:['banks',[[0,0,627,616],[629,0,625,622],[0,628,624,613],[629,630,625,613]]],
 islands:['islets',[[81,0,603,499],[768,0,768,488],[0,515,790,463],[795,504,741,497]]],
 ice:['floes',[[0,0,758,479],[761,0,775,480]]],
 caldera:['floes',[[0,490,706,516],[709,519,827,487]]],
 harbour:['dock',[[0,0,752,480],[759,0,777,483],[0,486,752,511],[760,520,776,473]]],
 arch:['causeway',[[3,8,615,584],[636,3,617,586],[0,630,620,575],[631,625,622,586]]]
};
// The near shore is a strip of sloping, textured, three-dimensional rock faces.
// Shape, spray and audio are functions of course distance, even in a scrubbed replay.
const terrain={islands:0,ice:1,polar:1,canyon:2,caldera:3};
function conditions(r){
 const def=r.course||levels[r.sector],key=def.theme,idx=r.mission?.j??0;
 const origin=r.mission?.from??r.sector*3000;
 const u=r.z-origin+idx*183,wind=.5+.5*sin(u*.015+1.2*sin(.003*u));
 const squall=soft((wind-.24)*1.46);
 const shower=(u-397+824)%824;
 const fall=Math.min(shower,824-shower),spray=1-soft(fall/132);
 const rain=key==='harbour'?.41+squall*.59:key==='islands'?spray:0;
 const intensity=key==='islands'?spray:key==='caldera'?.19+.81*squall:.27+squall*.73;
 const shock=key==='harbour'?Math.pow(max(0,cos((u+144)*.0062)),60):0;
 const vent=(u-397+2472)%1648;
 return {def,key,idx,origin,wind,squall,spray,rain,intensity,shock,
  pan:key==='islands'?(vent<412||vent>1236?-1:1)*.81:sin(u*.01)*.78}
}
Rift.conditions=conditions;
// Split a textured quadrilateral along its shorter axis. Extend the clipping
// edge by a fraction of a pixel to close hairline cracks on high-density screens.
function facet(c,p,q,a,b,texture,x,y,width,height){
 function tri(A,B,D,x,y,w,h){
   const l=(A[0]+B[0]+D[0])/3,t=(A[1]+B[1]+D[1])/3;
   const edge=(P,first)=>{
    let X=P[0]-l,Y=P[1]-t,f=.98/max(1,Math.hypot(X,Y));
    c[first?'moveTo':'lineTo'](P[0]+X*f,P[1]+Y*f)
   };
   c.save();c.beginPath();edge(A,true);edge(B);edge(D);c.closePath();c.clip();
   c.setTransform((B[0]-A[0])/w,(B[1]-A[1])/w,(D[0]-A[0])/h,(D[1]-A[1])/h,A[0],A[1]);
   // Sample only the local portion. The atlas has mirrored consecutive spans.
   const sx=min(x,x+w),sy=min(y,y+h);
   c.drawImage(texture,sx-2,sy-2,abs(w)+4,abs(h)+4,sx-x-2,sy-y-2,abs(w)+4,abs(h)+4);
   c.restore()
 }
 tri(p,q,a,x,y,width,height);
 tri(b,a,q,x+width,y+height,-width,-height)
}
function wallNode(v,z,s,wx){
 const d=z-wx.origin+wx.idx*183,kind=terrain[wx.key];
 const tide=sin(.013*d+s*1.42+.84*cos(d*.006+2*s))+.32*cos(.03*d+2*s);
 const lip=soft((tide+.36)*.88),varn=sin(.25*d+s*6)*.48+.31*cos(.128*d+4*s)+.21*cos(.473*d+s*3);
 const y=-5.6+lip*((kind===2?40:wx.key==='polar'?23:32)+8*varn+5*sin(.058*d+s));
 const x=s*(14.9+1.5*varn+4*(1+cos(.028*d+1.5*s))+16*(1-lip));
 const incline=s*(.063+varn*.073);
 // Use a fixed texture scale in metres. Vary the silhouette without bending strata.
 return {x,y,z,incline,foot:v.at(x,-5.25,z),top:v.at(x+incline*(y+5.25),y,z),uv:v.at(x+incline*(kind===2?55:47),kind===2?49.75:41.75,z)}
}
function crags(c,v,wx,bank,s){
 const {x,y,z,foot:a,top:p}=bank,f=wallNode(v,z+8,s,wx),q=f.top,b=f.foot;
 if(max(y,f.y)<-4.49||min(a[0],b[0],p[0],q[0])>v.w+4||max(a[0],b[0],p[0],q[0])<-4)return;
 const d=z-v.p,k=terrain[wx.key],w=612,h=613;
 const m=Math.round(z/8),lane=(m%12+12)%12;
 const U=7+(k%2)*627+(lane<6?lane:12-lane)*w/6;
 const V=7+floor(k/2)*627;
 const fade=1-soft((d-74)/194);
 const light=clamp((s*(f.x-x)*.044+.092*s)+.084,0,.38);
 if(v.sun&&v.sun[0]>=min(p[0],q[0])&&v.sun[0]<=max(p[0],q[0])&&v.sun[1]>min(p[1],q[1]))v.light*=1-.95*fade;
 if(this.relief){
   this.relief.strip(bank,f,s,U,V,lane<6?w/6:-w/6,h,light,k,m);
   return
 }
 c.save();c.globalAlpha=fade;
 if(y<-4.8||f.y<-4.8){
  poly(c,[a,p,q,b],['#2c4535','#93bcd2','#b15e38','#281a22'][k])
 }else{
  let rim=[a,p];
  if(max(p[1],q[1])>0){
    const seed=rand=>sin(rand*77.362+s*129.2);
    const size=min(p[2],q[2])*min(3.3,(y+4)*.39,(f.y+4)*.39);
    for(let j=1;j<13;j++){
     const u=j/13,cut=sin(PI*u),hash=seed(m+j*19.3);
     const A=.67+.32*hash+.24*seed(m*.817+floor(j/3));
     rim.push([p[0]+(q[0]-p[0])*u+(a[0]-p[0])*A*cut*.032,
      p[1]+(q[1]-p[1])*u+size*A*cut])
    }
  }
  rim.push(q,b);
  c.beginPath();c.moveTo(a[0],a[1]);for(let j=1;j<rim.length;j++)c.lineTo(...rim[j].slice(0,2));c.closePath();c.clip();
  // The software path subdivides near faces in both directions to keep
  // perspective error small without a second graphics context.
  const cols=d<30?4:d<64?2:1,rows=d<28?10:d<57?6:d<96?3:2;
  const span=lane<6?w/6:-w/6;
  const edge=(u,t)=>{
    const depth0=1/a[2],depth1=1/b[2],f1=u*depth1/((1-u)*depth0+u*depth1);
    return [0,1].map(i=>(1-f1)*(bank.uv[i]*(1-t)+a[i]*t)+f1*(f.uv[i]*(1-t)+b[i]*t))
  };
  for(let i=cols-1;i>=0;i--){
   const l=i/cols,r=(i+1)/cols;
   let P=edge(l,0),Q=edge(r,0);
   for(let j=0;j<rows;j++){
     const A=edge(l,(j+1)/rows),B=edge(r,(j+1)/rows);
     if(max(A[1],B[1])>=0&&min(P[1],Q[1])<v.h&&min(A[0],B[0],P[0],Q[0])<v.w&&max(A[0],B[0],P[0],Q[0])>0)
       facet(c,P,Q,A,B,this.im.ledges,U+span*l,V+h*j/rows,span/cols,h/rows);
     P=A;Q=B
   }
  }
  const hue=wx.key==='polar'?'#001533':k===2?'#2c1523':'#020e20';
  c.globalAlpha*=min(.85,(wx.key==='polar'?.63:k===1?.14:.09)+light);
  poly(c,[a,p,q,b],hue);
  c.globalAlpha=fade*clamp(d/565,0,.45);
  poly(c,[a,p,q,b],wx.key==='polar'?'#24516b':k===2?'#d29d80':k===3?'#633734':'#b5d3e5');
  if(d<94&&max(a[1],b[1])<v.h*1.3){
   c.globalAlpha=fade*.42;
   line(c,a,b,1.13*a[2],k===3?'#fa5b16':'#dafbff')
  }
 }
 c.restore()
}
// Falling streams accelerate under gravity. The turbulent plume drifts downwind.
function cascade(c,v,x,z,height,type,alpha){
 const a=v.at(x,-4.5,z);
 if(a[0]<-14*a[2]||a[0]>v.w+14*a[2])return;
 const P=a[2],hot=type==='caldera',time=v.t,dir=x>0?-1:1;
 c.save();c.translate(a[0],a[1]);c.rotate(v.bank);c.scale(dir*P,P);
 c.globalAlpha=alpha*.54;
 let col=hot?'#ff7108':'#e0fbff';
 const g=c.createLinearGradient(0,-height,0,0);
 g.addColorStop(0,col+'00');g.addColorStop(.09,col+'da');g.addColorStop(.7,col+'ff');g.addColorStop(1,col+'69');
 c.fillStyle=g;c.beginPath();c.moveTo(-1.4,-height);c.quadraticCurveTo(.7,-height*.71,-1.6,0);
 c.lineTo(5.2,0);c.quadraticCurveTo(4.5,-height*.77,1.4,-height);c.fill();
 c.globalCompositeOperation=hot?'lighter':'screen';
 for(let i=0;i<41;i++){
   const u=(.627*i+time*(hot?.29:.59)*(1+.17*sin(i)))%1;
   const X=.7+sin(i*433)*1.385+u*(1.65+1.19*cos(13*i));
   const Y=-height*(1-u*u);
   c.globalAlpha=alpha*(.38+.21*cos(i*7))*sin(PI*u);
   line(c,[X,Y],[X+.19,min(0,Y+height*(.086+u*.31))],.49+.22*sin(i*.2),col)
 }
 for(let i=0;i<12;i++){
  let a=(i*.459+time*.59)%1;
  c.globalAlpha=alpha;
  halo(c,1+8*a+2*cos(i),-.67-7*a+sin(i*9),3+6*a,hot?'#ffa576':'#dff8ff',.35*sin(a*PI),.76)
 }
 c.restore()
}
function shore(c,v,r,land,wx){
 const {key,idx,origin}=wx,city=key==='harbour',polar=key==='polar',k=terrain[key];
 if(k===undefined&&!city)return;
 const start=floor((v.p-v.eye+1)/8);
 const shorelines=[];
 if(!city){
  land.relief?.reset(v);
  for(let i=start+35;i>=start;i--){
    let z=i*8;
    if(z>v.p+269||z<v.p-v.eye+1)continue;
    for(const s of [-1,1]){
      const node=wallNode(v,z,s,wx);
      shorelines[(i-start)*2+(s>0?1:0)]=node;
      crags.call(land,c,v,wx,node,s)
    }
  }
  land.relief?.paint(c,key,k,v.t)
 }
 for(let i=start+35;i>=start;i--){
  const z=i*8,d=z-v.p;
  if(d>269||d<-v.eye+1)continue;
  for(let s of [-1,1]){
   const node=shorelines[(i-start)*2+(s>0?1:0)];
   // Backlit edge details break up the ridgeline. Placement is fixed in course space.
   const rand=rng(953021+Math.imul(i+1181,69069)+s*94247+idx*78876);
   let a=rand(),b=rand(),u=rand(),v1=rand();
   const visible=1-soft((d-95)/163);
   if(city){
    if(i%5===0&&a<.60){
     const scale=45+b*25;
     land.stamp(c,v,'harbour',u<.4?1:2,s*(scale*.52+17+12*v1),-4.62,z,scale,
      {flip:s,opacity:visible,reflect:.68,squash:1+u*.66})
    }
    continue
   }
   if(node.y>8&&d<140&&d>0&&k===0&&i%4===0){
    land.stamp(c,v,'banks',k,node.x+s*4.8,node.y-3.9,z,10+a*9,
     {flip:-s,opacity:visible*soft((140-d)/50),squash:.59+.42*v1})
   }
   if(i%3===0&&a<.75){
    const size=12+u*13+(k===2?6:0);
    let dist=11.88+size*.5+(b*7)+(node.y<0?6:0);
    const factor=k===3||k===2?.87:1.1;
    land.stamp(c,v,'banks',k,s*dist,-4.63,z,size,{flip:-s,opacity:visible*(polar?.63:1),reflect:.56,squash:(.75+v1*.6)*factor});
    if(k===3){
     let bb=v.at(s*(dist-.1*size),1,z);
     c.save();c.globalCompositeOperation='lighter';halo(c,bb[0],bb[1],bb[2]*10,'#ff5512',visible*(.31+.117*sin(i+v.t*5)),.77);c.restore()
    }
   }
   if(k===0||k===3){
    const h=z-origin+idx*183-397,which=Math.round(h/824);
    if(abs(h-824*which)<=4&&s===(which%2?1:-1)){
      const zz=origin-idx*183+397+824*which;
      land.stamp(c,v,'banks',k,s*33,-4.7,zz+7,39,{flip:-s,opacity:visible,reflect:.5,squash:1.02});
      cascade(c,v,s*16.2,zz,23,key,visible)
    }
   }
  }
 }
}

class Scenery{
 constructor(images){this.im=images}
 stamp(c,v,key,id,x,y,z,width,{opacity=1,flip=1,rotate=0,reflect=0,squash=1}={}){
   const [file,regions]=props[key],rect=regions[id],p=v.at(x,y,z);
   let W=p[2]*width,H=W*rect[3]/rect[2]*squash;
   if(z<=v.p-v.eye+1||p[0]<-W*.8||p[0]>v.w+W*.8||p[1]<-H*.45||W<1||!this.im[file]||opacity<=.004)return;
   c.save();c.translate(p[0],p[1]);c.rotate(v.bank+rotate);c.scale(flip,1);c.globalAlpha=clamp(opacity);
   c.drawImage(this.im[file],...rect,-W*.5,-H,W,H);
   if(reflect){
    c.scale(1,-.9);c.globalAlpha*=reflect;c.drawImage(this.im[file],...rect,-W*.5,-H,W,H);
   }
   c.restore()
 }
 background(c,v,r,menu){
  const k=r.sector,D=r.course||levels[k],key=D.theme,w=v.w,h=v.h,m=v.m;
  const sky=this.im[D.sky],mobile=w<h*1.09,ry=v.p-(r.mission?.from??k*3000);
  let viewH=h*(key==='ice'?.715:key==='polar'?.8:key==='canyon'?.782:mobile?.778:.804),viewW=max(w*1.17,viewH*sky.width/sky.height);
  let offset=(key==='islands'?(mobile?.115*sin(ry*.0024+1.88):-.016):0);
  if(mobile&&key==='canyon')offset=.165*Math.sin(.002*ry-1.26);
  if(mobile&&key==='polar')offset=.097*Math.sin(.00186*ry+.5);
  let pan=(v.ox-w/2)*.36-v.aim*v.f*.56-v.x0*.0018*v.f+offset*viewW;
  let mx=(viewW-w)*.5;
  pan=clamp(pan,-mx+.034*w,mx-.034*w);
  let top=v.oy-viewH*D.shore,left=w/2+pan-viewW*.5;
  c.save();c.translate(v.ox,v.oy);c.rotate(v.bank);c.translate(-v.ox,-v.oy);
  c.drawImage(sky,0,0,sky.width,3,left,-h*.46,viewW,h*.46+top+1);c.drawImage(sky,left,top,viewW,viewH);
  let bottom=top+viewH;
  if(bottom<h*1.3){
    c.drawImage(sky,0,sky.height-4,sky.width,4,left,bottom-1,viewW,h*1.35-bottom);
    c.save();c.translate(left,bottom-.5);c.scale(1,-1);
    c.drawImage(sky,0,sky.height*.785,sky.width,sky.height*.215,0,-h*.55,viewW,h*.55);
    c.restore()
  }
  c.restore();
  if(D.light){
    const X=left+D.light[0]*viewW,Y=top+D.light[1]*viewH;
    v.sun=[v.ox+(X-v.ox)*v.c-(Y-v.oy)*v.b,v.oy+(Y-v.oy)*v.c+(X-v.ox)*v.b];
  }
  if(key==='caldera'){
    c.save();c.globalCompositeOperation='lighter';
    let hot=sin(r.time*3)*.08+.22;halo(c,...v.sun,h*.21,'#ff4a06',hot);
    let blink=Math.pow(max(0,cos(r.time*1.92)),70)*.36*(.8+.2*sin(r.time*91));
    if(blink&&v.s)halo(c,v.sun[0]+viewW*.11,v.sun[1]-viewH*.22,h*.81,'#b7d7ff',blink);
    for(let i=0;i<54;i++){
     let u=(i*.513+r.time*(.34+.1*cos(i)))%1;
     let x=v.sun[0]+h*(.28*cos(i*19)*u),y=v.sun[1]+h*(.51*u*u-u*(.346+.22*sin(i)));
     if(y>v.sun[1]+h*.085)continue;
     line(c,[x,y],[x+h*.002*cos(i),y+h*.006*(u-.4)],1.15,'#ffcc7aba')
    } c.restore()
  }
  if(key==='polar'){
    // Delicate auroral bands and a sweeping harbor light.
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<7;i++){
      const x=w*(.044+i*.168+.05*sin(r.time*.41+i));
      const y=v.oy-viewH*(.29+.049*sin(r.time*.39+i*1.5));
      halo(c,x,y,viewW*.156,i%3?'#09cb90':'#6350dc',.059+.042*sin(i+r.time*.92),.448)
    }
    const source=left+viewW*.954,dy=top+viewH*.502;
    flare(c,source,dy,h*.115,'#ffd07b',.52+.37*sin(r.time*1.9));c.restore()
  }
  if(key==='canyon'||key==='islands'){
   c.save();c.globalCompositeOperation='screen';
   // Spray curls up in the downdraft and dissolves over the shoreline.
   for(let i=0;i<24;i++){
    let life=(i*.138+r.time*.24)%1;
    let x=left+viewW*((key==='canyon'?.159:.31)+.042*sin(i*356)+.033*life),y=v.oy-viewH*(.023+life*.085);
    halo(c,x,y,viewH*(.03+.095*life),'#fff9d8',.14*sin(life*PI),.58)
   } c.restore()
  }
  const city=key==='harbour',warm=key==='islands';
  let start=floor((v.p-4)/89);
  for(let j=start+10;j>=start;j--){
   for(let s of [-1,1]){
    let rand=rng((j+2733)*93423+s*891521+3322*k);
    let z=89*j+rand()*49,d=z-v.p;
    if(rand()<(city?.41:.29)||d<0||d>855)continue;
    if(key==='canyon')continue;
    let surface=key==='polar'?'ice':key;
    let region=floor(rand()*props[surface][1].length);
    const vary=rand(),lateral=(1+cos(j*2+s))*.5;
    let size=(city?97:64)*(.53+vary*.95),x=s*(size*.58+19+((city?34:66)*lateral)+rand()*25);
    if(city)region=1+Math.floor(rand()*2);
    if(key==='ice'&&region===0)size*=.53;
    let fade=(1-soft((d-371)/481))*(.995-.23*soft(d/478));
    if(key==='polar'){size*=.65;fade*=.49}
    this.stamp(c,v,surface,region,x,-4.7,z,size,{opacity:fade,flip:rand()>.48?1:-1,squash:city?1:.64+rand()*.61,reflect:.61});
   }
  }
  v.wx=conditions(r);v.light=1;
  shore(c,v,r,this,v.wx);
  let light=key==='islands'||key==='ice';
  if(light){
   c.save();c.globalCompositeOperation='lighter';
   halo(c,v.ox,v.oy,h*.96,light?'#a1d7fc':'#9971b8',.135,.102);
   c.restore()
  }
  // Span the full route. Keep each structure fixed in the landscape as the
  // pilot crosses a 3 km boundary, including scenery behind the camera.
  const base=v.p-ry;
  const length=r.mission?.len||3000;
  const shift=(r.mission?.j||0)*49;
  const shape={islands:0,ice:1,polar:1,canyon:2,caldera:3}[key];
  for(let block=floor((ry+600)/3000);block>=max(0,floor((ry-195)/3000));block--){
   const start=block*3000;
   if(shape!==undefined){
    const arches=key==='canyon'?[220,794,1098,1776,2399]:[236,976,1890,2552];
    for(let j=arches.length-1;j>=0;j--){
      const at=arches[j]+start+shift+(block?63*sin(31*block+j*4):0);
      if(at>length-170||D.spans.some(b=>abs(start+b-at)<145))continue;
      let d=at-ry,z=base+at;
      if(d>439||d<4-v.eye)continue;
      let scale=(shape===0?75:shape===1?69:59)*(1+.13*sin(8*j+block*7));
      let fade=soft((439-d)/208)*(key==='polar'?.65:1);
      if(!v.closest||abs(d)<abs(v.p-v.closest))v.closest=z;
      let flip=(j+block)%2===0?1:-1;
      for(let depth of [7,3,0]){
        this.stamp(c,v,'arch',shape,0,-5.3,z+depth,scale+depth*.32,{flip,opacity:fade*(depth?.57:1),reflect:depth?0:.53,squash:.83+.12*sin(j*19+block)});
      }
    }
   }
   for(let a of D.spans){
    let at=start+a;
    if(at>length-160)continue;
    let z=at+base;if(z>v.p-185&&z<v.p+594){
     if(!v.closest||abs(v.p-z)<abs(v.p-v.closest))v.closest=z;
     this.bridge(c,v,z,D)
    }
   }
  }
 }
 bridge(c,v,z,D){
  let city=D.theme==='harbour',silver=D.theme==='ice',warm=D.theme==='islands',burn=D.theme==='caldera';
  let day=warm||silver||D.theme==='canyon';
  let f=day?'#daddd6':'#47455a',dark=day?'#495362':'#111423',edge=day?'#fff3d6':'#9a8391';
  let d=z-v.p,A=soft((593-d)/293);
  let a=(x,y,u=0)=>v.at(x,y,z+u);
  c.save();
  c.globalAlpha=A;
  const top=city?58:42;
  for(let s of [-1,1]){
   let X=s*12.6;
   // Fan stays anchored at points along the curved viaduct.
   for(let sign of [-1,1]){
    if(sign<0&&d<0)continue;
    for(let j=16;j>0;j--){
     let end=sign*(j*8+6),y=top-1-(16-j)*1.52;
     if(d+end<-v.eye&&d<0)continue;
     let p=a(X,y),q=a(s*9.65,.31,end);
     if(d<-v.eye+1&&d+end>0){
       let u=(1-v.eye-d)/end;
       p=a(X-s*2.95*u,y*(1-u)+.31*u,1-v.eye-d)
     }else if(d+end<1-v.eye&&d>0){
       let u=(1-v.eye-d)/end;
       q=a(X-s*2.95*u,y*(1-u)+.31*u,1-v.eye-d)
     }
     let w=clamp(.117*max(p[2],q[2]),.51,v.h*.004);
     line(c,p,q,w*1.21,dark);line(c,p,q,w*.59,day?'#f1ece1b2':j%2?'#f085a0a0':'#49cfffa6');
    }
   }
   if(d<1-v.eye)continue;
   let local=(x,y,b=0)=>a(X+s*x,y,b);
   let base=local(-1.82,-6),cap=local(-1.22,top),R=cap[2];
   let grad=c.createLinearGradient(cap[0],cap[1],base[0],base[1]);
   grad.addColorStop(0,f);grad.addColorStop(.76,day?'#a1a6ac':'#242334');grad.addColorStop(1,dark);
   poly(c,[base,cap,local(1.22,top),local(1.85,-6)],grad);
   poly(c,[base,local(-1.82,-6,4.8),local(-1.22,top,4.8),cap],dark);
   line(c,cap,base,R*.11,edge);
   line(c,local(.49,2),local(.49,top-2),R*.49,dark);
   line(c,local(.49,3),local(.49,top-2.3),R*.162,D.color);
   for(let i=1;i<15;i++){
    let y=i*top/15;
    line(c,local(-1.22,y),local(1.22,y),.046*R,dark);
    if(i>4)line(c,local(-1.28,y),local(-.88,y),.129*R,'#fff2d5')
   }
   let xx=local(0,top+1);
   line(c,cap,xx,.092*R,dark);flare(c,xx[0],xx[1],R*1.82,'#ff4630',.86)
  }
  if(d>1-v.eye){
   let Y=top*.718,P=a(0,0)[2];
   if(!silver){
    poly(c,[a(-12,Y),a(12,Y),a(12,Y+2),a(-12,Y+2)],f);
    line(c,a(-12,Y),a(12,Y),.54*P,dark);line(c,a(-12,Y+.49),a(12,Y+.49),.16*P,D.color);
    for(let s of [-1,1]){
     line(c,a(s*12,Y-7),a(s*5.8,Y),1.03*P,dark);
     line(c,a(s*12,Y-6.7),a(s*5.8,Y+.3),.72*P,f)
    }
   }
  }
  c.restore()
 }
}
Rift.Scenery=Scenery;
Rift.art=[...new Set([21,...skies,...(Rift.Campaign?[22,23,24,...Rift.Campaign.chapters.map(c=>c[1].sky)]:[]),'islets','dock','floes','tarmac','barricade','phase','canopy','causeway','banks','ledges'])];
})();
