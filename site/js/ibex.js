// The chalk ibex: a bust carved as geometry (models/ibex.glb), lit like a sculpture in a dark room.
// The page loads the same file as base64 in models/ibex.json, because some hosts only hand out .glb as a download.
// After a change to the model: python3 site/tools/pack-ibex.py
// One raking key light with a real cast shadow, a soft sky, and the page's pink bouncing back into the shadows.
//
//   import { mountIbex } from './js/ibex.js';
//   const ibex = await mountIbex(host, { autoRotate: true, angle: -0.5, interactive: true, tone: 'chalk' });
//   ibex.setAngle(0.4, true);   // turn there and hold; setAngle(null) goes back to the slow sway
//   ibex.dispose();
//
// Angles are radians: 0 looks at you, negative turns the face to the left of the picture, positive to the right.
// The canvas is transparent and fills the host, so the host needs a size and the page brings the colour.
// Without WebGL (or if the model cannot load) the host gets the class `no-3d` and nothing else happens.

import * as THREE from 'three';

const MODEL = new URL('../models/ibex.json', import.meta.url);
const SWAY = 0.61;            // about 35 degrees to either side
const SWAY_PERIOD = 26;       // seconds for there and back
const IDLE_BEFORE_SWAY = 2.2; // seconds after a drag
const FOV = 22;
const PIVOT_Z = -0.09;        // the bust turns around the middle of its neck (metres)

const TONES = {
  // white chalk; shadows pick up the pink of the page
  chalk: { albedo: '#f6f4f2', key: 1.95, sky: '#ffffff', skyI: 0.15, bounce: '#d54051', bounceI: 0.36, rim: '#e2596a', rimI: 0.26 },
  // the same block, dyed in the brand colour, for a pink bust on white or black
  pink: { albedo: '#d54051', key: 1.08, sky: '#ffffff', skyI: 0.26, bounce: '#d54051', bounceI: 0.42, rim: '#ff8f9b', rimI: 0.25 },
};

// ------------------------------------------------------------------ model

let modelPromise = null;

// The two mesh codecs of EXT_meshopt_compression, in plain script so that no WebAssembly has to be allowed.
// Format and reference decoder: meshoptimizer, (c) 2016-2026 Arseny Kapoulkine, MIT License.

const dezig = (v) => (v >>> 1) ^ -(v & 1);

function decodeVertices(source, count, stride) {
  if (source[0] !== 0xa0) throw new Error('vertex codec');
  const target = new Uint8Array(count * stride);
  const block = Math.min((0x2000 / stride) & ~15, 256);
  const last = source.slice(source.length - stride);
  const BITS = [0, 2, 4, 8];
  let at = 1;
  for (let base = 0; base < count; base += block) {
    const n = Math.min(count - base, block);
    const groups = (n + 15) >> 4;
    for (let byte = 0; byte < stride; byte++) {
      const head = at;
      at += (groups + 3) >> 2;
      let value = last[byte];
      let out = base * stride + byte;
      for (let g = 0; g < groups; g++) {
        const bits = BITS[(source[head + (g >> 2)] >> ((g & 3) << 1)) & 3];
        const start = at;
        at += bits * 2;
        const full = (1 << bits) - 1;
        const items = Math.min(16, n - g * 16);
        for (let m = 0; m < 16; m++) {
          let delta = 0;
          if (bits === 8) delta = source[start + m];
          else if (bits) {
            const per = 8 / bits;
            delta = (source[start + ((m / per) | 0)] >> (8 - bits - (m % per) * bits)) & full;
            if (delta === full) delta = source[at++];
          }
          if (m < items) {
            value = (value + dezig(delta)) & 255;
            target[out] = value;
            out += stride;
          }
        }
      }
      last[byte] = value;
    }
  }
  return target;
}

function decodeTriangles(source, count, size) {
  if (source[0] !== 0xe1) throw new Error('index codec');
  const target = size === 2 ? new Uint16Array(count) : new Uint32Array(count);
  const edges = new Uint32Array(32), verts = new Uint32Array(16);
  let e = 0, v = 0, next = 0, last = 0, out = 0;
  let code = 1, data = 1 + count / 3;
  const aux = source.length - 16;
  const leb = () => {
    let n = 0, b;
    let shift = 0;
    do { b = source[data++]; n |= (b & 127) << shift; shift += 7; } while (b > 127);
    return n;
  };
  const free = () => (last += dezig(leb()));
  const keep = (i) => { verts[v] = i; v = (v + 1) & 15; return i; };
  const recent = (i) => verts[(v - 1 - i) & 15];
  const edge = (a, b) => { edges[e] = a; edges[e + 1] = b; e = (e + 2) & 31; };
  for (const end = 1 + count / 3; code < end; code++) {
    const hi = source[code] >> 4, lo = source[code] & 15;
    let a, b, c;
    if (hi < 15) {
      a = edges[(e - 1 - hi * 2) & 31];
      b = edges[(e - 2 - hi * 2) & 31];
      if (lo === 0) c = keep(next++);
      else if (lo < 13) c = recent(lo);
      else c = keep(lo === 13 ? --last : lo === 14 ? ++last : free());
      edge(b, c);
      edge(c, a);
    } else {
      const known = lo < 14;
      const pair = known ? source[aux + lo] : source[data++];
      if (!known && pair === 0) next = 0;
      const z = pair >> 4, w = pair & 15;
      a = lo === 15 ? free() : next++;
      b = z === 0 ? next++ : !known && z === 15 ? free() : recent(z - 1);
      c = w === 0 ? next++ : !known && w === 15 ? free() : recent(w - 1);
      keep(a);
      if (z === 0 || (!known && z === 15)) keep(b);
      if (w === 0 || (!known && w === 15)) keep(c);
      edge(a, b);
      edge(b, c);
      edge(c, a);
    }
    target[out++] = a;
    target[out++] = b;
    target[out++] = c;
  }
  return target;
}

/** Reads our one GLB. Small on purpose: no loader add-on needed. */
async function loadModel() {
  const res = await fetch(MODEL);
  if (!res.ok) throw new Error(`ibex.json: ${res.status}`);
  const buf = Uint8Array.from(atob((await res.json()).data), (c) => c.charCodeAt(0)).buffer;
  const view = new DataView(buf);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('ibex.json: not a GLB');
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLength)));
  const binStart = 28 + jsonLength;
  const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array };
  const ITEMS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

  const attribute = (index) => {
    const a = json.accessors[index];
    const v = json.bufferViews[a.bufferView];
    const packed = v.extensions.EXT_meshopt_compression;
    const source = new Uint8Array(buf, binStart + packed.byteOffset, packed.byteLength);
    const T = ARRAYS[a.componentType];
    const size = ITEMS[a.type];
    if (packed.mode === 'TRIANGLES') return new THREE.BufferAttribute(decodeTriangles(source, packed.count, packed.byteStride), 1);
    const array = new T(decodeVertices(source, packed.count, packed.byteStride).buffer);
    const stride = packed.byteStride / T.BYTES_PER_ELEMENT;
    if (stride === size) return new THREE.BufferAttribute(array, size, !!a.normalized);
    return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(array, stride), size, 0, !!a.normalized);
  };

  const geometries = json.meshes.map((mesh) => {
    const p = mesh.primitives[0];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attribute(p.attributes.POSITION));
    g.setAttribute('normal', attribute(p.attributes.NORMAL));
    g.setAttribute('shade', attribute(p.attributes.COLOR_0)); // rgb = ambient occlusion, a = cavity
    g.setAttribute('uv', attribute(p.attributes.TEXCOORD_0));
    g.setIndex(attribute(p.indices));
    return g;
  });

  // The carving: strands, horn rings and tool marks as a normal map (r, g) with a cavity channel (b).
  // If a browser cannot read the picture the bust is still whole, only smoother.
  let carving = null;
  try {
    const image = json.images[0];
    const v = json.bufferViews[image.bufferView];
    const blob = new Blob([new Uint8Array(buf, binStart + v.byteOffset, v.byteLength)], { type: image.mimeType });
    carving = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  } catch { /* keep the smooth surface */ }
  return { nodes: json.nodes, geometries, carving };
}

/** Points on the outline of the bust, used to frame it from every side. */
function framePoints(root) {
  const points = [];
  const v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 23) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      points.push(v.x, v.y, v.z);
    }
  });
  return points;
}

// ------------------------------------------------------------------ shaders

const DEPTH_VERT = /* glsl */ `
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const DEPTH_FRAG = /* glsl */ `
void main() { gl_FragColor = vec4(1.0); }`;

const CHALK_VERT = /* glsl */ `
attribute vec4 shade;
uniform mat4 uBustInverse;
uniform mat4 uShadow;
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
varying vec3 vStone;
varying vec4 vShadow;
varying vec2 vShade;
varying vec2 vUv2;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vWorld = world.xyz;
  vView = cameraPosition - world.xyz;
  vStone = (uBustInverse * world).xyz * 100.0;
  vShadow = uShadow * vec4(world.xyz + vN * 0.0022, 1.0);
  vShade = shade.ra;
  vUv2 = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const CHALK_FRAG = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow uShadowMap;
uniform sampler2D uShadowDepth;
uniform sampler2D uCarving;
uniform vec3 uKeyDir;
uniform vec3 uAlbedo;
uniform float uKey;
uniform vec3 uSky;
uniform vec3 uBounce;
uniform vec3 uRim;
uniform vec3 uRimDir;
uniform vec3 uFeed;
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
varying vec3 vStone;
varying vec4 vShadow;
varying vec2 vShade;
varying vec2 vUv2;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float grain(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// Sharp where the caster is close, soft where the shadow has travelled: a lamp, not a computer.
float keyShadow() {
  vec3 s = vShadow.xyz / vShadow.w;
  float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float gap = 0.0, hits = 0.0;
  for (int i = 0; i < 8; i++) {
    float r = sqrt((float(i) + 0.5) / 8.0) * 0.016, a = float(i) * 2.39996 + turn;
    float d = texture2D(uShadowDepth, s.xy + r * vec2(cos(a), sin(a))).r;
    if (d < s.z - 0.0015) { gap += s.z - d; hits += 1.0; }
  }
  if (hits < 0.5) return 1.0;
  float radius = clamp(gap / hits * 0.085, 0.0016, 0.016);
  float lit = 0.0;
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + 0.5) / 16.0) * radius, a = float(i) * 2.39996 + turn;
    lit += texture(uShadowMap, vec3(s.xy + r * vec2(cos(a), sin(a)), s.z - 0.0006 - r * 0.12));
  }
  return lit / 16.0;
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vView);
  float ao = vShade.x;

  // carved detail, in the tangent frame the map was baked in
  vec3 cut = texture2D(uCarving, vUv2).rgb;
  vec2 lean = cut.rg * 2.0 - 1.00392;
  vec3 dp0 = dFdx(vWorld), dp1 = dFdy(vWorld);
  vec2 du0 = dFdx(vUv2), du1 = dFdy(vUv2);
  float turn = sign(du0.x * du1.y - du1.x * du0.y);
  vec3 T = (dp0 * du1.y - dp1 * du0.y) * turn;
  vec3 Bi = (dp1 * du0.x - dp0 * du1.x) * turn;
  T -= N * dot(N, T);
  float tl = dot(T, T);
  if (tl > 0.0) {
    T *= inversesqrt(tl);
    vec3 B = cross(N, T);
    B *= dot(B, Bi) < 0.0 ? -1.0 : 1.0;
    N = normalize(N * sqrt(max(0.02, 1.0 - dot(lean, lean))) + T * lean.x + B * lean.y);
  }
  float cavity = clamp(0.2 + cut.b, 0.0, 1.1);   // 1 = open surface
  float groove = clamp((1.0 - cavity) * 1.35, 0.0, 1.0);

  // powder: a dry, very fine tooth that disappears before it can shimmer
  float px = length(fwidth(vStone));
  float fine = 1.0 - smoothstep(0.03, 0.12, px);
  float mid = 1.0 - smoothstep(0.08, 0.40, px);
  vec3 q = vStone * 9.0;
  vec3 tooth = vec3(grain(q), grain(q + 31.7), grain(q + 71.3)) - 0.5;
  vec3 q2 = vStone * 2.6;
  vec3 rub = vec3(grain(q2 + 7.1), grain(q2 + 47.3), grain(q2 + 91.9)) - 0.5;
  N = normalize(N + tooth * 0.085 * fine + rub * 0.05 * mid);
  float dust = 1.0 + (tooth.x + tooth.y) * 0.05 * fine + rub.z * 0.025 * mid;

  float nl = dot(N, uKeyDir);
  float shadow = nl > 0.0 ? keyShadow() : 0.0;
  // chalk is rough: the light side stays flat and bright, then falls off quickly
  float key = max(nl, 0.0);
  key = key * (1.18 - 0.42 * key) * shadow * uKey;
  // grooves hold a little less light even in the sun
  key *= 1.0 - 0.55 * groove;
  // and the bottom of a hole (pupil, nostril) stays a hole
  key *= mix(0.3, 1.0, smoothstep(0.12, 0.42, ao));

  float up = N.y * 0.5 + 0.5;
  ao *= 1.0 - 0.6 * groove;
  vec3 warm = pow(vec3(ao), vec3(1.0, 2.1, 1.9));   // what is left deep inside has bounced off pink
  float sun = smoothstep(0.0, 0.45, key / uKey);     // where the lamp reaches, the stone stays white
  vec3 tint = warm * (1.0 - 0.8 * sun);
  vec3 fill = uSky * mix(0.25, 1.0, up) * ao * ao + uBounce * (1.0 - 0.72 * up) * tint;
  // the lit half of the stone feeds its own shadows
  fill += uFeed * tint * (0.4 + 0.6 * clamp(0.5 - 0.5 * dot(N, uKeyDir), 0.0, 1.0));

  float edge = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  vec3 rim = uRim * edge * smoothstep(-0.15, 0.85, dot(N, uRimDir)) * ao;

  vec3 c = uAlbedo * dust * (vec3(1.0, 0.992, 0.98) * key + fill) + rim;
  c = mix(c, 0.55 + 0.45 * (1.0 - exp((0.55 - c) / 0.45)), step(0.55, c)); // soft shoulder, whites keep their form
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  gl_FragColor = vec4(c, 1.0);
}`;

// ------------------------------------------------------------------ mount

const INERT = { setAngle() {}, dispose() {} };

export async function mountIbex(host, options = {}) {
  if (!host) return INERT;
  try {
    return await build(host, options);
  } catch {
    host.classList.add('no-3d');
    return INERT;
  }
}

async function build(host, options) {
  const { autoRotate = true, angle = -0.5, interactive = true, tone = 'chalk' } = options;
  const canvas = document.createElement('canvas');
  const wants = { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' };
  const context = canvas.getContext('webgl2', wants);
  if (!context) throw new Error('no WebGL 2');
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...wants });
  let model;
  try {
    modelPromise = modelPromise || loadModel();
    model = await modelPromise;
  } catch (e) {
    modelPromise = null;
    renderer.dispose();
    renderer.forceContextLoss();
    throw e;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shader writes sRGB itself
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', touchAction: 'pan-y', opacity: '0', transition: 'opacity .6s ease' });

  const t = TONES[tone] || TONES.chalk;
  const lin = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const keyDir = new THREE.Vector3(-0.72, 0.72, 0.30).normalize();
  const uniforms = {
    uBustInverse: { value: new THREE.Matrix4() },
    uShadow: { value: new THREE.Matrix4() },
    uShadowMap: { value: null },
    uShadowDepth: { value: null },
    uKeyDir: { value: keyDir },
    uAlbedo: { value: lin(t.albedo) },
    uKey: { value: t.key },
    uSky: { value: lin(t.sky, t.skyI) },
    uBounce: { value: lin(t.bounce, t.bounceI) },
    uRim: { value: lin(t.rim, t.rimI) },
    uFeed: { value: lin('#ffffff').multiply(new THREE.Color(0.085, 0.042, 0.045)) },
    uCarving: { value: null },
    uRimDir: { value: new THREE.Vector3(0.92, -0.12, -0.36).normalize() },
  };
  const chalk = new THREE.ShaderMaterial({ uniforms, vertexShader: CHALK_VERT, fragmentShader: CHALK_FRAG });
  const depth = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, side: THREE.DoubleSide, colorWrite: false });

  const carving = model.carving
    ? new THREE.Texture(model.carving)
    : new THREE.DataTexture(new Uint8Array([128, 128, 204, 255]), 1, 1);
  carving.flipY = false;
  carving.generateMipmaps = !!model.carving;
  carving.minFilter = model.carving ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  carving.magFilter = THREE.LinearFilter;
  carving.anisotropy = 4;
  carving.needsUpdate = true;
  uniforms.uCarving.value = carving;

  const scene = new THREE.Scene();
  const bust = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.z = -PIVOT_Z;
  bust.add(inner);
  scene.add(bust);
  for (const n of model.nodes) {
    const m = new THREE.Mesh(model.geometries[n.mesh], chalk);
    m.position.fromArray(n.translation);
    m.scale.fromArray(n.scale);
    m.frustumCulled = false;
    inner.add(m);
  }

  // ---- key light: one depth map, drawn again only when the bust has turned
  const SHADOW = 2048;
  const depthMap = () => {
    const d = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType);
    d.minFilter = d.magFilter = THREE.NearestFilter;
    return d;
  };
  const shadowTarget = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: depthMap(), generateMipmaps: false });
  const compareTarget = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { depthTexture: depthMap(), generateMipmaps: false });
  compareTarget.depthTexture.compareFunction = THREE.LessEqualCompare;
  compareTarget.depthTexture.minFilter = compareTarget.depthTexture.magFilter = THREE.LinearFilter;
  uniforms.uShadowDepth.value = shadowTarget.depthTexture;
  uniforms.uShadowMap.value = compareTarget.depthTexture;
  const lamp = new THREE.OrthographicCamera(-0.62, 0.62, 0.62, -0.62, 0.5, 2.5);
  lamp.position.copy(keyDir).multiplyScalar(1.5).add(new THREE.Vector3(0, 0.1, 0));
  lamp.lookAt(0, 0.1, 0);
  lamp.updateMatrixWorld();
  uniforms.uShadow.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(lamp.projectionMatrix)
    .multiply(lamp.matrixWorldInverse);

  // ---- camera: far enough that every pose of the sway fits, and it steps back when a drag shows the long profile
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 20);
  const points = framePoints(bust);
  const LOOK = 0.05; // a little above the horizon of the bust
  const steps = 48;
  const frames = [];
  let size = { w: 0, h: 0 };

  function measure() {
    // the box each pose needs, as tangents at unit distance; solved per angle by a few fixed-point steps
    const aspect = size.w / size.h;
    const tanY = Math.tan((FOV * Math.PI) / 360) * 0.94;
    const tanX = tanY * aspect * (aspect < 1 ? 1.0 : 0.98);
    frames.length = 0;
    for (let s = 0; s < steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const c = Math.cos(a), k = Math.sin(a);
      let d = 3, x = 0, y = 0.1;
      for (let it = 0; it < 6; it++) {
        let l = 1e9, r = -1e9, b = 1e9, u = -1e9;
        for (let i = 0; i < points.length; i += 3) {
          const px = points[i] * c + points[i + 2] * k;
          const pz = points[i + 2] * c - points[i] * k;
          const w = 1 / (d - pz);
          l = Math.min(l, (px - x) * w); r = Math.max(r, (px - x) * w);
          b = Math.min(b, (points[i + 1] - y) * w); u = Math.max(u, (points[i + 1] - y) * w);
        }
        x += ((l + r) / 2) * d;
        y += ((b + u) / 2) * d;
        d *= Math.max((r - l) / 2 / tanX, (u - b) / 2 / tanY);
      }
      frames.push({ d, x, y });
    }
    // one steady distance for the whole sway, more only beyond it
    let hold = 0;
    for (let s = 0; s < steps; s++) {
      const a = Math.abs(((s / steps) * Math.PI * 2 + Math.PI) % (Math.PI * 2) - Math.PI);
      if (a <= SWAY + 0.08) hold = Math.max(hold, frames[s].d);
    }
    for (const f of frames) f.d = Math.max(f.d, hold);
  }

  function frameAt(a) {
    const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * steps;
    const i = Math.floor(f), u = f - i;
    // Catmull-Rom around the circle keeps the dolly smooth
    const g = (k, key) => frames[(k + steps) % steps][key];
    const cr = (key) => {
      const p0 = g(i - 1, key), p1 = g(i, key), p2 = g(i + 1, key), p3 = g(i + 2, key);
      return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
    };
    return { d: cr('d'), x: cr('x'), y: cr('y') };
  }

  // ---- motion
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = angle;
  let velocity = 0;
  let target = null;          // where setAngle or the sway wants us
  let swaying = autoRotate;
  let phase = Math.asin(Math.max(-1, Math.min(1, angle / SWAY)));
  let dragging = null;
  let idle = IDLE_BEFORE_SWAY;
  let visible = false;
  let raf = 0;
  let last = 0;
  let drawn = NaN;
  let dirty = true;
  let shown = false;
  let disposed = false;

  function draw() {
    bust.rotation.y = current;
    bust.updateMatrixWorld(true);
    uniforms.uBustInverse.value.copy(inner.matrixWorld).invert();
    const f = frameAt(current);
    camera.position.set(f.x, f.y + LOOK * 0.4, f.d);
    camera.lookAt(f.x, f.y, 0);
    if (drawn !== current) {
      scene.overrideMaterial = depth;
      for (const target_ of [shadowTarget, compareTarget]) {
        renderer.setRenderTarget(target_);
        renderer.clear();
        renderer.render(scene, lamp);
      }
      scene.overrideMaterial = null;
      renderer.setRenderTarget(null);
    }
    renderer.render(scene, camera);
    drawn = current;
    dirty = false;
    if (!shown) {
      shown = true;
      canvas.style.opacity = '1';
    }
  }

  function tick(now) {
    raf = 0;
    if (disposed || !visible || document.hidden) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    let moving = false;

    if (dragging) {
      moving = false; // the pointer events ask for frames
    } else {
      idle += dt;
      const sway = swaying && !reduced.matches;
      if (sway && target === null && idle > IDLE_BEFORE_SWAY) {
        phase += (dt * Math.PI * 2) / SWAY_PERIOD;
        const goal = SWAY * Math.sin(phase);
        const gap = goal - current;
        // rejoin the sway gently after a drag, then ride on it
        const pull = Math.min(1, dt * (Math.abs(gap) < 0.02 ? 30 : 1.4));
        velocity = 0;
        current += gap * pull;
        moving = true;
      } else if (target !== null) {
        const gap = target - current;
        velocity += (gap * 26 - velocity * 10) * dt;
        current += velocity * dt;
        moving = Math.abs(gap) > 0.0004 || Math.abs(velocity) > 0.001;
        if (!moving) { current = target; velocity = 0; }
      } else if (Math.abs(velocity) > 0.002 && !reduced.matches) {
        current += velocity * dt;
        velocity *= Math.exp(-dt * 2.6);
        moving = true;
      } else {
        velocity = 0;
        moving = sway; // waiting for the sway to come back
      }
    }

    if (dirty || current !== drawn) draw();
    if (moving) request();
    else last = 0;
  }
  function request() {
    if (!raf && !disposed && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }

  /** After a drag the sway continues from the nearest full turn. */
  function unwind() {
    const turns = Math.round(current / (Math.PI * 2)) * Math.PI * 2;
    current -= turns;
    if (target !== null) target -= turns;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    size = { w, h };
    measure();
    dirty = true;
    if (visible && !document.hidden) draw(); // no empty frame while the host is being resized
  }

  // ---- events
  const down = (e) => {
    if (e.button > 0 || dragging) return;
    dragging = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    target = null;
    velocity = 0;
    unwind();
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  const move = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const step = ((e.clientX - dragging.x) / Math.max(280, Math.min(size.w, 900))) * Math.PI * 1.15;
    const dt = Math.max(0.008, (e.timeStamp - dragging.t) / 1000);
    current += step;
    velocity = velocity * 0.6 + (step / dt) * 0.4;
    swaying = false; // turned by hand: it stays where you leave it
    dragging.x = e.clientX;
    dragging.t = e.timeStamp;
    request();
  };
  const up = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    if (e.timeStamp - dragging.t > 90) velocity = 0;
    velocity = Math.max(-3.5, Math.min(3.5, velocity));
    dragging = null;
    idle = 0;
    phase = Math.asin(Math.max(-0.98, Math.min(0.98, Math.sin(current) / SWAY)));
    canvas.style.cursor = 'grab';
    request();
  };
  if (interactive) {
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  } else {
    canvas.style.pointerEvents = 'none';
  }
  const wake = () => { last = 0; request(); };
  const lost = (e) => { e.preventDefault(); canvas.style.visibility = 'hidden'; };
  const restored = () => { canvas.style.visibility = ''; drawn = NaN; dirty = true; wake(); };
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener?.('change', wake);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  const onScreen = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    wake();
  }, { rootMargin: '80px' });
  const sized = new ResizeObserver(resize);

  host.classList.remove('no-3d');
  host.appendChild(canvas);
  resize();
  onScreen.observe(host);
  sized.observe(host);

  return {
    /** Turn to `rad` and hold there; `animate` false jumps. `null` returns to the slow sway. */
    setAngle(rad, animate = true) {
      if (disposed) return;
      if (rad === null || rad === undefined || Number.isNaN(rad)) {
        target = null;
        swaying = autoRotate;
        idle = IDLE_BEFORE_SWAY;
      } else {
        swaying = false;
        if (animate && !reduced.matches) target = rad;
        else { target = null; velocity = 0; current = rad; }
      }
      dirty = true;
      request();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      onScreen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', wake);
      reduced.removeEventListener?.('change', wake);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      shadowTarget.dispose();
      compareTarget.dispose();
      shadowTarget.depthTexture.dispose();
      compareTarget.depthTexture.dispose();
      carving.dispose();
      chalk.dispose();
      depth.dispose();
      for (const g of model.geometries) g.dispose(); // frees this renderer's copy; the data stays for the next mount
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
