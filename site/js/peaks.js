// Swiss mountains as a block cut out of the landscape: real terrain (swisstopo swissALTI3D). Snow, rock and grass are not in the data,
// they are worked out from slope and height.
// Data comes from site/data (see site/tools/build-peaks.py). Axes: x = east, y = up, z = south; nothing is mirrored.
//
//   const peaks = await mountPeaks(host, { base: './data/', initial: 'matterhorn', autoRotate: true, onChange(peak) {} });
//   peaks.list        all mountains as in peaks.json: id, name, names { en, de, zh, ko }, height, canton, region, lat, lon ...
//   peaks.show(id)    morphs to another mountain; peaks.current() is the one asked for last; peaks.dispose() removes it all
//   onChange(peak)    once at the start and whenever the picture starts to change into another mountain
//   host event 'peak-label', every drawn frame, CSS pixels inside the host:
//     detail { x, y } = summit, { tipX, tipY } = upper end of the thin summit line, visible (false while morphing), id
//
// Vertical scale is 1:1. Without WebGL 2 the host gets the class "no-3d" and nothing is thrown.
//
// The light stands still like a studio lamp while the block turns. Its cast shadows come from horizon tables that are
// computed once per mountain after loading, so there is no shadow map and no extra render pass per frame.

import * as THREE from 'three';

const PLINTH = 0.075;                      // height of the cut base, in block widths
const MARKER = 0.085;                      // length of the summit line, in block widths
const MORPH_MS = 1200;
const SWING = 0.7;                         // the idle turn goes this far to both sides of the best view, radians
const PACE = 0.075;                        // radians per second
const DIRS = 48;                           // horizon directions
const GROUND = 3;                          // the ground shadow covers 3 x 3 block widths
const GGRID = 144;
const TAU = Math.PI * 2;

// Studio light relative to the viewer: from the left, a little behind the camera's side, low enough to rake.
const LIGHT_AZIMUTH = 73 * Math.PI / 180;
const LIGHT_HEIGHT = 31 * Math.PI / 180;

const VERT = /* glsl */`
  precision highp float;
  precision highp sampler2D;
  attribute vec2 wall;
  uniform sampler2D hA, hB;
  uniform vec4 winA, winB;                 // crop window: centre u, v, size, unused
  uniform vec2 levA, levB;                 // metres at the bottom of the plinth, block widths per metre
  uniform float t;
  varying vec2 vG;
  varying vec3 vP;
  varying vec2 vWall;
  float heightAt(sampler2D h, vec2 uv) {
    ivec2 n = textureSize(h, 0) - 1;
    vec2 p = clamp(uv, 0.0, 1.0) * vec2(n);
    ivec2 i = min(ivec2(p), n - 1);
    vec2 f = p - vec2(i);
    float a = texelFetch(h, i, 0).r, b = texelFetch(h, i + ivec2(1, 0), 0).r;
    float c = texelFetch(h, i + ivec2(0, 1), 0).r, d = texelFetch(h, i + ivec2(1, 1), 0).r;
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  void main() {
    vec2 g = position.xy;
    float y = 0.0;
    if (position.z < 0.5) {
      if (t < 1.0) y += (1.0 - t) * (heightAt(hA, winA.xy + (g - 0.5) * winA.z) - levA.x) * levA.y;
      if (t > 0.0) y += t * (heightAt(hB, winB.xy + (g - 0.5) * winB.z) - levB.x) * levB.y;
    }
    vG = g;
    vWall = wall;
    vP = vec3(g.x - 0.5, y, g.y - 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
  }`;

const SKY = /* glsl */`
  uniform vec3 light;                      // towards the lamp, in block space
  uniform float lightDir;                  // its bearing in horizon steps, 0 = north, clockwise
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  const float DIRS = ${DIRS}.0;
  float lamp(sampler2DArray h, vec2 uv, float soft) {
    float k = floor(lightDir), f = lightDir - k;
    float a = texture(h, vec3(uv, mod(k, DIRS))).r, b = texture(h, vec3(uv, mod(k + 1.0, DIRS))).r;
    float edge = mix(a, b, f) * 1.5707963, el = asin(light.y);
    return smoothstep(edge - soft * 0.35, edge + soft, el);
  }`;

const FRAG = /* glsl */`
  precision highp float;
  precision highp sampler2DArray;
  uniform sampler2D rA, rB;                // slope east, slope north, sky view
  uniform sampler2DArray sA, sB;           // horizon angle per direction
  uniform vec4 winA, winB;
  uniform vec2 levA, levB;
  uniform float t;
  varying vec2 vG;
  varying vec3 vP;
  varying vec2 vWall;
  ${SKY}
  // Linear colours. Snow lies where the ground is flat enough to hold it, higher up on steeper ground too; the rest is rock.
  const vec3 SNOW = vec3(0.94, 0.96, 1.0);
  const vec3 ROCK = vec3(0.215, 0.190, 0.172);
  const vec3 DARK = vec3(0.098, 0.090, 0.088);
  const vec3 GRASS = vec3(0.150, 0.150, 0.075);
  const vec3 SUN = vec3(1.06, 1.0, 0.93);
  const vec3 AIR = vec3(0.30, 0.37, 0.50);

  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  vec3 ground(vec3 n, float sky, float metres) {
    float ragged = soft(vG * 46.0) * 0.5 + soft(vG * 130.0) * 0.32 + soft(vG * 390.0) * 0.18 - 0.5;
    float line = smoothstep(2350.0, 3500.0, metres + ragged * 700.0);            // little snow low down, a lot at the top
    float hold = mix(0.93, 0.60, line);                                         // how flat it has to be
    float snow = smoothstep(hold - 0.05, hold + 0.05, n.y + ragged * 0.16) * smoothstep(0.02, 0.30, line);
    float band = soft(vec2(metres * 0.021 + ragged * 1.6, 3.0)) * 0.6 + soft(vG * 210.0) * 0.4;   // layers in the rock
    vec3 rock = mix(DARK, ROCK, band) * mix(0.75, 1.12, smoothstep(0.3, 0.9, sky));
    rock = mix(rock, GRASS, (1.0 - smoothstep(2250.0, 2750.0, metres + ragged * 500.0)) * smoothstep(0.62, 0.80, n.y));
    return mix(rock, SNOW, snow);
  }
  vec3 daylight(vec3 colour, vec3 n, float sky, float sun) {
    float key = max(dot(n, light), 0.0) * sun;
    float open = smoothstep(0.25, 0.98, sky);
    vec3 fillDir = normalize(vec3(-light.x, 0.7, -light.z));
    float fill = max(dot(n, fillDir), 0.0);
    return min(colour * (SUN * key * 1.32 + AIR * open * (0.42 + 0.62 * fill)), 1.0);
  }
  /** Adds one mountain's normal, sky view and sunlight with weight w. */
  void read(sampler2D r, sampler2DArray s, vec4 win, float w, inout vec3 n, inout vec2 k) {
    vec2 uv = win.xy + (vG - 0.5) * win.z;
    // on near-vertical rock a map seen from above smears into drips: read it a little softer there
    vec2 soft = texture2D(r, uv, 2.0).xy * 2.0 - 1.0;
    vec3 q = texture2D(r, uv, 1.8 * smoothstep(0.66, 0.95, dot(soft, soft))).rgb;
    vec2 e = q.xy * 2.0 - 1.0;
    float up = sqrt(max(1.0 - dot(e, e), 0.004));
    vec2 size = vec2(textureSize(s, 0).xy);                         // samples sit on the block's edge, not half a cell in
    n += w * vec3(e.x, up, -e.y);
    k += w * vec2(q.z, lamp(s, (uv * (size - 1.0) + 0.5) / size, 0.035));
  }
  void main() {
    vec3 c;
    if (dot(vWall, vWall) > 0.25) {
      vec3 n = normalize(vec3(vWall.x, 0.05, vWall.y));   // tipped a touch to the sky so that the cut reads
      float layer = soft(vec2(vP.y * 90.0 + soft(vec2(dot(vP.xz, vec2(1.0)) * 9.0, 1.0)) * 5.0, 7.0));
      c = daylight(mix(DARK, ROCK, 0.25 + 0.5 * layer) * 0.8, n, 0.82 + 0.15 * smoothstep(0.0, 0.12, vP.y), 0.87);
    } else {
      vec3 n = vec3(0.0);
      vec2 k = vec2(0.0);
      if (t < 1.0) read(rA, sA, winA, 1.0 - t, n, k);
      if (t > 0.0) read(rB, sB, winB, t, n, k);
      n = normalize(n);
      vec2 lev = mix(levA, levB, t);
      c = daylight(ground(n, k.x, lev.x + vP.y / lev.y), n, k.x, k.y);
    }
    gl_FragColor = vec4(min(c + (hash(gl_FragCoord.xy) - 0.5) * 0.006, 1.0), 1.0);
    #include <colorspace_fragment>
  }`;

const GROUND_VERT = /* glsl */`
  varying vec2 vG;
  void main() { vG = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const GROUND_FRAG = /* glsl */`
  precision highp float;
  precision highp sampler2DArray;
  uniform sampler2DArray gA, gB;
  uniform float t;
  varying vec2 vG;
  ${SKY}
  void main() {
    vec2 uv = vG / ${GROUND.toFixed(1)} + 0.5;
    float sun = 0.0;
    if (t < 1.0) sun += (1.0 - t) * lamp(gA, uv, 0.10);
    if (t > 0.0) sun += t * lamp(gB, uv, 0.10);
    vec2 d = max(abs(vG) - 0.5, 0.0);
    float far = length(d);
    float thrown = (1.0 - sun) * (1.0 - smoothstep(0.15, 0.85, far)) * 0.40;
    float touch = 0.42 * exp(-far * 26.0) + 0.16 * exp(-far * 7.0);
    float a = 1.0 - (1.0 - thrown) * (1.0 - touch);
    a += (hash(gl_FragCoord.xy) - 0.5) * 0.02 * min(1.0, a * 60.0);  // no banding, and nothing at all far out
    gl_FragColor = vec4(vec3(0.235, 0.008, 0.022), a);
    #include <colorspace_fragment>
  }`;

// ---------------------------------------------------------------- terrain helpers

/** Horizon angle (0..255 = 0..90 degrees) towards compass direction k of DIRS for every sample of a square grid.
 *  Walks each scan line away from the light and keeps the upper hull of what it has passed: linear time. */
function horizon(h, n, cell, k, out) {
  const a = TAU * k / DIRS, dx = Math.sin(a), dy = -Math.cos(a);     // step towards the light: column, row
  const cols = Math.abs(dx) >= Math.abs(dy);
  const major = cols ? dx : dy, minor = cols ? dy : dx;
  const m = minor / major;                                           // minor offset per +1 major
  const dir = major > 0 ? -1 : 1;                                    // start at the light side
  const step = Math.sqrt(1 + m * m) * cell;
  const shift0 = Math.min(0, -m * (n - 1)), lines = n + Math.ceil(Math.abs(m) * (n - 1)) + 2;
  const base = Math.floor(shift0);
  const res = new Float32Array(lines * n).fill(-1);
  const hx = new Float32Array(n), hy = new Float32Array(n);
  const at = cols ? (i, j) => h[j * n + i] : (i, j) => h[i * n + j];
  for (let l = 0; l < lines; l++) {
    let top = 0;
    for (let s = 0; s < n; s++) {
      const i = dir > 0 ? s : n - 1 - s;
      const j = l + base + i * m;
      if (j < 0 || j > n - 1) continue;
      const j0 = Math.min(j | 0, n - 2), f = j - j0;
      const y = at(i, j0) * (1 - f) + at(i, j0 + 1) * f, x = s * step;
      let slope = 0;
      if (top) {
        slope = (hy[top - 1] - y) / (x - hx[top - 1]);
        while (top > 1) {
          const next = (hy[top - 2] - y) / (x - hx[top - 2]);
          if (next < slope) break;
          slope = next; top--;
        }
      }
      res[l * n + i] = slope > 0 ? Math.atan(slope) : 0;
      hx[top] = x; hy[top++] = y;
    }
  }
  const q = 255 / (Math.PI / 2);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = j - i * m - base, l0 = l | 0, f = l - l0;
    const a0 = res[l0 * n + i], a1 = l0 + 1 < lines ? res[(l0 + 1) * n + i] : -1;
    const v = a0 < 0 ? Math.max(a1, 0) : a1 < 0 ? a0 : a0 * (1 - f) + a1 * f;
    out[cols ? j * n + i : i * n + j] = v * q + 0.5;
  }
}

function layers(data, n) {
  const tex = new THREE.DataArrayTexture(data, n, n, DIRS);
  tex.format = THREE.RedFormat;
  tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}

const breathe = (ms) => new Promise((r) => setTimeout(r, ms));

/** All directions, in slices of a few milliseconds; pause = rest between them, so that animation keeps its pace. */
async function horizonTexture(h, n, cell, pause = 0) {
  const data = new Uint8Array(n * n * DIRS);
  let last = performance.now();
  for (let k = 0; k < DIRS; k++) {
    horizon(h, n, cell, k, data.subarray(k * n * n, (k + 1) * n * n));
    if (performance.now() - last > 8) { await breathe(pause); last = performance.now(); }
  }
  return layers(data, n);
}

function blockGeometry(n) {
  const top = n * n, side = n * 2, pos = new Float32Array((top + side * 4) * 3), wall = new Int8Array((top + side * 4) * 2);
  const idx = new Uint32Array(((n - 1) * (n - 1) + (n - 1) * 4) * 6);
  let p = 0, i = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { pos[p++] = c / (n - 1); pos[p++] = r / (n - 1); p++; }
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
    const a = r * n + c;
    idx[i++] = a; idx[i++] = a + n; idx[i++] = a + 1; idx[i++] = a + 1; idx[i++] = a + n; idx[i++] = a + n + 1;
  }
  // south, north, east, west: outward direction and whether the edge runs left to right seen from outside
  [[0, 1, 1], [0, -1, -1], [1, 0, -1], [-1, 0, 1]].forEach(([wx, wz, run], s) => {
    const v0 = top + s * side;
    for (let k = 0; k < n; k++) {
      const u = (run > 0 ? k : n - 1 - k) / (n - 1);
      for (let b = 0; b < 2; b++) {
        const v = v0 + k * 2 + b;
        pos[v * 3] = wx ? (wx + 1) / 2 : u; pos[v * 3 + 1] = wz ? (wz + 1) / 2 : u; pos[v * 3 + 2] = b;
        wall[v * 2] = wx; wall[v * 2 + 1] = wz;
      }
      if (k < n - 1) {
        const a = v0 + k * 2;
        idx[i++] = a; idx[i++] = a + 1; idx[i++] = a + 2; idx[i++] = a + 2; idx[i++] = a + 1; idx[i++] = a + 3;
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('wall', new THREE.BufferAttribute(wall, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const nearestTurn = (from, to) => from + ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI;

// ---------------------------------------------------------------- module

export async function mountPeaks(host, { base = './data/', initial = 'matterhorn', autoRotate = true, onChange } = {}) {
  let disposed = false;
  const off = [];
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); off.push(() => el.removeEventListener(type, fn, opt)); };
  const api = { list: [], show: async () => {}, current: () => null, dispose: () => {} };
  const give = () => { host.classList.add('no-3d'); return api; };

  let meta, renderer;
  const root = new URL(base.endsWith('/') ? base : base + '/', document.baseURI);
  try {
    const res = await fetch(new URL('peaks.json', root));
    if (!res.ok) return give();
    meta = await res.json();
    api.list = meta.peaks;
    const first = meta.peaks.find((p) => p.id === initial) || meta.peaks[0];
    api.current = () => first;
    const canvas = document.createElement('canvas');
    const wish = { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' };
    const context = canvas.getContext('webgl2', wish);
    if (!context) return give();
    renderer = new THREE.WebGLRenderer({ canvas, context, ...wish });
  } catch { return give(); }

  const N = meta.grid;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;'
    + 'user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent';
  canvas.setAttribute('role', 'img');
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const scene = new THREE.Scene();
  const turntable = new THREE.Group();
  scene.add(turntable);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);

  // -------- loading, one record per mountain
  const cache = new Map();
  const composer = {
    scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    material: new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { atlas: { value: null } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // the atlas holds three grey planes one below the other, north at the top of each
      fragmentShader: `uniform highp sampler2D atlas; varying vec2 v;
        float plane(float k) { ivec2 s = textureSize(atlas, 0); int n = s.x;
          return texelFetch(atlas, ivec2(int(v.x * float(n)), int(v.y * float(n)) + int(k) * n), 0).r; }
        void main() { gl_FragColor = vec4(plane(0.0), plane(1.0), plane(2.0), 1.0); }`,
    }),
  };
  composer.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composer.material));
  composer.scene.children[0].frustumCulled = false;

  /** Packs the grey atlas into one mip-mapped RGB texture (v = 0 is north, like the height grid). */
  function compose(rec) {
    const tex = new THREE.Texture(rec.image);
    tex.flipY = false;
    tex.generateMipmaps = false;
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    const n = rec.image.naturalWidth;
    rec.relief ||= new THREE.WebGLRenderTarget(n, n, {
      depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    });
    composer.material.uniforms.atlas.value = tex;
    renderer.setRenderTarget(rec.relief);
    renderer.render(composer.scene, composer.camera);
    renderer.setRenderTarget(null);
    tex.dispose();
  }

  function load(id, pause) {
    if (cache.has(id)) return cache.get(id);
    const job = (async () => {
      const p = meta.peaks.find((q) => q.id === id);
      const image = new Image();
      image.decoding = 'async';
      image.src = new URL(p.relief, root).href;
      const [buf] = await Promise.all([
        fetch(new URL(p.heights, root)).then((r) => { if (!r.ok) throw new Error(p.heights); return r.json(); }).then((d) => Uint8Array.from(atob(d.data), (c) => c.charCodeAt(0)).buffer),
        image.decode(),
      ]);
      const view = new DataView(buf), h = new Float32Array(N * N), k = (p.max - p.min) / 65535;
      for (let i = 0; i < h.length; i++) h[i] = p.min + view.getUint16(i * 2, true) * k;
      const heights = new THREE.DataTexture(h, N, N, THREE.RedFormat, THREE.FloatType);
      heights.needsUpdate = true;
      const rec = { p, h, image, heights };
      rec.shadow = await horizonTexture(h, N, p.extent / (N - 1), pause);
      if (disposed) return rec;
      compose(rec);
      return rec;
    })();
    cache.set(id, job);
    job.catch(() => cache.delete(id));
    return job;
  }

  /** Where the block is cut for the present frame shape: tall screens get a smaller block around the summit. */
  function cut(rec) {
    const { p, h } = rec, s = view.crop, half = s / 2, n = N - 1;
    const sx = p.summit[0] / n, sy = p.summit[1] / n;
    // full block: its own centre; small block: the summit, moved a little away from the viewer of the best side
    const pull = clamp((1 - s) / 0.25, 0, 1), side = p.view * Math.PI / 180, front = 0.13 * s;
    const cx = clamp(lerp(0.5, sx + Math.sin(side) * front, pull), half, 1 - half);
    const cy = clamp(lerp(0.5, sy - Math.cos(side) * front, pull), half, 1 - half);
    let lo = Infinity;
    const r0 = Math.floor((cy - half) * n), r1 = Math.ceil((cy + half) * n), c0 = Math.floor((cx - half) * n), c1 = Math.ceil((cx + half) * n);
    for (let r = Math.max(0, r0); r <= Math.min(n, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(n, c1); c++) lo = Math.min(lo, h[r * N + c]);
    const perMetre = 1 / (p.extent * s), foot = lo - PLINTH / perMetre;
    const tip = new THREE.Vector3((sx - cx) / s, (h[p.summit[1] * N + p.summit[0]] - foot) * perMetre, (sy - cy) / s);
    return { win: new THREE.Vector4(cx, cy, s, 0), lev: new THREE.Vector2(foot, perMetre), tip };
  }

  /** Height field of the block standing on the ground, for its soft shadow. */
  async function groundShadow(rec, c) {
    const n = GGRID, f = new Float32Array(n * n), k = GROUND / (n - 1), last = N - 1;
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const x = q * k - GROUND / 2, y = r * k - GROUND / 2;
      if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) continue;
      const u = Math.round((c.win.x + x * c.win.z) * last), v = Math.round((c.win.y + y * c.win.z) * last);
      f[r * n + q] = (rec.h[clamp(v, 0, last) * N + clamp(u, 0, last)] - c.lev.x) * c.lev.y;
    }
    return horizonTexture(f, n, k);
  }

  async function place(rec) {
    const c = cut(rec), key = view.crop;
    c.fit = fit(c);
    const old = rec.cut;
    rec.cut = c;
    const g = await groundShadow(rec, c);
    if (disposed || view.crop !== key) { g.dispose(); return; }
    old?.ground?.dispose();
    c.ground = g;
  }

  // -------- uniforms, meshes
  const u = {
    hA: { value: null }, hB: { value: null }, rA: { value: null }, rB: { value: null }, sA: { value: null }, sB: { value: null },
    gA: { value: null }, gB: { value: null },
    winA: { value: new THREE.Vector4(0.5, 0.5, 1, 0) }, winB: { value: new THREE.Vector4(0.5, 0.5, 1, 0) },
    levA: { value: new THREE.Vector2(0, 1) }, levB: { value: new THREE.Vector2(0, 1) },
    t: { value: 0 },
    light: { value: new THREE.Vector3(0, 1, 0) }, lightDir: { value: 0 },
  };
  const block = new THREE.Mesh(blockGeometry(N), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG }));
  const floorGeo = new THREE.PlaneGeometry(GROUND, GROUND).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, transparent: true, depthWrite: false,
  }));
  const chalk = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pin = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), chalk);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), chalk);
  pin.add(stick, dot);
  for (const m of [block, floor, stick, dot]) m.frustumCulled = false;
  floor.renderOrder = -1;
  turntable.add(floor, block, pin);

  // -------- framing
  const view = { w: 0, h: 0, crop: 1, tall: 0, tilt: 0.25 };

  /** Distance and vertical shift that make the block fill the frame at every rotation. */
  function fit(c) {
    const wide = 1 - view.tall;
    const half = matchMedia('(min-width: 900px)').matches ? 0.8 : 0.72; // half width that has to stay visible: every corner of the block
    const top = c.tip.y + MARKER, rTip = Math.hypot(c.tip.x, c.tip.z);
    const cam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 40), v = new THREE.Vector3();
    const tanX = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
    let near = 0.8, far = 30, mid = 0;
    const probe = (d) => {
      aim(cam, d);
      cam.updateMatrixWorld();
      const lo = v.set(0, 0, 0.707).project(cam).y;
      const hi = Math.max(v.set(0, top, -rTip).project(cam).y, v.set(0, top, rTip).project(cam).y);
      mid = (lo + hi) / 2;
      const roomTop = lerp(0.20, 0.17, wide), roomLow = lerp(0.12, 0.12, wide);
      mid += (roomTop - roomLow) / 2;
      return (hi - lo) / 2 <= 1 - (roomTop + roomLow) / 2 && half / (d * tanX) <= 1;
    };
    for (let i = 0; i < 40; i++) { const d = (near + far) / 2; if (probe(d)) far = d; else near = d; }
    probe(far);
    return { d: far, mid };
  }
  function aim(cam, d) {
    cam.position.set(0, 0.25 + Math.sin(view.tilt) * d, Math.cos(view.tilt) * d);
    cam.lookAt(0, 0.25, 0);
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const aspect = w / h, tall = clamp((1.45 - aspect) / (1.45 - 0.63), 0, 1);
    const crop = Math.round(lerp(1, 0.72, tall) * 50) / 50;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    const recut = crop !== view.crop || !view.w;
    Object.assign(view, { w, h, tall, crop, tilt: lerp(11.5, 17, tall) * Math.PI / 180 });
    const jobs = [];
    for (const rec of [A, B]) {
      if (!rec) continue;
      if (recut || !rec.cut) jobs.push(place(rec).then(() => { bind(); wake(); }));
      else rec.cut.fit = fit(rec.cut);
    }
    bind();
    if (canvas.isConnected && A?.cut) draw();                        // no empty frame while the size changes
    wake();
    return Promise.all(jobs);
  }

  // -------- state
  let A = null, B = null, t = 0, morph = null, queued = null, quality = 1;
  let yaw = 0, spin = 0, drift = 0, way = 1, dragging = false, idleAt = 0, pinUp = 0, wanted = initial;
  const heroYaw = (rec) => rec.p.view * Math.PI / 180 + Math.PI;     // the viewer stands at this bearing

  function bind() {
    const b = B || A;
    if (!A?.cut || !b.cut) return;
    [['A', A], ['B', b]].forEach(([s, r]) => {
      u['h' + s].value = r.heights; u['r' + s].value = r.relief.texture; u['s' + s].value = r.shadow;
      if (r.cut.ground) u['g' + s].value = r.cut.ground;
      u['win' + s].value.copy(r.cut.win); u['lev' + s].value.copy(r.cut.lev);
    });
  }

  function label() {
    const c = (B && t > 0.5 ? B : A), tip = c.cut.tip, v = new THREE.Vector3();
    const s = v.set(tip.x, tip.y, tip.z).applyMatrix4(turntable.matrixWorld).project(camera);
    const x = (s.x + 1) / 2 * view.w, y = (1 - s.y) / 2 * view.h;
    v.set(tip.x, tip.y + MARKER * pinUp, tip.z).applyMatrix4(turntable.matrixWorld).project(camera);
    host.dispatchEvent(new CustomEvent('peak-label', { detail: {
      x, y, visible: !morph && pinUp > 0.6, id: c.p.id, tipX: (v.x + 1) / 2 * view.w, tipY: (1 - v.y) / 2 * view.h,
    } }));
  }

  function draw() {
    const fa = A.cut.fit, fb = (B || A).cut.fit;
    const d = lerp(fa.d, fb.d, t), mid = lerp(fa.mid, fb.mid, t);
    aim(camera, d);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = mid;                       // lens shift keeps the verticals vertical-ish
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    turntable.rotation.y = yaw;
    turntable.updateMatrixWorld();
    camera.updateMatrixWorld();

    u.t.value = t;
    const ch = Math.cos(LIGHT_HEIGHT), wx = -Math.sin(LIGHT_AZIMUTH) * ch, wz = Math.cos(LIGHT_AZIMUTH) * ch;
    const co = Math.cos(yaw), si = Math.sin(yaw);
    const lx = wx * co - wz * si, lz = wx * si + wz * co;            // lamp direction in block space
    u.light.value.set(lx, Math.sin(LIGHT_HEIGHT), lz);
    u.lightDir.value = ((Math.atan2(lx, -lz) / TAU + 1) % 1) * DIRS;
    floor.visible = !!u.gA.value && !!u.gB.value;

    const c = B && t > 0.5 ? B : A, px = 2 * d * Math.tan(camera.fov * Math.PI / 360) / view.h;   // one CSS pixel
    pin.visible = pinUp > 0.01;
    pin.position.copy(c.cut.tip);
    stick.scale.set(px * 0.65, MARKER * pinUp, px * 0.65);
    dot.position.y = MARKER * pinUp;
    dot.scale.setScalar(px * 3.2 * Math.min(1, pinUp * 1.5));
    renderer.render(scene, camera);
    label();
  }

  // -------- clock: runs only while something moves and the block can be seen
  let raf = 0, before = 0, onScreen = true, slow = 0, seen = 0;
  const alive = () => onScreen && !document.hidden && !disposed && A?.cut;
  function wake() { if (!raf && alive()) { before = 0; raf = requestAnimationFrame(tick); } }

  function tick(now) {
    raf = 0;
    if (!alive()) return;
    const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
    if (before) watch(now - before);
    before = now;
    let moving = false;

    if (morph) {
      if (!morph.start) morph.start = now;
      const k = Math.min(1, (now - morph.start) / morph.ms);
      t = ease(k);
      yaw = lerp(morph.from, morph.to, ease(k));
      if (k >= 1) settle();
      moving = true;
    }
    const goal = morph ? 0 : 1;
    if (pinUp !== goal) {
      pinUp = calm.matches ? goal : clamp(pinUp + Math.sign(goal - pinUp) * dt * (goal ? 2.4 : 6), 0, 1);
      moving = true;
    }
    if (!morph && !dragging) {
      if (Math.abs(spin) > 0.002 && !calm.matches) { yaw += spin * dt; spin *= Math.exp(-dt * 2.6); moving = true; }
      else spin = 0;
      if (autoRotate && !calm.matches) {
        // slow swing around the best side; left somewhere else, the block drifts back there first
        const away = Math.sin((yaw - heroYaw(A)) / 2) * 2;
        if (away * way > SWING) way = -way;
        if (now > idleAt) drift += (way * PACE - drift) * Math.min(1, dt / 1.4);
        yaw += drift * dt;
        moving = true;
      }
    } else moving = true;
    draw();
    if (moving) raf = requestAnimationFrame(tick);
  }

  /** Lowers the resolution a little on devices that cannot keep up. */
  function watch(ms) {
    if (ms > 200 || quality < 0.7) return;
    seen++; if (ms > 26) slow++;
    if (seen < 90) return;
    if (slow > 60) { quality *= 0.8; seen = slow = 0; resize(); }
    seen = slow = 0;
  }

  function settle() {
    if (B) A = B;
    B = null; t = 0; morph = null;
    yaw %= TAU;
    idleAt = performance.now();
    bind();
    if (queued) { const id = queued; queued = null; begin(id); }
  }

  async function begin(id) {
    let rec;
    try { rec = await load(id); if (!rec.cut || rec.cut.win.z !== view.crop) await place(rec); } catch { return; }
    if (disposed || id !== wanted || !rec.cut) return;
    if (rec === A && !B) { wake(); return; }
    if (morph) { queued = id; morph.ms = Math.min(morph.ms, 500); return; }
    B = rec;
    spin = drift = 0;
    morph = { from: yaw, to: nearestTurn(yaw, heroYaw(rec)), ms: MORPH_MS, start: 0 };
    bind();
    announce(rec.p);
    if (calm.matches) { yaw = morph.to; settle(); pinUp = 1; }
    wake();
  }

  async function show(id) {
    const p = meta.peaks.find((q) => q.id === id);
    if (!p || disposed || id === wanted) return;
    wanted = id;
    await begin(id);
  }
  function announce(p) { canvas.setAttribute('aria-label', `${p.name}, ${p.height} m`); onChange?.(p); }

  // -------- turning by hand
  let hold = null;
  on(canvas, 'pointerdown', (e) => {
    if (hold || (e.pointerType === 'mouse' && e.button)) return;
    hold = { id: e.pointerId, x: e.clientX, at: e.timeStamp, v: 0 };
    spin = drift = 0; dragging = true;
    canvas.style.cursor = 'grabbing';
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  });
  on(canvas, 'pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const turn = (e.clientX - hold.x) / Math.max(320, Math.min(view.w, 900)) * Math.PI * 1.15;
    const dt = Math.max(1, e.timeStamp - hold.at) / 1000;
    if (!morph) yaw += turn;
    hold.v = lerp(hold.v, turn / dt, 0.35);
    hold.x = e.clientX; hold.at = e.timeStamp;
    wake();
  });
  const release = (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    spin = e.timeStamp - hold.at > 80 ? 0 : clamp(hold.v, -5, 5);
    autoRotate = false;                                              // turned by hand: it stays where you leave it
    hold = null; dragging = false;
    canvas.style.cursor = 'grab';
    wake();
  };
  on(canvas, 'pointerup', release);
  on(canvas, 'pointercancel', release);
  on(host, 'keydown', (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    autoRotate = false;
    if (calm.matches) yaw += dir * Math.PI / 8; else spin = clamp(spin + dir, -3, 3);
    wake();
  });

  // -------- life cycle
  const sizes = new ResizeObserver(resize);
  const sight = new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; wake(); });
  on(document, 'visibilitychange', wake);
  on(calm, 'change', wake);
  on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); canvas.style.visibility = 'hidden'; });
  on(canvas, 'webglcontextrestored', async () => {
    canvas.style.visibility = '';
    for (const job of cache.values()) { const rec = await job.catch(() => null); if (rec) { rec.relief.dispose(); compose(rec); } }
    bind(); wake();
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    sizes.disconnect(); sight.disconnect();
    off.forEach((f) => f());
    for (const job of cache.values()) job.then((r) => {
      r.heights.dispose(); r.shadow.dispose(); r.relief?.dispose(); r.cut?.ground?.dispose();
    }, () => {});
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    composer.scene.children[0].geometry.dispose(); composer.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    if (!meta.peaks.some((p) => p.id === wanted)) wanted = meta.peaks[0].id;
    A = await load(wanted);
    await (resize() || place(A));                                    // a host without size yet is framed on its first resize
    host.classList.remove('no-3d');
    host.append(canvas);
    yaw = heroYaw(A);
    idleAt = performance.now() + 1200;
    sizes.observe(host);
    sight.observe(host);
    wake();
  } catch { dispose(); return give(); }
  announce(A.p);

  // the other two follow quietly, so that switching is instant
  if (!navigator.connection?.saveData) {
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    const next = () => { const p = meta.peaks.find((q) => !cache.has(q.id)); if (p && !disposed) load(p.id, 16).then(() => later(next), () => {}); };
    later(next);
  }

  return Object.assign(api, { show, current: () => meta.peaks.find((p) => p.id === wanted), dispose });
}
