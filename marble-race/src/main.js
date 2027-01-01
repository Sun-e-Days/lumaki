import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { parseRoster, SAMPLE_NAMES, MAX_MARBLES } from './roster.js';
import { buildTrack } from './track.js';
import { createRace } from './race.js';

const canvas = document.querySelector('#view');
const namesEl = document.querySelector('#names');
const hintEl = document.querySelector('#roster-hint');
const startHintEl = document.querySelector('#start-hint');
const discordHint = document.querySelector('#discord-hint');
const startBtn = document.querySelector('#start');
const resetBtn = document.querySelector('#reset');
const raceResetBtn = document.querySelector('#race-reset');
const againBtn = document.querySelector('#again');
const winnerResetBtn = document.querySelector('#winner-reset');
const countEl = document.querySelector('#stat-count');
const clockEl = document.querySelector('#stat-clock');
const leaderEl = document.querySelector('#stat-leader');
const phaseEl = document.querySelector('#stat-phase');
const boardEl = document.querySelector('#board');
const winnerEl = document.querySelector('#winner');
const resultListEl = document.querySelector('#result-list');
const countdownEl = document.querySelector('#countdown');
const countdownValue = document.querySelector('#countdown-value');
const labelsEl = document.querySelector('#labels');
const materialEl = document.querySelector('#material');
const panelEl = document.querySelector('#panel');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x24160f);
scene.fog = new THREE.Fog(0x2a1b14, 36, 120);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(38, 32, -6);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

let world = null;
let track = null;
let race = null;
let mode = 'idle';
let raceTime = 0;
let countdownUntil = 0;
let settleUntil = 0;
let last = performance.now();
let winnerShown = false;
let physicsAccum = 0;
let celebrateTime = 0;
let confetti = null;
let hasRun = false;
const lookTarget = new THREE.Vector3(0, 12, 28);
const STEP = 1 / 60;
const MATERIAL_LABELS = {
  candy: 'candy glass',
  chrome: 'chrome',
  crystal: 'crystal'
};

function currentRoster() {
  return parseRoster(namesEl.value);
}

function raceBusy() {
  return mode === 'settle' || mode === 'countdown' || mode === 'racing';
}

function phaseLabel() {
  if (mode === 'settle') return 'Hopper';
  if (mode === 'countdown') return 'Countdown';
  if (mode === 'racing') return 'Racing';
  if (mode === 'celebrate' || mode === 'done') return 'Celebration';
  return 'Ready';
}

function currentSection() {
  if (!track || mode === 'idle') return 'Overview';
  if (mode === 'settle' || mode === 'countdown') return 'Starting gate';
  if (mode === 'celebrate' || mode === 'done') return 'Winner circle';
  const leader = race?.leaders(1)[0];
  const progress = leader?.progress || 0;
  if (progress >= track.finishProgress - 16) return 'Finish line';
  const shots = track.shots();
  let name = shots[0]?.name || 'Course';
  shots.forEach((shot) => {
    if (progress + 10 >= shot.progress) name = shot.name;
  });
  return name;
}

function syncControls() {
  const roster = currentRoster();
  const canStart = roster.count >= 1 && !raceBusy();
  const canReset = mode !== 'idle';
  const canAgain = roster.count >= 1 && hasRun && !raceBusy();
  startBtn.disabled = !canStart;
  resetBtn.disabled = !canReset;
  raceResetBtn.hidden = mode === 'idle' || mode === 'celebrate' || mode === 'done';
  againBtn.disabled = !canAgain;
  countEl.textContent = String(roster.count);
  const extra = [];
  if (roster.duplicates) extra.push(`${roster.duplicates} duplicate${roster.duplicates === 1 ? '' : 's'} skipped`);
  if (roster.truncated) extra.push(`kept the first ${MAX_MARBLES}`);
  hintEl.textContent = `${roster.count} marble${roster.count === 1 ? '' : 's'} ready. Limit ${MAX_MARBLES}.${extra.length ? ` ${extra.join('. ')}.` : ''}`;
  if (!roster.count) startHintEl.textContent = 'Load at least one name to unlock Start race.';
  else if (raceBusy()) startHintEl.textContent = 'Race in progress. Reset clears the course.';
  else if (hasRun) startHintEl.textContent = 'Start race again, or reset the course.';
  else startHintEl.textContent = `${roster.count} marble${roster.count === 1 ? '' : 's'} loaded. Click Start race.`;
}

function refreshHud() {
  const phase = phaseLabel();
  const leader = race?.leaders(1)[0]?.name || '—';
  phaseEl.textContent = phase;
  clockEl.textContent = `${raceTime.toFixed(1)}s`;
  if (mode === 'idle') leaderEl.textContent = '—';
  else if (mode !== 'countdown') leaderEl.textContent = leader;
  if (winnerShown) renderResults();
}

function renderResults() {
  if (!race) return;
  const material = MATERIAL_LABELS[materialEl.value] || materialEl.value;
  document.querySelector('#result-material').textContent = material;
  document.querySelector('#result-roster').textContent = String(race.count);
  document.querySelector('#result-finished').textContent = `${race.finished.length} of ${race.count}`;
  document.querySelector('#result-course').textContent = 'Colosseum Derby';
  const rows = race.finished.slice(0, 8);
  resultListEl.innerHTML = rows
    .map((entry, i) => `<li class="${i === 0 ? 'win' : ''}">${escapeHtml(entry.name)} · ${entry.finishTime.toFixed(2)}s</li>`)
    .join('');
  if (race.finished.length > rows.length) {
    resultListEl.insertAdjacentHTML('beforeend', `<li>${race.finished.length - rows.length} more finished</li>`);
  }
}

function refreshRoster() {
  syncControls();
  refreshHud();
}

function setBoard(entries) {
  if (!entries.length) {
    boardEl.hidden = true;
    return;
  }
  boardEl.hidden = false;
  boardEl.innerHTML = entries
    .map((entry, i) => {
      const state = entry.finished ? `${entry.finishTime.toFixed(1)}s` : 'racing';
      return `<li class="${i === 0 ? 'win' : ''}"><span class="place">${i + 1}</span><span class="name">${escapeHtml(entry.name)}</span><span class="state">${state}</span></li>`;
    })
    .join('');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function clearLabels() {
  labelsEl.replaceChildren();
}

function destroyRace() {
  if (race && world) race.dispose(world, scene);
  race = null;
  if (world) {
    world.free();
    world = null;
  }
  track = null;
  [...scene.children].forEach((child) => {
    if (child.isLight || child.isMesh || child.isGroup) {
      scene.remove(child);
      child.traverse?.((node) => node.geometry?.dispose?.());
    }
  });
  winnerEl.hidden = true;
  winnerShown = false;
  celebrateTime = 0;
  countdownEl.hidden = true;
  raceResetBtn.hidden = true;
  resultListEl.replaceChildren();
  if (confetti) {
    scene.remove(confetti);
    confetti.geometry.dispose();
    confetti.material.dispose();
    confetti = null;
  }
  document.body.classList.remove('racing');
  boardEl.hidden = true;
  clearLabels();
  clockEl.textContent = '0.0s';
  leaderEl.textContent = '—';
  raceTime = 0;
}

function makeWorld(count) {
  world = new RAPIER.World({ x: 0, y: -17.4, z: 0 });
  world.timestep = 1 / 60;
  world.numSolverIterations = count > 900 ? 2 : 4;
  track = buildTrack({ THREE, RAPIER, world, scene });
}

function showCourse() {
  makeWorld(1);
}

async function startRace() {
  const roster = currentRoster();
  if (!roster.count || raceBusy()) return;
  destroyRace();
  renderer.shadowMap.enabled = roster.count <= 80;
  renderer.setPixelRatio(roster.count > 900 ? 1 : Math.min(window.devicePixelRatio, 1.6));
  makeWorld(roster.count);
  race = createRace({ RAPIER, world, names: roster.names, THREE });
  race.setMaterial(materialEl.value);
  scene.add(race.mesh);
  race.syncVisuals();
  mode = 'settle';
  settleUntil = performance.now() + 1100;
  countdownUntil = 0;
  raceTime = 0;
  physicsAccum = 0;
  hasRun = true;
  document.body.classList.add('racing');
  panelEl.classList.add('closed');
  raceResetBtn.hidden = false;
  camera.position.set(38, 32, -6);
  refreshRoster();
}

function resetCourse() {
  destroyRace();
  showCourse();
  mode = 'idle';
  document.body.classList.remove('racing');
  panelEl.classList.remove('closed');
  camera.position.set(38, 32, -6);
  refreshRoster();
}

function burstConfetti(origin) {
  if (confetti) {
    scene.remove(confetti);
    confetti.geometry.dispose();
    confetti.material.dispose();
  }
  const count = 220;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const velocity = [];
  const palette = [0xf2c14e, 0xf07167, 0x7bdff2, 0xf7f1e4, 0xc77dff];
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y + 0.6;
    positions[i * 3 + 2] = origin.z;
    const color = new THREE.Color(palette[i % palette.length]);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    velocity.push({
      x: (Math.random() - 0.5) * 7,
      y: 3 + Math.random() * 6,
      z: (Math.random() - 0.5) * 7
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  confetti = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.22, vertexColors: true, transparent: true, opacity: 0.95
  }));
  confetti.userData.velocity = velocity;
  scene.add(confetti);
}

function updateConfetti(dt) {
  if (!confetti) return;
  const positions = confetti.geometry.attributes.position;
  confetti.userData.velocity.forEach((speed, i) => {
    speed.y -= 7.5 * dt;
    positions.array[i * 3] += speed.x * dt;
    positions.array[i * 3 + 1] += speed.y * dt;
    positions.array[i * 3 + 2] += speed.z * dt;
  });
  positions.needsUpdate = true;
}

function finishSpot() {
  const point = track.pointAt(Math.max(0, track.finishProgress));
  return { x: point.x, y: point.y + 0.55, z: point.z };
}

function holdFinishers() {
  if (!race?.finished.length || !track) return;
  const spot = finishSpot();
  race.finished.forEach((marble, i) => {
    const place = marble.body.translation();
    const away = Math.hypot(place.x - spot.x, place.z - spot.z);
    if (place.y < spot.y - 1.2 || away > 7) {
      marble.body.setTranslation({
        x: spot.x + ((i % 3) - 1) * 0.7,
        y: spot.y,
        z: spot.z + Math.floor(i / 3) * 0.7
      }, true);
      marble.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
  });
}

function showWinner() {
  if (winnerShown || !race?.finished.length) return;
  winnerShown = true;
  const winner = race.finished[0];
  holdFinishers();
  const place = winner.body.translation();
  burstConfetti(place);
  celebrateTime = 0;
  mode = 'celebrate';
  winnerEl.hidden = false;
  raceResetBtn.hidden = true;
  document.querySelector('#winner-name').textContent = winner.name;
  document.querySelector('#winner-meta').textContent = `Finished in ${winner.finishTime.toFixed(2)}s`;
  renderResults();
  refreshRoster();
}

function updateCamera(dt) {
  const blend = 1 - Math.exp(-Math.max(dt, 0.016) * 1.7);
  if (mode === 'celebrate' && race?.finished[0] && track) {
    celebrateTime += dt;
    holdFinishers();
    const spot = finishSpot();
    const angle = celebrateTime * 0.55;
    const desired = new THREE.Vector3(
      spot.x + Math.cos(angle) * 7.4,
      spot.y + 3.1 + Math.sin(celebrateTime * 1.2) * 0.25,
      spot.z + Math.sin(angle) * 7.4
    );
    camera.position.lerp(desired, blend);
    lookTarget.lerp(new THREE.Vector3(spot.x, spot.y + 0.3, spot.z), blend);
    camera.lookAt(lookTarget);
    updateConfetti(dt);
    return;
  }

  const racingView = race && mode !== 'settle' && mode !== 'countdown';
  let desired;
  let look;
  if (!racingView) {
    desired = new THREE.Vector3(38, 32, -6);
    look = new THREE.Vector3(0, 12, 28);
  } else {
    const leader = race.leaders(1)[0];
    const progress = leader?.progress || 0;
    if (progress >= track.finishProgress - 16) {
      const shot = track.finishShot();
      desired = new THREE.Vector3(shot.position.x, shot.position.y, shot.position.z);
      look = new THREE.Vector3(shot.look.x, shot.look.y, shot.look.z);
    } else {
      const shots = track.shots();
      let shot = shots[0];
      shots.forEach((candidate) => {
        if (progress + 10 >= candidate.progress) shot = candidate;
      });
      desired = new THREE.Vector3(shot.position.x, shot.position.y, shot.position.z);
      look = new THREE.Vector3(shot.look.x, shot.look.y, shot.look.z);
    }
  }
  camera.position.lerp(desired, blend);
  lookTarget.lerp(look, blend);
  camera.lookAt(lookTarget);
}

function advanceStart(now) {
  if (mode === 'settle' && now >= settleUntil) {
    mode = 'countdown';
    countdownUntil = now + 3000;
    countdownEl.hidden = false;
  }
  if (mode === 'countdown') {
    const left = Math.max(0, countdownUntil - now);
    const shown = left > 0 ? String(Math.ceil(left / 1000)) : 'GO';
    countdownValue.textContent = shown;
    leaderEl.textContent = shown;
    if (left <= 0) {
      track.openGate();
      race.release();
      mode = 'racing';
      raceTime = 0;
      countdownEl.hidden = true;
      refreshRoster();
    }
  }
}

function runPhysics(steps, racing) {
  for (let i = 0; i < steps; i += 1) {
    if (mode === 'settle' || mode === 'countdown') {
      world.step();
    } else if (mode === 'racing' || mode === 'done' || mode === 'celebrate') {
      if (mode === 'racing') raceTime += STEP;
      track.movers.forEach((mover) => mover.update(raceTime));
      world.step();
      race.stepHelpers(raceTime, racing || mode === 'done', track.finishZ, track);
    }
  }
}

function tick(now) {
  const frameDt = Math.min(1.2, (now - last) / 1000);
  last = now;
  physicsAccum += frameDt;
  const steps = Math.min(72, Math.floor(physicsAccum / STEP));
  physicsAccum -= steps * STEP;

  if (world && track && !race) {
    track.movers.forEach((mover) => mover.update(now / 1000));
    for (let i = 0; i < Math.max(1, steps); i += 1) world.step();
  }

  if (world && race) {
    advanceStart(now);
    if (steps > 0) runPhysics(steps, mode === 'racing');
    if (mode === 'racing' || mode === 'done' || mode === 'celebrate') {
      const leaders = race.leaders(8);
      setBoard(leaders);
      if (race.finished.length) {
        holdFinishers();
        showWinner();
      }
    }
    race.syncVisuals();
    clearLabels();
  }

  refreshHud();
  updateCamera(frameDt);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

namesEl.addEventListener('input', refreshRoster);
document.querySelector('#load-sample').addEventListener('click', () => {
  namesEl.value = SAMPLE_NAMES.join('\n');
  refreshRoster();
});
document.querySelector('#clear-names').addEventListener('click', () => {
  namesEl.value = '';
  refreshRoster();
});
startBtn.addEventListener('click', startRace);
resetBtn.addEventListener('click', resetCourse);
raceResetBtn.addEventListener('click', resetCourse);
winnerResetBtn.addEventListener('click', resetCourse);
againBtn.addEventListener('click', startRace);
materialEl.addEventListener('change', () => {
  if (race) race.setMaterial(materialEl.value);
  refreshHud();
});
document.querySelector('#panel-toggle').addEventListener('click', () => {
  panelEl.classList.toggle('closed');
});
document.querySelector('#import-discord').addEventListener('click', async () => {
  const guild = document.querySelector('#guild').value.trim();
  discordHint.textContent = 'Importing names…';
  try {
    const response = await fetch(`/api/discord/members?guild=${encodeURIComponent(guild)}`);
    const data = await response.json();
    if (!response.ok) {
      discordHint.textContent = data.error || 'Could not import that server.';
      return;
    }
    namesEl.value = data.names.join('\n');
    refreshRoster();
    discordHint.textContent = `Imported ${data.count} names from Discord${data.truncated ? ' (capped at 4000)' : ''}.`;
  } catch {
    discordHint.textContent = 'Discord import is unavailable. Paste names instead.';
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

async function boot() {
  await RAPIER.init();
  try {
    const status = await fetch('/api/discord/status').then((r) => r.json());
    discordHint.textContent = status.configured
      ? 'Bot token found. Enter a server ID to import members, or paste names.'
      : 'Paste names from Discord. Live import needs DISCORD_BOT_TOKEN on the server.';
  } catch {
    discordHint.textContent = 'Paste names from Discord. Live import is offline in this preview.';
  }
  showCourse();
  refreshRoster();
  requestAnimationFrame(tick);
}

boot();
