// Run with node check-landforms.cjs. Sweep the entire 3D course independently
// of the renderer. Reload selected sections as if seeking through a replay.
const assert=require('node:assert/strict');
for(const f of ['levels','rift','campaign','passages','vaults','quays','landforms'])require('./'+f);
const {district,passage,Campaign}=Rift;
const seen=new Set(),materials=new Set();
let min=100,triangles=0,blocks=0,max=0,metres=0;
function measure(map,n){
  let count=0,sum=0;
  const tri=(material,a,b,c)=>{
   materials.add(material);count++;
   for(const p of [a,b,c]){
     if(p.some(x=>!Number.isFinite(x)))throw Error('Non-finite vertex in '+map.code+' '+material);
     if(p[3]<0||p[4]<0||p[3]>1||p[4]>1)throw Error('Invalid texture coordinates '+p);
     sum+=p[0]*.37+p[1]*1.217+p[2]*.093+p[3]+p[4]+p[5];
     if(p[1]<=5.9&&p[1]>=-1.5)min=Math.min(min,Math.abs(p[0]));
   }
  };
  district({map,tri},n);return {sum,count}
}
for(const stage of Campaign.stages){
 const map=passage(Campaign.make(stage.i));
 const layout=JSON.stringify([map.banks,map.vaults,map.spans]);
 assert(!seen.has(layout));seen.add(layout);metres+=stage.len;
 for(const e of [...map.vaults,...map.spans]){
  assert(e.z>map.from&&e.z+(e.depth||0)<map.from+map.len)
 }
 for(let n=-2;n<=Math.ceil((stage.len+721)/64);n++){
   const data=measure(map,n);blocks++;triangles+=data.count;max=Math.max(max,data.count);
   if(n%7===0)assert.deepEqual(data,measure(map,n));
 }
}
console.log(seen.size,'different layouts across',metres,'m;',blocks,'sections;',triangles,'triangles, peak',max,'per section. Nearest low vertex',min.toFixed(2),'m');
assert(min>8.8);assert(materials.size>=5);
