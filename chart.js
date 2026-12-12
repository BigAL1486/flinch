// A plan view of the current course. The horizontal axis is distance, so
// the split diamonds match the sector timing lines even on uneven routes.
(()=>{
'use strict';
const charts=new WeakMap(),cyan='#75fff5',ink='#031323',H=22;
function route(r,bar){
 const s=r.mission,w=bar.clientWidth;
 if(w<1)return;
 const compact=bar.clientHeight<5,short=w<235;
 const scale=Math.min(3,Math.max(2,Math.ceil(devicePixelRatio||1)));
 const pad=6,span=w-pad*2,amplitude=short?3.1:compact?3.9:5;
 const x=z=>pad+span*Rift.clamp((z-s.from)/s.len);
 const y=z=>H/2-(s.bend??1)*Rift.center(z+(s.shift||0))*amplitude/25;
 const canvas=document.createElement('canvas'),atlas=document.createElement('canvas');
 canvas.width=atlas.width=w*scale;
 canvas.height=H*scale;atlas.height=canvas.height*2;
 canvas.style.cssText='position:absolute;inset:auto 0 auto 0;top:'+(compact?-12:-9)+'px;width:100%;height:'+H+'px;pointer-events:none';
 canvas.setAttribute('aria-hidden','true');
 const c=canvas.getContext('2d'),a=atlas.getContext('2d');
 if(!c||!a)return;
 // Cache the upcoming and completed traces. During flight only their
 // boundary and the location of the white position light change.
 a.scale(scale,scale);a.lineCap='round';a.lineJoin='round';
 const n=Math.ceil(s.len/10);
 for(const flown of [false,true]){
   a.beginPath();
   for(let i=0;i<=n;i++){
     const z=s.from+s.len*i/n;
     a.lineTo(x(z),y(z));
   }
   a.lineWidth=4.8;a.strokeStyle='rgba(0,12,25,.68)';a.stroke();
   a.lineWidth=flown?2.35:1.65;a.strokeStyle=flown?cyan:'#c7dce9';a.stroke();
   for(const z of r.splits||[]){
     const u=x(z),v=y(z),d=short?2.55:3;
     a.beginPath();a.moveTo(u,v-d);a.lineTo(u+d,v);a.lineTo(u,v+d);a.lineTo(u-d,v);a.closePath();
     a.lineWidth=3;a.strokeStyle=ink;a.stroke();
     a.fillStyle=flown?cyan:ink;a.fill();
     a.lineWidth=1.25;a.strokeStyle=flown?cyan:'#edf9ff';a.stroke();
   }
   a.translate(0,H);
 }
 bar.style.background='none';bar.style.boxShadow='none';
 for(const el of bar.children)el.style.display='none';
 bar.appendChild(canvas);
 c.scale(scale,scale);
 const glow=c.createRadialGradient(0,0,2,0,0,7);
 glow.addColorStop(0,'rgba(59,255,245,.77)');glow.addColorStop(1,'rgba(0,244,255,0)');
 return {canvas,sw:innerWidth,sh:innerHeight,draw(z){
   const u=x(z),v=y(z),cut=Math.round(u*scale),end=canvas.width-cut;
   c.clearRect(0,0,w,H);
   c.drawImage(atlas,0,canvas.height,cut,canvas.height,0,0,cut/scale,H);
   c.drawImage(atlas,cut,0,end,canvas.height,cut/scale,0,end/scale,H);
   c.save();c.translate(u,v);
   c.fillStyle=glow;c.fillRect(-7,-7,14,14);
   c.beginPath();c.arc(0,0,short?3:3.55,0,Math.PI*2);
   c.lineWidth=2.3;c.strokeStyle=ink;c.stroke();
   c.fillStyle='#fff';c.fill();
   c.lineWidth=1;c.strokeStyle=cyan;c.stroke();
   c.restore();
 }};
}
Rift.chart=(race,el)=>{
 if(!race.mission||!el?.parentElement)return;
 let map=charts.get(el);
 if(!map||map.sw!==innerWidth||map.sh!==innerHeight){
   map?.canvas.remove();
   map=route(race,el.parentElement);
   if(!map)return;
   charts.set(el,map);
 }
 if(map.z!==race.z){map.draw(race.z);map.z=race.z}
};
})();
