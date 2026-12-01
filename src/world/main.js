import * as THREE from 'three';
import './style.css';
import { sections } from './content.js';
import { buildPlanet, R } from './planet.js';
import { LANDMARKS, buildProp, buildCloud, buildArrow } from './voxels.js';
import { mulberry32 } from './noise.js';

// ---- tunables ---------------------------------------------------------------
const PIXEL_SIZE = 3; //                 screen px per rendered px (bigger = chunkier)
const FOCUS_TILT = THREE.MathUtils.degToRad(34); // landmark sits above the planet's center so we see it standing up
const IDLE_TILT = THREE.MathUtils.degToRad(14);
const IDLE_SPIN = 0.12; //               rad/sec when nothing is focused
const FOCUS_ZOOM = 0.84; //             camera distance multiplier when a level is hovered
const PANEL_ZOOM = 1.06; //             ...and when its panel is open (planet must fit beside it)
const LANDMARK_SCALE = 1.6;
const FOCUS_LIFT = 4.2; //             camera pans up this much when focused, so the landmark sits mid-screen
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SNAP = new URLSearchParams(location.search).has('snap'); // debug: skip easing (for screenshots)

const deg = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const latLonToDir = (lat, lon) =>
  new THREE.Vector3(Math.cos(deg(lat)) * Math.sin(deg(lon)), Math.sin(deg(lat)), Math.cos(deg(lat)) * Math.cos(deg(lon)));

// ---- renderer / scene -------------------------------------------------------
const canvas = document.getElementById('world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);

scene.add(new THREE.HemisphereLight(0xdfefff, 0x40306a, 1.5));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
sun.position.set(-25, 30, 35);
scene.add(sun);

const root = new THREE.Group(); //   slides sideways when the panel is open
const world = new THREE.Group(); //  the rotating planet + everything on it
scene.add(root);
root.add(world);

// ---- planet -----------------------------------------------------------------
const rng = mulberry32(2024);
const spots = sections.map((s) => latLonToDir(s.lat, s.lon));
const planet = buildPlanet({ spots, seed: 11 });
world.add(planet.mesh);

// Place an object on the surface: local +Y = surface normal, local +Z = "south"
// so a landmark's front faces the camera when the planet rotates it into view.
function orientOnSurface(obj, dir, radius, spin = 0) {
  const up = dir.clone().normalize();
  const south = new THREE.Vector3(0, -1, 0).addScaledVector(up, up.y);
  if (south.lengthSq() < 1e-6) south.set(0, 0, 1);
  south.normalize();
  const x = new THREE.Vector3().crossVectors(up, south);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, south));
  if (spin) obj.rotateY(spin);
  obj.position.copy(up).multiplyScalar(radius);
}

const pickables = [];
const levels = sections.map((s, i) => {
  const anchor = new THREE.Group();
  orientOnSurface(anchor, spots[i], planet.radiusAt(spots[i]));
  const build = LANDMARKS[s.landmark] ?? LANDMARKS.cottage;
  const landmark = build();
  landmark.scale.setScalar(LANDMARK_SCALE);
  anchor.add(landmark);
  landmark.traverse((o) => {
    if (o.isMesh) { o.userData.level = i; pickables.push(o); }
  });
  world.add(anchor);
  return { section: s, anchor, landmark, dir: spots[i], top: landmark.userData.height * LANDMARK_SCALE };
});

for (const d of planet.decorations) {
  const prop = buildProp(d.kind, rng);
  orientOnSurface(prop, d.dir, d.radius, rng() * Math.PI * 2);
  world.add(prop);
}

// Clouds sit on their own layer inside `world`, so they follow the planet when
// it is spun, and the layer's extra drift moves them relative to the ground.
const cloudLayer = new THREE.Group();
cloudLayer.rotation.z = deg(18);
world.add(cloudLayer);
const clouds = [];
for (let k = 0; k < 9; k++) {
  const c = buildCloud(rng);
  const dir = new THREE.Vector3(rng() - 0.5, (rng() - 0.5) * 1.1, rng() - 0.5).normalize();
  orientOnSurface(c, dir, R + 3.4 + rng() * 1.2, rng() * Math.PI);
  cloudLayer.add(c);
  clouds.push(c);
}

// Pixel stars.
function makeStars(count, size, color) {
  const pos = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let k = 0; k < count; k++) {
    v.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize().multiplyScalar(300 + rng() * 150);
    pos.set([v.x, v.y, v.z], k * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size, color, sizeAttenuation: false, transparent: true }));
}
const starsSmall = makeStars(500, 1, 0xffffff);
const starsBig = makeStars(70, 2, 0xfff1b8);
const starfield = new THREE.Group();
starfield.add(starsSmall, starsBig);
scene.add(starfield);

const arrow = buildArrow();
arrow.visible = false;

// ---- UI ---------------------------------------------------------------------
const navList = document.querySelector('#levels ul');
const bubble = document.getElementById('bubble');
const panel = document.getElementById('panel');
const panelBody = panel.querySelector('.panel-body');
const homeBtn = document.getElementById('home');

const buttons = sections.map((s, i) => {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'level';
  btn.innerHTML = `<span class="lvl">${s.level}</span><span class="name">${s.label}</span>`;
  btn.addEventListener('mouseenter', () => focusLevel(i));
  btn.addEventListener('focus', () => focusLevel(i));
  btn.addEventListener('click', () => openLevel(i));
  li.appendChild(btn);
  navList.appendChild(li);
  return btn;
});

let leaveTimer = 0;
const nav = document.getElementById('levels');
nav.addEventListener('mouseenter', () => clearTimeout(leaveTimer));
nav.addEventListener('mouseleave', () => {
  clearTimeout(leaveTimer);
  leaveTimer = setTimeout(() => { if (openIndex < 0) clearFocus(); }, 900);
});

homeBtn.addEventListener('click', () => { closePanel(); clearFocus(); });
panel.querySelector('.panel-close').addEventListener('click', () => closePanel());
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

// ---- state ------------------------------------------------------------------
const rot = { x: IDLE_TILT, y: 0.6 };
const target = { x: IDLE_TILT, y: 0.6 };
let active = -1; //       level the globe is turned to
let hovered = -1; //      level under the mouse in 3D
let openIndex = -1; //    level whose panel is open
let zoom = 1;
let lift = 0;
let baseDist = 58;
let lastInteraction = -Infinity;
let time = 0;
let intro = 0;

function focusLevel(i) {
  clearTimeout(leaveTimer);
  if (active === i) return;
  active = i;
  const s = sections[i];
  target.x = clamp(deg(s.lat) - FOCUS_TILT, -1.4, 1.4);
  target.y = rot.y + wrapPi(-deg(s.lon) - rot.y);
  levels[i].anchor.add(arrow);
  arrow.visible = true;
  buttons.forEach((b, k) => b.classList.toggle('active', k === i));
}

function clearFocus() {
  if (active < 0) return;
  active = -1;
  target.x = IDLE_TILT;
  arrow.visible = false;
  arrow.removeFromParent();
  buttons.forEach((b) => b.classList.remove('active'));
  lastInteraction = time;
}

function openLevel(i) {
  focusLevel(i);
  openIndex = i;
  panelBody.innerHTML = sections[i].html;
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('panel-open');
  buttons.forEach((b, k) => b.classList.toggle('open', k === i));
  history.replaceState(null, '', `#${sections[i].id}`);
}

function closePanel() {
  if (openIndex < 0) return;
  openIndex = -1;
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('panel-open');
  buttons.forEach((b) => b.classList.remove('open'));
  history.replaceState(null, '', location.pathname + location.search);
  if (!nav.matches(':hover')) clearFocus();
}

// Deep links: richardsworld.com/#projects opens that level.
const fromHash = sections.findIndex((s) => `#${s.id}` === location.hash);
if (fromHash >= 0) openLevel(fromHash);

// ---- pointer: drag to spin, hover/click landmarks --------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2(9, 9);
let drag = null;

canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 4) {
    drag.moved = true;
    if (openIndex < 0 && active >= 0) {
      active = -1; arrow.visible = false; arrow.removeFromParent();
      buttons.forEach((b) => b.classList.remove('active'));
    }
  }
  if (drag.moved) {
    target.y += dx * 0.006;
    target.x = clamp(target.x + dy * 0.006, -1.3, 1.3);
    drag.x = e.clientX; drag.y = e.clientY;
    lastInteraction = time;
  }
});
const endDrag = (e) => {
  if (!drag) return;
  if (!drag.moved && hovered >= 0) openLevel(hovered);
  else if (!drag.moved && openIndex >= 0) closePanel();
  drag = null;
  lastInteraction = time;
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => ndc.set(9, 9));

// ---- resize -----------------------------------------------------------------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(Math.ceil(w / PIXEL_SIZE), Math.ceil(h / PIXEL_SIZE), false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  baseDist = Math.max(58, 46 / camera.aspect);
}
addEventListener('resize', resize);
resize();

// ---- loop -------------------------------------------------------------------
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
const tmpN = new THREE.Vector3();
const easeOutBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);

// Is a level's landmark on the camera-facing side of the planet?
function isFacing(i) {
  const lv = levels[i];
  lv.anchor.getWorldPosition(tmp);
  tmpN.copy(lv.dir).applyQuaternion(world.quaternion);
  return tmpN.dot(camera.position.clone().sub(tmp).normalize()) > 0.05;
}

function updateBubble() {
  const i = hovered >= 0 ? hovered : active;
  if (i < 0 || !isFacing(i)) { bubble.classList.remove('show'); return; }
  const lv = levels[i];
  lv.anchor.localToWorld(tmp.set(0, lv.top + 1.6, 0));
  tmp.project(camera);
  bubble.textContent = `${lv.section.level} ${lv.section.label.toUpperCase()}`;
  bubble.style.transform = `translate(${((tmp.x + 1) / 2) * innerWidth}px, ${((1 - tmp.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
  bubble.classList.add('show');
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;

  // intro pop
  intro = SNAP ? 1 : Math.min(1, intro + dt * 0.9);
  root.scale.setScalar(Math.max(0.01, easeOutBack(intro)));

  // idle spin
  const idle = active < 0 && openIndex < 0 && !drag?.moved && time - lastInteraction > 1.2;
  if (idle) target.y += dt * (reduceMotion ? IDLE_SPIN * 0.25 : IDLE_SPIN);

  const k = SNAP ? 1 : 1 - Math.exp(-dt * (drag?.moved ? 16 : 4));
  rot.x += (target.x - rot.x) * k;
  rot.y += (target.y - rot.y) * k;
  world.rotation.set(rot.x, rot.y, 0);

  const zoomTarget = active < 0 ? 1 : openIndex >= 0 ? PANEL_ZOOM : FOCUS_ZOOM;
  const ez = SNAP ? 1 : 1 - Math.exp(-dt * 3);
  zoom += (zoomTarget - zoom) * ez;
  lift += ((active < 0 ? 0 : FOCUS_LIFT) - lift) * ez;
  camera.position.set(0, lift, baseDist * zoom);
  camera.lookAt(0, lift, 0);

  // When the panel is open on a wide screen, center the planet in the gap
  // between the level list and the panel.
  let shiftTarget = 0;
  if (openIndex >= 0 && innerWidth > 900) {
    const navRight = nav.getBoundingClientRect().right;
    const panelW = Math.min(440, innerWidth * 0.4);
    const gapCenter = (navRight + (innerWidth - 40 - panelW)) / 2;
    const visibleH = 2 * Math.tan(deg(camera.fov / 2)) * camera.position.z;
    shiftTarget = (gapCenter - innerWidth / 2) * (visibleH / innerHeight);
  }
  root.position.x += (shiftTarget - root.position.x) * (SNAP ? 1 : 1 - Math.exp(-dt * 4));

  cloudLayer.rotation.y += dt * 0.05;
  starfield.rotation.y = rot.y * 0.05;
  starsBig.material.opacity = 0.65 + Math.sin(time * 2.3) * 0.35;

  for (const lv of levels) lv.landmark.userData.update?.(time);
  if (arrow.visible) {
    const lv = levels[active];
    arrow.position.y = lv.top + 0.5 + Math.abs(Math.sin(time * 4)) * 0.45;
    arrow.rotation.y = time * 1.5;
  }

  // hover pick
  hovered = -1;
  if (!drag?.moved && ndc.x < 2) {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (hit && isFacing(hit.object.userData.level)) hovered = hit.object.userData.level;
  }
  canvas.style.cursor = hovered >= 0 ? 'pointer' : drag?.moved ? 'grabbing' : 'grab';
  buttons.forEach((b, i) => b.classList.toggle('hot', i === hovered));

  renderer.render(scene, camera);
  updateBubble();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('preload')));
