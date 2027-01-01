/* Add Depth ripple and Cascade to Lumaki's How they move list. */
(function () {
  const source = document.getElementById('gl');
  if (!source) return;

  const extra = [
    { id: 'depth-ripple', label: 'Depth ripple' },
    { id: 'cascade', label: 'Cascade' },
  ];

  let overlay = null;
  let running = 0;
  let boundMoves = null;

  function movesRoot() {
    return document.getElementById('moves');
  }

  function ensureButtons() {
    const moves = movesRoot();
    if (!moves) return;
    bindMoves(moves);
    if (!moves.querySelector('button')) return;
    extra.forEach((item) => {
      if (moves.querySelector(`[data-shift="${item.id}"]`)) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.shift = item.id;
      btn.textContent = item.label;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => start(item.id, btn));
      moves.appendChild(btn);
    });
  }

  function stop() {
    running += 1;
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    source.style.visibility = '';
    const moves = movesRoot();
    if (moves) {
      moves.querySelectorAll('[data-shift]').forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
    }
  }

  function sampleCanvas() {
    const w = 84;
    const h = 104;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    try {
      octx.drawImage(source, 0, 0, w, h);
    } catch (err) {
      return [];
    }
    const data = octx.getImageData(0, 0, w, h).data;
    const particles = [];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (r + g + b < 24) continue;
        const nx = (x / (w - 1) - 0.5) * 2;
        const ny = (y / (h - 1) - 0.5) * 2;
        particles.push({
          hx: nx * 150,
          hy: ny * 190,
          hz: Math.max(0, 1 - (nx * nx * 0.7 + ny * ny * 0.55)) * 70,
          r, g, b,
          seed: (x * 13 + y * 7) % 97,
        });
      }
    }
    return particles;
  }

  function pose(move, p, t) {
    let x = p.hx;
    let y = p.hy;
    let z = p.hz;
    const u = p.hx / 150;
    const v = p.hy / 190;
    if (move === 'depth-ripple') {
      const d = Math.hypot(u * 0.92, v);
      const hold = Math.max(0, 1 - d * 0.42);
      const wave = Math.sin(d * 8.5 - t * 2.1);
      const crest = wave * hold;
      z += crest * 36;
      x += u * crest * 4;
      y += v * crest * 4;
    } else {
      const col = Math.floor((u + 1) * 7);
      const cycle = (t * 0.28) % 1;
      const delay = col * 0.045;
      let drop = 0;
      if (cycle > delay && cycle < 0.72) {
        const local = (cycle - delay) / (0.72 - delay);
        if (local < 0.32) drop = Math.pow(local / 0.32, 1.35);
        else if (local < 0.58) drop = 1;
        else drop = 1 - Math.pow((local - 0.58) / 0.42, 0.8);
      }
      y += drop * 64;
      z -= drop * 22;
      x += Math.sin(col * 1.4) * drop * 3;
    }
    return { x, y, z };
  }

  function start(move, btn) {
    stop();
    const particles = sampleCanvas();
    if (particles.length < 40) return;
    btn.setAttribute('aria-pressed', 'true');
    const token = running;
    overlay = document.createElement('canvas');
    overlay.id = 'shift-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;background:#000';
    source.style.visibility = 'hidden';
    document.body.appendChild(overlay);
    const ctx = overlay.getContext('2d');
    const started = performance.now();

    function frame(now) {
      if (token !== running || !overlay) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (overlay.width !== Math.floor(w * dpr) || overlay.height !== Math.floor(h * dpr)) {
        overlay.width = Math.floor(w * dpr);
        overlay.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      const t = (now - started) / 1000;
      const drawn = particles.map((p) => {
        const q = pose(move, p, t);
        const s = 420 / (420 - q.z);
        return { p, q, x: w * 0.5 + q.x * s, y: h * 0.46 + q.y * s, s };
      }).sort((a, b) => a.q.z - b.q.z);
      for (const item of drawn) {
        ctx.fillStyle = `rgb(${item.p.r},${item.p.g},${item.p.b})`;
        ctx.beginPath();
        ctx.arc(item.x, item.y, Math.max(1.3, 2.5 * item.s), 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function onMovesClick(event) {
    const btn = event.target.closest('button');
    if (btn && !btn.dataset.shift) stop();
  }

  function bindMoves(moves) {
    if (boundMoves === moves) return;
    if (boundMoves) boundMoves.removeEventListener('click', onMovesClick);
    boundMoves = moves;
    moves.addEventListener('click', onMovesClick);
  }

  new MutationObserver(ensureButtons).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  ensureButtons();
  setInterval(ensureButtons, 800);
})();
