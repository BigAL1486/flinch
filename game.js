(()=>{
'use strict';
const {Stage,names,places,worlds,score,grade,arena}=FX;
const {Run,encode,decode,badgeList,modes,points,records,dateSeed}=Rules;
const $=id=>document.getElementById(id),ui=$('ui'),bg=$('world'),topLayer=$('effects'),images={};
const symbols={
 play:'<path d="M6 3 21 12 6 21Z" fill="currentColor"/>',
 volume:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 muted:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6"/>',
 settings:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 trophy:'<path d="M6 3h12v6a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/>',
 medal:'<circle cx="12" cy="15" r="6"/><path d="M9 9 5 3h5l2 3 2-3h5l-4 6"/>',
 sword:'<path d="m3 16 4 5M3 21l6-6M15 9l6-6v4l-4 4M3 3v4l14 14M3 3l18 18m0-5-5 5"/>',
 flag:'<path d="M4 21V4q4-3 8 0t8-1v11q-4 3-8 1t-8 0"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 3 3 5-5"/>',
 endless:'<path d="M12 12C9 8 8 7 6 7a5 5 0 1 0 0 10c4 0 8-10 12-10a5 5 0 1 1 0 10c-2 0-3-1-6-5Z"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 rotate:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10 7-4m0 12-7-4"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
 star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
 heart:'<path d="M12 21S2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-10 13-10 13Z"/>',
 flash:'<path d="M13 2 4 14h6l-1 8 11-13h-7Z"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 19 5-5 3 3 5-6 4 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[k]+'</svg>';
const btn=(action,label,style='plain',ic='',aria='')=>'<button type="button" data-act="'+action+'" class="'+style+'"'+(aria?' aria-label="'+aria+'"':'')+'>'+(ic?icon(ic):'')+label+'</button>';
const circle=(act,ic,label)=>btn(act,'','circle',ic,label);
const fmt=n=>n.toLocaleString('en-US'), stars=n=>'<span class="stars">'+[1,2,3].map(i=>'<span class="'+(i<=n?'starred':'')+'">'+icon('star')+'</span>').join('')+'</span>';
const media=matchMedia('(prefers-reduced-motion: reduce)');
const storage='flinch_3d_v3';
let stats={...records,world:[null,null,null,null],shake:!media.matches};
try{let old=JSON.parse(localStorage.getItem(storage));if(old?.v===3&&old?.world?.length===4)Object.assign(stats,old)}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify(stats))}catch{}}
const sound=new FlinchAudio(stats),offline=!/^https?:$/.test(location.protocol);
let stage=null,screen='loading',run=null,round=null,start=0,entered=0,at=0,elapsed=0,res=null,seed,previous='',last=0,pointerX=0,pointerY=0,px=0,py=0,timeout=0,seq=0,painted=false,pausedFrom=null;
let ghost=decode(new URLSearchParams(location.search).get('d')),inside=!!ghost;
let challengeData='',cardStatus='',filesReady,low=0;
const markFile=()=>window.FlinchAssets?.['mark.svg']||'mark.svg';
const path=k=>window.FlinchAssets?.[k+'.webp']||k+'.webp';
function read(key){
  if(images[key])return Promise.resolve(images[key]);
  return new Promise((yes,no)=>{let img=new Image();img.onload=()=>{images[key]=img;yes(img)};img.onerror=()=>no(Error('art'));img.src=key==='mark'?markFile():path(key)});
}
function resize(){
  if(!stage)return;let w=innerWidth||1,h=innerHeight||1,limit=stage.r.gl?(low?1100000:2220000):353000;
  let d=Math.min(devicePixelRatio||1,2,Math.sqrt(limit/(w*h))),over=Math.min(devicePixelRatio||1,2,Math.sqrt(2100000/(w*h)));
  bg.width=Math.round(w*d);bg.height=Math.round(h*d);topLayer.width=Math.round(w*over);topLayer.height=Math.round(h*over);painted=false;
}
function toast(msg){$('toast').textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',2500)}
function set(view,html){
  screen=view;painted=false;ui.innerHTML=html;ui.scrollTop=0;
  if(!['ready','flying','response'].includes(screen)){$('toast').textContent='';document.title='FLINCH • How close can you get?'}
}
function sheet(view,body,back='home'){
  set(view,(back?'<div class="exit">'+circle(back,'close','Close')+'</div>':'')+'<div class="view sheet"><section class="panel">'+body+'</section></div>');
}
function home(){
  seq++;run=null;round=null;sound.clear();inside=false;
  if(ghost&&!offline)try{history.replaceState(null,'',location.pathname)}catch{}
  set('home','<div class="view home"><div class="top">'+btn('stats',stats.fast?'Best '+stats.fast+' ms':'Records','record','trophy')+'<div class="row">'+circle('audio',stats.sound?'volume':'muted',stats.sound?'Mute':'Enable sound')+circle('settings','settings','Game settings')+'</div></div><img class="logo" alt="FLINCH" src="'+markFile()+'"><p class="hook">Tap just before impact.<br>The closer you get, the more you score.</p>'+btn('rush','Play now','major','play')+'<nav class="modes" aria-label="Game modes">'+btn('map','Campaign','','flag')+btn('daily','Daily five','','calendar')+btn('endless','Endless','','endless')+'</nav></div>');
}
function settings(){
  const toggle=(k,label,ic)=>'<button data-act="opt-'+k+'" class="switch" aria-pressed="'+!!stats[k]+'">'+icon(ic)+'<span>'+label+'</span><i></i></button>';
  sheet('settings','<h1>Settings</h1><div class="block">'+toggle('sound','Sound','volume')+toggle('music','Music','music')+toggle('shake','Camera motion','flash')+('vibrate' in navigator?toggle('vibrate','Vibration','heart'):'')+(document.fullscreenEnabled?btn('full',document.fullscreenElement?'Exit full screen':'Full screen','switch','full'):'')+'</div><p class="lead">Tap anywhere or press Space in the last 500 milliseconds before impact. Closer to zero scores more. Press Esc to pause.</p>'+btn('code','Enter a duel code','plain','sword')+'<div>'+btn('home','Done','major')+'</div>');
}
function statsPage(){
  function stat(a,b){return '<div><div class="micro">'+a+'</div><div class="title">'+b+'</div></div>'}
  sheet('stats','<div class="eyebrow">'+icon('trophy')+'Personal records</div><h1>'+fmt(stats.dodges)+' dodges</h1><div class="statrow">'+stat('Closest',stats.fast?stats.fast+' ms':'—')+stat('Quick play',fmt(stats.rush))+stat('Endless',fmt(stats.endless))+'</div><div class="block">'+badgeList.map(([name,sub,pred])=>'<div class="award '+(pred(stats)?'green':'subtle')+'">'+icon(pred(stats)?'medal':'lock')+'<span>'+name+'<small>'+sub+'</small></span></div>').join('')+'</div><div class="micro">'+stats.runs+' runs · '+stats.duels+' duels won · Saved on this device</div>'+btn('code','Enter a duel code','plain','sword'));
}
function campaign(){
  run=null;round=null;
  let complete=stats.world.every(Boolean),progress=stats.world.filter(Boolean).length;
  let body='<div class="eyebrow">Campaign · '+progress+' / 4 arenas</div><h1>'+(complete?'World champion':'Pick an arena')+'</h1><p class="lead">Dodge five in a row or use a life to retry.<br>Clear the boss to open the next arena.</p>';
  places.forEach((name,i)=>{
    let lock=i>progress,s=stats.world[i];
    body+='<button class="battle '+(i===progress?'chosen':'')+'" style="--image:url('+path(worlds[i])+')" data-act="world-'+i+'" '+(lock?'disabled':'')+'><span class="name"><span class="micro">0'+(i+1)+' &nbsp; '+(lock?'Locked':s?fmt(s.total)+' pts':'3 lives')+'</span><span class="title">'+name+'</span></span><img class="boss" alt="" src="'+path(i*5+4)+'">'+(lock?icon('lock'):s?stars(s.stars):icon('play'))+'</button>';
  });
  body+='<button class="battle" style="--image:url('+path('hero')+')" data-act="gauntlet" '+(!complete?'disabled':'')+'><span class="name"><span class="micro">'+(complete?'Best '+stats.gauntlet+' / 21':'Clear all four arenas')+'</span><span class="title">Gauntlet</span></span>'+icon(complete?'flash':'lock')+'</button><div class="micro" style="margin-top:16px">Earn 3 stars with 4,000 points and no misses</div>';
  sheet('map',body);
}
function info(mode){
  let d=mode==='daily',g=mode==='gauntlet',title=g?'One life':d?'Daily five':'Endless',sub=d?'Same five for everyone · Resets at 00:00 UTC':g?'Final challenge':'Survival';
  let best=d?(stats.date===dateSeed()?stats.daily:0):stats[mode];
  sheet('info','<div class="eyebrow">'+icon(d?'calendar':g?'flash':'endless')+sub+'</div><h1>'+title+'</h1><p class="lead">'+(g?'Face all 21 encounters in order. One miss ends the run.':d?'Dodge all five, then share your score. Your best run today counts.':'Three lives. Every dodge gets you closer to top speed. How long can you last?')+'</p><p class="green">Tap in the last 500 ms before impact.</p><div class="block micro">Best &nbsp; '+fmt(best)+(d?' pts':' dodges')+'</div>'+btn('start-'+mode,'Play '+(g?'gauntlet':title),'major','play'),g?'map':'home');
}
function duel(){
  run=null;round=null;inside=true;
  sheet('duel','<div class="eyebrow">'+icon('sword')+'You’ve been challenged</div><h1>Beat '+fmt(points(ghost.results))+'</h1><div class="duellist">'+ghost.list.map(a=>'<img src="'+path(a.id)+'" alt="'+names[a.id]+'">').join('')+'</div><p class="lead">Same five rounds. Same speed.<br>Tap in the last half-second before impact.<br>The later you tap, the higher you score.</p>'+btn('start-duel','Accept duel','major','play')+'<div>'+btn('home','Play solo')+'</div>');
}
async function begin(mode,level=0){
  const n=++seq;sound.wake();
  try{
    if(!filesReady){set('loading','<div class="loading"><img class="logo" alt="FLINCH" src="'+markFile()+'"><p>Preparing the arenas…</p></div>');await loaded}
    if(n!==seq)return;
    seed=mode==='daily'?dateSeed():Math.floor(Math.random()*4294967295);
    run=new Run(mode,seed,level,mode==='duel'?ghost:null);
    next();
  }catch(e){loadError()}
}
function next(){
  round=run.round;res=null;at=0;elapsed=0;
  stage.r.prep(worlds[arena(round.id)]);stage.r.prep(round.id);
  let head=run.mode==='endless'?'Dodge '+(run.dodges+1):modes[run.mode]+' &nbsp; '+(run.index+1)+' / '+run.list.length;
  let life=run.hearts?'<div class="hearts">'+Array.from({length:run.mode==='gauntlet'?1:3},(_,i)=>'<span class="'+(run.hearts<=i?'lost':'')+'">'+icon('heart')+'</span>').join('')+'</div>':'';
  let label=run.mode==='story'&&run.index===4?'Boss':run.attempt?'Ready':'Get ready';
  let hint=run.mode==='duel'?'Rival '+(score(run.ghost.results[run.index])?run.ghost.results[run.index]+' ms':'miss'):'Impact';
  set('ready','<div id="field" class="view field" role="button" tabindex="0" aria-label="Tap in the last 500 milliseconds before impact"><div class="hud"><div class="hud-left"><div class="caps">'+head+'</div><div class="title">'+names[round.id]+(run.mode==='story'&&run.index===4?'<em>BOSS</em>':'')+'</div>'+life+'</div><div class="hud-right"><div><div class="micro">Score</div><b id="value" class="score">'+fmt(run.total)+'</b></div>'+circle('pause','pause','Pause')+'</div></div><div class="ready title" id="ready">'+label+'</div><div class="gauge" id="gauge"><div class="call" id="call">Tap in the last 500 ms</div><div><span class="digits" id="digits">'+round.dur+'</span><span class="unit">ms</span></div><div class="meter"><b></b><i style="width:'+(50000/round.dur)+'%"></i><b class="remain" id="remain" style="transform:scaleX(0)"></b></div><div class="labels"><span class="green">Tap zone</span><span>'+hint+'</span></div></div></div>');
  entered=performance.now();start=entered+(run.attempt?745:1360);document.title=names[round.id]+' • FLINCH';
}
function launch(t){
  screen='flying';$('ready').remove();start=t;sound.start(round.id,round.dur);
}
function resolve(ms){
  if(screen!=='flying')return;
  res=run.resolve(ms);screen='response';at=performance.now();elapsed=round.dur-ms;
  sound.result(res.ok,ms,round.sign);
  let word=grade(ms),info=res.ok?'+'+fmt(res.earned)+' pts':ms>500?'Wait for green':'Tap before zero';
  if(res.retry)info+=' · '+run.hearts+(run.hearts===1?' life':' lives')+' left';
  if(run.mode==='duel'){
    let dif=run.total-points(ghost.results.slice(0,run.index));info+=' · '+(dif>0?'Ahead by '+dif:dif<0?'Behind by '+(-dif):'Tied');
  }else if(res.ok&&run.streak>1)info+=' · '+run.streak+' streak';
  $('field').classList.remove('go');$('value').textContent=fmt(run.total);$('gauge').remove();
  $('field').insertAdjacentHTML('beforeend','<div aria-live="polite" class="result"><strong class="'+(res.ok?'green':'coral')+'">'+word+'</strong><div class="display">'+(ms?ms+' ms':'0 ms')+'</div><div class="delta">'+info+'</div></div>');
}
function tap(t){
  if(screen!=='flying')return;
  let before=round.dur-(t-start);
  if(t<start)return;
  resolve(before<=0?0:Math.max(1,Math.round(before)));
}
function pause(){
  if(!['ready','flying','response'].includes(screen))return;
  pausedFrom=screen;sound.clear();
  sheet('paused','<div class="eyebrow">'+modes[run.mode]+'</div><h1>Paused</h1><p class="lead">'+(pausedFrom==='response'?'Your tap has been saved.':'This round will restart.')+'</p>'+btn('resume','Resume','major','play')+'<div class="row">'+btn('again','Restart','plain','rotate')+btn('home','Quit run')+'</div>','resume');
}
function resume(){if(pausedFrom==='response'&&run.done)finish();else next()}
function finish(){
  if(screen==='finish')return;
  run.persist(stats);save();sound.finish(run.won&&run.dodges>0);results();
}
function results(){
  let a=run.mode==='story',b=run.mode==='duel',s=run.mode==='endless',g=run.mode==='gauntlet',nextWorld=a&&run.won&&run.level<3;
  let best=run.results.filter(x=>score(x)),fast=best.length?Math.min(...best):0;
  let title=a?(run.won?nextWorld?'Arena clear':'Champion':'Out of lives'):b?(run.total>points(ghost.results)?'Duel won':run.total===points(ghost.results)?'Dead heat':'Rival wins'):s?'Run over':g?(run.won?'Unflinching':'Gauntlet ended'):run.dodges===5?'Clean sweep':run.dodges===0?'Try again':run.record?'New best':'Run complete';
  let body='<div class="eyebrow">'+(a?places[run.level]:modes[run.mode])+(a&&run.won?' &nbsp; '+stars(run.stars):'')+'</div><h2>'+title+'</h2><div class="big display '+(run.dodges?'green':'coral')+'">'+fmt(run.total)+'</div>';
  let row=(x,y)=>'<div><div class="micro">'+x+'</div><div class="title">'+y+'</div></div>';
  body+='<div class="statrow">'+row('Dodges',run.dodges+' / '+run.attempts.length)+row('Closest',fast?fast+' ms':'—')+row(b?'Rival':s||g?'Best':'Streak',b?fmt(points(ghost.results)):s||g?stats[run.mode]:run.bestStreak)+'</div>';
  if(!s&&!g){
    const mark=ms=>ms===0?'Impact':ms>500?'Early':ms+' ms';
    if(b)body+='<div class="summaryrow micro"><span>Round</span><b>You</b><b>Rival</b></div>';
    run.results.forEach((ms,i)=>{let id=run.list[i].id;body+='<div class="summaryrow"><img alt="" src="'+path(id)+'"><span>'+names[id]+'</span><b class="'+(score(ms)?ms<=100?'green':'':'coral')+'">'+mark(ms)+'</b><b class="vs">'+(b?mark(ghost.results[i]):'+'+fmt(score(ms)))+'</b></div>'})
  }
  if(a&&run.won)body+='<p class="hint green">'+(nextWorld?places[run.level+1]:'The 21-round gauntlet')+' unlocked</p>';
  else if(run.newBadges.length)body+='<p class="hint green">'+icon('medal')+' '+run.newBadges.join(' · ')+'</p>';
  else if(!run.dodges)body+='<p class="hint">Tap when the timer turns green, before it hits zero.</p>';
  challengeData=encode(run.list,run.results);
  body+='<div class="actions">'+(nextWorld?btn('world-'+(run.level+1),'Next arena','major','play'):a&&run.won?btn('gauntlet','Play gauntlet','major','flash'):btn('again',b?'Rematch':'Play again','major','rotate'))+(challengeData?btn('share','Challenge a friend','major alt','share'):'')+'<div class="row">'+btn('card','Score card','plain','image')+(a||g?btn('map','Arenas','plain','flag'):'')+btn('home','Home')+'</div></div>';
  sheet('finish',body,'home');
}
function share(){
  let link=offline?challengeData:location.origin+location.pathname+'?d='+challengeData;
  let head=offline?'Duel code':'Duel link';
  sheet('share','<div class="eyebrow">Beat '+fmt(run.total)+'</div><h1>'+head+'</h1><p class="lead">'+(offline?'Send a friend this code. They can paste it in Settings under Enter a duel code.':'Your friend gets the same five rounds, with your timing next to theirs.')+'</p><input id="link" aria-label="'+head+'" readonly value="'+link+'"><div class="actions">'+btn('copy','Copy '+(offline?'code':'link'),'major','copy')+(navigator.share?btn('native','Share challenge','major alt','share'):'')+btn('back','Back to results')+'</div>','back');
}
function enterCode(){
  sheet('code','<h1>Play a duel</h1><p class="lead">Paste a friend’s FLINCH code or link.</p><input type="text" autocomplete="off" maxlength="280" placeholder="Duel code" aria-label="Duel code" id="code"><div class="actions">'+btn('accept','Load duel','major','play')+'</div>','settings');
}
async function send(act){
  let l=$('link'),value=l.value;
  try{
    if(act==='native'){await navigator.share({title:'FLINCH',text:'I scored '+fmt(run.total)+' in FLINCH. Can you beat my five rounds? '+(offline?'Duel code '+value:''),...(offline?{}:{url:value})})}
    else{await navigator.clipboard.writeText(value);toast('Copied')}
  }catch(e){if(e.name==='AbortError')return;l.focus();l.select();try{if(document.execCommand('copy')){toast('Copied');return}}catch{}toast('Select the text to copy it')}
}
async function card(){
  let a=document.createElement('canvas');a.width=1080;a.height=1350;let c=a.getContext('2d');
  c.fillStyle='#020911';c.fillRect(0,0,1080,1350);c.drawImage(images.hero,-160,0,1400,933);
  let g=c.createLinearGradient(0,410,0,865);g.addColorStop(0,'#01081000');g.addColorStop(1,'#020911');c.fillStyle=g;c.fillRect(0,410,1080,540);
  c.drawImage(images.mark,147,564,786,146);
  function word(s,y,n,col='#fff'){c.fillStyle=col;c.font='italic 1000 '+n+'px Arial, sans-serif';c.textAlign='center';c.fillText(s,540,y,1010)}
  word(modes[run.mode].toUpperCase(),802,42);word(fmt(run.total)+' PTS',960,153,'#d2ff5e');
  let closest=run.results.filter(x=>score(x));word(run.dodges+' DODGES'+(closest.length?'   /   '+Math.min(...closest)+' MS TO SPARE':''),1040,47);
  if(run.results.length===5){run.list.forEach((item,i)=>{let x=170+i*185,im=images[item.id],k=138/Math.max(im.width,im.height);c.drawImage(im,x-im.width*k/2,1145-im.height*k/2,im.width*k,im.height*k)})}
  word('HOW CLOSE CAN YOU GET?',1300,47,'#ff653b');
  try{let l=document.createElement('a');l.download='FLINCH-'+run.total+'.png';l.href=a.toDataURL('image/png');l.click();toast('Score card created')}catch{toast('Image downloads are unavailable in this browser')}
}
const actions={home,settings,rush:()=>begin('rush'),stats:statsPage,map:campaign,code:enterCode,daily:()=>info('daily'),endless:()=>info('endless'),gauntlet:()=>info('gauntlet'),pause,resume,again:()=>begin(run.mode,run.level),back:results,share,copy:()=>send('copy'),native:()=>send('native'),card,
  audio(){stats.sound=!stats.sound;save();home();if(stats.sound)sound.click()},
  async full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();settings()}catch{toast('Full screen is unavailable here')}},
  accept(){let d=decode($('code').value.trim().split('?d=').at(-1));if(d){ghost=d;duel()}else toast('Please check the duel code')},
  reload(){location.reload()}
};
ui.addEventListener('click',ev=>{
  let b=ev.target.closest('[data-act]');if(!b||b.disabled)return;
  let a=b.dataset.act;if(a!=='audio'&&a!=='pause')sound.click();
  if(a.startsWith('opt-')){let k=a.slice(4);stats[k]=!stats[k];if(k==='sound'){sound.clear();sound.click()}save();settings()}
  else if(a.startsWith('start-'))begin(a.slice(6));
  else if(a.startsWith('world-'))begin('story',+a.slice(6));
  else actions[a]?.();
});
function eventTime(e){let now=performance.now();return e.timeStamp>0&&Math.abs(now-e.timeStamp)<250?Math.min(now,e.timeStamp):now}
ui.addEventListener('pointerdown',e=>{if(screen==='flying'&&e.isPrimary&&e.button===0&&!e.target.closest('button')){e.preventDefault();tap(eventTime(e))}});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.target.tagName==='INPUT'){if(e.code==='Enter'&&screen==='code')actions.accept();else if(e.key==='Escape')$('ui').querySelector('.exit button')?.click();return}
  if(e.code==='Escape'||e.code==='KeyP'){
    if(screen==='paused')resume();else if(['ready','flying','response'].includes(screen))pause();else if(e.code==='Escape')ui.querySelector('.exit button')?.click();return;
  }
  if(e.code==='Space'||e.code==='Enter'){
    if(screen==='flying'&&e.target.tagName!=='BUTTON'){e.preventDefault();tap(eventTime(e))}
    else if(e.target.tagName!=='BUTTON'){let b=ui.querySelector('.major');if(b){e.preventDefault();b.click()}}
  }
});
window.addEventListener('pointermove',e=>{pointerX=e.clientX/innerWidth-.5;pointerY=e.clientY/innerHeight-.5});
window.addEventListener('resize',resize);window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sound.clear()}});
bg.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});bg.addEventListener('webglcontextrestored',()=>{stage=new Stage(bg,topLayer,images);resize()});
function tick(t){
  requestAnimationFrame(tick);
  if(!stage||document.hidden||screen==='loading')return;
  const playing=['ready','flying','response'].includes(screen);
  if(!playing&&painted&&(!stats.shake||t-last<40))return;
  if(screen==='paused'&&painted)return;
  let gap=t-last;last=t;
  if(playing&&gap>29&&gap<130&&low<12&&++low===12)resize();
  let ms=round?.dur||2000,age=-1;
  if(screen==='ready'&&t>=start)launch(t);
  if(screen==='flying'){
    elapsed=t-start;ms=round.dur-elapsed;
    if(ms<=-40)resolve(0);
    else{
      $('digits').textContent=Math.max(0,Math.ceil(ms));$('remain').style.transform='scaleX('+Math.min(1,elapsed/round.dur)+')';
      $('call').textContent=ms<=500?'Tap now':ms<=1040?'Wait…':'Tap in the last 500 ms';$('field').classList.toggle('go',ms>0&&ms<=500);
    }
  }
  if(screen==='response'){
    ms=res.ms;age=Math.max(0,(t-at)/1000);
    if(age>(res.ok?1.16:1.42)){if(run.done)finish();else next();return}
  }
  px+=(pointerX-px)*.057;py+=(pointerY-py)*.057;
  let sceneTime=playing?(elapsed*.001+(age>0?age*.3:0)+round.id*1.17):t*.001;
  stage.render({home:!round,idle:!playing||screen==='ready',id:round?.id??0,time:sceneTime,sign:round?.sign??1,dur:round?.dur,ms,age,ok:res?.ok,calm:!stats.shake,cx:px,cy:py});
  painted=true;
}
function loadError(){
  sheet('error','<h2>Couldn’t load the arena</h2><p class="lead">Check your connection, then try again.</p>'+btn('reload','Retry','major','rotate'),'');
}
let loaded;
async function boot(){
  await read('hero');stage=new Stage(bg,topLayer,images);resize();requestAnimationFrame(tick);
  if(ghost)duel();else home();
  loaded=Promise.all(['mark',...worlds.slice(0,4),...Array.from({length:21},(_,i)=>i)].map(read)).then(()=>{filesReady=true});
  loaded.catch(()=>{});
}
boot().catch(loadError);
})();
