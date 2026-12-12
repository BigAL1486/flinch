// Node only, with no packages. Test the controls and actual gameplay at 20, 30 and 60 fps.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(let k of ['levels','rift','campaign','scenery','studio'])require('./'+k);
const {stages,make,lane,laneX,sameLevelGhost,stars,goal}=Rift.Campaign;
for(let key of Rift.art)assert(fs.existsSync(path.join(__dirname,(key===21?'wing':key)+'.webp')),key);
for(let [l,width] of [[0,320],[0,393],[0,768],[18,222],[30,245],[0,910]])for(let n=-1;n<=1;n++){
 for(let x of [-.132,0,.132])assert.equal(lane(l+((n+1)/3+1/6+x)*width,l,width),n)
}
// A longer distance alone is not enough. Verify that even with acceleration
// the flight lasts longer and its typical timing window gets shorter.
assert(!Rift.art.includes('flyby'));
assert.equal(stages.length,new Set(stages.map(s=>s.seed)).size);
let time=0,gap=Infinity,pace=0,priorScore=0,priorN=0,priorLen=0,lives=Infinity;
for(const s of stages){
 const r=make(s.i);
 const sec=z=>Math.log1p(.007*(z-s.from)/s.speed)/.007;
 const marks=r.list.map(g=>sec(g.z));
 const mean=(marks.at(-1)-marks[0])/(marks.length-1);
 const intervals=marks.slice(1).map((t,i)=>t-marks[i]);
 const widths=[[],[],[]];
 intervals.forEach((d,i)=>widths[r.splits.filter(z=>z<r.list[i].z).length].push(d));
 const averages=widths.map(a=>a.reduce((x,y)=>x+y,0)/a.length);
 assert(averages[2]<averages[1]&&averages[1]<averages[0],'check sectors on '+s.name);
 assert(s.speed>pace&&s.life<=lives&&s.len>priorLen&&s.n>priorN,s.name);
 assert(sec(s.end)>time&&mean<gap,'adjust speed and length for '+s.name);
 assert(r.splits.length===2&&r.splits[0]<r.splits[1]);
 assert(intervals.every(t=>t>.455),'insufficient steering time in '+s.name);
 if(r.pacer){
   assert(r.pacer.score>priorScore,s.name);priorScore=r.pacer.score;
   assert.equal(r.pacer.end,s.end)
 }
 time=sec(s.end);pace=s.speed;gap=mean;priorN=s.n;priorLen=s.len;lives=s.life;
}
console.log('Progressive lengths, starting speeds, rival scores and ring cadence passed');
for(let fps of [20,24,30,60,120]){
 let passed=0,length=0;for(let s of stages){
  const r=make(s.i),rec=new Rift.Reel(r),delay=.27;
  let j=-1,picked=0,f=0,passedAt=0,markers=0;
  assert.equal(r.z,s.from);assert(s.len<=Rift.finish);
  while(!r.over&&f++<55*fps){
   let g=r.list[r.i];
   if(g&&g.j!==j&&(j<0||r.time-passedAt>=delay-1e-6)){
    j=g.j;
    picked=lane((1.5+Math.round(g.x/4.9))*130,0,390);
    if(r.charge===3)r.activate()
   }
   r.target=laneX(picked,g);
   let n=Math.ceil(120/fps);
   for(let j=0;j<n;j++){
     const i=r.i;r.step(1/(fps*n));if(i!==r.i)passedAt=r.time;
   }
   markers+=r.events.splice(0).filter(e=>e.type==='split').length;
   rec.capture(r)
  }
  assert.equal(markers,2);assert(r.won,'level '+(s.i+1));assert.equal(r.rings,s.n,'gate on level '+(s.i+1));assert.equal(r.z,s.end);
  assert.equal(rec.at(rec.end).z,s.end);assert.equal(rec.at(rec.end).pts,r.pts);
  const g=sameLevelGhost(s,Rift.parse(Rift.encode(r)));
  assert(g);assert.equal(g.end,s.end);assert.equal(g.score,r.pts);
  assert(Math.abs(g.path.at(-1).z-r.z)<63,'ghost endpoint '+(s.i+1));
  if(s.kind==='rival')assert(r.pacer.end===s.end);
  assert.equal(stars(r),3,'level '+(s.i+1)+' '+goal(r));
  const idle=make(s.i);while(!idle.over)idle.step(.011);
  assert(!idle.won,'idle '+s.i);
  passed++;length+=s.len
 }
 console.log(fps+' fps:',passed,'missions,',length,'m, all gates and stars, replay and shared ghost passed')
}
// Guest flights on the original short tracks must be repeatable.
for(let [i,seed,z] of [[0,7301,1820],[10,7342,8620],[14,7353,11970],[17,7363,5990]]){
 if(!stages[i])continue;
 const old=sameLevelGhost(stages[i],{seed,end:z,difficulty:0,score:0,path:[{x:0,z:1}]});
 assert(old);const r=make(i,old);
 assert.equal(old.path[0].z,r.z+1);assert.equal(r.mission.end,z);
 assert.equal(r.seed,seed);
 while(!r.over)r.step(1/120,0,true);
 assert.equal(r.z,z);assert.equal(r.won,true)
}
console.log('Original campaign invitations passed');

const benchmark=Rift.Campaign.challenge();
if(benchmark){
 assert.equal(benchmark.score,62050);
 assert.equal(benchmark.path.length,182);
 assert.equal(benchmark.end,stages[benchmark.stage].end);
 const race=make(benchmark.stage,benchmark);
 assert.equal(race.ghost.label,'Astra');
 assert.equal(race.ghost.seed,race.seed);
 assert(Math.abs(benchmark.path.at(-1).z-race.mission.end)<50);
 while(!race.over){
  let g=race.list[race.i];
  if(g)race.target=laneX(Math.round(g.x/4.9),g);
  if(race.charge===3)race.activate();
  race.step(1/120)
 }
 assert(race.won&&race.pts>benchmark.score);
 console.log('Astra replay is beatable with normal lane controls and Phase',race.pts)
}
