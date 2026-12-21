import * as THREE from 'three';
import { V3, rand } from './util.js';

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noise(g, w, h, n, a, light = false) {
  for (let i = 0; i < n; i++) {
    const v = light ? 200 + Math.random() * 55 : Math.random() * 90;
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

export function buildWorld(scene) {
  const pick = [];       // meshes que recebem tiro
  const colliders = [];  // AABB no plano XZ
  const plates = [];     // placas de aco balancantes

  // ---- ceu
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 hor = vec3(0.80,0.86,0.92); vec3 top = vec3(0.28,0.50,0.82);
      vec3 c = mix(hor, top, pow(clamp(h,0.0,1.0),0.55)); c = mix(vec3(0.62,0.66,0.66), c, smoothstep(-0.08,0.04,h)); gl_FragColor = vec4(c,1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);
  scene.fog = new THREE.Fog(0xc9d6df, 45, 190);

  // ---- materiais
  const concrete = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8d88'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 0.35); noise(g, w, h, 3000, 0.25, true);
    g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  }, [70, 70]);
  const matGround = new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.95, metalness: 0 });
  const wallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a9a69d'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 0.3); noise(g, w, h, 2000, 0.2, true); }, [6, 1]);
  const matWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const woodTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a07a45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(60,35,10,${0.15 + Math.random() * 0.2})`; g.fillRect(0, i * 43, w, 3); }
    noise(g, w, h, 4000, 0.3); g.strokeStyle = '#5a3d1a'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
  });
  const matWood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const matDirt = new THREE.MeshStandardMaterial({ color: 0x6d5d45, roughness: 1 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0xb02a22, roughness: 0.5, metalness: 0.6 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.7, metalness: 0.4 });
  const matLane = new THREE.MeshBasicMaterial({ color: 0xe8e2c8 });

  // ---- chao
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), matGround);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.kind = 'ground';
  scene.add(ground); pick.push(ground);

  function box(w, h, d, x, y, z, mat, kind = 'concrete', solid = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true; m.receiveShadow = true; m.userData.kind = kind;
    scene.add(m); pick.push(m);
    if (solid) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: y + h });
    return m;
  }

  // ---- arena
  box(34, 3.2, 0.6, 0, 0, 17, matWall);           // atras do jogador
  box(0.6, 3.2, 125, -17, 0, -45, matWall);       // laterais
  box(0.6, 3.2, 125, 17, 0, -45, matWall);
  box(34, 7, 8, 0, 0, -111, matDirt, 'dirt');     // barranco no fundo
  // faixas das raias
  for (const x of [-8, -2.7, 2.7, 8]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 120), matLane);
    l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, -43); scene.add(l);
  }
  // linha de tiro
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.25), matLane);
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.012, 8); scene.add(fl);

  // ---- alvos de papel
  const paperTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#e9e4d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#23272b';
    g.beginPath(); g.arc(128, 90, 48, 0, 7); g.fill();
    g.beginPath(); g.moveTo(70, 150); g.lineTo(186, 150); g.lineTo(220, 470); g.lineTo(36, 470); g.closePath(); g.fill();
    g.strokeStyle = '#8c8c86'; g.lineWidth = 3;
    for (const r of [28, 70, 112]) { g.beginPath(); g.arc(128, 300, r, 0, 7); g.stroke(); }
    noise(g, w, h, 1500, 0.15);
  });
  const matPaper = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9, side: THREE.DoubleSide });
  function paperTarget(x, z) {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.1), matPaper);
    p.position.y = 1.25; p.castShadow = true; p.userData.kind = 'paper';
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.05), matWood);
    post.position.set(0, 0.9, -0.05); post.castShadow = true; post.userData.kind = 'wood';
    g.add(p, post); g.position.set(x, 0, z); scene.add(g); pick.push(p, post);
  }
  for (const [x, z] of [[-8, -8], [-2.7, -12], [2.7, -12], [8, -8], [-8, -22], [-2.7, -26], [2.7, -26], [8, -22], [-5, -40], [5, -40]]) paperTarget(x, z);

  // ---- placas de aco (balancam ao acertar)
  function plate(x, z, r) {
    const g = new THREE.Group(); g.position.set(x, 2.4, z);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), matDark); bar.castShadow = true; g.add(bar);
    const pv = new THREE.Group(); g.add(pv);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.035, 28), matSteel);
    d.rotation.x = Math.PI / 2; d.position.y = -0.7; d.castShadow = true; d.userData.kind = 'steel';
    pv.add(d); pick.push(d);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), matDark); post.position.set(0, -1.2, -0.1); post.castShadow = true; g.add(post);
    scene.add(g);
    const o = { pivot: pv, mesh: d, a: 0, v: 0 }; d.userData.plate = o; plates.push(o);
  }
  for (const [x, z, r] of [[-4, -18, 0.2], [0, -18, 0.2], [4, -18, 0.2], [-10, -32, 0.25], [10, -32, 0.25], [0, -50, 0.3], [-6, -60, 0.3], [6, -60, 0.3]]) plate(x, z, r);

  // ---- cobertura / caixotes / barreiras
  box(1, 1, 1, -5, 0, 1, matWood, 'wood'); box(1, 1, 1, -4, 0, 1, matWood, 'wood'); box(1, 1, 1, -4.5, 1, 1, matWood, 'wood');
  box(1.2, 1.2, 1.2, 6, 0, -2, matWood, 'wood'); box(1.2, 1.2, 1.2, 7.3, 0, -2.2, matWood, 'wood');
  box(2.4, 1.0, 0.5, 0, 0, -4, matWall); box(2.4, 1.0, 0.5, -9, 0, -15, matWall); box(2.4, 1.0, 0.5, 9, 0, -15, matWall);
  box(0.6, 2.0, 0.6, 0, 0, -28, matDark, 'steel');

  // placas de distancia
  for (const [z, label] of [[-8, '8m'], [-18, '18m'], [-32, '32m'], [-60, '60m']]) {
    const t = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#d8b400'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.fillText(label, w / 2, 96); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
    s.position.set(-14, 1.4, z); s.rotation.y = Math.PI / 2; scene.add(s);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), matDark); p.position.set(-14.05, 0.7, z); scene.add(p);
  }

  // ---- luzes
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.8);
  sun.position.set(-18, 32, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 100;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xbcd4ee, 0x6b6552, 0.9));

  return { pick, colliders, plates, sun, sunDir: sun.position.clone().normalize() };
}

/* ------------------------- efeitos de impacto ------------------------- */
export class ImpactFx {
  constructor(scene) {
    this.scene = scene;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    gr.addColorStop(0, 'rgba(10,10,10,1)'); gr.addColorStop(0.45, 'rgba(15,15,15,0.95)'); gr.addColorStop(0.62, 'rgba(120,120,115,0.5)'); gr.addColorStop(1, 'rgba(120,120,115,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.holeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.holeGeo = new THREE.PlaneGeometry(0.075, 0.075);
    this.holes = []; this.maxHoles = 80;
    // particulas (poeira / faiscas)
    const c2 = document.createElement('canvas'); c2.width = c2.height = 32;
    const g2 = c2.getContext('2d'); const gr2 = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr2.addColorStop(0, 'rgba(255,255,255,1)'); gr2.addColorStop(1, 'rgba(255,255,255,0)');
    g2.fillStyle = gr2; g2.fillRect(0, 0, 32, 32);
    this.partTex = new THREE.CanvasTexture(c2);
    this.parts = [];
  }

  hit(point, normal, kind) {
    if (kind !== 'steel' || true) {
      const m = new THREE.Mesh(this.holeGeo, this.holeMat);
      m.position.copy(point).addScaledVector(normal, 0.004);
      m.lookAt(point.clone().add(normal));
      m.rotation.z = Math.random() * 6;
      if (kind === 'steel') m.scale.setScalar(0.8);
      this.scene.add(m); this.holes.push(m);
      if (this.holes.length > this.maxHoles) { const o = this.holes.shift(); this.scene.remove(o); }
    }
    const spark = kind === 'steel';
    const n = spark ? 7 : 6;
    const col = spark ? 0xffd27a : (kind === 'wood' ? 0xb08a58 : (kind === 'dirt' ? 0x80684a : 0xc9c5ba));
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.partTex, color: col, transparent: true, depthWrite: false, blending: spark ? THREE.AdditiveBlending : THREE.NormalBlending }));
      s.position.copy(point).addScaledVector(normal, 0.02);
      const sz = spark ? 0.03 : 0.09;
      s.scale.setScalar(sz);
      const v = normal.clone().multiplyScalar(spark ? rand(1, 3) : rand(0.4, 1.2)).add(V3(rand(-1, 1), rand(-0.3, 1.2), rand(-1, 1)).multiplyScalar(spark ? 2 : 0.7));
      this.scene.add(s);
      this.parts.push({ s, v, life: 0, max: spark ? rand(0.15, 0.35) : rand(0.5, 0.9), spark, sz });
    }
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life += dt;
      const k = p.life / p.max;
      if (k >= 1) { this.scene.remove(p.s); p.s.material.dispose(); this.parts.splice(i, 1); continue; }
      p.s.position.addScaledVector(p.v, dt);
      p.v.y -= (p.spark ? 9 : -0.3) * dt; p.v.multiplyScalar(1 - (p.spark ? 1 : 2.2) * dt);
      p.s.material.opacity = (p.spark ? 1 - k : 0.55 * (1 - k));
      if (!p.spark) p.s.scale.setScalar(p.sz * (1 + k * 2.5));
    }
  }
}
