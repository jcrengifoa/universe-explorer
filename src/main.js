import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildUniverse } from './scene.js';
import { UniverseControls } from './controls.js';
import { setupInteraction } from './interaction.js';
import { createLabelLayer } from './labels.js';
import { initUI, settings, showInfo, hideInfo, hideIntro } from './ui.js';
import { Tour } from './tour.js';
import { BODY_DATA, PLANET_ORDER, SPECIAL_FOCUS } from './data.js';

const canvas = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020309);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 6000);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.9, 0.7, 0.35);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const universe = buildUniverse(scene);
const controls = new UniverseControls(camera, renderer.domElement);

const refs = new Map();
refs.set('sun', universe.sunMesh);
for (const k of PLANET_ORDER) refs.set(k, universe.planets.get(k).mesh);
for (const [k, anchor] of universe.anchors) refs.set(k, anchor);

const labels = createLabelLayer();

function focus(key) {
  if (!key || key === 'free') {
    controls.reset();
    return;
  }
  if (BODY_DATA[key]) {
    const cam = Math.max(5, BODY_DATA[key].radius * 7 + 2);
    controls.flyToMesh(refs.get(key), cam);
  } else if (SPECIAL_FOCUS[key]) {
    const sf = SPECIAL_FOCUS[key];
    controls.flyToMesh(refs.get(sf.anchorKey), sf.radius);
  }
}

const tour = new Tour({
  controls,
  refs,
  onStop: () => {
    journeyActive = false;
    document.getElementById('btn-journey').textContent = '▶ Start guided journey';
  },
});

let journeyActive = false;
function toggleJourney() {
  journeyActive = !journeyActive;
  document.getElementById('btn-journey').textContent = journeyActive ? '■ End journey' : '▶ Start guided journey';
  if (journeyActive) tour.start();
  else tour.stop();
}

initUI({
  onFocus: focus,
  onJourney: toggleJourney,
  onReset: () => controls.reset(),
});

setupInteraction({
  renderer,
  camera,
  controls,
  interactive: universe.interactive,
  onHover: k => (k ? showInfo(k) : hideInfo()),
  onFocus: focus,
});

document.getElementById('btn-explore').addEventListener('click', hideIntro);
document.getElementById('btn-guide').addEventListener('click', () => {
  hideIntro();
  if (!journeyActive) toggleJourney();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloom.resolution.set(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  controls.update(dt);
  universe.update(dt, settings.speed);
  tour.update(dt);

  universe.starfield.visible = settings.starfield;
  universe.galaxyGroup.visible = settings.galaxy;
  universe.nebulaGroup.visible = settings.nebula;
  for (const l of universe.orbitLines) l.visible = settings.orbits;
  for (const p of universe.starfield.children) {
    p.material.opacity = 0.9 * settings.starBrightness;
  }

  bloom.enabled = settings.bloom;
  bloom.strength = settings.bloomStrength;

  labels.update(camera, refs, controls.radius, settings.labels);

  composer.render();
}

animate();
