// Node only, with no packages. Test the controls and actual gameplay at 20, 30 and 60 fps.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(let k of ['levels','rift','campaign','scenery','studio'])require('./'+k);
const {stages,make,lane,laneX,sameLevelGhost,stars,goal}=Rift.Campaign;
for(let key of Rift.art)assert(fs.existsSync(path.join(__dirname,(key===21?'wing':key)+'.webp')),key);
for(let [l,width] of [[0,320],[0,393],[0,768],[18,222],[30,245],[0,910]])for(let n=-1;n<=1;n++){
 for(let x of [-.132,0,.132])assert.equal(lane(l+((n+1)/3+1/6+x)*width,l,width),n)
}
for(let fps of [20,30,60]){
 let passed=0,length=0;for(let s of stages){
  const r=make(s.i),rec=new Rift.Reel(r),delay=.27;
  let j=-1,picked=0,f=0;
  assert.equal(r.z,s.from);assert(s.len<=3000);
  while(!r.over&&f++<55*fps){
   let g=r.list[r.i];
   if(g&&g.j!==j&&(j<0||r.z-r.list[j].z>r.velocity*delay)){
    j=g.j;
    picked=lane((1.5+Math.round(g.x/4.9))*130,0,390);
    if(r.charge===3&&s.kind==='phase')r.activate()
   }
   r.target=laneX(picked,g);
   let n=Math.ceil(120/fps);
   for(let j=0;j<n;j++)r.step(1/(fps*n));
   rec.capture(r)
  }
  assert(r.won,'level '+(s.i+1));assert.equal(r.rings,s.n,'gate on level '+(s.i+1));assert.equal(r.z,s.end);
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
