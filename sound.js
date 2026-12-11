(()=>{
// No remote samples. Timing follows AudioContext, including pre-scheduled final ticks.
class Score {
  constructor(opts){this.opts=opts;this.current=[]}
  wake(){
    if(!this.opts.sound)return;
    try{
      if(!this.a){
        let a=this.a=new (window.AudioContext||window.webkitAudioContext)();
        this.out=a.createGain();this.out.gain.value=.6;
        let comp=a.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;this.out.connect(comp);comp.connect(a.destination);
        this.buf=a.createBuffer(1,Math.floor(a.sampleRate*3.5),a.sampleRate);let d=this.buf.getChannelData(0);
        for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      }
      if(this.a.state==='suspended')this.a.resume().catch(()=>{});
    }catch(e){this.a=null}
  }
  clear(){
    if(!this.a)return;let t=this.a.currentTime;
    for(let [n,g] of this.current){try{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.012);n.stop(t+.044)}catch{}}
    this.current=[];
  }
  tone(f,end,time,len,vol,type='sine',attack=.01,pan=0){
    let a=this.a;if(!a||!this.opts.sound)return;
    let t=a.currentTime+time,g=a.createGain(),n=type==='wind'?a.createBufferSource():a.createOscillator(),src=n;
    if(type==='wind'){
      let b=a.createBiquadFilter();b.type='bandpass';b.Q.value=.93;
      n.buffer=this.buf;n.loop=true;n.connect(b);src=b;
    }else n.type=type;
    src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(end,t+len);
    if(pan&&a.createStereoPanner){
      let p=a.createStereoPanner();p.pan.setValueAtTime(-pan,t);p.pan.linearRampToValueAtTime(pan,t+len);src.connect(p);src=p;
    }
    src.connect(g);g.connect(this.out);g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+Math.min(attack,len*.93));g.gain.exponentialRampToValueAtTime(.0001,t+len);
    n.start(t);n.stop(t+len+.015);this.current.push([n,g]);
  }
  click(){this.wake();this.tone(560,820,0,.075,.074);this.tone(120,72,0,.095,.17)}
  start(id,duration){
    this.clear();this.wake();
    let t=duration/1000,a=FX.arena(id),n=this.tone.bind(this),root=[110,82.41,65.406,98][a];
    n(188,44,0,.35,.4);n(750,145,0,.43,.33,'wind');
    if(this.opts.music){
      let chords=[[1,1.5,2,2.52],[1,1.189,1.5,2],[1,1.5,2.24,2.67],[1,1.33,1.5,2.37]][a];
      chords.forEach((x,i)=>n(root*x,root*x*(i%2?1.008:.996),0,t+.45,.059,'triangle',.32));
      for(let i=0;i*.222<t;i++){
        let f=chords[(i+id)%4]*root*2;n(f,f,i*.222,.315,.07);
        if(i%2===0)n(139,36,i*.222,.25,.31);
        else n(7400,4100,i*.222,.058,.052,'wind');
      }
    }
    n(90,1450,.03,t+.08,.56,'wind',t*.97);
    if(a===0){n(1500,590,0,t,.25,'wind',.12);n(280,1340,.08,t,.1,'sine',t*.93)}
    if(a===1){n(39,128,0,t+.09,.135,'sawtooth',t*.9);n(76,276,0,t,.21,'triangle',t*.99);n(44,183,.1,t,.13,'sawtooth',t*.95);n(2600,4200,0,t,.084,'wind',.22)}
    if(a===2){
      n(340,84,0,t,.87,'wind',.5);n(406,314,.1,.97,.097);n(300,183,.35,1,.085);
      for(let i=0;i<14;i++)n(460+i*18,1300+i*22,Math.random()*t,.115,.04,'sine',.043,Math.random()-.5);
    }
    if(a===3){n(41,95,0,t,.25,'triangle',.52);n(64,630,0,t,.084,'triangle',t);n(760,180,0,t,.13,'sine',.16)}
    if(id===19){for(let x of [.07,.31]){n(560,311,x,.2,.1,'sawtooth',.055);n(1160,623,x,.213,.09,'triangle',.041)}}
    for(let x of [.75,.5,.25])if(t>x)n(x===.5?1000:685,550,t-x,.076,.132);
  }
  result(ok,ms,sign){
    this.clear();let n=this.tone.bind(this);
    if(ok){
      n(2400,130,.005,.51,.73,'wind',.12,sign);n(132,42,.01,.44,.6,'sine',.066);
      (ms<=100?[659,988,1319,1976]:[494,740,988]).forEach((x,i)=>n(x,x,.066*i+.087,.51,.127));
    }else if(ms===0){
      n(154,24,0,.83,.97);n(1430,65,0,.91,1,'wind');n(70,27,0,.65,.4,'triangle');
      for(let i=0;i<15;i++)n(1800+Math.random()*5300,640+i*140,Math.random()*.23,.34,.18,'wind',.001,Math.random()-.5);
    }else {n(195,75,0,.35,.21,'triangle');n(149,71,.13,.24,.26)}
    if(this.opts.vibrate&&navigator.vibrate)try{navigator.vibrate(ok?13:33)}catch{}
  }
  finish(win){
    this.clear();let ns=win?[330,494,659,831,988,1318]:[294,220,147];
    ns.forEach((x,i)=>{this.tone(x,x,.074*i,.93,.152);this.tone(x*.5,x*.502,.076*i,.77,.082,'triangle')});
  }
}
globalThis.FlinchAudio=Score;
})();
