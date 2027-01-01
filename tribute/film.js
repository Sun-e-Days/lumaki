import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const DURATION = 35;
const FLIGHT_START = 5.42;
const CA = { lat: 33.74, lon: -118.41 };

const canvas = document.getElementById("view");
const frame = document.getElementById("frame");
const flightVideo = document.getElementById("flightvid");
const flashEl = document.getElementById("flash");
const raysEl = document.getElementById("rays");
const gradeEl = document.getElementById("grade");
const benchWrap = document.getElementById("benchwrap");
const benchGlow = document.getElementById("benchglow");
const benchRim = document.getElementById("benchrim");
const titlecard = document.getElementById("titlecard");
const loadEl = document.getElementById("load");
const againBtn = document.getElementById("again");
const credit = document.getElementById("credit");
const fx = document.getElementById("fx");
const fxCtx = fx.getContext("2d");

const params = new URLSearchParams(location.search);
const forcedQuality = params.get("quality");
const startAt = Number(params.get("t") || 0);
const capture = params.get("capture") === "1";
if (capture) document.body.classList.add("capture");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.01, 2000);
const clock = new THREE.Clock();

let composer, bloomPass;
let earth, clouds, cloudsSoft, atmosphere, atmosphereOuter, beam, stars, flock, heroFlock, burstGlow;
let playing = false;
let filmTime = startAt;
let texturesReady = false;
let earthYaw = -1.58;
let flightUrl = "";

const look = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();
const basisX = new THREE.Vector3();
const basisY = new THREE.Vector3();
const basisZ = new THREE.Vector3();
const basisM = new THREE.Matrix4();

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
function range(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }

function latLonToVec(lat, lon, radius) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function geo(lat, lon, radius) {
  return latLonToVec(lat, lon, radius).applyAxisAngle(new THREE.Vector3(0, 1, 0), earthYaw);
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.16, "rgba(255,244,214,0.78)");
  grd.addColorStop(0.46, "rgba(255,206,130,0.2)");
  grd.addColorStop(1, "rgba(255,180,80,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const glowTex = makeGlowTexture();

function loadTexture(url, color = true) {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(url, (tex) => {
      tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      resolve(tex);
    }, undefined, reject);
  });
}

function makeStars() {
  const count = 1800;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 80 + Math.random() * 40;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const warm = Math.random() > 0.86;
    const b = 0.28 + Math.random() * 0.62;
    col[i * 3] = b * (warm ? 1 : 0.88);
    col[i * 3 + 1] = b * (warm ? 0.92 : 0.93);
    col[i * 3 + 2] = b * (warm ? 0.74 : 1);
  }
  const geoStars = new THREE.BufferGeometry();
  geoStars.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geoStars.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.034,
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geoStars, mat);
  scene.add(points);
  return points;
}

function earthMaterial(day, night, spec, topo, clouds) {
  return new THREE.ShaderMaterial({
    uniforms: {
      dayMap: { value: day },
      nightMap: { value: night },
      specMap: { value: spec },
      topoMap: { value: topo },
      cloudMap: { value: clouds },
      sunDir: { value: new THREE.Vector3(0.2, 0.08, 1).normalize() },
      nightMix: { value: 0 },
      glow: { value: 0 },
      coastGlow: { value: new THREE.Vector3(0, 1, 0) },
      cityGain: { value: 1.15 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform sampler2D specMap;
      uniform sampler2D topoMap;
      uniform sampler2D cloudMap;
      uniform vec3 sunDir;
      uniform float nightMix;
      uniform float glow;
      uniform vec3 coastGlow;
      uniform float cityGain;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 viewDir = normalize(cameraPosition - vWorld);
        vec3 sun = normalize(sunDir);
        float ndl = dot(n, sun);
        float dayMask = smoothstep(-0.18, 0.28, ndl);

        vec3 dayCol = texture2D(dayMap, vUv).rgb;
        vec3 nightCol = texture2D(nightMap, vUv).rgb;
        float water = texture2D(specMap, vUv).r;
        float topo = texture2D(topoMap, vUv).r;
        float cloud = dot(textureLod(cloudMap, vUv, 0.85).rgb, vec3(0.299, 0.587, 0.114));
        cloud = pow(smoothstep(0.12, 0.58, cloud), 0.90);

        dayCol = pow(max(dayCol, 0.0), vec3(1.02));
        dayCol *= 0.94 + topo * 0.08;
        float luma = dot(dayCol, vec3(0.299, 0.587, 0.114));
        dayCol = mix(vec3(luma), dayCol, 0.78);
        dayCol *= vec3(0.98, 1.00, 0.94);
        float ice = smoothstep(0.52, 0.82, luma) * (1.0 - water);
        dayCol = mix(dayCol, vec3(0.84, 0.86, 0.88), ice * 0.62);
        vec3 ocean = mix(dayCol, vec3(0.012, 0.046, 0.112), 0.72) * vec3(0.62, 0.82, 1.08);
        dayCol = mix(dayCol, ocean, water * 0.94);
        dayCol *= 1.0 - cloud * mix(0.08, 0.18, water);

        float lambert = 0.50 + 0.46 * max(ndl, 0.0);
        vec3 lit = dayCol * lambert;
        lit *= mix(1.0, 0.92, water);

        float city = max(nightCol.r, max(nightCol.g, nightCol.b));
        vec3 cities = nightCol * vec3(2.05, 1.38, 0.46) * smoothstep(0.014, 0.14, city);
        cities *= (1.0 - dayMask * 0.58) * cityGain;
        vec3 nightGround = dayCol * mix(vec3(0.28, 0.27, 0.22), vec3(0.12, 0.13, 0.13), nightMix);
        nightGround = mix(nightGround, vec3(0.008, 0.016, 0.034), water * 0.80);
        nightGround = mix(nightGround, vec3(0.09, 0.10, 0.11), ice * 0.50);
        nightGround += vec3(0.005, 0.007, 0.014);
        float shade = dayMask * (1.0 - nightMix);
        vec3 color = mix(nightGround + cities, lit, shade);

        float term = smoothstep(-0.16, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.26, ndl));
        color += vec3(0.16, 0.26, 0.44) * term * 0.03 * (1.0 - nightMix);

        float coast = pow(max(dot(n, normalize(coastGlow)), 0.0), 140.0);
        color += vec3(1.0, 0.86, 0.58) * coast * glow * 0.22;
        float coastWide = pow(max(dot(n, normalize(coastGlow)), 0.0), 36.0);
        color += vec3(1.0, 0.80, 0.46) * coastWide * glow * 0.025;

        float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 4.4);
        color += vec3(0.28, 0.52, 0.92) * fres * (0.34 - nightMix * 0.06);
        float limb = pow(1.0 - max(dot(n, viewDir), 0.0), 1.8);
        color *= 1.0 - limb * 0.10;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

function atmosphereMaterial(outer) {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(outer ? 0x3a74c4 : 0x86b8e8) },
      intensity: { value: outer ? 0.28 : 0.52 },
      power: { value: outer ? 4.8 : 5.6 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      uniform float power;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), power);
        gl_FragColor = vec4(glowColor, fres * intensity);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

function cloudMaterial(map, spec, soft) {
  return new THREE.ShaderMaterial({
    uniforms: {
      cloudMap: { value: map },
      specMap: { value: spec },
      sunDir: { value: new THREE.Vector3(0.2, 0.15, 1) },
      opacity: { value: soft ? 0.20 : 0.64 },
      nightMix: { value: 0 },
      soft: { value: soft ? 1 : 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform sampler2D cloudMap;
      uniform sampler2D specMap;
      uniform vec3 sunDir;
      uniform float opacity;
      uniform float nightMix;
      uniform float soft;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        float lod = mix(1.15, 2.15, soft);
        float c = dot(textureLod(cloudMap, vUv, lod).rgb, vec3(0.299, 0.587, 0.114));
        float hazeLod = lod + 1.05;
        float hazeC = dot(textureLod(cloudMap, vUv, hazeLod).rgb, vec3(0.299, 0.587, 0.114));
        c = pow(max(c, 0.0), 0.86);
        hazeC = pow(max(hazeC, 0.0), 0.84);
        float haze = smoothstep(mix(0.04, 0.07, soft), mix(0.28, 0.34, soft), hazeC);
        float body = smoothstep(mix(0.14, 0.18, soft), mix(0.52, 0.60, soft), c);
        float water = texture2D(specMap, vUv).r;
        float alpha = haze * mix(0.42, 0.30, soft) + body * mix(0.50, 0.36, soft);
        alpha *= mix(0.78, 1.0, water);
        alpha = clamp(alpha, 0.0, 1.0);
        vec3 n = normalize(vNormal);
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float sunLit = max(dot(n, normalize(sunDir)), 0.0);
        float lit = 0.50 + 0.28 * sunLit;
        lit *= 1.0 - nightMix * 0.62;
        vec3 cloudCol = mix(vec3(0.20, 0.26, 0.36), vec3(0.72, 0.76, 0.80), max(c, hazeC)) * lit;
        float limb = smoothstep(0.0, 0.20, abs(dot(n, viewDir)));
        gl_FragColor = vec4(cloudCol, alpha * opacity * limb);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

function beamMaterial(gain, tightness) {
  return new THREE.ShaderMaterial({
    uniforms: {
      opacity: { value: 0 },
      gain: { value: gain },
      tightness: { value: tightness },
      color: { value: new THREE.Color(0xffc56a) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float opacity;
      uniform float gain;
      uniform float tightness;
      uniform vec3 color;
      varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float core = exp(-x * x * tightness);
        float haze = exp(-x * x * (tightness * 0.18));
        float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float along = smoothstep(0.0, 0.02, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float shaft = mix(0.55, 1.0, 1.0 - vUv.y);
        float a = (core * 0.12 + haze * 0.88) * along * shaft * edge * opacity * gain;
        a = min(a, 0.28);
        vec3 col = mix(color, vec3(1.0, 0.94, 0.78), core * 0.18);
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
  });
}

function makeBeam() {
  const group = new THREE.Group();
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMaterial(0.48, 0.08));
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMaterial(0.22, 0.22));
  const core = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMaterial(0.10, 0.55));
  group.add(haze, shaft, core);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd089,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  }));
  group.add(glow);

  const pCount = 520;
  const pPos = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) pSeed[i] = Math.random();
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffd28a,
    size: 0.012,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  group.add(particles);
  group.userData = { haze, shaft, core, glow, particles, pSeed };
  group.visible = false;
  scene.add(group);
  return group;
}

function orientBillboard(object, origin, dir) {
  basisY.copy(dir).normalize();
  basisZ.copy(camera.position).sub(origin).normalize();
  basisX.crossVectors(basisY, basisZ);
  if (basisX.lengthSq() < 1e-6) basisX.set(1, 0, 0);
  basisX.normalize();
  basisZ.crossVectors(basisX, basisY).normalize();
  basisM.makeBasis(basisX, basisY, basisZ);
  object.quaternion.setFromRotationMatrix(basisM);
}

function hash01(i, salt) {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function heartPoint(u, target) {
  const t = u * Math.PI * 2;
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return target.set(x / 29.4, (y + 1.4) / 29.4, 0);
}

function ribbonPoint(u, target) {
  const t = clamp(u, 0, 0.999);
  const leftTail = 0.175;
  const crossIn = 0.215;
  const loopEnd = 0.785;
  const crossOut = 0.825;
  const tailX = 0.230;
  const tailY = -0.58;
  const knotY = 0.010;
  const loopCy = 0.292;
  const loopRx = 0.198;
  const loopRyTop = 0.228;
  const loopRyBot = 0.236;

  if (t < leftTail) {
    const k = t / leftTail;
    const ease = smoother(k);
    const x = lerp(-tailX, -0.034, ease) + Math.sin(k * Math.PI) * -0.008;
    const y = lerp(tailY, knotY - 0.055, ease);
    return target.set(x, y, 0);
  }

  if (t < crossIn) {
    const k = (t - leftTail) / (crossIn - leftTail);
    const x = lerp(-0.034, 0.028, k);
    const y = lerp(knotY - 0.055, knotY + 0.052, k);
    return target.set(x, y, 0);
  }

  if (t < loopEnd) {
    const k = (t - crossIn) / (loopEnd - crossIn);
    const ang = -Math.PI * 0.42 + k * Math.PI * 2;
    const s = Math.sin(ang);
    const up = (s + 1) * 0.5;
    const pinch = 0.16 + 0.84 * Math.pow(up, 0.72);
    const x = Math.cos(ang) * loopRx * pinch;
    const y = loopCy + (s >= 0 ? s * loopRyTop : s * loopRyBot);
    const join = smoother(range(-s, 0.78, 1.0));
    const side = Math.sign(Math.cos(ang) || 1);
    return target.set(
      lerp(x, side * 0.026, join * 0.70),
      lerp(y, knotY + 0.050, join * 0.62),
      0
    );
  }

  if (t < crossOut) {
    const k = (t - loopEnd) / (crossOut - loopEnd);
    const x = lerp(-0.028, 0.034, k);
    const y = lerp(knotY + 0.052, knotY - 0.055, k);
    return target.set(x, y, 0);
  }

  const k = (t - crossOut) / (1 - crossOut);
  const ease = smoother(k);
  const x = lerp(0.034, tailX, ease) + Math.sin(k * Math.PI) * 0.008;
  const y = lerp(knotY - 0.055, tailY, ease);
  return target.set(x, y, 0);
}

function makeFlock(map, count) {
  const group = new THREE.Group();
  const birds = [];
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      color: 0xf4f1ea,
    }));
    sprite.renderOrder = 4;
    group.add(sprite);
    const lanes = 5;
    const lane = ((i % lanes) - (lanes - 1) / 2) / ((lanes - 1) / 2);
    const along = Math.floor(i / lanes) + hash01(i, 3) * 0.8;
    const alongCount = Math.ceil(count / lanes);
    const region = hash01(i, 1);
    let slat;
    let slon;
    if (region < 0.30) {
      slat = 30 + hash01(i, 2) * 18;
      slon = -136 + hash01(i, 8) * 18;
    } else if (region < 0.55) {
      slat = 16 + hash01(i, 2) * 16;
      slon = -118 + hash01(i, 8) * 18;
    } else if (region < 0.78) {
      slat = 28 + hash01(i, 2) * 14;
      slon = -102 + hash01(i, 8) * 16;
    } else {
      slat = 32 + hash01(i, 2) * 12;
      slon = -84 + hash01(i, 8) * 16;
    }
    birds.push({
      sprite,
      delay: hash01(i, 4) * 0.16,
      spin: (hash01(i, 5) - 0.5) * 0.55,
      flap: hash01(i, 6) * Math.PI * 2,
      size: 1.18 + hash01(i, 7) * 0.22,
      heartU: (along + lane * 0.012) / alongCount,
      heartFill: 0,
      ribbonU: (along + lane * 0.010) / alongCount,
      lane: lane,
      reveal: hash01(i, 11),
      scatterLat: slat,
      scatterLon: slon,
      scatter: new THREE.Vector3(),
    });
  }

  const dustCount = 1400;
  const dustPos = new Float32Array(dustCount * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffe8c4,
    size: 0.01,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  group.add(dust);

  const sparkCount = 280;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    map: glowTex,
    color: 0xfff6e4,
    size: 0.018,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  group.add(sparks);

  scene.add(group);
  return {
    group, birds, dust, sparks,
    heart: new THREE.Vector3(),
    ribbon: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    next: new THREE.Vector3(),
  };
}

function makeHeroFlock(map) {
  const group = new THREE.Group();
  const birds = [];
  for (let i = 0; i < 3; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      color: 0xf4f1ea,
    }));
    group.add(sprite);
    birds.push({ sprite, phase: i * 1.1, lane: i });
  }
  scene.add(group);
  return { group, birds };
}

function beamAmount(t) {
  if (t < 1.92 || t > 5.36) return 0;
  return smoother(range(t, 1.98, 2.20)) * (1 - smoother(range(t, 4.92, 5.30)));
}

function placeBeam(t) {
  const origin = geo(CA.lat, CA.lon, 1.012);
  camera.updateMatrixWorld();
  camUp.setFromMatrixColumn(camera.matrixWorld, 1);
  camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  const dir = camUp.clone().multiplyScalar(0.97).addScaledVector(camRight, -0.08);
  dir.add(origin.clone().normalize().multiplyScalar(0.06)).normalize();

  const on = beamAmount(t);
  const shaftOn = on * (1 - smoother(range(t, 4.90, 5.22)));
  beam.visible = on > 0.01;
  beam.position.copy(origin);
  orientBillboard(beam, origin, dir);

  const ud = beam.userData;
  const altitude = Math.max(0.06, camera.position.length() - 1.0);
  const close = smoother(range(camera.position.length(), 4.4, 1.25));
  const bloom = smoother(range(t, 2.4, 4.3));
  ud.haze.material.uniforms.opacity.value = shaftOn * lerp(0.34, 0.18, close);
  ud.shaft.material.uniforms.opacity.value = shaftOn * lerp(0.16, 0.08, close);
  ud.core.material.uniforms.opacity.value = shaftOn * lerp(0.05, 0.025, close);
  ud.glow.material.opacity = on * lerp(0.38, 0.22, close) * lerp(1.0, 1.06, bloom);
  ud.particles.material.opacity = shaftOn * 0.03;
  ud.particles.material.size = lerp(0.008, 0.006, close);
  const width = altitude * lerp(0.11, 0.16, close) * lerp(1.0, 1.12, bloom);
  const len = Math.min(altitude * lerp(2.55, 1.85, close), 4.4);
  ud.glow.scale.setScalar(width * lerp(2.6, 3.4, close) * lerp(1.0, 1.08, bloom));
  ud.haze.scale.set(width * 5.4, len, 1);
  ud.shaft.scale.set(width * 2.2, len, 1);
  ud.core.scale.set(width * 0.70, len, 1);
  ud.haze.position.y = len * 0.5;
  ud.shaft.position.y = len * 0.5;
  ud.core.position.y = len * 0.5;

  const pos = ud.particles.geometry.attributes.position;
  for (let i = 0; i < ud.pSeed.length; i++) {
    const rise = (ud.pSeed[i] + t * 0.12) % 1;
    const a = ud.pSeed[i] * 28.0;
    const r = (0.01 + ud.pSeed[i] * 0.05) * width;
    pos.setXYZ(i, Math.cos(a) * r, rise * len * 0.9, Math.sin(a) * r * 0.4);
  }
  pos.needsUpdate = true;

  earth.material.uniforms.glow.value = on * lerp(0.22, 0.34, close) * lerp(1.0, 0.45, 1.0 - earth.material.uniforms.nightMix.value);
  earth.material.uniforms.coastGlow.value.copy(origin.clone().normalize());
  const closeAir = smoother(range(camera.position.length(), 3.4, 1.3));
  const night = earth.material.uniforms.nightMix.value;
  atmosphere.material.uniforms.intensity.value = lerp(0.58, 0.36, night) * lerp(1.0, 0.12, closeAir);
  atmosphereOuter.material.uniforms.intensity.value = lerp(0.30, 0.18, night) * lerp(1.0, 0.08, closeAir);
  return on;
}

function nightAmount(t) {
  const intoNight = smoother(range(t, 0.52, 0.96));
  const backToDay = smoother(range(t, 4.28, 4.78));
  if (t < 4.28) return intoNight;
  if (t < 24.15) return intoNight * (1 - backToDay);
  return 0;
}

function sunForTime(t) {
  const n = nightAmount(t);
  camera.updateMatrixWorld();
  const view = camera.position.clone().normalize();
  camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  camUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();

  const daySun = view.clone().multiplyScalar(0.97).addScaledVector(camRight, 0.06).addScaledVector(camUp, 0.08).normalize();
  const nightSun = view.clone().multiplyScalar(-0.08).addScaledVector(camRight, 0.94).addScaledVector(camUp, 0.08).normalize();
  const sweep = t < 4.28 ? smoother(range(t, 0.48, 0.94)) : n;
  const sun = earth.material.uniforms.sunDir.value;
  sun.copy(daySun).lerp(nightSun, sweep).normalize();

  earth.material.uniforms.nightMix.value = n;
  clouds.material.uniforms.sunDir.value.copy(sun);
  clouds.material.uniforms.nightMix.value = n;
  cloudsSoft.material.uniforms.sunDir.value.copy(sun);
  cloudsSoft.material.uniforms.nightMix.value = n;
  const close = smoother(range(camera.position.length(), 3.2, 1.2));
  const cloudFade = lerp(1.0, 0.12, smoother(range(camera.position.length(), 2.70, 1.60)));
  const deepNight = smoother(range(t, 0.98, 1.32));
  const nightClouds = lerp(1.0, 0.70, n) * lerp(1.0, 0.78, deepNight);
  clouds.material.uniforms.opacity.value = 0.58 * cloudFade * nightClouds;
  cloudsSoft.material.uniforms.opacity.value = 0.26 * cloudFade * nightClouds;
  earth.material.uniforms.cityGain.value = lerp(1.15, 1.62, n) * lerp(1.0, 0.94, close);
  const nightClose = n * close;
  renderer.toneMappingExposure = lerp(1.02, 0.84, n) * lerp(1.0, 0.88, deepNight) * lerp(1.0, 0.82, nightClose) * lerp(1.0, 0.92, close * (1.0 - n));
  return n;
}

function keyCamera(t) {
  const keys = [
    { t: 0.00, dist: 7.88, lat: 31.6, lon: -124.0, lookLat: 31.6, lookLon: -124.0, fov: 32 },
    { t: 0.45, dist: 7.62, lat: 31.8, lon: -123.2, lookLat: 31.8, lookLon: -123.2, fov: 32 },
    { t: 0.80, dist: 7.05, lat: 32.0, lon: -121.5, lookLat: 32.0, lookLon: -121.5, fov: 32 },
    { t: 1.05, dist: 6.35, lat: 31.4, lon: -122.0, lookLat: 31.6, lookLon: -120.5, fov: 32 },
    { t: 1.40, dist: 5.55, lat: 30.4, lon: -124.5, lookLat: 31.4, lookLon: -120.8, fov: 32 },
    { t: 1.80, dist: 4.85, lat: 29.4, lon: -127.5, lookLat: 31.2, lookLon: -121.2, fov: 32 },
    { t: 2.20, dist: 4.15, lat: 29.0, lon: -128.6, lookLat: 32.0, lookLon: -120.4, fov: 33 },
    { t: 2.60, dist: 3.20, lat: 29.2, lon: -126.8, lookLat: 33.6, lookLon: -119.6, fov: 34 },
    { t: 3.05, dist: 2.25, lat: 29.8, lon: -123.8, lookLat: 34.8, lookLon: -119.8, fov: 35 },
    { t: 3.40, dist: 1.54, lat: 29.8, lon: -121.2, lookLat: 35.6, lookLon: -120.4, fov: 36 },
    { t: 3.55, dist: 1.48, lat: 29.5, lon: -120.8, lookLat: 35.8, lookLon: -120.6, fov: 36 },
    { t: 4.15, dist: 1.40, lat: 29.2, lon: -120.5, lookLat: 36.0, lookLon: -120.8, fov: 36 },
    { t: 4.70, dist: 1.34, lat: 28.9, lon: -120.3, lookLat: 36.1, lookLon: -121.0, fov: 36 },
    { t: 5.15, dist: 1.30, lat: 28.7, lon: -120.1, lookLat: 36.0, lookLon: -120.9, fov: 36 },
    { t: 5.42, dist: 1.28, lat: 28.6, lon: -120.0, lookLat: 35.8, lookLon: -120.7, fov: 36 },
    { t: 24.42, dist: 1.32, lat: 28.9, lon: -120.3, lookLat: 35.8, lookLon: -120.6, fov: 35 },
    { t: 25.00, dist: 1.42, lat: 29.4, lon: -120.6, lookLat: 35.2, lookLon: -120.2, fov: 36 },
    { t: 25.28, dist: 1.78, lat: 30.4, lon: -119.6, lookLat: 34.0, lookLon: -117.6, fov: 35 },
    { t: 25.50, dist: 2.55, lat: 31.6, lon: -116.8, lookLat: 33.2, lookLon: -113.6, fov: 34 },
    { t: 25.95, dist: 3.85, lat: 32.8, lon: -111.5, lookLat: 33.4, lookLon: -107.5, fov: 33 },
    { t: 26.30, dist: 5.15, lat: 33.2, lon: -107.0, lookLat: 33.4, lookLon: -104.5, fov: 32 },
    { t: 26.80, dist: 6.35, lat: 33.3, lon: -104.2, lookLat: 33.3, lookLon: -103.2, fov: 32 },
    { t: 27.25, dist: 7.05, lat: 33.2, lon: -102.6, lookLat: 33.2, lookLon: -102.2, fov: 32 },
    { t: 27.70, dist: 7.28, lat: 33.2, lon: -102.0, lookLat: 33.2, lookLon: -102.0, fov: 32 },
    { t: 35.00, dist: 7.28, lat: 33.2, lon: -102.0, lookLat: 33.2, lookLon: -102.0, fov: 32 },
  ];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const k = smoother(range(t, a.t, b.t));
  return {
    dist: lerp(a.dist, b.dist, k),
    lat: lerp(a.lat, b.lat, k),
    lon: lerp(a.lon, b.lon, k),
    lookLat: lerp(a.lookLat, b.lookLat, k),
    lookLon: lerp(a.lookLon, b.lookLon, k),
    fov: lerp(a.fov, b.fov, k),
  };
}

function setSpaceCamera(t) {
  const shot = keyCamera(t);
  const dir = geo(shot.lat, shot.lon, 1).normalize();
  camera.position.copy(dir).multiplyScalar(shot.dist);
  look.copy(geo(shot.lookLat, shot.lookLon, 1));
  if (shot.dist > 2.55) look.multiplyScalar(0.0);
  camera.up.set(0, 1, 0);
  camera.lookAt(look);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();

  const rise = smoother(range(t, 25.70, 27.45));
  canvas.style.transform = `translateY(${(-(rise * 19.6)).toFixed(3)}%)`;
}

function placeHero(t) {
  if (!heroFlock) return;
  const on = smoother(range(t, 4.86, 5.02)) * (1 - smoother(range(t, 5.30, 5.52)));
  heroFlock.group.visible = on > 0.01;
  if (on <= 0.01) return;
  const ca = geo(CA.lat, CA.lon, 1.03);
  heroFlock.group.position.copy(ca);
  heroFlock.group.quaternion.copy(camera.quaternion);
  const spots = [
    [-0.046, -0.010],
    [0.012, -0.062],
    [0.038, -0.028],
  ];
  for (let i = 0; i < heroFlock.birds.length; i++) {
    const b = heroFlock.birds[i];
    const u = smoother(range(t, 4.92 + i * 0.05, 5.32));
    const flap = 1 + Math.sin(t * 11 + b.phase) * 0.10;
    b.sprite.position.set(spots[i][0] - u * 0.010, spots[i][1] + u * 0.008, 0.012);
    const heroDepth = Math.max(0.18, camera.position.distanceTo(heroFlock.group.position));
    const s = heroDepth * 0.055 * (1 + i * 0.12);
    b.sprite.scale.set(s * flap, s * 0.62, 1);
    b.sprite.material.rotation = i === 0 ? -0.18 : 0.08;
    b.sprite.material.color.set(0xb4aea3);
    b.sprite.material.opacity = on * (0.78 + 0.14 * u);
  }
}

function placeBurst(t) {
  const on = smoother(range(t, 24.85, 25.25)) * (1 - smoother(range(t, 26.3, 27.1)));
  burstGlow.visible = on > 0.01;
  if (!burstGlow.visible) return;
  burstGlow.position.copy(geo(CA.lat, CA.lon, 1.04));
  const pulse = 0.85 + 0.15 * Math.sin(t * 6.0);
  const closeBurst = smoother(range(camera.position.length(), 3.4, 1.6));
  burstGlow.scale.setScalar((0.028 + on * 0.034) * pulse * lerp(1.0, 0.55, closeBurst));
  burstGlow.material.opacity = on * lerp(0.42, 0.28, closeBurst);
}

function placeFlock(t) {
  if (!flock) return;
  const visible = t >= 25.02 && t <= 35;
  flock.group.visible = visible;
  if (!visible) return;

  const burst = smoother(range(t, 24.92, 25.28));
  const spreadAmt = smoother(range(t, 25.00, 25.46));
  const heart = smoother(range(t, 26.85, 27.70));
  const ribbon = smooth(range(t, 28.55, 30.15));
  const solid = smoother(range(t, 30.15, 30.60));
  const packed = smoother(range(heart, 0.08, 0.70));

  const forward = camera.position.clone().normalize();
  flock.group.position.copy(forward).multiplyScalar(1.055);
  flock.group.quaternion.copy(camera.quaternion);
  const scale = lerp(0.86, 0.94, smoother(range(t, 25.8, 27.5)));
  flock.group.scale.setScalar(scale);
  flock.group.updateMatrixWorld(true);

  const caWorld = geo(CA.lat, CA.lon, 1.04);
  const origin = flock.group.worldToLocal(caWorld.clone());
  origin.z = 0.02;

  for (let i = 0; i < flock.birds.length; i++) {
    const b = flock.birds[i];
    const localBurst = smoother(clamp((burst - b.delay * 0.18) / 0.72, 0, 1));
    const scatterWorld = geo(b.scatterLat, b.scatterLon, 1.06);
    b.scatter.copy(flock.group.worldToLocal(scatterWorld.clone()));
    b.scatter.z = 0.02;

    heartPoint(((b.heartU % 1) + 1) % 1, flock.heart);
    flock.heart.multiplyScalar(1.28);
    heartPoint((((b.heartU + 0.012) % 1) + 1) % 1, flock.next);
    flock.next.multiplyScalar(1.28);
    flock.tangent.copy(flock.next).sub(flock.heart);
    let nx = -flock.tangent.y;
    let ny = flock.tangent.x;
    let nlen = Math.hypot(nx, ny) || 1;
    const heartHeading = Math.atan2(flock.tangent.y, flock.tangent.x);
    const heartLane = b.lane * 0.018;
    flock.heart.x += (nx / nlen) * heartLane;
    flock.heart.y += (ny / nlen) * heartLane;
    flock.heart.y += 0.01;

    ribbonPoint(clamp(b.ribbonU, 0, 0.999), flock.ribbon);
    flock.ribbon.multiplyScalar(1.08);
    flock.ribbon.y += 0.02;
    ribbonPoint(Math.min(0.999, b.ribbonU + 0.012), flock.tangent);
    flock.tangent.multiplyScalar(1.08);
    flock.tangent.y += 0.02;
    flock.tangent.sub(flock.ribbon);
    nx = -flock.tangent.y;
    ny = flock.tangent.x;
    nlen = Math.hypot(nx, ny) || 1;
    const ribbonHeading = Math.atan2(flock.tangent.y, flock.tangent.x);
    const ribbonLane = b.lane * 0.016;
    flock.ribbon.x += (nx / nlen) * ribbonLane;
    flock.ribbon.y += (ny / nlen) * ribbonLane;

    const formed = flock.heart.clone().lerp(flock.ribbon, ribbon);
    const holdSpread = spreadAmt * (1 - smoother(range(heart, 0.15, 0.85)));
    const dest = formed.multiplyScalar(heart).add(b.scatter.clone().multiplyScalar(holdSpread));
    const pos = origin.clone().lerp(dest, localBurst);
    pos.z += 0.012;
    pos.y += Math.sin(t * 1.7 + b.flap) * 0.002 * (1 - solid);

    const scatterHero = b.reveal > 0.968;
    const heartHero = b.reveal > 0.962;
    const showBird = ribbon > 0.02 || (heart > 0.04 && heartHero) || (heart <= 0.04 && scatterHero);
    const flap = 1 + Math.sin(t * 10.2 + b.flap) * lerp(0.14, 0.05, Math.max(heart, ribbon));
    const formedScale = ribbon > 0.15 ? lerp(0.42, 0.34, packed) : lerp(2.35, 2.05, packed);
    const scatterScale = scatterHero ? 2.55 : 0.0;
    const sizeMix = lerp(scatterScale, formedScale, Math.max(heart, ribbon));
    const viewDepth = Math.max(0.42, camera.position.distanceTo(flock.group.position));
    const s = viewDepth * 0.0084 * b.size * (0.78 + 0.22 * localBurst) * sizeMix;
    const scatterHeading = Math.atan2(b.scatter.y - origin.y, b.scatter.x - origin.x);
    const formedHeading = lerp(heartHeading, ribbonHeading, ribbon);
    const heading = heart > 0.02 ? lerp(scatterHeading, formedHeading, smoother(range(heart, 0.0, 0.55))) : scatterHeading;
    b.sprite.position.copy(pos);
    b.sprite.scale.set(s * flap, s * 0.58, 1);
    b.sprite.material.rotation = heading - Math.PI * 0.5 + b.spin * lerp(0.85, 0.18, Math.max(heart, ribbon));
    b.sprite.material.opacity = showBird ? localBurst * 0.98 : 0;
  }

  const dustPos = flock.dust.geometry.attributes.position;
  for (let i = 0; i < dustPos.count; i++) {
    const u = (i / dustPos.count + t * 0.03) % 1;
    const along = ribbon > 0.08 ? ribbonPoint(u, flock.ribbon) : heartPoint(u, flock.heart);
    if (ribbon > 0.08) {
      along.multiplyScalar(1.08);
      along.y += 0.02;
    } else {
      along.multiplyScalar(1.28);
      along.y += 0.01;
    }
    const a = i * 1.7 + t * 1.5;
    dustPos.setXYZ(
      i,
      along.x + Math.sin(a) * 0.012,
      along.y + Math.cos(a * 1.3) * 0.010,
      0.02
    );
  }
  dustPos.needsUpdate = true;
  flock.dust.material.opacity = heart * 0.16 + ribbon * 0.22;

  const sparkPos = flock.sparks.geometry.attributes.position;
  for (let i = 0; i < sparkPos.count; i++) {
    const u = (i / sparkPos.count + t * 0.02) % 1;
    const along = ribbon > 0.2 ? ribbonPoint(u, flock.ribbon) : heartPoint(u, flock.heart);
    if (ribbon > 0.2) {
      along.multiplyScalar(1.08);
      along.y += 0.02;
    } else {
      along.multiplyScalar(1.28);
      along.y += 0.01;
    }
    sparkPos.setXYZ(i, along.x, along.y, 0.03);
  }
  sparkPos.needsUpdate = true;
  flock.sparks.material.opacity = (heart * 0.18 + ribbon * 0.26) * (0.75 + 0.25 * Math.sin(t * 4.4));
}

function flightOpacity(t) {
  const fadeIn = smoother(range(t, 5.26, 5.58));
  const fadeOut = 1 - smoother(range(t, 24.28, 24.78));
  if (t < 5.26 || t > 24.78) return 0;
  return fadeIn * fadeOut;
}

function flashAmount(t) {
  const dive = smoother(range(t, 5.08, 5.34)) * (1 - smoother(range(t, 5.46, 5.78)));
  const rise = smoother(range(t, 24.16, 24.4)) * (1 - smoother(range(t, 24.55, 24.92)));
  const burst = smoother(range(t, 24.9, 25.2)) * (1 - smoother(range(t, 25.45, 25.9)));
  return Math.max(dive * 0.22, rise * 0.14, burst * 0.18);
}

function flightGrade(t) {
  const local = t - FLIGHT_START;
  let top = "rgba(255, 236, 196, 0.06)";
  let wash = "rgba(8, 16, 28, 0.02)";
  if (local > 4.6 && local < 9.2) {
    top = "rgba(170, 220, 255, 0.06)";
    wash = "rgba(4, 24, 36, 0.03)";
  } else if (local >= 9.2 && local < 13.6) {
    top = "rgba(255, 214, 150, 0.07)";
    wash = "rgba(28, 16, 6, 0.03)";
  } else if (local >= 13.6) {
    top = "rgba(210, 230, 255, 0.06)";
    wash = "rgba(8, 16, 28, 0.03)";
  }
  gradeEl.style.background = `radial-gradient(ellipse at 50% 12%, ${top}, rgba(255,236,196,0) 46%), linear-gradient(180deg, ${wash}, rgba(0,0,0,0) 28%, rgba(0,0,0,0.12) 100%)`;
}

function flightMotion(t) {
  const local = clamp(t - FLIGHT_START, 0, 19);
  const push = 1.004 + local * 0.0007;
  flightVideo.style.transform = `scale(${push.toFixed(4)})`;
}

function drawFx(t) {
  const w = fx.width;
  const h = fx.height;
  fxCtx.clearRect(0, 0, w, h);
  const beamOn = beamAmount(t);
  const burst = smoother(range(t, 25.05, 25.42)) * (1 - smoother(range(t, 26.2, 26.9)));
  if (beamOn <= 0.01 && burst <= 0.01) return;

  fxCtx.save();
  fxCtx.globalCompositeOperation = "lighter";
  if (burst > 0) {
    const glow = fxCtx.createRadialGradient(w * 0.42, h * 0.52, 4, w * 0.42, h * 0.52, w * 0.28);
    glow.addColorStop(0, `rgba(255, 248, 230, ${0.08 * burst})`);
    glow.addColorStop(1, "rgba(255, 220, 160, 0)");
    fxCtx.fillStyle = glow;
    fxCtx.fillRect(0, 0, w, h);
  }
  fxCtx.restore();
}

function seekVideo(local) {
  const target = clamp(local, 0, Math.max(0, (flightVideo.duration || 19) - 0.03));
  if (Math.abs(flightVideo.currentTime - target) < 0.02 && flightVideo.readyState >= 2) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      flightVideo.removeEventListener("seeked", done);
      resolve();
    };
    flightVideo.addEventListener("seeked", done);
    flightVideo.currentTime = target;
    setTimeout(done, 1200);
  });
}

function applyTime(t) {
  filmTime = clamp(t, 0, DURATION);
  const videoOp = flightOpacity(filmTime);
  flightVideo.style.opacity = String(videoOp);
  gradeEl.style.opacity = String(videoOp * 0.72);
  if (videoOp > 0) {
    flightMotion(filmTime);
    flightGrade(filmTime);
  } else {
    flightVideo.style.transform = "none";
  }

  const inFlightOnly = videoOp > 0.985;
  scene.visible = !inFlightOnly;
  canvas.style.opacity = inFlightOnly ? "0" : "1";

  if (!inFlightOnly) {
    earth.rotation.y = earthYaw;
    clouds.rotation.y = earthYaw + filmTime * 0.004;
    cloudsSoft.rotation.y = earthYaw + filmTime * 0.0022;
    setSpaceCamera(filmTime);
    sunForTime(filmTime);
    placeBeam(filmTime);
    placeHero(filmTime);
    placeBurst(filmTime);
    placeFlock(filmTime);
    stars.material.opacity = filmTime > 1.05 && filmTime < 5.15 ? 0.28 : 0.62;
    if (filmTime > 25) stars.material.opacity = 0.55;
  } else {
    canvas.style.transform = "none";
    if (beam) beam.visible = false;
    if (burstGlow) burstGlow.visible = false;
  }

  const benchOn = smoother(range(filmTime, 30.18, 30.95));
  benchWrap.style.opacity = String(benchOn);
  benchWrap.style.transform = `translateX(-50%) translateY(${(1 - benchOn) * 18}px)`;
  benchGlow.style.opacity = "0";
  benchRim.style.opacity = "0";
  const textOn = smoother(range(filmTime, 30.55, 31.25));
  titlecard.style.opacity = String(textOn);
  titlecard.style.transform = `translateY(${(1 - textOn) * 12}px)`;

  raysEl.style.opacity = "0";
  flashEl.style.opacity = String(flashAmount(filmTime));
  credit.classList.toggle("show", filmTime > 33.6);
  againBtn.classList.toggle("show", filmTime >= DURATION - 0.04 && !capture);
  drawFx(filmTime);

  if (bloomPass) {
    const beamGlow = beamAmount(filmTime) * 0.08;
    const finaleGlow = filmTime > 26.4 ? 0.05 + smoother(range(filmTime, 28.6, 30.1)) * 0.08 : 0;
    bloomPass.strength = 0.03 + beamGlow * 0.16 + finaleGlow * 0.45;
    bloomPass.threshold = filmTime < 5.4 ? 1.55 : (filmTime > 26 ? 1.05 : 1.15);
    bloomPass.radius = filmTime < 5.4 ? 0.32 : 0.28;
  }
}

function resize() {
  const rect = frame.getBoundingClientRect();
  let w = Math.max(2, Math.floor(rect.width));
  let h = Math.max(2, Math.floor(rect.height));
  let pr = Math.min(window.devicePixelRatio || 1, 2);
  if (forcedQuality === "8k") {
    w = 4320; h = 7680; pr = 1;
  } else if (forcedQuality === "4k") {
    w = 2160; h = 3840; pr = 1;
  } else if (forcedQuality === "cinema") {
    w = 1080; h = 1920; pr = 1;
  } else if (forcedQuality === "grand") {
    w = Math.max(w, 1440);
    h = Math.round(w * 16 / 9);
    pr = 1;
  }
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (composer) composer.setSize(w * pr, h * pr);
  if (bloomPass) bloomPass.setSize(w * pr, h * pr);
  const overlayPr = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = Math.max(2, Math.floor(rect.width * overlayPr));
  fx.height = Math.max(2, Math.floor(rect.height * overlayPr));
}

function setupComposer() {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(size, 0.08, 0.38, 0.9);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
}

function render() {
  if (flightOpacity(filmTime) > 0.985) {
    renderer.clear();
    return;
  }
  if (composer) composer.render();
  else renderer.render(scene, camera);
}

async function prepareFlightVideo() {
  const res = await fetch("./media/flight.mp4");
  if (!res.ok) throw new Error("flight plate missing");
  const blob = await res.blob();
  flightUrl = URL.createObjectURL(blob);
  flightVideo.src = flightUrl;
  flightVideo.load();
  if (flightVideo.readyState < 1) {
    await new Promise((resolve, reject) => {
      flightVideo.addEventListener("loadedmetadata", resolve, { once: true });
      flightVideo.addEventListener("error", reject, { once: true });
    });
  }
}

async function boot() {
  resize();
  stars = makeStars();
  const [day, night, cloudsMap, spec, topo, doveMap] = await Promise.all([
    loadTexture("./textures/earth_day_8k.jpg"),
    loadTexture("./textures/earth_night_8k.jpg"),
    loadTexture("./textures/earth_clouds_8k.jpg", false),
    loadTexture("./textures/earth_spec.jpg", false),
    loadTexture("./textures/earth_topology.png", false),
    loadTexture("./plates/dove.png"),
  ]);
  doveMap.wrapS = THREE.ClampToEdgeWrapping;
  doveMap.wrapT = THREE.ClampToEdgeWrapping;

  earth = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 160), earthMaterial(day, night, spec, topo, cloudsMap));
  scene.add(earth);
  clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 192, 128), cloudMaterial(cloudsMap, spec, false));
  scene.add(clouds);
  cloudsSoft = new THREE.Mesh(new THREE.SphereGeometry(1.016, 128, 96), cloudMaterial(cloudsMap, spec, true));
  scene.add(cloudsSoft);
  atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.018, 96, 64), atmosphereMaterial(false));
  scene.add(atmosphere);
  atmosphereOuter = new THREE.Mesh(new THREE.SphereGeometry(1.045, 72, 48), atmosphereMaterial(true));
  scene.add(atmosphereOuter);
  beam = makeBeam();
  burstGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe2b0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  }));
  burstGlow.visible = false;
  scene.add(burstGlow);
  flock = makeFlock(doveMap, 1680);
  flock.group.visible = false;
  heroFlock = makeHeroFlock(doveMap);
  heroFlock.group.visible = false;

  await prepareFlightVideo();
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  setupComposer();
  texturesReady = true;
  loadEl.classList.add("gone");
  applyTime(startAt);
  if (flightOpacity(startAt) > 0) await seekVideo(startAt - FLIGHT_START);
  playing = !params.has("t") || params.get("play") === "1";
  if (capture) playing = false;
  clock.start();
  renderer.setAnimationLoop(tick);

  window.__tribute = {
    duration: DURATION,
    async seek(t) {
      playing = false;
      flightVideo.pause();
      applyTime(t);
      if (flightOpacity(filmTime) > 0.01) await seekVideo(filmTime - FLIGHT_START);
      render();
      drawFx(filmTime);
    },
    play() { playing = true; clock.getDelta(); },
    time() { return filmTime; },
    setYaw(v) { earthYaw = v; applyTime(filmTime); render(); },
  };
}

function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  if (playing && texturesReady) {
    filmTime += dt;
    if (filmTime >= DURATION) {
      filmTime = DURATION;
      playing = false;
      flightVideo.pause();
    }
    applyTime(filmTime);
    const op = flightOpacity(filmTime);
    if (op > 0.01) {
      const local = clamp(filmTime - FLIGHT_START, 0, 18.96);
      if (flightVideo.paused && playing) flightVideo.play().catch(() => {});
      if (Math.abs(flightVideo.currentTime - local) > 0.16) flightVideo.currentTime = local;
    } else if (!flightVideo.paused) {
      flightVideo.pause();
    }
  }
  render();
}

againBtn.addEventListener("click", () => {
  filmTime = 0;
  playing = true;
  flightVideo.pause();
  flightVideo.currentTime = 0;
  againBtn.classList.remove("show");
  credit.classList.remove("show");
  applyTime(0);
});

window.addEventListener("resize", resize);
boot().catch((err) => {
  loadEl.textContent = "The flight could not start";
  console.error(err);
});
