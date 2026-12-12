// Victoria Bay. The same five waterside districts are assembled differently on
// every stretch of coast, from ferry pontoons to the peaks of the financial core.
(()=>{
'use strict';
const {rng}=Rift, {floor,abs,min,hypot}=Math;
const colors=['#0b1223','#1d2b42','#41536a','#8997a5','#fbdeb0','#ff9040','#ff417e','#49e1ff',
 '#ffedda','#f82040','#1884a6','#842931','#c25424','#698294','#d1dcde','#d6fff8'];
// Atlas coordinates are in texels. One texture lets even the small deck
// fittings, navigational lights and crane rigging share a draw call.
const chip=i=>[32+64*i,992,0,0];
Rift.quayAtlas=function(images){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d'),roll=rng(77364);
 function fill(x,y,w,h,color,a=1){
   c.globalAlpha=a;c.fillStyle=color;c.fillRect(x,y,w,h)
 }
 fill(0,0,1024,1024,colors[0]);
 // Real glass reflections behind individual rooms and uneven office lighting.
 const glass=[[1202,143,46,255],[489,260,46,184],[597,264,32,146],[138,372,31,98],
  [1422,296,36,144],[1346,339,40,137],[1080,343,47,127],[1593,352,42,117]];
 for(let t=0;t<8;t++){
   let x=128*t,h=[13,18,23,17,15,12,21,16][t],n=8+t%5;
   fill(x,0,128,768,colors[1]);
   c.globalAlpha=t===1?.98:.8;
   if(images.kowloon)c.drawImage(images.kowloon,...glass[t],x,0,128,768);
   for(let y=0;y<768;y+=h){
     const rib=t%3===2?5:2;
     fill(x,y,128,rib,colors[0],.74);
     fill(x,y+rib,128,1,colors[3],.30);
     let row=roll(),lamp=roll()<.62?4:15;
     for(let j=0;j<n;j++){
       let u=x+j*128/n,w=128/n-1;
       fill(u,y,1.2,h,colors[0],.83);
       let lit=roll()*.67+row*.33;
       if(lit>.69){
         const color=colors[roll()<.79?lamp:5],a=.26+.58*roll();
         fill(u+1,y+rib+1,w,h-rib-3,color,a*.55);
         fill(u+1,y+rib+1,w,2,color,a);
         fill(u+w*.4,y+h-4,w*.6,3,colors[0],.5);
       }else if(lit<.47)fill(u+1,y+rib,w,h-rib,colors[0],.52);
     }
   }
 }
 // Corrugated steel cargo and a heavy wet revetment lit from above.
 for(let j=0;j<4;j++){
   let l=j*256;
   fill(l,768,256,128,colors[10+j]);
   for(let i=0;i<256;i+=9){
     fill(l+i,770,5,123,colors[0],.35);
     fill(l+i+4,770,1,123,colors[8],.37)
   }
   fill(l,768,256,5,colors[8],.39);fill(l,888,256,8,colors[1],.7);
   fill(l+14,785,29,10,colors[4],.56)
 }
 fill(0,896,1024,64,colors[1]);
 c.globalAlpha=.6;
 if(images.kowloon)c.drawImage(images.kowloon,103,493,692,43,0,896,1024,64);
 for(let j=0;j<1024;j+=32){
   fill(j,920,29,40,colors[0],.75);
   fill(j,921,30,2,colors[3],.46);
   fill(j+1,917,2,43,colors[0]);
   fill(j+5,917,18,4,colors[4],roll()*.8)
 }
 colors.forEach((color,i)=>fill(64*i,960,64,64,color));
 return canvas
};
Rift.quayMesh=function(B,z,side,style,seed){
 const rand=rng(seed^Math.imul(side,7604321)^Math.imul(floor(z),45317));
 const pick=n=>floor(n*rand());
 function quad(a,b,c,d,t,l=1){
   let [u,v,w,h]=typeof t==='number'?chip(t):t;
   const P=(p,U,V)=>[side*p[0],p[1],p[2]+z,U/1024,V/1024,l];
   let A=P(a,u,v),C=P(c,u+w,v+h);
   B.tri('quay',A,P(b,u+w,v),C);B.tri('quay',A,C,P(d,u,v+h))
 }
 function panel(a,b,y,h,t,l){
   const [x,d]=a,[X,D]=b;
   quad([x,y+h,d],[X,y+h,D],[X,y,D],[x,y,d],t,l)
 }
 function block(x,d,y,w,D,h,t,cap=2){
   let a=[x,d],b=[x+w,d],c=[x+w,d+D],e=[x,d+D];
   panel(a,b,y,h,t,.97);panel(b,c,y,h,t,.53);
   panel(c,e,y,h,t,.71);panel(e,a,y,h,t,.87);
   let H=y+h;
   quad([x,H,d],[x+w,H,d],[x+w,H,d+D],[x,H,d+D],cap)
 }
 // Paired crossed ribbons keep narrow rods legible from both sides.
 function beam(a,b,w,t){
   const dx=b[0]-a[0],dy=b[1]-a[1],s=w*.5/(hypot(dx,dy)||1);
   function face(i,j,k){
     const off=(p,y)=>[p[0]+y*i,p[1]+y*j,p[2]+y*k];
     quad(off(a,-1),off(b,-1),off(b,1),off(a,1),t)
   }
   face(-dy*s,dx*s,0);
   if(dx||dy)face(0,0,w*.5);else {face(0,w*.5,0);face(w*.5,0,0)}
 }
 function tower(x,d,w,D,y,H){
   let skin=pick(8),trim=[7,6,4,15,9][pick(5)],lit=style!==1&&rand()<.71;
   let bevel=(.065+.19*rand())*min(w,D),offset=rand(),layers=H>49?2+pick(2):1;
   for(let j=0;j<layers;j++){
     let h=j?H*.34/(layers-1):layers>1?H*.66:H;
     let a=bevel,b=w-a,f=D-a;
     const ring=[[a,0],[b,0],[w,a],[w,f],[b,D],[a,D],[0,f],[0,a]].map(p=>[x+p[0],d+p[1]]);
     for(let i=0;i<8;i++){
       let A=ring[i],C=ring[(i+1)%8],wall=hypot(A[0]-C[0],A[1]-C[1]);
       let ww=min(118,wall*8),hh=min(750,h*9);
       let t=[128*skin+5+(118-ww)*offset,6+offset*(750-hh),ww,hh];
       panel(A,C,y,h,t,[1.17,.83,.76,.61,.68,.81,1,1.22][i]);
       if((lit||j===layers-1)&&i!==2&&i!==4)panel(A,C,y+h,.32,lit?trim:2,1.1);
       if(lit&&i===7)beam([A[0]-.05,y,A[1]],[A[0]-.05,y+h,A[1]],.21,trim);
       if(i>0&&i<7)B.tri('quay',...[ring[0],A,C].map(p=>[side*p[0],y+h,z+p[1],.09,.97,.65]))
     }
     y+=h;x+=.087*w;d+=.087*D;w*=.826;D*=.826;bevel*=.826
   }
   block(x+w*.22,d+D*.22,y,w*.56,D*.56,1.95,1);
   if(H>30){
     let X=x+w*.5,Z=d+D*.5,m=4+rand()*9;
     beam([X,y+1,Z],[X,y+m,Z],.29,3);
     block(X-.24,Z-.24,y+m,.48,.48,.53,9,9)
   }
 }
 function ferry(x,d,size){
   // Sculpted hull with a narrower waterline, flared bow and open aft deck.
   let hull=rand()<.6?14:10,color=rand()<.54?5:7;
   const contour=[[-.87,1],[-1,-.51],[-.71,-.82],[0,-1],[.71,-.82],[1,-.51],[.87,1]];
   function V(i,t){
     let [u,v]=contour[i%7];
     return [x+size*.32*u*(.87+.13*t),-.44+t*size*.213,d+size*v*(.92+.08*t)]
   }
   for(let i=0;i<7;i++){
     quad(V(i,1),V(i+1,1),V(i+1,0),V(i,0),hull,.45+.08*i);
     beam(V(i,1),V(i+1,1),.115,color);
     B.tri('quay',...[V(i,1),V(i+1,1),[x,V(0,1)[1],d]].map(p=>[side*p[0],p[1],z+p[2],.22,.97,1]))
   }
   let y=V(0,1)[1];
   for(let j=0;j<(size>8?2:1);j++){
     let w=size*(.52-j*.105),D=size*(1.19-.36*j);
     block(x-w/2,d-D/2,y,w,D,1.34,[128*3+6,32,114,19],13);
     block(x-w/2-.17,d-D/2-.18,y+1.34,w+.34,D+.36,.25,14,3);
     y+=1.59
   }
   beam([x,y,d],[x,y+2.6,d],.124,3);
   block(x-.13,d-.13,y+2.54,.26,.26,.26,8,8)
 }
 function crane(x,d){
   let h=17+8*rand(),u=15+4*rand(),color=rand()<.6?12:10;
   for(let s of [-1,1]){
     let p=d+3.3*s;
     for(let k of [-1,1]){
       let a=x+k*4;
       beam([a,2,p],[x+k*2.8,h,p],1,color);
       beam([a,2,p],[x-k*2.8,h,p],.27,2)
     }
     beam([u,h,p],[x+13,h,p],.73,color);
     beam([u,h+1.3,p],[x+13,h+1.3,p],.35,3);
     beam([x,h,p],[x+3,h+10,p],.85,color);
     for(let anchor of [u,u+6,x+13])beam([x+3,h+10,p],[anchor,h+1,p],.106,3);
     for(let anchor=u;anchor<x+12;anchor+=2)beam([anchor,h,p],[anchor+1.8,h+1.3,p],.19,3);
     block(x+2.8,p-.19,h+10,.38,.38,.45,9,9)
   }
   block(x+8,d-4,h,6,8,3,2);
   block(u+2,d-1.1,h-1.85,3,2.2,1.8,4);
   for(let k of [-1,1])beam([u+3,h,d+k],[u+3,h-9,d+k],.095,2);
   block(u+2,d-2,h-9.6,2,4,.62,5)
 }
 if(style===0){
   if(rand()<.42)ferry(23+13*rand(),rand()*30-15,7+5*rand());
   if(rand()<.52)tower(78+22*rand(),-16,22+8*rand(),22,-1,27+rand()*53);
   return
 }
 let edge=(style===3?17:style===1?28:20)+rand()*6;
 block(edge,-32,-1.3,79,64,3.7,[8,897,1008,60],1);
 for(let j=0;j<8;j++){
   let d=8*j-31;
   block(edge-.35,d,.04,.45,.73,2.6,0,3);
   if(j%2===0){
     beam([edge+.8,2,d],[edge+.8,6,d],.13,3);
     block(edge+.51,d-.31,5.78,.58,.62,.29,8,8)
   }
 }
 if(style===3){
   let p=rand()*29-15;
   crane(edge+11,p);
   for(let j=0;j<7;j++)for(let k=0;k<2;k++){
     if(k===0&&abs(j*8-24-p)<9)continue;
     let n=1+pick(4);
     for(let a=0;a<n;a++)block(edge+3+k*19,-28+j*8,2.4+a*2.58,2.65,7.9,2.55,
       [256*pick(4)+5,773,246,116],2)
   }
   block(edge+32,-28,2.4,21,56,8,[7,897,950,60],2);
   return
 }
 if(style===1){
   let d=rand()*24-12;
   block(edge-10,d-1,.4,10,2,.86,2,3);
   ferry(edge-7,d+(d>0?-12:12),7+3*rand())
 }
 let n=style===1?3:2;
 for(let j=0;j<n;j++){
   let l=64/n,d=j*l-31.5;
   if(rand()<.12)continue;
   let D=l*(.67+rand()*.22),w=12+rand()*8,x=edge+4+rand()*6,h=4+rand()*5;
   block(x-2,d,2.4,w+5,D,h,[128*pick(8)+5,78,118,51],2);
   block(x-2.2,d-.2,h+2.4,w+5.4,D+.4,.45,style===1?4:pick(2)+6,1);
   tower(x,d+.06*D,w,D*.88,h+2.82,(style===4?65:style===2?33:8)*(.72+rand()))
 }
 if(rand()<.85)tower(edge+33,-29+rand()*28,20+rand()*11,23,2.4,(style===1?24:68)*(.6+.96*rand()))
}
})();
