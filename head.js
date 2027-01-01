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
  holdStill: false,
  viewName: 'front',
  frameDist: 2.6,
  frameTarget: new THREE.Vector3(0, -0.02, 0),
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
          <button type="button" id="lh-new">New photo</button>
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
  $('lh-new').addEventListener('click', () => {
    speechSynthesis.cancel();
    state.speaking = false;
    showChoose();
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
    showWork(extra ? 'More than one face. Using the largest one…' : 'Reading the face and building the sides and back…', 62);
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

function readPixels(image) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = image.naturalWidth || image.width;
  const h = canvas.height = image.naturalHeight || image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  return { w, h, data: ctx.getImageData(0, 0, w, h).data };
}

function samplePixel(pixels, x, y) {
  const { w, h, data } = pixels;
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(h - 1, Math.floor(y)));
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = Math.max(0, Math.min(1, x - x0));
  const ty = Math.max(0, Math.min(1, y - y0));
  const at = (px, py) => {
    const i = (py * w + px) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1);
  const mix = (p, q, t) => p + (q - p) * t;
  return [
    mix(mix(a[0], b[0], tx), mix(c[0], d[0], tx), ty),
    mix(mix(a[1], b[1], tx), mix(c[1], d[1], tx), ty),
    mix(mix(a[2], b[2], tx), mix(c[2], d[2], tx), ty),
  ];
}

function averageColor(samples, fallback) {
  if (!samples.length) return fallback.slice();
  let r = 0, g = 0, b = 0;
  for (const s of samples) { r += s[0]; g += s[1]; b += s[2]; }
  return [r / samples.length, g / samples.length, b / samples.length];
}

function sampleRegion(pixels, points, fallback, mode) {
  const picked = [];
  for (const [x, y] of points) {
    const c = samplePixel(pixels, x, y);
    const sum = c[0] + c[1] + c[2];
    if (sum < 28 || sum > 720) continue;
    picked.push(c);
  }
  if (picked.length < 3) return fallback.slice();
  if (mode === 'dark') {
    picked.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    return averageColor(picked.slice(0, Math.max(3, Math.floor(picked.length * 0.4))), fallback);
  }
  return averageColor(picked, fallback);
}

function meshPoints(face) {
  return face.mesh.map((p) => ({ x: p[0], y: p[1], z: p[2] || 0 }));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sculptHeadPoint(x, y, z) {
  // Unit sphere -> a head: narrower than a ball, fuller at the back, tapered jaw.
  let px = x * 0.62;
  let py = y * 1.08;
  let pz = z * 0.74;

  if (py > 0.18) {
    const t = smoothstep(0.18, 1.02, py);
    px *= 1 + t * 0.05;
    pz *= 1 + t * 0.04;
  }

  // Back of the skull.
  if (pz < -0.08 && py > -0.25) {
    const back = smoothstep(-0.08, -0.62, pz);
    const high = smoothstep(-0.25, 0.35, py);
    pz -= back * high * 0.07;
    px *= 1 + back * high * 0.03;
  }

  // Flatten the face so the portrait sits on a face, not a ball.
  if (pz > 0.22 && py > -0.42 && py < 0.48 && Math.abs(px) < 0.42) {
    const face = smoothstep(0.22, 0.52, pz) * (1 - smoothstep(0.28, 0.42, Math.abs(px)));
    pz = pz * (1 - face * 0.10) + 0.46 * face * 0.10;
  }

  // Temples sit in a little.
  if (py > 0.08 && py < 0.42 && Math.abs(px) > 0.34) {
    const t = smoothstep(0.34, 0.56, Math.abs(px));
    px *= 1 - t * 0.06;
  }

  // Jaw and chin.
  if (py < 0.02) {
    const t = smoothstep(0.02, -0.78, py);
    px *= 1 - t * 0.18;
    if (pz > 0.05) pz += t * 0.035;
    if (pz < -0.05) pz *= 1 - t * 0.08;
  }
  if (py < -0.48 && pz > 0.08 && Math.abs(px) < 0.22) {
    const t = smoothstep(-0.48, -0.92, py);
    pz += t * 0.045;
    py -= t * 0.015;
  }

  // Under the jaw, the form narrows toward the neck without pinching to a point.
  if (py < -0.74) {
    const t = smoothstep(-0.74, -1.08, py);
    px *= 1 - t * 0.20;
    pz *= 1 - t * 0.12;
    pz -= t * 0.04;
  }
  return [px, py, pz];
}

function addFaceRelief(geo, relief) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (z < 0.04) continue;
    const nose = Math.exp(-((x - relief.noseX) ** 2) / (2 * 0.055 ** 2) - ((y - relief.noseY) ** 2) / (2 * 0.10 ** 2));
    const bridge = Math.exp(-((x - relief.noseX) ** 2) / (2 * 0.038 ** 2) - ((y - (relief.noseY + 0.13)) ** 2) / (2 * 0.11 ** 2));
    const lips = Math.exp(-((x - relief.mouthX) ** 2) / (2 * 0.10 ** 2) - ((y - relief.mouthY) ** 2) / (2 * 0.038 ** 2));
    const chin = Math.exp(-((x - relief.mouthX) ** 2) / (2 * 0.09 ** 2) - ((y - (relief.mouthY - 0.15)) ** 2) / (2 * 0.055 ** 2));
    const brow = Math.exp(-((y - (relief.eyeY + 0.07)) ** 2) / (2 * 0.035 ** 2)) * (1 - smoothstep(0.16, 0.34, Math.abs(x)));
    const socketL = Math.exp(-((x - relief.eyeLX) ** 2) / (2 * 0.055 ** 2) - ((y - relief.eyeY) ** 2) / (2 * 0.032 ** 2));
    const socketR = Math.exp(-((x - relief.eyeRX) ** 2) / (2 * 0.055 ** 2) - ((y - relief.eyeY) ** 2) / (2 * 0.032 ** 2));
    const cheekL = Math.exp(-((x - relief.eyeLX) ** 2) / (2 * 0.08 ** 2) - ((y - (relief.eyeY - 0.12)) ** 2) / (2 * 0.06 ** 2));
    const cheekR = Math.exp(-((x - relief.eyeRX) ** 2) / (2 * 0.08 ** 2) - ((y - (relief.eyeY - 0.12)) ** 2) / (2 * 0.06 ** 2));
    z += nose * relief.noseAmt + bridge * relief.noseAmt * 0.42 + lips * 0.022 + chin * 0.028;
    z += brow * 0.028 + (cheekL + cheekR) * 0.02;
    z -= (socketL + socketR) * 0.028;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
}

function hairAmount(x, y, z, hairlineY) {
  const ax = Math.abs(x);
  const back = smoothstep(0.22, -0.42, z);
  const side = smoothstep(0.22, 0.50, ax);
  let line = hairlineY;
  line -= side * 0.28;
  line -= back * 0.55;
  const crown = 1 - smoothstep(0.0, 0.18, ax);
  line += crown * (1 - back) * 0.025;
  // Keep hair off the ears.
  const earBand = smoothstep(0.46, 0.58, ax) * (1 - back) * smoothstep(0.18, -0.05, y) * smoothstep(-0.28, -0.08, y);
  const amt = smoothstep(line - 0.20, line + 0.12, y);
  return amt * (1 - earBand * 0.85);
}

function addHairVolume(geo, hairlineY) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const amt = hairAmount(x, y, z, hairlineY);
    if (amt < 0.02) continue;
    const len = Math.hypot(x, y, z) || 1;
    const push = amt * 0.024;
    pos.setXYZ(i, x + (x / len) * push, y + (y / len) * push * 0.7, z + (z / len) * push);
  }
  pos.needsUpdate = true;
}

function makeHeadGeometry(relief, hairlineY) {
  const geo = new THREE.SphereGeometry(1, 112, 84);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = sculptHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i));
    pos.setXYZ(i, x, y, z);
  }
  addFaceRelief(geo, relief);
  addHairVolume(geo, hairlineY);
  geo.computeVertexNormals();
  return geo;
}

function photoToHead(px, py, map) {
  return {
    x: ((px - map.cx) / (map.faceW * 0.5)) * map.halfX,
    y: map.faceY - ((py - map.cy) / (map.faceH * 0.5)) * map.halfY,
  };
}

function headToPhoto(x, y, map) {
  return {
    x: map.cx + (x / map.halfX) * (map.faceW * 0.5),
    y: map.cy - ((y - map.faceY) / map.halfY) * (map.faceH * 0.5),
  };
}

function colorDist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function medianColor(samples, fallback) {
  if (samples.length < 4) return fallback.slice();
  const channel = (k) => {
    const vals = samples.map((s) => s[k]).sort((a, b) => a - b);
    return vals[Math.floor(vals.length / 2)];
  };
  return [channel(0), channel(1), channel(2)];
}

function sampleHairColor(pixels, pts, map, skin) {
  const samples = [];
  const top = pts[10];
  for (let row = 0; row < 6; row++) {
    const y = top.y - map.faceH * (0.04 + row * 0.028);
    for (let col = -6; col <= 6; col++) {
      const x = top.x + col * map.faceW * 0.04;
      if (x < 1 || y < 1 || x >= pixels.w - 1 || y >= pixels.h - 1) continue;
      const c = samplePixel(pixels, x, y);
      const sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
      const light = (c[0] + c[1] + c[2]) / 3;
      if (sat > 52 || light > 225) continue;
      if (colorDist(c, skin) < 26) continue;
      samples.push(c);
    }
  }
  const fallback = [skin[0] * 0.42, skin[1] * 0.34, skin[2] * 0.30];
  if (samples.length < 4) return fallback;
  samples.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const dark = samples.slice(0, Math.max(4, Math.floor(samples.length * 0.62)));
  const color = medianColor(dark, fallback);
  // Keep hair darker than skin so the front light does not wash it out.
  return [color[0] * 0.62, color[1] * 0.62, color[2] * 0.62];
}

function findHairlinePhotoY(pixels, pts, map, skin, hair) {
  const x = pts[10].x;
  // Walk up from the forehead and stop at the first hair pixels. That is the hairline.
  for (let i = 0; i < Math.round(map.faceH * 0.42); i++) {
    const y = pts[10].y + map.faceH * 0.02 - i;
    if (y < 1) break;
    const c = samplePixel(pixels, x, y);
    const c2 = samplePixel(pixels, x - map.faceW * 0.08, y);
    const c3 = samplePixel(pixels, x + map.faceW * 0.08, y);
    if (looksLikeHair(c, skin, hair) && (looksLikeHair(c2, skin, hair) || looksLikeHair(c3, skin, hair))) return y;
  }
  return pts[10].y - map.faceH * 0.05;
}

function looksLikeHair(photo, skin, hair) {
  const sat = Math.max(photo[0], photo[1], photo[2]) - Math.min(photo[0], photo[1], photo[2]);
  if (sat > 58) return false;
  return colorDist(photo, hair) + 8 < colorDist(photo, skin) && colorDist(photo, hair) < 78;
}

function bakeHeadTexture(pixels, pts, map, skin, hair, hairlineY) {
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
  const size = mobile ? 768 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(size, size);
  const oval = FACE_OVAL.map((i) => [pts[i].x, pts[i].y]);

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const theta = u * Math.PI * 2;
      const sx = -Math.cos(theta) * sinPhi;
      const sy = cosPhi;
      const sz = Math.sin(theta) * sinPhi;
      const [x, y, z] = sculptHeadPoint(sx, sy, sz);
      const hairAmt = hairAmount(x, y, z, hairlineY);

      const n1 = hash2(x * 17.0, y * 19.0 + z * 8.0);
      const n2 = hash2(x * 41.0 + 2.2, z * 37.0 + y * 5.0);
      const strand = 0.84 + n1 * 0.20 + n2 * 0.08;
      const under = smoothstep(-0.35, -0.85, y) * 0.10;
      let rgb = [
        skin[0] * (1 - under),
        skin[1] * (1 - under * 1.05),
        skin[2] * (1 - under * 1.1),
      ];
      if (hairAmt > 0) {
        const hr = hair[0] * strand;
        const hg = hair[1] * strand;
        const hb = hair[2] * strand;
        rgb = [
          rgb[0] * (1 - hairAmt) + hr * hairAmt,
          rgb[1] * (1 - hairAmt) + hg * hairAmt,
          rgb[2] * (1 - hairAmt) + hb * hairAmt,
        ];
      }

      const mapped = headToPhoto(x, y, map);
      // Photo stays on the front plane. Cheeks, sides, and the back use estimated skin.
      const front = smoothstep(0.16, 0.46, z) * (1 - smoothstep(0.28, 0.42, Math.abs(x)));
      if (front > 0.02 && mapped.x >= 0 && mapped.y >= 0 && mapped.x < pixels.w && mapped.y < pixels.h) {
        const photo = samplePixel(pixels, mapped.x, mapped.y);
        const inOval = pointInPoly(mapped.x, mapped.y, oval);
        const ovalDist = distToPoly(mapped.x, mapped.y, oval);
        const ovalSoft = inOval
          ? smoothstep(0, map.faceW * 0.10, ovalDist)
          : (1 - smoothstep(0, map.faceW * 0.06, ovalDist));
        let weight = 0;
        if ((inOval || ovalSoft > 0.18) && hairAmt < 0.35 && mapped.y > pts[10].y - map.faceH * 0.02 && mapped.y < pts[152].y - map.faceH * 0.01) {
          weight = front * ovalSoft * (1 - smoothstep(0.05, 0.35, hairAmt));
        }

        if (weight > 0.01) {
          rgb = [
            rgb[0] * (1 - weight) + photo[0] * weight,
            rgb[1] * (1 - weight) + photo[1] * weight,
            rgb[2] * (1 - weight) + photo[2] * weight,
          ];
        }
      }

      const i = (py * size + px) * 4;
      out.data[i] = Math.max(0, Math.min(255, rgb[0]));
      out.data[i + 1] = Math.max(0, Math.min(255, rgb[1]));
      out.data[i + 2] = Math.max(0, Math.min(255, rgb[2]));
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function surfaceZ(geo, x, y) {
  const pos = geo.attributes.position;
  let best = 0.2;
  let bestD = Infinity;
  for (let i = 0; i < pos.count; i += 2) {
    if (pos.getZ(i) < 0) continue;
    const d = (pos.getX(i) - x) ** 2 + (pos.getY(i) - y) ** 2;
    if (d < bestD) { bestD = d; best = pos.getZ(i); }
  }
  return best;
}

function buildHead(image, face) {
  const pts = meshPoints(face);
  const pixels = readPixels(image);
  const oval = FACE_OVAL.map((i) => pts[i]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of oval) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const map = {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    faceW: Math.max(40, maxX - minX),
    faceH: Math.max(40, maxY - minY),
    minX, maxX, minY, maxY,
    halfX: 0.50,
    halfY: 0.62,
    faceY: 0.00,
  };

  const cheekPts = [50, 280, 205, 425, 101, 330, 118, 347].map((i) => [pts[i].x, pts[i].y]);
  const skin = sampleRegion(pixels, cheekPts, [176, 132, 108], 'avg');
  const hair = sampleHairColor(pixels, pts, map, skin);

  const noseH = photoToHead(pts[1].x, pts[1].y, map);
  const mouthH = photoToHead(pts[13].x, pts[13].y, map);
  const eyeL = photoToHead((pts[33].x + pts[133].x) / 2, (pts[159].y + pts[145].y) / 2, map);
  const eyeR = photoToHead((pts[362].x + pts[263].x) / 2, (pts[386].y + pts[374].y) / 2, map);
  const browHeadY = photoToHead(pts[10].x, pts[10].y, map).y;
  const hairlineY = browHeadY + 0.01;
  const cheekZ = (pts[234].z + pts[454].z) / 2;
  const noseDepth = Math.abs(pts[1].z - cheekZ);
  const relief = {
    noseX: noseH.x,
    noseY: noseH.y,
    mouthX: mouthH.x,
    mouthY: mouthH.y,
    eyeLX: eyeL.x,
    eyeRX: eyeR.x,
    eyeY: (eyeL.y + eyeR.y) / 2,
    noseAmt: Math.max(0.14, Math.min(0.24, noseDepth / map.faceW * 0.85)),
  };

  const geo = makeHeadGeometry(relief, hairlineY);
  const tex = bakeHeadTexture(pixels, pts, map, skin, hair, hairlineY);
  const skinColor = new THREE.Color().setRGB(skin[0] / 255, skin[1] / 255, skin[2] / 255, THREE.SRGBColorSpace);

  const headMesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xffe2cc),
    envMapIntensity: 0.18,
  }));
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;

  const ears = makeEars(skinColor, photoToHead(pts[234].x, pts[234].y, map), photoToHead(pts[454].x, pts[454].y, map));
  const neck = makeNeck(skinColor);
  const lids = makeLids(pts, map, geo, skinColor);
  const mouth = makeMouth(mouthH, geo);

  const group = new THREE.Group();
  group.add(headMesh, ears, neck, mouth.mesh, ...lids);

  const positions = geo.attributes.position;
  const mouthWeights = new Float32Array(positions.count);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    if (z < 0.05) continue;
    const dx = (x - mouthH.x) / 0.22;
    const dy = (y - mouthH.y) / 0.16;
    const d = Math.hypot(dx, dy);
    const lower = y <= mouthH.y + 0.02 ? 1 : 0.28;
    mouthWeights[i] = Math.max(0, 1 - d) * lower;
  }

  return {
    group,
    faceMesh: headMesh,
    lids,
    mouth: mouth.mesh,
    jaw: mouth.jaw,
    basePositions: Float32Array.from(positions.array),
    mouthWeights,
    skin: skinColor,
  };
}

function makeHair(hair) {
  const geo = new THREE.SphereGeometry(1, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let [x, y, z] = sculptHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i));
    const front = z > 0.18 && y < 0.42;
    const scale = front ? 1.01 : 1.045;
    x *= scale; y = y * scale + 0.01; z *= scale;
    if (front) y += 0.03;
    if (z < 0 && y < 0.15) y -= 0.04;
    pos.setXYZ(i, x, y, z);
  }
  const idx = geo.index.array;
  const next = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
    const y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
    const z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    if (z > 0.16 && y < 0.40 && Math.abs(x) < 0.50) continue;
    next.push(a, b, c);
  }
  geo.setIndex(next);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: hair,
    roughness: 0.9,
    metalness: 0,
    envMapIntensity: 0.08,
  }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeEarGeometry() {
  const geo = new THREE.SphereGeometry(1, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const rim = Math.hypot(y, z);
    // Helix ridge around the rim, hollow toward the middle.
    const helix = smoothstep(0.55, 0.92, rim) * (1 - smoothstep(0.92, 1.05, rim));
    x += helix * 0.22;
    const bowl = (1 - smoothstep(0.15, 0.62, rim)) * smoothstep(-0.2, 0.55, z);
    x -= bowl * 0.28;
    // Lobe is fuller at the bottom.
    if (y < -0.15) {
      const t = smoothstep(-0.15, -1, y);
      z *= 1 - t * 0.12;
      x *= 1 - t * 0.08;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeEars(skin, left, right) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: skin,
    roughness: 0.5,
    metalness: 0,
    sheen: 0.22,
    sheenColor: new THREE.Color(0xffd8c4),
    envMapIntensity: 0.38,
  });
  const geo = makeEarGeometry();
  const place = (side, anchor) => {
    const ear = new THREE.Mesh(geo, mat);
    ear.scale.set(0.055, 0.145, 0.078);
    ear.position.set(side * 0.575, anchor.y - 0.01, -0.03);
    ear.rotation.y = side * 0.55;
    ear.rotation.z = side * -0.12;
    ear.rotation.x = 0.08;
    ear.castShadow = true;
    ear.receiveShadow = true;
    group.add(ear);
  };
  place(-1, left);
  place(1, right);
  return group;
}

function makeNeck(skin) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: skin.clone().offsetHSL(0.005, -0.02, -0.035),
    roughness: 0.55,
    metalness: 0,
    sheen: 0.18,
    sheenColor: new THREE.Color(0xffd8c4),
    envMapIntensity: 0.32,
  });
  const profile = [
    new THREE.Vector2(0.001, 0.16),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.25, -0.16),
    new THREE.Vector2(0.28, -0.34),
    new THREE.Vector2(0.30, -0.46),
    new THREE.Vector2(0.001, -0.48),
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), mat);
  neck.position.set(0, -1.02, -0.06);
  neck.castShadow = true;
  neck.receiveShadow = true;
  const group = new THREE.Group();
  group.add(neck);
  return group;
}

function makeLids(pts, map, geo, skin) {
  const lids = [];
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.5, metalness: 0 });
  for (const eye of [LEFT_EYE, RIGHT_EYE]) {
    let px = 0, py = 0;
    for (const i of eye) { px += pts[i].x; py += pts[i].y; }
    px /= eye.length; py /= eye.length;
    const h = photoToHead(px, py, map);
    const z = surfaceZ(geo, h.x, h.y);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), mat);
    lid.scale.set(1.25, 0.08, 0.38);
    lid.position.set(h.x, h.y, z + 0.01);
    lid.visible = false;
    lid.userData.closed = 0.72;
    lids.push(lid);
  }
  return lids;
}

function makeMouth(mouthH, geo) {
  const mat = new THREE.MeshStandardMaterial({ color: '#4a221c', roughness: 0.48, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mat);
  mesh.scale.set(1.15, 0.02, 0.32);
  mesh.visible = false;
  mesh.position.set(mouthH.x, mouthH.y, surfaceZ(geo, mouthH.x, mouthH.y) - 0.01);
  return { mesh, jaw: mesh };
}

function distToPoly(x, y, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], ay = poly[j][1];
    const bx = poly[i][0], by = poly[i][1];
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
    const px = ax + dx * t, py = ay + dy * t;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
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
  state.mouth.visible = false;
  state.mouthOpen = 0;
  state.mouthTarget = 0;
  state.jaw = built.jaw;
  state.basePositions = built.basePositions;
  state.mouthWeights = built.mouthWeights;
  state.faceMesh = built.faceMesh;
  state.viewName = 'front';
  resize();
  frameHead();
  setView('front');
  requestAnimationFrame(() => { resize(); frameHead(); setView(state.viewName || 'front'); });
  if (!state.raf) loop();
}

function frameHead() {
  if (!state.head || !state.camera || !state.controls) return;
  const box = new THREE.Box3().setFromObject(state.head);
  const size = box.getSize(new THREE.Vector3());
  box.getCenter(state.frameTarget);
  const aspect = Math.max(0.4, state.camera.aspect || 1);
  const vFov = THREE.MathUtils.degToRad(state.camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const pad = aspect < 0.85 ? 1.72 : 1.42;
  const distY = (size.y * pad) / (2 * Math.tan(vFov / 2));
  const distX = (size.x * pad) / (2 * Math.tan(hFov / 2));
  state.frameDist = Math.max(distY, distX);
  // Sit the head in the open area above the chat dock.
  state.frameTarget.y -= size.y * (aspect < 0.85 ? 0.10 : 0.03);
  state.controls.minDistance = state.frameDist * 0.68;
  state.controls.maxDistance = state.frameDist * 1.65;
  state.controls.target.copy(state.frameTarget);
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
  renderer.toneMappingExposure = 0.9;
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

  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x2a211c, 0.32);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e8, 0.48);
  key.position.set(1.4, 2.2, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 8;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe2cc, 0.32);
  fill.position.set(-2.2, 0.6, 1.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd2a8, 0.7);
  rim.position.set(-0.4, 1.2, -2.2);
  scene.add(rim);
  const backFill = new THREE.DirectionalLight(0xf0e2d4, 0.45);
  backFill.position.set(0.3, 0.8, -2.4);
  scene.add(backFill);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 48),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.58;
  ground.receiveShadow = true;
  scene.add(ground);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.72;
  controls.enablePan = false;
  controls.minDistance = 1.4;
  controls.maxDistance = 4.2;
  controls.addEventListener('start', () => { state.viewName = null; });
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
  if (state.head && state.step === 'meet') {
    const view = state.viewName;
    frameHead();
    if (view) setView(view);
  }
}

function setView(name) {
  if (!state.camera || !state.controls) return;
  state.viewName = name;
  const dist = state.frameDist || 2.6;
  const t = state.frameTarget;
  if (name === 'side') state.camera.position.set(t.x + dist, t.y + 0.02, t.z);
  else if (name === 'back') state.camera.position.set(t.x, t.y + 0.04, t.z - dist);
  else state.camera.position.set(t.x, t.y + 0.02, t.z + dist);
  state.controls.target.copy(t);
  state.controls.update();
}

function loop() {
  state.raf = requestAnimationFrame(loop);
  if (!state.renderer || document.body.classList.contains('lh-open') === false) return;
  const dt = Math.min(0.05, state.clock.getDelta());
  const t = state.clock.elapsedTime;
  if (state.root) {
    if (state.holdStill) {
      state.root.position.y = 0;
      state.root.rotation.set(0, 0, 0);
    } else {
      state.root.position.y = Math.sin(t * 1.15) * 0.035;
      state.root.rotation.y = Math.sin(t * 0.45) * 0.08;
      state.root.rotation.x = Math.sin(t * 0.7) * 0.025;
    }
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
    const letter = (text[Math.min(text.length - 1, Math.floor(u * text.length))] || 'a').toLowerCase();
    const closed = 'mbp'.includes(letter);
    const wide = 'ei'.includes(letter);
    state.mouthTarget = closed ? 0.04 : (wide ? 0.28 + wave * 0.25 : 0.18 + wave * 0.72);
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
  hold(on) { state.holdStill = !!on; },
  state,
};
