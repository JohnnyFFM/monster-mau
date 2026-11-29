// Makes the app icons from the game itself: docs/index.html#icon shows a monster with a fan of cards and nothing else.
// Usage: node build.js --keep, then node make-icons.js, then node build.js --keep again
// (needs Chrome or Edge, and Python with Pillow for the small sizes).
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
if (!exe) throw new Error('no Chrome or Edge found');
const page = 'file:///' + path.join(__dirname, 'docs', 'index.html').split(path.sep).join('/');
const shot = (hash, file) => {
  execFileSync(exe, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=512,512',
    '--virtual-time-budget=6000', '--user-data-dir=' + path.join(os.tmpdir(), 'icon-shot-' + process.pid), '--screenshot=' + path.join(__dirname, file), page + hash], { stdio: 'ignore' });
  console.log(file);
};
shot('#icon', 'icon-512.png'); shot('#iconm', 'icon-maskable-512.png');
execFileSync('python', ['-c', "from PIL import Image;im=Image.open('icon-512.png').convert('RGB');im.save('icon-512.png');im.resize((192,192),Image.LANCZOS).save('icon-192.png');im.resize((180,180),Image.LANCZOS).save('apple-touch-icon.png');Image.open('icon-maskable-512.png').convert('RGB').save('icon-maskable-512.png')"], { cwd: __dirname, stdio: 'inherit' });
console.log('icon-192.png, apple-touch-icon.png');
