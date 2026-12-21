import * as THREE from 'three';

const stage = document.querySelector('#card-stage');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0.15, 9.4);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd5a9c4, 2.0));
const key = new THREE.DirectionalLight(0xffffff, 3.2);
key.position.set(-3, 5, 7); scene.add(key);
const glow = new THREE.PointLight(0xffa4ce, 18, 12);
glow.position.set(3, 1, 4); scene.add(glow);

const rig = new THREE.Group(); scene.add(rig);
const cardPivot = new THREE.Group(); rig.add(cardPivot);
const mat = (color, metalness=0.1, roughness=0.4) => new THREE.MeshStandardMaterial({color,metalness,roughness});
const gold = mat('#d7b18f',0.85,0.22);
const pink = mat('#d987b0',0.45,0.3);
const pale = mat('#fff0f7',0.12,0.3);
const white = mat('#fffafd',0.05,0.45);
const ink = mat('#69465b',0.05,0.6);

function roundedShape(w,h,r){
  const s=new THREE.Shape();
  s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
  s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
  s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
  s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;
}
function roundedBox(w,h,r,d,material){
  const g=new THREE.ExtrudeGeometry(roundedShape(w,h,r),{depth:d,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.02,curveSegments:12});
  g.center();const m=new THREE.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;return m;
}
function photoTexture(kind){
  const c=document.createElement('canvas');c.width=600;c.height=760;
  const x=c.getContext('2d');
  const grad=x.createLinearGradient(0,0,600,760);
  if(kind==='front'){grad.addColorStop(0,'#f8d9e8');grad.addColorStop(1,'#cdbce9');}
  else{grad.addColorStop(0,'#d9c9ee');grad.addColorStop(1,'#f7d7e7');}
  x.fillStyle=grad;x.fillRect(0,0,600,760);
  for(let i=0;i<18;i++){x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.arc((i*137)%600,(i*191)%760,18+(i%4)*9,0,Math.PI*2);x.fill();}
  if(kind==='front'){
    x.fillStyle='#805b78';x.beginPath();x.ellipse(300,305,145,185,0,0,Math.PI*2);x.fill();
    x.fillStyle='#f0c7b9';x.beginPath();x.ellipse(300,325,105,140,0,0,Math.PI*2);x.fill();
    x.fillStyle='#805b78';x.beginPath();x.ellipse(300,235,118,95,0,Math.PI,Math.PI*2);x.fill();
    x.fillStyle='#d47da8';x.beginPath();x.ellipse(300,690,230,170,0,Math.PI,Math.PI*2);x.fill();
    x.fillStyle='#fff';x.font='bold 34px Arial';x.textAlign='center';x.fillText('YOUR PHOTO',300,735);
  }else{
    x.fillStyle='rgba(255,255,255,.72)';x.beginPath();x.roundRect(55,65,490,630,34);x.fill();
    x.textAlign='center';x.fillStyle='#a45f86';x.font='bold 48px Arial';x.fillText('A LITTLE',300,180);x.fillText('MOMENT',300,238);
    x.font='190px Georgia';x.fillStyle='#d47da8';x.fillText('✿',300,455);
    x.font='28px Arial';x.fillStyle='#88647b';x.fillText('YOUR SECOND PHOTO',300,570);
    x.font='24px Arial';x.fillText('Keep your sparkle ♡',300,625);
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function planePhoto(texture,w,h){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  return m;
}
function textPlane(text,color,width,y,size=64){
  const c=document.createElement('canvas');c.width=1024;c.height=180;
  const ctx=c.getContext('2d');ctx.clearRect(0,0,1024,180);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${size}px Arial`;ctx.fillText(text,512,90,980);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.176),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
  mesh.position.set(0,y,.12);return mesh;
}

// Retractable fabric lanyard: its lower endpoint moves as the user pulls.
let pull=0;
const strapGroup=new THREE.Group();rig.add(strapGroup);
const strapMaterial=new THREE.MeshStandardMaterial({color:'#d985ae',roughness:.48,metalness:.05});
let strapMesh;
function rebuildStrap(){
  if(strapMesh){strapGroup.remove(strapMesh);strapMesh.geometry.dispose();}
  const endY=1.35-pull;
  const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.2,4.65,0),new THREE.Vector3(-.18,3.65,0),
    new THREE.Vector3(-.1,2.6-pull*.25,0),new THREE.Vector3(0,endY,0)
  ]);
  strapMesh=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.105,12,false),strapMaterial);
  strapMesh.castShadow=true;strapGroup.add(strapMesh);
}
rebuildStrap();

const reel=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.13,48),mat('#f5dce8',.55,.3));
reel.rotation.x=Math.PI/2;reel.position.set(-.2,4.65,-.02);rig.add(reel);
const reelFace=new THREE.Mesh(new THREE.CircleGeometry(.17,40),white);reelFace.position.set(-.2,4.65,.06);rig.add(reelFace);
const reelFlower=new THREE.Mesh(new THREE.TorusGeometry(.07,.018,8,24),gold);reelFlower.position.set(-.2,4.65,.08);rig.add(reelFlower);

const hook=new THREE.Mesh(new THREE.TorusGeometry(.15,.035,12,28),gold);hook.position.set(0,1.28,.04);rig.add(hook);
const clip=new THREE.Mesh(new THREE.BoxGeometry(.18,.24,.09),gold);clip.position.set(0,1.08,.04);rig.add(clip);

const card=roundedBox(2.48,3.35,.16,.14,mat('#d8a7c0',.65,.25));
cardPivot.add(card);card.position.y=-.62;
const faceFront=new THREE.Group();faceFront.position.set(0,-.62,.085);cardPivot.add(faceFront);
const frontPanel=roundedBox(2.36,3.23,.13,.015,pale);frontPanel.position.z=.01;faceFront.add(frontPanel);
const frontPhoto=planePhoto(photoTexture('front'),1.82,2.28);frontPhoto.position.set(0,.12,.065);faceFront.add(frontPhoto);
faceFront.add(textPlane('YOUR NAME','#774d68',1.95,-1.22,65));
faceFront.add(textPlane('CREATIVE • DREAMER','#a56d8d',1.85,-1.48,36));
const topBand=new THREE.Mesh(new THREE.BoxGeometry(2.25,.36,.025),pink);topBand.position.set(0,1.39,.05);faceFront.add(topBand);
faceFront.add(textPlane('MY LITTLE ID','#fffafd',1.7,1.39,.1,64));
const smallHeart=new THREE.Mesh(new THREE.TorusGeometry(.07,.018,8,24),gold);smallHeart.position.set(.98,1.43,.08);faceFront.add(smallHeart);

const faceBack=new THREE.Group();faceBack.position.set(0,-.62,-.085);faceBack.rotation.y=Math.PI;cardPivot.add(faceBack);
const backPanel=roundedBox(2.36,3.23,.13,.015,white);backPanel.position.z=-.01;faceBack.add(backPanel);
const backPhoto=planePhoto(photoTexture('back'),1.82,2.28);backPhoto.position.set(0,.12,-.065);faceBack.add(backPhoto);
faceBack.add(textPlane('MY OTHER SIDE','#9b6483',1.95,-1.22,55));
faceBack.add(textPlane('A LITTLE MEMORY ♡','#ad7b98',1.8,-1.48,35));
const eyelet=new THREE.Mesh(new THREE.TorusGeometry(.12,.025,10,24),gold);eyelet.position.set(0,1.08,.13);cardPivot.add(eyelet);

let dragging=false,dragMode='none',startY=0,lastY=0,startX=0,lastX=0,moved=false,downAt=0;
let pull=0, pullVelocity=0, pullTarget=0;
let rotTarget=0,rotXTarget=0,flipped=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

renderer.domElement.addEventListener('pointerdown',e=>{
  dragging=true;moved=false;downAt=performance.now();startY=lastY=e.clientY;startX=lastX=e.clientX;
  // Lower half is the card; upper half is the hanging strap.
  const rect=stage.getBoundingClientRect();
  const localY=(e.clientY-rect.top)/rect.height;
  dragMode=localY<.52?'pull':'card';
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const dx=e.clientX-lastX,dy=e.clientY-lastY;
  if(Math.abs(e.clientX-startX)+Math.abs(e.clientY-startY)>6)moved=true;
  if(dragMode==='pull'){
    // Follow the pointer continuously; no short fixed pull distance.
    pull=Math.max(0,Math.min(4.2,pull+dy*.014));
    pullVelocity=dy*.014*18;
  }else{
    rotTarget+=dx*.012;
    rotXTarget=clamp(rotXTarget+dy*.006,-.38,.38);
  }
  lastX=e.clientX;lastY=e.clientY;
});
function release(){
  if(!dragging)return;
  dragging=false;
  if(!moved&&performance.now()-downAt<420&&dragMode==='card'){
    flipped=!flipped;
    rotTarget=flipped?Math.PI:0;
  }
}
renderer.domElement.addEventListener('pointerup',release);
renderer.domElement.addEventListener('pointercancel',release);

function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
const loading=document.querySelector('.loading');if(loading)loading.remove();
const clock=new THREE.Clock();
let previousTime=performance.now();
function animate(){
  requestAnimationFrame(animate);
  const now=performance.now();
  const dt=Math.min((now-previousTime)/1000,.035);
  previousTime=now;

  // Elastic retractable cord: stretches while held, then bounces and settles on release.
  if(!dragging){
    const spring=34;
    const damping=7.2;
    const acceleration=(-spring*pull)-(damping*pullVelocity);
    pullVelocity+=acceleration*dt;
    pull+=pullVelocity*dt;
    if(pull<0){pull=0;pullVelocity=Math.abs(pullVelocity)*.28;}
    if(pull<.002&&Math.abs(pullVelocity)<.025){pull=0;pullVelocity=0;}
  }

  rebuildStrap();
  const t=now*.001;
  const sway=Math.sin(t*2.1)*.025 + Math.sin(t*4.2)*.012;
  rig.rotation.z+=(sway-rig.rotation.z)*.07;
  rig.rotation.x+=(rotXTarget-rig.rotation.x)*.08;
  cardPivot.rotation.y+=(rotTarget-cardPivot.rotation.y)*.1;
  cardPivot.rotation.x+=(-rotXTarget*.35-cardPivot.rotation.x)*.08;

  // Pull moves the card downward while the strap lengthens.
  cardPivot.position.y=-pull;
  hook.position.y=1.28-pull;
  clip.position.y=1.08-pull;
  renderer.render(scene,camera);
}
animate();
