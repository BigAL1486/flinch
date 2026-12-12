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
 arch:['causeway',[[3,8,615,584],[636,3,617,586],[0,630,620,575],[631,625,622,586]]],
 sky:['flyby',[[3,69,882,344],[1010,0,382,467],[0,473,824,529],[990,477,390,534]]]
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
  const sky=this.im[D.sky],mobile=w<h*1.09,ry=v.p%3000;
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
  if(key==='islands'&&v.s){
   c.save();c.strokeStyle='#091c26d5';
   for(let i=0;i<17;i++){
    let t=r.time*.085+i*.016,sz=h*(.004+.006*(1+cos(i))*.5),x=(.03+(t%1)*.94)*w,y=h*(.207+.069*sin(i*8+t*4))+.03*w*sin(v.bank);
    let f=.6*sz*sin(i*23.7+r.time*5.5);
    c.beginPath();c.moveTo(x-sz,y-f);c.quadraticCurveTo(x-.3*sz,y-.35*sz,x,y);c.quadraticCurveTo(x+.3*sz,y-.35*sz,x+sz,y-f);c.lineWidth=max(.62,sz*.19);c.stroke()
   }c.restore()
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
    if(warm&&s>0&&z>820&&z<1270)continue;
    if(s===-1&&warm&&z>2150&&z<2480)continue;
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
  let base=k*3000;
  if(key==='islands'||key==='harbour'){
    for(let n of key==='islands'?[294,2150]:[908,2180]){
     let dz=n-ry,z=v.p+dz*1.34;
     if(dz>0&&dz<650){
      let y=14+dz*.063,x=clamp(-v.aim*.3*dz,-31,31)+4*sin(n)+dz*.025;
      this.stamp(c,v,'sky',0,x,y,z,54,{opacity:soft((640-dz)*.005),rotate:.05*sin(n)});
      if(dz<171){
       c.save();c.globalCompositeOperation='lighter';
       for(let s of [-1,1]){let g=v.at(x+s*3.45,y+8.2,z);flare(c,g[0],g[1],g[2]*2.5,'#ffdcad',.88)}
       c.restore()
      }
     }
    }
  }
  if(warm){
    for(let [at,s] of [[1110,1],[2350,-1]]){
      let d=at-ry,u=clamp((418-d)/441);
      if(d>0&&d<418){
       let jump=sin(PI*u*.82),X=s*(32+7*cos(u*PI));
       this.stamp(c,v,'sky',2,X,-4.7,base+at,32,{opacity:soft(u*6),flip:-s,squash:.22+jump,reflect:.47})
      }
    }
  }
  if(key==='canyon'){
    for(let j=0;j<11;j++){
      let z=base+428+j*202,d=z-v.p;
      if(d<0||d>1380)continue;
      let s=j%2?1:-1;
      this.stamp(c,v,'sky',1,s*(42+21*cos(j*5))+8*sin(r.time*.26),23+9*(1+cos(j*151))+sin(r.time)*1.8,z,24,{opacity:.97*soft((1380-d)/606),rotate:.04*sin(r.time*.61+j)})
    }
  }
  if(key==='ice'){
    for(let j=0;j<18;j++){
      let z=base+146+j*186,d=z-v.p,s=j%2?1:-1;
      if(d<0||d>1000)continue;
      this.stamp(c,v,'sky',1,s*(48+27*cos(j*.65))+8*sin(r.time*.2),20+15*(1+cos(j*19))+sin(r.time)*1.5,z,19,{opacity:soft((1000-d)/430),rotate:.042*sin(r.time*.7+j)})
    }
    for(let at of [270,1210,2170,2810]){
      let z=at+base,d=z-v.p;if(d<0||d>427)continue;
      c.save();c.globalAlpha=soft((420-d)/204);
      for(let i=0;i<2;i++){
       let Z=z+i*11;
       for(let j=-13;j<13;j++){
        let cord=x=>v.at(x,21+x*x*.00045,Z);
        line(c,cord(j*13),cord(j*13+13),.062*v.at(0,0,Z)[2],'#22212b');
       }
       for(let j=-3;j<=3;j++){
        let x=49*j+(i?1:-1)*(r.time*6.45%49)+i*11;
        this.stamp(c,v,'sky',3,x,12.9+x*x*.00045,Z,6,{opacity:soft((420-d)/207),rotate:.03*sin(r.time*1.22)})
       }
      }c.restore()
    }
  }
  if(key==='polar'){
    for(let [at,s] of [[636,1],[1870,-1]]){
      let d=at-ry,u=clamp((400-d)/407);
      if(d>0&&d<400)this.stamp(c,v,'sky',2,s*(32+cos(u*PI)*8),-4.7,base+at,33,{opacity:.71*soft(u*5),flip:-s,squash:.24+sin(PI*u*.82),reflect:.62});
    }
  }
  const shape={islands:0,ice:1,polar:1,canyon:2,caldera:3}[key];
  if(shape!==undefined){
    const gates=key==='canyon'?[220,794,1098,1776,2399]:[236,976,1890,2552];
    for(let j=gates.length-1;j>=0;j--){
      let d=gates[j]-ry+((r.mission?.j||0)*49),z=v.p+d;
      if(d>439||d<4-v.eye)continue;
      let scale=(shape===0?75:shape===1?69:59)*(1+.19*Math.sin(8*j));
      let fade=soft((439-d)/208)*(key==='polar'?.57:1);
      if(!v.closest||abs(d)<abs(v.p-v.closest))v.closest=z;
      let flip=j%2===0?1:-1;
      for(let depth of [7,3,0]){
        this.stamp(c,v,'arch',shape,0,-5.3,z+depth,scale+depth*.32,{flip,opacity:fade*(depth?.57:1),reflect:depth?0:.53,squash:.83+.12*sin(j*19)});
      }
    }
  }
  for(let a of D.spans){
   let z=a+base;if(z>v.p-185&&z<v.p+594){
    if(!v.closest||abs(v.p-z)<abs(v.p-v.closest))v.closest=z;
    this.bridge(c,v,z,D)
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
Rift.art=[...new Set([21,...skies,...(Rift.Campaign?[22,23,24,...Rift.Campaign.chapters.map(c=>c[1].sky)]:[]),'islets','dock','floes','tarmac','barricade','phase','canopy','flyby','causeway'])];
})();
