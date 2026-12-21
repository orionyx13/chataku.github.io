import * as THREE from 'three';

const stage = document.querySelector('#card-stage');
const loading = document.querySelector('.loading-note');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0.1, 8.8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd5a9c4, 2.1));
const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
keyLight.position.set(-3, 5, 7);
scene.add(keyLight);
const pinkLight = new THREE.PointLight(0xff9bc9, 22, 12);
pinkLight.position.set(3, 1, 4);
scene.add(pinkLight);

const rig = new THREE.Group();
scene.add(rig);
const cardPivot = new THREE.Group();
rig.add(cardPivot);

const mat = (color, metalness = 0.05, roughness = 0.55) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

const gold = mat('#d9b8a0', 0.8, 0.25);
const darkPink = mat('#b96f94', 0.35, 0.35);
const palePink = mat('#f9dce9', 0.12, 0.32);
const white = mat('#fffafd', 0.05, 0.48);
const ink = mat('#573d50', 0.05, 0.7);

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w/2+r, -h/2); s.lineTo(w/2-r, -h/2);
  s.quadraticCurveTo(w/2, -h/2, w/2, -h/2+r);
  s.lineTo(w/2, h/2-r); s.quadraticCurveTo(w/2, h/2, w/2-r, h/2);
  s.lineTo(-w/2+r, h/2); s.quadraticCurveTo(-w/2, h/2, -w/2, h/2-r);
  s.lineTo(-w/2, -h/2+r); s.quadraticCurveTo(-w/2, -h/2, -w/2+r, -h/2);
  return s;
}

function makeRoundedCard(width, height, radius, depth, material) {
  const geo = new THREE.ExtrudeGeometry(roundedShape(width, height, radius), {
    depth, bevelEnabled: true, bevelSegments: 3, steps: 1,
    bevelSize: 0.025, bevelThickness: 0.025, curveSegments: 10
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Lanyard and metallic clip.
const strapMat = new THREE.MeshStandardMaterial({ color: '#d98db4', roughness: 0.48 });
const strapCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.23, 4.15, 0),
  new THREE.Vector3(-0.2, 3.15, 0),
  new THREE.Vector3(-0.13, 2.25, 0),
  new THREE.Vector3(0, 1.55, 0)
]);
const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 48, 0.105, 10, false), strapMat);
rig.add(strap);

const strapLine = new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, 4.15, 0.105),
    new THREE.Vector3(-0.2, 3.15, 0.105),
    new THREE.Vector3(-0.13, 2.25, 0.105),
    new THREE.Vector3(0, 1.55, 0.105)
  ]), 48, 0.009, 6, false),
  new THREE.MeshBasicMaterial({ color: '#fff4fa' })
);
rig.add(strapLine);

const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 28), gold);
clasp.position.set(0, 1.48, 0.05);
rig.add(clasp);
const connector = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.08), gold);
connector.position.set(0, 1.25, 0.05);
rig.add(connector);

// Main ID card, front and back.
const card = makeRoundedCard(2.25, 3.05, 0.15, 0.12, darkPink);
card.position.set(0, -0.52, 0);
cardPivot.add(card);

const front = new THREE.Group();
front.position.set(0, -0.52, 0.085);
cardPivot.add(front);
const frontPanel = makeRoundedCard(2.12, 2.91, 0.12, 0.012, palePink);
frontPanel.position.z = 0.012;
front.add(frontPanel);

// Header stripe and decorative details.
const header = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 0.025), darkPink);
header.position.set(0, 1.08, 0.035);
front.add(header);

function addText(text, size, color, x, y, z, maxWidth = 1.8) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px Arial`;
  ctx.fillText(text, canvas.width/2, canvas.height/2, 930);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(maxWidth, maxWidth * 0.25), material);
  mesh.position.set(x, y, z);
  front.add(mesh);
}
addText('MY LITTLE ID', 78, '#fffafd', 0, 1.08, 0.07, 1.65);
addText('✿', 170, '#c16b98', 0, 0.63, 0.07, 0.55);

// Portrait placeholder: a soft illustrated avatar silhouette.
const portrait = new THREE.Group();
portrait.position.set(0, -0.03, 0.065);
front.add(portrait);
const portraitBg = makeRoundedCard(1.18, 1.2, 0.09, 0.018, white);
portraitBg.position.z = 0;
portrait.add(portraitBg);
const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 24), mat('#79516e'));
hair.scale.set(0.95, 1.1, 0.45);
hair.position.set(0, 0.1, 0.055);
portrait.add(hair);
const face = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), mat('#f1c4b2'));
face.scale.set(0.88, 1.12, 0.6);
face.position.set(0, 0.02, 0.13);
portrait.add(face);
const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24), mat('#d98db4'));
body.scale.set(1.35, 0.8, 0.55);
body.position.set(0, -0.52, 0.1);
portrait.add(body);

addText('YOUR NAME', 76, '#67445b', 0, -0.88, 0.08, 1.7);
addText('CREATIVE • DREAMER', 38, '#a66d8d', 0, -1.15, 0.08, 1.8);
addText('ID  /  2026', 34, '#a66d8d', 0, -1.38, 0.08, 1.5);

// Back face with a decorative barcode and short message.
const back = new THREE.Group();
back.position.set(0, -0.52, -0.085);
back.rotation.y = Math.PI;
cardPivot.add(back);
const backPanel = makeRoundedCard(2.12, 2.91, 0.12, 0.012, white);
backPanel.position.z = -0.012;
back.add(backPanel);
addText('A LITTLE REMINDER', 48, '#a45d83', 0, 0.88, 0.01, 1.9);
addText('YOU ARE', 74, '#67445b', 0, 0.28, 0.01, 1.6);
addText('LOVELY', 100, '#d477a6', 0, -0.02, 0.01, 1.7);
addText('Keep creating your own magic.', 34, '#98758a', 0, -0.55, 0.01, 1.9);

// Small decorative stars on the back.
for (const [x, y] of [[-0.72, 1.12], [0.72, 1.12], [-0.72, -0.98], [0.72, -0.98]]) {
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), gold);
  star.position.set(x, y, 0.03);
  back.add(star);
}

// Small top loop and card eyelet.
const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 10, 24), gold);
eyelet.position.set(0, 1.08, 0.13);
cardPivot.add(eyelet);

const clock = new THREE.Clock();
let dragging = false;
let moved = false;
let startX = 0;
let startY = 0;
let lastX = 0;
let lastY = 0;
let velocityX = 0;
let velocityY = 0;
let targetRotY = 0;
let targetRotX = 0;
let flipped = false;
let downTime = 0;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pointerPosition(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  dragging = true; moved = false; downTime = performance.now();
  startX = lastX = event.clientX;
  startY = lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY) > 5) moved = true;
  targetRotY += dx * 0.012;
  targetRotX += dy * 0.008;
  targetRotX = THREE.MathUtils.clamp(targetRotX, -0.48, 0.48);
  velocityX = dx * 0.0018;
  velocityY = dy * 0.0012;
  lastX = event.clientX; lastY = event.clientY;
});

renderer.domElement.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (!moved && performance.now() - downTime < 450) {
    flipped = !flipped;
    targetRotY = flipped ? Math.PI : 0;
    velocityX = 0;
  }
});
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });

function resize() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
if (loading) loading.remove();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);

  if (!dragging) {
    targetRotY += velocityX;
    targetRotX += velocityY;
    velocityX *= 0.94;
    velocityY *= 0.94;
    targetRotX *= 0.985;
  }

  // The lanyard and card move together with a soft spring-like sway.
  const sway = Math.sin(performance.now() * 0.0017) * 0.035;
  rig.rotation.z += ((dragging ? targetRotY * 0.12 : sway + velocityX * 5) - rig.rotation.z) * 0.055;
  rig.rotation.x += (targetRotX - rig.rotation.x) * 0.12;
  cardPivot.rotation.y += (targetRotY - cardPivot.rotation.y) * 0.12;
  cardPivot.rotation.x += (-targetRotX * 0.45 - cardPivot.rotation.x) * 0.1;
  cardPivot.position.y = Math.sin(performance.now() * 0.002) * 0.035;

  renderer.render(scene, camera);
}
animate();
