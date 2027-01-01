/* Lumaki talking head: photo or selfie -> face scan -> floating 3D head with speech. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const FACE_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const LEFT_EYE = [33,160,158,133,153,144];
const RIGHT_EYE = [362,385,387,263,373,380];
const MOUTH = [61,146,91,181,84,17,314,405,321,375,291,308,324,318,402,317,14,87,178,88,95];

const FACE_TRIS = [127,34,139,11,0,37,232,231,120,72,37,39,128,121,47,232,121,128,104,69,67,175,171,148,157,154,155,118,50,101,73,39,40,9,151,108,48,115,131,194,204,211,74,40,185,80,42,183,40,92,186,230,229,118,202,212,214,83,18,17,76,61,146,160,29,30,56,157,173,106,204,194,135,214,192,203,165,98,21,71,68,51,45,4,144,24,23,77,146,91,205,50,187,201,200,18,91,106,182,90,91,181,85,84,17,206,203,36,148,171,140,92,40,39,193,189,244,159,158,28,247,246,161,236,3,196,54,68,104,193,168,8,117,228,31,189,193,55,98,97,99,126,47,100,166,79,218,155,154,26,209,49,131,135,136,150,47,126,217,223,52,53,45,51,134,211,170,140,67,69,108,43,106,91,230,119,120,226,130,247,63,53,52,238,20,242,46,70,156,78,62,96,46,53,63,143,34,227,173,155,133,123,117,111,44,125,19,236,134,51,216,206,205,154,153,22,39,37,167,200,201,208,36,142,100,57,212,202,20,60,99,28,158,157,35,226,113,160,159,27,204,202,210,113,225,46,43,202,204,62,76,77,137,123,116,41,38,72,203,129,142,64,98,240,49,102,64,41,73,74,212,216,207,42,74,184,169,170,211,170,149,176,105,66,69,122,6,168,123,147,187,96,77,90,65,55,107,89,90,180,101,100,120,63,105,104,93,137,227,15,86,85,129,102,49,14,87,86,55,8,9,100,47,121,145,23,22,88,89,179,6,122,196,88,95,96,138,172,136,215,58,172,115,48,219,42,80,81,195,3,51,43,146,61,171,175,199,81,82,38,53,46,225,144,163,110,246,33,7,52,65,66,229,228,117,34,127,234,107,108,69,109,108,151,48,64,235,62,78,191,129,209,126,111,35,143,163,161,246,117,123,50,222,65,52,19,125,141,221,55,65,3,195,197,25,7,33,220,237,44,70,71,139,122,193,245,247,130,33,71,21,162,153,158,159,170,169,150,188,174,196,216,186,92,144,160,161,2,97,167,141,125,241,164,167,37,72,38,12,145,159,160,38,82,13,63,68,71,226,35,111,158,153,154,101,50,205,206,92,165,209,198,217,165,167,97,220,115,218,133,112,243,239,238,241,214,135,169,190,173,133,171,208,32,125,44,237,86,87,178,85,86,179,84,85,180,83,84,181,201,83,182,137,93,132,76,62,183,61,76,184,57,61,185,212,57,186,214,207,187,34,143,156,79,239,237,123,137,177,44,1,4,201,194,32,64,102,129,213,215,138,59,166,219,242,99,97,2,94,141,75,59,235,24,110,228,25,130,226,23,24,229,22,23,230,26,22,231,112,26,232,189,190,243,221,56,190,28,56,221,27,28,222,29,27,223,30,29,224,247,30,225,238,79,20,166,59,75,60,75,240,147,177,215,20,79,166,187,147,213,112,233,244,233,128,245,128,114,188,114,217,174,131,115,220,217,198,236,198,131,134,177,132,58,143,35,124,110,163,7,228,110,25,356,389,368,11,302,267,452,350,349,302,303,269,357,343,277,452,453,357,333,332,297,175,152,377,384,398,382,347,348,330,303,304,270,9,336,337,278,279,360,418,262,431,304,408,409,310,415,407,270,409,410,450,348,347,422,430,434,313,314,17,306,307,375,387,388,260,286,414,398,335,406,418,364,367,416,423,358,327,251,284,298,281,5,4,373,374,253,307,320,321,425,427,411,421,313,18,321,405,406,320,404,405,315,16,17,426,425,266,377,400,369,322,391,269,417,465,464,386,257,258,466,260,388,456,399,419,284,332,333,417,285,8,346,340,261,413,441,285,327,460,328,355,371,329,392,439,438,382,341,256,429,420,360,364,394,379,277,343,437,443,444,283,275,440,363,431,262,369,297,338,337,273,375,321,450,451,349,446,342,467,293,334,282,458,461,462,276,353,383,308,324,325,276,300,293,372,345,447,382,398,362,352,345,340,274,1,19,456,248,281,436,427,425,381,256,252,269,391,393,200,199,428,266,330,329,287,273,422,250,462,328,258,286,384,265,353,342,387,259,257,424,431,430,342,353,276,273,335,424,292,325,307,366,447,345,271,303,302,423,266,371,294,455,460,279,278,294,271,272,304,432,434,427,272,407,408,394,430,431,395,369,400,334,333,299,351,417,168,352,280,411,325,319,320,295,296,336,319,403,404,330,348,349,293,298,333,323,454,447,15,16,315,358,429,279,14,15,316,285,336,9,329,349,350,374,380,252,318,402,403,6,197,419,318,319,325,367,364,365,435,367,397,344,438,439,272,271,311,195,5,281,273,287,291,396,428,199,311,271,268,283,444,445,373,254,339,263,466,249,282,334,296,449,347,346,264,447,454,336,296,299,338,10,151,278,439,455,292,407,415,358,371,355,340,345,372,390,249,466,346,347,280,442,443,282,19,94,370,441,442,295,248,419,197,263,255,359,440,275,274,300,383,368,351,412,465,263,467,466,301,368,389,380,374,386,395,378,379,412,351,419,436,426,322,373,390,388,2,164,393,370,462,461,164,0,267,302,11,12,374,373,387,268,12,13,293,300,301,446,261,340,385,384,381,330,266,425,426,423,391,429,355,437,391,327,326,440,457,438,341,382,362,459,457,461,434,430,394,414,463,362,396,369,262,354,461,457,316,403,402,315,404,403,314,405,404,313,406,405,421,418,406,366,401,361,306,408,407,291,409,408,287,410,409,432,436,410,434,416,411,264,368,383,309,438,457,352,376,401,274,275,4,421,428,262,294,327,358,433,416,367,289,455,439,462,370,326,2,326,370,305,460,455,254,449,448,255,261,446,253,450,449,252,451,450,256,452,451,341,453,452,413,464,463,441,413,414,258,442,441,257,443,442,259,444,443,260,445,444,467,342,445,459,458,250,289,392,290,290,328,460,376,433,435,250,290,392,411,416,433,341,463,464,453,464,465,357,465,412,343,412,399,360,363,440,437,399,456,420,456,363,401,435,288,372,383,353,339,255,249,448,261,255,133,243,190,133,155,112,33,246,247,33,130,25,398,384,286,362,398,414,362,463,341,263,359,467,263,249,255,466,467,260,75,60,166,238,239,79,162,127,139,72,11,37,121,232,120,73,72,39,114,128,47,233,232,128,103,104,67,152,175,148,173,157,155,119,118,101,74,73,40,107,9,108,49,48,131,32,194,211,184,74,185,191,80,183,185,40,186,119,230,118,210,202,214,84,83,17,77,76,146,161,160,30,190,56,173,182,106,194,138,135,192,129,203,98,54,21,68,5,51,4,145,144,23,90,77,91,207,205,187,83,201,18,181,91,182,180,90,181,16,85,17,205,206,36,176,148,140,165,92,39,245,193,244,27,159,28,30,247,161,174,236,196,103,54,104,55,193,8,111,117,31,221,189,55,240,98,99,142,126,100,219,166,218,112,155,26,198,209,131,169,135,150,114,47,217,224,223,53,220,45,134,32,211,140,109,67,108,146,43,91,231,230,120,113,226,247,105,63,52,241,238,242,124,46,156,95,78,96,70,46,63,116,143,227,116,123,111,1,44,19,3,236,51,207,216,205,26,154,22,165,39,167,199,200,208,101,36,100,43,57,202,242,20,99,56,28,157,124,35,113,29,160,27,211,204,210,124,113,46,106,43,204,96,62,77,227,137,116,73,41,72,36,203,142,235,64,240,48,49,64,42,41,74,214,212,207,183,42,184,210,169,211,140,170,176,104,105,69,193,122,168,50,123,187,89,96,90,66,65,107,179,89,180,119,101,120,68,63,104,234,93,227,16,15,85,209,129,49,15,14,86,107,55,9,120,100,121,153,145,22,178,88,179,197,6,196,89,88,96,135,138,136,138,215,172,218,115,219,41,42,81,5,195,51,57,43,61,208,171,199,41,81,38,224,53,225,24,144,110,105,52,66,118,229,117,227,34,234,66,107,69,10,109,151,219,48,235,183,62,191,142,129,126,116,111,143,7,163,246,118,117,50,223,222,52,94,19,141,222,221,65,196,3,197,45,220,44,156,70,139,188,122,245,139,71,162,145,153,159,149,170,150,122,188,196,206,216,92,163,144,161,164,2,167,242,141,241,0,164,37,11,72,12,144,145,160,12,38,13,70,63,71,31,226,111,157,158,154,36,101,205,203,206,165,126,209,217,98,165,97,237,220,218,237,239,241,210,214,169,140,171,32,241,125,237,179,86,178,180,85,179,181,84,180,182,83,181,194,201,182,177,137,132,184,76,183,185,61,184,186,57,185,216,212,186,192,214,187,139,34,156,218,79,237,147,123,177,45,44,4,208,201,32,98,64,129,192,213,138,235,59,219,141,242,97,97,2,141,240,75,235,229,24,228,31,25,226,230,23,229,231,22,230,232,26,231,233,112,232,244,189,243,189,221,190,222,28,221,223,27,222,224,29,223,225,30,224,113,247,225,99,60,240,213,147,215,60,20,166,192,187,213,243,112,244,244,233,245,245,128,188,188,114,174,134,131,220,174,217,236,236,198,134,215,177,58,156,143,124,25,110,7,31,228,25,264,356,368,0,11,267,451,452,349,267,302,269,350,357,277,350,452,357,299,333,297,396,175,377,381,384,382,280,347,330,269,303,270,151,9,337,344,278,360,424,418,431,270,304,409,272,310,407,322,270,410,449,450,347,432,422,434,18,313,17,291,306,375,259,387,260,424,335,418,434,364,416,391,423,327,301,251,298,275,281,4,254,373,253,375,307,321,280,425,411,200,421,18,335,321,406,321,320,405,314,315,17,423,426,266,396,377,369,270,322,269,413,417,464,385,386,258,248,456,419,298,284,333,168,417,8,448,346,261,417,413,285,326,327,328,277,355,329,309,392,438,381,382,256,279,429,360,365,364,379,355,277,437,282,443,283,281,275,363,395,431,369,299,297,337,335,273,321,348,450,349,359,446,467,283,293,282,250,458,462,300,276,383,292,308,325,283,276,293,264,372,447,346,352,340,354,274,19,363,456,281,426,436,425,380,381,252,267,269,393,421,200,428,371,266,329,432,287,422,290,250,328,385,258,384,446,265,342,386,387,257,422,424,430,445,342,276,422,273,424,306,292,307,352,366,345,268,271,302,358,423,371,327,294,460,331,279,294,303,271,304,436,432,427,304,272,408,395,394,431,378,395,400,296,334,299,6,351,168,376,352,411,307,325,320,285,295,336,320,319,404,329,330,349,334,293,333,366,323,447,316,15,315,331,358,279,317,14,316,8,285,9,277,329,350,253,374,252,319,318,403,351,6,419,324,318,325,397,367,365,288,435,397,278,344,439,310,272,311,248,195,281,375,273,291,175,396,199,312,311,268,276,283,445,390,373,339,295,282,296,448,449,346,356,264,454,337,336,299,337,338,151,294,278,455,308,292,415,429,358,355,265,340,372,388,390,466,352,346,280,295,442,282,354,19,370,285,441,295,195,248,197,457,440,274,301,300,368,417,351,465,251,301,389,385,380,386,394,395,379,399,412,419,410,436,322,387,373,388,326,2,393,354,370,461,393,164,267,268,302,12,386,374,387,312,268,13,298,293,301,265,446,340,380,385,381,280,330,425,322,426,391,420,429,437,393,391,326,344,440,438,458,459,461,364,434,394,428,396,262,274,354,457,317,316,402,316,315,403,315,314,404,314,313,405,313,421,406,323,366,361,292,306,407,306,291,408,291,287,409,287,432,410,427,434,411,372,264,383,459,309,457,366,352,401,1,274,4,418,421,262,331,294,358,435,433,367,392,289,439,328,462,326,94,2,370,289,305,455,339,254,448,359,255,446,254,253,449,253,252,450,252,256,451,256,341,452,414,413,463,286,441,414,286,258,441,258,257,442,257,259,443,259,260,444,260,467,445,309,459,250,305,289,290,305,290,460,401,376,435,309,250,392,376,411,433,453,341,464,357,453,465,343,357,412,437,343,399,344,360,440,420,437,456,360,420,363,361,401,288,265,372,353,390,339,249,339,448,255];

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
  faceShell: null,
  shellBase: null,
  shellMouth: null,
  shellJaw: null,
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
        <p class="lh-say" id="lh-say">Drag to turn the bust. It blinks, talks, and holds up from every side.</p>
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
    await loadGnmHead();
    await new Promise((r) => setTimeout(r, 30));
    const built = buildHead(image, face);
    showWork('Lighting the head…', 86);
    setStep('meet');
    await showHead(built);
    $('lh-kicker').textContent = 'Meet your head';
    $('lh-say').textContent = extra
      ? 'More than one face was in the picture, so Lumaki used the largest one. Drag to see the sides and back.'
      : 'Drag to turn the bust. The face comes from your photo. The sides, ears, hair, neck, and shoulders are built to match.';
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
  // Unit sphere -> a closed portrait skull with a readable profile.
  let px = x * 0.545;
  let py = y * 0.97;
  let pz = z * 0.66;

  // Cranium stays round. The earlier bust looked sliced across the crown.
  if (py > 0.08) {
    const t = smoothstep(0.08, 0.98, py);
    px *= 1.01 + t * 0.03;
    pz *= 1.02 + t * 0.05;
    py += t * 0.035;
  }

  if (pz < 0.0 && py > -0.22) {
    const back = smoothstep(0.02, -0.70, pz);
    const high = smoothstep(-0.22, 0.48, py);
    pz -= back * high * 0.11;
    px *= 1 + back * high * 0.015;
  }

  // Face plane: forehead, cheeks, and chin sit on one surface for the photo.
  if (pz > 0.05 && py > -0.56 && py < 0.46 && Math.abs(px) < 0.48) {
    const face = smoothstep(0.05, 0.42, pz)
      * (1 - smoothstep(0.26, 0.48, Math.abs(px)))
      * smoothstep(-0.56, -0.28, py)
      * (1 - smoothstep(0.32, 0.48, py));
    pz = pz * (1 - face * 0.20) + 0.455 * face * 0.20;
  }

  if (py > 0.10 && py < 0.34 && pz > 0.10) {
    const brow = Math.exp(-((py - 0.215) ** 2) / (2 * 0.038 ** 2)) * (1 - smoothstep(0.14, 0.34, Math.abs(px)));
    pz += brow * 0.052;
  }

  {
    const cheek = Math.exp(-((Math.abs(px) - 0.27) ** 2) / (2 * 0.078 ** 2) - ((py + 0.015) ** 2) / (2 * 0.09 ** 2)) * smoothstep(-0.02, 0.28, pz);
    px += Math.sign(px || 1) * cheek * 0.028;
    pz += cheek * 0.018;
  }

  if (py > 0.12 && py < 0.42 && Math.abs(px) > 0.30) {
    const t = smoothstep(0.30, 0.54, Math.abs(px));
    px *= 1 - t * 0.045;
  }

  // Nose belongs on the skull so the side view has a real profile.
  if (pz > 0.16 && Math.abs(px) < 0.11 && py > -0.16 && py < 0.20) {
    const bridge = Math.exp(-(px ** 2) / (2 * 0.032 ** 2) - ((py - 0.07) ** 2) / (2 * 0.11 ** 2));
    const tip = Math.exp(-(px ** 2) / (2 * 0.040 ** 2) - ((py + 0.055) ** 2) / (2 * 0.048 ** 2));
    pz += bridge * 0.055 + tip * 0.105;
    px += Math.sign(px || 1) * tip * 0.010;
  }

  if (py < 0.08) {
    const t = smoothstep(0.08, -0.74, py);
    px *= 1 - t * 0.27;
    if (pz < 0.0) px *= 1 + t * 0.07;
    if (pz > 0.04) pz += t * 0.016;
  }

  if (py < -0.32 && pz > 0.02 && Math.abs(px) < 0.24) {
    const t = smoothstep(-0.32, -0.76, py) * (1 - smoothstep(0.07, 0.24, Math.abs(px)));
    pz += t * 0.075;
  }

  if (py < -0.14 && py > -0.64 && Math.abs(px) > 0.18) {
    const t = smoothstep(0.18, 0.42, Math.abs(px)) * smoothstep(-0.14, -0.44, py);
    pz -= t * 0.058;
  }

  if (py < -0.60) {
    const t = smoothstep(-0.60, -1.02, py);
    py = -0.60 + (py + 0.60) * (1 - t * 0.36);
    px *= 1 - t * 0.36;
    pz = pz * (1 - t * 0.16) - t * 0.035;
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
    z += nose * relief.noseAmt + bridge * relief.noseAmt * 0.5 + lips * 0.028 + chin * 0.034;
    z += brow * 0.034 + (cheekL + cheekR) * 0.024;
    z -= (socketL + socketR) * 0.034;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
}

function hairAmount(x, y, z, hairlineY) {
  const ax = Math.abs(x);
  const back = smoothstep(0.14, -0.36, z);
  const side = smoothstep(0.16, 0.46, ax);
  let line = hairlineY;
  line -= side * 0.11;
  line -= back * 0.34;
  const temple = smoothstep(0.14, 0.32, ax) * (1 - back) * smoothstep(0.06, 0.28, y);
  line -= temple * 0.055;
  const earBand = smoothstep(0.40, 0.54, ax) * (1 - back) * smoothstep(0.18, -0.02, y) * smoothstep(-0.34, -0.08, y);
  const amt = smoothstep(line - 0.09, line + 0.055, y);
  return amt * (1 - earBand * 0.97);
}

function addHairVolume(geo, hairlineY) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const amt = hairAmount(x, y, z, hairlineY);
    if (amt < 0.02) continue;
    const len = Math.hypot(x, y * 0.72, z) || 1;
    const push = amt * 0.014;
    pos.setXYZ(i, x + (x / len) * push, y + (y / len) * push * 0.55, z + (z / len) * push);
  }
  pos.needsUpdate = true;
}

function sampleFaceDepth(pts, px, py, zCheek, scale, faceW) {
  let wsum = 0;
  let zsum = 0;
  const reach = Math.max(10, faceW * 0.045);
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - px, pts[i].y - py);
    if (d > reach) continue;
    const w = 1 / (d * d + 4);
    wsum += w;
    zsum += pts[i].z * w;
  }
  const z = wsum > 0 ? zsum / wsum : zCheek;
  return Math.max(-0.015, Math.min(0.15, -(z - zCheek) * scale * 1.2));
}

function sculptSkullFromPhoto(geo, pts, map) {
  const pos = geo.attributes.position;
  const scale = map.halfX / (map.faceW * 0.5);
  const zCheek = (pts[234].z + pts[454].z) * 0.5;
  const oval = FACE_OVAL.map((i) => [pts[i].x, pts[i].y]);
  const next = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    next[i] = z;
    if (z < 0.06) continue;
    const mapped = headToPhoto(x, y, map);
    const inside = pointInPoly(mapped.x, mapped.y, oval);
    const dist = distToPoly(mapped.x, mapped.y, oval);
    const fade = inside
      ? smoothstep(0, map.faceW * 0.08, dist) * 0.35 + 0.65
      : (1 - smoothstep(0, map.faceW * 0.28, dist));
    if (fade <= 0.01) continue;
    next[i] = z + sampleFaceDepth(pts, mapped.x, mapped.y, zCheek, scale, map.faceW) * fade * 0.85;
  }
  // Blur the depth so neighboring vertices cannot snap to different landmarks.
  const blurred = next.slice();
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) < 0.04) continue;
    let sum = next[i];
    let n = 1;
    const x = pos.getX(i);
    const y = pos.getY(i);
    for (let j = 0; j < pos.count; j += 3) {
      if (j === i || pos.getZ(j) < 0.04) continue;
      const d = (pos.getX(j) - x) ** 2 + (pos.getY(j) - y) ** 2;
      if (d > 0.012) continue;
      sum += next[j];
      n++;
    }
    blurred[i] = sum / n;
  }
  for (let i = 0; i < pos.count; i++) pos.setZ(i, blurred[i]);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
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

function skullZAt(geo, x, y) {
  const pos = geo.attributes.position;
  let nearest = 0.42;
  let bestD = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    // Include the cheek as it turns toward the ear, and ignore the back of the skull.
    if (z < -0.08) continue;
    const d = (pos.getX(i) - x) ** 2 + (pos.getY(i) - y) ** 2;
    if (d < bestD) { bestD = d; nearest = z; }
  }
  return nearest;
}

function recessMouth(skull, x, y) {
  const pos = skull.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const dx = (pos.getX(i) - x) / 0.09;
    const dy = (pos.getY(i) - y) / 0.05;
    const d = dx * dx + dy * dy;
    if (d > 1 || pos.getZ(i) < 0.1) continue;
    pos.setZ(i, pos.getZ(i) - (1 - d) * 0.05);
  }
  pos.needsUpdate = true;
  skull.geometry.computeVertexNormals();
}

function projectShellOntoSkull(shell, skull, pts, map) {
  const pos = shell.geometry.attributes.position;
  const scale = map.halfX / (map.faceW * 0.5);
  const zCheek = (pts[234].z + pts[454].z) * 0.5;
  const next = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const base = skullZAt(skull.geometry, x, y);
    const landmark = pts[i];
    const relief = landmark
      ? Math.max(-0.004, Math.min(0.07, -(landmark.z - zCheek) * scale * 0.85))
      : -0.004;
    next[i] = base + 0.003 + relief;
  }
  // Smooth depth so one noisy landmark cannot crumple the cheek.
  const smooth = next.slice();
  for (let t = 0; t < FACE_TRIS.length; t += 3) {
    const ids = [FACE_TRIS[t], FACE_TRIS[t + 1], FACE_TRIS[t + 2]];
    const avg = (next[ids[0]] + next[ids[1]] + next[ids[2]]) / 3;
    for (const id of ids) smooth[id] = smooth[id] * 0.82 + avg * 0.18;
  }
  for (let i = 0; i < pos.count; i++) pos.setZ(i, smooth[i]);
  // Keep the closed mouth sealed. Inner lip depth can otherwise open a gap in profile.
  const lips = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191, 0, 37, 39, 40, 185];
  let lipZ = 0;
  for (const i of lips) lipZ += pos.getZ(i);
  lipZ /= lips.length;
  for (const i of lips) pos.setZ(i, pos.getZ(i) * 0.55 + lipZ * 0.45);
  // Tuck the rim into the skull so the profile does not show a floating mask edge.
  const oval = new Set(FACE_OVAL);
  for (let i = 0; i < pos.count; i++) {
    if (!oval.has(i)) continue;
    const base = skullZAt(skull.geometry, pos.getX(i), pos.getY(i));
    pos.setZ(i, Math.min(pos.getZ(i), base + 0.001));
  }
  pos.needsUpdate = true;
  shell.geometry.computeVertexNormals();
}

function wrapRadius(map) {
  return 0.50 * (map.halfX / 0.48);
}

function photoToHead(px, py, map) {
  const nx = (px - map.cx) / (map.faceW * 0.5);
  const ny = (py - map.cy) / (map.faceH * 0.5);
  const angle = Math.max(-1.22, Math.min(1.22, nx * 1.04));
  const radius = wrapRadius(map);
  return {
    x: Math.sin(angle) * radius,
    y: map.faceY - ny * map.halfY,
    z: Math.cos(angle) * radius * 0.92,
    angle,
  };
}

function headToPhoto(x, y, map) {
  const radius = wrapRadius(map);
  const angle = Math.asin(Math.max(-0.999, Math.min(0.999, x / radius)));
  const nx = angle / 1.04;
  return {
    x: map.cx + nx * (map.faceW * 0.5),
    y: map.cy - ((y - map.faceY) / map.halfY) * (map.faceH * 0.5),
  };
}

function photoLooksLikeBackdrop(photo, skin, hair) {
  const sat = Math.max(photo[0], photo[1], photo[2]) - Math.min(photo[0], photo[1], photo[2]);
  if (looksLikeHair(photo, skin, hair)) return false;
  if (colorDist(photo, skin) < 54) return false;
  return sat > 48;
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
  return medianColor(dark, fallback);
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

function sampleCloth(pixels, pts, map, skin) {
  const samples = [];
  const y0 = pts[152].y + map.faceH * 0.42;
  for (let row = 0; row < 12; row++) {
    for (const side of [-1, 1]) {
      for (let col = 2; col <= 7; col++) {
        const x = map.cx + side * col * map.faceW * 0.08;
        const y = y0 + row * map.faceH * 0.04;
        if (x < 1 || y < 1 || x >= pixels.w - 1 || y >= pixels.h - 1) continue;
        const c = samplePixel(pixels, x, y);
        const light = (c[0] + c[1] + c[2]) / 3;
        const sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
        if (colorDist(c, skin) < 32 || light > 150 || sat > 70) continue;
        samples.push(c);
      }
    }
  }
  return medianColor(samples, [22, 28, 42]);
}

function bakeHeadTexture(pixels, pts, map, skin, hair, hairlineY) {
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
  const size = mobile ? 768 : 1280;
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
      const strandN = hash2(Math.floor((Math.atan2(x, z) + Math.PI) * 48), y * 28.0);
      const pore = 0.96 + n1 * 0.05 + n2 * 0.03;
      const strand = 0.40 + n1 * 0.14 + strandN * 0.36;
      const under = smoothstep(-0.28, -0.78, y) * 0.16;
      const cheekWarm = Math.exp(-((Math.abs(x) - 0.22) ** 2) / (2 * 0.12 ** 2) - ((y + 0.04) ** 2) / (2 * 0.10 ** 2)) * smoothstep(0.05, 0.35, z);
      let rgb = [
        skin[0] * pore * (1 - under) + cheekWarm * 8,
        skin[1] * pore * (1 - under * 1.08) - cheekWarm * 2,
        skin[2] * pore * (1 - under * 1.12) - cheekWarm * 4,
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
      const front = smoothstep(-0.04, 0.20, z);
      if (front > 0.01 && mapped.x >= 0 && mapped.y >= 0 && mapped.x < pixels.w && mapped.y < pixels.h) {
        const photo = samplePixel(pixels, mapped.x, mapped.y);
        const inOval = pointInPoly(mapped.x, mapped.y, oval);
        const ovalDist = distToPoly(mapped.x, mapped.y, oval);
        const hairPix = looksLikeHair(photo, skin, hair);
        const skinPix = colorDist(photo, skin) < 56;
        const backdrop = photoLooksLikeBackdrop(photo, skin, hair);
        const belowChin = mapped.y > pts[152].y + map.faceH * 0.03;
        let weight = 0;
        if (inOval && !belowChin) {
          const core = 0.72 + 0.28 * smoothstep(0, map.faceW * 0.16, ovalDist);
          weight = front * core;
        } else if (!backdrop && !belowChin && (skinPix || hairPix) && ovalDist < map.faceW * 0.34) {
          const fade = 1 - smoothstep(0, map.faceW * 0.34, ovalDist);
          weight = front * fade * (hairPix ? 0.92 : 0.78);
        }
        if (hairAmt > 0.18 && hairPix && z > -0.28 && mapped.y < pts[10].y + map.faceH * 0.18) {
          const hairFront = smoothstep(-0.28, 0.02, z);
          weight = Math.max(weight, hairAmt * hairFront * 0.94);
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

function makeFaceShell(image, pts, pixels, map) {
  const positions = new Float32Array(pts.length * 3);
  const uvs = new Float32Array(pts.length * 2);
  const colors = new Float32Array(pts.length * 4);
  const scale = map.halfX / (map.faceW * 0.5);
  const zCheek = (pts[234].z + pts[454].z) * 0.5;
  const oval = new Set(FACE_OVAL);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const h = photoToHead(p.x, p.y, map);
    // Landmark z grows away from the camera. Cheeks sit on the front of the skull.
    const z = 0.50 - (p.z - zCheek) * scale * 1.35;
    positions[i * 3] = h.x;
    positions[i * 3 + 1] = h.y;
    positions[i * 3 + 2] = z;
    uvs[i * 2] = p.x / pixels.w;
    uvs[i * 2 + 1] = 1 - p.y / pixels.h;
    const edge = oval.has(i) ? 0.08 : 1.0;
    colors[i * 4] = 1;
    colors[i * 4 + 1] = 1;
    colors[i * 4 + 2] = 1;
    colors[i * 4 + 3] = edge;
  }
  // Soften the oval so the photo face meets the estimated skin.
  const fade = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i++) fade[i] = colors[i * 4 + 3];
  for (let t = 0; t < FACE_TRIS.length; t += 3) {
    const a = FACE_TRIS[t], b = FACE_TRIS[t + 1], c = FACE_TRIS[t + 2];
    if (oval.has(a) || oval.has(b) || oval.has(c)) {
      if (!oval.has(a)) fade[a] = Math.min(fade[a], 0.92);
      if (!oval.has(b)) fade[b] = Math.min(fade[b], 0.92);
      if (!oval.has(c)) fade[c] = Math.min(fade[c], 0.92);
    }
  }
  for (let i = 0; i < pts.length; i++) colors[i * 4 + 3] = fade[i];

  // A fade skirt carries the photo past the oval and onto the cheek, so the profile has no mask edge.
  const skirtCount = FACE_OVAL.length;
  const allPos = new Float32Array((pts.length + skirtCount) * 3);
  const allUv = new Float32Array((pts.length + skirtCount) * 2);
  const allCol = new Float32Array((pts.length + skirtCount) * 4);
  allPos.set(positions);
  allUv.set(uvs);
  allCol.set(colors);
  const skirtIndex = [];
  for (let s = 0; s < skirtCount; s++) {
    const src = FACE_OVAL[s];
    const dst = pts.length + s;
    const x = positions[src * 3];
    const y = positions[src * 3 + 1];
    const z = positions[src * 3 + 2];
    const side = Math.sign(x || 1);
    allPos[dst * 3] = x + side * 0.055;
    allPos[dst * 3 + 1] = y + (y > 0.15 ? 0.02 : y < -0.35 ? -0.03 : 0);
    allPos[dst * 3 + 2] = z - 0.045;
    allUv[dst * 2] = uvs[src * 2];
    allUv[dst * 2 + 1] = uvs[src * 2 + 1];
    allCol[dst * 4] = 1;
    allCol[dst * 4 + 1] = 1;
    allCol[dst * 4 + 2] = 1;
    allCol[dst * 4 + 3] = 0;
    const next = FACE_OVAL[(s + 1) % skirtCount];
    const nextDst = pts.length + ((s + 1) % skirtCount);
    skirtIndex.push(src, next, dst, next, nextDst, dst);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(allPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(allUv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(allCol, 4));
  geo.setIndex(FACE_TRIS.concat(skirtIndex));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  let nz = 0;
  for (let i = 0; i < nrm.count; i++) nz += nrm.getZ(i);
  if (nz < 0) {
    const idx = geo.index.array;
    for (let t = 0; t < idx.length; t += 3) {
      const tmp = idx[t + 1];
      idx[t + 1] = idx[t + 2];
      idx[t + 2] = tmp;
    }
    geo.index.needsUpdate = true;
    geo.computeVertexNormals();
  }

  const tex = new THREE.Texture(image);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    map: tex,
    vertexColors: true,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.46,
    metalness: 0,
    sheen: 0.22,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffe0cc),
    envMapIntensity: 0.22,
    side: THREE.FrontSide,
  }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const mouthY = photoToHead(pts[13].x, pts[13].y, map).y;
  const mouthX = photoToHead(pts[13].x, pts[13].y, map).x;
  const mouthW = new Float32Array(pts.length + FACE_OVAL.length);
  const jawW = new Float32Array(pts.length + FACE_OVAL.length);
  const upper = new Set([0, 37, 39, 40, 185, 61, 267, 269, 270, 409, 291, 13, 312, 311, 310, 415, 308, 78, 191, 80, 81, 82]);
  const lower = new Set([17, 84, 181, 91, 146, 314, 405, 321, 375, 14, 87, 178, 88, 95, 317, 402, 318, 324]);
  for (let i = 0; i < pts.length; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const dx = (x - mouthX) / 0.22;
    const dy = (y - mouthY) / 0.16;
    const d = Math.hypot(dx, dy);
    if (lower.has(i) || (y < mouthY - 0.004 && d < 1.15 && positions[i * 3 + 2] > 0.42)) {
      mouthW[i] = Math.max(lower.has(i) ? 1 : 0, Math.max(0, 1 - d));
    }
    if (upper.has(i)) mouthW[i] = Math.max(mouthW[i], 0.22);
    if (y < mouthY + 0.02 && positions[i * 3 + 2] > 0.38) {
      jawW[i] = Math.max(0, 1 - Math.hypot((x - mouthX) / 0.34, (y - (mouthY - 0.16)) / 0.28));
    }
  }
  return {
    mesh,
    base: Float32Array.from(mesh.geometry.attributes.position.array),
    mouthW,
    jawW,
    mouthX,
    mouthY,
  };
}

function shellSurfaceZ(shell, x, y) {
  const pos = shell.geometry.attributes.position;
  let best = 0.5;
  let bestD = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const d = (pos.getX(i) - x) ** 2 + (pos.getY(i) - y) ** 2;
    if (d < bestD) { bestD = d; best = pos.getZ(i); }
  }
  return best;
}

let gnmHead = null;

async function loadGnmHead() {
  if (gnmHead) return gnmHead;
  const buf = await fetch('./vendor/gnm-head.bin').then((r) => {
    if (!r.ok) throw new Error('head mesh');
    return r.arrayBuffer();
  });
  const view = new DataView(buf);
  let o = 0;
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== 'LHB1') throw new Error('head mesh');
  o = 8;
  const readMesh = () => {
    const n = view.getUint32(o, true); o += 4;
    const ni = view.getUint32(o, true); o += 4;
    o += 4;
    const pos = new Float32Array(buf.slice(o, o + n * 12)); o += n * 12;
    const uv = new Float32Array(buf.slice(o, o + n * 8)); o += n * 8;
    const idx = new Uint32Array(buf.slice(o, o + ni * 4)); o += ni * 4;
    return { n, pos, uv, idx };
  };
  const skin = readMesh();
  const jaw = new Float32Array(buf.slice(o, o + skin.n * 12)); o += skin.n * 12;
  const blink = new Float32Array(buf.slice(o, o + skin.n * 12)); o += skin.n * 12;
  const eyes = readMesh();
  const teeth = readMesh();
  const anchors = new Float32Array(buf.slice(o, o + 96));
  gnmHead = { skin, jaw, blink, eyes, teeth, anchors };
  return gnmHead;
}

function tuckShoulders(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > -0.08) continue;
    const x = pos.getX(i);
    const z = pos.getZ(i) + 0.02;
    const r = Math.hypot(x, z);
    const neckR = 0.15;
    if (r <= 0.175) continue;
    const t = smoothstep(-0.08, -0.20, y);
    const s = neckR / r;
    pos.setX(i, x * (1 - t) + x * s * t);
    pos.setZ(i, (z * (1 - t) + z * s * t) - 0.02);
  }
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) >= -0.20) continue;
    const x = pos.getX(i);
    const z = pos.getZ(i) + 0.02;
    const r = Math.hypot(x, z) || 1;
    const s = Math.min(1, 0.12 / r);
    pos.setXYZ(i, x * s, -0.20, z * s - 0.02);
  }
  pos.needsUpdate = true;
  smoothNormalsByPosition(geo);
}

function meshFromGnm(part) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(part.pos.slice(), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(part.uv.slice(), 2));
  geo.setIndex(new THREE.BufferAttribute(part.idx.slice(), 1));
  smoothNormalsByPosition(geo);
  return geo;
}

function smoothNormalsByPosition(geo) {
  const pos = geo.attributes.position;
  const idx = geo.index.array;
  const acc = new Map();
  const keyOf = (i) => `${pos.getX(i).toFixed(5)},${pos.getY(i).toFixed(5)},${pos.getZ(i).toFixed(5)}`;
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
    const ax = pos.getX(ia), ay = pos.getY(ia), az = pos.getZ(ia);
    const bx = pos.getX(ib), by = pos.getY(ib), bz = pos.getZ(ib);
    const cx = pos.getX(ic), cy = pos.getY(ic), cz = pos.getZ(ic);
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    for (const i of [ia, ib, ic]) {
      const key = keyOf(i);
      const cur = acc.get(key) || [0, 0, 0];
      cur[0] += nx; cur[1] += ny; cur[2] += nz;
      acc.set(key, cur);
    }
  }
  const normals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const n = acc.get(keyOf(i)) || [0, 0, 1];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    normals[i * 3] = n[0] / len;
    normals[i * 3 + 1] = n[1] / len;
    normals[i * 3 + 2] = n[2] / len;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
}

function fitPhotoToGnm(pts, anchors) {
  const eyeA = [(pts[33].x + pts[133].x) / 2, (pts[159].y + pts[145].y) / 2];
  const eyeB = [(pts[362].x + pts[263].x) / 2, (pts[386].y + pts[374].y) / 2];
  const photoLeft = eyeA[0] < eyeB[0] ? eyeA : eyeB;
  const photoRight = eyeA[0] < eyeB[0] ? eyeB : eyeA;
  const photoEyeY = (photoLeft[1] + photoRight[1]) / 2;
  const cx = (photoLeft[0] + photoRight[0]) / 2;
  const eyeHalf = Math.max(12, Math.hypot(photoRight[0] - photoLeft[0], photoRight[1] - photoLeft[1]) / 2);
  const gnmEyeHalf = Math.max(0.04, Math.abs(anchors[0] - anchors[3]) / 2);
  const cheekHalf = Math.max(eyeHalf * 1.15, Math.abs(pts[454].x - pts[234].x) / 2);
  const faceHalf = gnmEyeHalf * (cheekHalf / eyeHalf);
  const mouthY = (pts[13].y + pts[14].y) / 2;
  // Scale from the eyes so the photo face lands on the skull instead of stretching past the cheeks.
  // Head y falls as the photo y rises. Bands keep forehead, eyes, nose, mouth, and chin on their landmarks.
  const bands = [
    { g: anchors[16], p: pts[10].y },
    { g: (anchors[1] + anchors[4]) / 2, p: photoEyeY },
    { g: anchors[7], p: pts[1].y },
    { g: anchors[10], p: mouthY },
    { g: anchors[13], p: pts[152].y },
  ].sort((a, b) => b.g - a.g);
  return { cx, photoHalf: eyeHalf, gnmHalf: gnmEyeHalf, faceHalf, bands, photoEyeY };
}

function mapBand(value, bands, from, to) {
  const hi = bands[0];
  const lo = bands[bands.length - 1];
  const fromRises = lo[from] >= hi[from];
  const beforeHi = fromRises ? value <= hi[from] : value >= hi[from];
  if (beforeHi) {
    const next = bands[1];
    const span = hi[from] - next[from] || 1e-6;
    const t = (value - next[from]) / span;
    return next[to] + (hi[to] - next[to]) * t;
  }
  for (let i = 0; i < bands.length - 1; i++) {
    const a = bands[i];
    const b = bands[i + 1];
    const top = Math.max(a[from], b[from]);
    const bot = Math.min(a[from], b[from]);
    if (value <= top && value >= bot) {
      const span = a[from] - b[from] || 1e-6;
      const t = (a[from] - value) / span;
      return a[to] + (b[to] - a[to]) * t;
    }
  }
  const prev = bands[bands.length - 2];
  const span = prev[from] - lo[from] || 1e-6;
  const t = (lo[from] - value) / span;
  return lo[to] + (lo[to] - prev[to]) * t;
}

function headToPhotoFit(x, y, fit) {
  return {
    x: fit.cx + (x / fit.gnmHalf) * fit.photoHalf,
    y: mapBand(y, fit.bands, 'g', 'p'),
  };
}

function photoYToHeadY(py, fit) {
  return mapBand(py, fit.bands, 'p', 'g');
}

const INNER_MOUTH = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
const OUTER_MOUTH = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];

function closeMouthPixels(pixels, pts, lip, skin) {
  const open = pts[14].y - pts[13].y;
  const data = new Uint8ClampedArray(pixels.data);
  const out = { w: pixels.w, h: pixels.h, data };
  if (open < 4) return out;
  const inner = INNER_MOUTH.map((i) => [pts[i].x, pts[i].y]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of inner) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  minX = Math.max(2, Math.floor(minX));
  maxX = Math.min(pixels.w - 3, Math.ceil(maxX));
  minY = Math.max(2, Math.floor(minY - 2));
  maxY = Math.min(pixels.h - 3, Math.ceil(maxY + 2));
  const read = (x, y) => {
    const i = (Math.round(y) * pixels.w + Math.round(x)) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const lipLike = (rgb) => {
    const lum = (rgb[0] + rgb[1] + rgb[2]) / 3;
    return lum > 48 && lum < 175 && rgb[0] > rgb[2] && colorDist(rgb, skin) > 8;
  };
  for (let x = minX; x <= maxX; x++) {
    let innerTop = Infinity, innerBot = -Infinity;
    for (let y = minY; y <= maxY; y++) {
      if (!pointInPoly(x + 0.5, y + 0.5, inner)) continue;
      innerTop = Math.min(innerTop, y);
      innerBot = Math.max(innerBot, y);
    }
    if (innerBot - innerTop < 2) continue;
    let upper = read(x, Math.max(1, innerTop - 3));
    let lower = read(x, Math.min(pixels.h - 2, innerBot + 3));
    if (!lipLike(upper)) upper = lip;
    if (!lipLike(lower)) lower = [lip[0] * 0.92, lip[1] * 0.86, lip[2] * 0.84];
    const seam = (innerTop + innerBot) / 2;
    for (let y = innerTop; y <= innerBot; y++) {
      const t = (y - innerTop) / Math.max(1, innerBot - innerTop);
      let rgb = [
        upper[0] * (1 - t) + lower[0] * t,
        upper[1] * (1 - t) + lower[1] * t,
        upper[2] * (1 - t) + lower[2] * t,
      ];
      const seamW = Math.max(0, 1 - Math.abs(y - seam) / Math.max(1.6, open * 0.08));
      rgb = [rgb[0] * (1 - seamW * 0.38), rgb[1] * (1 - seamW * 0.42), rgb[2] * (1 - seamW * 0.40)];
      const edge = Math.min(1, Math.min(y - innerTop + 1, innerBot - y + 1) / 2);
      const i = (y * pixels.w + x) * 4;
      const w = 0.55 + edge * 0.45;
      data[i] = data[i] * (1 - w) + rgb[0] * w;
      data[i + 1] = data[i + 1] * (1 - w) + rgb[1] * w;
      data[i + 2] = data[i + 2] * (1 - w) + rgb[2] * w;
    }
  }
  return out;
}

function pixelsToCanvas(pixels) {
  const canvas = document.createElement('canvas');
  canvas.width = pixels.w;
  canvas.height = pixels.h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(pixels.w, pixels.h);
  img.data.set(pixels.data);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function canvasToPixels(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return { w: canvas.width, h: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

function drawWarpedTriangle(ctx, image, s0, s1, s2, d0, d1, d2) {
  const denom = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
  if (Math.abs(denom) < 1e-4) return;
  const m11 = ((d1.x - d0.x) * (s2.y - s0.y) - (d2.x - d0.x) * (s1.y - s0.y)) / denom;
  const m12 = ((d1.y - d0.y) * (s2.y - s0.y) - (d2.y - d0.y) * (s1.y - s0.y)) / denom;
  const m21 = ((d2.x - d0.x) * (s1.x - s0.x) - (d1.x - d0.x) * (s2.x - s0.x)) / denom;
  const m22 = ((d2.y - d0.y) * (s1.x - s0.x) - (d1.y - d0.y) * (s2.x - s0.x)) / denom;
  const dx = d0.x - m11 * s0.x - m21 * s0.y;
  const dy = d0.y - m12 * s0.x - m22 * s0.y;
  const cx = (d0.x + d1.x + d2.x) / 3;
  const cy = (d0.y + d1.y + d2.y) / 3;
  const grow = (p) => {
    const vx = p.x - cx;
    const vy = p.y - cy;
    const len = Math.hypot(vx, vy) || 1;
    return { x: p.x + (vx / len) * 0.7, y: p.y + (vy / len) * 0.7 };
  };
  const a = grow(d0), b = grow(d1), c = grow(d2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(m11, m12, m21, m22, dx, dy);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

function mouthSeamY(pts, x) {
  const left = pts[61];
  const right = pts[291];
  const span = (right.x - left.x) || 1;
  const t = Math.max(0, Math.min(1, (x - left.x) / span));
  const corner = (left.y + right.y) / 2;
  const mid = (pts[13].y + pts[14].y) / 2;
  return corner + (mid - corner) * Math.sin(Math.PI * t);
}

function closeMouthWarp(photo, pts, lip, skin) {
  const closed = pts.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  const sealed = closeMouthPixels(canvasToPixels(photo), pts, lip, skin);
  return { canvas: pixelsToCanvas(sealed), pts: closed };
}

function mapPhotoXToHead(px, pts, anchors) {
  const eyeA = (pts[33].x + pts[133].x) / 2;
  const eyeB = (pts[362].x + pts[263].x) / 2;
  const photoLeft = Math.min(eyeA, eyeB);
  const photoRight = Math.max(eyeA, eyeB);
  const meshLeft = Math.min(anchors[0], anchors[3]);
  const meshRight = Math.max(anchors[0], anchors[3]);
  const knots = [
    { p: pts[234].x, g: -0.228 },
    { p: photoLeft, g: meshLeft },
    { p: (photoLeft + photoRight) / 2, g: 0 },
    { p: photoRight, g: meshRight },
    { p: pts[454].x, g: 0.228 },
  ].sort((a, b) => a.p - b.p);
  if (px <= knots[0].p) {
    const span = knots[1].p - knots[0].p || 1;
    return knots[0].g + (px - knots[0].p) * ((knots[1].g - knots[0].g) / span);
  }
  for (let i = 0; i < knots.length - 1; i++) {
    if (px >= knots[i].p && px <= knots[i + 1].p) {
      const span = knots[i + 1].p - knots[i].p || 1;
      const t = (px - knots[i].p) / span;
      return knots[i].g + (knots[i + 1].g - knots[i].g) * t;
    }
  }
  const last = knots[knots.length - 1];
  const prev = knots[knots.length - 2];
  const span = last.p - prev.p || 1;
  return last.g + (px - last.p) * ((last.g - prev.g) / span);
}

function fitLandmarksToMesh(pts, geo, anchors, fit) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const targets = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    const gx = mapPhotoXToHead(pts[i].x, pts, anchors);
    const gy = photoYToHeadY(pts[i].y, fit);
    let best = -1;
    let bestD = 0.045 * 0.045;
    for (let v = 0; v < pos.count; v += 2) {
      if (pos.getZ(v) < 0.02 || nrm.getZ(v) < 0.05) continue;
      const dx = pos.getX(v) - gx;
      const dy = pos.getY(v) - gy;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    targets[i] = best >= 0
      ? { x: pos.getX(best), y: pos.getY(best) }
      : { x: gx, y: gy };
  }
  return targets;
}

const FRONT_VIEW = { x0: -0.34, x1: 0.34, y0: -0.32, y1: 0.52 };

function headToFrontPx(x, y, size) {
  return {
    x: ((x - FRONT_VIEW.x0) / (FRONT_VIEW.x1 - FRONT_VIEW.x0)) * (size - 1),
    y: (1 - (y - FRONT_VIEW.y0) / (FRONT_VIEW.y1 - FRONT_VIEW.y0)) * (size - 1),
  };
}

function warpFaceFront(photo, srcPts, targets) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, size, size);
  const dest = targets.map((p) => headToFrontPx(p.x, p.y, size));
  const oval = FACE_OVAL.map((i) => [srcPts[i].x, srcPts[i].y]);
  for (let t = 0; t < FACE_TRIS.length; t += 3) {
    const ia = FACE_TRIS[t], ib = FACE_TRIS[t + 1], ic = FACE_TRIS[t + 2];
    const cx = (srcPts[ia].x + srcPts[ib].x + srcPts[ic].x) / 3;
    const cy = (srcPts[ia].y + srcPts[ib].y + srcPts[ic].y) / 3;
    if (!pointInPoly(cx, cy, oval) && distToPoly(cx, cy, oval) > 10) continue;
    drawWarpedTriangle(ctx, photo, srcPts[ia], srcPts[ib], srcPts[ic], dest[ia], dest[ib], dest[ic]);
  }
  const mouthIds = new Set([...INNER_MOUTH, ...OUTER_MOUTH]);
  for (let t = 0; t < FACE_TRIS.length; t += 3) {
    const ia = FACE_TRIS[t], ib = FACE_TRIS[t + 1], ic = FACE_TRIS[t + 2];
    if (!mouthIds.has(ia) && !mouthIds.has(ib) && !mouthIds.has(ic)) continue;
    drawWarpedTriangle(ctx, photo, srcPts[ia], srcPts[ib], srcPts[ic], dest[ia], dest[ib], dest[ic]);
  }
  return canvasToPixels(canvas);
}

function sealFrontMouth(front, targets, lip) {
  const outer = OUTER_MOUTH.map((i) => {
    const p = headToFrontPx(targets[i].x, targets[i].y, front.w);
    return [p.x, p.y];
  });
  let minX = front.w, maxX = 0, minY = front.h, maxY = 0;
  for (const [x, y] of outer) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  minX = Math.max(1, Math.floor(minX));
  maxX = Math.min(front.w - 2, Math.ceil(maxX));
  minY = Math.max(1, Math.floor(minY));
  maxY = Math.min(front.h - 2, Math.ceil(maxY));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!pointInPoly(x + 0.5, y + 0.5, outer)) continue;
      const i = (y * front.w + x) * 4;
      const lum = (front.data[i] + front.data[i + 1] + front.data[i + 2]) / 3;
      const hole = front.data[i + 3] < 40 || lum < 42 || lum > 132;
      if (!hole) continue;
      let rgb = lip;
      for (let step = 1; step < 18; step++) {
        const up = ((y - step) * front.w + x) * 4;
        const dn = ((y + step) * front.w + x) * 4;
        if (y - step >= 0 && front.data[up + 3] > 40) {
          const lumUp = (front.data[up] + front.data[up + 1] + front.data[up + 2]) / 3;
          if (lumUp > 50 && lumUp < 150) { rgb = [front.data[up], front.data[up + 1], front.data[up + 2]]; break; }
        }
        if (y + step < front.h && front.data[dn + 3] > 40) {
          const lumDn = (front.data[dn] + front.data[dn + 1] + front.data[dn + 2]) / 3;
          if (lumDn > 50 && lumDn < 150) { rgb = [front.data[dn], front.data[dn + 1], front.data[dn + 2]]; break; }
        }
      }
      front.data[i] = rgb[0];
      front.data[i + 1] = rgb[1];
      front.data[i + 2] = rgb[2];
      front.data[i + 3] = 255;
    }
  }
}

function mapHeadXToPhoto(gx, pts, anchors) {
  let lo = pts[234].x - 80;
  let hi = pts[454].x + 80;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (mapPhotoXToHead(mid, pts, anchors) < gx) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function fillFrontHoles(front, passes) {
  const { w, h, data } = front;
  for (let pass = 0; pass < passes; pass++) {
    const src = data.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = (y * w + x) * 4;
        if (src[p + 3] > 20) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            const q = ((y + oy) * w + (x + ox)) * 4;
            if (src[q + 3] < 20) continue;
            r += src[q]; g += src[q + 1]; b += src[q + 2]; n++;
          }
        }
        if (n < 2) continue;
        data[p] = r / n;
        data[p + 1] = g / n;
        data[p + 2] = b / n;
        data[p + 3] = 255;
      }
    }
  }
}

function paintForehead(front, photo, pts, targets, hairlineY, skin, hair) {
  const top = targets[10];
  const left = targets[234];
  const right = targets[454];
  const faceW = Math.abs(pts[454].x - pts[234].x);
  const photoTop = pts[10].y;
  const rise = Math.max(0.02, hairlineY - top.y);
  for (let y = 0; y < front.h; y++) {
    for (let x = 0; x < front.w; x++) {
      const i = (y * front.w + x) * 4;
      const hx = FRONT_VIEW.x0 + (x / (front.w - 1)) * (FRONT_VIEW.x1 - FRONT_VIEW.x0);
      const hy = FRONT_VIEW.y0 + (1 - y / (front.h - 1)) * (FRONT_VIEW.y1 - FRONT_VIEW.y0);
      if (hy < top.y - 0.004 || hy > hairlineY) continue;
      const half = Math.abs(right.x - left.x) * 0.40 * (1 - (hy - top.y) / rise * 0.18);
      if (Math.abs(hx - top.x) > half) continue;
      const t = Math.max(0, Math.min(1, (hy - top.y) / rise));
      const px = pts[10].x + ((hx - top.x) / Math.max(0.04, half)) * faceW * 0.36;
      const py = photoTop - t * faceW * 0.12;
      if (px < 1 || py < 1 || px >= photo.w - 1 || py >= photo.h - 1) continue;
      const c = samplePixel(photo, px, py);
      if (photoLooksLikeBackdrop(c, skin, hair) || looksLikeHair(c, skin, hair)) continue;
      if (colorDist(c, skin) > 70) continue;
      const edge = Math.min(1, (half - Math.abs(hx - top.x)) / 0.03) * Math.min(1, (hairlineY - hy) / 0.02);
      const w = front.data[i + 3] > 180 ? 0.35 * edge : edge;
      front.data[i] = front.data[i] * (1 - w) + c[0] * w;
      front.data[i + 1] = front.data[i + 1] * (1 - w) + c[1] * w;
      front.data[i + 2] = front.data[i + 2] * (1 - w) + c[2] * w;
      front.data[i + 3] = 255;
    }
  }
}

function trimFaceSides(front, targets) {
  const left = Math.min(targets[234].x, targets[454].x) - 0.012;
  const right = Math.max(targets[234].x, targets[454].x) + 0.012;
  for (let y = 0; y < front.h; y++) {
    for (let x = 0; x < front.w; x++) {
      const hx = FRONT_VIEW.x0 + (x / (front.w - 1)) * (FRONT_VIEW.x1 - FRONT_VIEW.x0);
      const fade = hx < left ? Math.max(0, 1 - (left - hx) / 0.035) : Math.max(0, 1 - (hx - right) / 0.035);
      const i = (y * front.w + x) * 4;
      front.data[i + 3] = Math.round(front.data[i + 3] * fade);
    }
  }
}

function featherFront(front, skin) {
  const { w, h, data } = front;
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = data[i * 4 + 3];
  const radius = 16;
  for (let y = radius; y < h - radius; y++) {
    for (let x = radius; x < w - radius; x++) {
      const p = y * w + x;
      if (alpha[p] < 8) continue;
      let edge = 0;
      for (let oy = -radius; oy <= radius; oy += 2) {
        for (let ox = -radius; ox <= radius; ox += 2) {
          if (alpha[(y + oy) * w + (x + ox)] < 8) edge++;
        }
      }
      if (!edge) continue;
      const fade = Math.min(1, edge / 10);
      const i = p * 4;
      data[i] = data[i] * (1 - fade * 0.72) + skin[0] * fade * 0.72;
      data[i + 1] = data[i + 1] * (1 - fade * 0.72) + skin[1] * fade * 0.72;
      data[i + 2] = data[i + 2] * (1 - fade * 0.72) + skin[2] * fade * 0.72;
    }
  }
}

function sampleFront(front, x, y) {
  const px = ((x - FRONT_VIEW.x0) / (FRONT_VIEW.x1 - FRONT_VIEW.x0)) * (front.w - 1);
  const py = (1 - (y - FRONT_VIEW.y0) / (FRONT_VIEW.y1 - FRONT_VIEW.y0)) * (front.h - 1);
  if (px < 0 || py < 0 || px >= front.w - 1 || py >= front.h - 1) return null;
  const x0 = Math.floor(px), y0 = Math.floor(py);
  const i = (y0 * front.w + x0) * 4;
  const alpha = front.data[i + 3] / 255;
  if (alpha < 0.04) return null;
  const rgb = samplePixel(front, px, py);
  return { rgb, alpha };
}

function bakeGnmTexture(pixels, pts, skin, hair, fit, geo, lip, mouthAnchor, front) {
  const size = Math.min(window.innerWidth, window.innerHeight) < 700 ? 768 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const written = new Uint8Array(size * size);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = skin[0];
    img.data[i + 1] = skin[1];
    img.data[i + 2] = skin[2];
    img.data[i + 3] = 255;
  }
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const nrm = geo.attributes.normal;
  const idx = geo.index.array;
  const oval = FACE_OVAL.map((i) => [pts[i].x, pts[i].y]);
  const put = (x, y, rgb) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    img.data[i] = rgb[0];
    img.data[i + 1] = rgb[1];
    img.data[i + 2] = rgb[2];
    written[y * size + x] = 1;
  };

  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
    const ax = uv.getX(ia) * (size - 1), ay = (1 - uv.getY(ia)) * (size - 1);
    const bx = uv.getX(ib) * (size - 1), by = (1 - uv.getY(ib)) * (size - 1);
    const cx = uv.getX(ic) * (size - 1), cy = (1 - uv.getY(ic)) * (size - 1);
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const maxX = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const maxY = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy)));
    const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(denom) < 1e-6) continue;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const wA = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / denom;
        const wB = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / denom;
        const wC = 1 - wA - wB;
        if (wA < -0.01 || wB < -0.01 || wC < -0.01) continue;
        const px = pos.getX(ia) * wA + pos.getX(ib) * wB + pos.getX(ic) * wC;
        const py = pos.getY(ia) * wA + pos.getY(ib) * wB + pos.getY(ic) * wC;
        const pz = pos.getZ(ia) * wA + pos.getZ(ib) * wB + pos.getZ(ic) * wC;
        const nz = nrm.getZ(ia) * wA + nrm.getZ(ib) * wB + nrm.getZ(ic) * wC;
        const ny = nrm.getY(ia) * wA + nrm.getY(ib) * wB + nrm.getY(ic) * wC;
        const hairline = fit.hairlineY ?? 0.34;
        const sideHair = hairline - smoothstep(0.10, 0.26, Math.abs(px)) * 0.06 - smoothstep(0.02, -0.16, pz) * 0.16;
        const hairW = Math.max(
          smoothstep(sideHair - 0.015, sideHair + 0.04, py),
          smoothstep(-0.02, -0.16, pz) * smoothstep(-0.02, 0.10, py),
        );
        const strand = 0.62 + hash2(px * 46, py * 38) * 0.28;
        const hairRgb = [hair[0] * strand, hair[1] * strand, hair[2] * strand];
        let rgb = [
          skin[0] * (1 - hairW) + hairRgb[0] * hairW,
          skin[1] * (1 - hairW) + hairRgb[1] * hairW,
          skin[2] * (1 - hairW) + hairRgb[2] * hairW,
        ];
        const facing = smoothstep(0.18, 0.55, nz) * smoothstep(0.04, 0.16, pz);
        const neck = py < -0.22;
        if (neck) {
          const shade = 0.96 - smoothstep(-0.22, -0.52, py) * 0.06;
          rgb = [skin[0] * shade, skin[1] * shade * 0.98, skin[2] * shade * 0.96];
        } else if (facing > 0.04 && hairW < 0.96 && front) {
          const sampled = sampleFront(front, px, py);
          if (sampled) {
            const photo = sampled.rgb;
            const hairPix = looksLikeHair(photo, skin, hair);
            const w = Math.min(1, facing) * sampled.alpha * (hairPix ? 1 : (1 - hairW * 0.25));
            rgb = [
              rgb[0] * (1 - w) + photo[0] * w,
              rgb[1] * (1 - w) + photo[1] * w,
              rgb[2] * (1 - w) + photo[2] * w,
            ];
          }
        } else if (hairW < 0.55 && py > hairline - 0.02 && pz > 0.04 && front) {
          const sampled = sampleFront(front, px, py);
          if (sampled && looksLikeHair(sampled.rgb, skin, hair)) {
            const photo = sampled.rgb;
            const w = 0.82 * (1 - hairW) * sampled.alpha;
            rgb = [
              rgb[0] * (1 - w) + photo[0] * w,
              rgb[1] * (1 - w) + photo[1] * w,
              rgb[2] * (1 - w) + photo[2] * w,
            ];
          }
        }
        if (ny < -0.42 && hairW < 0.35 && py < -0.05) {
          rgb = [skin[0] * 0.9, skin[1] * 0.88, skin[2] * 0.86];
        }
        put(x, y, rgb);
      }
    }
  }
  // Fill UV gaps so seams do not flash the bare skin color.
  for (let pass = 0; pass < 14; pass++) {
    const next = written.slice();
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const p = y * size + x;
        if (written[p]) continue;
        let src = -1;
        if (written[p - 1]) src = p - 1;
        else if (written[p + 1]) src = p + 1;
        else if (written[p - size]) src = p - size;
        else if (written[p + size]) src = p + size;
        if (src < 0) continue;
        const di = p * 4;
        const si = src * 4;
        img.data[di] = img.data[si];
        img.data[di + 1] = img.data[si + 1];
        img.data[di + 2] = img.data[si + 2];
        next[p] = 1;
      }
    }
    written.set(next);
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function makeEyeLook(anchors, iris) {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.18, metalness: 0 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(iris[0] / 255, iris[1] / 255, iris[2] / 255, THREE.SRGBColorSpace),
    roughness: 0.24,
    metalness: 0.02,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x120e0c, roughness: 0.3, metalness: 0 });
  const radius = 0.030;
  for (const side of [0, 1]) {
    const cx = anchors[side * 3];
    const cy = anchors[side * 3 + 1];
    // Sit the ball inside the socket. The lid rim is in front of the joint.
    const cz = anchors[side * 3 + 2] - 0.016;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), white);
    ball.position.set(cx, cy, cz);
    const irisMesh = new THREE.Mesh(new THREE.CircleGeometry(0.015, 22), irisMat);
    irisMesh.position.set(cx, cy, cz + radius - 0.001);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.007, 16), pupilMat);
    pupil.position.set(cx, cy, cz + radius + 0.0006);
    group.add(ball, irisMesh, pupil);
  }
  group.userData.eyes = [
    [anchors[0], anchors[1], anchors[2]],
    [anchors[3], anchors[4], anchors[5]],
  ];
  return group;
}

function sampleIris(pixels, pts) {
  const samples = [];
  for (const eye of [LEFT_EYE, RIGHT_EYE]) {
    let x = 0, y = 0;
    for (const i of eye) { x += pts[i].x; y += pts[i].y; }
    x /= eye.length; y /= eye.length;
    const c = samplePixel(pixels, x, y);
    const light = (c[0] + c[1] + c[2]) / 3;
    if (light > 40 && light < 170) samples.push(c);
  }
  return medianColor(samples, [62, 42, 28]);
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
    halfX: 0.48,
    halfY: 0.60,
    faceY: -0.01,
  };

  const cheekPts = [50, 280, 205, 425, 101, 330, 118, 347].map((i) => [pts[i].x, pts[i].y]);
  const skin = sampleRegion(pixels, cheekPts, [176, 132, 108], 'avg');
  const lipPts = [0, 37, 39, 40, 267, 269, 270, 17, 84, 314, 61, 291].map((i) => [pts[i].x, pts[i].y]);
  const lip = sampleRegion(pixels, lipPts, [skin[0] * 0.82, skin[1] * 0.62, skin[2] * 0.58], 'avg');
  let hair = sampleHairColor(pixels, pts, map, skin);
  if ((hair[0] + hair[1] + hair[2]) / 3 > 120) hair = hair.map((c) => c * 0.62);
  const cloth = sampleCloth(pixels, pts, map, skin);
  const photoCanvas = pixelsToCanvas(pixels);
  const closed = closeMouthWarp(photoCanvas, pts, lip, skin);
  const portrait = canvasToPixels(closed.canvas);

  const skinColor = new THREE.Color().setRGB(skin[0] / 255, skin[1] / 255, skin[2] / 255, THREE.SRGBColorSpace);
  const gnm = gnmHead;
  if (!gnm) throw new Error('head mesh');

  const skinGeo = meshFromGnm(gnm.skin);
  tuckShoulders(skinGeo);
  const fit = fitPhotoToGnm(pts, gnm.anchors);
  const hairPhotoY = findHairlinePhotoY(portrait, closed.pts, map, skin, hair);
  fit.hairlineY = Math.max(0.31, Math.min(0.36, photoYToHeadY(hairPhotoY, fit) - 0.03));
  const targets = fitLandmarksToMesh(closed.pts, skinGeo, gnm.anchors, fit);
  const front = warpFaceFront(closed.canvas, closed.pts, targets);
  fillFrontHoles(front, 28);
  sealFrontMouth(front, targets, lip);
  paintForehead(front, portrait, closed.pts, targets, fit.hairlineY, skin, hair);
  trimFaceSides(front, targets);
  fillFrontHoles(front, 6);
  featherFront(front, skin);
  const tex = bakeGnmTexture(portrait, closed.pts, skin, hair, fit, skinGeo, lip, [gnm.anchors[9], gnm.anchors[10], gnm.anchors[11]], front);
  const headMesh = new THREE.Mesh(skinGeo, new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.0,
    envMapIntensity: 0.02,
  }));
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;

  const teethMesh = new THREE.Mesh(meshFromGnm(gnm.teeth), new THREE.MeshStandardMaterial({
    color: 0xf3eee6,
    roughness: 0.35,
    metalness: 0.02,
  }));
  teethMesh.userData.base = Float32Array.from(gnm.teeth.pos);
  teethMesh.visible = false;

  const cavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x2a1210, roughness: 0.8, metalness: 0 }),
  );
  cavity.scale.set(1.25, 0.42, 0.55);
  cavity.position.set(gnm.anchors[9], gnm.anchors[10] - 0.006, gnm.anchors[11] - 0.045);
  cavity.visible = false;

  const eyes = makeEyeLook(gnm.anchors, sampleIris(pixels, pts));
  const hairMesh = makeScalpHair(skinGeo, hair, fit.hairlineY, null);

  const bust = makeBust(skinColor, cloth, pixels, pts, map);

  const group = new THREE.Group();
  group.add(headMesh, eyes, teethMesh, cavity, bust);
  if (hairMesh) group.add(hairMesh);

  return {
    group,
    faceMesh: headMesh,
    faceShell: null,
    shellBase: null,
    shellMouth: null,
    shellJaw: null,
    lids: [],
    mouth: teethMesh,
    cavity,
    jaw: teethMesh,
    basePositions: Float32Array.from(skinGeo.attributes.position.array),
    mouthWeights: null,
    jawDelta: gnm.jaw,
    blinkDelta: gnm.blink,
    teethBase: teethMesh.userData.base,
    eyes,
    skin: skinColor,
  };
}

function makeHairTexture(hair) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = hash2(x * 0.37, y * 0.11);
      const streak = hash2(Math.floor(x / 3) * 1.7, y * 0.045);
      const lift = 0.72 + n * 0.22 + streak * 0.28;
      const i = (y * size + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, hair[0] * lift));
      img.data[i + 1] = Math.max(0, Math.min(255, hair[1] * lift));
      img.data[i + 2] = Math.max(0, Math.min(255, hair[2] * lift));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeHairAlpha(hairlineY) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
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
      const amt = smoothstep(0.18, 0.62, hairAmount(x, y, z, hairlineY));
      const i = (py * size + px) * 4;
      const a = Math.round(amt * 255);
      img.data[i] = a;
      img.data[i + 1] = a;
      img.data[i + 2] = a;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.filter = 'blur(3px)';
  ctx.drawImage(canvas, 0, 0);
  ctx.filter = 'none';
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = true;
  tex.needsUpdate = true;
  return tex;
}

function makeScalpHair(srcGeo, hair, hairlineY, headMap) {
  const pos = srcGeo.attributes.position;
  const nrm = srcGeo.attributes.normal;
  const srcUv = srcGeo.attributes.uv;
  const idx = srcGeo.index.array;
  const positions = [];
  const normals = [];
  const uvs = [];
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t];
    const ib = idx[t + 1];
    const ic = idx[t + 2];
    const hairLine = (x, z) => {
      const side = smoothstep(0.10, 0.26, Math.abs(x));
      const back = smoothstep(0.04, -0.18, z);
      return hairlineY - side * 0.07 - back * 0.18;
    };
    const hairVert = (i) => {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      return y > hairLine(x, z) - 0.004 && y > -0.02;
    };
    const votes = (hairVert(ia) ? 1 : 0) + (hairVert(ib) ? 1 : 0) + (hairVert(ic) ? 1 : 0);
    if (votes < 3) continue;
    for (const i of [ia, ib, ic]) {
      const nx = nrm.getX(i);
      const ny = nrm.getY(i);
      const nz = nrm.getZ(i);
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const edge = smoothstep(hairLine(x, z) - 0.01, hairLine(x, z) + 0.035, y);
      const push = (0.010 + hash2(x * 18, y * 14) * 0.004) * (0.35 + edge * 0.65);
      positions.push(x + nx * push, y + ny * push + 0.002, z + nz * push);
      normals.push(nx, ny, nz);
      uvs.push(srcUv.getX(i), srcUv.getY(i));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(Array.from({ length: positions.length / 3 }, (_, i) => i));
  smoothNormalsByPosition(geo);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: headMap || makeHairTexture(hair),
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeHair(hair, hairlineY) {
  const geo = new THREE.SphereGeometry(1, 128, 96);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let [x, y, z] = sculptHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i));
    const amt = hairAmount(x, y, z, hairlineY);
    const len = Math.hypot(x, y * 0.65, z) || 1;
    const clump = hash2(x * 9.0, z * 11.0 + y * 4.0) * 0.006;
    const push = 0.006 + amt * (0.012 + clump);
    x += (x / len) * push;
    y += (y / len) * push * 0.45 + amt * 0.006;
    z += (z / len) * push;
    if (amt > 0.3 && z < -0.08 && y < 0.05) y -= amt * 0.012;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const color = new THREE.Color().setRGB(hair[0] / 255, hair[1] / 255, hair[2] / 255, THREE.SRGBColorSpace);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color,
    map: makeHairTexture(hair),
    alphaMap: makeHairAlpha(hairlineY),
    alphaTest: 0.08,
    transparent: true,
    depthWrite: true,
    roughness: 0.68,
    metalness: 0.02,
    bumpMap: makeHairTexture(hair),
    bumpScale: 0.12,
    envMapIntensity: 0.18,
  }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeEarGeometry() {
  const geo = new THREE.SphereGeometry(1, 36, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const rim = Math.hypot(y * 0.86, z * 1.05);
    const helix = smoothstep(0.42, 0.78, rim) * (1 - smoothstep(0.86, 1.05, rim));
    x += helix * 0.42;
    const bowl = (1 - smoothstep(0.08, 0.52, rim)) * smoothstep(-0.2, 0.45, z);
    x -= bowl * 0.48;
    const anti = Math.exp(-((rim - 0.46) ** 2) / (2 * 0.08 ** 2)) * smoothstep(-0.1, 0.4, z);
    x += anti * 0.12;
    if (y < -0.05) {
      const t = smoothstep(-0.05, -1, y);
      z *= 1 - t * 0.22;
      x *= 1 - t * 0.08;
      y -= t * 0.08;
    }
    if (z < -0.15) x *= 0.62;
    if (y > 0.55) z *= 0.86;
    pos.setXYZ(i, x * 0.42, y * 1.02, z * 0.78);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeEars(skin, left, right) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: skin.clone().offsetHSL(0.01, 0.04, -0.01),
    roughness: 0.46,
    metalness: 0,
    sheen: 0.3,
    sheenColor: new THREE.Color(0xffd0bc),
    envMapIntensity: 0.36,
  });
  const geo = makeEarGeometry();
  const place = (side, anchor) => {
    const ear = new THREE.Mesh(geo, mat);
    ear.scale.set(0.105, 0.175, 0.112);
    ear.position.set(side * 0.50, anchor.y - 0.015, -0.015);
    ear.rotation.y = side * 0.55;
    ear.rotation.z = side * -0.08;
    ear.rotation.x = 0.04;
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
    color: skin.clone().offsetHSL(0.004, -0.02, -0.03),
    roughness: 0.5,
    metalness: 0,
    sheen: 0.24,
    sheenColor: new THREE.Color(0xffd8c4),
    envMapIntensity: 0.28,
  });
  const profile = [
    new THREE.Vector2(0.001, 0.30),
    new THREE.Vector2(0.255, 0.24),
    new THREE.Vector2(0.248, 0.08),
    new THREE.Vector2(0.252, -0.08),
    new THREE.Vector2(0.275, -0.22),
    new THREE.Vector2(0.33, -0.36),
    new THREE.Vector2(0.40, -0.48),
    new THREE.Vector2(0.001, -0.56),
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), mat);
  neck.scale.set(1.0, 1, 0.90);
  neck.position.set(0, -0.62, -0.04);
  neck.castShadow = true;
  neck.receiveShadow = true;
  const group = new THREE.Group();
  group.add(neck);
  return group;
}

function sampleShirt(pixels, pts, map, skin) {
  const samples = [];
  const y0 = pts[152].y + map.faceH * 0.08;
  for (let row = 0; row < 5; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = map.cx + col * map.faceW * 0.06;
      const y = y0 + row * map.faceH * 0.03;
      if (x < 1 || y < 1 || x >= pixels.w - 1 || y >= pixels.h - 1) continue;
      const c = samplePixel(pixels, x, y);
      if (colorDist(c, skin) < 30) continue;
      samples.push(c);
    }
  }
  return medianColor(samples, [232, 232, 230]);
}

function loftRings(rings, segments) {
  const positions = [];
  const indices = [];
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      let x = cx * ring.rx;
      let z = cz * ring.rz + ring.z;
      let y = ring.y;
      if (ring.slope) y -= Math.abs(cx) * ring.slope;
      if (ring.chest && cz > 0) z += ring.chest * cz;
      positions.push(x, y, z);
    }
  }
  const stride = segments + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * stride + s;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeBust(skin, cloth, pixels, pts, map) {
  const clothColor = new THREE.Color().setRGB(cloth[0] / 255, cloth[1] / 255, cloth[2] / 255, THREE.SRGBColorSpace);
  const shirt = sampleShirt(pixels, pts, map, skin);
  const shirtLight = (shirt[0] + shirt[1] + shirt[2]) / 3;
  const shirtRgb = shirtLight > 170 ? shirt : [242, 243, 246];
  const shirtColor = new THREE.Color().setRGB(shirtRgb[0] / 255, shirtRgb[1] / 255, shirtRgb[2] / 255, THREE.SRGBColorSpace);
  const clothMat = new THREE.MeshStandardMaterial({
    color: clothColor,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.12,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: 0.1,
  });

  const shoulders = new THREE.Mesh(loftRings([
    { y: -0.10, rx: 0.20, rz: 0.175, z: -0.03, slope: 0.00 },
    { y: -0.24, rx: 0.32, rz: 0.24, z: -0.02, slope: 0.012, chest: 0.025 },
    { y: -0.32, rx: 0.40, rz: 0.28, z: -0.02, slope: 0.02, chest: 0.03 },
    { y: -0.40, rx: 0.48, rz: 0.30, z: -0.01, slope: 0.03, chest: 0.04 },
    { y: -0.56, rx: 0.64, rz: 0.32, z: 0.00, slope: 0.03, chest: 0.04 },
    { y: -0.76, rx: 0.74, rz: 0.31, z: 0.00, slope: 0.015, chest: 0.02 },
    { y: -1.00, rx: 0.68, rz: 0.28, z: -0.01, slope: 0.00 },
  ], 72), clothMat);
  shoulders.castShadow = true;
  shoulders.receiveShadow = true;

  const collarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.24, 0.07, 36, 1, true),
    clothMat,
  );
  collarBand.position.set(0, -0.165, -0.03);
  collarBand.scale.set(0.92, 1, 0.88);

  const shirtShape = new THREE.Shape();
  shirtShape.moveTo(-0.07, 0.10);
  shirtShape.lineTo(0.07, 0.10);
  shirtShape.lineTo(0.11, -0.02);
  shirtShape.lineTo(0.045, -0.28);
  shirtShape.lineTo(0, -0.10);
  shirtShape.lineTo(-0.045, -0.28);
  shirtShape.lineTo(-0.11, -0.02);
  shirtShape.closePath();
  const shirtFront = new THREE.Mesh(new THREE.ShapeGeometry(shirtShape), shirtMat);
  shirtFront.position.set(0, -0.24, 0.275);
  shirtFront.rotation.x = -0.22;

  const collarL = new THREE.Mesh(new THREE.ShapeGeometry((() => {
    const s = new THREE.Shape();
    s.moveTo(-0.012, 0.045);
    s.lineTo(-0.09, 0.012);
    s.lineTo(-0.062, -0.04);
    s.lineTo(-0.01, -0.008);
    s.closePath();
    return s;
  })()), shirtMat);
  collarL.position.set(0, -0.175, 0.255);
  collarL.rotation.x = -0.42;
  const collarR = collarL.clone();
  collarR.scale.x = -1;

  const tieColor = sampleTie(pixels, pts, map, cloth);
  const tieMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(tieColor[0] / 255, tieColor[1] / 255, tieColor[2] / 255, THREE.SRGBColorSpace),
    roughness: 0.42,
    metalness: 0.04,
  });
  const blade = new THREE.Shape();
  blade.moveTo(-0.016, 0.07);
  blade.lineTo(0.016, 0.07);
  blade.lineTo(0.028, -0.20);
  blade.lineTo(0, -0.28);
  blade.lineTo(-0.028, -0.20);
  blade.closePath();
  const tie = new THREE.Mesh(new THREE.ShapeGeometry(blade), tieMat);
  tie.position.set(0, -0.34, 0.292);
  tie.rotation.x = -0.10;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), tieMat);
  knot.scale.set(1.05, 0.8, 0.55);
  knot.position.set(0, -0.205, 0.268);

  collarBand.position.set(0, -0.128, -0.012);
  collarBand.scale.set(1.04, 1.45, 0.98);

  const group = new THREE.Group();
  group.add(shoulders, collarBand, shirtFront, collarL, collarR, tie, knot);
  return group;
}

function sampleTie(pixels, pts, map, cloth) {
  const samples = [];
  const y0 = pts[152].y + map.faceH * 0.16;
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col <= 1; col++) {
      const x = map.cx + col * map.faceW * 0.03;
      const y = y0 + row * map.faceH * 0.035;
      if (x < 1 || y < 1 || x >= pixels.w - 1 || y >= pixels.h - 1) continue;
      const c = samplePixel(pixels, x, y);
      if (colorDist(c, cloth) < 18) continue;
      samples.push(c);
    }
  }
  const tie = medianColor(samples, [28, 62, 120]);
  if ((tie[0] + tie[1] + tie[2]) / 3 > 110) return [24, 58, 128];
  return tie;
}

function makeLids(pts, map, shell, skin) {
  const lids = [];
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.5, metalness: 0 });
  for (const eye of [LEFT_EYE, RIGHT_EYE]) {
    let px = 0, py = 0;
    for (const i of eye) { px += pts[i].x; py += pts[i].y; }
    px /= eye.length; py /= eye.length;
    const h = photoToHead(px, py, map);
    const z = shell.isMesh && shell.geometry?.attributes?.uv
      ? surfaceZ(shell.geometry, h.x, h.y)
      : shellSurfaceZ(shell, h.x, h.y);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 12), mat);
    lid.scale.set(1.12, 0.05, 0.32);
    lid.position.set(h.x, h.y + 0.004, z + 0.012);
    lid.visible = false;
    lid.userData.closed = 0.78;
    lids.push(lid);
  }
  return lids;
}

function makeMouth(mouthH, shell) {
  const group = new THREE.Group();
  const cavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 20, 16),
    new THREE.MeshStandardMaterial({ color: '#2a0d0c', roughness: 0.7, metalness: 0 })
  );
  cavity.scale.set(1.45, 0.22, 0.7);
  const teeth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, 0.014, 20, 1, false, Math.PI * 0.15, Math.PI * 0.70),
    new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.32, metalness: 0.02 })
  );
  teeth.rotation.x = Math.PI / 2;
  teeth.position.set(0, 0.012, 0.012);
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#8a3a3a', roughness: 0.55, metalness: 0 })
  );
  tongue.scale.set(1.3, 0.45, 1.1);
  tongue.position.set(0, -0.01, 0.004);
  group.add(cavity, teeth, tongue);
  group.visible = false;
  const z = shell.geometry?.attributes?.uv
    ? surfaceZ(shell.geometry, mouthH.x, mouthH.y)
    : shellSurfaceZ(shell, mouthH.x, mouthH.y);
  group.position.set(mouthH.x, mouthH.y - 0.004, z - 0.028);
  group.userData.baseY = group.position.y;
  group.userData.teeth = teeth;
  return { mesh: group, jaw: group };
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
  state.cavity = built.cavity;
  state.jawDelta = built.jawDelta;
  state.blinkDelta = built.blinkDelta;
  state.teethBase = built.teethBase;
  state.eyes = built.eyes;
  if (state.mouth) state.mouth.visible = false;
  state.mouthOpen = 0;
  state.mouthTarget = 0;
  state.jaw = built.jaw;
  state.basePositions = built.basePositions;
  state.mouthWeights = built.mouthWeights;
  state.faceMesh = built.faceMesh;
  state.faceShell = built.faceShell;
  state.shellBase = built.shellBase;
  state.shellMouth = built.shellMouth;
  state.shellJaw = built.shellJaw;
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
  const pad = aspect < 0.85 ? 1.18 : 1.08;
  const distY = (size.y * pad) / (2 * Math.tan(vFov / 2));
  const distX = (size.x * pad) / (2 * Math.tan(hFov / 2));
  state.frameDist = Math.max(distY, distX);
  state.frameTarget.y -= size.y * (aspect < 0.85 ? 0.10 : 0.08);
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
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1;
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

  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x1a1410, 0.62);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3e4, 0.42);
  key.position.set(1.8, 2.6, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 10;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd7e4ff, 0.28);
  fill.position.set(-2.6, 0.5, 1.8);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd0a0, 0.38);
  rim.position.set(-1.2, 1.9, -2.5);
  scene.add(rim);
  const backFill = new THREE.DirectionalLight(0xc9d6ea, 0.22);
  backFill.position.set(0.4, 0.4, -2.4);
  scene.add(backFill);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 48),
    new THREE.ShadowMaterial({ opacity: 0.42 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.78;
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
  if (state.blink > 0) state.blink = Math.max(0, state.blink - dt * 4.2);
  const lidClose = state.blink > 0.62 ? (1 - state.blink) / 0.38 : state.blink > 0.28 ? 1 : state.blink / 0.28;
  for (const lid of state.lids) {
    lid.visible = lidClose > 0.04;
    lid.scale.y = 0.08 + lidClose * lid.userData.closed;
  }

  state.mouthOpen += (state.mouthTarget - state.mouthOpen) * Math.min(1, dt * 14);
  applyMouth(state.mouthOpen, lidClose);

  state.controls.update();
  state.renderer.render(state.scene, state.camera);
}

function applyMouth(amount, blinkAmt) {
  if (!state.faceMesh || !state.basePositions) return;
  const pos = state.faceMesh.geometry.attributes.position;
  const jaw = state.jawDelta;
  const blink = state.blinkDelta;
  const close = blinkAmt || 0;
  for (let i = 0; i < pos.count; i++) {
    const j = i * 3;
    pos.setXYZ(
      i,
      state.basePositions[j] + (jaw ? jaw[j] * amount * 0.22 : 0) + (blink ? blink[j] * close * 1.08 : 0),
      state.basePositions[j + 1] + (jaw ? jaw[j + 1] * amount * 0.48 : 0) + (blink ? blink[j + 1] * close * 1.08 : 0),
      state.basePositions[j + 2] + (jaw ? jaw[j + 2] * amount * 0.22 : 0) + (blink ? blink[j + 2] * close * 1.08 : 0),
    );
  }
  if (close > 0.02 && state.eyes?.userData?.eyes) {
    for (const eye of state.eyes.userData.eyes) {
      for (let i = 0; i < pos.count; i++) {
        const dx = pos.getX(i) - eye[0];
        const dy = pos.getY(i) - eye[1];
        const dz = pos.getZ(i) - eye[2];
        const r = Math.hypot(dx, dy);
        if (r > 0.048 || dz < -0.01) continue;
        const w = (1 - r / 0.048) * close;
        const y = pos.getY(i);
        if (y >= eye[1] - 0.002) pos.setY(i, y - w * 0.028);
        else pos.setY(i, y + w * 0.014);
        pos.setZ(i, pos.getZ(i) + w * 0.006);
      }
    }
  }
  pos.needsUpdate = true;
  smoothNormalsByPosition(state.faceMesh.geometry);
  if (state.eyes) state.eyes.visible = close < 0.42;
  if (state.cavity) state.cavity.visible = amount > 0.16;
  if (state.mouth && state.teethBase) {
    state.mouth.visible = amount > 0.14;
    const tpos = state.mouth.geometry.attributes.position;
    for (let i = 0; i < tpos.count; i++) {
      const y = state.teethBase[i * 3 + 1];
      const drop = y < 0.02 ? amount * 0.045 : amount * 0.008;
      tpos.setY(i, y - drop);
    }
    tpos.needsUpdate = true;
  }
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
