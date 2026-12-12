// Run with node check-helm.cjs. Exercises Helm and Race without the DOM.
const assert=require('node:assert/strict');
for(const name of ['levels','rift','campaign','helm'])require('./'+name);
const {Helm,View,gateX,thumbTravel}=Rift;
const {stages,make,stars,challenge}=Rift.Campaign;
const screens=[[320,568],[390,844],[844,390],[1366,768]];
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,`expected ${x} to be near ${y}`);

for(const [w,h] of screens){
 const r=make(0),helm=new Helm(),x=w*.3,y=h*.8,step=thumbTravel(w,h);
 assert(step>thumbTravel(w,h,1.32)&&step<thumbTravel(w,h,.77));
 // Off-center finger placement, a missed tap, and a second thumb do not steer.
 helm.begin(r,1,x,y,w,h);
 assert(!helm.begin(r,2,x+step,y,w,h));
 helm.move(r,2,x+step,y);helm.end(r,2,x+step,y);
 helm.end(r,1,x,y);near(r.target,0);
 helm.begin(r,1,x,y,w,h);
 helm.move(r,1,x+step*.58,y);near(r.target,4.9*.58);
 helm.move(r,1,x+step*2,y);near(r.target,7);
 helm.move(r,1,x+step*1.9,y);near(r.target,6.51); // reverse from the stop immediately
 helm.end(r,1,x+step,y,true);near(r.target,6.51);
 helm.begin(r,3,w*.8,y,w,h);near(r.target,6.51);
 helm.end(r,3,w*.8-step*.5,y);near(r.target,4.06); // last event can arrive only on release
 helm.keyboard(r,-1);near(r.target,-4.9);
 helm.begin(r,4,x,y,w,h);helm.end(r,4,x+step,y);near(r.target,0);
 helm.begin(r,5,x,y,w,h);helm.keyboard(r,1);
 helm.end(r,5,x-step,y);near(r.target,4.9); // stale pointer after keyboard takeover

 // Cancellation, press-and-hold and passing a gate mid-tap must not latch it.
 r.z=r.list[0].z-65;
 const [a,b]=new View(r,w,h).at(0,1.94,r.list[0].z);
 helm.begin(r,6,a,b,w,h);helm.end(r,6,a,b,true);near(r.target,4.9);
 helm.begin(r,7,a,b,w,h);r.time+=.6;helm.end(r,7,a,b);near(r.target,4.9);
 helm.begin(r,8,a,b,w,h);r.i++;helm.end(r,8,a,b);near(r.target,4.9);
}
console.log('Continuous steering, regrip, bounds, second pointer, cancellation and keyboard handoff passed');

// A player responds 170 ms after a crossing and takes 79 ms to drag or tap.
// Render frames schedule input. Physics advances in the same substeps as flight.js.
function fly(s,fps,w,h,tap,cockpit,collectGold,mode=tap?'tap':'drag'){
 const r=make(s.i),helm=new Helm(),calm=w===844;
 r.pov=cockpit;
 const info=`${s.name} ${w}x${h} ${fps} fps ${mode} ${cockpit?'cockpit':'chase'}`;
 const step=thumbTravel(w,h),y=h*.78,n=Math.ceil(120/fps);
 let x=w*.5,action,last=-1,crossed=0;
 if(mode==='drag')helm.begin(r,1,x,y,w,h,calm);
 if(mode==='glide')helm.anchor(x);
 while(!r.over&&r.time<60){
   const g=r.list[r.i];
   if(g&&last!==r.i&&r.time-crossed>=.17-1e-6){
     last=r.i;
     const gold=collectGold&&g.gold!==undefined;
     if(tap){
       // Tap the displayed aperture, not its later position at crossing.
       const v=new View(r,w,h,calm);
       const [u,vv]=v.at(gold?g.gold:gateX(g,r.z),gold?2.06:1.94,g.z);
       assert(u>0&&u<w&&vv>0&&vv<h,info+' gate off screen '+r.i);
       helm.begin(r,1,u,vv,w,h,calm);
       action={start:r.time,u,v:vv};
     }else{
       // Keep one finger down the entire race with up to 7 CSS px of error.
       const end=w*.5+step*(gold?g.gold:g.x)/4.9+7*Math.sin(g.j*43+s.i);
       action={start:r.time,x,end};
     }
   }
   if(action){
     const t=Math.min(1,(r.time-action.start)/.079);
     if(tap){
       const u=action.u+5*t,v=action.v-3*t; // small wobble before release
       helm.move(r,1,u,v);
       if(t===1)helm.end(r,1,u,v);
     }else{
       const prev=x;
       x=action.x+(action.end-action.x)*t;
       if(mode==='glide')helm.glide(r,x,w,h,r.time*1000);
       else if(mode==='swipe')helm.swipe(r,x-prev,w,h,r.time*1000);
       else helm.move(r,1,x,y);
     }
     if(t===1)action=null;
   }
   helm.apply(r);
   if(r.charge===3&&r.time-crossed>.3)r.activate();
   for(let j=0;j<n;j++){
     const i=r.i;
     r.step(1/(n*fps));
     if(r.i!==i){
       assert.equal(r.rings,r.i,info+' missed gate '+i);
       crossed=r.time;
     }
   }
 }
 assert(r.won,info);
 assert.equal(stars(r),3,info);
 assert.equal(r.golds,collectGold?r.list.filter(g=>g.gold!==undefined).length:0,info);
 return r.pts;
}
const expert=challenge(true);
for(const fps of [20,24,30,60,120]){
 let count=0,lowest=Infinity;
 for(const [w,h] of screens)for(const tap of [false,true])for(const s of stages){
   const gold=w!==390;
   const points=fly(s,fps,w,h,tap,false,gold);
   assert.equal(fly(s,fps,w,h,tap,true,gold),points,s.name+' camera changed scoring');
   if(gold&&s.i===expert?.stage){
     assert(points>expert.score,'expert replay at '+fps+' fps');
     lowest=Math.min(lowest,points);
   }
   count+=2;
 }
 console.log(fps+' fps:',count,'three-star runs via drag / tap. Lowest expert challenge score',lowest);
}

// Releasing after a click, leaving the game and switching input methods.
{
 const r=make(0),h=new Helm(),w=1440,height=900,step=thumbTravel(w,height);
 h.anchor(345);
 assert(!h.glide(r,346,w,height,10));
 assert(h.glide(r,345+step,w,height,18));near(r.target,4.9);
 h.glide(r,345-step,w,height,28);near(r.target,-4.9);
 h.anchor();h.glide(r,982,w,height,200);near(r.target,-4.9);
 r.z=r.list[0].z-85;
 const [x,y]=new View(r,w,height).at(0,1.94,r.list[0].z);
 h.begin(r,1,x,y,w,height);h.end(r,1,x,y);h.anchor(x);near(r.target,0);
 assert(h.lock);assert(!h.glide(r,x+3,w,height,211));assert(h.lock);
 h.glide(r,x+step,w,height,220);near(r.target,4.9);assert(!h.lock);
 h.keyboard(r,-1);h.glide(r,x+step+1,w,height,300);near(r.target,-4.9);
 h.glide(r,x+2*step,w,height,310);near(r.target,0);
 h.swipe(r,step,w,height,400);near(r.target,4.9);
 h.swipe(r,3,w,height,408);near(r.target,4.9);
 h.swipe(r,-step,w,height,420);near(r.target,0);
 h.begin(r,7,44,50,w,height);
 assert(!h.glide(r,120,w,height,600));assert(!h.swipe(r,-step,w,height,610));near(r.target,0);
 h.move(r,7,44+step,50);near(r.target,4.9);
}
let free=0;
for(const [w,h] of [[1024,640],[1440,900],[1920,1080]])for(const mode of ['glide','swipe'])
 for(const fps of [20,30,60,120])for(const s of stages)for(const first of [false,true]){
   fly(s,fps,w,h,false,first,true,mode);free++
 }
console.log(free,'three-star runs without pressing a button to steer, using pointer movement and horizontal scrolling');
