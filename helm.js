// Distances are in course metres. Drag sensitivity is independent of the
// drawing-buffer resolution, device pixel ratio and camera field of view.
(()=>{
'use strict';
const {abs,max,min,hypot}=Math;
const {gateX,soft,clamp,View}=Rift;
const bounds=x=>clamp(x,-7,7);
const gain=(w,h,setting=1)=>clamp(min(w,h)*.158,49,119)/clamp(setting,.65,1.5);
function pick(r,w,h,x,y,calm){
  const g=r.list[r.i];
  if(!g||g.z-r.z>297)return;
  const v=new View(r,w,h,calm), projected=(aim,alt,rad,kind)=>{
    const p=v.at(aim,alt,g.z);
    const dist=hypot(x-p[0],y-p[1]);
    if(dist<=max(31,rad*p[2]+13))return {dist,kind,g}
  };
  const a=projected(gateX(g,r.z),1.94,g.rad,'blue');
  const b=g.gold===undefined?null:projected(g.gold,2.06,g.goldRad,'gold');
  return !b||a&&a.dist<=b.dist?a:b
}
// Each stroke starts at the current stick position. The ring's core has a
// soft capture area. A clean release holds the selected heading. No re-centering.
class Helm{
 constructor(){this.reset()}
 reset(x=0){this.raw=x;this.finger=null;this.lock=null;this.key=null;this.anchor()}
 // A trackpad reports one finger as mouse movement, even without a press.
 // Anchor relative to the last pointer position, never to a screen lane.
 anchor(x=null){
   this.cursor=x;this.lastSlide=-Infinity;this.scroll=null
 }
 shift(r,dx,px){
   this.key=null;this.lock=null;
   this.raw=bounds(this.raw+dx*4.9/px);
   this.apply(r)
 }
 glide(r,x,w,h,time,sensitivity=1){
   if(this.finger||this.cursor===null){this.anchor(x);return false}
   const dx=x-this.cursor;
   // Ignore small incidental movement after clicking a ring or typing.
   // Accumulate slow movement until it crosses the threshold.
   if(!dx||abs(dx)<(this.lock||this.key!==null?7:time-this.lastSlide>135?3:0))return false;
   this.cursor=x;this.lastSlide=time;this.scroll=null;
   this.shift(r,dx,gain(w,h,sensitivity));return true
 }
 // Two-finger gestures arrive as horizontal scrolling. Filter the decaying
 // tail of a flick so inertia cannot keep moving the ship after release.
 swipe(r,dx,w,h,time,sensitivity=1){
   if(this.finger||!dx)return false;
   let s=this.scroll;
   if(!s||time-s.at>110||dx*s.sign<0){
     s=this.scroll={sign:Math.sign(dx),peak:0,pending:0,started:false};
   }
   s.at=time;
   const speed=abs(dx);
   if(speed<s.peak*.38)return false;
   s.peak=max(speed,s.peak*.87);
   s.pending+=dx;
   if(!s.started&&abs(s.pending)<3)return false;
   s.started=true;
   this.shift(r,s.pending,gain(w,h,sensitivity));
   s.pending=0;this.lastSlide=-Infinity;return true
 }
 begin(r,id,x,y,w,h,calm,sensitivity=1){
   if(this.finger)return false;
   this.finger={id,width:w,x0:x,y0:y,last:x,drag:false,px:gain(w,h,sensitivity),
     at:r.time,pick:pick(r,w,h,x,y,calm)};
   return true
 }
 move(r,id,x,y){
   const f=this.finger;
   if(!f||id!==f.id)return false;
   if(!f.drag){
     if(abs(x-f.x0)<(f.pick?10:3.5))return false;
     f.drag=true;
   }
   this.shift(r,x-f.last,f.px);
   f.last=x;
   return true
 }
 end(r,id,x,y,cancel=false){
   const f=this.finger;
   if(!f||id!==f.id)return;
   if(!cancel){
    if(f.drag||abs(x-f.x0)>8)this.move(r,id,x,y);
    if(!f.drag&&f.pick&&f.pick.g===r.list[r.i]&&abs(y-f.y0)<13&&r.time-f.at<.34){
      this.lock=f.pick;this.key=null;
      this.raw=f.pick.kind==='gold'?f.pick.g.gold:f.pick.g.x;
      this.apply(r)
    }
   }
   this.finger=null;
 }
 keyboard(r,n){
   this.anchor(this.cursor);this.finger=null;this.key=n;this.lock=null;this.raw=n*4.9;this.apply(r)
 }
 apply(r){
   const g=r.list[r.i],x=this.raw;
   if(this.lock?.g!==g)this.lock=null;
   if(this.key!==null){r.target=Rift.Campaign.laneX(this.key,g);return}
   if(!g){r.target=x;return}
   const gold=g.gold!==undefined&&abs(x-g.gold)<abs(x-g.x);
   const center=gold?g.gold:g.x,aim=gold?g.gold:gateX(g,g.z);
   const error=abs(center-x);
   // Taper the assist before the midpoint between neighboring openings.
   // A small drag never causes a jump to the other side of the course.
   const strength=1-soft((error-.63)/1.71);
   const assisted=x+(center-x)*strength+(aim-center)*strength*.68;
   r.target=bounds(this.lock?aim:assisted);
 }
}
Rift.Helm=Helm;Rift.thumbTravel=gain;
})();
