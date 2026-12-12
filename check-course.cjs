// Run with Node. No installation, network access, or file writes.
const check=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8');
function load(extra){
 let ctx=vm.createContext({});vm.runInContext(source('levels'),ctx);
 if(extra)ctx.Flights.push({...ctx.Flights[0],name:'Afterglow',gates:31,spans:[280,1250,2270]});
 for(let key of ['rift','scenery','studio'])vm.runInContext(source(key),ctx);
 return ctx.Rift;
}
for(let extra of [false,true]){
 const R=load(extra); const n=R.levels.length;
 check(n>=1);check.equal(R.finish,n*3000);check.equal(new Set(R.worlds).size,n);
 for(let d of R.levels){
  check(d.name&&d.name.length<=26&&!/[<>&]/.test(d.name),d.name);
  check(/^[a-zA-Z0-9_-]+$/.test(d.sky));check(/^#[a-f\d]{6}$/i.test(d.color));
  check(['islands','harbour','caldera','ice'].includes(d.theme));
  check(d.shore>.5&&d.shore<.85);
  check(d.light===null||(d.light.length===2&&d.light.every(v=>v>=0&&v<=1)));
  check(Number.isInteger(d.gates)&&d.gates>=1&&d.gates<=34&&d.music>0);
  check(d.spans.every(v=>v>=0&&v<=3000));
 }
 for(let img of R.art)check(fs.existsSync(path.join(__dirname,(img===21?'wing':img)+'.webp')),String(img));
 for(let mode=0;mode<3;mode++){
  const flight=new R.Race(630631,mode),replay=new R.Reel(flight);
  check.equal(flight.list.length,R.levels.reduce((a,l)=>a+Math.min(34,l.gates+2*mode),0));
  let steps=0;
  while(!flight.over){
    const gate=flight.list[flight.i];
    if(gate&&gate.z-flight.z<Math.min(86,flight.velocity*.38))flight.target=R.gateX(gate,gate.z);
    flight.step(1/120);if(++steps%4===0||flight.over)replay.capture(flight);
    check(steps<n*5000);
  }
  check(flight.won,'Check the spacing of the last gates');
  check.equal(flight.sector,n-1);check.equal(flight.rings,flight.list.length);
  check.equal(replay.at(replay.end).z,R.finish);
  check.equal(replay.at(replay.end).pts,flight.pts);
  const link=R.encode(flight),ghost=R.parse(link);
  check(ghost);check.equal(ghost.end,R.finish);check.equal(ghost.score,flight.pts);
  check.equal(ghost.path.length,flight.record.length);
  check(Math.abs(ghost.path.at(-1).z-flight.z)<62);
  check(!R.parse(link+'%'));check(!R.parse('invalid'));
 }
 let bot=R.rival();
 console.log(extra?'Temporary extension':'Current course',n+' worlds',R.finish+' m','all 3 modes passed','bot',bot.score,bot.end+' m')
}
