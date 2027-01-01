function quatFromEuler(THREE, x, y, z) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

export function marbleRadiusFor(count) {
  if (count <= 36) return 0.34;
  if (count <= 120) return 0.24;
  if (count <= 400) return 0.18;
  if (count <= 1200) return 0.14;
  return 0.11;
}

export function buildTrack({ THREE, RAPIER, world, scene }) {
  const movers = [];
  const materials = makeMaterials(THREE);
  const finishZ = 176;
  let gateBody = null;
  const physics = Boolean(RAPIER && world);

  const addBox = ({
    x, y, z, hx, hy, hz,
    rx = 0, ry = 0, rz = 0,
    material, friction = 0.32, restitution = 0.16, collide = true
  }) => {
    let body = null;
    if (collide && physics) {
      body = world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed()
          .setTranslation(x, y, z)
          .setRotation(quatFromEuler(THREE, rx, ry, rz))
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz)
          .setFriction(friction)
          .setRestitution(restitution),
        body
      );
    }
    if (scene && THREE && material) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    return body;
  };

  const addCylinder = ({
    x, y, z, halfHeight, radius, material,
    friction = 0.18, restitution = 0.82, rx = 0, ry = 0, rz = 0
  }) => {
    if (physics) {
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed()
          .setTranslation(x, y, z)
          .setRotation(quatFromEuler(THREE, rx, ry, rz))
      );
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(halfHeight, radius)
          .setFriction(friction)
          .setRestitution(restitution),
        body
      );
    }
    if (scene && THREE && material) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, halfHeight * 2, 22),
        material
      );
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  };

  const addKinematicBox = ({ x, y, z, hx, hy, hz, material, restitution = 0.7 }) => {
    let body = null;
    let mesh = null;
    if (physics) {
      body = world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z)
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.16).setRestitution(restitution),
        body
      );
    }
    if (scene && THREE && material) {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      scene.add(mesh);
    }
    return { body, mesh };
  };

  const addSlope = (z0, z1, y0, y1, width, material = materials.stone) => {
    const dz = z1 - z0;
    const dy = y1 - y0;
    const length = Math.hypot(dz, dy);
    const angle = Math.atan2(y0 - y1, dz);
    const cy = (y0 + y1) / 2 - 0.18;
    const cz = (z0 + z1) / 2;
    addBox({
      x: 0, y: cy, z: cz,
      hx: width / 2, hy: 0.18, hz: length / 2 + 0.22,
      rx: angle,
      material,
      friction: 0.2,
      restitution: 0.14
    });
    addBox({
      x: -width / 2 - 0.14, y: cy + 0.72, z: cz,
      hx: 0.14, hy: 0.95, hz: length / 2 + 0.24,
      rx: angle,
      material: materials.bronze,
      friction: 0.14,
      restitution: 0.32
    });
    addBox({
      x: width / 2 + 0.14, y: cy + 0.72, z: cz,
      hx: 0.14, hy: 0.95, hz: length / 2 + 0.24,
      rx: angle,
      material: materials.bronze,
      friction: 0.14,
      restitution: 0.32
    });
  };

  // Colosseum start bowl, sloped toward the gate.
  addBox({
    x: 0, y: 36.35, z: -1.2,
    hx: 7.5, hy: 0.2, hz: 5.8,
    rx: 0.16,
    material: materials.sand,
    friction: 0.12,
    restitution: 0.08
  });
  addBox({ x: -7.6, y: 38.15, z: -1.2, hx: 0.2, hy: 1.85, hz: 5.9, material: materials.bronze });
  addBox({ x: 7.6, y: 38.15, z: -1.2, hx: 0.2, hy: 1.85, hz: 5.9, material: materials.bronze });
  addBox({ x: 0, y: 38.15, z: -7.0, hx: 7.7, hy: 1.85, hz: 0.2, material: materials.stone });
  addBox({
    x: -5.15, y: 38.3, z: 2.6,
    hx: 0.16, hy: 1.3, hz: 2.4,
    ry: 0.55,
    material: materials.bronze,
    friction: 0.12
  });
  addBox({
    x: 5.15, y: 38.3, z: 2.6,
    hx: 0.16, hy: 1.3, hz: 2.4,
    ry: -0.55,
    material: materials.bronze,
    friction: 0.12
  });

  gateBody = addBox({
    x: 0, y: 37.15, z: 4.55,
    hx: 3.8, hy: 1.25, hz: 0.16,
    material: materials.gate,
    friction: 0.2,
    restitution: 0.04
  });

  addSlope(4.4, 16.4, 35.35, 31.5, 11.4, materials.stone);
  addSlope(16.2, 30.4, 31.5, 28.7, 13.6, materials.wood);

  const pegs = [
    [-4.0, 29.55, 19.6], [0, 29.4, 21.4], [4.0, 29.55, 19.6],
    [-2.1, 29.2, 23.6], [2.1, 29.2, 23.6],
    [-4.8, 29.0, 25.8], [4.8, 29.0, 25.8], [0, 28.95, 27.2]
  ];
  pegs.forEach(([x, y, z], i) => {
    addCylinder({
      x, y, z,
      halfHeight: 0.72,
      radius: 0.28,
      material: i % 2 ? materials.woodDark : materials.wood,
      restitution: 0.55
    });
  });

  const woodWheel = addKinematicBox({
    x: 0, y: 29.15, z: 24.6, hx: 3.6, hy: 0.16, hz: 0.22,
    material: materials.woodDark, restitution: 0.62
  });
  movers.push({
    ...woodWheel,
    update(t) {
      const rot = quatFromEuler(THREE, 0, t * 1.55, 0);
      if (this.body) this.body.setNextKinematicRotation(rot);
      if (this.mesh) this.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
    }
  });
  if (scene && THREE) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 14), materials.wood);
    hub.position.set(0, 29.3, 24.6);
    scene.add(hub);
  }

  addSlope(30.2, 44.4, 28.7, 25.7, 12.2, materials.frosting);
  [
    [-3.6, 27.55, 34.2, materials.candyA],
    [3.6, 27.45, 35.4, materials.candyB],
    [0, 27.25, 37.6, materials.candyC],
    [-4.4, 27.05, 39.4, materials.candyB],
    [4.4, 27.0, 40.2, materials.candyA]
  ].forEach(([x, y, z, material]) => {
    addCylinder({ x, y, z, halfHeight: 0.62, radius: 0.7, material, restitution: 0.9 });
  });

  const peppermint = addKinematicBox({
    x: 0, y: 26.55, z: 41.6, hx: 3.8, hy: 0.18, hz: 0.2,
    material: materials.peppermint, restitution: 0.78
  });
  movers.push({
    ...peppermint,
    update(t) {
      const rot = quatFromEuler(THREE, 0, -t * 1.9, 0);
      if (this.body) this.body.setNextKinematicRotation(rot);
      if (this.mesh) this.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
    }
  });

  addSlope(44.2, 52.4, 25.7, 23.8, 12.6, materials.stone);
  addBox({
    x: 0, y: 23.7, z: 57.4, hx: 0.2, hy: 0.75, hz: 5.6,
    material: materials.bronze
  });
  addSlope(52.2, 66.4, 23.8, 20.5, 12.8, materials.stone);
  addBox({
    x: -3.4, y: 21.55, z: 59.2, hx: 2.6, hy: 0.14, hz: 5.5, rx: 0.16,
    material: materials.frosting, friction: 0.18, restitution: 0.22
  });
  addBox({
    x: 3.4, y: 21.55, z: 59.2, hx: 2.6, hy: 0.14, hz: 5.5, rx: 0.16,
    material: materials.wood, friction: 0.18, restitution: 0.22
  });

  addSlope(66.2, 78.4, 20.5, 17.7, 11.4, materials.sand);

  addBox({
    x: -1.3, y: 16.85, z: 84.2, hx: 5.5, hy: 0.18, hz: 6.4, rx: 0.15, rz: 0.2,
    material: materials.stone, friction: 0.2
  });
  addBox({
    x: 1.4, y: 15.55, z: 94.4, hx: 5.5, hy: 0.18, hz: 6.4, rx: 0.15, rz: -0.22,
    material: materials.stone, friction: 0.2
  });
  addBox({ x: -7.1, y: 18.1, z: 89.2, hx: 0.16, hy: 1.35, hz: 12.4, material: materials.bronze });
  addBox({ x: 7.1, y: 17.3, z: 89.2, hx: 0.16, hy: 1.35, hz: 12.4, material: materials.bronze });
  addSlope(78.2, 100.4, 17.7, 14.6, 11.6, materials.stone);

  addSlope(100.2, 114.4, 14.6, 12.2, 11.0, materials.moss);
  [-2.5, 2.5].forEach((x, index) => {
    const z = 106.2 + index * 3.4;
    const hammer = addKinematicBox({
      x, y: 13.85, z, hx: 0.32, hy: 1.2, hz: 0.32,
      material: materials.ruin, restitution: 0.72
    });
    movers.push({
      ...hammer,
      update(t) {
        const swing = Math.sin(t * 2.15 + index) * 0.95;
        const rot = quatFromEuler(THREE, 0, 0, swing);
        if (this.body) this.body.setNextKinematicRotation(rot);
        if (this.mesh) this.mesh.quaternion.set(rot.x, rot.y, rot.z, rot.w);
      }
    });
  });

  addSlope(114.2, 124.4, 12.2, 10.4, 12.4, materials.moss);
  addBox({
    x: 0, y: 10.55, z: 122.4, hx: 2.4, hy: 0.12, hz: 2.2, rx: 0.42,
    material: materials.water, friction: 0.08, restitution: 0.2
  });

  addBox({
    x: -3.3, y: 9.55, z: 128.2, hx: 3.1, hy: 0.16, hz: 3.3, rz: 0.36, rx: 0.22,
    material: materials.wood, friction: 0.16
  });
  addBox({
    x: 3.3, y: 9.55, z: 128.2, hx: 3.1, hy: 0.16, hz: 3.3, rz: -0.36, rx: 0.22,
    material: materials.wood, friction: 0.16
  });
  addSlope(124.2, 132.2, 10.4, 8.7, 7.2, materials.wood);
  addSlope(132.0, 141.2, 8.7, 7.15, 6.6, materials.wood);

  addBox({
    x: 1.7, y: 6.55, z: 145.4, hx: 4.3, hy: 0.16, hz: 4.5, rx: 0.12, ry: 0.26,
    material: materials.frosting, friction: 0.18
  });
  addBox({
    x: -1.7, y: 5.6, z: 153.6, hx: 4.3, hy: 0.16, hz: 4.5, rx: 0.12, ry: -0.26,
    material: materials.candyA, friction: 0.18
  });
  addBox({ x: -6.3, y: 7.35, z: 149.4, hx: 0.16, hy: 1.25, hz: 10.2, material: materials.bronze });
  addBox({ x: 6.3, y: 6.95, z: 149.4, hx: 0.16, hy: 1.25, hz: 10.2, material: materials.bronze });
  addSlope(141.0, 158.4, 7.15, 4.7, 8.8, materials.frosting);

  addSlope(158.2, 172.6, 4.7, 2.35, 8.4, materials.sand);
  addBox({
    x: 0, y: 2.12, z: 176.6, hx: 4.5, hy: 0.16, hz: 4.8,
    material: materials.sand, friction: 0.42, restitution: 0.04
  });
  addBox({ x: -4.7, y: 3.25, z: 176.6, hx: 0.16, hy: 1.15, hz: 4.8, material: materials.bronze });
  addBox({ x: 4.7, y: 3.25, z: 176.6, hx: 0.16, hy: 1.15, hz: 4.8, material: materials.bronze });
  addBox({
    x: 0, y: 3.45, z: 181.3, hx: 4.7, hy: 1.35, hz: 0.18,
    material: materials.stone
  });

  if (scene && THREE) {
    addScenery(THREE, scene, materials);
    const line = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.05, 0.32), materials.finish);
    line.position.set(0, 2.34, 174.1);
    scene.add(line);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(240, 48), materials.ground);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -7.5, 80);
    floor.receiveShadow = true;
    scene.add(floor);

    scene.add(new THREE.HemisphereLight(0xffe2b8, 0x3a2a1c, 0.85));
    const sun = new THREE.DirectionalLight(0xffd7a1, 1.55);
    sun.position.set(22, 48, -16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 140;
    sun.shadow.camera.left = -36;
    sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 36;
    sun.shadow.camera.bottom = -36;
    scene.add(sun);
    const fill = new THREE.PointLight(0xffc27a, 14, 90);
    fill.position.set(-12, 24, 70);
    scene.add(fill);
  }

  return {
    finishZ,
    gateBody,
    movers,
    hopper: { x: 0, y: 40.2, z: -1.4, w: 13.4, d: 8.8 },
    openGate() {
      if (gateBody) gateBody.setEnabled(false);
    },
    closeGate() {
      if (gateBody) gateBody.setEnabled(true);
    }
  };
}

function addScenery(THREE, scene, materials) {
  for (let i = 0; i < 18; i += 1) {
    const z = -4 + i * 10.4;
    const y = 34 - i * 1.7;
    [-1, 1].forEach((side) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 8.6), materials.stone);
      stand.position.set(side * 16.5, y + 1.2, z);
      stand.receiveShadow = true;
      scene.add(stand);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.7, 8.6), materials.bronze);
      rail.position.set(side * 13.8, y + 2.8, z);
      scene.add(rail);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 2.2, 1.3),
        i % 3 === 0 ? materials.banner : i % 3 === 1 ? materials.candyB : materials.moss
      );
      banner.position.set(side * 13.6, y + 4.1, z);
      scene.add(banner);
    });
  }

  for (let i = 0; i < 10; i += 1) {
    const z = 8 + i * 16;
    [-1, 1].forEach((side) => {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 6.2, 10), materials.stone);
      column.position.set(side * 12.4, 30 - i * 2.6, z);
      column.castShadow = true;
      scene.add(column);
    });
  }

  const arch = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.28, 10, 28, Math.PI), materials.bronze);
  arch.position.set(0, 4.4, 174.2);
  arch.rotation.y = Math.PI / 2;
  scene.add(arch);
}

function makeMaterials(THREE) {
  if (!THREE) {
    return {
      stone: null, sand: null, bronze: null, wood: null, woodDark: null,
      frosting: null, peppermint: null, candyA: null, candyB: null, candyC: null,
      moss: null, ruin: null, water: null, gate: null, finish: null,
      banner: null, ground: null
    };
  }
  const pbr = (params) => new THREE.MeshStandardMaterial(params);
  return {
    stone: pbr({ color: 0xb7a48a, metalness: 0.08, roughness: 0.78 }),
    sand: pbr({ color: 0xcbb892, metalness: 0.04, roughness: 0.86 }),
    bronze: pbr({ color: 0xb08d57, metalness: 0.88, roughness: 0.28 }),
    wood: pbr({ color: 0xb07a45, metalness: 0.04, roughness: 0.62 }),
    woodDark: pbr({ color: 0x6f4728, metalness: 0.05, roughness: 0.58 }),
    frosting: pbr({ color: 0xf3c1d4, metalness: 0.08, roughness: 0.28 }),
    peppermint: pbr({ color: 0xf4efe8, metalness: 0.12, roughness: 0.24 }),
    candyA: pbr({ color: 0xff7aa2, metalness: 0.1, roughness: 0.22 }),
    candyB: pbr({ color: 0x7ad7ff, metalness: 0.1, roughness: 0.22 }),
    candyC: pbr({ color: 0xffd36a, metalness: 0.12, roughness: 0.2 }),
    moss: pbr({ color: 0x6d7d55, metalness: 0.05, roughness: 0.8 }),
    ruin: pbr({ color: 0x8d8474, metalness: 0.12, roughness: 0.7 }),
    water: pbr({ color: 0x6eb7c9, metalness: 0.18, roughness: 0.12, transparent: true, opacity: 0.72 }),
    gate: pbr({ color: 0xc9a15b, metalness: 0.8, roughness: 0.3 }),
    finish: pbr({ color: 0xf4efe4, metalness: 0.15, roughness: 0.4 }),
    banner: pbr({ color: 0x8d2f2a, metalness: 0.05, roughness: 0.7 }),
    ground: pbr({ color: 0x2a241c, metalness: 0.08, roughness: 0.92 })
  };
}
