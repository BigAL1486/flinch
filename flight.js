(()=>{
'use strict';
if(new URLSearchParams(location.search).has('d')){location.replace('classic.html'+location.search);return}
const {Race,Velocity,clamp,parse,encode,today,worlds,modes,skies,distance,finish,gateX}=Rift;
const $=id=>document.getElementById(id),hud=$('hud'),bg=$('bg'),fx=$('fx'),images={};
const count=worlds.length,pad=n=>String(n).padStart(2,'0'),total=(finish/1000)+' km',splits=worlds.slice(1).map((_,i)=>'<b style="left:'+((i+1)*100/count)+'%"></b>').join('');
let film;
const syms={
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20M4 6h16M4 18h16"/>',
 camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
 play:'<path d="M6 3 21 12 6 21Z" fill="currentColor"/>',
 mute:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 9l6 6m0-6-6 6"/>',
 sound:'<path d="M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 settings:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9 9a3 3 0 1 1 5 2.2q-2 1.2-2 2.8m0 3v.2"/>',
 records:'<path d="M6 3h12v6a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>',
 flag:'<path d="M4 21V4q4-3 8 0t8-1v11q-4 3-8 1t-8 0"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 3 3 5-5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
 retry:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10 7-4m0 12-7-4"/>',
 power:'<path d="M13 2 4 14h6l-1 8 11-13h-7Z"/>',
 wheel:'<circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="12" r="2"/><path d="M2 10h8m4 0h8M12 14v7"/>',
 ring:'<ellipse cx="12" cy="12" rx="9" ry="10"/><path d="M12 8l3 4-3 4-3-4Z" fill="currentColor"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+syms[k]+'</svg>';
const btn=(a,t,style='flat',i='',label='')=>'<button data-do="'+a+'" class="'+style+'"'+(label?' aria-label="'+label+'"':'')+'>'+(i?icon(i):'')+t+'</button>';
const circ=(a,i,l)=>btn(a,'','icon',i,l),fmt=n=>Math.round(n).toLocaleString('en-US'),km=z=>(z/1000).toFixed(2)+' km',tag=t=>'<div class="tag">'+t+'</div>',act=(a,t,i='play',style='')=>btn(a,t,'action '+style,i);
const keys=new Set(),touch=matchMedia('(pointer:coarse)').matches;
let pref={pov:false,sound:true,music:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,haptic:true,open:0,diff:0,races:0,best:[0,0,0],far:0,combo:0,clears:0,day:0,daily:0};
try{let data=JSON.parse(localStorage.getItem('flinch.flight.1'));if(data?.best?.length===3)Object.assign(pref,data)}catch{}
function save(){try{localStorage.setItem('flinch.flight.1',JSON.stringify(pref))}catch{}}
let race,phase='loading',demo,renderer,time=0,previous=0,menuTime=0,quality=1,badFrames=0,ghost=new URLSearchParams(location.search).has('pilot')?Rift.rival():parse(new URLSearchParams(location.search).get('race')),type='run',difficulty=pref.diff,
  intro=0,movement=0,headUntil=0,why='',flashTimer=0,practicing=0,toastTimer=0,best=false,startEmitted=false,waitResize=false,seq=0,audioSeed=0;
const synth=new FlinchAudio(pref);
let motors=[],beat=-1;
function stop(){
 synth.clear();if(!synth.a)return;
 for(let m of motors){let t=synth.a.currentTime;m.g.gain.setTargetAtTime(0,t,.026);try{m.n.stop(t+.12)}catch{}}
 motors=[]
}
function engine(){
 stop();synth.wake();beat=-1;let a=synth.a;if(!a||!pref.sound)return;
 for(let i=0;i<4;i++){
   let n=i===3?a.createBufferSource():a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();
   f.type=i===3?'bandpass':'lowpass';f.frequency.value=600;f.Q.value=.75;
   if(i===3){n.buffer=synth.buf;n.loop=true}else{n.type=i?'triangle':'sawtooth';n.frequency.value=48*(i+1)}
   g.gain.value=0;n.connect(f);f.connect(g);g.connect(synth.out);n.start();motors.push({n,g,f});
 }
}
function scoreSound(r){
 let a=synth.a;if(!a||!pref.sound)return;
 let n=synth.tone.bind(synth),jet=r.warp>0,slow=r.slow>0;
 motors.forEach(({n,g,f},i)=>{
   let v=r.velocity*.004+.02*Math.abs(r.vx);
   if(i<3)n.frequency.setTargetAtTime((32+v*42)*(i===0?1:i===1?2.014:3.5)*(slow?.57:1),a.currentTime,.087);
   f.frequency.setTargetAtTime((i===3?820:340)*(.41+v)*(jet?2.1:1),a.currentTime,.08);
   g.gain.setTargetAtTime([.078,.115,.038,.14][i]*(jet?1.37:1),a.currentTime,.097)
 });
 let i=Math.floor(r.time*9.28);
 if(!pref.music||i===beat)return;
 beat=i;if(synth.current.length>230)synth.current=synth.current.slice(-112);
 let root=Rift.levels[r.sector].music*[1,1,.75,.89][Math.floor(i/16)%4];
 if(i%4===0||(i%16===14)){n(171,39,0,.24,.45);n(3100,388,.002,.035,.157,'wind')}
 if(i%8===4){n(2600,1310,.004,.164,.3,'wind');n(210,134,0,.133,.11,'triangle')}
 if(i%2===1||jet)n(7200,4500,0,.076,.100,'wind',.008,(i%4-1.5)*.29);
 if(i%2===0)n(root,root*.997,0,.217,.22,'triangle',.027);
 let top=root*[4,6,8,9,12,8,6,12][Math.floor((i%16)/2)];
 if(!(i%2)||r.sector>=2)n(top,top,0,.274,.069,'triangle',.017,Math.sin(i)*.48);
 if(i%16===0)for(let k of [2,3,4.76])n(root*k,root*k*1.012,0,1.825,.049,'sine',.38);
}
function soundEvent(e){
 let n=synth.tone.bind(synth);
 if(e.type==='pass'){let v=[554,659,831,987,1109,1319][Math.min(5,race.combo-1)]||554;n(v,v,0,.28,.135);n(v*1.51,v*1.5,.057,.344,.089);n(1160,116,.003,.261,.42,'wind',.044,e.dir)}
 else if(e.type==='hit'){n(174,27,0,.63,.79);n(1740,80,0,.72,.97,'wind');for(let j=0;j<10;j++)n(4430+j*171,390,j*.017,.185,.144,'wind',.004,Math.sin(j)*.68)}
 else if(e.type==='portal'||e.type==='warp'){n(146,1790,0,.55,.22,'triangle',.275);n(180,44,.08,.75,.72);n(105,3950,0,.98,.65,'wind',.34,.85)}
 else if(e.type==='shatter')n(3490,92,0,.35,.72,'wind');
 if(pref.haptic&&navigator.vibrate)try{navigator.vibrate(e.type==='pass'?9:31)}catch{}
}
function notice(t){
 clearTimeout(toastTimer);$('notice').textContent=t;toastTimer=setTimeout(()=>{$('notice').textContent=''},2100)
}
function view(p,html){phase=p;hud.innerHTML=html;$('notice').textContent='';keys.clear()}
function sheet(p,body,back='home'){view(p,(back?'<div class="exit">'+circ(back,'close','Close')+'</div>':'')+'<div class="full sheet"><div class="panel">'+body+'</div></div>')}
function resetDemo(){
 demo=new Race(11119,0,null,0);demo.z=111;demo.time=.9;demo.x=.4;demo.target=0;menuTime=0;
}
const instructions=()=>touch?'Slide left and right to steer.':'Move your mouse or use A and D.';
const explore='<a class="pill explore" href="world.html">'+icon('globe')+'Free flight</a>';
function home(){
 stop();if(!demo)resetDemo();
 if(ghost){try{history.replaceState(null,'',location.pathname)}catch{}ghost=null}
 difficulty=pref.diff;
 view('home','<div class="full home"><div class="chrome"><div class="row travel">'+explore+btn('records',pref.far?km(pref.far):'Records','pill','records','Records')+'</div><div class="row">'+circ('help','help','How to fly')+circ('sound',pref.sound?'sound':'mute',pref.sound?'Mute':'Enable sound')+circ('settings','settings','Settings')+'</div></div><div class="homebody"><div class="brand"><img src="mark.svg" alt="FLINCH"><div class="strap">Rift Racer</div></div><div class="hook">Fly through <span class="aqua">blue rings.</span> Dodge <i>red walls.</i><br>Survive all '+count+' worlds.</div><div class="deck"><div class="switcher" aria-label="Difficulty">'+modes.map((s,i)=>'<button data-do="mode'+i+'" aria-pressed="'+(difficulty===i)+'">'+s+'</button>').join('')+'</div>'+act('run','Race now')+'<div class="steps">'+btn('sectors','Worlds','','flag')+btn('bot','Beat the bot','','power')+btn('daily','Daily','','calendar')+'</div></div></div><div class="preview"><span class="tiny">'+total+' &nbsp; / &nbsp; '+count+' worlds</span><span class="display" id="preview">'+worlds[demo.sector]+'</span></div></div>')
}
function help(){
 sheet('help',tag('Pilot briefing')+'<h1>How to fly</h1><div class="stack">'+[
  ['wheel',instructions()+' Keyboard pilots can also use the left and right arrows.'],
  ['ring','Aim the center of the ship through the cyan rings. A string of clean passes multiplies your score.'],
  ['close','Red walls cost one life. A close shave slows time. Cross a world portal to repair one life.'],
  ['power','Three rings charge Phase. Tap the glowing button or press Space to blast through walls and score double.'],
  ['camera','Switch between chase and cockpit views with the camera button or C.'],
  ['share','Replay any run and save a photo. Send your ghost link so friends can race you.']
 ].map(([i,t])=>'<div class="how">'+icon(i)+'<span>'+t+'</span></div>').join('')+act('run','Race now')+'</div>')
}
function settings(){
 let switches=[['sound','Sound'],['music','Music'],['pov','Cockpit view'],['motion','Camera effects']];if(navigator.vibrate)switches.push(['haptic','Vibration']);
 sheet('settings',tag('Flight deck')+'<h1>Settings</h1><div class="stack">'+switches.map(([k,t])=>'<button class="toggle" aria-pressed="'+pref[k]+'" data-do="opt-'+k+'"><span>'+t+'</span><b class="'+(pref[k]?'aqua':'pale')+'">'+(pref[k]?'On':'Off')+'</b></button>').join('')+(document.fullscreenEnabled?btn('full',document.fullscreenElement?'Exit full screen':'Full screen','toggle','full'):'')+act('home','Done','')+'<a class="flat" href="classic.html">Play the original tap game</a></div>')
}
function stat(a,b){return '<div><div class="tiny">'+a+'</div><div class="number">'+b+'</div></div>'}
function records(){
 sheet('records',tag('Local flight log')+'<h1>Records</h1><div class="grid">'+stat('Farthest',km(pref.far))+stat('Streak',pref.combo)+stat('Finishes',pref.clears)+'</div>'+modes.map((m,i)=>'<div class="toggle"><span>'+m+'</span><b class="aqua">'+fmt(pref.best[i])+' PTS</b></div>').join('')+'<p class="lead">'+pref.races+' runs saved on this device.</p>'+act('run','Race now'))
}
function sectors(){
 let lit=0;
 try{lit=Number(localStorage.getItem('flinch.orbit.1'))||0}catch{}
 const locked=i=>i>pref.open&&(i>=4||((lit>>(i*3))&7)!==7);
 sheet('sectors',tag('Training routes')+'<h1>Worlds</h1><p class="lead">Reach a world in a race or light its three beacons in Free Flight to start there. Start at the first island to set records and send ghosts.</p>'+worlds.map((t,i)=>'<button data-do="sector'+i+'" class="course" style="--bgimg:url('+skies[i]+'.webp)" '+(locked(i)?'disabled':'')+'><span><b>'+pad(i+1)+' &nbsp; '+(i*distance/1000)+' km</b><strong class="display">'+t+'</strong></span>'+icon(locked(i)?'lock':'play')+'</button>').join('')+'<div class="row">'+explore+btn('home','Back')+'</div>')
}
function daily(){
 let k=today()%count;
 sheet('daily',tag('Daily circuit · '+new Date().toUTCString().slice(5,16))+'<h1>One course</h1><div class="banner" style="background-image:url('+skies[k]+'.webp)"><img src="wing.webp" alt=""></div><p class="lead">Everyone gets the same course today. Race at Inferno speed and send a ghost to anyone who thinks they can beat you.</p><div class="tiny">Today’s best &nbsp; '+fmt(pref.day===today()?pref.daily:0)+'</div><div class="stack">'+act('dailyGo','Race daily')+'</div>')
}
function duel(){
 resetDemo();menuTime=1;
 const name=ghost.bot?'The bot':'Your rival';
 const bestLine=modes[ghost.difficulty]+' · '+name+' flew '+fmt(ghost.end)+' m. Race '+(ghost.bot?'its':'their')+' ghost.';
 view('duel','<div class="full home duel"><div class="chrome">'+btn('home','Fly solo','pill','play')+explore+'</div><div class="homebody"><div class="brand"><img src="mark.svg" alt="FLINCH"><div class="strap">Rift Racer</div></div><div class="duel-details"><h1>Beat <span class="aqua">'+fmt(ghost.score)+'</span></h1><div class="brief">'+bestLine+'</div><div class="hook">Fly through <span class="aqua">blue rings.</span> Dodge <i>red walls.</i><br>'+instructions()+'</div></div><div class="deck">'+act('ghost','Race ghost')+'</div></div></div>')
}
function start(which,sector=0,replay=false){
 stop();type=which;practicing=sector;
 difficulty=which==='ghost'?ghost.difficulty:which==='daily'?1:pref.diff;
 const seed=which==='ghost'?ghost.seed:which==='daily'?today():replay?race.seed:Math.floor(Math.random()*4294967295);
 race=new Race(seed,difficulty,which==='ghost'?ghost:null,sector);race.pov=pref.pov;film=new Rift.Reel(race);best=false;
 prepare(false);
}
function prepare(resume){
 let r=race;
 view('fly','<div class="full cockpit" id="air" aria-label="Flight controls"><div class="chrome"><div><span class="label" id="level"></span><span class="display sectorName" id="sector"></span><div class="hull" id="hull"></div></div><div class="rightScore"><div><div class="label">Score</div><div id="score" class="number">0</div></div>'+circ('camera','camera','Switch camera')+circ('pause','pause','Pause')+'</div></div><div class="track"><div class="trackbar"><i id="progress"></i>'+splits+'</div><div class="label"><span id="km"></span><span id="target"></span></div></div><div class="stamp" id="stamp"></div><div id="cue"></div><div class="instruments"><div class="speed"><div class="tiny" id="streak"></div><span class="number" id="speed"></span><span class="label">km/h</span></div><button class="power" data-do="phase" id="power"><span class="label" id="charge"></span><span class="cells" id="cells"></span></button></div></div>');
 intro=resume?.86:1.26;movement=0;headUntil=0;why='';startEmitted=false;previous=performance.now();
 engine();synth.tone(62,427,0,.8,.18,'triangle',.69);synth.tone(390,1100,0,1.17,.25,'wind',.99);paintHUD();
}
function paintHUD(){
 let r=race,k=r.sector;
 const set=(id,msg)=>{let e=$(id);if(e.textContent!==String(msg))e.textContent=msg};
 set('level',pad(k+1)+' / '+pad(count)+' · '+modes[difficulty]);set('sector',worlds[k]);set('score',fmt(r.pts));
 set('km',km(r.z));set('target',r.ghost?(r.ghost.bot?'BOT ':'RIVAL ')+fmt(r.ghost.score):km(finish).toUpperCase());
 $('progress').style.transform='scaleX('+r.z/finish+')';
 if($('hull').dataset.lives!=r.hull){$('hull').dataset.lives=r.hull;$('hull').innerHTML=Array.from({length:r.maxHull},(_,i)=>'<span class="'+(i<r.hull?'on'+(r.hull===1?' danger':''):'')+'"></span>').join('')}
 set('speed',Math.round(intro?0:r.velocity*3.6));set('streak',r.combo>1?r.combo+' STREAK · ×'+Math.min(5,1+Math.floor(r.combo/4)):'Velocity');
 const ready=r.charge===3,boost=r.warp>0,mode=boost?'active':ready?'ready':'';
 set('charge',boost?'Phase '+r.warp.toFixed(1)+' s':ready?touch?'Tap to phase':'Phase · Space':'Phase '+r.charge+' / 3');
 $('power').className='power '+mode;
 if($('cells').dataset.n!=r.charge){$('cells').dataset.n=r.charge;$('cells').innerHTML=[0,1,2].map(j=>'<i class="'+(j<r.charge?'charged':'')+'"></i>').join('')}
 let message=intro>0?'<span class="aqua">'+(r.time>0?'Resume':'Ready')+'</span><small>'+instructions()+'</small>':r.newSector>0?'<span class="aqua">'+worlds[k]+'</span><small>+1 life · +1,000</small>':headUntil>r.time?why:'';
 let key=message;if($('stamp').dataset.content!==key){$('stamp').innerHTML=message;$('stamp').dataset.content=key}
 let hint=r.time<2.44?instructions():r.time<4.86?'Take the blue rings. Avoid red walls.':ready&&r.time<15?'Phase through walls for double points':r.time<6.3&&r.charge?'Collect 3 rings to charge Phase':'';
 set('cue',intro>0?'':hint)
}
function message(e){
 let color=e.type==='hit'?'#ff704f':e.type==='warp'?'#e3a1ff':'#81fff8';
 why='<span style="color:'+color+'">'+(e.type==='pass'?'+'+fmt(e.value):e.msg)+'</span>'+(e.type==='pass'?'<small>'+e.msg+'</small>':'');
 headUntil=race.time+(e.type==='hit'?.51:.36);soundEvent(e)
}
function pause(){
 if(phase!=='fly')return;
 stop();sheet('pause',tag(worlds[race.sector]+' · '+km(race.z))+'<h1>Paused</h1><p class="lead">'+instructions()+' Fly through blue rings. Use Phase to pass through walls.</p><div class="stack">'+act('resume','Resume')+btn('again','Restart','flat','retry')+btn('home','Quit to menu')+'</div>','resume')
}
function finishRace(){
 let r=race;
 stop();synth.finish(r.won);
 pref.open=Math.max(pref.open,r.sector);
 if(!r.practice){
  pref.races++;pref.far=Math.max(pref.far,r.z);pref.combo=Math.max(pref.combo,r.best);
  best=r.pts>pref.best[difficulty];pref.best[difficulty]=Math.max(pref.best[difficulty],r.pts);
  if(r.won)pref.clears++;
  if(type==='daily'){if(pref.day!==r.seed){pref.daily=0;pref.day=r.seed}pref.daily=Math.max(pref.daily,r.pts)}
 }
 save();results()
}
function results(){
 const r=race,g=r.ghost,beats=g&&r.pts>g.score;
 let headline=g?beats?'Rival beaten':r.pts===g.score?'Dead heat':'Ghost wins':r.won?'You escaped':best?'New record':'Flight over';
 let note=g?'Rival score &nbsp; '+fmt(g.score):r.won?'All '+count+' worlds cleared':r.practice?'Practice run':modes[r.difficulty]+' · '+worlds[r.sector];
 let body=tag(note)+'<h2>'+headline+'</h2><div class="big aqua">'+fmt(r.pts)+'</div><div class="grid">'+stat('Distance',km(r.z))+stat('Rings',r.rings)+stat('Streak',r.best)+'</div><div class="tiny">'+r.time.toFixed(1)+' s &nbsp; · &nbsp; '+Math.round(r.velocity*3.6)+' km/h &nbsp; · &nbsp; '+r.near+' close calls</div>';
 body+='<p class="lead">'+(beats?'You beat the ghost. Send your own flight to a friend.':r.won?'You cleared the final gate. Send your ghost to the next pilot.':r.rings<3?'Aim the nose through the blue opening. Stay clear of red barriers.':'Fly through three rings and activate Phase to break walls.')+'</p>';
 body+='<div class="stack">'+act('again','Race again','retry')+(!r.practice?act('share','Share my ghost','share','secondary'):'')+'<div class="row endlinks">'+btn('film','Replay','flat','play')+btn('sectors','Worlds','flat','flag')+btn('home','Home')+'</div></div>';
 sheet('result',body)
}
function share(){
 const link=location.origin+location.pathname+'?race='+encode(race);
 const post='I scored '+fmt(race.pts)+' in FLINCH and flew '+km(race.z)+'. Think you can beat me? This link puts my ghost on your track.';
 const url='https://x.com/intent/tweet?text='+encodeURIComponent(post)+'&url='+encodeURIComponent(link);
 sheet('share',tag(modes[race.difficulty]+' · '+fmt(race.pts)+' points')+'<h1>Race my ghost</h1><p class="lead">Anyone who opens this link can race your flight on the same course.</p><input aria-label="Flight link" id="link" value="'+link+'" readonly><div class="stack">'+act('copy','Copy race link','copy')+'<a class="action secondary" href="'+url+'" rel="noopener noreferrer" target="_blank">Draft post on X ↗</a>'+act('film','Replay & save','play','secondary')+'<div class="row">'+(navigator.share?btn('native','Share','flat','share'):'')+btn('results','Back to score')+'</div></div>','results')
}
function toggleCamera(){
 if(phase==='theater'){if(!film.recording)film.switch();return}
 if(phase!=='fly')return;
 race.pov=pref.pov=!race.pov;save()
}
function cinema(){
 view('theater','');
 film.open(hud,renderer,results,notice,!pref.motion)
}
async function copy(native){
 let input=$('link'),url=input.value;
 try{if(native)await navigator.share({title:'FLINCH',text:'I made it '+km(race.z)+' in FLINCH and scored '+fmt(race.pts)+'. Race my ghost!',url});else{await navigator.clipboard.writeText(url);notice('Race link copied')}}catch(e){if(e.name==='AbortError')return;input.focus();input.select();try{if(document.execCommand('copy'))return notice('Race link copied')}catch{}notice('Select the link to copy it')}
}
const actions={camera:toggleCamera,film:cinema,bot(){ghost=Rift.rival();duel()},home,settings,help,records,sectors,daily,pause,share,results,resume:()=>prepare(true),run:()=>start('run'),dailyGo:()=>start('daily'),ghost:()=>start('ghost'),again:()=>start(type,practicing,true),native:()=>copy(true),copy:()=>copy(false),
 phase(){if(!race.activate()&&race.warp<=0)notice('Collect three blue rings to charge Phase')},
 sound(){pref.sound=!pref.sound;save();home();if(pref.sound)synth.click()},
 async full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();settings()}catch{notice('Full screen isn’t available here')}},
 reload(){location.reload()}
};
hud.addEventListener('click',e=>{
 let el=e.target.closest('[data-do]');if(!el||el.disabled)return;
 let a=el.dataset.do;if(a!=='sound'&&a!=='pause'&&a!=='phase')synth.click();
 if(a.startsWith('mode')){pref.diff=+a.at(-1);save();home();notice(['Sprint · 5 lives · 454 km/h start','Inferno · 4 lives · 558 km/h start','Singularity · 3 lives · 667 km/h start'][pref.diff])}
 else if(a.startsWith('sector'))start('run',+a.slice(6));
 else if(a.startsWith('opt-')){let k=a.slice(4);pref[k]=!pref[k];save();settings()}
 else actions[a]?.();
});
let lastX=0,dragX=0,dragTarget=0,mouse=false;
function aim(e){
 if(phase!=='fly'||e.target.closest('button')||!e.isPrimary)return;
 let touchInput=e.pointerType!=='mouse';
 if(touchInput&&e.type==='pointerdown'){
   dragX=e.clientX;dragTarget=race.target;
   if(e.clientY<innerHeight*.86)race.target=dragTarget=clamp((e.clientX/innerWidth-.5)*18,-7,7);
   $('air')?.setPointerCapture?.(e.pointerId);
 }
 if(touchInput){
  if(e.type==='pointermove')race.target=clamp(dragTarget+(e.clientX-dragX)*22/Math.min(innerWidth,innerHeight*1.21),-7,7)
 }else{
  let delta=e.clientX-innerWidth/2;
  race.target=clamp(delta*17/Math.min(innerWidth,innerHeight*1.08),-7,7);
 }
 movement=race.time;
}
hud.addEventListener('pointerdown',aim);hud.addEventListener('pointermove',aim);
document.addEventListener('keydown',e=>{
 if(e.repeat||(e.target.tagName==='INPUT'&&phase!=='theater'))return;
 const k=e.code;
 if(k==='KeyC'){toggleCamera();return}
 if(phase==='theater'){
   if(k==='Escape')film.close();
   else if(k==='Space'){e.preventDefault();if(!film.recording)film.play(!film.playing)}
   return
 }
 if(k==='Escape'||k==='KeyP'){if(phase==='duel')home();else if(phase==='fly')pause();else if(phase==='pause')prepare(true);else hud.querySelector('.exit button')?.click();return}
 if(phase==='fly'){
   if(k==='Space'||k==='ArrowUp'||k==='KeyW'){e.preventDefault();actions.phase();return}
   let direction=['KeyA','ArrowLeft'].includes(k)?-1:['KeyD','ArrowRight'].includes(k)?1:0;
   if(direction){e.preventDefault();keys.add(k);race.target=clamp(Math.round(race.target/4.9)+direction,-1,1)*4.9;movement=race.time}
 }else if((k==='Space'||k==='Enter')&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A'){e.preventDefault();hud.querySelector('.action')?.click()}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function resize(){
 if(!renderer)return;let w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),m=w*h;
 let a=Math.min(2,devicePixelRatio||1,Math.sqrt((renderer.lens.gl?2073600*quality:705000)/m));
 let b=Math.min(2,devicePixelRatio||1,Math.sqrt((renderer.lens.gl?2170000*quality:890000)/m));
 bg.width=Math.round(w*a);bg.height=Math.round(h*a);fx.width=Math.round(w*b);fx.height=Math.round(h*b);
 waitResize=true
}
addEventListener('resize',resize);
bg.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});
bg.addEventListener('webglcontextrestored',()=>{renderer=new Velocity(bg,fx,images);resize()});
let gesture=false,crash=0;
function tick(t){
 requestAnimationFrame(tick);if(!renderer||document.hidden)return;
 if(phase==='theater'){film.step(t,waitResize);waitResize=false;previous=t;return}
 let gap=t-previous;
 if(phase!=='fly'&&phase!=='landing'&&!waitResize&&((phase!=='home'&&phase!=='duel')||gap<36||!pref.motion))return;
 let dt=clamp(gap/1000,0,.079);previous=t;waitResize=false;
 if(phase==='fly'){
  if(gap>30&&gap<130&&badFrames<35&&++badFrames===35){quality=.62;resize()}
  if(intro>0)intro=Math.max(0,intro-dt);
  else{
   if(!startEmitted){startEmitted=true;synth.tone(139,43,0,.41,.53);synth.tone(600,2900,0,.7,.43,'wind',.41)}
   let left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD');
   if((left||right)&&race.time-movement>.32)race.target=(right?4.9:0)-(left?4.9:0);
   let n=Math.ceil(dt*120);
   for(let i=0;i<n;i++)race.step(dt/n);
   let local=race.z%distance,theme=Rift.levels[race.sector].theme;
   if(theme==='islands'||theme==='harbour')for(let line of (theme==='islands'?[294,2150]:[908,2180])){
    let cue=line-106;
    if((race.cueAt||0)<cue&&local>=cue){
     synth.tone(260,1290,0,.69,.19,'wind',.53,.67);synth.tone(202,72,.32,1.16,.15,'triangle',.25,.62);
     synth.tone(990,135,.52,1.44,.38,'wind',.24,.65)
    }
   }
   race.cueAt=local;
   scoreSound(race);race.events.splice(0).forEach(message);
   if(!practicing&&race.sector>pref.open){pref.open=race.sector;save()}
  }
  paintHUD();
  renderer.frame(race,false,!pref.motion);
  if(intro<=0)film.capture(race);
  if(race.over){phase='landing';crash=.63}
 }else if(phase==='landing'){
  crash-=dt;race.time+=dt;race.hit=Math.max(0,race.hit-dt*.74);renderer.frame(race,false,!pref.motion);
  if(crash<=0)finishRace()
 }else if(phase==='home'||phase==='duel'||phase==='loading'){
   let d=demo;
   if(pref.motion){
    menuTime+=dt;
    if(menuTime>8.9){
      let k=(d.sector+1)%count;d=demo=new Race(11119,0,null,k);d.z+=111;d.time=.9;menuTime=0;
    }
    d.step(dt*.68,0,true);d.events.length=0;
    if(d.over||d.z>finish-2){resetDemo();d=demo}
   }
   renderer.frame(d,true,!pref.motion);
   if(pref.motion){
    const fade=Math.max(0,1-Math.min(menuTime,8.9-menuTime)/.29);
    if(fade>0){let c=fx.getContext('2d');c.save();c.resetTransform();c.fillStyle='rgba(1,6,14,'+fade+')';c.fillRect(0,0,fx.width,fx.height);c.restore()}
   }
   if($('preview'))$('preview').textContent=worlds[d.sector]
 }else if(race)renderer.frame(race,false,true);
 else renderer.frame(demo,true,true)
}
async function load(){
 const fetchArt=k=>new Promise((yes,no)=>{let im=new Image();im.onload=()=>{images[k]=im;$('load').value++;yes()};im.onerror=no;im.src=(k===21?'wing':k)+'.webp'});
 $('load').max=Rift.art.length;await Promise.all(Rift.art.map(fetchArt));
 renderer=new Velocity(bg,fx,images);resize();resetDemo();menuTime=1;previous=performance.now();
 renderer.frame(demo,true,!pref.motion);
 if(ghost)duel();else if(new URLSearchParams(location.search).has('routes'))sectors();else home();requestAnimationFrame(tick)
}
load().catch(err=>{console.error(err);sheet('error',tag('Launch interrupted')+'<h2>Couldn’t load the course</h2><p class="lead">Check your connection and try again.</p>'+act('reload','Try again','retry'),'')});
})();
