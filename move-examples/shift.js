/* Particle portrait demos for new 3D shifting movements. */
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const move = document.body.dataset.move;
  const img = new Image();
  img.src = 'portrait.jpg';

  const particles = [];
  let w = 0;
  let h = 0;
  let start = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function sample() {
    particles.length = 0;
    const off = document.createElement('canvas');
    const ow = 84;
    const oh = 104;
    off.width = ow;
    off.height = oh;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, ow, oh);
    const data = octx.getImageData(0, 0, ow, oh).data;
    for (let y = 0; y < oh; y += 2) {
      for (let x = 0; x < ow; x += 2) {
        const i = (y * ow + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = (r + g + b) / 3;
        if (lum < 18) continue;
        const nx = (x / (ow - 1) - 0.5) * 2;
        const ny = (y / (oh - 1) - 0.5) * 2;
        const face = Math.max(0, 1 - (nx * nx * 0.7 + ny * ny * 0.55));
        particles.push({
          hx: nx * 150,
          hy: ny * 190,
          hz: face * 70 + (lum / 255) * 18,
          r, g, b,
          seed: (x * 13 + y * 7) % 97,
        });
      }
    }
  }

  function project(x, y, z) {
    const depth = 420;
    const s = depth / (depth - z);
    return { x: w * 0.5 + x * s, y: h * 0.48 + y * s, s };
  }

  function pose(p, t) {
    let x = p.hx;
    let y = p.hy;
    let z = p.hz;
    const u = p.hx / 150;
    const v = p.hy / 190;

    if (move === 'layer-slide') {
      const band = Math.floor((v + 1) * 4);
      const dir = band % 2 === 0 ? 1 : -1;
      const slide = Math.sin(t * 1.4) * 78 * dir;
      x += slide;
      z += Math.cos(t * 1.4) * 36 * dir;
    } else if (move === 'page-fold') {
      const hinge = Math.max(0, u);
      const ang = (Math.sin(t * 1.1) * 0.5 + 0.5) * 1.35 * hinge;
      const local = p.hx - 10;
      x = 10 + local * Math.cos(ang);
      z = p.hz + local * Math.sin(ang);
      y += Math.sin(ang) * 8;
    } else if (move === 'depth-ripple') {
      const d = Math.hypot(u, v);
      const wave = Math.sin(d * 9 - t * 3.2);
      z += wave * 70;
      x += u * wave * 18;
      y += v * wave * 18;
    } else if (move === 'orbit-drift') {
      const lift = (Math.sin(t * 1.2 + p.seed * 0.07) * 0.5 + 0.5);
      const ang = t * 1.6 + p.seed * 0.2;
      x += Math.cos(ang) * 46 * lift;
      y += Math.sin(ang * 0.8) * 28 * lift;
      z += Math.sin(ang) * 80 * lift;
    } else if (move === 'split-shell') {
      const open = Math.sin(t * 1.15) * 0.5 + 0.5;
      const side = p.seed % 2 === 0 ? 1 : -1;
      x += side * open * 70;
      z += side * open * 90;
      y += Math.sin(t + p.seed) * 10 * open;
    } else if (move === 'cascade') {
      const col = Math.floor((u + 1) * 6);
      const local = (t * 0.7 + col * 0.18) % 1;
      const drop = local < 0.55 ? local / 0.55 : 1 - (local - 0.55) / 0.45;
      y += drop * 120;
      z -= drop * 50;
      x += Math.sin(t * 2 + col) * 8;
    }
    return { x, y, z };
  }

  function frame(now) {
    if (!start) start = now;
    const t = (now - start) / 1000;
    ctx.fillStyle = '#070605';
    ctx.fillRect(0, 0, w, h);
    const drawn = particles.map((p) => {
      const q = pose(p, t);
      const pr = project(q.x, q.y, q.z);
      return { p, q, pr };
    }).sort((a, b) => a.q.z - b.q.z);
    for (const item of drawn) {
      const size = Math.max(1.6, 3.4 * item.pr.s);
      ctx.fillStyle = `rgb(${item.p.r},${item.p.g},${item.p.b})`;
      ctx.beginPath();
      ctx.arc(item.pr.x, item.pr.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  img.onload = () => {
    resize();
    sample();
    requestAnimationFrame(frame);
  };
  window.addEventListener('resize', resize);
})();
