// "What are you holding on to?": two hands, the tube, and chalk exactly where a use needs it.
// One flat canvas. The hands are photos (bare and chalked, the same hand mirrored), the chalk is a mask between the two,
// the tube is a strip of pictures of the 3D model: lid closed, half open, open, squeezed a little, more, fully.

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;

const W = 770, H = 1132; //   size of the hand pictures; every spot below is measured in them, thumb on the right
const GW = 154, GH = 227; //  the chalk mask is five times coarser
const FRAME = { n: 6, w: 400, h: 830, cx: 202, spout: 676, top: 11 }; // the tube strip

/* Where the chalk goes. Lines with a width, and areas. */
const PINKY = [[70, 250], [74, 330], [104, 470]];
const RING = [[205, 118], [206, 260], [212, 420]];
const MIDDLE = [[318, 72], [314, 240], [312, 415]];
const INDEX = [[448, 145], [448, 280], [444, 430]];
const THUMB = [[700, 460], [610, 590], [500, 730]];
const FINGERS = [PINKY, RING, MIDDLE, INDEX];
const PALM = [[92, 500], [170, 440], [480, 430], [505, 580], [600, 600], [615, 700], [520, 830], [440, 885], [135, 885], [70, 720]];
const pads = (f, k) => [f[0], [mix(f[0][0], f[2][0], k), mix(f[0][1], f[2][1], k)]];
const ALL = { lines: [...FINGERS, THUMB].map((f) => [f, 104]), areas: [PALM] };
const ZONES = {
  boulder: { palm: ALL, spot: [300, 640], size: 0.85 },
  climb: { palm: { lines: [...FINGERS.map((f) => [pads(f, 0.16), 104]), [pads(THUMB, 0.2), 100]], areas: [] }, spot: [316, 118], size: 0.5 },
  crack: { palm: ALL, back: ALL, spot: [300, 640], size: 1 },
  bar: { palm: { lines: [...FINGERS.map((f) => [f, 104]), [pads(THUMB, 0.45), 100], [[[108, 520], [230, 480], [360, 470], [465, 480]], 118]], areas: [] }, spot: [300, 470], size: 0.65 },
  rings: { palm: { lines: [...ALL.lines, [[[180, 930], [390, 930]], 150]], areas: [PALM] }, spot: [300, 640], size: 0.85 },
};
const FLOOD = { lines: [...ALL.lines, [[[160, 960], [410, 960]], 190]], areas: [PALM] };

/* Soft noise, the same on every visit: ragged edges and an uneven spread. */
const NOISE = (() => {
  let s = 20260;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = new Float32Array(GW * GH);
  for (const [cell, gain] of [[26, 0.5], [9, 0.3], [3, 0.2]]) {
    const w = Math.ceil(GW / cell) + 2, h = Math.ceil(GH / cell) + 2;
    const g = Float32Array.from({ length: w * h }, rnd);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      const u = smooth(0, 1, fx - ix), v = smooth(0, 1, fy - iy), i = iy * w + ix;
      out[y * GW + x] += gain * mix(mix(g[i], g[i + 1], u), mix(g[i + w], g[i + w + 1], u), v);
    }
  }
  return out;
})();

const board = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** A zone as numbers 0..1 on the mask grid, with soft edges. */
function paint(zone) {
  const c = board(GW, GH), x = c.getContext('2d', { willReadFrequently: true });
  x.scale(GW / W, GH / H);
  x.lineCap = x.lineJoin = 'round';
  for (const [line, width] of zone.lines) {
    x.lineWidth = width;
    x.beginPath();
    line.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.stroke();
  }
  for (const area of zone.areas) {
    x.lineWidth = 50;
    x.beginPath();
    area.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
    x.fill();
    x.stroke();
  }
  const d = x.getImageData(0, 0, GW, GH).data;
  let a = Float32Array.from({ length: GW * GH }, (_, i) => d[i * 4 + 3] / 255);
  for (const [step, len] of [[1, GW], [GW, GH], [1, GW], [GW, GH]]) {
    const b = new Float32Array(a.length), r = 4, across = step === 1 ? GW : 1;
    for (let l = 0; l < a.length / len; l++) for (let i = 0; i < len; i++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += a[l * across + clamp(i + k, 0, len - 1) * step];
      b[l * across + i * step] = sum / (2 * r + 1);
    }
    a = b;
  }
  return a;
}
const painted = new Map();
const maskOf = (zone) => { if (!painted.has(zone)) painted.set(zone, paint(zone)); return painted.get(zone); };

const load = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

/**
 * Puts hands and tube into `host` (which needs a size of its own).
 * show(id, play): change the use. press()/release(): squeeze the tube. wash(): clean hands.
 * onMuch() is called when somebody squeezes for too long.
 */
export async function mountUses(host, { base = './img/', use = 'boulder', onMuch = () => {} } = {}) {
  const [palm, palmChalk, back, backChalk, tube] = await Promise.all(['palm', 'palm-chalk', 'back', 'back-chalk', 'tube'].map((n) => load(`${base}use-${n}.webp`)));
  const pics = { palm: [palm, palmChalk], back: [back, backChalk] };
  const canvas = board(1, 1);
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = board(GW, GH), sx = small.getContext('2d'), pixels = sx.createImageData(GW, GH);
  pixels.data.fill(255);

  // hands[0] is the left one. `cover` is how much chalk lies where, per side.
  const hands = [0, 1].map(() => ({ cover: { palm: new Float32Array(GW * GH), back: new Float32Array(GW * GH) }, layer: board(1, 1), of: '', dirty: true }));
  const now = { near: 0, slide: 0, flip: 0, move: 0, open: 0, squeeze: 0, blob: 0, strand: 0, low: 0, sx: ZONES[use].spot[0], sy: ZONES[use].spot[1] };
  let id = use, box = { w: 0, h: 0 }, geo = null, raf = 0, last = 0, gone = false;
  let steps = [], held = false, holding = 0, flood = false, wobble = 0;

  /* ---------- layout */
  const place = () => {
    const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return false;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const hw = Math.min(w * 0.505, (h * 0.66 * W) / H), hh = (hw * H) / W;
    box = { w, h, dpr };
    const top = h - hh * 0.975, rest = { x: w / 2, y: top + hh * 0.105 };
    const th = Math.min(hh * 0.98, rest.y - 8); // tube, from crimp to spout
    geo = { hw, hh, top, th, scale: th / (FRAME.spout - FRAME.top), rest };
    for (const n of hands) {
      n.layer.width = Math.round(Math.min(W, hw * dpr));
      n.layer.height = Math.round((n.layer.width * H) / W);
      n.dirty = true;
    }
    return true;
  };
  const side = () => (now.flip > 0.5 ? 'back' : 'palm');
  // Palms: thumbs point outwards, as when you look at your own hands. The picture has the thumb on the right.
  const mirrored = (i, s) => (i === 0) === (s === 'palm');
  const handX = (i) => {
    const away = geo.hw * (0.5 - 0.42 * now.near) + (i ? -1 : 1) * now.slide * geo.hw * 0.05;
    return box.w / 2 + (i ? 1 : -1) * away; // middle of the hand
  };
  const handTop = () => geo.top + now.low * geo.hh;
  const spotAt = ([px, py]) => ({ x: handX(0) + (0.5 - px / W) * geo.hw, y: handTop() + (py / H) * geo.hh });
  const tubeAt = () => {
    const s = spotAt([now.sx, now.sy]), k = now.move;
    return { x: mix(geo.rest.x, s.x, k), y: mix(geo.rest.y, s.y - geo.hh * 0.1, k), turn: mix(0, -0.16, k) };
  };

  /* ---------- drawing */
  const layer = (n) => {
    const s = side();
    if (!n.dirty && n.of === s) return n.layer;
    const cover = n.cover[s], d = pixels.data;
    for (let i = 0; i < cover.length; i++) d[i * 4 + 3] = 255 * smooth(0, 1, cover[i] * 1.95 - NOISE[i] * 0.95);
    sx.putImageData(pixels, 0, 0);
    const c = n.layer.getContext('2d'), { width: w, height: h } = n.layer;
    c.globalCompositeOperation = 'copy';
    c.imageSmoothingQuality = 'high';
    c.drawImage(small, 0, 0, w, h);
    c.globalCompositeOperation = 'source-in';
    c.drawImage(pics[s][1], 0, 0, w, h);
    n.dirty = false;
    n.of = s;
    return n.layer;
  };
  const drawHand = (i) => {
    const s = side(), squash = Math.max(0.02, Math.abs(Math.cos(Math.PI * now.flip)));
    ctx.save();
    ctx.translate(handX(i), handTop() + (i ? 1 : -1) * now.slide * geo.hh * 0.035);
    ctx.scale(squash * (mirrored(i, s) ? -1 : 1), 1);
    ctx.drawImage(pics[s][0], -geo.hw / 2, 0, geo.hw, geo.hh);
    ctx.drawImage(layer(hands[i]), -geo.hw / 2, 0, geo.hw, geo.hh);
    ctx.restore();
  };
  const drawBlob = () => {
    if (now.blob < 0.01) return;
    const { x, y } = spotAt(ZONES[id].spot), r = geo.hw * 0.1 * Math.sqrt(now.blob);
    // A dollop: three rounds on top of each other, each a little smaller and further up, lit from the top left.
    for (const [k, up, seed] of [[1.18, 0, 1], [0.8, 0.2, 2.6], [0.42, 0.36, 4.1]]) {
      const cx = x + r * 0.06 * seed * (k - 0.8), cy = y - r * up, q = r * k;
      ctx.save();
      ctx.shadowColor = k > 1 ? 'rgba(70, 24, 18, .55)' : 'rgba(120, 104, 100, .5)';
      ctx.shadowBlur = q * (k > 1 ? 0.45 : 0.3) * box.dpr;
      ctx.shadowOffsetY = q * 0.16 * box.dpr;
      const g = ctx.createRadialGradient(cx - q * 0.35, cy - q * 0.4, 0, cx, cy, q * 1.25);
      g.addColorStop(0, '#fff'); g.addColorStop(0.62, '#faf8f7'); g.addColorStop(1, '#d6cdc9');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let a = 0; a <= 48; a++) {
        const t = (a / 48) * TAU, e = q * (1 + 0.05 * Math.sin(3 * t + seed) + 0.03 * Math.sin(5 * t + seed + wobble));
        ctx.lineTo(cx + e * 1.14 * Math.cos(t), cy + e * 0.84 * Math.sin(t));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  const drawTube = () => {
    const at = tubeAt(), k = geo.scale;
    const f = now.open < 0.25 ? 0 : now.open < 0.8 ? 1 : 2 + Math.round(clamp(now.squeeze) * 3);
    if (now.strand > 0) {
      const end = spotAt(ZONES[id].spot), y0 = at.y - 4 * k, y1 = mix(y0, end.y, now.strand), r = 6.2 * k;
      const g = ctx.createLinearGradient(at.x - r, 0, at.x + r, 0);
      g.addColorStop(0, '#d5ccc8'); g.addColorStop(0.35, '#fff'); g.addColorStop(1, '#c9bfbb');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(at.x - r, y0);
      ctx.quadraticCurveTo(at.x - r * 0.5, mix(y0, y1, 0.5), end.x - r * 0.9, y1);
      ctx.lineTo(end.x + r * 0.9, y1);
      ctx.quadraticCurveTo(at.x + r * 0.5, mix(y0, y1, 0.5), at.x + r, y0);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.turn);
    ctx.drawImage(tube, f * FRAME.w, 0, FRAME.w, FRAME.h, -FRAME.cx * k, -FRAME.spout * k, FRAME.w * k, FRAME.h * k);
    ctx.restore();
  };
  const draw = () => {
    if (!geo) return;
    ctx.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
    ctx.clearRect(0, 0, box.w, box.h);
    ctx.imageSmoothingQuality = 'high';
    drawHand(1);
    drawHand(0);
    drawBlob();
    drawTube();
  };

  /* ---------- chalk on the hands */
  const reach = new Map(); // when the chalk arrives where: distance from the spot plus noise, 0..1
  const arrival = (spot) => {
    const key = spot.join();
    if (!reach.has(key)) {
      reach.set(key, Float32Array.from({ length: GW * GH }, (_, i) => {
        const x = ((i % GW) + 0.5) * (W / GW), y = (((i / GW) | 0) + 0.5) * (H / GH);
        return clamp((Math.hypot(x - spot[0], y - spot[1]) / 640) * 0.72 + NOISE[i] * 0.28);
      }));
    }
    return reach.get(key);
  };
  const spread = (which, zone, spot, k) => {
    const z = maskOf(zone), t = arrival(spot), front = k * 1.35;
    for (const n of hands) {
      const c = n.cover[which];
      for (let i = 0; i < c.length; i++) { const v = z[i] * smooth(0, 0.35, front - t[i]); if (v > c[i]) c[i] = v; }
      n.dirty = true;
    }
  };
  const fade = (k) => {
    for (const n of hands) { for (const c of Object.values(n.cover)) for (let i = 0; i < c.length; i++) c[i] *= k; n.dirty = true; }
  };

  /* ---------- the sequence: each step runs for `dur` seconds with k from 0 to 1 */
  const go = (list) => { steps = list; wake(); };
  const to = (dur, goals) => {
    let from = null;
    return { dur, run(k) { from ??= Object.fromEntries(Object.keys(goals).map((n) => [n, now[n]])); for (const n in goals) now[n] = mix(from[n], goals[n], smooth(0, 1, k)); } };
  };
  const cleaned = () => { let done = 0; return { dur: 0.3, run(k) { fade(1 - (k - done) / Math.max(1e-3, 1 - done)); done = k; if (k === 1) for (const n of hands) for (const c of Object.values(n.cover)) c.fill(0); } }; };
  const isClean = () => hands.every((n) => Object.values(n.cover).every((c) => c.every((v) => v < 0.02)));
  const start = () => [
    ...(isClean() ? [] : [cleaned()]),
    ...(now.flip > 0 ? [to(0.4, { flip: 0 })] : []),
    to(0.42, { move: 1, open: 1, near: 0, slide: 0, low: Math.max(0, 0.205 - ZONES[id].spot[1] / H), sx: ZONES[id].spot[0], sy: ZONES[id].spot[1] }),
  ];
  const rub = () => {
    const z = ZONES[id], much = flood, blob = now.blob;
    const palmZone = much ? FLOOD : z.palm;
    const list = [
      { dur: 0.16, run(k) { now.squeeze = Math.min(now.squeeze, 1 - k); now.strand = k < 1 ? now.strand : 0; } },
      to(0.42, { move: 0, open: 0, squeeze: 0 }),
      to(0.24, { near: 1, low: 0.13 }),
      { dur: 1.05, run(k) { now.slide = Math.sin(k * TAU * 2) * (1 - 0.3 * k); now.blob = blob * (1 - smooth(0, 0.45, k)); spread('palm', palmZone, z.spot, k); } },
      to(0.32, { near: 0, slide: 0, blob: 0, low: 0 }),
    ];
    if (z.back || much) {
      list.push(to(0.46, { flip: 1 }), { dur: 0.8, run(k) { now.slide = Math.sin(k * TAU) * 0.6; spread('back', z.back || FLOOD, [300, 600], k); } }, to(0.15, { slide: 0 }));
    }
    list.push({ dur: 0.01, run(k) { if (k === 1) flood = false; } });
    return list;
  };
  /** Squeezes for `dur` seconds, or for as long as the tube is held. */
  const squeeze = (dur) => {
    const size = ZONES[id].size;
    holding = 0;
    return {
      dur: Infinity,
      tick(dt) {
        const on = held || holding < (dur || 0.4), much = held || !dur;
        holding += dt;
        now.squeeze = Math.min(1, now.squeeze + dt * 5);
        if (now.squeeze > 0.5) now.strand = Math.min(1, now.strand + dt * 7);
        if (now.strand === 1) now.blob = Math.max(now.blob, Math.min(much ? 3.4 : size, now.blob + dt * (much ? 1.5 : size / Math.max(0.2, dur - 0.24))));
        wobble += dt * 9;
        if (much && now.blob > 2.1 && !flood) { flood = true; onMuch(); }
        return !on;
      },
    };
  };
  const run = (dt) => {
    let left = dt;
    while (steps.length) {
      const s = steps[0];
      if (s.tick) { if (!s.tick(left)) return; steps.shift(); left = 0; continue; }
      s.t = (s.t || 0) + left;
      left = Math.max(0, s.t - s.dur);
      s.run(clamp(s.t / s.dur));
      if (s.t < s.dur) return;
      steps.shift();
    }
  };
  const finish = () => { // without movement: straight to the result
    steps = [];
    Object.assign(now, { near: 0, slide: 0, move: 0, open: 0, squeeze: 0, blob: 0, strand: 0, low: 0 });
    fade(0);
    const z = ZONES[id];
    now.flip = z.back ? 1 : 0;
    spread('palm', flood ? FLOOD : z.palm, z.spot, 1);
    if (z.back) spread('back', z.back, [300, 600], 1);
    flood = false;
    draw();
  };

  /* ---------- frames, only while something moves */
  function tick(t) {
    raf = 0;
    if (gone) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    run(dt);
    draw();
    if (steps.length || rubbing.busy) { rubbing.busy = false; raf = requestAnimationFrame(tick); } else last = 0;
  }
  function wake() { if (!raf && !gone) raf = requestAnimationFrame(tick); }

  /* ---------- rubbing with the finger: chalk goes where the finger goes */
  const rubbing = { on: false, x: 0, y: 0, busy: false };
  const dab = (x, y) => {
    const s = side();
    hands.forEach((n, h) => {
      let px = (x - handX(h)) / geo.hw + 0.5;
      if (mirrored(h, s)) px = 1 - px;
      const cx = px * GW, cy = ((y - geo.top) / geo.hh) * GH, r = 15, c = n.cover[s];
      if (cx < -r || cx > GW + r || cy < -r || cy > GH + r) return;
      for (let j = Math.max(0, Math.floor(cy - r)); j < Math.min(GH, cy + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(GW, cx + r); i++) {
        const d = Math.hypot(i - cx, j - cy) / r;
        if (d < 1) { const q = j * GW + i; c[q] = Math.min(1, c[q] + 0.3 * (1 - d * d)); }
      }
      n.dirty = true;
    });
  };
  const at = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary || steps.length || !geo) return;
    rubbing.on = true;
    [rubbing.x, rubbing.y] = at(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!e.isPrimary || !rubbing.on || steps.length) return;
    if (!e.buttons) { rubbing.on = false; return; }
    const [x, y] = at(e), far = Math.hypot(x - rubbing.x, y - rubbing.y), n = Math.max(1, Math.round(far / (geo.hw * 0.035)));
    for (let i = 1; i <= n; i++) dab(mix(rubbing.x, x, i / n), mix(rubbing.y, y, i / n));
    [rubbing.x, rubbing.y] = [x, y];
    rubbing.busy = true;
    wake();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { rubbing.on = false; });

  const sizes = new ResizeObserver(() => { if (!gone && place()) draw(); });
  sizes.observe(host);
  place();
  draw();

  return {
    show(next, play = true) {
      id = next in ZONES ? next : id;
      held = flood = false;
      Object.assign(now, { blob: 0, strand: 0, squeeze: 0 });
      if (!play) return;
      if (calm.matches) { finish(); return; }
      go([...start(), squeeze(0.62), ...later(rub)]);
    },
    press() {
      if (calm.matches) { finish(); return; }
      if (held) return;
      held = true;
      if (steps.some((s) => s.tick)) { holding = 0; if (flood) onMuch(); return; } // on its way or squeezing already: go on
      flood = false;
      Object.assign(now, { blob: 0, strand: 0 });
      go([...start(), squeeze(0), ...later(rub)]);
    },
    release() { held = false; },
    wash() {
      held = flood = false;
      if (calm.matches) { fade(0); now.flip = 0; draw(); return; }
      go([to(0.2, { move: 0, open: 0, squeeze: 0, strand: 0, blob: 0, near: 0, slide: 0, low: 0 }), cleaned(), ...(now.flip > 0 ? [to(0.4, { flip: 0 })] : [])]);
    },
    get busy() { return steps.length > 0; },
    /** Where the tube stands when nothing happens, for the button on top of it. */
    get tube() { return geo && { x: geo.rest.x - 175 * geo.scale, y: geo.rest.y - geo.th, w: 350 * geo.scale, h: geo.th * 1.13 }; },
    dispose() { gone = true; cancelAnimationFrame(raf); sizes.disconnect(); canvas.remove(); },
  };

  /** Steps that depend on what happened before are made when their turn comes. */
  function later(make) { return [{ dur: 0, run() { steps.splice(1, 0, ...make()); } }]; }
}
