// FLINCH: one small table drives the level selector, contract, race and results.
// [title, metres, number of gates, starting m/s, lives, objective, target, course seed]
(()=>{
'use strict';
const {levels,Race,gateX,parse,encode,rng}=Rift;
const canyon={name:'Red Narrows',sky:'narrows',theme:'canyon',shore:.631,light:[.285,.374],color:'#ff9b45',music:58.27,spans:[460,1410,2100,2670]};
const north={name:'Aurora Sound',sky:'polar',theme:'polar',shore:.655,light:null,color:'#38ffe1',music:73.416,spans:[580,1300,1990,2590]};
const chapters=[
 [0,levels[0],[
 ['First flight',1820,12,121,4,'rings',6,7301],
 ['Mist runner',2240,14,132,5,'chain',5,7302],
 ['Slipstream',2750,18,134,5,'rival','Kite',7303]]],
 [1,levels[1],[
 ['Ice drift',2090,14,134,5,'rings',10,7321],
 ['Whiteout',2400,17,139,5,'phase',2,7322],
 ['Cold front',2870,20,142,5,'rival','Frost',7323]]],
 [0,canyon,[
 ['Sun chaser',2210,15,146,5,'chain',6,7331],
 ['Arch run',2620,20,148,5,'phase',2,7332],
 ['Afterburn',2890,21,153,5,'rival','Flare',7333]]],
 [2,levels[2],[
 ['Harbor lights',2210,17,151,5,'rings',13,7341],
 ['Rain dance',2620,20,155,5,'chain',8,7342],
 ['Neon rush',2930,23,160,5,'rival','Cipher',7343]]],
 [3,levels[3],[
 ['Ash cloud',2350,18,159,5,'phase',2,7351],
 ['Red line',2670,22,162,4,'rings',16,7352],
 ['Meltdown',2970,24,165,4,'rival','Cinder',7353]]],
 [1,north,[
 ['Polar night',2440,20,162,5,'chain',9,7361],
 ['Sky ribbons',2690,22,170,4,'phase',3,7362],
 ['Final light',2990,25,175,4,'rival','Nova',7363]]]
];
const stages=chapters.flatMap(([k,course,table],chapter)=>table.map(([name,len,n,speed,life,kind,goal,seed],j)=>({k,course,chapter,j,name,len,n,speed,life,kind,goal,seed})));
stages.forEach((s,i)=>{s.i=i;s.from=3000*s.k;s.end=s.from+s.len;s.next=stages[i+1]?.course.sky});
const fleet=[
 {name:'Kestrel',at:0,flame:'#11dfff'},
 {name:'Manta',at:3,flame:'#157dff'},
 {name:'Solstice',at:9,flame:'#ff9a16'},
 {name:'Phantom',at:15,flame:'#c34cff'}
];
function setup(s){
 const r=new Race(s.seed,0,null,s.k),rand=rng(s.seed);
 r.mission=s;r.course=s.course;r.practice=false;r.i=0;r.phaseUses=0;r.list=[];
 r.maxHull=r.hull=s.life;r.charge=s.kind==='phase'?3:0;
 let last=0;
 for(let j=0;j<s.n;j++){
   const first=[0,0,1,0,-1,0,1,-1,0,1,0,-1];
   let lane=s.i===0?first[j]:j===0?0:last===0?(rand()>.5?1:-1):rand()<.76?0:-last;
   if(s.kind==='chain'&&j>0&&j%6===0)lane=last;
   let z=s.from+235+j*((s.len-423)/(s.n-1));
   let amp=(j>1&&s.i>2&&rand()<(s.i>=10?.53:.31))?.56+.036*s.i:0;
   r.list.push({k:s.k,j,z,x:lane*4.9,open:j<(s.i===0?3:s.i<6?2:1),choice:j>2&&j%7===0,amp,phase:rand()*Math.PI*2,rad:2.8-.027*s.i});
   last=lane
 }
 return r
}
const rivals=new Map();
function sameLevelGhost(s,g){
 if(!g||g.seed!==s.seed||g.end<=s.from||g.end>s.end+1||g.difficulty!==0)return;
 return {...g,path:g.path.map(p=>({x:p.x,z:p.z+s.from})),label:'Rival'}
}
function rival(s){
 if(rivals.has(s.i))return rivals.get(s.i);
 let r=setup(s),rand=rng(s.seed+6101),i=-1;
 while(!r.over){
   let g=r.list[r.i];
   if(g&&i!==g.j&&g.z-r.z<48){
    i=g.j;
    let mistake=i>1&&[3,7,12,16,21].includes(i)&&i<s.n-1;
    r.target=mistake?(g.x>=0?-4.9:4.9):gateX(g,g.z)+(rand()-.5)*2.4;
    if(mistake&&r.charge===3&&(i===7||i===16||i===21))r.activate()
   }
   r.step(1/100)
 }
 const g=sameLevelGhost(s,parse(encode(r)));
 g.label=s.goal;g.bot=true;rivals.set(s.i,g);return g
}
function make(i,guest=null){
 const s=stages[i],r=setup(s);
 if(s.kind==='rival')r.pacer=rival(s);
 r.ghost=guest||r.pacer;
 return r
}
function goal(r){
 let s=r.mission;
 if(s.kind==='rival')return [r.pts,r.pacer.score+1,'Beat '+s.goal+' · '+r.pacer.score.toLocaleString('en-US')+' pts'];
 if(s.kind==='rings')return [r.rings,s.goal,'Fly through '+s.goal+' rings'];
 if(s.kind==='chain')return [r.best,s.goal,'Chain '+s.goal+' rings'];
 return [r.phaseUses,s.goal,'Use Phase '+s.goal+' times']
}
function stars(r){if(!r.won)return 0;let [a,b]=goal(r);return 1+Number(a>=b)+Number(a>=b&&r.hull===r.maxHull)}
function lane(x,left,width){return Math.min(1,Math.max(-1,Math.floor(3*(x-left)/Math.max(width,1))-1))}
function laneX(n,g){
 return n*4.9+(g&&Math.round(g.x/4.9)===n?g.amp*.35*Math.sin(g.phase+g.z*.018):0)
}
Rift.Campaign={chapters,stages,make,goal,stars,fleet,sameLevelGhost,lane,laneX};
})();
