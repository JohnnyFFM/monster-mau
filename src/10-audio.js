/* ---------- sound: everything is synthesised, only the spoken lines are files ---------- */
let AC=null,master=null,sBus=null,mBus=null,vBus=null,noiseBuf=null,MUTE=false;
function initAudio(){
  if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return;}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)(ANDROID?{latencyHint:.08}:undefined);   // Android: a larger buffer against crackling
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.connect(AC.destination);
    master=AC.createGain();master.gain.value=.9;master.connect(comp);
    sBus=AC.createGain();sBus.gain.value=1;sBus.connect(master);
    mBus=AC.createGain();mBus.gain.value=.4;mBus.connect(master);
    vBus=AC.createGain();vBus.gain.value=1.5;vBus.connect(master);
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    if(AC.state!=='running')AC.resume().catch(()=>{});
  }catch(e){AC=null;}
}
function tone(f,d,type,vol,when,f2,bus){
  if(!AC)return;const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.2,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(bus||sBus);o.start(t);o.stop(t+d+.02);
}
function noise(d,vol,freq,q,when,type,f2,bus){
  if(!AC)return;const t=AC.currentTime+(when||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;s.loop=true;f.type=type||'bandpass';f.frequency.setValueAtTime(freq||1000,t);if(f2)f.frequency.exponentialRampToValueAtTime(f2,t+d);f.Q.value=q||1;
  g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(f);f.connect(g);g.connect(bus||sBus);s.start(t,Math.random()*.5);s.stop(t+d+.02);
}
const SFX={
  card(){noise(.11,.1,1500,1.1,0,'bandpass',3400);tone(520,.05,'triangle',.05,.07);},
  draw(){noise(.14,.08,2400,1.2,0,'bandpass',900);},
  land(){tone(210,.07,'sine',.18,0,130);noise(.04,.06,2600,1.5,0,'bandpass');},
  play(n){const f=440*Math.pow(2,[0,2,4,7,9,12,14][Math.min(n||0,6)]/12);tone(f,.14,'triangle',.2);tone(f*2,.16,'sine',.07,.04);},
  action(){[392,523,659,880].forEach((f,i)=>tone(f,.16,'square',.07,i*.06));tone(1175,.3,'triangle',.14,.24);},
  wild(){for(let i=0;i<8;i++)tone(523*Math.pow(2,i*2/12),.14,'triangle',.11,i*.05);noise(.5,.04,8000,1,.1,'highpass');},
  skip(){tone(500,.35,'sine',.16,0,220);tone(420,.4,'sine',.12,.18,180);},
  last(){[784,988,1175].forEach((f,i)=>tone(f,.18,'triangle',.2,i*.09));tone(1568,.5,'triangle',.2,.27);},
  bonk(){tone(230,.22,'triangle',.3,0,120);tone(160,.3,'sine',.25,.02,70);noise(.1,.08,500,1,0,'lowpass');},
  lose(){[392,330,262].forEach((f,i)=>tone(f,.3,'triangle',.18,i*.16,f*.94));},
  ui(){tone(880,.07,'triangle',.14);},
  seat(n){tone([523,659,784][n||0],.12,'triangle',.18);},
  no(){tone(300,.08,'square',.05);tone(250,.1,'square',.05,.09);},
  deal(){noise(.07,.06,1800,1.5,0,'bandpass',3000);},
  fanfare(){[523,523,523,659,784,659,784,1047].forEach((f,i)=>tone(f,i===7?.9:.2,'triangle',.2,[0,.15,.3,.45,.6,.82,.97,1.12][i]));[523,659,784].forEach(f=>tone(f*2,1,'sine',.08,1.12));noise(.7,.05,8000,1,1.1,'highpass');},
  star(i){tone(880*Math.pow(2,(i||0)*4/12),.4,'triangle',.2);noise(.25,.04,9000,1,0,'highpass');},
  pop(){tone(700,.08,'sine',.2,0,1400);}
};
function sfx(n,a){if(MUTE||!AC||!SAVE.sound||AC.state!=='running')return;try{SFX[n](a);}catch(e){}}

/* ---------- music: two small tunes of our own on a step sequencer ---------- */
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>{const m=s.match(/^([A-G])(#?)(\d)$/);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]?1:0);};
const mf=m=>440*Math.pow(2,(m-69)/12);
function track(e,bar,mel,roots,style,up){
  const ev=[];let st=0;for(const w of mel.trim().split(/[\s|]+/)){const [n,l]=w.split(':');if(n!=='R')ev[st]=[midi(n)+(up||0),+l];st+=+l;}
  return {e,bar,ev,len:st,roots:roots.trim().split(/\s+/).map(r=>midi(r+'2')),style};
}
const TRACKS={
  game:track(.23,8,
    'G3:2 C4:2 E4:2 C4:2 | D4:2 G4:2 E4:4 | F4:2 E4:2 D4:2 C4:2 | D4:3 E4:1 D4:4 | G3:2 C4:2 E4:2 G4:2 | A4:2 G4:2 E4:4 | F4:2 A4:2 G4:2 D4:2 | C4:6 R:2 | '+
    'A4:2 A4:1 G4:1 F4:2 A4:2 | G4:2 G4:1 F4:1 E4:2 G4:2 | F4:2 F4:1 E4:1 D4:2 F4:2 | E4:4 G4:4 | A4:2 A4:1 G4:1 F4:2 A4:2 | G4:2 E4:2 C4:2 E4:2 | D4:2 F4:2 E4:2 D4:2 | C4:6 R:2',
    'C G F G C C F C F C G C F C G C','game',5),
  title:track(.3,8,
    'C4:2 G4:2 E4:2 G4:2 | A4:3 G4:1 E4:4 | D4:2 A4:2 F4:2 A4:2 | G4:3 F4:1 D4:4 | E4:2 G4:2 C5:2 G4:2 | A4:2 F4:2 D4:2 F4:2 | G4:2 E4:2 D4:2 B3:2 | C4:6 R:2',
    'C C F G C F G C','title',5)
};
const MUS={name:'',step:0,next:0,want:'title',fast:1,duck:1,soft:1};
function bell(m,t,d,v){const f=mf(m),o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),dd=Math.max(.35,d*1.15);
  o.type='triangle';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;const g2=AC.createGain();g2.gain.value=.18;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dd);
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(mBus);o.start(t);o2.start(t);o.stop(t+dd+.02);o2.stop(t+dd+.02);}
function pad(root,t,d,v){for(const k of [12,16,19]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=mf(root+12+k);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.12);g.gain.setValueAtTime(v,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(mBus);o.start(t);o.stop(t+d+.02);}}
function bassN(m,t,d,v){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=mf(m);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(mBus);o.start(t);o.stop(t+d+.02);}
function music(){
  if(!AC||AC.state!=='running')return;
  const now=AC.currentTime;
  mBus.gain.setTargetAtTime((SAVE.music?.4:0)*MUS.duck*MUS.soft,now,.15);
  if(MUS.want!==MUS.name){MUS.name=MUS.want;MUS.step=0;MUS.next=now+.15;}
  const tr=TRACKS[MUS.name];if(!tr)return;
  if(MUS.next<now)MUS.next=now+.05;
  while(MUS.next<now+.3){
    const s=MUS.step%tr.len,e=tr.e/MUS.fast,t=MUS.next,inBar=s%tr.bar,root=tr.roots[(s/tr.bar|0)%tr.roots.length];
    if(SAVE.music){
      const n=tr.ev[s];if(n)bell(n[0],t,n[1]*e,.2);
      if(inBar===0)pad(root,t,tr.bar*e,.024);
      if(inBar%4===0)bassN(root+(inBar===4?7:0),t,e*1.8,.2);else if(inBar%4===2)bassN(root+12,t,e*.9,.08);
      if(tr.style==='game'){if(inBar%2===1)noise(.04,.02,7800,3,t-now,'highpass',0,mBus);if(inBar%4===2)noise(.06,.03,2400,1,t-now,'bandpass',0,mBus);}
    }
    MUS.next+=e;MUS.step++;
  }
}

/* ---------- voice: one small mp3 per line (voice/<lang>/<id>.mp3) ---------- */
const VO={cur:null,q:[],n:0,cache:{},kept:false,
  load(id){const c=VO.cache;if(!c[id])c[id]=fetch('voice/'+LANG+'/'+id+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(b=>new Promise((res,rej)=>AC.decodeAudioData(b,res,rej))).catch(()=>{delete c[id];return null;});return c[id];},
  duck(){MUS.duck=VO.n>0?.38:1;},
  /* how: 0 replaces what is being said, 1 waits its turn, 2 speaks on top (short shouts) */
  say(id,how){
    if(MUTE||!SAVE.voice||!AC||!VT[id])return;
    if(how===1&&VO.cur){VO.q.push(id);return;}
    if(!how)VO.stop();
    const me={};if(how!==2)VO.cur=me;
    const next=()=>{if(VO.cur===me){VO.cur=null;if(VO.q.length)VO.say(VO.q.shift(),1);}};
    VO.load(id).then(buf=>{
      if(how!==2&&VO.cur!==me)return;
      if(!buf||!SAVE.voice){next();return;}
      const src=AC.createBufferSource();src.buffer=buf;src.connect(vBus);src.start();VO.n++;VO.duck();
      if(how!==2)me.src=src;
      src.onended=()=>{VO.n=Math.max(0,VO.n-1);VO.duck();next();};
    });
  },
  busy(){return !!VO.cur;},
  stop(){VO.q.length=0;const c=VO.cur;VO.cur=null;if(c&&c.src){try{c.src.onended=null;c.src.stop();}catch(e){}VO.n=Math.max(0,VO.n-1);}VO.duck();},
  pre(ids){if(SAVE.voice&&AC)for(const i of ids)VO.load(i);},
  /* saves every line of this language for offline play, one after the other in the background */
  keep(){if(!SAVE.voice||VO.kept||!window.caches||navigator.onLine===false||location.protocol==='file:')return;VO.kept=true;
    (async()=>{let c;try{c=await caches.open('monstermau-assets');}catch(e){VO.kept=false;return;}
      for(const id in VT){const u='voice/'+LANG+'/'+id+'.mp3';try{if(await c.match(u))continue;const r=await fetch(u);if(r.ok)await c.put(u,r);}catch(e){VO.kept=false;}}})();}
};
setTimeout(()=>VO.keep(),6000);window.addEventListener('online',()=>VO.keep());
