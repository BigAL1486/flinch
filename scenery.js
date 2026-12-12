// Scenery is expressed in metres in the same moving reference frame as the ship.
(()=>{
'use strict';
const {abs,min,max,sin,cos,sqrt,PI,floor}=Math;
const {rng,soft,clamp,levels,skies,TAU,halo,flare,line,poly}=Rift;
const props={
 islands:['islets',[[81,0,603,499],[768,0,768,488],[0,515,790,463],[795,504,741,497]]],
 ice:['floes',[[0,0,758,479],[761,0,775,480]]],
 caldera:['floes',[[0,490,706,516],[709,519,827,487]]],
 harbour:['dock',[[0,0,752,480],[759,0,777,483],[0,486,752,511],[760,520,776,473]]],
 arch:['causeway',[[3,8,615,584],[636,3,617,586],[0,630,620,575],[631,625,622,586]]]
};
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
Rift.art=[...new Set([21,...skies,...(Rift.Campaign?[22,23,24,...Rift.Campaign.chapters.map(c=>c[1].sky)]:[]),'islets','dock','floes','tarmac','barricade','phase','canopy','causeway'])];
})();
