/* ---------- screens, input, start ---------- */
let mode='splash',TT=0,lastT=performance.now();
const SCREENS=['title','setup','result','pause','settings'];
function show(name){for(const s of SCREENS)$(s).hidden=s!==name;$('hPause').hidden=!(name===null&&mode==='play');}
function logoInto(el,text,gold){el.innerHTML='';text.split('').forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch===' '?' ':ch;s.style.animationDelay=(i*.07)+'s';if(i>=gold)s.className='g';el.append(s);});}
const click=(id,fn)=>$(id).addEventListener('click',()=>{initAudio();sfx('ui');fn();});

function toTitle(){
  mode='title';MUS.want='title';MUS.soft=1;VO.stop();newGame(true);show('title');logoInto($('tLogo'),'Monster Mau',8);
  $('tSub').textContent=T.sub;$('tPlay').textContent='▶ '+T.play;$('tSet').setAttribute('aria-label',T.hold);$('tVer').textContent='v'+VERSION+(BUILT?'  ·  '+BUILT:'');
}
function openSetup(){
  mode='setup';show('setup');$('uH').textContent=T.who;$('uBack').textContent=T.back;$('uGo').textContent='▶ '+T.go;
  const box=$('uSeats');box.innerHTML='';
  MONS.forEach((a,i)=>{const b=document.createElement('button');b.className='seat';b.style.setProperty('--c',a.c);
    const up=()=>{const s=SAVE.seats[i];b.classList.toggle('on',s>0);b.innerHTML='<img class="e" src="'+FACE_URL[i]+'" alt=""><span class="st">'+(s===2?'🧒':s===1?'🤖':'💤')+'</span>'+T.names[i];};
    b.addEventListener('click',()=>{initAudio();SAVE.seats[i]=[2,0,1][SAVE.seats[i]];persist();up();sfx('seat',SAVE.seats[i]);});up();box.append(b);});
  const ms=$('uModes');ms.innerHTML='';
  const k=(i,t)=>'<i style="--k:'+(i<4?COLS[i].c:'#5a3fb0')+'">'+t+'</i>';
  [k(0,3)+k(1,5)+k(2,1)+k(4,'★'),k(0,3)+k(1,'+2')+k(2,'z')+k(3,'↻')+k(4,'★')].forEach((m,i)=>{const b=document.createElement('button');b.className='mode'+(SAVE.level===i?' on':'');b.innerHTML='<span class="pic">'+m+'</span>'+T.levels[i];
    b.addEventListener('click',()=>{initAudio();SAVE.level=i;persist();sfx('seat',i+1);for(const c of ms.children)c.classList.toggle('on',c===b);});ms.append(b);});
  VO.say('s0',0);
}
function startGame(){
  if(SAVE.seats.filter(s=>s>0).length<2){sfx('no');const p=$('uSeats');p.classList.remove('shake');void p.offsetWidth;p.classList.add('shake');$('uH').textContent=T.need2;return;}
  mode='play';MUS.soft=.6;show(null);newGame(false);
}
function showResult(win){
  mode='result';show('result');$('rFace').innerHTML='<img src="'+FACE_URL[win.mi]+'" alt=""> 🏆';$('rH').textContent=T.names[win.mi]+' '+T.wins;
  const rows=$('rRows');rows.innerHTML='';
  G.players.slice().sort((a,b)=>a.hand.length-b.hand.length).forEach((p,i)=>{const r=document.createElement('div');r.className='rrow'+(p===win?' win':'');r.style.animationDelay=(.25+i*.18)+'s';
    r.innerHTML='<img class="e" src="'+FACE_URL[p.mi]+'" alt=""><span class="n">'+T.names[p.mi]+'</span><span class="s">'+p.hand.length+' <i></i></span>';rows.append(r);setTimeout(()=>{if(mode==='result')sfx('star',2-Math.min(2,i));},250+i*180);});
  $('rAgain').textContent='▶ '+T.again;$('rMenu').textContent=T.menu;
}
function pause(){if(mode!=='play'||!G.on)return;G.paused=true;mode='pause';show('pause');$('pH').textContent=T.paused;$('pResume').textContent='▶ '+T.resume;$('pQuit').textContent=T.quit;$('pVer').textContent='v'+VERSION;if(AC)AC.suspend();}
function resume(){if(AC)AC.resume();G.paused=false;mode='play';show(null);}
function openSettings(){
  show('settings');$('sH').textContent=T.settings;$('sBack').textContent=T.back;$('sVer').textContent='Monster Mau v'+VERSION+(BUILT?' · '+BUILT:'');const l=$('sList');l.innerHTML='';
  const row=(label,get,flip)=>{const r=document.createElement('div');r.className='srow';const s=document.createElement('span');s.textContent=label;const b=document.createElement('button');const up=()=>{const v=get();b.textContent=v===true?T.on:v===false?T.off:v;b.className=v===false?'off':'';};b.addEventListener('click',()=>{initAudio();flip();persist();up();sfx('ui');});up();r.append(s,b);l.append(r);};
  row(T.hand,()=>T.hands[SAVE.hand],()=>{SAVE.hand=(SAVE.hand+1)%2;});
  row(T.cpu,()=>T.cpus[SAVE.cpu],()=>{SAVE.cpu=(SAVE.cpu+1)%2;});
  row(T.seat,()=>T.seats[SAVE.side?0:1],()=>{SAVE.side=!SAVE.side;});
  row(T.hint,()=>SAVE.hint,()=>{SAVE.hint=!SAVE.hint;});
  row(T.sound,()=>SAVE.sound,()=>{SAVE.sound=!SAVE.sound;});
  row(T.music,()=>SAVE.music,()=>{SAVE.music=!SAVE.music;});
  row(T.voice,()=>SAVE.voice,()=>{SAVE.voice=!SAVE.voice;if(!SAVE.voice)VO.stop();else VO.keep();});
  row(T.lang,()=>LANG==='de'?'Deutsch':'English',()=>{SAVE.lang=LANG==='de'?'en':'de';persist();location.reload();});
}
click('tPlay',openSetup);
/* the settings are for parents: only holding the gear for three seconds opens them, a tap does nothing */
{const b=$('tSet');let t=0;const off=()=>{clearTimeout(t);t=0;b.classList.remove('on');};
  b.addEventListener('pointerdown',()=>{off();b.classList.add('on');t=setTimeout(()=>{off();if(mode==='title'){sfx('ui');openSettings();}},3000);});
  for(const e of ['pointerup','pointercancel','pointerleave'])b.addEventListener(e,off);}
click('uBack',()=>{VO.stop();mode='title';show('title');});
$('uGo').addEventListener('click',()=>{initAudio();sfx('ui');VO.stop();startGame();});
click('rAgain',()=>{VO.stop();startGame();});click('rMenu',toTitle);
$('hPause').addEventListener('click',e=>{e.stopPropagation();initAudio();pause();});
$('pResume').addEventListener('click',()=>{resume();sfx('ui');});
$('pQuit').addEventListener('click',()=>{if(AC)AC.resume();sfx('ui');toTitle();});
$('sBack').addEventListener('click',()=>{sfx('ui');show('title');});

/* ---------- input: every finger counts on its own, so two children can tap at the same moment ---------- */
window.addEventListener('pointerdown',e=>{initAudio();if(mode==='play'&&e.target===cv)tapAt(e.clientX,e.clientY);});
for(const b of $('pick').children){const i=+b.dataset.c;b.style.setProperty('--k',COLS[i].c);const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#fff';sign(x,COLS[i].s,48,48,36);b.append(c);
  b.addEventListener('pointerdown',e=>{e.stopPropagation();initAudio();pickColor(i);});}
window.addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();if(k==='escape'||k==='p'){if(mode==='play')pause();else if(mode==='pause')resume();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause();else if(AC)AC.suspend();}else if(AC&&mode!=='pause')AC.resume();});
function onResize(){camForGame();camMode(G.demo);CAM.snap=true;}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,250));
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- the loop ---------- */
let pollen=0;
function frame(now){
  requestAnimationFrame(frame);const raw=(now-lastT)/1000;lastT=now;if(document.hidden)return;const dt=Math.min(.05,raw);TT+=dt;QUAL.feed(Math.min(.1,raw));
  music();
  if(G.demo&&!ICON)CAM.tyaw=Math.sin(TT*.17)*.6;
  gameUpdate(dt,TT);if(ICON){placeCam(36*DEG,0,location.hash==='#iconm'?14.5:11.3,1);cam.updateMatrixWorld();}else{camUpdate(dt);overlayUpdate(TT);}
  pollen-=dt;if(pollen<0){pollen=.1;const a=rnd(PI*2),r=rnd(7,16);SPK.emit(Math.sin(a)*r,rnd(-.6,3),Math.cos(a)*r,rnd(-.25,.25),rnd(.1,.5),rnd(-.25,.25),rnd(2,3.5),rnd(.14,.3),_c.set(pick([0x8ae8ff,0xffe08a,0xff9ae0,0xb8ff8a])),0);}
  SPK.update(dt);PUF.update(dt);
  renderer.render(scene,cam);
}

/* ---------- start ---------- */
const ICON=/^#icon/.test(location.hash);
{let q=0;try{q=+localStorage.getItem('mauQ')||0;}catch(e){}QUAL.lv=clamp(q,0,3);QUAL.dpr=[2,1.5,1.15,1][QUAL.lv];renderer.shadowMap.enabled=sun.castShadow=QUAL.lv<3;}
resize();
if(ICON){ /* the app icon is a picture of the game itself: index.html#icon (and #iconm with more room around it for the maskable one) */
  document.body.classList.add('icon');DECK.g.visible=false;RING.m.visible=false;
  const mo=makeMonster(3);mo.g.position.set(0,1,-1.6);mo.g.scale.setScalar(1.35);GG.add(mo.g);G.players=[{an:mo,hand:[]}];
  [[0,5],[1,'d'],[4,'w'],[2,3],[3,7]].forEach((q,i)=>{const c=makeCard({id:i,col:q[0],v:q[1]}),a=(i-2)*.3;cardSet(c,Math.sin(a)*3.1,.05+i*.02,3.75-Math.cos(a)*3.1,a,0,1.25);cardSnap(c);GG.add(c.g);G.cards.push(c);});
  requestAnimationFrame(frame);
}else{
  newGame(true);camUpdate(0);requestAnimationFrame(frame);
  $('spSub').textContent=T.presentsBy;
  const sp=$('splash');let done=false;
  const fin=()=>{if(done)return;done=true;initAudio();VO.pre(['t0','s0']);sp.classList.add('out');setTimeout(()=>{sp.hidden=true;},950);
    if(location.hash==='#play'){mode='play';MUS.soft=.6;show(null);newGame(false);}else{toTitle();setTimeout(()=>{if(mode==='title')VO.say('t0',0);},600);}};
  sp.addEventListener('click',fin);window.addEventListener('keydown',fin,{once:true});
  /* where the browser lets sound start without a tap (the installed app on Android), the logo blends straight into the game */
  setTimeout(()=>{if(done)return;let pr=null;try{pr=new (window.AudioContext||window.webkitAudioContext)();if(pr.state!=='running')pr.resume().catch(()=>{});}catch(e){return;}
    const t0=performance.now(),end=()=>{try{pr.close();}catch(e){}},chk=()=>{if(done){end();return;}if(pr.state==='running'&&!document.hidden){end();sp.classList.add('auto');setTimeout(fin,Math.max(0,2400-performance.now()));}else if(performance.now()-t0<1200)setTimeout(chk,100);else end();};chk();},300);
}
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});
