/* Lumaki talking head: photo or selfie -> face scan -> floating 3D head with speech. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const FACE_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const LEFT_EYE = [33,160,158,133,153,144];
const RIGHT_EYE = [362,385,387,263,373,380];
const MOUTH = [61,146,91,181,84,17,314,405,321,375,291,308,324,318,402,317,14,87,178,88,95];

const state = {
  step: 'choose',
  human: null,
  renderer: null,
  scene: null,
  camera: null,
  controls: null,
  root: null,
  head: null,
  lids: [],
  mouth: null,
  jaw: null,
  basePositions: null,
  mouthWeights: null,
  clock: new THREE.Clock(),
  blink: 0,
  nextBlink: 1.6,
  speaking: false,
  mouthOpen: 0,
  mouthTarget: 0,
  visemeTimer: 0,
  stream: null,
  image: null,
  raf: 0,
};

const $ = (id) => document.getElementById(id);

function readyGate() {
  const gate = document.getElementById('gate');
  if (!gate) {
    document.body.classList.add('lh-ready');
    return;
  }
  const obs = new MutationObserver(() => {
    if (!document.getElementById('gate')) {
      document.body.classList.add('lh-ready');
      obs.disconnect();
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

function mountUi() {
  if ($('lh')) return;
  const launch = document.createElement('button');
  launch.id = 'lh-launch';
  launch.type = 'button';
  launch.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.2"/><path d="M6.5 19c.8-3 2.8-4.6 5.5-4.6S16.7 16 17.5 19"/><path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3"/></svg>Talking head';
  launch.addEventListener('click', openFlow);
  document.body.appendChild(launch);

  const root = document.createElement('div');
  root.id = 'lh';
  root.innerHTML = `
    <div class="lh-top">
      <div class="lh-brand"><b>Lumaki</b><span id="lh-kicker">Make a talking head from a photo</span></div>
      <button type="button" class="lh-ghost" id="lh-close">Close</button>
    </div>
    <div class="lh-steps" aria-hidden="true"><i data-s="choose"></i><i data-s="capture"></i><i data-s="work"></i><i data-s="meet"></i></div>
    <div class="lh-stage">
      <canvas id="lh-canvas" hidden></canvas>
      <div class="lh-panel" id="lh-panel"></div>
      <div class="lh-dock">
        <p class="lh-say" id="lh-say">Drag to turn the head. It floats, blinks, and talks with you.</p>
        <div class="lh-views">
          <button type="button" data-view="front">Front</button>
          <button type="button" data-view="side">Side</button>
          <button type="button" data-view="back">Back</button>
        </div>
        <form class="lh-chat" id="lh-form">
          <button type="button" id="lh-mic" title="Talk">Talk</button>
          <input id="lh-text" maxlength="400" placeholder="Type to your head…" aria-label="Type to your head">
          <button class="lh-primary" type="submit">Send</button>
        </form>
        <p class="lh-hint">Voice uses this browser. No key is required.</p>
      </div>
    </div>
    <input id="lh-file" type="file" accept="image/*">
    <input id="lh-shot" type="file" accept="image/*" capture="user">
  `;
  document.body.appendChild(root);

  $('lh-close').addEventListener('click', closeFlow);
  $('lh-file').addEventListener('change', onFile);
  $('lh-shot').addEventListener('change', onFile);
  $('lh-form').addEventListener('submit', onSend);
  $('lh-mic').addEventListener('click', toggleMic);
  root.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });
}

function setStep(step) {
  state.step = step;
  document.querySelectorAll('#lh .lh-steps i').forEach((dot) => {
    dot.classList.toggle('on', dot.dataset.s === step || order(dot.dataset.s) < order(step));
  });
  document.body.classList.toggle('lh-meet', step === 'meet');
  const canvas = $('lh-canvas');
  if (canvas) canvas.hidden = step !== 'meet';
  const panel = $('lh-panel');
  if (panel) panel.hidden = step === 'meet';
}

function order(step) {
  return { choose: 0, capture: 1, work: 2, meet: 3 }[step] ?? 0;
}

function panel(html) {
  $('lh-panel').innerHTML = html;
  $('lh-panel').hidden = false;
}

function openFlow() {
  mountUi();
  document.body.classList.add('lh-open');
  showChoose();
}

function closeFlow() {
  stopCamera();
  speechSynthesis.cancel();
  state.speaking = false;
  document.body.classList.remove('lh-open', 'lh-meet');
  if (state.raf) cancelAnimationFrame(state.raf);
  state.raf = 0;
}

function showChoose() {
  setStep('choose');
  $('lh-kicker').textContent = 'Make a talking head from a photo';
  panel(`
    <h2>Start with a face</h2>
    <p>Take a selfie or send a photo of one person. Lumaki scans the face on this device and builds a head you can turn all the way around.</p>
    <div class="lh-actions">
      <button type="button" class="lh-primary" id="lh-cam">Take a selfie</button>
      <button type="button" id="lh-upload">Send a photo</button>
    </div>
    <p class="lh-note">The photo stays on this device. A clear, front-facing picture works best.</p>
    <p class="lh-error" id="lh-err"></p>
  `);
  $('lh-cam').onclick = startCamera;
  $('lh-upload').onclick = () => $('lh-file').click();
}

async function startCamera() {
  setStep('capture');
  $('lh-kicker').textContent = 'Take a selfie';
  panel(`
    <h2>Look at the camera</h2>
    <p>Hold still, face the light, and keep one person in the picture.</p>
    <video id="lh-video" playsinline autoplay muted></video>
    <div class="lh-actions" style="margin-top:12px">
      <button type="button" class="lh-primary" id="lh-snap">Use this picture</button>
      <button type="button" id="lh-back">Back</button>
    </div>
    <p class="lh-error" id="lh-err"></p>
  `);
  $('lh-back').onclick = () => { stopCamera(); showChoose(); };
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    const video = $('lh-video');
    video.srcObject = state.stream;
    await video.play();
    $('lh-snap').onclick = snapCamera;
  } catch (err) {
    $('lh-err').textContent = 'The camera did not open. You can send a photo instead.';
    const actions = $('lh-panel').querySelector('.lh-actions');
    const upload = document.createElement('button');
    upload.type = 'button';
    upload.textContent = 'Send a photo';
    upload.onclick = () => $('lh-file').click();
    actions.appendChild(upload);
  }
}

function snapCamera() {
  const video = $('lh-video');
  if (!video || !video.videoWidth) return;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);
  stopCamera();
  canvas.toBlob((blob) => blob && processBlob(blob), 'image/jpeg', 0.92);
}

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
}

async function onFile(ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (file) await processBlob(file);
}

function showWork(label, pct) {
  setStep('work');
  $('lh-kicker').textContent = 'Building your head';
  if (!$('lh-worklabel')) {
    panel(`
      <div class="lh-load">
        <div class="lh-spin" aria-hidden="true"></div>
        <h2>Scanning the photo</h2>
        <p id="lh-worklabel">${label}</p>
        <div class="lh-bar"><i id="lh-workbar"></i></div>
      </div>
    `);
  }
  if ($('lh-worklabel')) $('lh-worklabel').textContent = label;
  if ($('lh-workbar')) $('lh-workbar').style.width = `${pct}%`;
}

async function processBlob(blob) {
  showWork('Opening the picture…', 12);
  try {
    const image = await blobToImage(blob);
    state.image = image;
    showWork('Looking for a face…', 32);
    const human = await getHuman();
    const result = await human.detect(image);
    const faces = (result.face || []).filter((f) => (f.score || f.boxScore || 0) > 0.5 && f.mesh && f.mesh.length >= 468);
    if (!faces.length) {
      showChoose();
      $('lh-err').textContent = 'No face found. Try a clearer photo with the face looking toward the camera.';
      return;
    }
    faces.sort((a, b) => (b.box[2] * b.box[3]) - (a.box[2] * a.box[3]));
    const face = faces[0];
    const extra = faces.length > 1;
    showWork('Reading the face and building the sides and back…', 62);
    await new Promise((r) => setTimeout(r, 30));
    const built = buildHead(image, face);
    showWork('Lighting the head…', 86);
    setStep('meet');
    await showHead(built);
    $('lh-kicker').textContent = 'Meet your head';
    $('lh-say').textContent = extra
      ? 'More than one face was in the picture, so Lumaki used the largest one. Drag to see the sides and back.'
      : 'Drag to turn the head. The face comes from your photo. The sides, ears, hair, and back are built to match.';
    speakLine('Hello. I am here, and I can talk with you.');
  } catch (err) {
    console.error(err);
    showChoose();
    $('lh-err').textContent = 'Something went wrong while scanning. Try another photo.';
  }
}

function blobToImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if ([...document.scripts].some((s) => s.src.endsWith(src))) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function getHuman() {
  if (state.human) return state.human;
  if (!window.Human) await loadScript('human.js');
  if (!window.FILES || !window.FILES['facemesh.json']) await loadScript('models.js');
  const Ctor = window.Human.Human || window.Human.default || window.Human;
  const human = new Ctor({
    modelBasePath: 'https://embedded.local/',
    backend: 'webgl',
    cacheSensitivity: 0,
    warmup: 'face',
    face: {
      enabled: true,
      detector: { rotation: true, maxDetected: 5, minConfidence: 0.5 },
      mesh: { enabled: true },
      iris: { enabled: false },
      description: { enabled: false },
      emotion: { enabled: false },
      antispoof: { enabled: false },
      liveness: { enabled: false },
    },
    body: { enabled: false },
    hand: { enabled: false },
    object: { enabled: false },
    gesture: { enabled: false },
    segmentation: { enabled: false },
  });
  await human.load();
  state.human = human;
  return human;
}

function sampleColor(image, points, fallback, rejectBright) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = image.naturalWidth || image.width;
  const h = canvas.height = image.naturalHeight || image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  let r = 0, g = 0, b = 0, n = 0;
  for (const [x, y] of points) {
    const px = Math.max(0, Math.min(w - 1, Math.round(x)));
    const py = Math.max(0, Math.min(h - 1, Math.round(y)));
    const d = ctx.getImageData(px, py, 1, 1).data;
    const sum = d[0] + d[1] + d[2];
    if (sum < 36) continue;
    if (rejectBright && sum > 620) continue;
    r += d[0]; g += d[1]; b += d[2]; n++;
  }
  if (!n) return fallback.clone ? fallback.clone() : fallback;
  return new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
}

function meshPoints(face) {
  return face.mesh.map((p) => ({ x: p[0], y: p[1], z: p[2] || 0 }));
}

function buildHead(image, face) {
  const pts = meshPoints(face);
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;
  const oval = FACE_OVAL.map((i) => pts[i]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of oval) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const faceW = Math.max(40, maxX - minX);
  const faceH = Math.max(40, maxY - minY);

  const cheek = [pts[50], pts[280], pts[205], pts[425]].filter(Boolean).map((p) => [p.x, p.y]);
  const skin = sampleColor(image, cheek, new THREE.Color('#c99578'));
  const brow = pts[10];
  const hairPts = [];
  for (let i = -4; i <= 4; i++) {
    hairPts.push([brow.x + i * faceW * 0.05, brow.y - faceH * 0.08]);
    hairPts.push([brow.x + i * faceW * 0.04, brow.y - faceH * 0.14]);
  }
  const hair = sampleColor(image, hairPts, skin.clone().offsetHSL(0.02, 0.05, -0.22), true);

  const nose = pts[1];
  const cheekZ = (pts[234].z + pts[454].z) / 2;
  // Human mesh z grows away from the camera, so the nose is usually the smaller z.
  const zSign = nose.z <= cheekZ ? -1 : 1;

  const positions = [];
  const uvs = [];
  const indexOf = new Map();
  const used = new Set();

  const addVert = (p, u, v) => {
    const key = `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    if (indexOf.has(key)) return indexOf.get(key);
    const id = positions.length / 3;
    positions.push((p.x - cx) / faceW, -(p.y - cy) / faceW, ((zSign * (p.z - nose.z)) / faceW) * 0.32);
    uvs.push(u, v);
    indexOf.set(key, id);
    return id;
  };

  const faceIds = pts.map((p) => addVert(p, p.x / imgW, 1 - p.y / imgH));
  const tris = delaunay(pts.map((p) => [p.x, p.y]));
  const indices = [];
  const ovalPoly = oval.map((p) => [p.x, p.y]);
  for (const [a, b, c] of tris) {
    const mx = (pts[a].x + pts[b].x + pts[c].x) / 3;
    const my = (pts[a].y + pts[b].y + pts[c].y) / 3;
    if (!pointInPoly(mx, my, ovalPoly)) continue;
    let ia = faceIds[a], ib = faceIds[b], ic = faceIds[c];
    const ax = positions[ia * 3], ay = positions[ia * 3 + 1];
    const bx = positions[ib * 3], by = positions[ib * 3 + 1];
    const cx2 = positions[ic * 3], cy2 = positions[ic * 3 + 1];
    const wind = (bx - ax) * (cy2 - ay) - (by - ay) * (cx2 - ax);
    if (wind < 0) { const t = ib; ib = ic; ic = t; }
    indices.push(ia, ib, ic);
    used.add(a); used.add(b); used.add(c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const tex = new THREE.Texture(image);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.0,
    envMapIntensity: 0.35,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0.22,
  });
  const faceMesh = new THREE.Mesh(geo, faceMat);
  faceMesh.position.z = 0.012;
  faceMesh.castShadow = true;
  faceMesh.receiveShadow = true;

  geo.computeBoundingBox();
  const shell = makeShell(geo.boundingBox, skin, hair);
  const skirt = makeSkirt(oval, pts, cx, cy, faceW, zSign, nose, geo.boundingBox, shell.mesh, skin);
  const ears = makeEars(geo.boundingBox, skin);
  const neck = makeNeck(geo.boundingBox, skin);
  const lids = makeLids(pts, cx, cy, faceW, skin);
  const mouth = makeMouth(pts, cx, cy, faceW);

  const group = new THREE.Group();
  group.add(shell.mesh, skirt, faceMesh, ears, neck, mouth.mesh, ...lids);

  const mouthWeights = new Float32Array(positions.length / 3);
  const mouthCenter = pts[13];
  for (let i = 0; i < pts.length; i++) {
    const dx = (pts[i].x - mouthCenter.x) / faceW;
    const dy = (pts[i].y - mouthCenter.y) / faceW;
    const d = Math.hypot(dx, dy);
    mouthWeights[faceIds[i]] = Math.max(0, 1 - d / 0.28) * (pts[i].y >= mouthCenter.y - faceH * 0.02 ? 1 : 0.25);
  }

  return {
    group,
    faceMesh,
    lids,
    mouth: mouth.mesh,
    jaw: mouth.jaw,
    basePositions: Float32Array.from(positions),
    mouthWeights,
    skin,
  };
}

function makeShell(faceBox, skin, hair) {
  const width = Math.max(0.7, faceBox.max.x - faceBox.min.x);
  const height = Math.max(0.8, faceBox.max.y - faceBox.min.y);
  const geo = new THREE.SphereGeometry(0.5, 48, 36);
  const pos = geo.attributes.position;
  const colors = [];
  const hairColor = hair.clone();
  hair.offsetHSL(0, 0.02, -0.08);
  const hairL = hairColor.getHSL({ h: 0, s: 0, l: 0 }).l;
  const skinL = skin.getHSL({ h: 0, s: 0, l: 0 }).l;
  if (hairL > skinL - 0.06) hairColor.copy(skin).offsetHSL(0.01, 0.02, -0.18);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (z < 0) z *= 0.9;
    if (y < -0.05) x *= 1 - Math.min(0.22, (-0.05 - y) * 0.28);
    if (y > 0.15) y *= 1.04;
    pos.setXYZ(i, x, y, z);
    const hairHere = y > 0.08 || (z < -0.05 && y > -0.08);
    const c = hairHere ? hairColor : skin;
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    metalness: 0,
    envMapIntensity: 0.38,
  }));
  mesh.scale.set(width * 1.16, height * 1.24, width * 1.2);
  const radiusZ = 0.5 * mesh.scale.z;
  mesh.position.set(
    (faceBox.min.x + faceBox.max.x) / 2,
    (faceBox.min.y + faceBox.max.y) / 2 + height * 0.05,
    faceBox.min.z - radiusZ + 0.02
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh };
}

function makeSkirt(oval, pts, cx, cy, faceW, zSign, nose, faceBox, skull, skin) {
  const positions = [];
  const indices = [];
  const n = oval.length;
  for (let i = 0; i < n; i++) {
    const p = oval[i];
    const x = (p.x - cx) / faceW;
    const y = -((p.y - cy) / faceW);
    const z = ((zSign * (p.z - nose.z)) / faceW) * 0.32 + 0.012;
    positions.push(x, y, z);
    positions.push(x * 0.92, y * 0.96, skull.position.z);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = ((i + 1) % n) * 2;
    const d = c + 1;
    indices.push(a, c, b, c, d, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: skin,
    roughness: 0.66,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  }));
  mesh.castShadow = true;
  return mesh;
}

function makeEars(faceBox, skin) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.64, metalness: 0, envMapIntensity: 0.4 });
  const midY = (faceBox.min.y + faceBox.max.y) / 2;
  const midZ = faceBox.min.z - 0.04;
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 14), mat);
    ear.scale.set(0.42, 1.15, 0.72);
    ear.position.set(side * (Math.max(Math.abs(faceBox.min.x), Math.abs(faceBox.max.x)) + 0.01), midY + 0.02, midZ);
    ear.castShadow = true;
    group.add(ear);
  }
  return group;
}

function makeNeck(faceBox, skin) {
  const mat = new THREE.MeshStandardMaterial({ color: skin.clone().offsetHSL(0, 0, -0.04), roughness: 0.66, metalness: 0 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.36, 24), mat);
  neck.position.set(0, faceBox.min.y - 0.16, faceBox.min.z - 0.08);
  neck.castShadow = true;
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), mat);
  shoulder.scale.set(1.45, 0.34, 0.72);
  shoulder.position.set(0, neck.position.y - 0.2, neck.position.z);
  shoulder.castShadow = true;
  const group = new THREE.Group();
  group.add(neck, shoulder);
  return group;
}

function makeLids(pts, cx, cy, faceW, skin) {
  const lids = [];
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.55, metalness: 0 });
  for (const eye of [LEFT_EYE, RIGHT_EYE]) {
    let x = 0, y = 0, n = 0;
    for (const i of eye) { x += pts[i].x; y += pts[i].y; n++; }
    x /= n; y /= n;
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), mat);
    lid.scale.set(1.15, 0.08, 0.45);
    lid.position.set((x - cx) / faceW, -((y - cy) / faceW), 0.02);
    lid.visible = false;
    lid.userData.closed = 0.72;
    lids.push(lid);
  }
  return lids;
}

function makeMouth(pts, cx, cy, faceW) {
  const upper = pts[13];
  const lower = pts[14];
  const mat = new THREE.MeshStandardMaterial({ color: '#3a1816', roughness: 0.45, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat);
  mesh.scale.set(1.15, 0.02, 0.28);
  mesh.visible = false;
  mesh.position.set(((upper.x + lower.x) / 2 - cx) / faceW, -(((upper.y + lower.y) / 2 - cy) / faceW), 0.0);
  const jaw = mesh;
  return { mesh, jaw };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function delaunay(points) {
  const n = points.length;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  const dx = maxX - minX, dy = maxY - minY;
  const d = Math.max(dx, dy) * 10;
  const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  const verts = points.map((p) => p.slice());
  verts.push([mx - d, my - d], [mx, my + d], [mx + d, my - d]);
  let tris = [[n, n + 1, n + 2]];

  const circ = (t, p) => {
    const a = verts[t[0]], b = verts[t[1]], c = verts[t[2]];
    const ax = a[0] - p[0], ay = a[1] - p[1];
    const bx = b[0] - p[0], by = b[1] - p[1];
    const cx = c[0] - p[0], cy = c[1] - p[1];
    const det = (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay);
    const orient = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return orient > 0 ? det > 0 : det < 0;
  };

  for (let i = 0; i < n; i++) {
    const p = verts[i];
    const bad = [];
    for (const t of tris) if (circ(t, p)) bad.push(t);
    const edges = [];
    for (const t of bad) {
      for (const e of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
        const key = e[0] < e[1] ? `${e[0]}:${e[1]}` : `${e[1]}:${e[0]}`;
        const found = edges.find((x) => x.key === key);
        if (found) found.n++;
        else edges.push({ key, e, n: 1 });
      }
    }
    tris = tris.filter((t) => !bad.includes(t));
    for (const edge of edges) if (edge.n === 1) tris.push([edge.e[0], edge.e[1], i]);
  }
  return tris.filter((t) => t[0] < n && t[1] < n && t[2] < n);
}

async function showHead(built) {
  ensureRenderer();
  if (state.root) {
    state.scene.remove(state.root);
  }
  state.root = new THREE.Group();
  state.head = built.group;
  state.root.add(built.group);
  state.scene.add(state.root);
  state.lids = built.lids;
  state.mouth = built.mouth;
  state.jaw = built.jaw;
  state.basePositions = built.basePositions;
  state.mouthWeights = built.mouthWeights;
  state.faceMesh = built.faceMesh;
  state.controls.target.set(0, -0.05, 0);
  setView('front');
  resize();
  requestAnimationFrame(resize);
  if (!state.raf) loop();
}

function ensureRenderer() {
  if (state.renderer) {
    resize();
    return;
  }
  const canvas = $('lh-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  state.renderer = renderer;

  const scene = new THREE.Scene();
  state.scene = scene;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  camera.position.set(0, -0.02, 3.05);
  state.camera = camera;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x2a211c, 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e8, 1.05);
  key.position.set(1.4, 2.2, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 8;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xb9c7ff, 0.35);
  fill.position.set(-2.2, 0.6, 1.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd2a8, 0.55);
  rim.position.set(-0.4, 1.2, -2.2);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 48),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.05;
  ground.receiveShadow = true;
  scene.add(ground);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.4;
  controls.maxDistance = 3.6;
  controls.minPolarAngle = 0.7;
  controls.maxPolarAngle = 2.3;
  controls.target.set(0, -0.05, 0);
  state.controls = controls;

  window.addEventListener('resize', resize);
  resize();
}

function resize() {
  if (!state.renderer) return;
  const canvas = $('lh-canvas');
  const w = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight;
  state.renderer.setSize(w, h, false);
  state.camera.aspect = w / Math.max(1, h);
  state.camera.updateProjectionMatrix();
}

function setView(name) {
  if (!state.camera || !state.controls) return;
  const dist = 3.05;
  if (name === 'side') state.camera.position.set(dist, 0.02, 0);
  else if (name === 'back') state.camera.position.set(0, 0.08, -dist);
  else state.camera.position.set(0, 0.02, dist);
  state.controls.target.set(0, -0.05, 0);
  state.controls.update();
}

function loop() {
  state.raf = requestAnimationFrame(loop);
  if (!state.renderer || document.body.classList.contains('lh-open') === false) return;
  const dt = Math.min(0.05, state.clock.getDelta());
  const t = state.clock.elapsedTime;
  if (state.root) {
    state.root.position.y = Math.sin(t * 1.15) * 0.035;
    state.root.rotation.y = Math.sin(t * 0.45) * 0.08;
    state.root.rotation.x = Math.sin(t * 0.7) * 0.025;
  }
  state.nextBlink -= dt;
  if (state.nextBlink <= 0) {
    state.blink = 1;
    state.nextBlink = 2.2 + Math.random() * 2.8;
  }
  if (state.blink > 0) state.blink = Math.max(0, state.blink - dt * 7);
  const lidClose = state.blink > 0.45 ? (1 - state.blink) / 0.55 : state.blink / 0.45;
  for (const lid of state.lids) {
    lid.visible = lidClose > 0.04;
    lid.scale.y = 0.08 + lidClose * lid.userData.closed;
  }

  state.mouthOpen += (state.mouthTarget - state.mouthOpen) * Math.min(1, dt * 14);
  if (state.mouth) {
    state.mouth.visible = state.mouthOpen > 0.08;
    state.mouth.scale.y = 0.08 + state.mouthOpen * 0.7;
  }
  applyMouth(state.mouthOpen);

  state.controls.update();
  state.renderer.render(state.scene, state.camera);
}

function applyMouth(amount) {
  if (!state.faceMesh || !state.basePositions) return;
  const pos = state.faceMesh.geometry.attributes.position;
  for (let i = 0; i < state.mouthWeights.length; i++) {
    const w = state.mouthWeights[i];
    pos.setY(i, state.basePositions[i * 3 + 1] - amount * 0.045 * w);
    pos.setZ(i, state.basePositions[i * 3 + 2] + amount * 0.012 * w);
  }
  pos.needsUpdate = true;
}

function speakLine(text) {
  if (!text) return;
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  const voices = speechSynthesis.getVoices();
  const pick = voices.find((v) => /en(-|_)US/i.test(v.lang) && /female|samantha|google/i.test(v.name))
    || voices.find((v) => /^en/i.test(v.lang));
  if (pick) utter.voice = pick;
  state.speaking = true;
  state.visemeTimer = 0;
  utter.onboundary = () => { state.mouthTarget = 0.35 + Math.random() * 0.65; };
  utter.onend = () => { state.speaking = false; state.mouthTarget = 0; };
  utter.onerror = () => { state.speaking = false; state.mouthTarget = 0; };
  speechSynthesis.speak(utter);
  pulseMouth(text);
}

function pulseMouth(text) {
  const started = performance.now();
  const dur = Math.max(900, text.length * 55);
  const tick = () => {
    if (!state.speaking) { state.mouthTarget = 0; return; }
    const u = (performance.now() - started) / dur;
    const wave = Math.abs(Math.sin(u * Math.PI * Math.max(4, text.split(/\s+/).length * 1.6)));
    state.mouthTarget = 0.15 + wave * 0.75;
    if (u < 1.15) requestAnimationFrame(tick);
    else state.mouthTarget = 0;
  };
  tick();
}

function replyFor(text) {
  const q = text.trim();
  const low = q.toLowerCase();
  if (!q) return 'I am listening.';
  if (/^(hi|hello|hey)\b/.test(low)) return 'Hello. It is good to see you. What would you like to talk about?';
  if (/your name|who are you/.test(low)) return 'I am Lumaki, the talking head made from this photo.';
  if (/how are you/.test(low)) return 'I am well, and glad to be talking with you.';
  if (/thank/.test(low)) return 'You are welcome.';
  if (/bye|goodbye/.test(low)) return 'Goodbye for now. I will be here when you come back.';
  if (/\?$/.test(q)) return `That is a good question. I heard you ask: ${q} I can keep talking while we look at it together.`;
  return `I heard you say: ${q}. Tell me more, or ask me something.`;
}

async function askExistingBrain(text) {
  const typed = document.getElementById('typed');
  const form = document.getElementById('typeform');
  const say = document.getElementById('saytext');
  if (!typed || !form || !say) return null;
  const before = say.textContent || '';
  typed.value = text;
  form.requestSubmit();
  const started = Date.now();
  while (Date.now() - started < 12000) {
    await new Promise((r) => setTimeout(r, 250));
    const now = (say.textContent || '').trim();
    if (now && now !== before && now !== text) return now;
  }
  return null;
}

async function onSend(ev) {
  ev.preventDefault();
  const input = $('lh-text');
  const text = (input.value || '').trim();
  if (!text) return;
  input.value = '';
  $('lh-say').className = 'lh-say you';
  $('lh-say').textContent = text;
  let answer = null;
  try { answer = await askExistingBrain(text); } catch (err) { answer = null; }
  if (!answer) answer = replyFor(text);
  $('lh-say').className = 'lh-say';
  $('lh-say').textContent = answer;
  speakLine(answer);
}

let recog = null;
function toggleMic() {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) {
    $('lh-say').textContent = 'This browser cannot listen. Type a message instead.';
    return;
  }
  if (recog) {
    recog.stop();
    recog = null;
    $('lh-mic').textContent = 'Talk';
    return;
  }
  recog = new Rec();
  recog.lang = 'en-US';
  recog.interimResults = false;
  recog.onresult = (ev) => {
    const text = ev.results[0][0].transcript;
    $('lh-text').value = text;
    $('lh-form').requestSubmit();
  };
  recog.onend = () => { recog = null; $('lh-mic').textContent = 'Talk'; };
  $('lh-mic').textContent = 'Listening';
  recog.start();
}

function boot() {
  mountUi();
  readyGate();
  if (window.LUMAKI_HEAD_TEST) {
    document.body.classList.add('lh-ready');
    openFlow();
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

window.LumakiHead = {
  open: openFlow,
  close: closeFlow,
  setView,
  processBlob,
  state,
};
