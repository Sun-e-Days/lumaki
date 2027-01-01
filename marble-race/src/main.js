import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { parseRoster, SAMPLE_NAMES, MAX_MARBLES } from './roster.js';
import { buildTrack } from './track.js';
import { createRace } from './race.js';

const canvas = document.querySelector('#view');
const namesEl = document.querySelector('#names');
const hintEl = document.querySelector('#roster-hint');
const discordHint = document.querySelector('#discord-hint');
const startBtn = document.querySelector('#start');
const resetBtn = document.querySelector('#reset');
const countEl = document.querySelector('#stat-count');
const clockEl = document.querySelector('#stat-clock');
const leaderEl = document.querySelector('#stat-leader');
const boardEl = document.querySelector('#board');
const winnerEl = document.querySelector('#winner');
const labelsEl = document.querySelector('#labels');
const materialEl = document.querySelector('#material');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9a36a);
scene.fog = new THREE.Fog(0xc9a36a, 55, 190);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 52, -22);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

let world = null;
let track = null;
let race = null;
let mode = 'idle';
let raceTime = 0;
let settleTime = 0;
let countdown = 0;
let last = performance.now();
let winnerShown = false;
let physicsAccum = 0;
const STEP = 1 / 60;

function currentRoster() {
  return parseRoster(namesEl.value);
}

function refreshRoster() {
  const roster = currentRoster();
  countEl.textContent = String(roster.count);
  startBtn.disabled = roster.count < 1 || mode === 'racing' || mode === 'settle' || mode === 'countdown';
  const extra = [];
  if (roster.duplicates) extra.push(`${roster.duplicates} duplicate${roster.duplicates === 1 ? '' : 's'} skipped`);
  if (roster.truncated) extra.push(`kept the first ${MAX_MARBLES}`);
  hintEl.textContent = `${roster.count} marble${roster.count === 1 ? '' : 's'} ready. Limit ${MAX_MARBLES}.${extra.length ? ` ${extra.join('. ')}.` : ''}`;
}

function setBoard(entries) {
  if (!entries.length) {
    boardEl.hidden = true;
    return;
  }
  boardEl.hidden = false;
  boardEl.innerHTML = entries
    .map((entry, i) => `<li class="${i === 0 ? 'win' : ''}">${escapeHtml(entry.name)}</li>`)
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

function updateLabels() {
  if (!race || race.count > 28) {
    clearLabels();
    return;
  }
  const leaders = race.leaders(Math.min(8, race.count));
  labelsEl.replaceChildren();
  leaders.forEach((marble) => {
    const t = marble.body.translation();
    const pos = new THREE.Vector3(t.x, t.y + race.radius + 0.2, t.z).project(camera);
    if (pos.z > 1) return;
    const span = document.createElement('span');
    span.textContent = marble.name;
    span.style.left = `${(pos.x * 0.5 + 0.5) * window.innerWidth}px`;
    span.style.top = `${(-pos.y * 0.5 + 0.5) * window.innerHeight}px`;
    labelsEl.append(span);
  });
}

function destroyRace() {
  if (race && world) race.dispose(world, scene);
  race = null;
  if (world) {
    world.free();
    world = null;
  }
  track = null;
  const keep = new Set([scene.environment]);
  [...scene.children].forEach((child) => {
    if (child.isLight) scene.remove(child);
    else if (child.isMesh) {
      scene.remove(child);
      child.geometry?.dispose?.();
    }
  });
  winnerEl.hidden = true;
  winnerShown = false;
  document.body.classList.remove('racing');
  boardEl.hidden = true;
  clearLabels();
  clockEl.textContent = '0.0s';
  leaderEl.textContent = '—';
}

function makeWorld(count) {
  world = new RAPIER.World({ x: 0, y: -9.4, z: 0 });
  world.timestep = 1 / 60;
  world.numSolverIterations = count > 900 ? 2 : 4;
  track = buildTrack({ THREE, RAPIER, world, scene });
}

function showCourse() {
  makeWorld(1);
}

async function startRace() {
  const roster = currentRoster();
  if (!roster.count) return;
  destroyRace();
  renderer.shadowMap.enabled = roster.count <= 80;
  renderer.setPixelRatio(roster.count > 900 ? 1 : Math.min(window.devicePixelRatio, 1.6));
  makeWorld(roster.count);
  race = createRace({ RAPIER, world, names: roster.names, THREE });
  race.setMaterial(materialEl.value);
  scene.add(race.mesh);
  race.syncVisuals();
  mode = 'settle';
  settleTime = 0;
  raceTime = 0;
  countdown = 3;
  physicsAccum = 0;
  resetBtn.disabled = false;
  startBtn.disabled = true;
  document.body.classList.add('racing');
  document.querySelector('#panel').classList.add('closed');
  camera.position.set(0, 52, -22);
}

function showWinner() {
  if (winnerShown || !race?.finished.length) return;
  winnerShown = true;
  const winner = race.finished[0];
  winnerEl.hidden = false;
  document.querySelector('#winner-name').textContent = winner.name;
  document.querySelector('#winner-meta').textContent = `Finished in ${winner.finishTime.toFixed(2)}s · ${race.count} marbles`;
  mode = 'done';
}

function updateCamera(dt) {
  const racingView = race && mode !== 'settle' && mode !== 'countdown';
  const focus = racingView ? race.packFocus() : { x: 0, y: 36.4, z: 2 };
  const desired = racingView
    ? new THREE.Vector3(focus.x + 7.5, focus.y + 11.5, focus.z - 13)
    : new THREE.Vector3(0, 50, -18);
  const look = racingView
    ? new THREE.Vector3(focus.x, focus.y + 0.4, focus.z + 7)
    : new THREE.Vector3(0, 34.5, 10);
  camera.position.lerp(desired, 1 - Math.exp(-Math.max(dt, 0.016) * 2.8));
  camera.lookAt(look);
}

function runPhysics(steps, racing) {
  for (let i = 0; i < steps; i += 1) {
    if (mode === 'settle') {
      world.step();
      settleTime += STEP;
      if (settleTime > 1.1) mode = 'countdown';
    } else if (mode === 'countdown') {
      world.step();
      countdown -= STEP;
      leaderEl.textContent = countdown > 0 ? String(Math.ceil(countdown)) : 'GO';
      if (countdown <= 0) {
        track.openGate();
        race.release();
        mode = 'racing';
        raceTime = 0;
      }
    } else if (mode === 'racing' || mode === 'done') {
      if (mode === 'racing') raceTime += STEP;
      track.movers.forEach((mover) => mover.update(raceTime));
      world.step();
      race.stepHelpers(raceTime, racing || mode === 'done', track.finishZ);
    }
  }
}

function tick(now) {
  const frameDt = Math.min(0.25, (now - last) / 1000);
  last = now;
  physicsAccum += frameDt;
  const steps = Math.min(20, Math.floor(physicsAccum / STEP));
  physicsAccum -= steps * STEP;

  if (world && track && !race) {
    track.movers.forEach((mover) => mover.update(now / 1000));
    for (let i = 0; i < Math.max(1, steps); i += 1) world.step();
  }

  if (world && race) {
    if (steps > 0) runPhysics(steps, mode === 'racing');
    if (mode === 'racing' || mode === 'done') {
      clockEl.textContent = `${raceTime.toFixed(1)}s`;
      const leaders = race.leaders(8);
      if (leaders[0]) leaderEl.textContent = leaders[0].name;
      setBoard(leaders);
      if (race.finished.length) showWinner();
    }
    race.syncVisuals();
    updateLabels();
  }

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
resetBtn.addEventListener('click', () => {
  destroyRace();
  showCourse();
  mode = 'idle';
  resetBtn.disabled = true;
  document.body.classList.remove('racing');
  document.querySelector('#panel').classList.remove('closed');
  refreshRoster();
  camera.position.set(0, 52, -22);
});
document.querySelector('#again').addEventListener('click', startRace);
materialEl.addEventListener('change', () => {
  if (race) race.setMaterial(materialEl.value);
});
document.querySelector('#panel-toggle').addEventListener('click', () => {
  document.querySelector('#panel').classList.toggle('closed');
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
