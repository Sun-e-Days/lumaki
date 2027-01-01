import { marbleRadiusFor } from './track.js';
import { colorForName, shuffleInPlace } from './roster.js';

export function createRace({ RAPIER, world, names, THREE }) {
  const count = names.length;
  const radius = marbleRadiusFor(count);
  const marbles = [];
  const finished = [];
  const dummy = THREE ? new THREE.Object3D() : null;
  const color = THREE ? new THREE.Color() : null;

  const shuffled = shuffleInPlace(names.map((name, index) => ({ name, index })));
  const spacing = radius * 2.18;
  const hopperW = 13.2;
  const hopperD = 8.6;
  const cols = Math.max(1, Math.floor(hopperW / spacing));
  const rows = Math.max(1, Math.floor(hopperD / spacing));
  const perLayer = cols * rows;
  const startX = -((cols - 1) * spacing) / 2;
  const startZ = -1.2 - ((rows - 1) * spacing) / 2;

  shuffled.forEach((entry, i) => {
    const layer = Math.floor(i / perLayer);
    const slot = i % perLayer;
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    const x = startX + col * spacing + (Math.random() - 0.5) * radius * 0.15;
    const z = startZ + row * spacing;
    const y = 37.0 + radius + layer * spacing;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setLinearDamping(count > 800 ? 0.16 : 0.11)
        .setAngularDamping(0.22)
        .setCcdEnabled(count < 250)
    );
    world.createCollider(
      RAPIER.ColliderDesc.ball(radius)
        .setDensity(2.4)
        .setFriction(0.28)
        .setRestitution(0.46),
      body
    );
    marbles.push({
      name: entry.name,
      color: colorForName(entry.name, entry.index),
      body,
      finished: false,
      finishTime: 0,
      stuckFor: 0,
      lastZ: z
    });
  });

  let mesh = null;
  if (THREE) {
    const geo = new THREE.SphereGeometry(radius, count > 600 ? 10 : 18, count > 600 ? 8 : 14);
    const mat = marbleMaterial(THREE, 'candy', count);
    mesh = new THREE.InstancedMesh(geo, mat, Math.max(count, 1));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = count <= 80;
    mesh.receiveShadow = count <= 80;
    mesh.frustumCulled = false;
    marbles.forEach((marble, i) => {
      dummy.position.set(0, -50, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(marble.color));
    });
    mesh.instanceColor.needsUpdate = true;
    mesh.count = count;
  }

  return {
    marbles,
    finished,
    radius,
    mesh,
    count,
    release() {
      marbles.forEach((marble) => {
        const v = marble.body.linvel();
        marble.body.setLinvel({ x: v.x * 0.3, y: v.y, z: Math.max(v.z, count > 800 ? 3.6 : 2.4) }, true);
      });
    },
    setMaterial(kind) {
      if (!mesh || !THREE) return;
      mesh.material.dispose();
      mesh.material = marbleMaterial(THREE, kind, count);
    },
    syncVisuals() {
      if (!mesh || !dummy) return;
      marbles.forEach((marble, i) => {
        const t = marble.body.translation();
        const r = marble.body.rotation();
        dummy.position.set(t.x, t.y, t.z);
        dummy.quaternion.set(r.x, r.y, r.z, r.w);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    stepHelpers(raceTime, racing, finishZ) {
      if (!racing) return;
      for (const marble of marbles) {
        if (marble.finished) continue;
        const t = marble.body.translation();
        const v = marble.body.linvel();
        const speed = Math.hypot(v.x, v.y, v.z);
        if (t.y < -2) {
          marble.body.setTranslation({ x: 0, y: 8, z: Math.max(20, marble.lastZ) }, true);
          marble.body.setLinvel({ x: 0, y: 0, z: 4 }, true);
        }
        if (speed < 0.18) marble.stuckFor += 1 / 60;
        else marble.stuckFor = 0;
        if (marble.stuckFor > 1.3) {
          marble.body.applyImpulse({ x: (Math.random() - 0.5) * 0.4, y: 0.25, z: 0.85 }, true);
          marble.stuckFor = 0;
        }
        marble.lastZ = t.z;
        if (t.z >= finishZ && t.y < 6) {
          marble.finished = true;
          marble.finishTime = raceTime;
          finished.push(marble);
        }
      }
    },
    leaders(limit = 8) {
      const live = marbles
        .filter((m) => !m.finished)
        .sort((a, b) => b.body.translation().z - a.body.translation().z);
      return [...finished, ...live].slice(0, limit);
    },
    packFocus() {
      const pool = marbles.filter((m) => !m.finished);
      const source = pool.length ? pool : marbles;
      const ranked = [...source].sort((a, b) => b.body.translation().z - a.body.translation().z);
      const top = ranked.slice(0, Math.max(1, Math.min(18, ranked.length)));
      const sum = top.reduce(
        (acc, marble) => {
          const t = marble.body.translation();
          acc.x += t.x;
          acc.y += t.y;
          acc.z += t.z;
          return acc;
        },
        { x: 0, y: 0, z: 0 }
      );
      return {
        x: sum.x / top.length,
        y: sum.y / top.length,
        z: sum.z / top.length
      };
    },
    dispose(worldRef, scene) {
      marbles.forEach((marble) => worldRef.removeRigidBody(marble.body));
      if (mesh && scene) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  };
}

export function marbleMaterial(THREE, kind, count) {
  if (kind === 'chrome') {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 1,
      roughness: 0.08,
      clearcoat: 0.6,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.3,
      vertexColors: false
    });
  }
  if (kind === 'crystal') {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.05,
      roughness: 0.04,
      transmission: count <= 48 ? 0.55 : 0,
      thickness: 0.6,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.4
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.12,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2
  });
}
