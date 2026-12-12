(()=>{
'use strict';
const {PI,abs,cos,sin,min,max,hypot,floor,sqrt,exp}=Math;
const {View,Terrain,Pilot,clamp,mix,soft,skies,mood,ring,bad,gold,distance,finish,gateX,halo,line,poly,flare,rng,TAU}=Rift;
class Velocity{
 constructor(bg,over,images,aux=(w,h)=>{let b=document.createElement('canvas');b.width=w;b.height=h;return b}){
  this.bg=bg;this.over=over;this.c=over.getContext('2d');this.im=images;
  this.lens=new FlinchLens(bg,images,aux);this.land=new Terrain(this.lens);this.pilot=new Pilot(images,aux);
  let random=rng(1149);this.dust=Array.from({length:360},()=>[random(),random(),random(),random(),random()]);
 }
 runway(c,v,r){
  const k=r.sector,t=r.time,w=v.w,h=v.h,col=mood[k],m=v.m,jet=r.warp>0?'#ff46ed':ring;
  const at=(...p)=>v.at(...p);
  let first=floor((r.z-14)/4),last=first+53;
  for(let i=last;i>first;i--){
    let z=i*4;
    c.globalAlpha=clamp((r.z+199-z)/79);
    let pts=[at(-8.6,-.04,z),at(8.6,-.04,z),at(8.6,-.04,z-4),at(-8.6,-.04,z-4)];
    poly(c,pts,k===0?'#110e2069':k===1?'#198ac649':k===2?'#09041f88':'#0d051197');
    for(let s of [-1,1]){
      let a=at(s*8.42,.05,z-4),b=at(s*8.42,.05,z),e=at(s*9.52,.052,z),d=at(s*9.52,.052,z-4),top=at(s*8.42,.67,z-4),up=at(s*8.42,.67,z);
      let L=a[2],tri=[top,up,e,d];poly(c,tri,i%4===0?'#263543':'#1c242c');
      poly(c,[a,b,up,top],i%3===0?'#111622':'#060b15');
      line(c,a,b,.2*L,col+'bb');line(c,top,up,.079*L,'#e7eafa');
      line(c,at(s*8.05,.1,z-4.06),at(s*8.05,.1,z),.091*L,jet);
      line(c,at(s*7.81,.1,z-4.06),at(s*7.81,.1,z),.022*L,'#d8ebff89');
      if(i%3===0){
       line(c,at(s*6.97,.04,z-2.6),at(s*6.97,.04,z),L*.16,'#fffbdfb6');
       line(c,top,at(s*8.42,1.55,z-4),L*.19,'#172130');
       line(c,at(s*8.42,1.1,z-4),at(s*8.42,1.59,z-4),L*.109,'#fffbe3');
       let b=at(s*8.42,1.48,z-4);
       flare(c,b[0],b[1],L*.92,col,.77);
      }
      if(i%2===0)line(c,at(s*2.48,0,z-2.55),at(s*2.48,0,z),L*.052,'#eeffff66')
      if(i%8===0&&i<last-7){
        let p=at(s*8.89,.26,z),p1=at(s*8.89,3.7,z),p2=at(s*8.52,4.15,z);
        poly(c,[p,p1,p2,at(s*8.63,.26,z)],'#151925');line(c,p,p1,L*.072,col);line(c,p1,p2,L*.182,'#efffff');
      }
    }
    if(i%2===0&&i<last-7){
      let p=at(0,.145,z),L=p[2];line(c,at(-8.3,.05,z),at(8.3,.05,z),L*.031,'#edf4ff26')
    }
  }
  c.globalAlpha=1;
 }
 arch(c,v,r,z,portal){
   const k=r.sector,t=r.time,u=v.at(0,.15,z),P=u[2],m=v.m;
   if(P<1)return;
   const rad=portal?9.52:10.93,col=portal?'#84fff0':mood[k],alpha=clamp((r.z+202-z)/68);
   c.save();c.translate(u[0],u[1]);c.rotate(v.bank);c.globalAlpha*=alpha;
   let R=P*rad;
   let arc=(radius,a,b,w,clr)=>{c.lineWidth=w;c.strokeStyle=clr;c.beginPath();c.arc(0,0,radius,a,b);c.stroke()};
   arc(R,PI,2*PI,P*1.33,'#0d1119');
   arc(R+P*.54,PI,TAU,P*.2,'#78848d');
   arc(R-P*.53,PI,TAU,P*.16,col);
   for(let j=0;j<36;j++){
    let a=PI+j*PI/36;
    arc(R,a+.006,a+PI/36-.006,P*.61,j%3?'#2e3441':'#667581');
    if(j%3===0)arc(R,a+.013,a+PI/36-.012,P*.19,'#e8fcff');
   }
   if(portal){
     // A live preview of the next world is visible inside the rift.
     let next=this.im[skies[(k+1)%4]];
     c.save();c.beginPath();c.arc(0,0,R*.926,0,TAU);c.clip();
     c.globalAlpha*=.97;c.drawImage(next,-R*2,-R*1.36,R*4,R*2);c.restore();
     c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){
       let a=t*(i%2?1.5:-.93)+i*1.44;arc(R*(.8+.025*i),a,a+1.65,max(1,P*.07),i%2?'#ffffff':'#52feff');
     }
     arc(R*.915,0,TAU,P*.35,'#9dffffdc');halo(c,0,-R*.45,1.18*R,'#36d8ff',.49)
   }
   c.restore()
 }
 wall(c,v,r,z,lo,hi,salt){
   if(hi-lo<.16)return;
   let Y=4.46+.25*sin(salt),b=v.at(lo,0,z),l=b[2],a=(x,y,d=0)=>v.at(x,y,z+d),col=r.warp>0?'#ff51eb':bad;
   let p0=a(lo,.05),p1=a(lo,Y),p2=a(hi,Y),p3=a(hi,.05),top=a(lo,Y,2.45),top2=a(hi,Y,2.45);
   let shade=c.createLinearGradient(0,p1[1],0,p0[1]);shade.addColorStop(0,'#421b26');shade.addColorStop(.42,'#230a19');shade.addColorStop(1,'#791925');
   poly(c,[p0,p1,p2,p3],shade);poly(c,[p1,p2,top2,top],'#596478');
   poly(c,[p1,top,a(lo,0,2.45),p0],'#381121');poly(c,[p2,top2,a(hi,0,2.45),p3],'#211120');
   poly(c,[p0,p1,p2,p3],shade);
   for(let x=lo+.45;x<hi-1.01;x+=1.27){
    let s=hi<=1?1:-1;
    let k=x+.38;line(c,a(k,.38),a(k+s*.52,Y-.39),l*.42,'#9d3341');
    line(c,a(k+.21,.38),a(k+s*.52+.21,Y-.39),l*.08,'#fa5142');
   }
   for(let y of [.34,Y-.29]){
    line(c,a(lo,y),a(hi,y),l*.48,'#080c19');line(c,a(lo,y),a(hi,y),l*.163,col);
    line(c,a(lo,y),a(hi,y),l*.057,'#ffebd7')
   }
   for(let x of [lo+.14,hi-.14]){
    line(c,a(x,0),a(x,Y),l*.38,'#242537');line(c,a(x,.12),a(x,Y-.1),l*.17,col);
    let p=a(x,Y);flare(c,...p.slice(0,2),l*1.83,col,.94);
   }
   let center=a((lo+hi)*.5,Y*.54),R=l*.58;
   c.save();c.translate(center[0],center[1]);c.rotate(v.bank);
   if(hi-lo>2.1){
     c.fillStyle='#2b0415';c.beginPath();c.arc(0,0,R*1.37,0,TAU);c.fill();
     line(c,[-R*.54,-R*.54],[R*.54,R*.54],R*.34,'#fff3eb');
     line(c,[-R*.54,R*.54],[R*.54,-R*.54],R*.34,'#fff3eb')
   }
   c.restore();
   c.save();c.globalCompositeOperation='lighter';let P=a((lo+hi)*.5,-.3);
   halo(c,P[0],P[1],(hi-lo)*l*.76,col,.48,.32);c.restore()
 }
 gate(c,v,r,g){
   let x=gateX(g,r.z),z=g.z,p=v.at(x,1.94,z),l=p[2],R=l*g.rad,T=r.time;
   if(!g.open){
     let L=x-g.rad,H=x+g.rad;
     if(!g.choice||x<=0)this.wall(c,v,r,z,-8.42,L,g.j);
     else this.wall(c,v,r,z,-3.12,L,g.j);
     if(!g.choice||x>0)this.wall(c,v,r,z,H,8.42,g.j);
     else this.wall(c,v,r,z,H,3.12,g.j)
   }
   c.save();c.translate(p[0],p[1]);c.rotate(v.bank);
   const arc=(s,a,b,th,col)=>{c.lineWidth=max(1,l*th);c.strokeStyle=col;c.beginPath();c.arc(0,0,R*s,a,b);c.stroke()};
   arc(1,-PI*1.235,PI*.235,.37,'#093443');arc(1,-PI*1.235,PI*.235,.225,ring);
   arc(.987,-PI*1.235,PI*.235,.093,'#f4fffe');
   for(let j=0;j<16;j++){
      let a=(j/16*TAU-T*.9)%TAU;if(sin(a)>.64)continue;
      arc(1.11,a,a+.234,.128,'#cefaff')
   }
   c.globalCompositeOperation='lighter';
   arc(1,-PI*1.23,PI*.23,.6,'#15fdff4a');halo(c,0,0,R*1.18,ring,.21);
   flare(c,0,-R,R*.59,ring,.85);halo(c,0,R*.8,R*1.06,ring,.8,.35);
   let diamond=R*(.24+.05*cos(T*7)),w=diamond*(.64+.31*abs(sin(T*5)));
   poly(c,[[0,-diamond],[w,0],[0,diamond],[-w,0]],'#39fff5');poly(c,[[0,-diamond],[w,0],[0,diamond]],'#fff');
   halo(c,0,0,diamond*2,ring,.53);c.restore();
   // Glowing guide fins lie within the moving opening.
   for(let k=0;k<3;k++){
     let Z=z-5-k*3;if(Z<r.z-5)continue;
     let P=v.at(x,.16,Z+1.38);
     for(let s of [1,-1])line(c,P,v.at(x+s*.77,.16,Z),P[2]*.149,'#98ffffbf')
   }
 }
 motes(c,V,r){
  let N=V.m,t=r.time,jet=r.warp>0,active=jet?1.25:r.velocity/190,k=r.sector;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<(jet?340:176);i++){
    let [a,b,u,q,s]=this.dust[i],D=1.07-((u+r.z*(.0041+.003*q))%1);
    let x=(a-.5)*V.w*1.3/D,y=(b-.5)*V.h*1.25/D,
    X=V.ox+x,Y=V.oy+y;
    if(X<0||Y<0||X>V.w||Y>V.h)continue;
    let L=(jet?.31:.105)*active*(.21+.79*s);
    c.globalAlpha=(.18+.57*q)*clamp(1.2-D);line(c,[X,Y],[X+x*L,Y+y*L+(k===2?N*.024:0)],(.00091+q*.00155)*N,jet?i%2?'#924fff':'#53fcef':i%3?'#fff9e5':mood[k]);
  }
  c.restore()
 }
 frame(r,menu=false,calm=false){
  let w=this.bg.width,h=this.bg.height,c=this.c,lens=this.lens,v=new View(r,w,h,calm,menu),k=r.sector,t=r.time,m=v.m;
  let fog=mood[k],sun=skies[k];
  lens.begin();lens.world(sun,{sky:true,zoom:1,roll:v.bank,offset:-.20,cx:0,cy:0,forward:0,dx:-v.aim*w*.15+(k===0?.019*w:0),dy:v.tilt*h*.5});
  this.land.build(v,k);lens.finish();
  c.resetTransform();c.clearRect(0,0,this.over.width,this.over.height);
  c.scale(this.over.width/w,this.over.height/h);
  c.save();c.globalCompositeOperation='lighter';halo(c,w*.5,h*.403,m*.78,fog,.23,.28);c.restore();
  this.runway(c,v,r);
  c.save();c.globalCompositeOperation='lighter';
  let van=v.at(0,0,r.z+154);halo(c,van[0],van[1],m*.51,fog,.26,.14);
  if(k===0||k===3)flare(c,van[0]+m*(k===3?-.23:.205),van[1]-m*.079,m*.21,k===0?'#ffb052':'#ff7c36',.79);
  c.restore();
  let items=[];
  for(let j=floor(r.z/312)+1;j*312<r.z+200;j++)if(j*312%distance<distance-165)items.push([j*312,0]);
  let portal=(k+1)*distance;
  if(portal-r.z<219)items.push([portal,2]);
  for(let j=r.i;j<r.list.length;j++){
    let g=r.list[j];if(g.z>r.z+240||g.k!==k)break;items.push([g.z,1,g]);
  }
  items.sort((a,b)=>b[0]-a[0]);
  for(let [z,type,g]of items){
    c.save();c.globalAlpha=clamp((242-z+r.z)/62);
    if(type===1)this.gate(c,v,r,g);else this.arch(c,v,r,z,type===2);
    c.restore()
  }
  if(!calm)this.motes(c,v,r);
  let p=v.at(r.x,1.77+.06*sin(14*t),r.z),width=p[2]*(menu?5.84:4.42);
  let a=v.at(r.x,.04,r.z);
  c.save();c.translate(a[0],a[1]);c.rotate(v.bank);
  halo(c,0,0,width*.68,'#020111',.92,.26);
  c.globalCompositeOperation='lighter';halo(c,0,p[2]*.76,width*.41,r.warp?'#d425ff':'#00ceff',.68,.43);c.restore();
  if(r.ghost&&r.ghostZ>-1&&r.z<r.ghost.end){
    let q=v.at(r.ghostX,2.7,r.z+clamp(7+(r.ghostZ-r.z)*.116,3.4,42));
    this.pilot.paint(c,{roll:0,warp:0},q[0],q[1],q[2]*3.32,t,true);
    c.save();c.font='bold '+max(11,m*.02)+'px Arial';c.fillStyle='#fff2b6';c.textAlign='center';c.fillText('RIVAL',q[0],q[1]-q[2]*.8);c.restore();
  }
  if(r.flick>0&&!calm){
    let u=1-r.flick;for(let j=0;j<8;j++){c.save();c.globalAlpha=(1-u)*.24;c.beginPath();c.ellipse(p[0],p[1],width*(.6+u*4+j*.05),width*(.18+u*2),v.bank,0,TAU);c.lineWidth=m*.007;c.strokeStyle=j%2?'#f9b1ff':ring;c.stroke();c.restore()}
  }
  // Curved ion trails follow angular velocity and decay aft.
  if(!calm){
   c.save();c.translate(p[0],p[1]);c.rotate(r.roll*.79);c.globalCompositeOperation='lighter';
   for(let side of [-1,1]){
    let off=side*width*.133-width*r.roll*.064,start=width*.08,len=width*(r.warp?1.2:.93);
    let g=c.createLinearGradient(off,start,off,len);g.addColorStop(0,'#cdffff92');g.addColorStop(.21,r.warp?'#dd74ff65':'#27e1ff61');g.addColorStop(1,'#59cfff00');
    for(let n=0;n<5;n++){
     let dx=off+n*width*.006,ex=dx+width*(side*.15-r.roll*.6);
     c.beginPath();c.moveTo(dx,start);c.quadraticCurveTo(dx,start+len*.43,ex,start+len);c.strokeStyle=g;c.lineWidth=width*(n? .007:.042);c.stroke()
    }
   }c.restore()
  }
  this.pilot.paint(c,r,p[0],p[1],width,t,false,calm);
  const hit=r.hit>0,shift=r.warp>0,burn=hit?r.hit/.61:shift?min(1,r.warp*2):r.flash/.42;
  if(burn>0){
   c.save();let g=c.createRadialGradient(p[0],p[1],m*.24,p[0],p[1],hypot(w,h)*.69);
   let color=hit?bad:shift?'#8a30ff':ring;g.addColorStop(0,color+'00');g.addColorStop(1,color+'be');
   c.globalAlpha=burn*.72;c.fillStyle=g;c.fillRect(0,0,w,h);
   c.globalCompositeOperation='lighter';
   if(!calm)for(let i=0;i<(hit?120:83);i++){
    let [a,b,d,s,u]=this.dust[359-i],dist=(1-burn)*m*(.49+b),x=cos(TAU*a)*dist,y=sin(TAU*a)*dist;
    if(shift){x+=m*(d-.5)*2;y+=m*(s-.5)*2}
    c.globalAlpha=burn*(.28+d*.67);
    line(c,[p[0]+x,p[1]+y],[p[0]+x*1.13,p[1]+y*1.17],m*(.001+.006*u),hit?'#ff981b':shift?'#ba73ff':'#8effff')
   }
   c.restore()
  }
  if(!r.won&&(r.port>0||portal-r.z<44)){
   c.save();c.globalAlpha=clamp(max(r.port**3,1-(portal-r.z)/44))*(calm?.24:1);c.fillStyle='#e6ffff';c.fillRect(0,0,w,h);c.restore()
  }
  let g=c.createLinearGradient(0,0,0,h);
  for(let [u,clr]of [[0,'#01040fb3'],[.25,'#01041200'],[.74,'#01041200'],[1,'#010314a8']])g.addColorStop(u,clr);
  c.fillStyle=g;c.fillRect(0,0,w,h);
 }
}
Rift.Velocity=Velocity;
})();
