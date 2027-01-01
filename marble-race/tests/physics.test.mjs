import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildTrack } from '../src/track.js';
import { createRace } from '../src/race.js';

await RAPIER.init();

test('marbles leave the hopper and make progress down the track', () => {
  const world = new RAPIER.World({ x: 0, y: -17.4, z: 0 });
  world.timestep = 1 / 60;
  const track = buildTrack({ THREE, RAPIER, world, scene: null });
  const names = Array.from({ length: 16 }, (_, i) => `Racer ${i + 1}`);
  const race = createRace({ RAPIER, world, names, THREE: null });

  for (let i = 0; i < 70; i += 1) world.step();
  track.openGate();
  race.release();

  let maxProgress = -Infinity;
  for (let i = 0; i < 60 * 50; i += 1) {
    const t = i / 60;
    track.movers.forEach((mover) => mover.update(t));
    world.step();
    race.stepHelpers(t, true, track.finishZ, track);
    for (const marble of race.marbles) {
      const p = marble.body.translation();
      maxProgress = Math.max(maxProgress, track.progressAt(p.x, p.y, p.z, marble.progress || 0));
    }
    if (race.finished.length) break;
  }

  const firstFinish = race.finished[0]?.finishTime ?? null;
  world.free();
  assert.ok(maxProgress > 40, `expected marbles to travel downtrack, progress=${maxProgress}`);
  assert.ok(firstFinish !== null, 'expected at least one marble to finish');
  assert.ok(firstFinish > 28 && firstFinish < 50, `finish time ${firstFinish}s is outside the race window`);
});
