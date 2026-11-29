// Checks the rules (src/30-rules.js) without a browser. Usage: node test-rules.js
const assert = require('assert'), R = require('./src/30-rules.js');
const C = (col, v) => ({ id: 0, col, v });

assert.strictEqual(R.deck(0).length, 4 * 14 + 4);
assert.strictEqual(R.deck(1).length, 4 * 14 + 4 * 6 + 4);
assert.strictEqual(new Set(R.deck(1).map(c => c.id)).size, 84, 'every card has its own id');

// what fits
assert.ok(R.fits(C(0, 3), C(0, 5), 0), 'same colour');
assert.ok(R.fits(C(1, 5), C(0, 5), 0), 'same number');
assert.ok(!R.fits(C(1, 4), C(0, 5), 0), 'neither');
assert.ok(R.fits(C(4, 'w'), C(0, 5), 0), 'a rainbow always fits');
assert.ok(R.fits(C(2, 1), C(4, 'w'), 2), 'after a rainbow the named colour fits');
assert.ok(!R.fits(C(3, 1), C(4, 'w'), 2), 'after a rainbow another colour does not');
assert.ok(R.fits(C(3, 's'), C(1, 's'), 1), 'same sign');
assert.ok(!R.fits(C(3, 's'), C(1, 'd'), 1), 'different signs');

assert.strictEqual(R.step(0, 1, 4), 1); assert.strictEqual(R.step(0, -1, 4), 3); assert.strictEqual(R.step(3, 1, 4, 2), 1); assert.strictEqual(R.step(1, -1, 2, 2), 1);
assert.strictEqual(R.choose([C(1, 4), C(2, 2)], C(0, 5), 0, 1, 5), null);
assert.strictEqual(R.color([C(2, 1), C(2, 3), C(0, 1), C(4, 'w')]), 2);

// whole games with computer players only: every game must end with a winner, and no card may get lost
function game(n, level, hand, smart) {
  const all = R.shuffle(R.deck(level)), total = all.length, hands = []; let deck = all, pile = [];
  for (let i = 0; i < n; i++) hands.push(deck.splice(-hand));
  let k = deck.length - 1; while (typeof deck[k].v !== 'number') k--;
  pile.push(deck.splice(k, 1)[0]); let color = pile[0].col, turn = 0, dir = 1;
  const draw = () => { if (!deck.length) { if (pile.length < 2) return null; const top = pile.pop(); deck = R.shuffle(pile); pile = [top]; } return deck.pop(); };
  for (let moves = 0; moves < 5000; moves++) {
    const h = hands[turn], top = pile[pile.length - 1], next = R.step(turn, dir, n);
    let c = R.choose(h, top, color, smart, hands[next].length);
    if (!c) { const d = draw(); if (d) { h.push(d); if (R.fits(d, top, color)) c = d; } }
    let skip = 1;
    if (c) {
      assert.ok(R.fits(c, top, color)); h.splice(h.indexOf(c), 1); pile.push(c); color = c.col === 4 ? R.color(h) : c.col;
      if (!h.length) { assert.strictEqual(deck.length + pile.length + hands.reduce((s, x) => s + x.length, 0), total, 'cards got lost'); return moves; }
      if (c.v === 'r') { if (n === 2) skip = 2; else dir = -dir; }
      else if (c.v === 's') skip = 2;
      else if (c.v === 'd') { const t = hands[R.step(turn, dir, n)]; for (let q = 0; q < 2; q++) { const d = draw(); if (d) t.push(d); } skip = 2; }
    }
    turn = R.step(turn, dir, n, skip);
  }
  throw new Error('game did not end');
}
let sum = 0, runs = 0;
for (const n of [2, 3, 4]) for (const level of [0, 1]) for (const hand of R.HAND) for (const smart of [0, 1]) for (let i = 0; i < 150; i++) { sum += game(n, level, hand, smart); runs++; }
console.log('rules ok, ' + runs + ' games played to the end, ' + Math.round(sum / runs) + ' moves on average');
