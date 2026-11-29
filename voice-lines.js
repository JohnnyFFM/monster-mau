// Collects every line the game can speak into voice/lines.json (read by make-voice.py).
// Usage: node voice-lines.js   then   python make-voice.py   then   node build.js
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, 'src', '00-core.js'), 'utf8');
const block = s.slice(s.indexOf('/*VOICE-START*/') + 15, s.indexOf('/*VOICE-END*/'));
const VL = JSON.parse(block.slice(block.indexOf('{'), block.lastIndexOf('}') + 1));
fs.mkdirSync(path.join(__dirname, 'voice'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'voice', 'lines.json'), JSON.stringify(VL, null, 1));
console.log(Object.keys(VL).map(l => l + ': ' + Object.keys(VL[l]).length + ' lines').join(', '));
