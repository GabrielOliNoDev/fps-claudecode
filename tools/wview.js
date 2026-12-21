import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { extractRest } from '../src/wextract.js';
const NAMES = (new URLSearchParams(location.search).get('n') || 'deagle,colt,m4a1,winchester,carcano,m14,scar,mp5sd,l118a1').split(',');
const W = 1000, H = 360;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8396a8);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const L = new GLTFLoader();
const load = (u) => new Promise((r, j) => L.load(u, r, undefined, j));
const shots = {}, info = {};
const PAL = ['#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#bcf60c', '#fabebe', '#008080', '#e6beff', '#9a6324', '#fffac8', '#800000', '#aaffc3'];
for (const n of NAMES) {
  const g = await load('/assets/weapons/' + n + '.glb');
  const R = extractRest(g);
  const boneNames = Object.keys(R.bones);
  const colorOf = (b) => PAL[boneNames.indexOf(b) % PAL.length];
  const grpReal = new THREE.Group(), grpBone = new THREE.Group();
  const box = new THREE.Box3(); const perBone = {};
  for (const b of R.buckets) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3));
    grpReal.add(new THREE.Mesh(geo, b.mat));
    grpBone.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colorOf(b.bone), roughness: 0.6, metalness: 0.1 })));
    geo.computeBoundingBox(); box.union(geo.boundingBox);
    (perBone[b.bone] ||= new THREE.Box3()).union(geo.boundingBox);
  }
  const f2 = (v) => +v.toFixed(3);
  info[n] = {
    box: [box.min, box.max].map((v) => v.toArray().map(f2)),
    bones: Object.fromEntries(boneNames.map((k) => [k, { pos: R.bones[k].toArray().map(f2), color: colorOf(k), box: perBone[k] ? [perBone[k].min, perBone[k].max].map((v) => v.toArray().map(f2)) : null }])),
  };
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const views = [['side', [0, 0, 1], [0, 1, 0], s.x, s.y], ['top', [0, 1, 0], [0, 0, -1], s.x, s.z], ['end', [1, 0, 0], [0, 1, 0], s.z, s.y]];
  const light = new THREE.DirectionalLight(0xffffff, 1.2); light.position.set(1, 2, 3); scene.add(light);
  for (const [vn, dir, up, w, h] of views) {
    const k = Math.max(w / (W * 0.9), h / (H * 0.9));
    const cam = new THREE.OrthographicCamera(-W * k / 2, W * k / 2, H * k / 2, -H * k / 2, -1000, 1000);
    cam.position.copy(c).addScaledVector(new THREE.Vector3(...dir), 100); cam.up.set(...up); cam.lookAt(c);
    for (const [tag, grp] of [['', grpReal], ['b', grpBone]]) {
      scene.add(grp); renderer.render(scene, cam); shots[n + '_' + vn + tag] = renderer.domElement.toDataURL('image/png'); scene.remove(grp);
    }
  }
  scene.remove(light);
}
window.__info = info; window.__shots = shots; window.__ready = true;
