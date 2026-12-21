import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ARMS, PISTOL } from '../src/assets.gen.js';
import { b64ToBuf, V3, qEuler } from '../src/util.js';
import { Viewmodel, Pose } from '../src/viewmodel.js';
import * as P from '../src/poses.js';
import * as CL from '../src/clips.js';

const parse = (b) => new Promise((res, rej) => new GLTFLoader().parse(b, '', res, rej));
const [arms, gun] = await Promise.all([parse(b64ToBuf(ARMS)), parse(b64ToBuf(PISTOL))]);
const W = 960, H = 540;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x7d8fa0);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
const vm = new Viewmodel(arms, gun);
scene.add(vm.root);
vm.setLighting(V3(0.4, 0.8, 0.5).normalize(), 2.2, 1.0);
const grid = new THREE.GridHelper(2, 20, 0x000000, 0x333333); grid.position.y = -0.4; scene.add(grid);
const cam = new THREE.PerspectiveCamera(62, W / H, 0.01, 50);
const VIEWS = {
  cam: [[0, 0, 0], [0, 0, -1], 62],
  side: [[1.0, -0.15, -0.15], [0, -0.15, -0.15], 45],
  sideL: [[-1.0, -0.15, -0.15], [0, -0.15, -0.15], 45],
  top: [[0.0, 1.0, -0.2], [0, 0, -0.2], 45, [0, 0, -1]],
  q3: [[0.6, 0.15, 0.55], [0, -0.15, -0.2], 55],
  zoomR: [[0.45, 0.02, -0.02], [0.02, -0.07, -0.1], 38],
  zoomL: [[-0.45, 0.02, -0.02], [-0.02, -0.07, -0.1], 38],
  front: [[0, 0, -1.1], [0, -0.15, -0.2], 50],
  sR: [[0.9, -0.08, -0.3], [0, -0.08, -0.3], 24],
  sL: [[-0.9, -0.08, -0.3], [0, -0.08, -0.3], 24],
  tp: [[0.0, 0.8, -0.3], [0, 0, -0.3], 26, [0, 0, -1]],
  back: [[0.0, 0.1, 0.9], [0, -0.08, -0.3], 36],
};
window.D = {
  vm, P, CL,
  pose: null,
  setView(name) { const v = VIEWS[name]; cam.position.set(...v[0]); cam.up.set(...(v[3] || [0, 1, 0])); cam.lookAt(...v[1]); cam.fov = v[2]; cam.updateProjectionMatrix(); },
  render(pose, view = 'cam') { this.setView(view); vm.apply(pose, 0); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
};
window.__ready = true;
