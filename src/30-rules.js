/* ---------- the rules, free of graphics so they can be tested with node (test-rules.js) ----------
   A card is {id, col, v}: col 0..3 is a colour, 4 is the rainbow card. v is a number 1..7, or
   'd' the next player takes two and then has a normal turn, 's' the next player misses the turn, 'r' play turns round, 'w' rainbow: any time, then name a colour.
   A card fits when it has the colour that is asked for, or the same number or sign as the card on top. */
const RULES={
  HAND:[5,7],
  deck(level){const d=[];let id=0;
    for(let c=0;c<4;c++){for(let v=1;v<=7;v++)for(let k=0;k<2;k++)d.push({id:id++,col:c,v});
      if(level>0)for(const v of ['d','s','r'])for(let k=0;k<2;k++)d.push({id:id++,col:c,v});}
    for(let k=0;k<4;k++)d.push({id:id++,col:4,v:'w'});return d;},
  shuffle(a,rand){rand=rand||Math.random;for(let i=a.length-1;i>0;i--){const j=rand()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t;}return a;},
  fits(card,top,color){return card.col===4||card.col===color||(!!top&&card.v===top.v);},
  /* the card the computer puts down, or null if nothing fits. smart: keeps rainbows for later, annoys a neighbour who is nearly out, plays the colour it has most of */
  choose(hand,top,color,smart,nextCount,rand){rand=rand||Math.random;const ok=hand.filter(c=>RULES.fits(c,top,color));if(!ok.length)return null;if(!smart)return ok[rand()*ok.length|0];
    const n=[0,0,0,0,0];for(const c of hand)n[c.col]++;let best=null,bs=-1e9;
    for(const c of ok){const act=typeof c.v==='string'&&c.col!==4,s=(c.col===4?(hand.length<=2?3:-5):n[c.col]*.4)+(act?(nextCount<=2?6:1):0)+rand()*.3;if(s>bs){bs=s;best=c;}}
    return best;},
  /* the colour the computer asks for after a rainbow: the one it holds most of */
  color(hand,rand){rand=rand||Math.random;const n=[0,0,0,0];for(const c of hand)if(c.col<4)n[c.col]++;let b=0,bs=-1;for(let i=0;i<4;i++){const s=n[i]+rand()*.5;if(s>bs){bs=s;b=i;}}return b;},
  step(i,dir,n,k){return ((i+dir*(k||1))%n+n)%n;},
  /* sorted for the hand: by colour, then numbers before signs, rainbows last */
  order(a,b){const k=c=>c.col*20+(typeof c.v==='number'?c.v:10+'dsrw'.indexOf(c.v));return k(a)-k(b)||a.id-b.id;}
};
if(typeof module!=='undefined')module.exports=RULES;
