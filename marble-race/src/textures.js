function hash(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, seed);
  const b = hash(x0 + 1, y0, seed);
  const c = hash(x0, y0 + 1, seed);
  const d = hash(x0 + 1, y0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x, y, seed, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += noise(x * freq, y * freq, seed + i * 19) * amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value;
}

function canvas(size) {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  return el;
}

function textureFromCanvas(THREE, el, { srgb = true } = {}) {
  const texture = new THREE.CanvasTexture(el);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function normalFromHeight(THREE, height, size, strength = 2.4) {
  const el = canvas(size);
  const ctx = el.getContext('2d');
  const image = ctx.createImageData(size, size);
  const at = (x, y) => height[(y + size) % size * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * size + x) * 4;
      image.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return textureFromCanvas(THREE, el, { srgb: false });
}

function paint(size, shade) {
  const albedo = canvas(size);
  const rough = canvas(size);
  const a = albedo.getContext('2d');
  const r = rough.getContext('2d');
  const albedoData = a.createImageData(size, size);
  const roughData = r.createImageData(size, size);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sample = shade(x / size, y / size, x, y);
      const i = (y * size + x) * 4;
      albedoData.data[i] = sample.r;
      albedoData.data[i + 1] = sample.g;
      albedoData.data[i + 2] = sample.b;
      albedoData.data[i + 3] = 255;
      const rv = Math.max(0, Math.min(255, sample.rough * 255));
      roughData.data[i] = rv;
      roughData.data[i + 1] = rv;
      roughData.data[i + 2] = rv;
      roughData.data[i + 3] = 255;
      height[y * size + x] = sample.h;
    }
  }
  a.putImageData(albedoData, 0, 0);
  r.putImageData(roughData, 0, 0);
  return { albedo, rough, height };
}

function pack(THREE, painted, size, normalStrength) {
  return {
    map: textureFromCanvas(THREE, painted.albedo),
    roughnessMap: textureFromCanvas(THREE, painted.rough, { srgb: false }),
    normalMap: normalFromHeight(THREE, painted.height, size, normalStrength)
  };
}

function stoneMaps(THREE) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const blocksX = 6;
    const blocksY = 10;
    const bx = u * blocksX;
    const by = v * blocksY + (Math.floor(bx) % 2) * 0.5;
    const fx = bx - Math.floor(bx);
    const fy = by - Math.floor(by);
    const mortar = fx < 0.045 || fy < 0.06 || fx > 0.955 || fy > 0.94;
    const n = fbm(u * 8, v * 8, 3);
    const pit = fbm(u * 22, v * 22, 9);
    const base = mortar ? 92 : 168 + n * 42;
    const shade = mortar ? 0.55 : 1;
    return {
      r: (base + 18) * shade,
      g: (base + 4) * shade,
      b: (base - 22) * shade,
      rough: mortar ? 0.95 : 0.72 + pit * 0.2,
      h: mortar ? 0.15 : 0.55 + n * 0.25 - pit * 0.12
    };
  });
  return pack(THREE, painted, size, 3.2);
}

function sandMaps(THREE) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const n = fbm(u * 14, v * 14, 4);
    const grain = fbm(u * 48, v * 48, 12);
    const ripple = Math.sin((u * 18 + fbm(u * 4, v * 4, 2) * 2) * Math.PI) * 0.5 + 0.5;
    const tone = 168 + n * 36 + grain * 18;
    return {
      r: tone + 22,
      g: tone + 4,
      b: tone - 38,
      rough: 0.78 + grain * 0.16,
      h: 0.4 + n * 0.2 + ripple * 0.08 + grain * 0.1
    };
  });
  return pack(THREE, painted, size, 1.8);
}

function woodMaps(THREE, dark = false) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const plank = Math.floor(v * 8);
    const fy = v * 8 - plank;
    const seam = fy < 0.04 || fy > 0.96;
    const grain = fbm(u * 3, v * 28 + plank, 7 + plank);
    const streak = Math.sin((u * 40 + grain * 6) * Math.PI) * 0.5 + 0.5;
    const tone = (dark ? 78 : 132) + grain * 40 + streak * 18;
    return {
      r: seam ? tone * 0.45 : tone + 28,
      g: seam ? tone * 0.32 : tone,
      b: seam ? tone * 0.22 : tone * 0.62,
      rough: seam ? 0.9 : 0.48 + grain * 0.25,
      h: seam ? 0.1 : 0.45 + grain * 0.3
    };
  });
  return pack(THREE, painted, size, 2.6);
}

function bronzeMaps(THREE) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const n = fbm(u * 10, v * 10, 5);
    const scratch = fbm(u * 40, v * 6, 15);
    const patina = fbm(u * 5, v * 5, 21);
    const wear = Math.max(0, patina - 0.55) * 1.6;
    return {
      r: 168 + n * 30 - wear * 40,
      g: 122 + n * 18 - wear * 10,
      b: 62 + n * 10 + wear * 28,
      rough: 0.22 + scratch * 0.28 + wear * 0.3,
      h: 0.5 + n * 0.15 - scratch * 0.12
    };
  });
  return pack(THREE, painted, size, 1.6);
}

function mossMaps(THREE) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const n = fbm(u * 9, v * 9, 8);
    const clump = fbm(u * 20, v * 20, 18);
    const stone = fbm(u * 6, v * 6, 2);
    const mossy = clump > 0.48;
    return {
      r: mossy ? 78 + n * 30 : 140 + stone * 30,
      g: mossy ? 104 + n * 36 : 128 + stone * 22,
      b: mossy ? 52 + n * 16 : 96 + stone * 16,
      rough: mossy ? 0.92 : 0.74,
      h: mossy ? 0.62 + clump * 0.25 : 0.4 + stone * 0.2
    };
  });
  return pack(THREE, painted, size, 2.8);
}

function candyMaps(THREE, tint) {
  const size = 256;
  const painted = paint(size, (u, v) => {
    const swirl = Math.sin((u * 8 + Math.sin(v * 10) * 1.4) * Math.PI);
    const n = fbm(u * 12, v * 12, tint);
    const shine = 0.55 + swirl * 0.2 + n * 0.15;
    return {
      r: Math.min(255, tintR(tint) * shine + 40),
      g: Math.min(255, tintG(tint) * shine + 30),
      b: Math.min(255, tintB(tint) * shine + 30),
      rough: 0.18 + n * 0.16,
      h: 0.45 + swirl * 0.12 + n * 0.1
    };
  });
  return pack(THREE, painted, size, 1.4);
}

function tintR(tint) {
  return tint === 2 ? 120 : tint === 3 ? 230 : 230;
}
function tintG(tint) {
  return tint === 2 ? 190 : tint === 3 ? 190 : 140;
}
function tintB(tint) {
  return tint === 2 ? 230 : tint === 3 ? 80 : 170;
}

function frostingMaps(THREE) {
  const size = 256;
  const painted = paint(size, (u, v) => {
    const drip = Math.max(0, Math.sin(u * 28) * 0.5 + 0.5 - v * 0.15);
    const n = fbm(u * 10, v * 10, 11);
    return {
      r: 236 + n * 12,
      g: 176 + drip * 30 + n * 10,
      b: 196 + n * 12,
      rough: 0.22 + n * 0.12,
      h: 0.4 + drip * 0.25 + n * 0.08
    };
  });
  return pack(THREE, painted, size, 1.7);
}

function groundMaps(THREE) {
  const size = 512;
  const painted = paint(size, (u, v) => {
    const n = fbm(u * 7, v * 7, 6);
    const dirt = fbm(u * 18, v * 18, 14);
    const grass = fbm(u * 11, v * 11, 24);
    const leafy = grass > 0.52;
    return {
      r: leafy ? 92 + n * 28 : 78 + dirt * 30,
      g: leafy ? 104 + n * 32 : 62 + dirt * 20,
      b: leafy ? 48 + n * 12 : 38 + dirt * 12,
      rough: 0.9,
      h: 0.35 + n * 0.25 + dirt * 0.15
    };
  });
  return pack(THREE, painted, size, 2.2);
}

function bannerMaps(THREE, hue) {
  const size = 256;
  const painted = paint(size, (u, v) => {
    const fold = Math.sin(u * Math.PI * 6) * 0.5 + 0.5;
    const stripe = Math.abs(v - 0.5) < 0.08 || Math.abs(u - 0.5) < 0.06;
    const n = fbm(u * 8, v * 8, hue);
    const base = hue === 1 ? [150, 42, 38] : hue === 2 ? [46, 92, 120] : [70, 96, 52];
    return {
      r: (stripe ? 220 : base[0]) * (0.7 + fold * 0.3),
      g: (stripe ? 196 : base[1]) * (0.7 + fold * 0.3),
      b: (stripe ? 140 : base[2]) * (0.7 + fold * 0.3),
      rough: 0.78 + n * 0.1,
      h: 0.4 + fold * 0.3
    };
  });
  return pack(THREE, painted, size, 2.0);
}

function waterMaps(THREE) {
  const size = 256;
  const painted = paint(size, (u, v) => {
    const n = fbm(u * 8, v * 8, 13);
    const wave = Math.sin((u * 12 + v * 7) * Math.PI) * 0.5 + 0.5;
    return {
      r: 70 + n * 30,
      g: 150 + wave * 30,
      b: 168 + n * 24,
      rough: 0.08 + n * 0.08,
      h: 0.4 + wave * 0.3 + n * 0.15
    };
  });
  return pack(THREE, painted, size, 1.5);
}

export function createTextureLibrary(THREE) {
  if (!THREE || typeof document === 'undefined') return null;
  return {
    stone: stoneMaps(THREE),
    sand: sandMaps(THREE),
    wood: woodMaps(THREE, false),
    woodDark: woodMaps(THREE, true),
    bronze: bronzeMaps(THREE),
    moss: mossMaps(THREE),
    candyA: candyMaps(THREE, 1),
    candyB: candyMaps(THREE, 2),
    candyC: candyMaps(THREE, 3),
    frosting: frostingMaps(THREE),
    ground: groundMaps(THREE),
    bannerA: bannerMaps(THREE, 1),
    bannerB: bannerMaps(THREE, 2),
    bannerC: bannerMaps(THREE, 3),
    water: waterMaps(THREE)
  };
}

export function scaleBoxUVs(geometry, hx, hy, hz, tile = 0.42) {
  const uv = geometry.attributes.uv;
  const scales = [
    [hz * 2 * tile, hy * 2 * tile],
    [hz * 2 * tile, hy * 2 * tile],
    [hx * 2 * tile, hz * 2 * tile],
    [hx * 2 * tile, hz * 2 * tile],
    [hx * 2 * tile, hy * 2 * tile],
    [hx * 2 * tile, hy * 2 * tile]
  ];
  for (let face = 0; face < 6; face += 1) {
    const [su, sv] = scales[face];
    for (let i = 0; i < 4; i += 1) {
      const index = face * 4 + i;
      uv.setXY(index, uv.getX(index) * su, uv.getY(index) * sv);
    }
  }
  uv.needsUpdate = true;
}

export function scaleCylinderUVs(geometry, radius, height, tile = 0.42) {
  const uv = geometry.attributes.uv;
  const su = Math.max(1, radius * Math.PI * 2 * tile);
  const sv = Math.max(1, height * tile);
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}
