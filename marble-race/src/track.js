import { createTextureLibrary, scaleBoxUVs, scaleCylinderUVs } from './textures.js';

function quatFromEuler(THREE, x, y, z, order = 'XYZ') {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

export function marbleRadiusFor(count) {
  if (count <= 36) return 0.34;
  if (count <= 120) return 0.24;
  if (count <= 400) return 0.18;
  if (count <= 1200) return 0.14;
  return 0.11;
}

const COURSE = [
  [0, 35.2, 5.2],
  [0, 32.4, 16],
  [6.5, 30.2, 26],
  [12.5, 28.1, 34],
  [14.2, 26.0, 43],
  [9, 23.8, 53],
  [1, 21.6, 60],
  [-9, 19.5, 54],
  [-13.6, 17.4, 43],
  [-11.5, 15.4, 33],
  [-4, 13.5, 28],
  [5, 11.8, 32],
  [10.5, 10.6, 38],
  [13.2, 9.5, 46],
  [10.2, 8.4, 54],
  [3.5, 7.2, 59],
  [-6.2, 4.8, 54],
  [-4.5, 3.6, 46],
  [0, 2.8, 40]
];

export function buildTrack({ THREE, RAPIER, world, scene }) {
  const movers = [];
  const materials = makeMaterials(THREE, Boolean(scene));
  const physics = Boolean(RAPIER && world);
  let gateBody = null;
  let lastMesh = null;

  const addBox = ({
    x, y, z, hx, hy, hz,
    rx = 0, ry = 0, rz = 0, quat = null,
    material, friction = 0.28, restitution = 0.16, collide = true
  }) => {
    const rotation = quat || (THREE ? quatFromEuler(THREE, rx, ry, rz) : { x: 0, y: 0, z: 0, w: 1 });
    let body = null;
    if (collide && physics) {
      body = world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(rotation)
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(friction).setRestitution(restitution),
        body
      );
    }
    if (scene && THREE && material) {
      const geometry = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2);
      scaleBoxUVs(geometry, hx, hy, hz, 0.55);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      lastMesh = mesh;
    }
    return body;
  };

  const samples = sampleCourse(THREE);
  const finish = samples[samples.length - 1];

  const addRun = (from, to, width, deck) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const horiz = Math.hypot(dx, dz) || 0.0001;
    const yaw = Math.atan2(dx, dz);
    const pitch = Math.atan2(-dy, horiz);
    const quat = quatFromEuler(THREE, pitch, yaw, 0, 'YXZ');
    const q = new THREE.Quaternion(quat.x, quat.y, quat.z, quat.w);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const length = Math.hypot(dx, dy, dz);
    const mid = {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      z: (from.z + to.z) / 2
    };
    addBox({
      x: mid.x - up.x * 0.16,
      y: mid.y - up.y * 0.16,
      z: mid.z - up.z * 0.16,
      hx: width / 2, hy: 0.16, hz: length / 2 + 0.42,
      quat, material: deck, friction: 0.08, restitution: 0.05
    });
    [-1, 1].forEach((side) => {
      const wall = {
        x: mid.x + right.x * side * (width / 2 + 0.2) + up.x * 0.62,
        y: mid.y + right.y * side * (width / 2 + 0.2) + up.y * 0.62,
        z: mid.z + right.z * side * (width / 2 + 0.2) + up.z * 0.62
      };
      addBox({
        ...wall, hx: 0.2, hy: 0.72, hz: length / 2 + 0.48,
        quat, material: materials.stone, friction: 0.08, restitution: 0.28
      });
      addBox({
        x: wall.x + up.x * 0.78,
        y: wall.y + up.y * 0.78,
        z: wall.z + up.z * 0.78,
        hx: 0.26, hy: 0.07, hz: length / 2 + 0.22,
        quat, material: materials.stoneLight, collide: false
      });
    });
    if (scene && THREE && mid.y > 4.2) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, Math.max(1.2, mid.y - 0.4), 8),
        materials.stone
      );
      pillar.position.set(mid.x, (mid.y - 0.4) / 2, mid.z);
      pillar.castShadow = true;
      scene.add(pillar);
    }
  };

  // Start bowl matches the marble spawn volume.
  addBox({
    x: 0, y: 36.22, z: -0.7, hx: 7.4, hy: 0.2, hz: 6.3,
    rx: 0.14, material: materials.wood, friction: 0.12, restitution: 0.06
  });
  addBox({ x: -7.55, y: 38.1, z: -1.2, hx: 0.28, hy: 1.8, hz: 5.8, material: materials.stone });
  addBox({ x: 7.55, y: 38.1, z: -1.2, hx: 0.28, hy: 1.8, hz: 5.8, material: materials.stone });
  addBox({ x: 0, y: 38.1, z: -6.9, hx: 7.6, hy: 1.8, hz: 0.28, material: materials.stone });
  addBox({
    x: -4.35, y: 37.35, z: 3.15, hx: 0.18, hy: 1.15, hz: 2.35, ry: 0.46,
    material: materials.stone, friction: 0.1
  });
  addBox({
    x: 4.35, y: 37.35, z: 3.15, hx: 0.18, hy: 1.15, hz: 2.35, ry: -0.46,
    material: materials.stone, friction: 0.1
  });
  lastMesh = null;
  gateBody = addBox({
    x: 0, y: 36.85, z: 4.55, hx: 4.05, hy: 0.92, hz: 0.16,
    material: materials.bronze, friction: 0.18, restitution: 0.04
  });
  const startGateMesh = lastMesh;

  for (let i = 0; i < samples.length - 1; i += 1) {
    const deck = i < 8 || i > samples.length - 10 ? materials.wood : (i % 7 === 0 ? materials.woodDark : materials.wood);
    addRun(samples[i], samples[i + 1], 8.0, deck);
  }

  const at = (index) => samples[Math.max(0, Math.min(samples.length - 1, index))];

  const addSpinner = (index, speed, material) => {
    const p = at(index);
    let body = null;
    let group = null;
    if (physics) {
      body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + 0.58, p.z));
      world.createCollider(RAPIER.ColliderDesc.cuboid(2.35, 0.22, 0.16).setRestitution(0.86).setFriction(0.06), body);
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.16, 0.22, 2.35).setRestitution(0.86).setFriction(0.06), body);
    }
    if (scene && THREE) {
      group = new THREE.Group();
      group.position.set(p.x, p.y + 0.58, p.z);
      group.add(
        new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.3, 0.26), material),
        new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 4.7), material),
        new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.7, 14), materials.bronze)
      );
      scene.add(group);
    }
    movers.push({
      update(t) {
        const rot = quatFromEuler(THREE, 0, t * speed, 0);
        if (body) body.setNextKinematicRotation(rot);
        if (group) group.quaternion.set(rot.x, rot.y, rot.z, rot.w);
      }
    });
  };

  const addPendulum = (index, phase) => {
    const p = at(index);
    const pivotY = p.y + 3.7;
    const reach = 2.35;
    let body = null;
    let group = null;
    if (physics) {
      body = world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + 0.55, p.z)
      );
      world.createCollider(RAPIER.ColliderDesc.ball(0.34).setRestitution(0.82).setFriction(0.08), body);
    }
    if (scene && THREE) {
      group = new THREE.Group();
      group.position.set(p.x, pivotY, p.z);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, reach, 8), materials.bronze);
      rod.position.y = -reach / 2;
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), materials.bronze);
      bob.position.y = -reach;
      group.add(rod, bob);
      scene.add(group);
    }
    movers.push({
      update(t) {
        const swing = Math.sin(t * 1.7 + phase) * 0.72;
        const rot = quatFromEuler(THREE, 0, 0, swing);
        const hx = p.x + Math.sin(swing) * reach;
        const hy = pivotY - Math.cos(swing) * reach;
        if (body) {
          body.setNextKinematicTranslation({ x: hx, y: hy, z: p.z });
          body.setNextKinematicRotation(rot);
        }
        if (group) group.quaternion.set(rot.x, rot.y, rot.z, rot.w);
      }
    });
  };

  const addGear = (index, side, speed) => {
    const p = at(index);
    const next = at(index + 1);
    const yaw = Math.atan2(next.x - p.x, next.z - p.z);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const gx = p.x + rightX * side * 5.8;
    const gz = p.z + rightZ * side * 5.8;
    const gy = p.y + 1.7;
    let body = null;
    let group = null;
    if (physics) {
      body = world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(gx, gy, gz)
          .setRotation(quatFromEuler(THREE, Math.PI / 2, yaw, 0))
      );
      world.createCollider(RAPIER.ColliderDesc.cylinder(0.22, 1.55).setRestitution(0.55).setFriction(0.12), body);
    }
    if (scene && THREE) {
      group = new THREE.Group();
      group.position.set(gx, gy, gz);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.34, 22), materials.bronze);
      group.add(disc);
      for (let tooth = 0; tooth < 10; tooth += 1) {
        const cog = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.46), materials.bronze);
        const angle = (tooth / 10) * Math.PI * 2;
        cog.position.set(Math.cos(angle) * 1.55, 0, Math.sin(angle) * 1.55);
        cog.rotation.y = -angle;
        group.add(cog);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.7, 12), materials.woodDark);
      group.add(hub);
      scene.add(group);
      group.rotation.order = 'YXZ';
      group.rotation.y = yaw;
      group.rotation.x = Math.PI / 2;
    }
    movers.push({
      update(t) {
        const spin = new THREE.Quaternion()
          .setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t * speed));
        const rot = { x: spin.x, y: spin.y, z: spin.z, w: spin.w };
        if (body) body.setNextKinematicRotation(rot);
        if (group) group.quaternion.copy(spin);
      }
    });
  };

  addSpinner(10, 1.8, materials.woodDark);
  addGear(16, 1, 0.9);
  addPendulum(24, 0.2);
  addPendulum(27, 1.4);
  addSpinner(34, -2.1, materials.wood);
  addGear(42, -1, -1.0);
  addPendulum(46, 0.8);
  addSpinner(52, 2.2, materials.woodDark);

  [
    [20, -2.4], [22, 2.3], [38, -2.4], [40, 2.4], [56, 1.0]
  ].forEach(([index, offset], i) => {
    const p = at(index);
    const next = at(index + 1);
    const yaw = Math.atan2(next.x - p.x, next.z - p.z);
    const x = p.x + Math.cos(yaw) * offset;
    const z = p.z - Math.sin(yaw) * offset;
    if (physics) {
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, p.y + 0.62, z));
      world.createCollider(RAPIER.ColliderDesc.cylinder(0.55, 0.36).setRestitution(0.92).setFriction(0.1), body);
    }
    if (scene && THREE) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 1.24, 16), i % 2 ? materials.candyA : materials.candyB);
      post.position.set(x, p.y + 0.62, z);
      post.castShadow = true;
      scene.add(post);
    }
  });

  addBox({
    x: finish.x, y: finish.y - 0.05, z: finish.z + 3.2,
    hx: 3.4, hy: 0.16, hz: 3.4,
    material: materials.wood, friction: 0.18, restitution: 0.04
  });
  addBox({ x: finish.x - 3.6, y: finish.y + 0.8, z: finish.z + 3.2, hx: 0.2, hy: 0.9, hz: 3.4, material: materials.stone });
  addBox({ x: finish.x + 3.6, y: finish.y + 0.8, z: finish.z + 3.2, hx: 0.2, hy: 0.9, hz: 3.4, material: materials.stone });
  addBox({ x: finish.x, y: finish.y + 0.9, z: finish.z + 6.6, hx: 3.6, hy: 1.0, hz: 0.2, material: materials.stone });

  if (scene && THREE) {
    addColosseum(THREE, scene, materials, samples);
    const line = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.28), materials.finish);
    line.position.set(finish.x, finish.y + 0.04, finish.z + 1.4);
    scene.add(line);
    scene.add(new THREE.HemisphereLight(0xd7e6ff, 0x6a5138, 0.72));
    const sun = new THREE.DirectionalLight(0xfff1d2, 2.15);
    sun.position.set(28, 48, -18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 180;
    sun.shadow.camera.left = -50;
    sun.shadow.camera.right = 50;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -50;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.background = makeSky(THREE);
    scene.fog = new THREE.Fog(0xd5c2a4, 70, 190);
    if (scene.environment) scene.environmentIntensity = 0.55;
  }

  const locate = (x, z) => nearestOnCourse(samples, x, z);

  return {
    finishZ: finish.z,
    finishProgress: finish.progress - 7.5,
    gateBody,
    movers,
    hopper: { x: 0, y: 40.2, z: -1.2, w: 13.4, d: 8.8 },
    progressAt(x, y, z, hint = 0) {
      return nearestOnCourse(samples, x, y, z, hint).progress;
    },
    pointAt(progress) {
      return pointOnCourse(samples, progress);
    },
    surfaceAt(z) {
      const hit = nearestOnCourse(samples, 0, 20, z, 0);
      return { x: hit.x, y: hit.y };
    },
    shots() {
      const marks = [
        ['Start drop', 8, 7.5, 5.5],
        ['Wooden wheel', 28, 8.5, 4.2],
        ['Bronze gear', 46, 9.5, 5.5],
        ['Pendulum run', 68, 8.8, 4.6],
        ['Lower sweep', 96, 9.2, 5.2],
        ['Water bend', 124, 8.6, 4.8],
        ['Final wheel', 156, 8.4, 4.4],
        ['Finish straight', 180, 7.2, 3.2]
      ];
      return marks.map(([name, progress, back, lift]) => {
        const point = pointOnCourse(samples, progress);
        const ahead = pointOnCourse(samples, progress + 6);
        const dx = ahead.x - point.x;
        const dz = ahead.z - point.z;
        const len = Math.hypot(dx, dz) || 1;
        return {
          name,
          progress,
          position: {
            x: point.x - (dx / len) * back + (dz / len) * 3.4,
            y: point.y + lift,
            z: point.z - (dz / len) * back - (dx / len) * 3.4
          },
          look: { x: ahead.x, y: ahead.y + 0.4, z: ahead.z }
        };
      });
    },
    finishShot() {
      const line = Math.max(0, samples[samples.length - 1].progress - 7.5);
      const point = pointOnCourse(samples, Math.max(0, line - 5));
      const ahead = pointOnCourse(samples, line + 2);
      const dx = ahead.x - point.x;
      const dz = ahead.z - point.z;
      const len = Math.hypot(dx, dz) || 1;
      return {
        position: {
          x: point.x + (dz / len) * 6.4,
          y: point.y + 2.3,
          z: point.z - (dx / len) * 6.4
        },
        look: { x: ahead.x, y: ahead.y + 0.45, z: ahead.z }
      };
    },
    openGate() {
      if (gateBody) gateBody.setEnabled(false);
      if (startGateMesh) startGateMesh.visible = false;
    },
    closeGate() {
      if (gateBody) gateBody.setEnabled(true);
      if (startGateMesh) startGateMesh.visible = true;
    }
  };
}

function sampleCourse(THREE) {
  const curve = new THREE.CatmullRomCurve3(
    COURSE.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.25
  );
  const count = 72;
  const points = curve.getSpacedPoints(count);
  const samples = [];
  let progress = 0;
  points.forEach((point, index) => {
    if (index > 0) progress += point.distanceTo(points[index - 1]);
    samples.push({ x: point.x, y: point.y, z: point.z, progress });
  });
  return samples;
}

function nearestOnCourse(samples, x, y, z, hint = 0) {
  let best = samples[0];
  let bestDist = Infinity;
  const minP = Math.max(0, hint - 8);
  const maxP = hint > 0 ? hint + 22 : Infinity;
  for (let i = 0; i < samples.length - 1; i += 1) {
    const a = samples[i];
    const b = samples[i + 1];
    if (b.progress < minP || a.progress > maxP) continue;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const denom = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / denom));
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const pz = a.z + abz * t;
    const dist = (x - px) * (x - px) + (z - pz) * (z - pz) + (y - py) * (y - py) * 2.4;
    if (dist < bestDist) {
      bestDist = dist;
      best = {
        x: px,
        y: py,
        z: pz,
        progress: a.progress + (b.progress - a.progress) * t
      };
    }
  }
  if (bestDist === Infinity && hint > 0) return nearestOnCourse(samples, x, y, z, 0);
  return best;
}

function pointOnCourse(samples, progress) {
  if (progress <= 0) return samples[0];
  for (let i = 0; i < samples.length - 1; i += 1) {
    const a = samples[i];
    const b = samples[i + 1];
    if (progress <= b.progress) {
      const t = (progress - a.progress) / Math.max(0.0001, b.progress - a.progress);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        progress
      };
    }
  }
  return samples[samples.length - 1];
}

function makeSky(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#6ea4d8');
  gradient.addColorStop(0.42, '#b9d4ee');
  gradient.addColorStop(0.7, '#f0d7b0');
  gradient.addColorStop(1, '#e7c89a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addColosseum(THREE, scene, materials, samples) {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(62, 64), materials.sand);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.4, 28);
  floor.receiveShadow = true;
  scene.add(floor);

  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(58, 60, 34, 64, 1, true),
    materials.stone
  );
  wall.position.set(0, 16, 28);
  scene.add(wall);

  for (let tier = 0; tier < 3; tier += 1) {
    const radius = 46 + tier * 4.2;
    const y = 6 + tier * 5.2;
    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * Math.PI * 2;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.1, 3.4), materials.stone);
      stand.position.set(Math.sin(angle) * radius, y, 28 + Math.cos(angle) * radius);
      stand.rotation.y = angle;
      stand.receiveShadow = true;
      scene.add(stand);
    }
  }

  const crowdGeo = new THREE.CapsuleGeometry(0.16, 0.38, 3, 6);
  const crowd = new THREE.InstancedMesh(crowdGeo, materials.crowd, 420);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 420; i += 1) {
    const tier = i % 3;
    const angle = (i / 420) * Math.PI * 2 * 3 + tier;
    const radius = 45.2 + tier * 4.2;
    dummy.position.set(Math.sin(angle) * radius, 7.1 + tier * 5.2, 28 + Math.cos(angle) * radius);
    dummy.rotation.y = angle;
    dummy.updateMatrix();
    crowd.setMatrixAt(i, dummy.matrix);
    crowd.setColorAt(i, new THREE.Color().setHSL((i % 9) / 12, 0.35, 0.42 + (i % 5) * 0.05));
  }
  crowd.instanceColor.needsUpdate = true;
  scene.add(crowd);

  for (let i = 0; i < 28; i += 1) {
    const angle = (i / 28) * Math.PI * 2;
    const radius = 52;
    const x = Math.sin(angle) * radius;
    const z = 28 + Math.cos(angle) * radius;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 16, 10), materials.stoneLight);
    column.position.set(x, 10, z);
    column.castShadow = true;
    scene.add(column);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.28, 8, 16, Math.PI), materials.stoneLight);
    arch.position.set(x, 18.2, z);
    arch.rotation.y = angle + Math.PI / 2;
    scene.add(arch);
    if (i % 3 === 0) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 1.3), i % 2 ? materials.banner : materials.bannerB);
      banner.position.set(Math.sin(angle) * 49.5, 12, 28 + Math.cos(angle) * 49.5);
      banner.rotation.y = angle;
      scene.add(banner);
    }
  }

  samples.forEach((point, index) => {
    if (index % 6 !== 0 || point.y < 8) return;
    const water = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 4.2), materials.water);
    water.position.set(point.x + 5.2, point.y - 0.7, point.z);
    scene.add(water);
  });
}

function makeMaterials(THREE, textured = false) {
  if (!THREE) {
    return {
      stone: null, stoneLight: null, sand: null, bronze: null, wood: null, woodDark: null,
      candyA: null, candyB: null, finish: null, banner: null, bannerB: null, water: null, crowd: null
    };
  }
  const lib = textured ? createTextureLibrary(THREE) : null;
  const pbr = (params, maps) => new THREE.MeshStandardMaterial({
    ...params,
    ...(maps || {}),
    roughness: maps ? 1 : params.roughness
  });
  return {
    stone: pbr({ color: 0xf0e2cc, metalness: 0.04, roughness: 0.84, side: THREE.DoubleSide }, lib?.stone),
    stoneLight: pbr({ color: 0xfff4e4, metalness: 0.03, roughness: 0.72 }, lib?.stone),
    sand: pbr({ color: 0xf3e0c0, metalness: 0.02, roughness: 0.9 }, lib?.sand),
    bronze: pbr({ color: 0xffffff, metalness: 0.88, roughness: 0.3 }, lib?.bronze),
    wood: pbr({ color: 0xffffff, metalness: 0.03, roughness: 0.52 }, lib?.wood),
    woodDark: pbr({ color: 0xffffff, metalness: 0.03, roughness: 0.56 }, lib?.woodDark),
    candyA: pbr({ color: 0xffffff, metalness: 0.08, roughness: 0.28 }, lib?.candyA),
    candyB: pbr({ color: 0xffffff, metalness: 0.08, roughness: 0.28 }, lib?.candyB),
    finish: pbr({ color: 0xf7f1e4, metalness: 0.1, roughness: 0.35 }),
    banner: pbr({ color: 0xffffff, metalness: 0.03, roughness: 0.8 }, lib?.bannerA),
    bannerB: pbr({ color: 0xffffff, metalness: 0.03, roughness: 0.8 }, lib?.bannerB),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x6eb7c8, metalness: 0.05, roughness: 0.08, transmission: 0.35, thickness: 0.4, transparent: true, opacity: 0.86
    }),
    crowd: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  };
}
