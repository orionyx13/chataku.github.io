// ====== PENGATURAN GAMPANG ======
// Ganti nama lewat URL: index.html?nama=Dinda
const NAME = new URLSearchParams(location.search).get('nama') || 'cantik';
const COLORS = {
  enamel: 0xff8fb8,   // warna badge
  metal:  0xe9b7a3,   // rose gold untuk rantai & bingkai
  disc:   0xe4d4ff    // pin di atas
};
const LINKS = 7, SEG = 0.5, ANCHOR_Y = 3.5;
// =================================

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

// environment lembut (biar logam kelihatan berkilau)
(function(){
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0,0,0,256);
  grd.addColorStop(0,'#ffffff'); grd.addColorStop(.5,'#ffd9ea'); grd.addColorStop(1,'#c9a6ff');
  g.fillStyle = grd; g.fillRect(0,0,512,256);
  g.fillStyle = '#fff';
  g.fillRect(60,40,90,50); g.fillRect(330,30,120,40); g.fillRect(220,120,60,30);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(tex).texture;
})();
scene.add(new THREE.AmbientLight(0xffffff, .5));
const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(3,5,6); scene.add(key);

const metalMat = new THREE.MeshStandardMaterial({color:COLORS.metal, metalness:.9, roughness:.22});
const enamelMat = new THREE.MeshPhysicalMaterial({color:COLORS.enamel, roughness:.25, clearcoat:1, clearcoatRoughness:.08});
const discMat = new THREE.MeshPhysicalMaterial({color:COLORS.disc, roughness:.3, clearcoat:1});

// ---- pin di atas ----
const pin = new THREE.Group();
const disc = new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.16,40), discMat);
disc.rotation.x = Math.PI/2;
const rim = new THREE.Mesh(new THREE.TorusGeometry(.42,.05,12,40), metalMat);
pin.add(disc, rim);
pin.position.set(0, ANCHOR_Y+.1, 0);
scene.add(pin);

// ---- rantai ----
const linkGeo = new THREE.TorusGeometry(.17,.045,10,22);
const links = [];
for(let i=0;i<LINKS;i++){
  const m = new THREE.Mesh(linkGeo, metalMat);
  m.scale.x = 1.5;
  scene.add(m); links.push(m);
}

// ---- badge hati ----
const charm = new THREE.Group();   // posisi + miring
const spinG = new THREE.Group();   // putar kiri-kanan
charm.add(spinG); scene.add(charm);

const sh = new THREE.Shape();
sh.moveTo(0,-1);
sh.bezierCurveTo(-.2,-.8,-1.1,-.2,-1.1,.35);
sh.bezierCurveTo(-1.1,.95,-.4,1.1,0,.6);
sh.bezierCurveTo(.4,1.1,1.1,.95,1.1,.35);
sh.bezierCurveTo(1.1,-.2,.2,-.8,0,-1);
const ext = d => new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:4,curveSegments:36});

const heart = new THREE.Group();
const back = new THREE.Mesh(ext(.18), metalMat);
const fill = new THREE.Mesh(ext(.2), enamelMat);
back.geometry.translate(0,0,-.09);
fill.geometry.translate(0,0,-.07);
const s = .84; fill.scale.set(s,s,1); fill.position.y = .15*(1-s);
heart.add(back, fill);

// teks di depan badge
(function(){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '700 64px Quicksand, Nunito, sans-serif';
  g.fillText('♡', 128, 110);
  g.font = '700 38px Quicksand, Nunito, sans-serif';
  g.fillText(NAME.slice(0,10), 128, 168);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),
    new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  p.position.set(0,.1,.2);
  heart.add(p);
})();

heart.position.y = -.6;
const jump = new THREE.Mesh(new THREE.TorusGeometry(.17,.04,10,22), metalMat);
jump.rotation.y = Math.PI/2; jump.position.y = .1;
spinG.add(heart, jump);

// ---- fisika rantai (verlet) ----
const P = [];
for(let i=0;i<=LINKS;i++) P.push({x:0,y:ANCHOR_Y-i*SEG,px:0,py:ANCHOR_Y-i*SEG});
P[LINKS].px += .12; // ayunan awal kecil
const last = LINKS;
let spin = 0, spinV = 0, drag = null, t = 0;

function step(dt){
  t += dt;
  for(let i=1;i<=last;i++){
    const p = P[i];
    const vx = (p.x-p.px)*.992, vy = (p.y-p.py)*.992;
    p.px = p.x; p.py = p.y;
    p.x += vx + Math.sin(t*.9+i)*.00012;
    p.y += vy - 24*dt*dt;
  }
  for(let k=0;k<16;k++){
    for(let i=0;i<last;i++){
      const a=P[i], b=P[i+1];
      let dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy)||1e-4;
      const f=(d-SEG)/d;
      if(i===0){ b.x-=dx*f; b.y-=dy*f; }
      else { a.x+=dx*f*.5; a.y+=dy*f*.5; b.x-=dx*f*.5; b.y-=dy*f*.5; }
    }
    if(drag){ P[last].x = drag.x; P[last].y = drag.y; }
  }
  // putaran badge mengikuti gerak horizontal
  const vxl = P[last].x-P[last].px;
  spinV += vxl*1.4; spinV *= .965; spinV -= spin*.03;
  spin += spinV;
}

function draw(){
  pin.position.x = 0;
  for(let i=0;i<LINKS;i++){
    const a=P[i], b=P[i+1];
    const m = links[i];
    m.position.set((a.x+b.x)/2,(a.y+b.y)/2,0);
    const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1), Math.atan2(b.y-a.y,b.x-a.x));
    const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), i%2 ? Math.PI/2 : 0);
    m.quaternion.copy(q1.multiply(q2));
  }
  const a=P[last-1], b=P[last];
  charm.position.set(b.x,b.y,0);
  charm.rotation.z = Math.atan2(b.x-a.x, -(b.y-a.y));
  spinG.rotation.y = Math.max(-1.1, Math.min(1.1, spin));
}

// ---- interaksi ----
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0,0,1),0);
const v = new THREE.Vector3(), ndc = new THREE.Vector2();
function world(e){
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc, camera);
  ray.ray.intersectPlane(plane, v);
  return v;
}
let off = {x:0,y:0};
canvas.addEventListener('pointerdown', e=>{
  canvas.setPointerCapture(e.pointerId);
  const w = world(e);
  hint.classList.add('hide');
  if(ray.intersectObject(charm,true).length){
    off = {x:P[last].x-w.x, y:P[last].y-w.y};
    drag = {x:P[last].x, y:P[last].y};
  } else {
    P[last].px = P[last].x - .16*Math.sign(P[last].x - w.x || 1); // colek
  }
});
canvas.addEventListener('pointermove', e=>{
  if(!drag) return;
  const w = world(e);
  let x = w.x+off.x, y = w.y+off.y;
  const dx=x, dy=y-ANCHOR_Y, d=Math.hypot(dx,dy), R=LINKS*SEG*.98;
  if(d>R){ x = dx/d*R; y = ANCHOR_Y+dy/d*R; }
  drag.x = x; drag.y = y;
});
const release = ()=>{ drag = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
const hint = document.getElementById('hint');

function resize(){
  const w = innerWidth, h = innerHeight, a = w/h;
  renderer.setSize(w,h,false);
  camera.aspect = a;
  camera.position.set(0,.9, a<.9 ? 15 : 12);
  camera.lookAt(0,.9,0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let acc = 0, prev = performance.now();
(function loop(now){
  acc += Math.min(.05,(now-prev)/1000); prev = now;
  while(acc >= 1/60){ step(1/60); acc -= 1/60; }
  draw();
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
})(prev);
