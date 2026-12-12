// FLINCH / Slipstream • Local physics, replay codec and flight projection.
(()=>{
'use strict';
const {PI,pow,cos,sin,sqrt,hypot,exp,abs,max,min,round,floor}=Math,TAU=PI*2;
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,x)=>a+x*(b-a),soft=x=>clamp(x)**2*(3-2*clamp(x));
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const skies=['riftSun','riftFrost','riftCity','riftVoid'];
const worlds=['Titan’s Wake','The Glass Sea','Midnight Sector','Event Horizon'];
const mood=['#ff9149','#77d6ff','#fd4494','#ff7521'];
const modes=['Sprint','Inferno','Singularity'],ring='#58fff7',bad='#ff3015',gold='#ffd75b';
const distance=3000,finish=distance*4,tick=.15;
const codec='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const today=()=>Number(new Date().toISOString().slice(0,10).replaceAll('-',''));
function parse(str){
 if(!str||!/^3[012]\.[0-9a-z]{1,7}\.[0-9a-z]{1,7}\.[0-9a-z]{1,4}\.[a-zA-Z0-9_-]{2,1900}$/.test(str))return;
 let [level,a,b,c,d]=str.split('.'),seed=parseInt(a,36),score=parseInt(b,36),end=parseInt(c,36);
 if(seed>4294967295||score>900000||end>finish||end<=0)return;
 let path=[],z=0;if(d.length%2)return;
 for(let i=0;i<d.length;i+=2){
   z+=codec.indexOf(d[i+1]);
   path.push({x:((codec.indexOf(d[i]))/63-.5)*14,z});
 }
 return {difficulty:+level[1],seed,score,end,path};
}
function encode(r){
 return ['3'+r.difficulty,r.seed.toString(36),round(r.pts).toString(36),min(finish,round(r.z)).toString(36),r.record.join('')].join('.');
}
function gates(seed,diff){
 let random=rng(seed),list=[],last=0;
 for(let k=0;k<4;k++){
   let n=21+k*3+diff*2;
   for(let j=0;j<n;j++){
     let step=4.9,lane=(j===0?0:random()>.52?1:-1);
     if(j&&last!==0&&random()<.64)lane=0;
     if(j&&lane===last)lane=lane===0?(random()<.5?1:-1):0;
     if(j===1&&k===0)lane=1;if(j===2&&k===0)lane=0;
     let open=k===0&&j<(diff===0?3:1),choice=!open&&j%6===0;
     list.push({k,j,z:k*distance+275+j*(distance-492)/n,x:lane*step,open,choice,
       amp:k===0||j===0?0:min(1.8,.52+.33*k+.18*diff)*(random()>.43?1:0),
       phase:random()*TAU,rad:2.74-diff*.21-k*.12});
     last=lane;
   }
 }
 return list;
}
function gateX(g,z){return g.x+g.amp*sin(g.phase+z*.018)}
class Race {
 constructor(seed,difficulty=0,ghost=null,sector=0){
   this.seed=seed;this.difficulty=difficulty;this.ghost=ghost;this.practice=sector>0;
   this.list=gates(seed,difficulty);this.sector=sector;this.z=sector*distance;this.i=this.list.findIndex(e=>e.k===sector);
   this.x=0;this.target=0;this.vx=0;this.time=0;this.pts=0;this.hull=[5,4,3][difficulty];this.maxHull=this.hull;
   this.combo=0;this.charge=0;this.warp=0;this.hit=0;this.slow=0;this.pulse=0;this.flash=0;this.port=0;this.rings=0;
   this.best=0;this.won=false;this.over=false;this.events=[];this.record=[];this.ghostIndex=0;this.ghostX=0;this.ghostZ=0;
   this.velocity=0;this.flick=0;this.roll=0;this.nextTime=0;this.newSector=0;this.saved=this.z;this.bursts=[];this.near=0;
 }
 event(type,msg='',value=0,dir=0){this.events.push({type,msg,value,dir});if(this.events.length>12)this.events.shift()}
 activate(){if(this.charge<3||this.warp>0||this.over)return false;
   this.charge=0;this.warp=2.15;this.pulse=1;this.flick=1;this.slow=0;
   this.event('warp','PHASE SHIFT');return true;
 }
 step(dt,steer=0,auto=false){
   if(this.over)return;
   dt=min(.08,dt);
   if(auto){
     let g=this.list[this.i];
     if(g&&g.z-this.z<199)this.target=gateX(g,g.z);
     if(this.charge>=3&&this.i%5===2)this.activate();
   }
   if(steer)this.target=clamp(this.target+steer*dt*28,-7,7);
   this.time+=dt;
   let f=clamp(this.time*2.4),d=this.difficulty;
   let boost=this.warp>0,slow=this.slow>0;
   this.velocity=(126+this.z/191)*[1,1.23,1.47][d]*(boost?1.35:slow?.43:1)*(.65+.35*f);
   this.z=min(finish,this.z+this.velocity*dt);
   let prev=this.x;
   this.x+=(this.target-this.x)*(1-exp(-dt*13));this.vx=mix(this.vx,(this.x-prev)/max(.002,dt),1-exp(-17*dt));
   this.roll=mix(this.roll,clamp(this.vx*.024,-.79,.79),1-exp(-10*dt));
   for(let n of ['warp','hit','pulse','slow','flash','port','flick','newSector'])this[n]=max(0,this[n]-dt);
   if(this.time>=this.nextTime){let Z=round(this.z);this.record.push(codec[round((this.x+7)*63/14)]+codec[clamp(Z-this.saved,0,63)]);this.saved=Z;this.nextTime+=tick}
   if(this.ghost){
     let path=this.ghost.path,idx=this.time/tick,j=floor(idx),a=path[j],b=path[j+1]||a;
     if(a){this.ghostX=mix(a.x,b.x,idx-j);this.ghostZ=mix(a.z,b.z,idx-j);this.ghostIndex=j}else this.ghostZ=-999;
   }
   let g=this.list[this.i];
   if(g&&this.z>=g.z){
     let x=gateX(g,g.z),offset=abs(this.x-x),near=offset<=g.rad-.18,center=offset<.83;
     let wall=!g.open&&(g.choice?abs(this.x-(x<=0?6:-6))>g.rad: true)&&!near;
     if(near){
       this.rings++;this.combo++;this.best=max(this.combo,this.best);
       let bonus=(center?200:100)*min(5,1+floor(this.combo/4))*(boost?2:1);
       this.pts+=bonus;this.flash=.42;
       if(!boost)this.charge=min(3,this.charge+1);
       if(!center&&offset>g.rad-.74&&!boost){this.near++;this.slow=.156}
       this.event('pass',center?'BULLSEYE':this.slow?'CLOSE CALL':'CLEAN',bonus,this.x/8);
     }else if(wall){
       if(boost){this.pts+=350;this.pulse=.68;this.event('shatter','SHATTER',350)}
       else {this.hull--;this.hit=.61;this.slow=.216;this.combo=0;this.event('hit','HULL HIT');if(!this.hull)this.over=true}
     }else{this.combo=0;if(g.choice){this.pts+=50;this.event('pass','BYPASS',50)}}
     this.i++;
   }
   if(this.z>=finish){this.won=this.over=true;this.pts+=500*this.hull;this.pts+=round(max(0,90-this.time)*50);this.event('win','ESCAPED',500*this.hull)}
   else if(floor(this.z/distance)!==this.sector){
    this.sector++;this.port=.95;this.hull=min(this.maxHull,this.hull+1);this.pts+=1000;this.newSector=1.4;
    this.event('portal',worlds[this.sector],1000);
   }
 }
}
// Road coordinates are in metres. The view follows a filtered tangent as the craft banks.
const center=z=>15*sin(z*.0084)+6.8*sin(z*.014+2.3)+2.2*cos(z*.026),
      slope=z=>.126*cos(z*.0084)+.0952*cos(z*.014+2.3)-.0572*sin(z*.026),
      height=z=>2.3*sin(z*.012)+1.25*cos(z*.019);
function halo(c,x,y,r,col,a=1,flat=1){
 if(a<=0||r<.25)return;
 c.save();c.translate(x,y);c.scale(1,flat);c.globalAlpha*=clamp(a);
 let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(.24,col+'70');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill()}
function line(c,a,b,w,col){
 c.lineWidth=max(.4,w);c.strokeStyle=col;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
}
function flare(c,x,y,r,col,alpha){
 halo(c,x,y,r,col,alpha);halo(c,x,y,r*1.98,col,alpha*.7,.055);halo(c,x,y,r*.42,'#ffffff',alpha,.3)
}
class View {
 constructor(r,w,h,calm=false,menu=false){
   let a=this.p=r.z,s=this.s=calm?0:1;
   this.w=w;this.h=h;this.m=min(w,h);this.t=r.time;
   this.x0=center(a)+r.x*(menu?.84:w<h?.55:.43);this.y0=height(a);
   this.aim=slope(a+15);this.tilt=(height(a+70)-this.y0)/70;
   this.bank=s*(-r.roll*.157+.177*(slope(a+68)-this.aim)+r.hit*.037*sin(this.t*69));
   this.c=cos(this.bank);this.b=sin(this.bank);
   this.f=min(h*1.075,w*1.51)*(1-.129*s*min(r.warp,1));
   this.eye=17;this.elev=1.82+(menu?(w<h*1.2?.16:.205):.294)*h*this.eye/this.f;
   this.ox=w*(menu&&w>h*1.2?.663:.5)+r.hit*this.m*.018*cos(94*this.t)*s;this.oy=h*(menu?.40:.423)+r.hit*this.m*.024*sin(138*this.t)*s;
 }
 at(x,y,z) {
   let delta=z-this.p,D=max(1.75,delta+this.eye),s=this.f/D;
   let X=s*(x+center(z)-this.x0-this.aim*delta);
   let Y=s*(this.y0+this.elev-y-height(z)+this.tilt*delta);
   return [this.ox+X*this.c-Y*this.b,this.oy+Y*this.c+X*this.b,s,.69-1.68/D];
 }
}
// Batch textured terrain, cliffs, ice formations and skyscrapers into the depth buffer.
class Terrain {
 constructor(r){
   this.r=r;this.buf=new Float32Array(8*44000);this.idx=new Uint16Array(66000);this.n=0;
   for(let i=0;i<11000;i++){let j=4*i;this.idx.set([j,j+1,j+2,j,j+2,j+3],i*6)}
 }
 vertex(p,u,v,l){
  let b=this.buf,i=this.n;
  b[i]=p[0];b[i+1]=p[1];b[i+2]=p[3];b[i+3]=u;b[i+4]=v;
  let fog=clamp((p[3]-.671)*46)*.68;
  b[i+5]=l*(1-fog*.77);b[i+6]=fog*.5;b[i+7]=fog*.11;
  this.n+=8;
 }
 quad(a,b,c,d,u,v,U,V,l,k=l){
   this.vertex(a,u,v,l);this.vertex(b,U,v,k);this.vertex(c,U,V,k);this.vertex(d,u,V,l)
 }
 draw(tex){
   if(this.n){let it=this.r.prep(tex);this.r.paint({...it,screen:this.buf.subarray(0,this.n),idx:this.idx.subarray(0,this.n*3/16),size:this.n*3/16})}
   this.n=0;
 }
 build(V,level) {
   const r=this.r,k=level,o=(k%2)*.5+.005,p=floor(k*.5)*.5+.005,span=.49;
   const at=(...v)=>V.at(...v);
   let start=floor((V.p-14)/3),stop=start+94;
   // Pitch the terrain past the camera on a continuous UV grid.
   let points=[-205,-75,-37,-18,-10,-6,0,6,10,18,37,75,205],prev;
   let uv=(a,b)=>1-abs(((a/b%2)+2)%2-1);
   for(let j=start;j<=stop;j++){
     let z=j*3,next=points.map(x=>at(x,-1.02+.2*sin(x*.32+z*.27),z));
     if(prev)for(let n=1;n<points.length;n++){
       let X=points[n-1],x=points[n];
       let L=abs(x)<10?.54:.75;
       this.quad(prev[n-1],prev[n],next[n],next[n-1],o+span*uv(X+12,24),p+span*uv(j-1,12),o+span*uv(x+12,24),p+span*uv(j,12),L*.92,L)
     }prev=next;
   }
   const city=k===2;
   for(let j=floor((V.p-19)/13);j*13<V.p+224;j++)for(let side of [-1,1]){
     let rng0=rng((j+382)*629731+side*192301+k*31719);
     for(let row=0;row<2;row++){
       let z=j*13+rng0()*6,x=side*(16+7*rng0()+row*(18+11*rng0())),
         w=city?3+rng0()*4:5+rng0()*4.8,depth=4+rng0()*6;
       let H=(2+pow(rng0(),2.2)*(city?53:22))*(1+.7*row);
       if(!city&&j%8===0)H*=1.8;
       const n=city?4:8,levels=city?2:5;
       let lo,tilt=city?0:(rng0()-.45)*8,ox=city?PI/4:rng0()*3;
       for(let l=0;l<=levels;l++){
         let u=l/levels,hi=[];
         for(let section=0;section<n;section++){
           let ang=TAU*section/n+ox,sz=city?1:(1-u*(k===1?.94:.43))*(.8+rng0()*.34);
           let xx=x+cos(ang)*sz*w+tilt*u,zz=z+sin(ang)*sz*depth;
           let y=-2+(H+2)*u*(city?1:.91+.15*rng0());
           hi.push(at(xx,y,zz));
         }
         if(lo)for(let ii=0;ii<n;ii++){
           let a=TAU*(ii+.5)/n+ox,left=(ii+1)%n;
           if(!city&&sin(a)>.7&&side*cos(a)>.15)continue;
           let L=city?.62+.5*abs(cos(a)):(.32+.96*max(0,-cos(a)*.82-sin(a)*.44))*mix(.64,1.21,u);
           this.quad(lo[ii],lo[left],hi[left],hi[ii],o+span*(ii%2)*.5,p+span*(1-(l-1)/levels),o+span*((ii%2)+1)*.5,p+span*(1-u),L,L*(city?1:.78+.5*rng0()))
         }lo=hi;
       }
       for(let ii=1;ii<n-1;ii++)this.quad(lo[0],lo[ii],lo[ii+1],lo[0],o,p,o+span,p+span,.9);
     }
   }
   this.draw('surface');
 }
}
class Pilot {
 constructor(images,aux){
   let cv=this.cv=aux(620,430);this.lens=new FlinchLens(cv,images,aux,true);this.images=images;
 }
 paint(c,r,x,y,width,t,ghost=false,calm=false){
   let jet=r.warp>0||ghost,roll=(calm?.49:1)*r.roll;
   c.save();c.translate(x,y);c.rotate(roll*.79);
   if(ghost){c.globalAlpha=.56;c.globalCompositeOperation='lighter';c.drawImage(this.images[21],-width/2,-width/6,width,width/3)}
   else{
     const a=this.lens;a.begin();
     a.model(21,{x:310,y:210,r:274,yaw:-roll*.48,pitch:.055+.035*sin(t*4),spin:0,time:t,ms:0,light:1.04+(jet?.27:0),lens:.17});
     a.finish();c.drawImage(this.cv,-width*310/548,-width*210/548,width*620/548,width*430/548);
   }
   let col=ghost?'#ffac4c':jet?'#ec52ff':'#11dfff';
   c.globalCompositeOperation='lighter';
   for(let s of [-1,1]){
     let off=s*width*.133-width*roll*.064,h=.081*width,radius=width*(.032+.009*sin(t*71+s));
     let len=width*(jet?.94:.53)*(.92+.08*sin(43*t));
     let g=c.createLinearGradient(off,h,off,h+len);g.addColorStop(0,'#f6ffff');g.addColorStop(.12,col+'ef');g.addColorStop(.47,col+'69');g.addColorStop(1,col+'00');
     c.fillStyle=g;c.beginPath();c.moveTo(off-radius,h);c.lineTo(off+radius,h);c.quadraticCurveTo(off+radius*.63,h+len*.53,off+s*radius*1.55,h+len);c.lineTo(off+s*radius*.9,h+len);c.closePath();c.fill();
     flare(c,off,h,width*.105,col,.86);
     halo(c,off,h,width*.031,'#ffffff',1);
     flare(c,width*.47*s,h,width*.042,'#ff863a',.88)
   }
   c.restore()
 }
}
globalThis.Rift={Race,View,Terrain,Pilot,clamp,mix,soft,parse,encode,today,skies,worlds,modes,mood,ring,bad,gold,distance,finish,gateX,halo,line,poly,flare,rng,TAU};
})();
// Live rival. Run the bot through exactly the same flight physics, then play its recording.
Rift.rival=function(){
 let r=new Rift.Race(630631,0),intent=0,last=-1;
 let random=Rift.rng(638);
 while(!r.over){
   let g=r.list[r.i];
   if(g&&r.i!==last&&g.z-r.z<r.velocity*.305){
    last=r.i;
    let x=Rift.gateX(g,g.z);
    let misread=[5,10,16,22,26,31,39,42,48].includes(last);
    intent=misread?(x>0?-5:5):Rift.clamp(x+(random()-.5)*2.55,-6.9,6.9);
   }
   r.target=intent;
   if(r.charge===3&&[7,18,32,46].includes(r.i))r.activate();
   r.step(1/120)
 }
 return {...Rift.parse(Rift.encode(r)),bot:true}
}
