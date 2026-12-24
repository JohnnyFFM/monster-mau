/* ---------- 3D: renderer, materials, the monster cave with its round table, cards, monsters ---------- */
const DEG=Math.PI/180,PI=Math.PI,GY=-1,TR=6.3;                 // the table top is y=0 and TR wide, the cave floor lies at GY
const cv=$('cv');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,1,300);
const C=h=>new THREE.Color(h).convertSRGBToLinear();
scene.background=C(0x1c1430);scene.fog=new THREE.Fog(0,50,120);scene.fog.color=C(0x1c1430);
const mats={};
function M(c,o){const k=c+'|'+(o?JSON.stringify(o):'');if(mats[k])return mats[k];const p=Object.assign({color:C(c),roughness:.8,metalness:0},o||{});if(p.emissive!==undefined)p.emissive=C(p.emissive);return mats[k]=new THREE.MeshStandardMaterial(p);}
const GEO={sph:new THREE.SphereGeometry(1,28,18),sphL:new THREE.SphereGeometry(1,12,9),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,20),
  cone:new THREE.ConeGeometry(1,1,20),cone4:new THREE.ConeGeometry(1,1,4),cone6:new THREE.ConeGeometry(1,1,6),dome:new THREE.SphereGeometry(1,32,14,0,PI*2,0,PI/2)};
function P(geo,mat,x,y,z,sx,sy,sz,par){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(sx!==undefined)m.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);if(par)par.add(m);return m;}
const UP=new THREE.Vector3(0,1,0),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_v=new THREE.Vector3();
function setLimb(m,ax,ay,az,bx,by,bz,r){_a.set(ax,ay,az);_b.set(bx,by,bz);const l=_a.distanceTo(_b);m.position.copy(_a).add(_b).multiplyScalar(.5);m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(UP,_b.sub(_a).normalize());}
const limb=(mat,ax,ay,az,bx,by,bz,r,par)=>{const m=new THREE.Mesh(GEO.cyl,mat);setLimb(m,ax,ay,az,bx,by,bz,r);if(par)par.add(m);return m;};
const cast=g=>{g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;};

/* textures made on a canvas */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
const glowTex=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w);});
function glow(color,size,op){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(color),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op===undefined?1:op,fog:false}));s.scale.set(size,size,1);return s;}

/* ---------- light: a dim violet cave, a warm lamp over the table ---------- */
const hemi=new THREE.HemisphereLight(0xcfc2ff,0x3a2a66,.72);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2dc,.9);sun.position.set(5,22,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const s=sun.shadow.camera;s.left=-12;s.right=12;s.top=12;s.bottom=-12;s.near=1;s.far=50;sun.shadow.bias=-.0012;sun.shadow.radius=3;}
scene.add(sun);scene.add(sun.target);

/* particles: one shader for sparkles (additive) and for puffs (normal) */
function makeParts(n,additive){
  const g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*3),sa=new Float32Array(n*2);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('sa',new THREE.BufferAttribute(sa,2));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{k:{value:600}},
    vertexShader:'attribute vec3 color;attribute vec2 sa;varying vec3 vc;varying float va;uniform float k;void main(){vc=color;va=sa.y;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=sa.x*k/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec3 vc;varying float va;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,'+(additive?'.05':'.3')+',d)*va;if(a<.01)discard;gl_FragColor=vec4(vc,a);}'});
  const pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
  const v=new Float32Array(n*3),life=new Float32Array(n),max=new Float32Array(n),grav=new Float32Array(n),size=new Float32Array(n);let head=0;
  return {mat,emit(x,y,z,vx,vy,vz,l,s,c,gr){const i=head;head=(head+1)%n;pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;v[i*3]=vx;v[i*3+1]=vy;v[i*3+2]=vz;life[i]=max[i]=l;size[i]=s;grav[i]=gr||0;col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;},
    update(dt){for(let i=0;i<n;i++){if(life[i]<=0){sa[i*2+1]=0;continue;}life[i]-=dt;const j=i*3;v[j+1]-=grav[i]*dt;pos[j]+=v[j]*dt;pos[j+1]+=v[j+1]*dt;pos[j+2]+=v[j+2]*dt;const f=Math.max(0,life[i]/max[i]);sa[i*2]=size[i]*(additive?(.4+.6*f):(1.6-.6*f));sa[i*2+1]=additive?f:f*.85;}
      g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=g.attributes.sa.needsUpdate=true;}};
}
const SPK=makeParts(600,true),PUF=makeParts(160,false);
const _c=new THREE.Color();
function burst(x,y,z,hex,n,sp,size){_c.set(hex);for(let i=0;i<n;i++){const a=rnd(PI*2),s=rnd(.3,1)*(sp||5);SPK.emit(x,y,z,Math.cos(a)*s,rnd(.5,1)*s*.9+1,Math.sin(a)*s,rnd(.4,.9),(size||.5)*rnd(.6,1.2),_c,9);}}
function puff(x,y,z,hex,n,sp,size){_c.set(hex);for(let i=0;i<n;i++){const a=rnd(PI*2),s=rnd(.3,1)*(sp||2.5);PUF.emit(x+rnd(-.2,.2),y,z+rnd(-.2,.2),Math.cos(a)*s,rnd(.3,.9),Math.sin(a)*s,rnd(.4,.8),(size||.6)*rnd(.7,1.3),_c,2);}}

/* ---------- the cave ---------- */
const WORLD=new THREE.Group();scene.add(WORLD);
(function buildWorld(){
  const gt=canvasTex(1024,1024,(x,w)=>{
    const g=x.createRadialGradient(w/2,w/2,w*.05,w/2,w/2,w*.5);g.addColorStop(0,'#6a55a8');g.addColorStop(.3,'#4c3b85');g.addColorStop(.62,'#33265e');g.addColorStop(1,'#1c1430');x.fillStyle=g;x.fillRect(0,0,w,w);
    for(let i=0;i<240;i++){const a=rnd(PI*2),r=Math.sqrt(Math.random())*w*.5,px=w/2+Math.cos(a)*r,py=w/2+Math.sin(a)*r,s=rnd(12,50);x.fillStyle=Math.random()<.5?'rgba(160,140,230,.07)':'rgba(10,5,30,.12)';x.beginPath();x.ellipse(px,py,s,s*rnd(.5,1),rnd(3),0,PI*2);x.fill();}
    x.lineCap='round';for(let i=0;i<60;i++){let px=rnd(w),py=rnd(w);x.strokeStyle='rgba(12,6,34,.16)';x.lineWidth=rnd(1,2.5);x.beginPath();x.moveTo(px,py);for(let k=0;k<4;k++){px+=rnd(-40,40);py+=rnd(-40,40);x.lineTo(px,py);}x.stroke();}
  });
  const gr=new THREE.Mesh(new THREE.CircleGeometry(60,48),new THREE.MeshStandardMaterial({map:gt,roughness:.95}));gr.rotation.x=-PI/2;gr.position.y=GY;gr.receiveShadow=true;WORLD.add(gr);
  /* the table: midnight-blue felt with stars, a stone foot */
  const top=canvasTex(1024,1024,(x,w)=>{
    const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#3d47a8');g.addColorStop(.6,'#2e3688');g.addColorStop(.93,'#232a6e');g.addColorStop(.94,'#c9a85a');g.addColorStop(.965,'#f0d48a');g.addColorStop(1,'#8a6a2e');x.fillStyle=g;x.fillRect(0,0,w,w);
    for(let i=0;i<4000;i++){const a=rnd(PI*2),r=Math.sqrt(Math.random())*w*.465;x.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,40,.06)';x.fillRect(w/2+Math.cos(a)*r,w/2+Math.sin(a)*r,2,2);}
    const star=(cx,cy,r,al)=>{x.fillStyle='rgba(255,236,170,'+al+')';x.beginPath();for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,rr=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}x.closePath();x.fill();};
    for(let i=0;i<46;i++){const a=rnd(PI*2),r=rnd(.14,.44)*w;star(w/2+Math.cos(a)*r,w/2+Math.sin(a)*r,rnd(5,13),rnd(.1,.26));}
    x.strokeStyle='rgba(255,236,170,.22)';x.lineWidth=4;x.setLineDash([14,16]);x.beginPath();x.arc(w/2,w/2,w*.43,0,PI*2);x.stroke();
  });
  const stone=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#5a4a86';x.fillRect(0,0,w,h);for(let i=0;i<90;i++){x.fillStyle=Math.random()<.5?'rgba(20,10,50,.25)':'rgba(190,170,255,.12)';x.beginPath();x.ellipse(rnd(w),rnd(h),rnd(8,30),rnd(5,16),rnd(3),0,PI*2);x.fill();}});
  stone.wrapS=THREE.RepeatWrapping;stone.repeat.set(4,1);
  const tb=new THREE.Mesh(new THREE.CylinderGeometry(TR,TR-.25,.5,72),[new THREE.MeshStandardMaterial({map:stone,roughness:.8}),new THREE.MeshStandardMaterial({map:top,roughness:.85}),M(0x3a2d66)]);
  tb.position.y=-.25;tb.receiveShadow=true;tb.castShadow=true;WORLD.add(tb);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.6,.6,32),new THREE.MeshStandardMaterial({map:stone,roughness:.9}));foot.position.y=-.75;foot.castShadow=true;WORLD.add(foot);
  /* crystals that glow, toadstools that glow, dark rocks further out */
  const cc=[0x4ae0ff,0xff5ad0,0xffe26a,0x9dff6a,0xb48aff];
  for(let i=0;i<13;i++){const a=i/13*PI*2+rnd(.3),r=rnd(10.6,15),g=new THREE.Group(),c=cc[i%5],m=new THREE.MeshStandardMaterial({color:C(c),emissive:C(c),emissiveIntensity:.75,roughness:.2,flatShading:true});
    const n=3+(Math.random()*3|0);for(let k=0;k<n;k++){const s=P(GEO.cone6,m,rnd(-.6,.6),0,rnd(-.6,.6),rnd(.22,.4),rnd(1.2,2.8),rnd(.22,.4),g);s.position.y=s.scale.y/2-.1;s.rotation.set(rnd(-.35,.35),rnd(3),rnd(-.35,.35));}
    const gl=glow(c,7,.4);gl.position.y=1.2;g.add(gl);g.position.set(Math.sin(a)*r,GY,Math.cos(a)*r);WORLD.add(g);}
  for(let i=0;i<12;i++){const a=rnd(PI*2),r=rnd(9.2,13),g=new THREE.Group(),s=rnd(.6,1.1),c=cc[(i+2)%5];P(GEO.cyl,M(0xe8e0ff,{emissive:0x8a7ad0,emissiveIntensity:.4}),0,.25,0,.1,.5,.1,g);
    P(GEO.dome,new THREE.MeshStandardMaterial({color:C(c),emissive:C(c),emissiveIntensity:.55,roughness:.4}),0,.45,0,.38,.3,.38,g);g.scale.setScalar(s);g.position.set(Math.sin(a)*r,GY,Math.cos(a)*r);cast(g);WORLD.add(g);}
  for(let i=0;i<16;i++){const a=i/16*PI*2+rnd(.3),r=rnd(16,25),h=rnd(4,9);const s=P(GEO.cone6,M(0x2a1f4a,{roughness:1,flatShading:true}),Math.sin(a)*r,GY+h/2,Math.cos(a)*r,rnd(1.4,2.6),h,rnd(1.4,2.6),WORLD);s.rotation.y=rnd(3);s.castShadow=true;}
  for(let i=0;i<12;i++){const a=rnd(PI*2),r=rnd(9.5,14);const s=P(GEO.sphL,M(0x4a3d78,{roughness:.9,flatShading:true}),Math.sin(a)*r,GY+.05,Math.cos(a)*r,rnd(.35,.8),rnd(.25,.45),rnd(.35,.7),WORLD);s.rotation.y=rnd(3);s.castShadow=true;}
})();

/* ---------- the four signs of the card colours, drawn on a canvas ---------- */
function sign(x,kind,cx,cy,r){x.beginPath();
  if(kind==='heart'){x.moveTo(cx,cy+r*.95);x.bezierCurveTo(cx-r*1.5,cy+r*.05,cx-r*1.05,cy-r*1.15,cx,cy-r*.42);x.bezierCurveTo(cx+r*1.05,cy-r*1.15,cx+r*1.5,cy+r*.05,cx,cy+r*.95);}
  else if(kind==='star'){for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,rr=i%2?r*.5:r*1.08;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}}
  else if(kind==='leaf'){x.moveTo(cx-r*.85,cy+r*.9);x.quadraticCurveTo(cx-r*1.15,cy-r*.9,cx+r*.9,cy-r*.95);x.quadraticCurveTo(cx+r*1.05,cy+r*1.0,cx-r*.85,cy+r*.9);}
  else{x.moveTo(cx,cy-r*1.1);x.bezierCurveTo(cx+r*.3,cy-r*.3,cx+r*.92,cy+r*.1,cx+r*.82,cy+r*.5);x.arc(cx,cy+r*.36,r*.83,.17,PI-.17);x.bezierCurveTo(cx-r*.92,cy+r*.1,cx-r*.3,cy-r*.3,cx,cy-r*1.1);}
  x.closePath();x.fill();}
function rrect(x,px,py,w,h,r){x.beginPath();x.moveTo(px+r,py);x.arcTo(px+w,py,px+w,py+h,r);x.arcTo(px+w,py+h,px,py+h,r);x.arcTo(px,py+h,px,py,r);x.arcTo(px,py,px+w,py,r);x.closePath();}
const FONT='"Lilita One","Nunito","Arial Black",sans-serif';
function drawFace(x,card){
  const W=280,H=400,wished=card.wish!==undefined,wild=card.col===4&&!wished,col=wild?{c:'#5a3fb0',d:'#2e1c6e'}:COLS[wished?card.wish:card.col];
  x.setTransform(1,0,0,1,0,0);x.fillStyle='#fffdf6';x.fillRect(0,0,W,H);
  x.save();rrect(x,15,15,W-30,H-30,30);x.clip();
  if(wild){const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#3b2a8a');g.addColorStop(1,'#231552');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.translate(W/2,H/2);for(let i=0;i<4;i++){x.fillStyle=COLS[i].c;x.beginPath();x.moveTo(0,0);x.arc(0,0,112,i*PI/2-PI/4,(i+1)*PI/2-PI/4);x.closePath();x.fill();}
    x.fillStyle='#fffdf6';x.beginPath();x.arc(0,0,52,0,PI*2);x.fill();x.fillStyle='#ffbe1a';sign(x,'star',0,0,36);x.setTransform(1,0,0,1,0,0);}
  else{const g=x.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,col.c);g.addColorStop(1,col.d);x.fillStyle=g;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,.2)';sign(x,col.s,W/2,H/2+4,124);}
  x.restore();
  x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  const label=(txt,cx,cy,size)=>{x.font='400 '+size+'px '+FONT;x.lineWidth=size*.13;x.strokeStyle=col.d;x.strokeText(txt,cx,cy);x.fillStyle='#fff';x.fillText(txt,cx,cy);};
  if(typeof card.v==='number')label(String(card.v),W/2,H/2+10,214);
  else if(card.v==='d')label('+2',W/2,H/2+8,150);
  else if(card.v==='s'){ /* sleepy: a moon and three z */
    x.fillStyle=col.d;x.beginPath();x.arc(W/2-22,H/2+26,82,0,PI*2);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(W/2-22,H/2+26,70,0,PI*2);x.fill();
    x.fillStyle=col.c;x.beginPath();x.arc(W/2+18,H/2-2,62,0,PI*2);x.fill();label('z',W/2+34,H/2-52,56);label('z',W/2+74,H/2-92,74);label('z',W/2-4,H/2-10,42);}
  else if(card.v==='r'){ /* two arrows chasing each other */
    for(const pass of [0,1])for(const k of [0,1]){x.save();x.translate(W/2,H/2+6);x.rotate(k*PI+.35);x.strokeStyle=pass?'#fff':col.d;x.fillStyle=pass?'#fff':col.d;x.lineWidth=pass?24:40;x.lineCap='butt';
      x.beginPath();x.arc(0,0,66,PI*.12,PI*.78);x.stroke();const a=PI*.12,ax=Math.cos(a)*66,ay=Math.sin(a)*66,s=pass?34:44;x.translate(ax,ay);x.rotate(a-PI/2);x.beginPath();x.moveTo(-s,6);x.lineTo(s,6);x.lineTo(0,-s*1.25);x.closePath();x.fill();x.restore();}}
  /* a rainbow card once its colour has been named: the whole card in that colour with its sign, big */
  if(wished){x.fillStyle=col.d;sign(x,col.s,W/2,H/2+8,122);x.fillStyle='#fff';sign(x,col.s,W/2,H/2+8,102);}
  /* the corners, readable when cards overlap in a fan */
  const cor=typeof card.v==='number'?String(card.v):{d:'+2',s:'z',r:'↻',w:'★'}[card.v];
  for(const k of [0,1]){x.save();x.translate(k?W-50:50,k?H-78:78);if(k)x.rotate(PI);label(cor,0,-18,cor.length>1?44:56);if(!wild){x.fillStyle='#fff';sign(x,col.s,0,28,13);}x.restore();}
}
const backTex=canvasTex(280,400,(x,W,H)=>{x.fillStyle='#fffdf6';x.fillRect(0,0,W,H);rrect(x,15,15,W-30,H-30,30);const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#7a55e0');g.addColorStop(1,'#3a2590');x.fillStyle=g;x.fill();
  x.save();rrect(x,15,15,W-30,H-30,30);x.clip();x.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<9;i++)for(let j=0;j<12;j++)if((i+j)%2){sign(x,'star',i*36+8,j*36+10,9);}x.restore();
  /* a little monster face */
  x.fillStyle='#a5d62e';x.beginPath();x.moveTo(84,150);x.lineTo(98,96);x.lineTo(124,140);x.closePath();x.fill();x.beginPath();x.moveTo(196,150);x.lineTo(182,96);x.lineTo(156,140);x.closePath();x.fill();
  x.beginPath();x.ellipse(W/2,H/2+14,84,92,0,0,PI*2);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(W/2,H/2-8,40,0,PI*2);x.fill();x.fillStyle='#2a1f4a';x.beginPath();x.arc(W/2+6,H/2-4,19,0,PI*2);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(W/2+13,H/2-12,6,0,PI*2);x.fill();
  x.strokeStyle='#2a1f4a';x.lineWidth=7;x.lineCap='round';x.beginPath();x.arc(W/2,H/2+44,34,.25,PI-.25);x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(W/2-12,H/2+71);x.lineTo(W/2+2,H/2+73);x.lineTo(W/2-6,H/2+90);x.closePath();x.fill();});
backTex.anisotropy=8;

/* ---------- cards: a rounded sheet with a face and a back. A card lies flat, its top edge towards -z; turned over it shows the back ---------- */
const CW=1.4,CH=2.0;
const cardGeo=(()=>{const s=new THREE.Shape(),w=CW/2,h=CH/2,r=.15;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
  const g=new THREE.ShapeGeometry(s,6),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+w)/CW,(p.getY(i)+h)/CH);return g;})();
const FACES={};
function faceEntry(card){const k=card.col+'_'+card.v+(card.wish===undefined?'':'_'+card.wish);let e=FACES[k];if(!e){const c=document.createElement('canvas');c.width=280;c.height=400;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  e=FACES[k]={c,t,card:{col:card.col,v:card.v,wish:card.wish},m:new THREE.MeshStandardMaterial({map:t,roughness:.5}),dim:new THREE.MeshStandardMaterial({map:t,roughness:.5,color:C(0xb9b4cf)})};drawFace(c.getContext('2d'),e.card);}return e;}
/* the lettering uses a web font: once it has arrived, the faces are drawn again */
if(document.fonts&&document.fonts.load)document.fonts.load('40px "Lilita One"').then(()=>{for(const k in FACES){const e=FACES[k];drawFace(e.c.getContext('2d'),e.card);e.t.needsUpdate=true;}}).catch(()=>{});
const backMat=new THREE.MeshStandardMaterial({map:backTex,roughness:.5});
function makeCard(card){const g=new THREE.Group(),f=new THREE.Group(),e=faceEntry(card);g.add(f);
  const face=new THREE.Mesh(cardGeo,e.m);face.rotation.x=-PI/2;face.position.y=.007;face.castShadow=true;const bk=new THREE.Mesh(cardGeo,backMat);bk.rotation.x=PI/2;bk.position.y=-.007;f.add(face,bk);
  const c={card,g,f,face,bk,e,x:0,y:0,z:0,yaw:0,flip:PI,s:1,tx:0,ty:0,tz:0,tyaw:0,tflip:PI,ts:1,dim:false,wait:0};face.userData.c=bk.userData.c=c;return c;}
function cardSet(c,x,y,z,yaw,flip,s){c.tx=x;c.ty=y;c.tz=z;c.tyaw=yaw;c.tflip=flip;c.ts=s===undefined?1:s;}
function cardSnap(c){c.x=c.tx;c.y=c.ty;c.z=c.tz;c.yaw=c.tyaw;c.flip=c.tflip;c.s=c.ts;}
function cardUpdate(c,dt){if(c.wait>0){c.wait-=dt;}else{const k=1-Math.exp(-dt*10);c.x=lerp(c.x,c.tx,k);c.y=lerp(c.y,c.ty,k);c.z=lerp(c.z,c.tz,k);c.yaw=lerp(c.yaw,c.tyaw,k);c.flip=lerp(c.flip,c.tflip,k);c.s=lerp(c.s,c.ts,k);}
  const d=Math.hypot(c.tx-c.x,c.tz-c.z);c.g.position.set(c.x,c.y+Math.min(1.9,d*.36),c.z);c.g.rotation.y=c.yaw;c.f.rotation.z=c.flip;c.g.scale.setScalar(c.s);}
function cardDim(c,on){if(c.dim!==on){c.dim=on;c.face.material=on?c.e.dim:c.e.m;}}
/* the rainbow card on the pile turns into the colour that was asked for, with a little jump */
function cardWish(c,i){c.e=faceEntry({col:4,v:'w',wish:i});c.face.material=c.dim?c.e.dim:c.e.m;c.s*=1.4;c.y+=.5;}

/* ---------- the middle of the table: the pile to draw from, the ring that shows which way play goes and which colour is asked for ---------- */
const DECK=(()=>{const g=new THREE.Group();g.position.set(-1.25,0,0);const box=P(GEO.box,M(0xf4eede,{roughness:.7}),0,0,0,CW,1,CH,g);box.castShadow=true;
  const top=new THREE.Mesh(cardGeo,backMat);top.rotation.x=-PI/2;g.add(top);const gl=glow(0xffffff,6.5,0);gl.position.y=.3;g.add(gl);scene.add(g);
  return {g,box,top,gl,n:0,hot:false,set(n){this.n=n;const h=Math.max(.02,n*.011);box.scale.y=h;box.position.y=h/2;top.position.y=h+.006;g.visible=n>0;},
    update(dt,T){const k=this.hot?1+Math.sin(T*6)*.05:1;g.scale.set(k,1,k);gl.material.opacity=lerp(gl.material.opacity,this.hot?.5+.25*Math.sin(T*6):0,.2);}};})();
const RING=(()=>{const t=canvasTex(512,512,(x,w)=>{x.translate(w/2,w/2);x.fillStyle='#fff';for(let i=0;i<10;i++){x.save();x.rotate(i/10*PI*2);x.translate(0,-206);x.beginPath();x.moveTo(-26,-20);x.lineTo(10,-20);x.lineTo(34,0);x.lineTo(10,20);x.lineTo(-26,20);x.lineTo(-4,0);x.closePath();x.fill();x.restore();}});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(7.6,7.6),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-PI/2;m.position.y=.012;m.renderOrder=1;scene.add(m);
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(10.5,10.5),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));gl.rotation.x=-PI/2;gl.position.y=.009;gl.renderOrder=1;scene.add(gl);
  return {m,gl,dir:1,col:new THREE.Color(0xffffff),pulse:0,
    setColor(i){this.col.set(i<0?'#ffffff':COLS[i].c);this.pulse=1;},
    update(dt){m.rotation.z-=this.dir*dt*.45;m.scale.x=this.dir;m.material.color.lerp(this.col,.15);gl.material.color.lerp(this.col,.15);this.pulse=Math.max(0,this.pulse-dt*1.6);gl.scale.setScalar(1+this.pulse*.35);gl.material.opacity=.5+this.pulse*.4;}};})();

/* ---------- the four monsters: they sit on the floor, look over the table edge and face +z ---------- */
const eyeM=M(0x1c1c22,{roughness:.25}),whiteM=M(0xffffff,{roughness:.4});
function eye(par,x,y,z,r){P(GEO.sph,whiteM,x,y,z,r,r,r*.9,par);P(GEO.sph,eyeM,x,y+r*.05,z+r*.72,r*.5,r*.54,r*.3,par);P(GEO.sph,whiteM,x+r*.2,y+r*.26,z+r*.93,r*.16,r*.16,r*.1,par);}
function makeMonster(i){
  const g=new THREE.Group(),body=new THREE.Group(),b=new THREE.Group();g.add(body);body.add(b);b.position.y=.25;
  const col=MONS[i].c,main=M(col,{roughness:.75}),dark=M(MONS[i].d,{roughness:.8}),mouth=M(0x4a1626,{roughness:.6});let paw=dark;
  if(i===0){P(GEO.sph,main,0,0,0,1,1.42,.95,b);P(GEO.sph,M(0xffc98a),0,-.55,.5,.68,.75,.5,b);eye(b,-.36,.72,.7,.27);eye(b,.36,.72,.7,.27);
    for(const s of [-1,1]){const h=P(GEO.cone,M(0xfff0c8,{roughness:.5}),.52*s,1.32,0,.17,.55,.17,b);h.rotation.z=-.45*s;}
    for(let q=0;q<3;q++){const t=P(GEO.cone,dark,(q-1)*.17,1.5-Math.abs(q-1)*.07,0,.1,.34,.1,b);t.rotation.z=-(q-1)*.4;}
    P(GEO.sph,mouth,0,.2,.9,.36,.2,.1,b);P(GEO.box,whiteM,.1,.3,.97,.13,.14,.05,b);P(GEO.box,whiteM,-.12,.3,.96,.1,.11,.05,b);}
  else if(i===1){P(GEO.sph,main,0,0,0,1,1.3,.95,b);P(GEO.sph,M(0x8ee6df),0,-.5,.5,.66,.7,.5,b);eye(b,0,.62,.62,.5);
    limb(dark,0,1.25,0,.18,1.92,0,.045,b);const ball=P(GEO.sph,M(0xffe26a,{emissive:0xffc400,emissiveIntensity:1.2}),.18,1.98,0,.15,.15,.15,b);const gl=glow(0xffd24a,1.6,.8);gl.position.copy(ball.position);b.add(gl);
    const mo=P(new THREE.TorusGeometry(.26,.04,8,16,PI*.8),mouth,0,-.02,.93,1,1,1,b);mo.rotation.set(-.2,0,PI*1.1);
    for(const q of [[-.62,.2,.62],[.66,-.1,.6],[-.4,-.75,.7],[.55,.85,.45]])P(GEO.sph,dark,q[0],q[1],q[2],.13,.13,.06,b);}
  else if(i===2){P(GEO.sph,main,0,0,0,1.05,1.25,.95,b);P(GEO.sph,M(0xcdb6ff),0,-.5,.5,.68,.68,.5,b);
    for(const s of [-1,1]){const e=P(GEO.cone4,main,.82*s,1.12,0,.4,.8,.12,b);e.rotation.z=-.6*s;const e2=P(GEO.cone4,M(0xffa8d8),.8*s,1.08,.05,.24,.52,.1,b);e2.rotation.z=-.6*s;
      eye(b,.36*s,.6,.74,.24);const lid=P(GEO.dome,main,.36*s,.64,.75,.265,.265,.26,b);lid.rotation.x=-.25;
      const f=P(GEO.cone,whiteM,.17*s,.0,.93,.07,.22,.07,b);f.rotation.x=PI;}
    P(GEO.box,mouth,0,.13,.93,.5,.06,.06,b);}
  else{P(GEO.sph,main,0,0,0,.98,1.22,.92,b);P(GEO.sph,M(0xe6f5a0),0,-.5,.5,.64,.66,.5,b);
    [[-.52,1.72,.25],[0,1.98,.3],[.52,1.72,.25]].forEach(q=>{limb(main,q[0]*.5,1.0,.1,q[0],q[1]-.1,q[2],.07,b);eye(b,q[0],q[1],q[2],.22);});
    P(GEO.sph,mouth,0,.35,.84,.42,.3,.14,b);P(GEO.sph,M(0xff7fa0),0,.22,.9,.24,.14,.1,b);
    for(const q of [[-.6,-.1,.62],[.62,.2,.58],[.5,-.7,.62],[-.45,.75,.6]])P(GEO.sph,dark,q[0],q[1],q[2],.14,.14,.06,b);paw=main;}
  const arms=[-1,1].map(s=>{const a=new THREE.Mesh(GEO.cyl,main);body.add(a);const h=P(GEO.sph,paw,0,0,0,.24,.17,.28,body);return {a,h,s};});
  cast(g);
  const A={g,body,b,arms,i,t:rnd(9),mood:'',mt:9,turn:false,
    set(m){A.mood=m;A.mt=0;},
    update(dt,T){A.t+=dt;A.mt+=dt;const t=A.t;let y=Math.sin(t*2.1)*.04,rx=-.12+Math.sin(t*1.3)*.02,rz=Math.sin(t*.9)*.04,ry=0,up=0,sq=1+Math.sin(t*2.1)*.015;
      if(A.turn){y+=Math.abs(Math.sin(T*4.2))*.16;rz+=Math.sin(T*4.2)*.06;}
      if(A.mood==='cheer'&&A.mt<1.6){const q=A.mt/1.6;y+=Math.abs(Math.sin(q*PI*3))*.8*(1-q*.4);up=Math.sin(q*PI);rx-=.15*up;}
      else if(A.mood==='sad'&&A.mt<1.7){const q=A.mt/1.7,e=Math.sin(q*PI);rx+=.3*e;ry=Math.sin(A.mt*13)*.25*e;sq-=.1*e;}
      else if(A.mood==='zzz'&&A.mt<2.2){const e=Math.sin(A.mt/2.2*PI);rz+=.35*e;rx+=.2*e;sq-=.08*e;}
      else if(A.mood==='play'&&A.mt<.45){const e=Math.sin(A.mt/.45*PI);rx+=.2*e;y+=.12*e;}
      body.position.y=y;b.rotation.set(rx,ry,rz);b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
      for(const m of arms){const px=.62*m.s*(1+up*.5),py=.16+up*2.3+(A.turn?Math.abs(Math.sin(T*4.2+m.s))*.12:0),pz=1.55-up*.8;setLimb(m.a,.7*m.s,-.1,.35,px,py,pz,.17);m.h.position.set(px,py,pz+.08);}
    }};
  return A;
}
/* a small picture of a monster for the buttons and the score badges */
const FACE_URL=MONS.map((m,i)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),eye2=(cx,cy,r)=>{x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,r,0,PI*2);x.fill();x.fillStyle='#1c1c22';x.beginPath();x.arc(cx+r*.12,cy+r*.1,r*.5,0,PI*2);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx+r*.3,cy-r*.15,r*.17,0,PI*2);x.fill();};
  x.lineJoin='round';x.fillStyle=i===0?'#fff0c8':m.d;
  if(i===0){for(const s of [-1,1]){x.beginPath();x.moveTo(64+s*22,34);x.lineTo(64+s*46,6);x.lineTo(64+s*44,44);x.closePath();x.fill();}}
  else if(i===1){x.strokeStyle=m.d;x.lineWidth=6;x.beginPath();x.moveTo(64,30);x.lineTo(74,10);x.stroke();x.fillStyle='#ffe26a';x.beginPath();x.arc(75,9,8,0,PI*2);x.fill();}
  else if(i===2){x.fillStyle=m.c;for(const s of [-1,1]){x.beginPath();x.moveTo(64+s*24,44);x.lineTo(64+s*58,8);x.lineTo(64+s*52,62);x.closePath();x.fill();}}
  else{x.strokeStyle=m.c;x.lineWidth=9;for(const s of [-1,0,1]){x.beginPath();x.moveTo(64+s*14,40);x.lineTo(64+s*32,s?24:14);x.stroke();}}
  x.fillStyle=m.c;x.beginPath();x.ellipse(64,76,46,i===3?42:46,0,0,PI*2);x.fill();
  if(i===1)eye2(64,66,24);else if(i===3){eye2(32,22,12);eye2(64,12,12);eye2(96,22,12);}else{eye2(46,64,13);eye2(82,64,13);}
  if(i===2){x.fillStyle=m.c;x.fillRect(30,48,68,13);}
  x.strokeStyle='#4a1626';x.lineWidth=6;x.lineCap='round';x.beginPath();x.arc(64,i===3?66:84,i===3?22:17,.2,PI-.2);if(i===3){x.closePath();x.fillStyle='#4a1626';x.fill();}x.stroke();
  if(i===0||i===2){x.fillStyle='#fff';x.beginPath();x.moveTo(54,96);x.lineTo(64,97);x.lineTo(59,108);x.closePath();x.fill();if(i===2){x.beginPath();x.moveTo(66,97);x.lineTo(76,95);x.lineTo(71,108);x.closePath();x.fill();}}
  return c.toDataURL();});

/* ---------- camera: looks down on the table; the distance is found so that everything fits the screen ---------- */
let W=1,H=1;
const CAM={e:60*DEG,d:30,yaw:0,ty:0,te:60*DEG,td:30,tyaw:0,tty:0,gameE:60*DEG,gameD:30,snap:true};
function placeCam(e,yaw,d,ty){cam.position.set(Math.sin(yaw)*Math.cos(e)*d,Math.sin(e)*d+ty,Math.cos(yaw)*Math.cos(e)*d);cam.lookAt(0,ty,0);}
function fitCam(e){const pts=[];for(let i=0;i<20;i++){const a=i/20*PI*2;pts.push([Math.sin(a)*8.5,GY,Math.cos(a)*8.5],[Math.sin(a)*8.5,1.5,Math.cos(a)*8.5],[Math.sin(a)*8,2.2,Math.cos(a)*8]);   /* tall things near the edge reach further out on the screen than the floor below them */}
  const ok=d=>{placeCam(e,0,d,0);cam.updateMatrixWorld();for(const p of pts){_v.set(p[0],p[1],p[2]).project(cam);if(Math.abs(_v.x)>.99||_v.y>.93||_v.y<-.985)return false;}return true;};
  let lo=8,hi=160;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(ok(m))hi=m;else lo=m;}return hi;}
function camUpdate(dt){const k=CAM.snap?1:Math.min(1,dt*2.6);CAM.snap=false;CAM.e=lerp(CAM.e,CAM.te,k);CAM.d=lerp(CAM.d,CAM.td,k);CAM.yaw=lerp(CAM.yaw,CAM.tyaw,k);CAM.ty=lerp(CAM.ty,CAM.tty,k);placeCam(CAM.e,CAM.yaw,CAM.d,CAM.ty);cam.updateMatrixWorld();}
function toScreen(x,y,z){_v.set(x,y,z).project(cam);return {x:(_v.x*.5+.5)*W,y:(-_v.y*.5+.5)*H};}
const RAY=new THREE.Raycaster(),_m=new THREE.Vector2();
function pickAt(x,y,list){scene.updateMatrixWorld();_m.set(x/W*2-1,-(y/H*2-1));RAY.setFromCamera(_m,cam);   /* the cards may have moved since the last picture was drawn */const h=RAY.intersectObjects(list,false);return h.length?h[0].object.userData.c:null;}
/* frames that take too long lower the resolution, then the shadows */
const QUAL={lv:0,dpr:2,acc:0,n:0,feed(dt){this.acc+=dt;if(++this.n<90)return;const avg=this.acc/this.n;this.acc=this.n=0;if(avg>.028&&this.lv<3){this.lv++;this.apply();try{localStorage.setItem('mauQ',this.lv);}catch(e){}}},
  apply(){this.dpr=[2,1.5,1.15,1][this.lv];renderer.shadowMap.enabled=sun.castShadow=this.lv<3;sun.shadow.mapSize.set(this.lv?1024:2048,this.lv?1024:2048);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}resize();}};
function resize(){W=window.innerWidth;H=window.innerHeight;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,QUAL.dpr));renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  SPK.mat.uniforms.k.value=PUF.mat.uniforms.k.value=H*renderer.getPixelRatio()*.9;if(typeof onResize==='function')onResize();}
