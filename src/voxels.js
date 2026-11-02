import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Everything here is built from boxes: [x, y, z, w, h, d, color]
// where y is the BOTTOM of the box so models sit on y = 0.

export const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

function boxGeo([x, y, z, w, h, d, color]) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

export function voxelMesh(boxes, material = solidMat) {
  const geo = mergeGeometries(boxes.map(boxGeo));
  return new THREE.Mesh(geo, material);
}

function steppedRoof(x, y, z, sizes, h, colors) {
  return sizes.map((s, i) => [x, y + i * h, z, s, h, s, colors[i % colors.length]]);
}

function flag(color, w = 0.34, h = 0.2) {
  const pivot = new THREE.Group();
  const cloth = voxelMesh([[w / 2, -h, 0, w, h, 0.04, color]]);
  pivot.add(cloth);
  return pivot;
}

const RED = ['#d8432f', '#e85a3f'];

// ---------------------------------------------------------------------------
// Landmarks. Each returns a Group with userData.height (top, for the arrow)
// and an optional userData.update(time) for animation.
// ---------------------------------------------------------------------------

function cottage() {
  const g = new THREE.Group();
  g.add(voxelMesh([
    [0, 0, 0, 1.7, 0.12, 1.5, '#c9a26b'],
    [0, 0.12, 0, 1.2, 0.75, 1.0, '#f6ead2'],
    [0, 0.87, 0, 1.44, 0.18, 1.16, RED[0]],
    [0, 1.05, 0, 1.1, 0.18, 1.16, RED[1]],
    [0, 1.23, 0, 0.76, 0.18, 1.16, RED[0]],
    [0, 1.41, 0, 0.42, 0.18, 1.16, RED[1]],
    [0.32, 1.05, -0.25, 0.2, 0.62, 0.2, '#8d5a3b'],
    [-0.25, 0.12, 0.5, 0.3, 0.5, 0.04, '#7a4a22'],
    [0.3, 0.42, 0.5, 0.26, 0.24, 0.04, '#8fd3ff'],
    [0.61, 0.42, 0.0, 0.04, 0.24, 0.26, '#8fd3ff'],
    [-0.61, 0.42, 0.0, 0.04, 0.24, 0.26, '#8fd3ff'],
    // little fence
    [-0.75, 0.12, 0.68, 0.06, 0.22, 0.06, '#f6ead2'],
    [0.75, 0.12, 0.68, 0.06, 0.22, 0.06, '#f6ead2'],
    [0.5, 0.2, 0.68, 0.5, 0.05, 0.04, '#f6ead2'],
    [-0.5, 0.2, 0.68, 0.5, 0.05, 0.04, '#f6ead2'],
  ]));
  // chimney smoke
  const puffs = [0, 1, 2].map(() => {
    const p = voxelMesh([[0, 0, 0, 0.16, 0.16, 0.16, '#ffffff']]);
    g.add(p);
    return p;
  });
  g.userData.height = 1.9;
  g.userData.update = (t) => {
    puffs.forEach((p, i) => {
      const k = (t * 0.4 + i / 3) % 1;
      p.position.set(0.32 + Math.sin(k * 6 + i) * 0.08, 1.7 + k * 0.9, -0.25);
      p.scale.setScalar(0.6 + k * 0.9);
      p.visible = k < 0.92;
    });
  };
  return g;
}

function castle() {
  const g = new THREE.Group();
  const boxes = [
    [0, 0, 0, 1.9, 0.12, 1.9, '#8a8a96'],
    [0, 0.12, 0, 1.3, 0.9, 1.3, '#c4c4d4'],
    [0, 1.02, 0, 0.6, 0.75, 0.6, '#d0d0de'],
    ...steppedRoof(0, 1.77, 0, [0.7, 0.48, 0.26], 0.17, ['#3b6fd8', '#4a80ea']),
    [0, 2.28, 0, 0.05, 0.55, 0.05, '#5a3a1a'],
    [0, 0.12, 0.66, 0.38, 0.55, 0.04, '#3a2210'],
    [0, 0.67, 0.66, 0.22, 0.08, 0.04, '#3a2210'],
    [-0.35, 0.65, 0.66, 0.12, 0.2, 0.04, '#2a2a40'],
    [0.35, 0.65, 0.66, 0.12, 0.2, 0.04, '#2a2a40'],
  ];
  // battlements
  for (let k = -2; k <= 2; k++) {
    boxes.push([k * 0.26, 1.02, 0.6, 0.14, 0.14, 0.1, '#c4c4d4']);
    boxes.push([k * 0.26, 1.02, -0.6, 0.14, 0.14, 0.1, '#c4c4d4']);
  }
  // corner towers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.66, z = sz * 0.66;
    boxes.push([x, 0.12, z, 0.45, 1.35, 0.45, '#adadc0']);
    boxes.push([x, 1.47, z, 0.55, 0.12, 0.55, '#8f8fa3']);
    boxes.push(...steppedRoof(x, 1.59, z, [0.42, 0.26, 0.1], 0.17, RED));
  }
  g.add(voxelMesh(boxes));
  g.add(voxelMesh([[0, 1.3, 0.31, 0.16, 0.22, 0.04, '#ffe27a']], glowMat));

  const f = flag('#e8443a');
  f.position.set(0.03, 2.83, 0);
  g.add(f);
  g.userData.height = 3.0;
  g.userData.update = (t) => { f.rotation.y = Math.sin(t * 3) * 0.35; };
  return g;
}

function peak() {
  const g = new THREE.Group();
  g.add(voxelMesh([
    [0, 0, 0, 2.0, 0.4, 2.0, '#6f6f80'],
    [0, 0.4, 0, 1.6, 0.45, 1.6, '#7f7f92'],
    [0, 0.85, 0, 1.2, 0.45, 1.2, '#8f8fa3'],
    [0, 1.3, 0, 0.85, 0.4, 0.85, '#f2f6ff'],
    [0, 1.7, 0, 0.5, 0.35, 0.5, '#ffffff'],
    [0.75, 0.4, 0.75, 0.32, 0.12, 0.32, '#58b845'],
    [-0.7, 0.4, 0.55, 0.36, 0.12, 0.3, '#63c74d'],
    [-0.4, 0.85, -0.5, 0.3, 0.1, 0.3, '#6f6f80'],
    // switchback steps up the front
    [0.55, 0.4, 0.82, 0.3, 0.12, 0.12, '#ecc98a'],
    [0.2, 0.85, 0.62, 0.3, 0.12, 0.12, '#ecc98a'],
    [-0.2, 1.3, 0.44, 0.3, 0.12, 0.12, '#ecc98a'],
    [0, 2.05, 0, 0.06, 0.8, 0.06, '#d9d9d9'],
  ]));
  const f = flag('#ffcc33', 0.4, 0.24);
  f.position.set(0.03, 2.85, 0);
  g.add(f);
  g.userData.height = 3.0;
  g.userData.update = (t) => { f.rotation.y = Math.sin(t * 2.6 + 1) * 0.4; };
  return g;
}

function wizardTower() {
  const g = new THREE.Group();
  g.add(voxelMesh([
    [0, 0, 0, 1.1, 0.3, 1.1, '#6a6a7c'],
    [0, 0.3, 0, 0.8, 1.5, 0.8, '#8b6be6'],
    [0, 0.75, 0, 0.86, 0.1, 0.86, '#6a4cc9'],
    [0, 1.4, 0, 0.86, 0.1, 0.86, '#6a4cc9'],
    [0, 0.3, 0.41, 0.28, 0.42, 0.04, '#3a2210'],
    ...steppedRoof(0, 1.8, 0, [1.0, 0.75, 0.5, 0.26], 0.2, ['#3c2a8f', '#4b35a8']),
  ]));
  g.add(voxelMesh([
    [0, 1.0, 0.41, 0.18, 0.26, 0.04, '#ffe27a'],
    [0.41, 1.5, 0, 0.04, 0.2, 0.16, '#ffe27a'],
    [-0.41, 1.1, 0, 0.04, 0.2, 0.16, '#ffe27a'],
  ], glowMat));

  const star = voxelMesh([
    [0, -0.07, 0, 0.56, 0.14, 0.14, '#ffd93b'],
    [0, -0.28, 0, 0.14, 0.56, 0.14, '#ffd93b'],
    [0, -0.11, 0, 0.22, 0.22, 0.2, '#fff6b0'],
  ], glowMat);
  star.position.y = 3.05;
  g.add(star);
  g.userData.height = 3.4;
  g.userData.update = (t) => {
    star.rotation.y = t * 2;
    star.position.y = 3.05 + Math.sin(t * 2.2) * 0.08;
  };
  return g;
}

function lighthouse() {
  const g = new THREE.Group();
  const boxes = [
    [0, 0, 0, 1.4, 0.25, 1.3, '#7d7d8a'],
    [0.45, 0, 0.4, 0.5, 0.38, 0.5, '#6c6c7a'],
    [-0.5, 0, -0.35, 0.45, 0.32, 0.45, '#6c6c7a'],
  ];
  const widths = [0.72, 0.68, 0.64, 0.6, 0.56];
  widths.forEach((w, i) => boxes.push([0, 0.25 + i * 0.32, 0, w, 0.32, w, i % 2 ? '#f8f4ee' : '#e8443a']));
  boxes.push(
    [0, 1.85, 0, 0.82, 0.08, 0.82, '#3a3a48'],
    [0, 2.29, 0, 0.58, 0.14, 0.58, '#e8443a'],
    [0, 2.43, 0, 0.32, 0.14, 0.32, '#e8443a'],
    [0, 2.57, 0, 0.08, 0.15, 0.08, '#3a3a48'],
    [0, 0.25, 0.3, 0.22, 0.36, 0.04, '#3a2210'],
    // mailbox — this is the Contact level after all
    [0.62, 0.25, 0.55, 0.06, 0.32, 0.06, '#6b4a2a'],
    [0.62, 0.57, 0.55, 0.22, 0.18, 0.3, '#3b6fd8'],
    [0.745, 0.6, 0.6, 0.03, 0.2, 0.05, '#e8443a'],
  );
  g.add(voxelMesh(boxes));
  g.add(voxelMesh([[0, 1.93, 0, 0.44, 0.36, 0.44, '#fff3a0']], glowMat));

  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.35, depthWrite: false });
  const beam = new THREE.Group();
  const ray = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18), beamMat);
  ray.position.x = 1.3;
  beam.add(ray);
  beam.position.y = 2.11;
  g.add(beam);
  g.userData.height = 2.9;
  g.userData.update = (t) => { beam.rotation.y = t * 1.6; };
  return g;
}

export const LANDMARKS = { cottage, castle, peak, wizardTower, lighthouse };

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export function buildProp(kind, rng) {
  switch (kind) {
    case 'pine': {
      const s = 0.8 + rng() * 0.4;
      const m = voxelMesh([
        [0, 0, 0, 0.14, 0.25, 0.14, '#7a4a22'],
        [0, 0.2, 0, 0.56, 0.24, 0.56, '#2e8b3e'],
        [0, 0.44, 0, 0.42, 0.24, 0.42, '#34a048'],
        [0, 0.68, 0, 0.26, 0.24, 0.26, '#3cb853'],
      ]);
      m.scale.setScalar(s);
      return m;
    }
    case 'tree': {
      const s = 0.8 + rng() * 0.4;
      const m = voxelMesh([
        [0, 0, 0, 0.16, 0.35, 0.16, '#8a5a2b'],
        [0, 0.3, 0, 0.6, 0.42, 0.6, '#3fae4a'],
        [0, 0.72, 0, 0.38, 0.24, 0.38, '#4cc457'],
        [0.18, 0.5, 0.31, 0.08, 0.08, 0.02, '#e8443a'],
        [-0.2, 0.42, 0.31, 0.08, 0.08, 0.02, '#e8443a'],
      ]);
      m.scale.setScalar(s);
      return m;
    }
    case 'rock':
      return voxelMesh([
        [0, 0, 0, 0.5, 0.22, 0.4, '#77778a'],
        [0.08, 0.22, 0, 0.3, 0.16, 0.26, '#8a8a9e'],
      ]);
    case 'flower': {
      const colors = ['#ff6fae', '#ffd93b', '#ffffff', '#ff8a3d'];
      const c = colors[Math.floor(rng() * colors.length)];
      const boxes = [];
      for (let k = 0; k < 3; k++) {
        const x = (rng() - 0.5) * 0.5, z = (rng() - 0.5) * 0.5;
        boxes.push([x, 0, z, 0.04, 0.14, 0.04, '#2e8b3e'], [x, 0.14, z, 0.1, 0.1, 0.1, c]);
      }
      return voxelMesh(boxes);
    }
    default:
      return new THREE.Group();
  }
}

const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x9aa6d6 });

export function buildCloud(rng) {
  // flat bottom slab + puffy bumps on top, classic pixel cloud
  const n = 3 + Math.floor(rng() * 3);
  const len = n * 0.55;
  const boxes = [[0, 0, 0, len + 0.4, 0.28, 0.9, '#dfe8ff']];
  for (let k = 0; k < n; k++) {
    const s = 0.5 + rng() * 0.35;
    boxes.push([(k - (n - 1) / 2) * 0.55, 0.2, (rng() - 0.5) * 0.2, s, s * 0.8, s, '#ffffff']);
  }
  return voxelMesh(boxes, cloudMat);
}

export function buildArrow() {
  const m = voxelMesh([
    [0, 0.45, 0, 0.2, 0.42, 0.2, '#ffd93b'],
    [0, 0.3, 0, 0.62, 0.15, 0.2, '#ffd93b'],
    [0, 0.15, 0, 0.42, 0.15, 0.2, '#ffc21a'],
    [0, 0.0, 0, 0.2, 0.15, 0.2, '#ffb000'],
  ], glowMat);
  return m;
}
