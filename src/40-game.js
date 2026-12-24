/* ---------- the game: seats, hands, turns ---------- */
const TW=[];
function tween(dur,fn,done,delay){TW.push({t:-(delay||0),dur,fn,done});}
function after(sec,fn){const id=G.id;tween(sec,()=>{},()=>{if(id===G.id)fn();});}
function tweensUpdate(dt){for(let i=TW.length-1;i>=0;i--){const w=TW[i];w.t+=dt;if(w.t<0)continue;const k=w.dur>0?Math.min(1,w.t/w.dur):1;w.fn(k);if(k>=1){const j=TW.indexOf(w);if(j>=0)TW.splice(j,1);if(w.done)w.done();}}}

const SLOT={S:0,N:PI,E:PI/2,W:-PI/2,SW:-.72,SE:.72,NE:PI-.72,NW:PI+.72};
const SEATING={side:[0,0,['SW','SE'],['SW','SE','N'],['SW','SE','NE','NW']],opp:[0,0,['S','N'],['S','N','E'],['S','N','E','W']]};
const seatPos=(a,r,side)=>new THREE.Vector3(Math.sin(a)*r+Math.cos(a)*side,0,Math.cos(a)*r-Math.sin(a)*side);
const PILE_X=1.25,DECK_X=-1.25;
const GG=new THREE.Group();scene.add(GG);
const G={on:false,demo:false,id:0,players:[],turn:-1,dir:1,deck:[],pile:[],pileData:[],cards:[],top:null,color:-1,phase:'idle',paused:false,idleT:0,clock:0,drew:null,canPlay:false,first:true,pileYaw:0,told:0,nope:0};
const gs=(n,a)=>{if(!G.demo)sfx(n,a);};
const say=(id,how)=>{if(!G.demo)VO.say(id,how);};
const fits=c=>RULES.fits(c.card,G.top,G.color);

function floatText(txt,x,y,z,cls){if(G.demo)return;const p=toScreen(x,y,z),e=document.createElement('div');e.className='ft '+(cls||'');e.textContent=txt;e.style.left=clamp(p.x,70,W-70)+'px';e.style.top=clamp(p.y,60,H-40)+'px';$('float').append(e);setTimeout(()=>e.remove(),1400);}
function badge(p){const b=p.badge.querySelector('b'),n=String(p.hand.length);if(b.textContent!==n){b.textContent=n;p.badge.classList.remove('pop');void p.badge.offsetWidth;p.badge.classList.add('pop');}p.badge.classList.toggle('one',p.hand.length===1);}

function camForGame(){const top=G.players.some(p=>p.human&&Math.cos(p.a)<-.2);CAM.gameE=(top?72:W>H?59:67)*DEG;CAM.gameD=fitCam(CAM.gameE);}
function camMode(title){if(title){CAM.te=38*DEG;CAM.td=CAM.gameD*.72;CAM.tty=.6;}else{CAM.te=CAM.gameE;CAM.td=CAM.gameD;CAM.tyaw=0;CAM.tty=0;}}

/* where every card of a hand lies: a fan along the table edge. Children see their cards, the computer's lie face down and small */
function layout(p){
  const n=p.hand.length,mine=G.players[G.turn]===p&&G.phase==='turn',R=p.human?4.72:5.5,step=p.human?Math.min(1.06/R,p.arc/Math.max(1,n-1)):Math.min(.085,.8/Math.max(1,n-1));
  p.hand.forEach((c,i)=>{const ok=p.human&&mine&&fits(c)&&(!G.drew||G.drew===c),up=ok&&SAVE.hint,ang=p.a+(i-(n-1)/2)*step,r=R-(up?.42:0);
    cardSet(c,Math.sin(ang)*r,.02+i*.013+(up?.12:0),Math.cos(ang)*r,ang,p.human?0:PI,p.human?1:.52);cardDim(c,p.human&&mine&&SAVE.hint&&!ok);});
}
function layoutAll(){for(const p of G.players)layout(p);}
function pileLayout(){G.pile.forEach((c,i)=>{c.ty=.03+i*.013;});}

function drawData(){
  if(!G.deck.length){if(G.pileData.length<2)return null;const top=G.pileData.pop();G.deck=RULES.shuffle(G.pileData);G.pileData=[top];
    while(G.pile.length>1){const c=G.pile.shift();GG.remove(c.g);G.cards.splice(G.cards.indexOf(c),1);}pileLayout();gs('deal');}
  return G.deck.pop();
}
function spawn(data){const c=makeCard(data);cardSet(c,DECK_X,DECK.n*.011+.05,0,0,PI,1);cardSnap(c);GG.add(c.g);G.cards.push(c);return c;}
function give(p){const d=drawData();if(!d)return null;const c=spawn(d);p.hand.push(c);p.hand.sort((a,b)=>RULES.order(a.card,b.card));DECK.set(G.deck.length);layout(p);badge(p);gs('draw');return c;}

function newGame(demo){
  G.id++;TW.length=0;G.demo=!!demo;G.paused=false;
  while(GG.children.length)GG.remove(GG.children[0]);$('seats').innerHTML='';$('float').innerHTML='';$('hand').hidden=true;$('pick').hidden=true;
  const seats=demo?[1,1,1,1]:SAVE.seats,list=[];
  seats.forEach((s,i)=>{if(s===2)list.push({mi:i,human:true});});seats.forEach((s,i)=>{if(s===1)list.push({mi:i,human:false});});
  const n=list.length,humans=list.filter(p=>p.human).length,lay=SEATING[(humans===1||(humans===2&&!SAVE.side))?'opp':'side'][n];
  list.forEach((p,k)=>{
    const a=SLOT[lay[k]],col=MONS[p.mi].c;
    Object.assign(p,{a,hand:[],actAt:0,pA:seatPos(a,7.6,0),bp:seatPos(a,7.8,2.1),flip:p.human&&Math.cos(a)<-.2});
    p.an=makeMonster(p.mi);p.an.g.position.copy(p.pA);p.an.g.rotation.y=a+PI;GG.add(p.an.g);
    p.badge=document.createElement('div');p.badge.className='badge';p.badge.style.setProperty('--c',col);p.badge.innerHTML='<img src="'+FACE_URL[p.mi]+'" alt=""><i></i><b>0</b>';$('seats').append(p.badge);
  });
  /* how much of the table edge a hand may take: up to the neighbour's */
  for(const p of list){let gap=PI*2;for(const q of list)if(q!==p){let d=Math.abs(p.a-q.a)%(PI*2);if(d>PI)d=PI*2-d;gap=Math.min(gap,d);}p.arc=Math.min(2.1,gap-.2);}
  /* play goes clockwise as seen from above */
  list.sort((p,q)=>((q.a+PI*2)%(PI*2))-((p.a+PI*2)%(PI*2)));
  const up=list.filter(p=>p.human&&Math.cos(p.a)<-.2).length,down=list.filter(p=>p.human&&Math.cos(p.a)>.2).length;G.pileYaw=up&&down?PI/2:up?PI:0;
  Object.assign(G,{players:list,on:true,phase:'deal',turn:-1,dir:1,deck:RULES.shuffle(RULES.deck(SAVE.level)),pile:[],pileData:[],cards:[],top:null,color:-1,clock:0,drew:null,canPlay:false,told:0,nope:0});
  RING.dir=1;RING.setColor(-1);DECK.set(G.deck.length);DECK.hot=false;$('seats').hidden=!!demo;
  const cnt=RULES.HAND[demo?0:SAVE.hand],gap=demo?.04:.1;let k=0;
  for(let r=0;r<cnt;r++)for(const p of list){after(.5+k*gap,()=>give(p));k++;}
  camForGame();camMode(demo);
  after(.5+k*gap+.35,()=>{ /* the first card in the middle is always a number */
    let i=G.deck.length-1;while(typeof G.deck[i].v!=='number')i--;const d=G.deck.splice(i,1)[0],c=spawn(d);G.pile.push(c);G.pileData.push(d);G.top=d;DECK.set(G.deck.length);
    cardSet(c,PILE_X,.03,0,G.pileYaw,0,1.12);gs('card');setColor(d.col);});
  after(.5+k*gap+1.1,()=>startTurn(Math.max(0,list.findIndex(p=>p.human))));
  if(!demo){MUS.want='game';if(G.first||SAVE.told<4){VO.say('r0',0);SAVE.told++;persist();}G.first=false;}
}

function setColor(i){G.color=i;RING.setColor(i);}
function startTurn(i){
  G.turn=i;G.phase='turn';G.idleT=0;G.drew=null;const p=G.players[i];
  G.players.forEach((q,j)=>{q.an.turn=j===i;q.badge.classList.toggle('turn',j===i);});
  G.canPlay=p.hand.some(fits);DECK.hot=p.human&&!G.canPlay;layoutAll();
  if(!p.human)p.actAt=G.clock+rnd(1,1.6)*(G.demo?.55:1);
  else if(!G.canPlay&&G.told<2&&!VO.busy()){G.told++;say('d0',0);}
}
function advance(skip){const n=G.players.length;startTurn(RULES.step(G.turn,G.dir,n,skip||1));}

/* nothing fits: take a card. If that one fits it may be played straight away, otherwise the next player is on */
function drawTurn(p){
  G.phase='busy';DECK.hot=false;const c=give(p);
  if(!c){after(.5,()=>advance(1));return;}
  after(.6,()=>{if(fits(c)){if(p.human){G.phase='turn';G.drew=c;G.canPlay=true;G.idleT=0;layout(p);}else after(.45,()=>play(p,c));}else after(.45,()=>advance(1));});
}
function play(p,c){
  G.phase='busy';DECK.hot=false;p.hand.splice(p.hand.indexOf(c),1);G.pile.push(c);G.pileData.push(c.card);G.top=c.card;cardDim(c,false);
  cardSet(c,PILE_X+rnd(-.07,.07),.03,rnd(-.07,.07),G.pileYaw+rnd(-.28,.28),0,1.12);
  while(G.pile.length>6){const o=G.pile.shift();GG.remove(o.g);G.cards.splice(G.cards.indexOf(o),1);}pileLayout();
  p.an.set('play');gs('card');layout(p);badge(p);
  after(.36,()=>{gs('land');gs('play',typeof c.card.v==='number'?c.card.v-1:6);burst(PILE_X,.4,0,c.card.col<4?COLS[c.card.col].c:'#ffffff',14,3.2,.4);resolve(p,c.card);});
}
function resolve(p,card){
  if(card.col===4){gs('wild');
    if(!p.hand.length){setColor(0);effects(p,card);}
    else{const wish=i=>{setColor(i);const c=G.pile[G.pile.length-1];if(c&&c.card===card)cardWish(c,i);say('c'+i,0);burst(PILE_X,.5,0,COLS[i].c,30,5,.5);effects(p,card);};
      if(p.human){say('a_w',0);openPicker(p,wish);}else after(.7,()=>wish(RULES.color(p.hand.map(c=>c.card))));}}
  else{setColor(card.col);effects(p,card);}
}
function effects(p,card){
  if(!p.hand.length){win(p);return;}
  const n=G.players.length,v=card.v;let skip=1,wait=.55,spoke=false;
  if(v==='r'){gs('action');if(n===2)skip=2;else{G.dir=-G.dir;RING.dir=G.dir;}floatText(T.turn,0,1.6,0,'big');say('a_r',0);spoke=true;wait=1.2;}
  else if(v==='s'||v==='d'){const q=G.players[RULES.step(G.turn,G.dir,n)];if(v==='s')skip=2;wait=1.3;gs(v==='s'?'skip':'action');spoke=true;
    if(v==='s'){q.an.set('zzz');floatText(T.skip,q.pA.x,2.8,q.pA.z,'bad');say('a_s',0);}
    else{q.an.set('sad');floatText(T.draw2,q.pA.x,2.8,q.pA.z,'bad');say('a_d',0);after(.3,()=>give(q));after(.62,()=>give(q));wait=1.5;}}
  if(p.hand.length===1){gs('last');floatText(T.last,p.pA.x,3.2,p.pA.z,'good');if(!spoke)say('l0',0);else say('l0',1);p.an.set('cheer');wait=Math.max(wait,1);}
  after(wait,()=>advance(skip));
}
function win(p){
  G.phase='end';G.turn=-1;G.players.forEach(q=>{q.an.turn=false;q.badge.classList.remove('turn');});layoutAll();
  p.an.set('cheer');after(1.6,()=>p.an.set('cheer'));burst(p.pA.x,2.4,p.pA.z,MONS[p.mi].c,50,7,.6);burst(PILE_X,1,0,'#ffe08a',40,6,.6);
  if(G.demo){after(3.5,()=>newGame(true));return;}
  sfx('fanfare');VO.say('w'+p.mi,0);MUS.want='title';after(2.4,()=>showResult(p));
}

/* a rainbow card was played by a child: four big buttons to choose the colour */
let pickCb=null;
function openPicker(p,cb){G.phase='choose';pickCb=cb;const b=$('pick');b.hidden=false;b.style.transform='rotate('+(p.flip?180:0)+'deg)';b.classList.remove('in');void b.offsetWidth;b.classList.add('in');}
function pickColor(i){if(G.phase!=='choose'||!pickCb)return;$('pick').hidden=true;const cb=pickCb;pickCb=null;G.phase='busy';sfx('seat',i%3);cb(i);}

function gameUpdate(dt,T){
  RING.update(dt);DECK.update(dt,T);
  for(const p of G.players)p.an.update(dt,T);
  for(const c of G.cards)cardUpdate(c,dt);
  if(!G.on||G.paused)return;
  G.clock+=dt;tweensUpdate(dt);
  if(G.phase!=='turn')return;
  const p=G.players[G.turn];if(!p)return;
  if(!p.human){if(G.clock>=p.actAt){const d=RULES.choose(p.hand.map(c=>c.card),G.top,G.color,G.demo?1:SAVE.cpu,G.players[RULES.step(G.turn,G.dir,G.players.length)].hand.length),c=d&&p.hand.find(o=>o.card===d);if(c)play(p,c);else drawTurn(p);}}
  else{G.idleT+=dt;if(G.idleT>12){G.idleT=-10;if(!VO.busy())say(G.canPlay?'u'+p.mi:'d0',0);}}
}
/* the things that live on top of the picture: card-count badges and the pointing hand */
function overlayUpdate(T){
  for(const p of G.players){const s=toScreen(p.bp.x,.4,p.bp.z);if(!p.bw){p.bw=p.badge.offsetWidth/2+6;p.bh=p.badge.offsetHeight/2+6;}
    const x=clamp(s.x,p.bw,W-p.bw),y=clamp(s.y,p.bh,H-p.bh);p.badge.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) rotate('+(p.flip?180:0)+'deg)';}
  const cur=G.players[G.turn],h=$('hand'),show=!!cur&&cur.human&&G.on&&!G.demo&&!G.paused&&G.phase==='turn'&&G.idleT>3.5;
  if(show){let s;if(G.canPlay){const c=cur.hand.find(o=>fits(o)&&(!G.drew||G.drew===o));s=c?toScreen(c.x,.6,c.z):null;}else s=toScreen(DECK_X,.8,0);
    if(s){const b=Math.sin(T*5)*8;h.style.transform='translate(-50%,-50%) translate('+s.x.toFixed(1)+'px,'+(s.y+(cur.flip?-b-30:b+30)).toFixed(1)+'px) rotate('+(cur.flip?180:0)+'deg)';}}
  h.hidden=!show;
}
/* a finger went down at x,y */
function tapAt(x,y){
  if(!G.on||G.demo||G.paused||G.phase==='end'||G.phase==='deal')return;
  const cur=G.players[G.turn],list=[];for(const p of G.players)if(p.human)for(const c of p.hand)list.push(c.face);
  const c=pickAt(x,y,list);
  if(c){const p=G.players.find(q=>q.hand.includes(c));
    if(p!==cur||G.phase!=='turn'){if(G.phase==='turn')sfx('no');return;}
    if(fits(c)&&(!G.drew||G.drew===c)){play(p,c);return;}
    sfx('no');c.x+=rnd(-.12,.12);c.yaw+=.2;floatText(T.nope,c.x,1,c.z,'bad');if(++G.nope%3===1&&!VO.busy())say('n0',0);return;}
  /* the pile to draw from: a generous circle around it */
  const d=toScreen(DECK_X,.3,0),e=toScreen(DECK_X+1.5,.3,0),r=Math.max(40,Math.hypot(e.x-d.x,e.y-d.y));
  if(Math.hypot(x-d.x,y-d.y)<r&&cur&&cur.human&&G.phase==='turn'){if(G.canPlay){sfx('no');for(const o of cur.hand)if(fits(o))o.y+=.5;}else drawTurn(cur);}
}
