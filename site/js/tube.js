// The product: the black 100 ml CHIRAL SPORTS tube with its flip-top cap, built and printed in code.
// Proportions, label and print follow photographs of the real tube.
//
//   import { mountTube, tubeSnapshot } from './js/tube.js';
//   const tube = mountTube(host, { number: 47 });
//
// Needs the import map entry "three" -> ./vendor/three/three.module.min.js.
// Units in here are centimetres; y is up and the floor is y = 0. Angle 0 shows the front, Math.PI the back.

import * as THREE from 'three';

/* ------------------------------------------------------------------ official brand art (path data, unchanged) */

const MARK_BOX = [126.37, 66.04];
const MARK_PATHS = [
  'M0,3.36c7.64-.17,37.64.05,63.16,22.49,16.6,14.6,23.47,31.72,26.22,40.19h-25c-2.03-7.73-7.32-23.62-21.44-38.3C26.54,10.69,7.75,5.18,0,3.36Z',
  'M7,1.36C15.41.04,56.7-5.55,92.63,21.94c19.87,15.2,29.46,33.91,33.75,44.1h-33c-2.71-8.43-9.82-26.58-27.56-41.97C42.05,3.45,15.17,1.61,7,1.36Z',
];
const WORD_BOX = [745.4, 71.9];
const WORD_PATHS = [
  'M0,35.9C0,13.1,12.8,0,32.6,0c15,0,27,7.6,28.6,24.1h-12.8c-2.1-8.8-8.3-12.7-16.1-12.7-12.7,0-18.9,10-18.9,24.5s6,24.6,18.9,24.6c7.8,0,14-3.9,16.1-12.9h12.8c-1.6,16.7-13.6,24.3-28.7,24.3C12.8,71.9,0,58.8,0,35.9Z',
  'M112.7,41.6h-30v29.3h-13.1V.9h13.1v29.8h30V.9h13.1v70h-13.1v-29.3Z',
  'M137.1.9h13.1v70h-13.1V.9Z',
  'M161.4.9h27.5c18,0,26.2,9.3,26.2,22.9,0,10.1-4.6,17.9-14.6,21.1l15.2,26h-13.1l-13.9-24.3h-14.2v24.3h-13.1V.9ZM201.6,23.8c0-7.1-4.2-11.4-13.2-11.4h-13.9v22.7h13.9c9,0,13.2-4.3,13.2-11.3Z',
  'M245.7.9h16.8l25.7,70h-13.9l-5-14.3h-30.5l-5,14.3h-13.8L245.7.9ZM265.9,46.8l-11.4-32.4h-.8l-11.4,32.4h23.6Z',
  'M295.4.9h13.1v58.5h33.2v11.5h-46.3V.9Z',
  'M371.4,48.7h13.5c.4,6.8,4.6,12.2,15.1,12.2,8.9,0,13.8-3.8,13.8-10.1,0-5.7-3.9-8.2-10.9-9.6l-9.6-1.9c-11.4-2.2-20-7.5-20-19.3,0-12.9,10.3-20,26.3-20s26.2,7.3,26.2,20.8h-13.5c0-6.4-5-9.8-13-9.8-8.9,0-12.2,4.2-12.2,9,0,3.9,2.4,7.3,9.4,8.8l9,1.8c15.6,3.1,22.2,9.2,22.2,20.1,0,14.4-11.8,21.2-27.8,21.2-17.9,0-28.5-8.6-28.5-23.2Z',
  'M437,.9h27.5c18,0,26.2,9.3,26.2,22.9s-8.2,22.8-26.2,22.8h-14.4v24.3h-13.1V.9ZM477.2,23.8c0-7.1-4.2-11.4-13.2-11.4h-13.9v22.7h13.9c9,0,13.2-4.3,13.2-11.3Z',
  'M497.39,35.9c0-22,13.3-35.9,32.9-35.9s33,13.9,33,35.9-13.4,36-33,36-32.9-14.1-32.9-36ZM549.7,35.9c0-15.4-7.4-24.5-19.4-24.5s-19.4,9.1-19.4,24.5,7.4,24.6,19.4,24.6,19.4-9.3,19.4-24.6Z',
  'M572.49.9h27.5c18,0,26.2,9.3,26.2,22.9,0,10.1-4.6,17.9-14.6,21.1l15.2,26h-13.1l-13.9-24.3h-14.2v24.3h-13.1V.9ZM612.7,23.8c0-7.1-4.2-11.4-13.2-11.4h-13.9v22.7h13.9c9,0,13.2-4.3,13.2-11.3Z',
  'M650.89,12.6h-20.8V.9h54.7v11.7h-20.8v58.3h-13.1V12.6Z',
  'M689.09,48.7h13.5c.4,6.8,4.6,12.2,15.1,12.2,8.9,0,13.8-3.8,13.8-10.1,0-5.7-3.9-8.2-10.9-9.6l-9.6-1.9c-11.4-2.2-20-7.5-20-19.3,0-12.9,10.3-20,26.3-20s26.2,7.3,26.2,20.8h-13.5c0-6.4-5-9.8-13-9.8-8.9,0-12.2,4.2-12.2,9,0,3.9,2.4,7.3,9.4,8.8l9,1.8c15.6,3.1,22.2,9.2,22.2,20.1,0,14.4-11.8,21.2-27.8,21.2-17.9,0-28.5-8.6-28.5-23.2Z',
];

/* ------------------------------------------------------------------ dimensions (cm) and colours */

const R = 2; //            tube radius at the shoulder (40 mm across)
const CAP_R = 1.965; //    the cap is a touch slimmer
const CAP_H = 2.22; //     cap height
const CAP_LINE = 0.8; //   parting line above the floor: below it is the lid, above it the collar
const BODY_0 = 2.29; //    where the body starts, a small gap above the cap
const SHOULDER = 0.13; //  height of the short rounded shoulder
const CRIMP_0 = 14.36; //  where the heat seal starts
const TOP = 15; //         total height
const CRIMP_B = 0.05; //   half thickness of the seal
const CRIMP_W = 6; //      width of the seal
const GIRTH = 2 * Math.PI * R; // circumference of the sleeve: width of the print sheet
const SHEET_0 = 2.25; //   the (square) print sheet covers y = SHEET_0 .. SHEET_0 + GIRTH
const LABEL = { w: 4.15, y0: 3.94, y1: 12.74, r: 0.16 }; // the label on each side
const LIFT = 3; //         how high the tube goes up when it is squeezed for longer
const SWING = 2.5; //      how far the lid swings open, radians

const PINK = '#D54051';

// The page shows raw sRGB (no tone mapping), so the light is balanced until a face turned to the camera comes out as
// exactly the colour given here.
//   even: share of flat light   level: exposure   sheen: reflected light taken off the paint   gloss: reflections
const LOOK = { body: '#121212', ink: PINK, marker: '#F4F2EE', shadow: '#000000', even: 0.62, level: 1.12, sheen: 0.0105, gloss: 1.2 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ geometry */

// Half depth and girth of the body at height y. The depth runs from the round shoulder to the thin seal; the girth
// stays (almost) constant, so the tube gets wider exactly as fast as it gets flatter, like a real sealed sleeve.
function sectionAt(y) {
  const y0 = BODY_0 + SHOULDER;
  const t = clamp((y - y0) / (CRIMP_0 - y0), 0, 1.2);
  const lin = R * (1 - Math.pow(t, 1.5));
  const k = 0.018;
  const e = (lin - CRIMP_B) / k;
  const b = e > 30 ? lin : CRIMP_B + k * Math.log(1 + Math.exp(e));
  const crimpGirth = 2 * (CRIMP_W - 2 * CRIMP_B) + TAU * CRIMP_B;
  const girth = mix(GIRTH, crimpGirth, smooth(0.25, 1, t));
  const flat = t <= 0 ? 0 : 1.1 * t + 5 * t * t * t + 60 * Math.pow(Math.min(t, 1), 14);
  return { b, girth, flat };
}

// Section curve: between an ellipse (flat = 0) and a stadium (flat -> infinity).
function sectionPoint(b, s, flat, th, out) {
  const c = Math.cos(th);
  out[0] = b * c + (s * c * Math.sqrt(1 + flat)) / Math.sqrt(1 + flat * c * c);
  out[1] = b * Math.sin(th);
  return out;
}

function solveHalfWidth(b, girth, flat) {
  if (TAU * b >= girth) return 0;
  const n = 96;
  const len = (s) => {
    let L = 0;
    let px = 0;
    let pz = b;
    const p = [0, 0];
    for (let i = 1; i <= n; i++) {
      sectionPoint(b, s, flat, (Math.PI / 2) * (1 - i / n), p);
      L += Math.hypot(p[0] - px, p[1] - pz);
      px = p[0];
      pz = p[1];
    }
    return L * 4;
  };
  let lo = 0;
  let hi = girth / 4;
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2;
    if (len(m) < girth) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

// Softness: what a filled, handled tube does that a perfect loft does not. (side, distance from the centre line, y) -> cm
const DENTS = [
  // side, s, y, spread s, spread y, depth
  [1, 1.2, 10.4, 0.8, 1.7, -0.075],
  [1, -1.45, 8.3, 0.75, 1.5, -0.055],
  [1, -1.1, 5.6, 0.9, 1.3, 0.02],
  [1, 0, 6.2, 1.6, 2.2, 0.03],
  [1, -0.9, 12.3, 0.9, 0.9, -0.03],
  [-1, -1.35, 9.4, 0.8, 1.6, -0.06],
  [-1, 1.4, 6.6, 0.8, 1.8, -0.05],
  [-1, 0.6, 12.3, 1.0, 1.0, -0.028],
];
function softness(side, s, y) {
  let d = 0;
  for (const [sd, s0, y0, ws, wy, a] of DENTS) {
    if (sd !== side) continue;
    d += a * Math.exp(-(((s - s0) / ws) ** 2) - ((y - y0) / wy) ** 2);
  }
  // Faint pleats running down from the seal.
  d += 0.0045 * Math.sin(s * 3.1 + side) * Math.exp(-(((y - 13.5) / 0.8) ** 2)) * Math.exp(-((s / 2.2) ** 4));
  return d * smooth(BODY_0 + 0.3, 4.6, y) * (1 - smooth(13.3, CRIMP_0 - 0.02, y));
}

let bodyCache = null;
function bodyArrays() {
  if (bodyCache) return bodyCache;
  // Rows of the body: dense where the profile bends.
  const rows = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    rows.push({ y: BODY_0 + SHOULDER * (1 - Math.cos(a)), inset: 0.1 * (1 - Math.sin(a)) });
  }
  const y0 = BODY_0 + SHOULDER;
  for (let i = 1; i <= 96; i++) rows.push({ y: mix(y0, 13.5, i / 96), inset: 0 });
  for (let i = 1; i <= 26; i++) rows.push({ y: mix(13.5, CRIMP_0 + 0.12, i / 26), inset: 0 });
  for (let i = 1; i <= 5; i++) rows.push({ y: mix(CRIMP_0 + 0.12, TOP - 0.018, i / 5), inset: 0 });
  rows.push({ y: TOP, inset: 0.014 });

  const M = 120; // steps per half
  const N = 2 * M;
  const P = new Float64Array(rows.length * N * 3);
  const S = new Float64Array(rows.length * N); // distance along the sleeve from the centre line of its side
  const p = [0, 0];
  rows.forEach((row, r) => {
    const { b, girth, flat } = sectionAt(Math.max(row.y, y0));
    const s = solveHalfWidth(b, girth, flat);
    const bb = Math.max(0.01, b - row.inset);
    // Arc length from the centre line (theta = 90 deg) towards +x, one quarter is enough.
    const q = M / 2;
    const arc = new Float64Array(q + 1);
    let px = 0;
    let pz = b;
    for (let i = 1; i <= q; i++) {
      let L = 0;
      for (let j = 1; j <= 6; j++) {
        sectionPoint(b, s, flat, Math.PI / 2 - ((i - 1 + j / 6) / q) * (Math.PI / 2), p);
        L += Math.hypot(p[0] - px, p[1] - pz);
        px = p[0];
        pz = p[1];
      }
      arc[i] = arc[i - 1] + L;
    }
    for (let i = 0; i < N; i++) {
      const th = (i / N) * TAU;
      sectionPoint(bb, s, flat, th, p);
      const o = (r * N + i) * 3;
      P[o] = p[0];
      P[o + 1] = row.y;
      P[o + 2] = p[1];
      const front = i <= M;
      const k = front ? q - i : M + q - i; // steps from the centre line, positive to the reader's right
      S[r * N + i] = Math.sign(k) * arc[Math.abs(k)];
    }
  });
  const normals = new Float64Array(P.length);
  const calcNormals = () => {
    for (let r = 0; r < rows.length; r++) {
      const ra = Math.max(0, r - 1);
      const rb = Math.min(rows.length - 1, r + 1);
      for (let i = 0; i < N; i++) {
        const l = (r * N + ((i + N - 1) % N)) * 3;
        const h = (r * N + ((i + 1) % N)) * 3;
        const d = (ra * N + i) * 3;
        const u = (rb * N + i) * 3;
        const ax = P[u] - P[d];
        const ay = P[u + 1] - P[d + 1];
        const az = P[u + 2] - P[d + 2];
        const bx = P[h] - P[l];
        const by = P[h + 1] - P[l + 1];
        const bz = P[h + 2] - P[l + 2];
        let nx = ay * bz - az * by;
        let ny = az * bx - ax * bz;
        let nz = ax * by - ay * bx;
        const o = (r * N + i) * 3;
        const flip = nx * P[o] + nz * P[o + 2] < 0 ? -1 : 1;
        const m = flip / (Math.hypot(nx, ny, nz) || 1);
        normals[o] = nx * m;
        normals[o + 1] = ny * m;
        normals[o + 2] = nz * m;
      }
    }
  };
  calcNormals();
  // Push the soft dents in along the first normals, then measure the normals again.
  for (let r = 0; r < rows.length; r++) {
    for (let i = 0; i < N; i++) {
      const o = (r * N + i) * 3;
      const w = Math.abs(normals[o + 2]); // nothing at the side edges: both halves have to meet there
      if (w < 0.02) continue;
      const d = softness(P[o + 2] >= 0 ? 1 : -1, S[r * N + i], P[o + 1]) * w;
      P[o] += normals[o] * d;
      P[o + 1] += normals[o + 1] * d;
      P[o + 2] += normals[o + 2] * d;
    }
  }
  calcNormals();

  // Two half sleeves with their own print coordinates, so no triangle ever spans the edge of the print sheet.
  const pos = [];
  const nor = [];
  const uv = [];
  const ao = [];
  const idx = [];
  for (let half = 0; half < 2; half++) {
    const base = pos.length / 3;
    for (let r = 0; r < rows.length; r++) {
      const y = rows[r].y;
      const shade = mix(0.12, 1, Math.pow(smooth(BODY_0 - 0.06, BODY_0 + 0.2, y), 0.8)) * (1 - 0.1 * Math.exp(-(((y - CRIMP_0) / 0.1) ** 2)));
      for (let i = 0; i <= M; i++) {
        const g = r * N + ((half * M + i) % N);
        pos.push(P[g * 3], P[g * 3 + 1], P[g * 3 + 2]);
        nor.push(normals[g * 3], normals[g * 3 + 1], normals[g * 3 + 2]);
        // The two edge columns are shared: seen from the back they are the other end of the line.
        const s = half === 1 && i === 0 ? -S[g] : half === 1 && i === M ? -S[g] : S[g];
        uv.push((half ? 0.75 : 0.25) + s / GIRTH, (y - SHEET_0) / GIRTH);
        ao.push(shade);
        if (r && i) {
          const a = base + (r - 1) * (M + 1) + i - 1;
          const c = a + M + 1;
          idx.push(a, c, a + 1, a + 1, c, c + 1);
        }
      }
    }
  }
  // Flat cut on top of the seal and a floor under the shoulder.
  const cap = (r, ny, shade) => {
    const base = pos.length / 3;
    for (let i = 0; i <= M; i++) {
      const f = (r * N + i) * 3;
      const k = (r * N + ((N - i) % N)) * 3;
      for (const o of [f, k]) {
        pos.push(P[o], P[o + 1], P[o + 2]);
        nor.push(0, ny, 0);
        uv.push(0, -1);
        ao.push(shade);
      }
      if (i) {
        const a = base + (i - 1) * 2;
        if (ny > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  };
  cap(rows.length - 1, 1, 0.95);
  cap(0, -1, 0.05);
  bodyCache = {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    uv: new Float32Array(uv),
    aShade: new Float32Array(ao),
    index: new Uint32Array(idx),
  };
  return bodyCache;
}

// How deep the surface of the cap is cut at angle `a` (0 = middle of the notch) and height y, in cm.
function capCut(a, y) {
  // Thumb notch: a wide scoop with a rounded top, running through the parting line.
  const x = a * CAP_R;
  const w = 0.76;
  const y0 = 0.42;
  const y1 = 1.52;
  const r = 0.36;
  const qx = Math.abs(x) - (w - r);
  const qy = Math.abs(y - (y0 + y1) / 2) - ((y1 - y0) / 2 - r);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  const scoop = 1 - smooth(-0.13, 0.005, d);
  const bowl = 0.17 + 0.09 * smooth(y0, y1, y) + 0.05 * (1 - (x / w) ** 2);
  let cut = scoop * bowl;
  // Hinge: a bow-tie shaped window on the other side.
  const b = Math.abs(Math.abs(a) - Math.PI) * CAP_R;
  if (b < 1) {
    const half = 0.055 + 0.19 * Math.pow(clamp(b / 0.74, 0, 1), 1.5);
    const e = Math.max(b - 0.76, Math.abs(y - CAP_LINE - 0.06) - half);
    cut += 0.1 * (1 - smooth(-0.055, 0.01, e)) * (0.55 + 0.45 * smooth(0.1, 0.5, b));
  }
  return cut;
}

// The cap comes in two parts, the lid below the parting line and the collar above it. The thumb notch is in the middle
// of the front, the hinge at the back.
const capCache = {};
function capArrays(part) {
  if (capCache[part]) return capCache[part];
  // Profile as [radius, y, normal r, normal y, shade]; a repeated point with another normal is a crisp edge.
  const prof = [];
  const add = (r, y, nr, ny, shade) => prof.push([r, y, nr, ny, shade]);
  const bevel = (r, y, rad, fromDeg, toDeg, s0, s1, n = 7) => {
    for (let i = 0; i <= n; i++) {
      const a = (mix(fromDeg, toDeg, i / n) * Math.PI) / 180;
      add(r + Math.cos(a) * rad, y + Math.sin(a) * rad, Math.cos(a), Math.sin(a), mix(s0, s1, i / n));
    }
  };
  const wall = (y0, y1) => {
    const n = Math.max(1, Math.round((y1 - y0) / 0.026));
    for (let i = 1; i < n; i++) add(CAP_R, mix(y0, y1, i / n), 1, 0, 1);
  };
  const g = 0.011; //  half gap of the parting line
  const gd = 0.05; //  its depth
  const e = 0.014; //  its tiny edge radius
  const f = 0.36; //   the big soft edge at the foot
  const in_ = CAP_R - 0.4; // inner wall of both parts
  if (part === 'lid') {
    add(0, 0, 0, -1, 0.7);
    add(CAP_R - f, 0, 0, -1, 0.7);
    bevel(CAP_R - f, f, f, -90, 0, 0.3, 0.95, 16);
    wall(f, CAP_LINE - g - e);
    bevel(CAP_R - e, CAP_LINE - g - e, e, 0, 90, 1, 0.5, 4);
    add(CAP_R - gd, CAP_LINE - g, 0, 1, 0.1);
    // Inside: only seen when the lid is open. A shallow cup with the plug that closes the hole.
    add(in_, CAP_LINE - g, 0, 1, 0.1);
    add(in_, CAP_LINE - g, -1, 0, 0.5);
    add(in_, 0.32, -1, 0, 0.3);
    add(in_, 0.32, 0, 1, 0.45);
    add(0.36, 0.32, 0, 1, 0.5);
    add(0.36, 0.32, 1, 0, 0.4);
    add(0.36, 0.56, 1, 0, 0.7);
    add(0.36, 0.56, 0, 1, 0.7);
    add(0, 0.6, 0, 1, 0.7);
  } else {
    // Underside with the small round spout, seen when the lid is open.
    add(0, CAP_LINE + 0.1, 0, -1, 0);
    add(0.17, CAP_LINE + 0.1, 0, -1, 0);
    add(0.17, CAP_LINE + 0.1, -1, 0, 0);
    add(0.17, CAP_LINE - 0.14, -1, 0, 0.3);
    add(0.17, CAP_LINE - 0.14, 0, -1, 0.7);
    add(0.32, CAP_LINE - 0.14, 0, -1, 0.7);
    add(0.32, CAP_LINE - 0.14, 1, 0, 0.7);
    add(0.32, CAP_LINE + 0.2, 1, 0, 0.3);
    add(0.32, CAP_LINE + 0.2, 0, -1, 0.3);
    add(in_, CAP_LINE + 0.2, 0, -1, 0.3);
    add(in_, CAP_LINE + 0.2, -1, 0, 0.3);
    add(in_, CAP_LINE - g, -1, 0, 0.3);
    add(in_, CAP_LINE - g, 0, -1, 0.1);
    add(CAP_R - gd, CAP_LINE - g, 0, -1, 0.1);
    add(CAP_R - gd, CAP_LINE - g, 1, 0, 0.05);
    add(CAP_R - gd, CAP_LINE + g, 1, 0, 0.05);
    add(CAP_R - gd, CAP_LINE + g, 0, -1, 0.05);
    bevel(CAP_R - e, CAP_LINE + g + e, e, -90, 0, 0.35, 1, 4);
    wall(CAP_LINE + g + e, CAP_H - 0.05);
    bevel(CAP_R - 0.05, CAP_H - 0.05, 0.05, 0, 90, 1, 0.6, 6);
    add(CAP_R - 0.3, CAP_H, 0, 1, 0.04);
    add(CAP_R - 0.3, CAP_H, 1, 0, 0.03);
    add(CAP_R - 0.3, BODY_0 + 0.02, 1, 0, 0.03);
  }
  // Columns: dense across the notch and the hinge, coarse in between.
  const cols = [];
  const span = (a0, a1, n) => {
    for (let i = 0; i < n; i++) cols.push(mix(a0, a1, i / n));
  };
  const na = 0.5;
  const ha = 0.46;
  span(-na, na, 72);
  span(na, Math.PI - ha, 38);
  span(Math.PI - ha, Math.PI + ha, 64);
  span(Math.PI + ha, TAU - na, 38);
  cols.push(TAU - na);
  const N = cols.length - 1;
  const wrap = (a) => (a > Math.PI ? a - TAU : a);
  const pos = [];
  const nor = [];
  const uv = [];
  const ao = [];
  const idx = [];
  const h = 0.004;
  prof.forEach(([r, y, nr, ny, sh], j) => {
    cols.forEach((col, i) => {
      const c = Math.cos(col);
      const s = Math.sin(col);
      const a = wrap(col);
      const outer = r > CAP_R - 0.36 && y > 0.05 && y < CAP_H - 0.02 ? 1 : 0;
      const cut = outer ? capCut(a, y) : 0;
      let na_ = 0;
      let nb = 0;
      if (outer && nr > 0.3) {
        na_ = ((capCut(a + h, y) - capCut(a - h, y)) / (2 * h * CAP_R)) * nr;
        nb = ((capCut(a, y + h) - capCut(a, y - h)) / (2 * h)) * nr;
      }
      const m = 1 / Math.hypot(nr, ny + nb, na_);
      const rr = r - cut;
      pos.push(rr * s, y, rr * c);
      nor.push((nr * s + na_ * c) * m, (ny + nb) * m, (nr * c - na_ * s) * m);
      uv.push(0, -1);
      ao.push(sh * (1 - clamp(cut / 0.31, 0, 1) * 0.42));
      if (j && i) {
        const p = (j - 1) * (N + 1) + i - 1;
        const q = p + N + 1;
        idx.push(p, p + 1, q, p + 1, q + 1, q);
      }
    });
  });
  capCache[part] = {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    uv: new Float32Array(uv),
    aShade: new Float32Array(ao),
    index: new Uint32Array(idx),
  };
  return capCache[part];
}

function toGeometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
  g.setAttribute('aShade', new THREE.BufferAttribute(a.aShade, 1));
  g.setIndex(new THREE.BufferAttribute(a.index, 1));
  return g;
}

/* ------------------------------------------------------------------ print */

// Digits as pen strokes (Swiss school hand: the 1 has an upstroke, the 7 a bar). Box: about 0.6 wide, 1 high, y down.
const DIGITS = {
  0: [[[0.42, 0.05], [0.2, 0.08], [0.05, 0.36], [0.06, 0.74], [0.26, 0.98], [0.48, 0.84], [0.58, 0.5], [0.5, 0.16], [0.32, 0.03]]],
  1: [[[0.04, 0.42], [0.2, 0.25], [0.4, 0.02]], [[0.4, 0.02], [0.38, 0.34], [0.35, 0.68], [0.33, 1.02]]],
  2: [[[0.06, 0.24], [0.16, 0.06], [0.36, 0.01], [0.52, 0.16], [0.46, 0.42], [0.26, 0.7], [0.03, 0.97]], [[0.03, 0.97], [0.2, 0.94], [0.4, 0.96], [0.62, 0.92]]],
  3: [[[0.08, 0.12], [0.28, 0.01], [0.5, 0.12], [0.46, 0.34], [0.24, 0.46]], [[0.24, 0.46], [0.5, 0.54], [0.56, 0.76], [0.4, 0.97], [0.17, 0.99], [0.02, 0.86]]],
  4: [[[0.34, 0.01], [0.2, 0.32], [0.02, 0.66]], [[0.02, 0.66], [0.3, 0.64], [0.62, 0.61]], [[0.47, 0.38], [0.43, 0.7], [0.4, 1.03]]],
  5: [[[0.13, 0.05], [0.11, 0.24], [0.08, 0.43]], [[0.08, 0.43], [0.3, 0.36], [0.51, 0.5], [0.53, 0.77], [0.33, 0.98], [0.03, 0.92]], [[0.12, 0.05], [0.32, 0.05], [0.57, 0.01]]],
  6: [[[0.46, 0.01], [0.24, 0.2], [0.08, 0.5], [0.08, 0.82], [0.28, 0.99], [0.5, 0.84], [0.47, 0.62], [0.28, 0.54], [0.09, 0.7]]],
  7: [[[0.02, 0.09], [0.28, 0.07], [0.6, 0.03]], [[0.6, 0.03], [0.44, 0.36], [0.31, 0.68], [0.23, 1.02]], [[0.16, 0.53], [0.35, 0.49], [0.55, 0.47]]],
  8: [[[0.46, 0.14], [0.26, 0.01], [0.1, 0.17], [0.22, 0.4], [0.46, 0.6], [0.51, 0.83], [0.29, 0.99], [0.07, 0.84], [0.14, 0.6], [0.4, 0.4], [0.5, 0.2], [0.43, 0.08]]],
  9: [[[0.5, 0.2], [0.3, 0.02], [0.09, 0.17], [0.12, 0.41], [0.32, 0.48], [0.49, 0.33], [0.53, 0.12]], [[0.53, 0.12], [0.51, 0.4], [0.45, 0.72], [0.36, 1.02]]],
};

function curvePoints(pts, per = 14) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = i ? 1 : 0; j <= per; j++) {
      const t = j / per;
      const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

function noise(seed) {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
}

// Writes the number with a marker pen into the box (x, y, w, h), all in cm on the sheet.
function writeNumber(ctx, value, x, y, w, h) {
  const text = String(Math.max(0, Math.trunc(Number(value) || 0))).padStart(3, '0');
  const slant = 0.13;
  let size = h * 0.74;
  const step = 0.76;
  const wide = (text.length - 1) * step + 0.62 + slant;
  size = Math.min(size, (w * 0.8) / wide);
  let cx = x + (w - (wide - slant) * size) / 2 - slant * size * 0.35;
  const cy = y + (h - size) / 2;
  const pen = size < 0.6 ? Math.min(0.085, size * 0.115) : 0.085 + (size - 0.6) * 0.05; // the same marker, whatever the size
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  [...text].forEach((ch, i) => {
    const seed = Number(ch) * 7.3 + i * 3.1 + text.length;
    const dy = noise(seed) * 0.07 * size;
    const sc = 1 + noise(seed + 1) * 0.09;
    const turn = noise(seed + 2) * 0.07;
    (DIGITS[ch] || []).forEach((stroke, si) => {
      const pts = curvePoints(stroke).map(([px, py]) => {
        const qx = px * sc + slant * (1 - py);
        const qy = py * sc;
        return [cx + (qx - qy * turn) * size, cy + dy + (qy + qx * turn) * size];
      });
      for (let j = 1; j < pts.length; j++) {
        const t = j / (pts.length - 1);
        // Pressure: settles at the start, lifts a little at the end.
        ctx.lineWidth = pen * (0.9 + 0.16 * Math.sin(t * 5 + seed + si) - 0.22 * smooth(0.72, 1, t) + 0.1 * (1 - smooth(0, 0.1, t)));
        ctx.beginPath();
        ctx.moveTo(pts[j - 1][0], pts[j - 1][1]);
        ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.stroke();
      }
    });
    cx += (ch === '1' ? step * 0.9 : step) * size;
  });
}

const FONT = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const FONT_PROBE = '600 40px "Inter Tight"';
const PRINT_TEXT = 'PERFORMANCE LIQUID CHALK 100ml / 3.4 fl oz';

const BACK_HEAD = ['DESIGNED TO BOOST GRIP,', 'REDUCE SWEAT AND PUSH', 'PERFORMANCE PAST YOUR', 'LIMITS.'];
const BACK_SMALL = [
  [8.7, ['SHAKE WELL BEFORE USE.', 'APPLY A SMALL AMOUNT TO (DRY) HANDS, RUB EVENLY, LET IT', 'DRY AND CLOSE CAP TIGHTLY AFTER USE.']],
  [8.12, ['INGREDIENTS:', 'MAGNESIUM CARBONATE, AQUA, SD ALCOHOL, CARBOMER,', 'HYDROXYPROPYLCELLULOSE, BENZOIN RESIN, COLOPHONY']],
  [7.54, ['WARNINGS:', 'FOR EXTERNAL USE ONLY. AVOID CONTACT WITH EYES', 'OR BROKEN SKIN. KEEP OUT OF REACH OF CHILDREN. DO', 'NOT EXPOSE TO FIRE OR HEAT.']],
];

// The print sheet: red channel = printed ink, green channel = marker pen. Colours are mixed in the shader, so the
// artwork stays a clean mask (sharp edges, correct mipmaps, no colour fringes).
// Where the number stands on the front: height of its middle, then the box it is written into, all in cm.
const NUMBER_AT = { bottom: [4.38, 1.6, 0.64], middle: [6.72, 3.4, 1.75], top: [11.35, 3, 1.45] };

function drawSheet(canvas, { number, numberAt }) {
  const px = canvas.width / GIRTH;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const Y = (y) => SHEET_0 + GIRTH - y; // height on the tube -> down the sheet
  const front = GIRTH * 0.25;
  const back = GIRTH * 0.75;
  const INK = '#f00';

  // Official paths, centred on (cx, cy), `width` cm wide; with `line` only their outline, that many cm thick.
  const paths = (list, box, cx, cy, width, line = 0) => {
    ctx.save();
    ctx.translate(cx, cy);
    const s = width / box[0];
    ctx.scale(s, s);
    ctx.translate(-box[0] / 2, -box[1] / 2);
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = line / s;
    ctx.lineJoin = 'round';
    for (const d of list) {
      if (line) ctx.stroke(new Path2D(d));
      else ctx.fill(new Path2D(d));
    }
    ctx.restore();
  };
  // One line of text, scaled so that it is exactly `width` cm wide (or `size` cm high, whichever is given).
  const text = (str, x, y, { size, width, weight, align }) => {
    // Drawn in large units and scaled down: canvas text gets unreliable at font sizes near 1px.
    ctx.save();
    ctx.translate(x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.font = `${weight} 100px ${FONT}`;
    const k = width ? width / ctx.measureText(str).width : size / 100;
    ctx.scale(k, k);
    ctx.fillStyle = INK;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, 0, 0);
    ctx.restore();
  };

  ctx.setTransform(px, 0, 0, px, 0, 0);
  // Front: the outlined mark behind the wordmark, contents below.
  paths(MARK_PATHS, MARK_BOX, front, Y(9.07), 3, 0.024);
  paths(WORD_PATHS, WORD_BOX, front, Y(9.15), 3.16);
  text('PERFORMANCE LIQUID CHALK', front, Y(8.76), { width: 2.66, weight: 700, align: 'center' });
  text('100ml / 3.4 fl oz', front, Y(4.85), { width: 1.62, weight: 600, align: 'center' });

  // Back.
  const left = back - 1.66;
  paths(MARK_PATHS, MARK_BOX, back, Y(11.38), 1.44);
  ctx.save();
  ctx.font = `700 100px ${FONT}`;
  const k = 3.3 / ctx.measureText(BACK_HEAD[2]).width;
  ctx.restore();
  BACK_HEAD.forEach((l, i) => text(l, left, Y(10.12 - i * 0.302), { size: k * 100, weight: 700, align: 'left' }));
  ctx.save();
  ctx.font = `600 100px ${FONT}`;
  const ks = 3.24 / ctx.measureText(BACK_SMALL[0][1][1]).width;
  ctx.restore();
  for (const [y, lines] of BACK_SMALL) lines.forEach((l, i) => text(l, left, Y(y - i * 0.147), { size: ks * 100, weight: 600, align: 'left' }));
  paths(WORD_PATHS, WORD_BOX, back, Y(4.99), 2.24);

  // The number of the tube, by hand.
  if (number !== null && number !== undefined) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#0f0';
    const [y, w, h] = NUMBER_AT[numberAt] || NUMBER_AT.middle;
    ctx.translate(front, Y(y));
    ctx.rotate(-0.05);
    writeNumber(ctx, number, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ studio */

// The studio is painted by direction on a sphere: a large softbox on the left, a narrow strip on the right, a soft top
// light, a bright floor, and dark flags behind the tube so that its edges stay rich against a white page.
const STUDIO_FRAG = /* glsl */ `
varying vec3 vDir;
float box(float v, float c, float half_, float soft) {
  return smoothstep(-half_ - soft, -half_ + soft, v - c) * (1.0 - smoothstep(half_ - soft, half_ + soft, v - c));
}
void main() {
  vec3 d = normalize(vDir);
  float az = degrees(atan(d.x, d.z));
  float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
  float behind = smoothstep(95.0, 150.0, abs(az));
  float wall = mix(0.34, 0.07, behind);
  float v = mix(wall, 0.7, smoothstep(20.0, 75.0, el));
  v = mix(v, mix(0.7, 0.3, behind), smoothstep(-4.0, -40.0, el));
  // The left box is hotter towards its far edge, as a softbox lit from one side is.
  v += 8.5 * box(az, -64.0, 14.0, 4.0) * mix(1.0, 0.45, smoothstep(-80.0, -48.0, az)) * box(el, 14.0, 52.0, 10.0);
  v += 5.0 * box(az, 98.0, 5.0, 3.0) * box(el, 14.0, 50.0, 10.0);
  v += 1.5 * box(az, 10.0, 60.0, 30.0) * box(el, 66.0, 14.0, 8.0);
  gl_FragColor = vec4(vec3(v), 1.0);
}`;

function buildStudio(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: STUDIO_FRAG,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pm.fromScene(scene, 0, 0.1, 50, { size: 256 });
  geo.dispose();
  mat.dispose();
  pm.dispose();
  return target;
}

/* ------------------------------------------------------------------ material */

// What a press does to the body: thinner between thumb and fingers, a little wider there, fuller above and below, and
// a dent where the finger is. uPress = point (cm) and strength, uPressN = direction the finger pushes against.
const SQUEEZE_GLSL = /* glsl */ `
uniform vec4 uPress;
uniform vec3 uPressN;
vec3 squeezed(vec3 p) {
  float k = uPress.w * smoothstep(2.45, 5.2, p.y) * (1.0 - smoothstep(12.2, 14.3, p.y));
  float dy = p.y - uPress.y;
  float near = exp(-dy * dy / 7.0);
  float far = exp(-pow((abs(dy) - 4.4) / 1.9, 2.0));
  vec2 n = normalize(uPressN.xz + vec2(0.0, 1e-4));
  vec2 side = vec2(n.y, -n.x);
  float a = dot(p.xz, n);
  float b = dot(p.xz, side);
  float flat_ = mix(0.3, 1.0, abs(n.y));
  a *= 1.0 - k * flat_ * (0.46 * near - 0.12 * far);
  b *= 1.0 + k * flat_ * (0.1 * near - 0.015 * far);
  vec3 q = vec3(n.x * a + side.x * b, p.y, n.y * a + side.y * b);
  vec3 d = p - uPress.xyz;
  q -= uPressN * k * 0.5 * exp(-dot(d, d) / 1.7);
  return q;
}`;

function plastic(sheet, uniforms, isBody) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: isBody ? 0.44 : 0.47, metalness: 0, dithering: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uSheet: { value: sheet } });
    if (isBody) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${SQUEEZE_GLSL}`)
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
if (uPress.w != 0.0) {
  // The normal of the pressed surface, measured on two tiny steps along it.
  vec3 t1 = normalize(cross(vec3(0.0, 1.0, 0.0), normal) + vec3(1e-5, 0.0, 0.0));
  vec3 t2 = cross(normal, t1);
  vec3 s0 = squeezed(position);
  objectNormal = normalize(cross(squeezed(position + t1 * 0.03) - s0, squeezed(position + t2 * 0.03) - s0));
}`,
        );
    }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShade;\nvarying float vShade;\nvarying vec2 vSheet;\nvarying vec3 vObj;\nvarying vec3 vAxisX;\nvarying float vCalm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (isBody ? 'if (uPress.w != 0.0) transformed = squeezed(position);\n' : '') + 'vShade = aShade; vSheet = uv; vObj = position; vAxisX = normalMatrix * vec3(1.0, 0.0, 0.0);\nvCalm = smoothstep(5.0, 12.0, position.y) * smoothstep(0.78, 0.98, abs(normal.z));');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vShade;
varying vec2 vSheet;
varying vec3 vObj;
varying vec3 vAxisX;
varying float vCalm;
uniform sampler2D uSheet;
uniform vec3 uBody;
uniform vec3 uInk;
uniform vec3 uMarker;
uniform vec4 uLight;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.7, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
// Fine moulded grain: value noise in object space, so it never swims.
float grain(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Distance to the edge of the label (negative inside), in cm. Both sides carry one.
float labelEdge(vec2 sheet) {
  vec2 q = vec2(abs(fract(sheet.x * 2.0) - 0.5) * LABEL_G * 0.5, abs(sheet.y * LABEL_G + LABEL_S - LABEL_C) );
  q -= vec2(LABEL_W, LABEL_H) - LABEL_R;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - LABEL_R;
}`,
      )
      .replace(
        '#include <map_fragment>',
        isBody
          ? `vec2 print = texture2D(uSheet, vSheet).rg;
diffuseColor.rgb = max(mix(mix(uBody, uInk, print.r), uMarker, print.g) - uLight.z, 0.0);`
          : 'vec2 print = vec2(0.0); diffuseColor.rgb = max(uBody - uLight.z, 0.0);',
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.5, max(print.r, print.g));')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
float knurl = 1.0;
{
  // Moulded plastic is never optically flat: a slow, tiny waviness that only shows in the edges of the reflections.
  vec3 q = vObj;
  vec2 wob = vec2(
    sin(q.y * 2.3 + q.x * 1.7 + 0.6) + 0.6 * sin(q.y * 5.1 - q.x * 2.9 + q.z * 2.2),
    sin(q.y * 3.7 + q.z * 2.1) + 0.5 * sin(q.x * 6.3 + q.y * 1.3)
  );
  normal = normalize(normal + (normalize(vAxisX) * wob.x + vec3(0.0, wob.y, 0.0)) * ${isBody ? '0.0055' : '0.0022'});
  // Grain, faded out before it can alias.
  float gpx = length(fwidth(vObj)) * ${isBody ? '34.0' : '46.0'};
  float gk = (1.0 - smoothstep(0.35, 1.1, gpx)) * ${isBody ? '0.05' : '0.12'};
  if (gk > 0.001) {
    vec3 gp = vObj * ${isBody ? '34.0' : '46.0'};
    normal = normalize(normal + (vec3(grain(gp), grain(gp + 31.7), grain(gp + 71.3)) - 0.5) * gk);
  }
${
  isBody
    ? `  // The label: same black, a little smoother, with a cut edge that catches the light.
  float le = labelEdge(vSheet);
  float lw = max(fwidth(le), 0.006);
  float inside = 1.0 - smoothstep(-lw, lw, le);
  roughnessFactor = mix(roughnessFactor, 0.5, inside);
  float rim = (1.0 - smoothstep(0.0, lw * 1.2 + 0.012, abs(le)));
  diffuseColor.rgb += rim * 0.05 * min(1.0, 0.02 / lw);
  // Fine vertical knurl of the heat seal. Analytic, faded out before it can alias.
  const float pitch = 0.088;
  float px = fwidth(vObj.x) / pitch;
  float band = smoothstep(${(CRIMP_0 + 0.1).toFixed(3)}, ${(CRIMP_0 + 0.13).toFixed(3)}, vObj.y) * (1.0 - smoothstep(${(TOP - 0.07).toFixed(3)}, ${(TOP - 0.045).toFixed(3)}, vObj.y));
  float keep = band * (1.0 - smoothstep(0.25, 0.6, px)) * step(0.5, vShade);
  float ph = vObj.x / pitch * 6.2831853;
  normal = normalize(normal + normalize(vAxisX) * sin(ph) * 0.42 * keep);
  knurl = 1.0 - keep * 0.17 * (0.5 - 0.5 * cos(ph)) - (band - keep) * 0.06;
  roughnessFactor = mix(roughnessFactor, 0.45, band);`
    : ''
}
}`,
      )
      // vCalm: the wide flat faces would mirror a whole softbox at once and wash out the pink and the print; they get less.
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance = mix(iblIrradiance, vec3(3.14159265), uLight.x) * uLight.y * (1.0 - 0.42 * print.r * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5));\nradiance *= uLight.w * (1.0 - 0.4 * vCalm);')
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vShade * knurl;
reflectedLight.indirectSpecular *= vShade * vShade;`,
      );
  };
  m.defines = {
    ...m.defines,
    LABEL_G: GIRTH.toFixed(5),
    LABEL_S: SHEET_0.toFixed(4),
    LABEL_C: ((LABEL.y0 + LABEL.y1) / 2).toFixed(4),
    LABEL_W: (LABEL.w / 2).toFixed(4),
    LABEL_H: ((LABEL.y1 - LABEL.y0) / 2).toFixed(4),
    LABEL_R: LABEL.r.toFixed(4),
  };
  m.customProgramCacheKey = () => (isBody ? 'tube-body' : 'tube-cap');
  return m;
}

const SHADOW_FRAG = /* glsl */ `
#define RIM ${(CAP_R - 0.12).toFixed(3)}
varying vec2 vP;
uniform vec3 uTint;
uniform float uFade;
uniform float uLift;
uniform float uHeap;
uniform vec2 uView;
void main() {
  float r = length(vP);
  float d = max(r - RIM, 0.0);
  float contact = 0.60 * exp(-d / 0.09) * (1.0 - uLift);
  float round_ = mix(0.20 * exp(-d / 0.45), 0.24 * exp(-r * r / 9.0), uLift);
  // The left box throws a long soft shadow to the right and a little back.
  float along = clamp((vP.x - 0.2 * vP.y) / 5.2, 0.0, 1.0);
  float off = max(length(vP - along * vec2(5.2, -1.0)) - RIM * (1.0 - 0.25 * along), 0.0);
  float cast_ = 0.17 * exp(-off * off / (0.5 + 5.0 * along)) * pow(1.0 - along, 1.2);
  float h = max(r - uHeap * 0.94, 0.0);
  float heap = 0.42 * min(1.0, uHeap) * (0.7 * exp(-h / 0.1) + 0.3 * exp(-h / 0.5));
  float a = 1.0 - (1.0 - contact) * (1.0 - round_) * (1.0 - cast_ * (1.0 - 0.6 * uLift)) * (1.0 - heap);
  // Dies out before the canvas ends, whatever the shape of the host.
  vec2 e = gl_FragCoord.xy / uView;
  a *= smoothstep(0.0, 0.16, e.x) * smoothstep(1.0, 0.84, e.x) * smoothstep(0.0, 0.035, e.y);
  a *= smoothstep(7.6, 4.5, r) * uFade;
  gl_FragColor = vec4(uTint, a);
  #include <colorspace_fragment>
}`;

/* ------------------------------------------------------------------ liquid chalk */

// The heap on the floor and the strand from the spout, both shaped in the vertex shader from a unit grid:
// uv.x runs from the middle to the rim (heap) or from top to bottom (strand), uv.y once around.
const CHALK_GLSL = {
  heap: /* glsl */ `
uniform vec4 uHeapShape; // radius, height, time, wobble
varying float vUp;
vec3 shape(vec2 u) {
  float an = u.y * 6.2831853;
  float r = u.x;
  float edge = 1.0 + 0.05 * sin(an * 3.0 + 1.3) + 0.035 * sin(an * 5.0 + 4.0) + uHeapShape.w * 0.03 * sin(an * 2.0 + uHeapShape.z * 9.0);
  // Coils that settle on each other, softer towards the rim.
  float coil = 0.075 * sin(r * 17.0 - an + 0.4) * (1.0 - r) * smoothstep(0.0, 0.12, r);
  float h = pow(max(0.0, 1.0 - pow(r, 2.1)), 0.62) * (0.62 + 0.38 * exp(-r * r * 9.0)) + coil;
  float bulge = r + 0.05 * sin(r * 3.1415927);
  return vec3(cos(an) * bulge * edge * uHeapShape.x, max(0.0, h) * uHeapShape.y, sin(an) * bulge * edge * uHeapShape.x);
}`,
  strand: /* glsl */ `
uniform vec4 uStrand; // top, bottom, radius, time
varying float vUp;
vec3 shape(vec2 u) {
  float an = u.y * 6.2831853;
  float y = mix(uStrand.x, uStrand.y, u.x);
  float ends = sqrt(max(0.0, 1.0 - pow(abs(u.x * 2.0 - 1.0), 10.0)));
  float rad = uStrand.z * ends * (1.0 + 0.1 * sin(y * 5.0 + uStrand.w * 14.0) + 0.05 * sin(y * 11.0 + uStrand.w * 21.0));
  float sway = 0.03 * sin(y * 2.0 + uStrand.w * 5.0) * smoothstep(3.6, 1.0, y);
  return vec3(cos(an) * rad + sway, y, sin(an) * rad);
}`,
};

function chalkPart(kind, uniforms, rows, cols) {
  const uv = [];
  const idx = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      uv.push(i / rows, j / cols);
      if (i && j) {
        const a = (i - 1) * (cols + 1) + j - 1;
        const b = a + cols + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((uv.length / 2) * 3), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array((uv.length / 2) * 3), 3));
  geo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, envMapIntensity: 0.6, side: THREE.DoubleSide, transparent: kind === 'heap', dithering: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${CHALK_GLSL[kind]}`)
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 c0 = shape(uv);
vec2 c1 = uv.x > 0.98 ? vec2(-0.012, 0.0) : vec2(0.012, 0.0);
vec3 cn = cross(shape(uv + vec2(0.0, 0.004)) - c0, shape(uv + c1) - c0) * sign(c1.x);
vec3 objectNormal = length(cn) < 1e-9 ? vec3(0.0, 1.0, 0.0) : normalize(cn);`,
      )
      .replace('#include <begin_vertex>', `vec3 transformed = c0; vUp = ${kind === 'heap' ? 'clamp(c0.y / max(0.05, uHeapShape.y), 0.0, 1.0)' : 'smoothstep(-0.2, 1.4, c0.y)'};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      // Close to the pink floor the white takes on some of its colour.
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.0)) * mix(vec3(0.80, 0.60, 0.62), vec3(1.0), smoothstep(0.0, 0.75, vUp));\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => `chalk-${kind}`;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/* ------------------------------------------------------------------ stage: renderer + scene for one canvas */

const FOV = 15;
const LOOK_DOWN = 0.085; // camera height, radians above the horizon

function createStage(canvas, o) {
  // The context is made here, so that a missing WebGL ends quietly instead of in a console error.
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false });
  if (!context) throw new Error('no WebGL');
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, premultipliedAlpha: true });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 400);
  let studio = buildStudio(renderer);
  scene.environment = studio.texture;

  const max = renderer.capabilities.maxTextureSize;
  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = sheetCanvas.height = Math.min(max, o.sheet || 2048);
  const sheet = new THREE.CanvasTexture(sheetCanvas);
  sheet.colorSpace = THREE.NoColorSpace;
  sheet.format = THREE.RGFormat;
  sheet.generateMipmaps = true;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  sheet.magFilter = THREE.LinearFilter;
  sheet.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());

  const uniforms = {
    uBody: { value: new THREE.Color() },
    uInk: { value: new THREE.Color() },
    uMarker: { value: new THREE.Color() },
    uLight: { value: new THREE.Vector4() },
    uPress: { value: new THREE.Vector4(0, 8, 0, 0) },
    uPressN: { value: new THREE.Vector3(0, 0, 1) },
  };
  const bodyMat = plastic(sheet, uniforms, true);
  const capMat = plastic(sheet, uniforms, false);
  const bodyGeo = toGeometry(bodyArrays());
  const collarGeo = toGeometry(capArrays('collar'));
  const lidGeo = toGeometry(capArrays('lid'));
  const turn = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  const lid = new THREE.Mesh(lidGeo, capMat);
  const hinge = new THREE.Group();
  hinge.position.set(0, CAP_LINE, 0.06 - CAP_R);
  lid.position.copy(hinge.position).negate();
  hinge.add(lid);
  turn.add(body, new THREE.Mesh(collarGeo, capMat), hinge);
  const lean = new THREE.Group();
  lean.position.y = TOP / 2;
  turn.position.y = -TOP / 2;
  lean.add(turn);
  scene.add(lean);

  const shadowGeo = new THREE.PlaneGeometry(16, 16);
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTint: { value: new THREE.Color() }, uFade: { value: 1 }, uLift: { value: 0 }, uHeap: { value: 0 }, uView: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: SHADOW_FRAG,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(shadow);

  const st = { number: o.number, numberAt: o.numberAt, pxPerCm: 40 };
  const view = { dist: 60, open: 0 };
  let chalk = null;
  const aim = () => {
    // Steps back a little when the tube goes up, so that nothing leaves the picture and the floor stays where it is.
    const d = view.dist * (1 + 0.2 * view.open);
    const y = TOP / 2 - 0.12 + 1.42 * view.open;
    camera.near = Math.max(1, d - 20);
    camera.far = d + 40;
    camera.position.set(0, y + Math.sin(LOOK_DOWN) * d, Math.cos(LOOK_DOWN) * d);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
  };

  const redraw = () => {
    drawSheet(sheetCanvas, st);
    sheet.needsUpdate = true;
  };
  const colours = () => {
    const v = LOOK;
    uniforms.uBody.value.set(v.body);
    uniforms.uInk.value.set(v.ink);
    uniforms.uMarker.value.set(v.marker);
    uniforms.uLight.value.set(v.even, v.level, v.sheen, v.gloss);
    shadowMat.uniforms.uTint.value.set(v.shadow);
  };
  const setTilt = (t) => {
    lean.rotation.z = -t;
    shadowMat.uniforms.uFade.value = 1 - smooth(0.01, 0.06, Math.abs(t));
  };
  const resize = (w, h, ratio) => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(shadowMat.uniforms.uView.value);
    const t = Math.abs(o.tilt || 0);
    // What has to fit: the tube at its widest, standing or leaning, plus the front lip of the cap seen from above.
    const needH = TOP * Math.cos(t) + CRIMP_W * Math.sin(t) + 0.35;
    const needW = CRIMP_W * Math.cos(t) + TOP * Math.sin(t);
    const fit = clamp(o.fit || 0.86, 0.1, 1.5);
    const seeH = Math.max(needH / fit, needW / fit / (w / h));
    const dist = seeH / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.aspect = w / h;
    view.dist = dist;
    aim();
    st.pxPerCm = h / seeH;
  };

  colours();
  redraw();
  setTilt(o.tilt || 0);

  return {
    renderer,
    state: st,
    resize,
    redraw,
    setAngle: (a) => {
      turn.rotation.y = a;
    },
    setNumber: (n) => {
      st.number = n;
      redraw();
    },
    /** Strength of the squeeze: 0 = none, 1 = full, a little below 0 = springing back. */
    setSqueeze: (k) => {
      uniforms.uPress.value.w = Math.abs(k) < 0.0005 ? 0 : k;
    },
    setPress: (point, normal) => {
      uniforms.uPress.value.set(point.x, point.y, point.z, uniforms.uPress.value.w);
      uniforms.uPressN.value.copy(normal);
    },
    /** Where on the body is this spot of the picture (-1..1, y up)? null = beside it or on the cap. */
    pick: (x, y) => {
      scene.updateMatrixWorld();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const hit = ray.intersectObject(body)[0];
      if (!hit || hit.point.y < 3) return null;
      const point = turn.worldToLocal(hit.point.clone());
      const normal = hit.face.normal.clone();
      normal.y = 0;
      return { point, normal: normal.lengthSq() < 0.01 ? new THREE.Vector3(0, 0, Math.sign(point.z) || 1) : normal.normalize() };
    },
    /** 0 = the tube stands on its closed cap, 1 = up in the air with the lid open. */
    setOpen: (k) => {
      view.open = smooth(0, 1, k);
      lean.position.y = TOP / 2 + LIFT * view.open;
      hinge.rotation.x = SWING * smooth(0.35, 1, k);
      shadowMat.uniforms.uLift.value = smooth(0, 0.6, k);
      aim();
    },
    /** The liquid: heap radius and height, strand from top to bottom (cm), `dry` 0..1 lets it all fade. */
    setChalk: (c) => {
      if (!c) {
        if (chalk) chalk.group.visible = false;
        shadowMat.uniforms.uHeap.value = 0;
        return;
      }
      if (!chalk) {
        const u = { uHeapShape: { value: new THREE.Vector4() }, uStrand: { value: new THREE.Vector4() } };
        chalk = { u, heap: chalkPart('heap', u, 44, 72), strand: chalkPart('strand', u, 36, 20), group: new THREE.Group() };
        chalk.group.add(chalk.heap, chalk.strand);
        scene.add(chalk.group);
      }
      chalk.group.visible = true;
      chalk.heap.visible = c.radius > 0.02 && c.dry < 1;
      chalk.heap.material.opacity = 1 - smooth(0.45, 1, c.dry);
      chalk.u.uHeapShape.value.set(c.radius, c.height * (1 - 0.9 * smooth(0, 0.85, c.dry)), c.time, c.wobble);
      chalk.strand.visible = c.top - c.bottom > 0.02;
      chalk.u.uStrand.value.set(c.top, c.bottom, 0.2, c.time);
      shadowMat.uniforms.uHeap.value = c.radius * (1 - c.dry);
    },
    relight: () => {
      // The old one went down with the lost context, there is nothing to free.
      studio = buildStudio(renderer);
      scene.environment = studio.texture;
    },
    draw: () => renderer.render(scene, camera),
    dispose: () => {
      bodyGeo.dispose();
      collarGeo.dispose();
      lidGeo.dispose();
      for (const m of chalk ? [chalk.heap, chalk.strand] : []) {
        m.geometry.dispose();
        m.material.dispose();
      }
      shadowGeo.dispose();
      bodyMat.dispose();
      capMat.dispose();
      shadowMat.dispose();
      sheet.dispose();
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      sheetCanvas.width = sheetCanvas.height = 0;
    },
  };
}

function loadFont() {
  try {
    return document.fonts.load(FONT_PROBE, PRINT_TEXT).then(
      (list) => list.length > 0,
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

/* ------------------------------------------------------------------ public API */

/**
 * Puts a live tube into `host`. The canvas fills the host, so the host needs a size of its own.
 * Adds the class `has-3d` to the host once the first picture is up, or `no-3d` if WebGL is not available.
 *
 * @param {HTMLElement} host
 * @param {object} [options]
 * @param {number} [options.number=47]  number written on the front by hand; null leaves it off
 * @param {'bottom'|'middle'|'top'} [options.numberAt='middle']  where it is written
 * @param {boolean} [options.autoRotate=true]  slow idle rotation (never with prefers-reduced-motion)
 * @param {number} [options.angle=0]           start angle in radians: 0 = front, Math.PI = back
 * @param {boolean} [options.interactive=true] horizontal drag with inertia, left/right arrow keys
 * @param {boolean} [options.squeeze=false]   press and hold squeezes the tube; held longer, chalk comes out
 * @param {number} [options.tilt=0]            lean in the picture plane in radians, positive = to the right
 * @param {number} [options.fit=0.86]          share of the host (height or width, whichever is tighter) the tube fills
 */
export function mountTube(host, options = {}) {
  const o = { number: 47, autoRotate: true, angle: 0, interactive: true, squeeze: false, tilt: 0, fit: 0.86, ...options };
  const idle = { setNumber() {}, setAngle() {}, setAutoRotate() {}, squeeze() {}, nudge() {}, render() {}, dispose() {} };
  if (!host) return idle;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  let stage;
  try {
    stage = createStage(canvas, { ...o, sheet: small ? 2048 : 3072 });
  } catch {
    host.classList.add('no-3d');
    return idle;
  }

  const undo = [];
  const on = (target, type, fn, opt) => {
    target.addEventListener(type, fn, opt);
    undo.push(() => target.removeEventListener(type, fn, opt));
  };
  if (getComputedStyle(host).position === 'static') {
    host.style.position = 'relative';
    undo.push(() => (host.style.position = ''));
  }
  host.classList.remove('no-3d');
  host.append(canvas);

  const attr = (name, value) => {
    if (host.hasAttribute(name)) return;
    host.setAttribute(name, value);
    undo.push(() => host.removeAttribute(name));
  };
  if (!host.hasAttribute('aria-label') && !host.hasAttribute('aria-labelledby')) {
    attr('role', 'img');
    attr('aria-label', 'CHIRAL SPORTS Edition 00, 100 ml');
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let angle = o.angle || 0;
  let face = Math.cos(angle) < 0 ? 'back' : 'front'; // the host hears 'tube-side' when it changes
  let speed = 0; //      inertia, rad/s
  let auto = !!o.autoRotate;
  let blend = 0; //      eases the idle rotation in
  let holdUntil = 0; //  idle rotation waits after a touch
  let glide = null; //   running setAngle animation
  let drag = null;
  let seen = false;
  let sized = false;
  let lost = false;
  let gone = false;
  let raf = 0;
  let last = 0;
  let dirty = true;

  const draw = () => {
    if (gone || lost || !sized) return;
    stage.setAngle(angle);
    stage.draw();
    dirty = false;
    const now = Math.cos(angle) < 0 ? 'back' : 'front';
    if (now !== face) host.dispatchEvent(new CustomEvent('tube-side', { detail: (face = now) }));
    host.classList.add('has-3d');
  };
  // The squeeze. k is a spring that follows the finger; `open` lifts the tube and swings the lid.
  const sq = { on: false, held: 0, k: 0, v: 0, open: 0, wait: 0, flow: false, volume: 0, dry: 0, top: 0, bottom: 0, fall: 0, wobble: 0, time: 0 };
  const squeezing = () => sq.on || sq.k !== 0 || sq.v !== 0 || sq.open > 0;
  const SPOUT = LIFT + CAP_LINE - 0.1;
  const press = (at) => {
    if (gone) return;
    const back = Math.cos(angle) < 0 ? -1 : 1;
    const y = 8.4;
    const spot = at || { point: new THREE.Vector3(0, y, back * sectionAt(y).b), normal: new THREE.Vector3(0, 0, back) };
    stage.setPress(spot.point, spot.normal);
    sq.on = true;
    sq.held = 0;
    speed = 0;
    wake();
  };
  const letGo = () => {
    if (!sq.on) return;
    sq.on = false;
    sq.wait = 0.9;
    touched(2600);
    wake();
  };
  const stepSqueeze = (dt) => {
    if (still.matches) {
      // Calm version: the dent follows the finger, nothing flies or drips.
      sq.k = sq.on ? 0.8 : 0;
      sq.v = sq.open = sq.volume = 0;
      stage.setSqueeze(sq.k);
      stage.setOpen(0);
      stage.setChalk(null);
      return;
    }
    sq.time += dt;
    if (sq.on) sq.held += dt;
    const goal = sq.on ? 0.55 + 0.45 * smooth(0.1, 0.8, sq.held) : 0;
    for (let i = 0, n = 4, h = dt / n; i < n; i++) {
      sq.v += (260 * (goal - sq.k) - (sq.on ? 24 : 8.5) * sq.v) * h;
      sq.k += sq.v * h;
    }
    if (!sq.on && Math.abs(sq.k) < 0.004 && Math.abs(sq.v) < 0.05) sq.k = sq.v = 0;
    // Held for longer: up, lid open.
    if (sq.on && sq.held > 0.3 && sq.open < 1) {
      if (sq.open === 0) {
        sq.volume = sq.dry = 0;
        // The lid hangs at the back, so the tube turns its front to the viewer.
        const a = angle - TAU * Math.round(angle / TAU);
        if (Math.abs(a) > 0.1) go(angle - a, 0.6);
      }
      sq.open = Math.min(1, sq.open + dt / 0.55);
    }
    if (sq.on && sq.dry > 0) {
      sq.volume *= 1 - sq.dry;
      sq.dry = 0;
    }
    const radius = 2.55 * (1 - Math.exp(-sq.volume * 0.62));
    const height = 1.75 * (1 - Math.exp(-sq.volume * 0.85));
    const flow = sq.on && sq.open === 1 && sq.k > 0.3;
    if (flow && !sq.flow) {
      sq.top = sq.bottom = SPOUT;
      sq.fall = 3;
    }
    if (!flow && sq.flow) sq.fall = 2;
    sq.flow = flow;
    const floor = height * 0.86;
    if (flow) {
      sq.top = SPOUT;
      sq.fall += 60 * dt;
      sq.bottom = Math.max(floor, sq.bottom - sq.fall * dt);
    } else if (sq.top > sq.bottom) {
      sq.fall += 60 * dt;
      sq.top = Math.max(floor, sq.top - sq.fall * dt);
      sq.bottom = Math.max(floor, sq.bottom - sq.fall * dt);
    }
    const landing = sq.top > sq.bottom && sq.bottom <= floor + 0.01;
    if (landing) sq.volume += dt * (flow ? 0.75 * sq.k : 0.3);
    sq.wobble += ((landing ? 1 : 0) - sq.wobble) * Math.min(1, dt * 5);
    if (!sq.on && sq.open > 0) {
      sq.wait -= dt;
      if (sq.wait <= 0) {
        // The alcohol goes, the chalk dries, the tube comes down again.
        if (sq.volume > 0 && sq.dry < 1) sq.dry = Math.min(1, sq.dry + dt / 0.6);
        if (sq.volume === 0 || sq.dry > 0.5) sq.open = Math.max(0, sq.open - dt / 0.6);
        if (sq.open === 0) {
          sq.volume = sq.dry = 0;
          sq.v += 3; // a small bump when it lands
        }
      }
    }
    stage.setSqueeze(sq.k);
    stage.setOpen(sq.open);
    stage.setChalk(sq.open > 0 ? { radius, height, dry: sq.dry, top: sq.top, bottom: sq.bottom, time: sq.time, wobble: sq.wobble } : null);
  };

  const spinning = () => auto && !still.matches && !drag && !squeezing();
  const busy = () => dirty || drag || glide || speed !== 0 || spinning() || (squeezing() && !still.matches);
  const wake = () => {
    if (raf || gone || lost || !seen || document.hidden || !busy()) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const sleep = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const before = angle;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.time);
      const t = glide.t;
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      angle = glide.from + (glide.to - glide.from) * e;
      if (t >= 1) glide = null;
    } else if (!drag) {
      if (speed !== 0) {
        angle += speed * dt;
        speed *= Math.exp(-dt * 2.8);
        if (Math.abs(speed) < 0.02) speed = 0;
      }
      if (spinning() && speed === 0 && now > holdUntil) {
        blend = Math.min(1, blend + dt / 1.6);
        // Lingers on the two faces and passes the thin sides a little quicker.
        angle += 0.4 * (1 - 0.5 * Math.cos(2 * angle)) * blend * blend * (3 - 2 * blend) * dt;
      }
    }
    if (squeezing()) {
      stepSqueeze(dt);
      dirty = true;
    }
    if (dirty || angle !== before) draw();
    if (seen && !document.hidden && busy()) raf = requestAnimationFrame(tick);
  }
  function touched(ms) {
    holdUntil = performance.now() + ms;
    blend = 0;
  }

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || gone) {
      sized = false;
      return;
    }
    sized = true;
    stage.resize(w, h, Math.min(2, window.devicePixelRatio || 1));
    // Setting the size clears the canvas, so draw at once instead of flashing.
    if (seen) draw();
    else dirty = true;
  };

  if (o.interactive) {
    attr('tabindex', '0');
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';
    on(canvas, 'pointerdown', (e) => {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, t: e.timeStamp, v: 0, path: 0 };
      speed = 0;
      glide = null;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer is already gone */
      }
      canvas.style.cursor = 'grabbing';
      if (o.squeeze) {
        const box = canvas.getBoundingClientRect();
        const spot = stage.pick(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
        if (spot) press(spot);
      }
      wake();
    });
    on(canvas, 'pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (sq.on) {
        // A press that wanders sideways early on was meant as a turn; later the tube is held and stays as it is.
        if (sq.held > 0.3 || Math.abs(dx) < 7) return;
        letGo();
      }
      const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
      // The surface follows the finger: one tube radius of travel is a bit less than one radian.
      const turn = dx / (2.3 * stage.state.pxPerCm);
      angle += turn;
      dirty = true;
      drag.path += Math.abs(dx);
      if (drag.path > 6) auto = false; // turned by hand: it stays where you leave it
      drag.v = mix(drag.v, turn / dt, 0.35);
      drag.x = e.clientX;
      drag.t = e.timeStamp;
      wake();
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const fresh = e.type === 'pointerup' && e.timeStamp - drag.t < 90;
      speed = fresh && !still.matches ? clamp(drag.v, -9, 9) : 0;
      const moved = drag.path > 6 || (sq.on && sq.held > 0.3);
      letGo();
      drag = null;
      canvas.style.cursor = 'grab';
      touched(2200);
      if (moved) {
        // A drag is not a click, e.g. when the tube sits inside a link.
        const stop = (c) => {
          c.preventDefault();
          c.stopPropagation();
        };
        canvas.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => canvas.removeEventListener('click', stop, { capture: true }), 60);
      }
      wake();
    };
    on(canvas, 'pointerup', end);
    on(canvas, 'pointercancel', end);
    on(canvas, 'dragstart', (e) => e.preventDefault());
    if (o.squeeze) {
      // A long press on a phone must not open a menu or select anything.
      on(canvas, 'contextmenu', (e) => sq.on && e.preventDefault());
      canvas.style.webkitTouchCallout = canvas.style.webkitUserSelect = canvas.style.userSelect = 'none';
      on(host, 'keydown', (e) => {
        if (e.target !== host || e.key !== ' ') return;
        e.preventDefault();
        if (!e.repeat) press();
      });
      on(host, 'keyup', (e) => e.key === ' ' && letGo());
      on(host, 'blur', letGo);
      on(window, 'blur', letGo);
    }
    on(host, 'keydown', (e) => {
      if (e.target !== host || e.altKey || e.ctrlKey || e.metaKey) return;
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      go((glide ? glide.to : angle) + dir * (Math.PI / 8), 0.35);
      auto = false;
    });
  }

  function go(to, time) {
    speed = 0;
    if (still.matches) {
      glide = null;
      angle = to;
      dirty = true;
    } else {
      glide = { from: angle, to, t: 0, time };
    }
    wake();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(
    (list) => {
      seen = list[list.length - 1].isIntersecting;
      if (seen) wake();
      else sleep();
    },
    { rootMargin: '80px' },
  );
  io.observe(host);
  on(document, 'visibilitychange', () => (document.hidden ? sleep() : wake()));
  on(still, 'change', () => {
    speed = 0;
    blend = 0;
    wake();
  });
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    sleep();
  });
  on(canvas, 'webglcontextrestored', () => {
    lost = false;
    stage.relight();
    stage.redraw();
    dirty = true;
    wake();
  });
  loadFont().then((ok) => {
    if (gone || !ok) return;
    stage.redraw();
    dirty = true;
    wake();
  });

  return {
    /** New hand-written number on the front, null for none. */
    setNumber(n) {
      if (gone) return;
      o.number = n;
      stage.setNumber(n);
      dirty = true;
      wake();
    },
    /** Turn to `rad`. With `animate` it glides there the short way round; without, it is there at once. */
    setAngle(rad, animate = false) {
      if (gone) return;
      if (animate) {
        const d = rad - angle;
        go(angle + d - TAU * Math.round(d / TAU), 0.9);
      } else {
        glide = null;
        speed = 0;
        angle = rad;
        dirty = true;
        wake();
      }
      touched(animate ? 2600 : 600);
    },
    setAutoRotate(b) {
      auto = !!b;
      blend = 0;
      wake();
    },
    /** true = press the middle of the side you see, false = let go. */
    squeeze(hold) {
      if (hold) press();
      else letGo();
    },
    /** A short twitch that shows the tube is soft. */
    nudge() {
      if (gone || still.matches || drag || squeezing()) return;
      press();
      sq.on = false;
      sq.v = 7;
      touched(1200);
    },
    /** Draw right now, even off screen. */
    render: draw,
    dispose() {
      if (gone) return;
      gone = true;
      sleep();
      ro.disconnect();
      io.disconnect();
      undo.forEach((f) => f());
      stage.dispose();
      canvas.remove();
      host.classList.remove('has-3d');
    },
  };
}

let queue = Promise.resolve();

/**
 * One still picture as a PNG data URL with a transparent background. Takes the same options as mountTube
 * (number, angle, tilt, fit). Snapshots run one after another. Resolves to '' if WebGL is not available.
 *
 * @returns {Promise<string>}
 */
export function tubeSnapshot(opts = {}, w = 600, h = 1000) {
  const job = queue.then(async () => {
    await loadFont();
    const canvas = document.createElement('canvas');
    const ss = Math.max(1, Math.min(2, 4096 / Math.max(w, h)));
    let stage;
    try {
      const o = { number: 47, angle: 0, tilt: 0, fit: 0.86, ...opts };
      stage = createStage(canvas, { ...o, sheet: Math.max(w, h) > 700 ? 3072 : 2048 });
      stage.resize(w, h, ss);
      stage.setAngle(o.angle || 0);
      stage.draw();
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, w, h);
      return out.toDataURL('image/png');
    } catch {
      return '';
    } finally {
      if (stage) stage.dispose();
    }
  });
  queue = job.catch(() => {});
  return job;
}
