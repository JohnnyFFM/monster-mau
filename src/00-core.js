'use strict';
const VERSION='0.1.5',BUILT='2026-12-25 10:31 UTC';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const back=t=>{t=clamp(t,0,1);const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const easeOut=t=>1-Math.pow(1-clamp(t,0,1),3),easeIO=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const ANDROID=/Android/i.test(navigator.userAgent);

/* ---------- saved state ----------
   seats: one entry per monster, 0 not playing, 1 computer, 2 child. level 0 numbers and rainbows only, 1 with the action cards.
   hand 0|1: five or seven cards to start. cpu 0|1: the computer plays any card that fits, or thinks a little.
   side: two children sit next to each other (true) or across the table (false). hint: cards that fit stand out. */
const SAVE=(()=>{let s={};try{s=JSON.parse(localStorage.getItem('monsterMau1')||'{}')||{};}catch(e){}
  return Object.assign({seats:[2,1,0,0],level:1,hand:0,cpu:0,side:true,hint:true,sound:true,music:true,voice:true,lang:'',told:0},s);})();
const persist=()=>{try{localStorage.setItem('monsterMau1',JSON.stringify(SAVE));}catch(e){}};
const LANG=(()=>{const q=(location.search.match(/[?&]lang=([a-z]{2})/)||[])[1];
  for(const l of [q,SAVE.lang].concat(navigator.languages||[navigator.language||'en'])){const c=String(l||'').slice(0,2).toLowerCase();if(c==='en'||c==='de')return c;}return 'en';})();

const MONS=[{k:'zottel',c:'#ff8a2e',d:'#c95f10'},{k:'glubschi',c:'#19b8b0',d:'#0e8780'},{k:'knuff',c:'#9a6cf5',d:'#6a40c4'},{k:'flausch',c:'#a5d62e',d:'#739c12'}];
/* the four card colours; every colour has its own sign, so they can be told apart without seeing colour */
const COLS=[{c:'#f0468a',d:'#b01c5c',s:'heart'},{c:'#ffbe1a',d:'#c47f00',s:'star'},{c:'#35b85a',d:'#1c7c3a',s:'leaf'},{c:'#3d8be8',d:'#1f58ad',s:'drop'}];

/* ---------- texts ---------- */
const TXT={
en:{play:'Play',settings:'Settings',sub:'The colourful card game',back:'Back',again:'Play again',menu:'Menu',go:"Let's go!",
  who:'Who is playing?',need2:'Two players or more, please',levels:['Numbers only','With action cards'],
  paused:'Pause',resume:'Keep playing',quit:'Stop game',sound:'Sound',music:'Music',voice:'Voice',lang:'Language',on:'On',off:'Off',
  hand:'Cards to start',hands:['Five','Seven'],cpu:'Computer plays',cpus:['Easy','Clever'],seat:'Two children sit',seats:['Side by side','Face to face'],hint:'Show which cards fit',
  names:['Shaggy','Goggle','Snug','Fluff'],wins:'wins!',last:'Last card!',draw2:'+2',skip:'Zzz…',turn:'Other way!',nope:'Does not fit',
  presentsBy:'presents',tap:'Tap to start',hold:'Parents: press and hold for 3 seconds'},
de:{play:'Spielen',settings:'Einstellungen',sub:'Das kunterbunte Kartenspiel',back:'Zurück',again:'Nochmal',menu:'Menü',go:'Los geht’s!',
  who:'Wer spielt mit?',need2:'Bitte mindestens zwei Spieler',levels:['Nur Zahlen','Mit Aktionskarten'],
  paused:'Pause',resume:'Weiterspielen',quit:'Spiel beenden',sound:'Töne',music:'Musik',voice:'Stimme',lang:'Sprache',on:'An',off:'Aus',
  hand:'Karten am Anfang',hands:['Fünf','Sieben'],cpu:'Computer spielt',cpus:['Einfach','Schlau'],seat:'Zwei Kinder sitzen',seats:['Nebeneinander','Gegenüber'],hint:'Passende Karten zeigen',
  names:['Zottel','Glubschi','Knuff','Flausch'],wins:'gewinnt!',last:'Letzte Karte!',draw2:'+2',skip:'Zzz…',turn:'Andersrum!',nope:'Passt nicht',
  presentsBy:'präsentiert',tap:'Tippen zum Starten',hold:'Eltern: 3 Sekunden gedrückt halten'}};
const T=TXT[LANG];
/* every spoken line: id -> [text, speaker]. voice-lines.js reads this block (it must stay plain JSON). */
/*VOICE-START*/
const VL={
"en":{
"t0":["Monster Mau! The colourful card game.","nar"],
"s0":["Who is playing? Tap the monsters.","nar"],
"r0":["Put down a card with the same colour or the same number as the one in the middle. No card fits? Then take one from the pile. Whoever runs out of cards first is the winner!","nar"],
"u0":["Shaggy, it is your turn!","nar"],
"u1":["Goggle, it is your turn!","nar"],
"u2":["Snug, it is your turn!","nar"],
"u3":["Fluff, it is your turn!","nar"],
"d0":["No card fits. Take one from the pile.","nar"],
"n0":["That one does not fit. Look at the colour and the number.","nar"],
"a_d":["Take two cards!","nar"],
"a_s":["Sleepy head! Miss a turn.","nar"],
"a_r":["The other way round!","nar"],
"a_w":["A rainbow card! Pick a colour.","nar"],
"c0":["Pink!","nar"],
"c1":["Yellow!","nar"],
"c2":["Green!","nar"],
"c3":["Blue!","nar"],
"l0":["Last card!","nar"],
"w0":["Shaggy wins! Congratulations!","nar"],
"w1":["Goggle wins! Congratulations!","nar"],
"w2":["Snug wins! Congratulations!","nar"],
"w3":["Fluff wins! Congratulations!","nar"]
},
"de":{
"t0":["Monster Mau! Das kunterbunte Kartenspiel.","nar"],
"s0":["Wer spielt mit? Tippt auf die Monster.","nar"],
"r0":["Lege eine Karte mit der gleichen Farbe oder der gleichen Zahl auf die Karte in der Mitte. Passt keine Karte? Dann zieh eine vom Stapel. Wer zuerst keine Karten mehr hat, gewinnt!","nar"],
"u0":["Zottel, du bist dran!","nar"],
"u1":["Glubschi, du bist dran!","nar"],
"u2":["Knuff, du bist dran!","nar"],
"u3":["Flausch, du bist dran!","nar"],
"d0":["Keine Karte passt. Zieh eine vom Stapel.","nar"],
"n0":["Die passt leider nicht. Schau auf die Farbe und die Zahl.","nar"],
"a_d":["Zwei Karten ziehen!","nar"],
"a_s":["Schlafmütze! Einmal aussetzen.","nar"],
"a_r":["Andersherum!","nar"],
"a_w":["Eine Regenbogenkarte! Such dir eine Farbe aus.","nar"],
"c0":["Pink!","nar"],
"c1":["Gelb!","nar"],
"c2":["Grün!","nar"],
"c3":["Blau!","nar"],
"l0":["Letzte Karte!","nar"],
"w0":["Zottel hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w1":["Glubschi hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w2":["Knuff hat gewonnen! Herzlichen Glückwunsch!","nar"],
"w3":["Flausch hat gewonnen! Herzlichen Glückwunsch!","nar"]
}};
/*VOICE-END*/
const VT=VL[LANG];
