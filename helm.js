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
 reset(x=0){this.raw=x;this.finger=null;this.lock=null;this.key=null}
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
     if(this.key!==null){this.raw=this.key*4.9;this.key=null}
   }
   this.lock=null;
   this.raw=bounds(this.raw+(x-f.last)*4.9/f.px);
   f.last=x;
   this.apply(r);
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
   this.finger=null;this.key=n;this.lock=null;this.raw=n*4.9;this.apply(r)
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
