import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DEFS } from '../src/wdefs.js';
import { buildWeaponModel, applyChannels } from '../src/gunbuild.js';

const qs = new URLSearchParams(location.search);
const NAMES = (qs.get('n') || Object.keys(DEFS).join(',')).split(',');
const KS = (qs.get('k') || '').split(',').filter(Boolean).map((s) => s.split(':'));
const W = 1100, H = 420, PX = 1000; // PX = pixels por metro na vista (ajustada)
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8396a8);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.DirectionalLight(0xffffff, 1.4).translateX(2).translateY(3).translateZ(2));
const L = new GLTFLoader();
const load = (u) => new Promise((r, j) => L.load(u, r, undefined, j));
const out = document.createElement('canvas'); out.width = W; out.height = H;
const g2 = out.getContext('2d');
const shots = {};
for (const n of NAMES) {
  const def = DEFS[n];
  const file = def.file === 'pistol' ? '/assets/pistol.glb' : '/assets/weapons/' + def.file + '.glb';
  const gl = await load(file);
  const model = buildWeaponModel(gl, def);
  const k = {}; for (const [a, b] of KS) k[a] = +b;
  applyChannels(model, k);
  scene.add(model.group);
  const box = new THREE.Box3().setFromObject(model.group);
  const sz = box.getSize(new THREE.Vector3());
  // vistas: lateral (de +X, cano para a direita) e topo (de +Y, cano para a direita)
  const views = [
    ['side', new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), (v) => -v.z, (v) => v.y, 'z', 'y'],
    ['top', new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), (v) => -v.z, (v) => -v.x, 'z', 'x'],
  ];
  for (const [vn, dir, up, hx, vy, la, lb] of views) {
    const c = box.getCenter(new THREE.Vector3());
    const wd = vn === 'side' ? sz.z : sz.z, ht = vn === 'side' ? sz.y : sz.x;
    const ppm = Math.min((W * 0.92) / wd, (H * 0.9) / Math.max(ht, 0.05));
    const cam = new THREE.OrthographicCamera(-W / 2 / ppm, W / 2 / ppm, H / 2 / ppm, -H / 2 / ppm, -10, 10);
    cam.up.copy(up); cam.position.copy(c).addScaledVector(dir, 3); cam.lookAt(c);
    renderer.render(scene, cam);
    g2.drawImage(renderer.domElement, 0, 0);
    // grade a cada 5 cm (unidades em espaco-arma, rotulos em cm)
    const sx = (v) => W / 2 + (hx(v) - hx(c)) * ppm, sy = (v) => H / 2 - (vy(v) - vy(c)) * ppm;
    g2.font = '11px monospace'; g2.lineWidth = 1;
    const step = 0.05;
    const hv = (t) => { const v = new THREE.Vector3(); return v; };
    // eixo horizontal (z): linhas verticais
    const zmin = Math.floor((c.z - W / 2 / ppm) / step) * step, zmax = c.z + W / 2 / ppm;
    for (let z = zmin; z <= zmax; z += step) {
      const x = W / 2 + (-(z) - (-c.z)) * ppm;
      g2.strokeStyle = Math.abs(z) < 1e-6 ? 'rgba(255,255,0,0.9)' : 'rgba(255,255,255,0.28)';
      g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, H); g2.stroke();
      g2.fillStyle = '#fff'; g2.fillText(String(Math.round(z * 100)), x + 2, 10);
    }
    const key = vn === 'side' ? 'y' : 'x';
    const cv = vn === 'side' ? c.y : c.x;
    const sign = vn === 'side' ? 1 : -1;
    const vmin = Math.floor((cv - (H / 2 / ppm)) / step) * step, vmax = cv + H / 2 / ppm;
    for (let v = vmin; v <= vmax; v += step) {
      const y = H / 2 - sign * (v - cv) * ppm;
      g2.strokeStyle = Math.abs(v) < 1e-6 ? 'rgba(255,255,0,0.9)' : 'rgba(255,255,255,0.28)';
      g2.beginPath(); g2.moveTo(0, y); g2.lineTo(W, y); g2.stroke();
      g2.fillStyle = '#fff'; g2.fillText(String(Math.round(v * 100)), 2, y - 2);
    }
    g2.fillStyle = '#fff'; g2.font = '13px monospace';
    g2.fillText(`${n} ${vn}  (cm, espaco-arma; horizontal=z, ${vn === 'side' ? 'vertical=y' : 'vertical=x'}; cano para a direita)  k=${JSON.stringify(k)}`, 8, H - 8);
    shots[`${n}_${vn}`] = out.toDataURL('image/png');
  }
  scene.remove(model.group);
}
window.__shots = shots; window.__ready = true;
