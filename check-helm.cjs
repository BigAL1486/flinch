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
function fly(s,fps,w,h,tap,cockpit,collectGold){
 const r=make(s.i),helm=new Helm(),calm=w===844;
 r.pov=cockpit;
 const info=`${s.name} ${w}x${h} ${fps} fps ${tap?'tap':'drag'} ${cockpit?'cockpit':'chase'}`;
 const step=thumbTravel(w,h),y=h*.78,n=Math.ceil(120/fps);
 let x=w*.5,action,last=-1,crossed=0;
 if(!tap)helm.begin(r,1,x,y,w,h,calm);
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
       x=action.x+(action.end-action.x)*t;
       helm.move(r,1,x,y);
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
