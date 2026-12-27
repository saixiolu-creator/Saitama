import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import { buildWorld, ROAD_WIDTH, LEPAK_SPOTS } from './world.js';
import { MotoVehicle } from './vehicle.js';
import { createTraffic } from './traffic.js';
import { createControls } from './controls.js';

// Renderer dengan tone mapping ACESFilmic untuk rona ala GTA
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2d1f3a);
scene.fog = new THREE.FogExp2(0x3a2444, 0.0075);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 480);

// Post-processing: Bloom untuk lampu jalan, brek & KLCC
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.55, // strength
  0.4,  // radius
  0.82  // threshold
);
composer.addPass(renderPass);
composer.addPass(bloomPass);

// Pencahayaan
const hemi = new THREE.HemisphereLight(0xfbcfe8, 0x1e293b, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfdba74, 1.05);
sun.position.set(45, 75, 30);
sun.castShadow = true;
scene.add(sun);

// Dunia, motor & trafik
const world = buildWorld(scene);
const moto = new MotoVehicle(scene);
const traffic = createTraffic(scene);

// State permainan
const state = {
  lights: true,
  hazard: false,
  auto: false,
  rain: true,
  timeMode: 1, // Mula pada waktu Dusk seperti rujukan
  keys: {}
};

const times = [
  { label: 'Siang', clock: '13:40', bg: 0x7dd3fc, fog: 0x93c5fd, hemi: 1.35, sun: 1.45, bloom: 0.25, icon: '☀️' },
  { label: 'Dusk', clock: '18:28', bg: 0x3b2442, fog: 0x522e4f, hemi: 0.9, sun: 1.05, bloom: 0.55, icon: '🌇' },
  { label: 'Malam', clock: '21:15', bg: 0x090f1d, fog: 0x090f1d, hemi: 0.5, sun: 0.35, bloom: 0.85, icon: '🌙' }
];

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._tOut);
  window._tOut = setTimeout(() => t.classList.remove('show'), 2200);
}

function applyTime() {
  const t = times[state.timeMode];
  scene.background.setHex(t.bg);
  scene.fog.color.setHex(t.fog);
  hemi.intensity = t.hemi;
  sun.intensity = t.sun;
  bloomPass.strength = t.bloom;
  document.getElementById('time-label').textContent = t.label;
  document.getElementById('clock-label').textContent = t.clock;
  document.getElementById('btn-time').textContent = t.icon;
}

function applyWeather() {
  world.rain.visible = state.rain;
  world.roadMat.roughness = state.rain ? 0.14 : 0.72;
  world.roadMat.clearcoat = state.rain ? 1.0 : 0.1;
  document.getElementById('weather-label').textContent = state.rain ? 'Light rain' : 'Clear';
  document.getElementById('btn-rain').classList.toggle('active', state.rain);
}

let activeSpot = null;
function doLepak() {
  if (!activeSpot) return;
  moto.speed = 0;
  moto.vx = 0;
  state.auto = false;
  document.getElementById('btn-auto').classList.remove('active');
  showToast(`☕ Lepak santai di ${activeSpot.name}!`);
}

createControls(state, {
  onAudio() {
    const on = moto.toggleAudio();
    const btn = document.getElementById('btn-audio');
    btn.textContent = on ? '🔊' : '🔇';
    btn.classList.toggle('active', on);
    showToast(on ? 'Bunyi enjin & hujan dibuka' : 'Bunyi dimatikan');
  },
  onLight() {
    state.lights = !state.lights;
    document.getElementById('btn-light').classList.toggle('active', state.lights);
  },
  onHazard() {
    state.hazard = !state.hazard;
    document.getElementById('btn-hazard').classList.toggle('active', state.hazard);
  },
  onAuto() {
    state.auto = !state.auto;
    document.getElementById('btn-auto').classList.toggle('active', state.auto);
    showToast(state.auto ? 'Auto Cruise aktif' : 'Auto Cruise dimatikan');
  },
  onTime() {
    state.timeMode = (state.timeMode + 1) % 3;
    applyTime();
  },
  onRain() {
    state.rain = !state.rain;
    applyWeather();
  },
  onLepak: doLepak
});

// Minimap
const mctx = document.getElementById('minimap').getContext('2d');
function drawMinimap() {
  mctx.clearRect(0, 0, 140, 140);
  mctx.fillStyle = '#0f172a';
  mctx.fillRect(0, 0, 140, 140);
  mctx.fillStyle = '#334155';
  mctx.fillRect(58, 0, 24, 140);
  mctx.strokeStyle = '#facc15';
  mctx.setLineDash([4, 4]);
  mctx.beginPath(); mctx.moveTo(70, 0); mctx.lineTo(70, 140); mctx.stroke();
  mctx.setLineDash([]);

  LEPAK_SPOTS.forEach(s => {
    const my = 80 + (s.z - moto.z) * 0.25;
    if (my > -10 && my < 150) {
      mctx.fillStyle = '#34d399';
      mctx.beginPath(); mctx.arc(70 + s.x * 1.6, my, 4.5, 0, Math.PI * 2); mctx.fill();
    }
  });

  mctx.fillStyle = '#38bdf8';
  mctx.beginPath(); mctx.arc(70 + moto.x * 1.6, 80, 5.5, 0, Math.PI * 2); mctx.fill();
  mctx.fillStyle = '#f8fafc';
  mctx.font = 'bold 10px system-ui';
  mctx.textAlign = 'center';
  mctx.fillText('N', 70, 14);
}

const lepakBtn = document.getElementById('lepak-btn');
let last = performance.now();
let fpsFrames = 0, fpsTime = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 0.5) {
    document.getElementById('fps-label').textContent = Math.round(fpsFrames / fpsTime) + ' FPS';
    fpsFrames = 0; fpsTime = 0;
  }

  moto.update(dt, state, ROAD_WIDTH);
  if (moto.z < -760) {
    moto.z = 20;
    world.klcc.position.z = -340;
  }

  traffic.update(dt, moto.z);

  // Kamera dengan FOV dinamik ikut kelajuan
  const targetFov = 60 + (moto.speed / moto.maxSpeed) * 10;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.08);
  camera.updateProjectionMatrix();
  camera.position.lerp(new THREE.Vector3(moto.x * 0.85, 3.05, moto.z + 6.3), 0.1);
  camera.lookAt(moto.x * 0.72, 1.35, moto.z - 12);

  // Hujan ikut motor
  if (state.rain) {
    const pos = world.rainGeo.attributes.position.array;
    for (let i = 0; i < world.rainCount; i++) {
      pos[i * 3 + 1] -= 34 * dt;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 32;
    }
    world.rainGeo.attributes.position.needsUpdate = true;
    world.rain.position.set(moto.x, 0, moto.z - 10);
  }

  // Semak zon lepak
  activeSpot = LEPAK_SPOTS.find(s => Math.hypot(moto.x - s.x, moto.z - s.z) < 8.5) || null;
  lepakBtn.style.display = activeSpot ? 'block' : 'none';
  if (activeSpot) lepakBtn.textContent = `☕ Lepak: ${activeSpot.name} (E)`;

  // HUD
  const kmh = Math.round(moto.speed * 3.2);
  document.getElementById('speed-val').textContent = kmh;
  const gear = kmh < 2 ? 'N' : kmh < 26 ? '1' : kmh < 52 ? '2' : kmh < 80 ? '3' : kmh < 105 ? '4' : '5';
  document.getElementById('gear-val').textContent = gear;
  document.getElementById('dist-label').textContent = Math.max(0, ((-760 - moto.z) * -0.002)).toFixed(1) + ' km';

  drawMinimap();
  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

applyTime();
applyWeather();
showToast('Tekan 🔇 / M untuk bunyi enjin & hujan!');
requestAnimationFrame(animate);
