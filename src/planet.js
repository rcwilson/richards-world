import * as THREE from 'three';
import { fbm3, mulberry32 } from './noise.js';

// The planet is a "cube-sphere": each of the 6 cube faces is split into an
// N x N grid of tiles, projected onto a sphere, and every tile is extruded
// into a little column. Stepped heights + flat shading + a low-res render
// gives the chunky pixel-world look.

export const R = 10; //        sea-level radius
export const N = 20; //        tiles per cube-face edge
export const STEP = 0.42; //   height of one terrain step
const CORE = R - 3; //         bottom of every column (hidden inside)
const SPOT_FLAT = 0.19; //     radians of flat ground around each landmark
const SPOT_ISLAND = 0.45; //   radians of guaranteed land around each landmark
const PATH_WIDTH = 0.045; //   radians

const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
].map((f) => ({
  n: new THREE.Vector3(...f.n),
  u: new THREE.Vector3(...f.u),
  v: new THREE.Vector3(...f.v),
}));

// Equal-angle cube mapping keeps tiles close to the same size everywhere.
function cubeDir(face, s, t) {
  const a = Math.tan((s * Math.PI) / 4);
  const b = Math.tan((t * Math.PI) / 4);
  return face.n.clone().addScaledVector(face.u, a).addScaledVector(face.v, b).normalize();
}

const C = (hex) => new THREE.Color(hex);
const PALETTE = {
  deep: [C('#2563d8'), C('#2a6be0')],
  shallow: [C('#3fa2f5'), C('#4aabff')],
  waterSide: C('#1d4fae'),
  sand: [C('#f3d58b'), C('#ebcb7c')],
  sandSide: C('#c98f4a'),
  grass: [C('#63c74d'), C('#58b845')],
  grassDark: [C('#4aa83f'), C('#419a37')],
  dirt: C('#a0602e'),
  stone: [C('#9a9aac'), C('#8e8ea0')],
  stoneSide: C('#6e6e80'),
  snow: [C('#f5f9ff'), C('#e4ecf8')],
  path: [C('#ecc98a'), C('#e2bb78')],
  bridge: [C('#b97a40'), C('#a86b35')],
  bridgeSide: C('#7a4a22'),
};

function angleBetween(a, b) {
  return Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
}

/**
 * @param {object} opts
 * @param {THREE.Vector3[]} opts.spots  unit directions of each landmark
 * @param {number} [opts.seed]
 */
export function buildPlanet({ spots, seed = 7 }) {
  const rng = mulberry32(seed * 977 + 13);

  // ---- 1. tiles -----------------------------------------------------------
  const tiles = [];
  FACES.forEach((face, f) => {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const s0 = -1 + (2 * i) / N, s1 = -1 + (2 * (i + 1)) / N;
        const t0 = -1 + (2 * j) / N, t1 = -1 + (2 * (j + 1)) / N;
        tiles.push({
          f, i, j,
          corners: [cubeDir(face, s0, t0), cubeDir(face, s1, t0), cubeDir(face, s1, t1), cubeDir(face, s0, t1)],
          center: cubeDir(face, (s0 + s1) / 2, (t0 + t1) / 2),
        });
      }
    }
  });

  // ---- 2. raw elevation -> quantile-based height steps -------------------
  for (const t of tiles) {
    const c = t.center;
    t.noise = fbm3(c.x * 1.7 + 11.3, c.y * 1.7 - 4.1, c.z * 1.7 + 7.7, seed);
  }
  const sorted = tiles.map((t) => t.noise).sort((a, b) => a - b);
  const q = (p) => sorted[Math.floor(p * (sorted.length - 1))];
  const T = { deep: q(0.25), sea: q(0.5), sand: q(0.58), g2: q(0.76), g3: q(0.88), stone: q(0.95), snow: q(0.985) };

  for (const t of tiles) {
    const e = t.noise;
    if (e < T.sea) t.h = 0;
    else if (e < T.sand) t.h = 1;
    else if (e < T.g2) t.h = 2;
    else if (e < T.g3) t.h = 3;
    else if (e < T.stone) t.h = 4;
    else if (e < T.snow) t.h = 5;
    else t.h = 6;
    t.deep = e < T.deep;

    // Landmarks always get an island with a flat plateau on top.
    let minSpot = Infinity;
    for (const s of spots) minSpot = Math.min(minSpot, angleBetween(t.center, s));
    t.spotDist = minSpot;
    if (minSpot < SPOT_FLAT) t.h = 2;
    else if (minSpot < SPOT_ISLAND) {
      const want = minSpot < (SPOT_FLAT + SPOT_ISLAND) / 2 ? 2 : 1;
      t.h = Math.max(t.h, want);
      t.deep = false;
    }
  }

  // ---- 3. paths between landmarks (Mario-map style) ----------------------
  const pathPoints = [];
  for (let k = 0; k < spots.length; k++) {
    const a = spots[k], b = spots[(k + 1) % spots.length];
    const ang = angleBetween(a, b);
    const steps = Math.max(8, Math.ceil(ang / 0.01));
    for (let s = 0; s <= steps; s++) {
      const tt = s / steps;
      // slerp
      const sinA = Math.sin(ang);
      const wa = Math.sin((1 - tt) * ang) / sinA, wb = Math.sin(tt * ang) / sinA;
      pathPoints.push(a.clone().multiplyScalar(wa).addScaledVector(b, wb).normalize());
    }
  }
  for (const t of tiles) {
    if (t.spotDist < SPOT_FLAT * 0.85) continue;
    let near = false;
    for (const p of pathPoints) {
      if (t.center.dot(p) > Math.cos(PATH_WIDTH)) { near = true; break; }
    }
    if (!near) continue;
    if (t.h === 0) { t.bridge = true; t.h = 1; }
    else { t.path = true; if (t.h > 3) t.h = 3; }
  }

  // ---- 4. geometry --------------------------------------------------------
  const pos = [];
  const col = [];
  const jitter = new THREE.Color();
  const push = (v, c) => { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); };
  const quad = (a, b, c, d, color) => {
    push(a, color); push(b, color); push(c, color);
    push(a, color); push(c, color); push(d, color);
  };

  for (const t of tiles) {
    const checker = (t.i + t.j) % 2;
    let top, side, band = null;
    let r;

    if (t.h === 0) {
      r = R - 0.18;
      top = (t.deep ? PALETTE.deep : PALETTE.shallow)[checker];
      side = PALETTE.waterSide;
    } else {
      r = R + (t.h - 1) * STEP;
      if (t.bridge) { top = PALETTE.bridge[checker]; side = PALETTE.bridgeSide; }
      else if (t.path) { top = PALETTE.path[checker]; side = PALETTE.dirt; band = PALETTE.grass[0]; }
      else if (t.h === 1) { top = PALETTE.sand[checker]; side = PALETTE.sandSide; }
      else if (t.h <= 3) { top = PALETTE.grass[checker]; side = PALETTE.dirt; band = top; }
      else if (t.h === 4) { top = PALETTE.grassDark[checker]; side = PALETTE.dirt; band = top; }
      else if (t.h === 5) { top = PALETTE.stone[checker]; side = PALETTE.stoneSide; }
      else { top = PALETTE.snow[checker]; side = PALETTE.stoneSide; band = PALETTE.snow[1]; }
    }
    t.radius = r;

    // A touch of per-tile noise so big areas don't look flat.
    const j = 1 + (rng() - 0.5) * 0.06;
    jitter.copy(top).multiplyScalar(j);

    const TOP = t.corners.map((c) => c.clone().multiplyScalar(r));
    const BOT = t.corners.map((c) => c.clone().multiplyScalar(CORE));
    quad(TOP[0], TOP[1], TOP[2], TOP[3], jitter);

    const bandR = r - STEP * 0.45;
    const MID = band ? t.corners.map((c) => c.clone().multiplyScalar(bandR)) : null;
    for (let k = 0; k < 4; k++) {
      const k1 = (k + 1) % 4;
      if (band) {
        quad(BOT[k], BOT[k1], MID[k1], MID[k], side);
        quad(MID[k], MID[k1], TOP[k1], TOP[k], band);
      } else {
        quad(BOT[k], BOT[k1], TOP[k1], TOP[k], side);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geometry.computeVertexNormals(); // non-indexed => per-face normals
  geometry.computeBoundingSphere();

  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'planet';

  // ---- 5. lookups + decoration spots -------------------------------------
  function tileAt(dir) {
    let best = 0, bestDot = -Infinity;
    FACES.forEach((face, f) => {
      const d = dir.dot(face.n);
      if (d > bestDot) { bestDot = d; best = f; }
    });
    const face = FACES[best];
    const a = dir.dot(face.u) / bestDot;
    const b = dir.dot(face.v) / bestDot;
    const s = (Math.atan(a) * 4) / Math.PI;
    const t = (Math.atan(b) * 4) / Math.PI;
    const i = THREE.MathUtils.clamp(Math.floor(((s + 1) / 2) * N), 0, N - 1);
    const j = THREE.MathUtils.clamp(Math.floor(((t + 1) / 2) * N), 0, N - 1);
    return tiles[best * N * N + i * N + j];
  }

  const decorations = [];
  for (const t of tiles) {
    if (t.path || t.bridge || t.h < 2 || t.h > 5) continue;
    if (t.spotDist < SPOT_FLAT + 0.12) continue;
    const roll = rng();
    if (t.h === 5 && roll < 0.25) decorations.push({ kind: 'rock', dir: t.center, radius: t.radius });
    else if (t.h <= 4 && roll < (t.h === 4 ? 0.45 : 0.2)) {
      decorations.push({ kind: rng() < 0.4 || t.h === 4 ? 'pine' : 'tree', dir: t.center, radius: t.radius });
    } else if (t.h <= 3 && roll < 0.26) {
      decorations.push({ kind: 'flower', dir: t.center, radius: t.radius });
    }
  }

  return {
    mesh,
    tiles,
    tileAt,
    radiusAt: (dir) => tileAt(dir.clone().normalize()).radius,
    decorations,
  };
}
