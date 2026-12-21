import * as THREE from 'three';
import { V3, deg } from './util.js';
import { extractRest } from './wextract.js';

/**
 * Constroi o modelo de uma arma a partir do GLB riggado (pesos rigidos) e da
 * definicao (wdefs.js). O resultado fica em "espaco-arma": metros, origem no
 * ponto de mira ("eye"), cano apontando para -Z, topo +Y, lado direito +X.
 *
 * Eixos do modelo (x cano, y topo, z direita) -> arma:  (x,y,z) -> (z, y, -x)
 */
export const m2w = (x, y, z) => V3(z, y, -x);

const WOOD = { color: 0x6b4426, metalness: 0.0, roughness: 0.62 };

function finishMaterial(m) {
  const c = m.color;
  const lum = (c.r + c.g + c.b) / 3;
  const warm = c.r > c.b * 1.35 && lum > 0.01;
  if (warm) { m.metalness = 0.0; m.roughness = 0.62; if (lum < 0.06) c.multiplyScalar(2.2); }
  else if (lum > 0.9) { m.color.setHex(0x70492a); m.metalness = 0; m.roughness = 0.62; } // branco = madeira
  else { m.metalness = 0.72; m.roughness = 0.42; if (lum < 0.03) c.multiplyScalar(1.6); }
  m.emissive?.setHex(0x000000);
}

export function buildWeaponModel(gltf, def) {
  const M = def.model;
  const s = M.scale;
  const e = M.eye;
  const toW = (x, y, z) => V3((z - e[2]) * s, (y - e[1]) * s, -(x - e[0]) * s);
  const R = extractRest(gltf);

  const boneToPart = {};
  for (const [pn, pd] of Object.entries(M.parts)) for (const b of pd.bones) boneToPart[b] = pn;

  const group = new THREE.Group();
  group.name = def.id;
  const parts = {}, pivots = {}, local = {};
  const frame = new THREE.Group(); frame.name = 'frame';
  parts.frame = frame; pivots.frame = V3(); group.add(frame);
  const order = Object.keys(M.parts);
  for (const pn of order) {
    const pd = M.parts[pn];
    let pv;
    if (Array.isArray(pd.pivot)) pv = toW(...pd.pivot);
    else pv = toW(...R.bones[pd.pivot || pd.bones[0]].toArray());
    pivots[pn] = pv;
    parts[pn] = new THREE.Group(); parts[pn].name = pn;
  }
  for (const pn of order) {
    const par = M.parts[pn].parent;
    if (par) { parts[par].add(parts[pn]); parts[pn].position.copy(pivots[pn]).sub(pivots[par]); local[pn] = parts[pn].position.clone(); }
    else { group.add(parts[pn]); parts[pn].position.copy(pivots[pn]); local[pn] = parts[pn].position.clone(); }
  }

  for (const b of R.buckets) {
    const pn = boneToPart[b.bone] || 'frame';
    const pv = pivots[pn];
    const n = b.p.length / 3;
    const arr = new Float32Array(b.p.length), nor = new Float32Array(b.p.length);
    for (let i = 0; i < n; i++) {
      const w = toW(b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2]);
      arr[i * 3] = w.x - pv.x; arr[i * 3 + 1] = w.y - pv.y; arr[i * 3 + 2] = w.z - pv.z;
      nor[i * 3] = b.n[i * 3 + 2]; nor[i * 3 + 1] = b.n[i * 3 + 1]; nor[i * 3 + 2] = -b.n[i * 3];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const mat = new THREE.MeshStandardMaterial({ color: b.mat.color.clone() });
    finishMaterial(mat);
    if (M.mats) M.mats(b.mat.name, mat, pn);
    const mesh = new THREE.Mesh(geo, mat);
    parts[pn].add(mesh);
  }

  // ---- canais cinematicos
  const kin = {};
  for (const [ch, kd] of Object.entries(M.kin || {})) {
    kin[ch] = { part: kd.part };
    if (kd.t) { const a = m2w(...kd.t).normalize(); kin[ch].t = a; kin[ch].m = kd.m; }
    if (kd.r) { const a = m2w(...kd.r).normalize(); kin[ch].r = a; kin[ch].d = kd.d; }
  }
  const model = { def, group, parts, pivots, local, kin, toW, scale: s, magAxis: M.magAxis ? m2w(...M.magAxis).normalize() : V3(0, -1, 0) };
  model.anchors = {};
  for (const [k, v] of Object.entries(M.anchors || {})) model.anchors[k] = toW(...v);
  if (M.extras) M.extras(model, THREE, { toW, m2w });
  return model;
}

const _q = new THREE.Quaternion();
/** Aplica os valores dos canais (0..1, ou conforme definido) as pecas. */
export function applyChannels(model, k) {
  const acc = {};
  for (const [ch, kd] of Object.entries(model.kin)) {
    const v = k[ch] || 0;
    const a = (acc[kd.part] ||= { p: V3(), q: new THREE.Quaternion() });
    if (kd.t) a.p.addScaledVector(kd.t, kd.m * v);
    if (kd.r) a.q.premultiply(_q.setFromAxisAngle(kd.r, kd.d * deg * v));
  }
  for (const pn of Object.keys(model.parts)) {
    if (pn === 'frame') continue;
    const o = model.parts[pn], a = acc[pn];
    o.position.copy(model.local[pn]); o.quaternion.identity();
    if (a) { o.position.add(a.p); o.quaternion.copy(a.q); }
  }
}

/** Ponto de ancora (espaco-arma) transformado pelo movimento de uma peca para os canais k. */
export function partPoint(model, part, pt, k) {
  const a = { p: V3(), q: new THREE.Quaternion() };
  for (const [ch, kd] of Object.entries(model.kin)) {
    if (kd.part !== part) continue;
    const v = k[ch] || 0;
    if (kd.t) a.p.addScaledVector(kd.t, kd.m * v);
    if (kd.r) a.q.premultiply(new THREE.Quaternion().setFromAxisAngle(kd.r, kd.d * deg * v));
  }
  const pv = model.pivots[part];
  return pt.clone().sub(pv).applyQuaternion(a.q).add(pv).add(a.p);
}

/* ------------------------------------------------------------------ */
/*  Itens procedurais: cartucho, clipe en-bloc, luneta                  */
/* ------------------------------------------------------------------ */
const brass = () => new THREE.MeshStandardMaterial({ color: 0xcaa34c, metalness: 0.95, roughness: 0.3 });
const copper = () => new THREE.MeshStandardMaterial({ color: 0xb4703a, metalness: 0.9, roughness: 0.35 });
const steelM = () => new THREE.MeshStandardMaterial({ color: 0x8c9096, metalness: 0.9, roughness: 0.4 });

/** Cartucho deitado ao longo de +Z (ponta da bala para -Z), origem na base do estojo. */
export function makeCartridge({ d = 0.0112, L = 0.064, caseL = 0.0445, bulletTip = 0.55, lead = false } = {}) {
  const r = d / 2, bl = L - caseL;
  const caseP = [[0.0001, 0], [r * 0.94, 0], [r, 0.0012], [r, caseL * 0.72], [r * 0.78, caseL * 0.9], [r * 0.7, caseL], [0.0001, caseL]];
  const bulP = [[r * 0.7, 0], [r * 0.7, bl * 0.5], [r * 0.5, bl * 0.82], [r * 0.2, bl * 0.97], [0.0001, bl]];
  const g = new THREE.Group();
  const mk = (pts, y0, mat) => {
    const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y + y0)), 14);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; // lathe em +Y -> -Z (ponta para a frente)
    return m;
  };
  const c = mk(caseP, 0, brass()); g.add(c);
  const b = mk(bulP, caseL, lead ? new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.5, roughness: 0.5 }) : copper()); g.add(b);
  g.userData.len = L;
  return g;
}

/** Clipe en-bloc do Carcano: 6 cartuchos em coluna escalonada, aberto nos lados. Eixo do clipe = Y (base em -Y). */
export function makeClip() {
  const g = new THREE.Group();
  const sm = steelM();
  const rounds = [];
  const pitch = 0.0125;
  for (let i = 0; i < 6; i++) {
    const c = makeCartridge({ d: 0.0112, L: 0.076, caseL: 0.0525 });
    c.rotation.set(0, 0, 0);
    // cartucho deitado ao longo de Z; empilha em Y, escalonado em X
    c.position.set((i % 2 ? 1 : -1) * 0.0022, i * pitch, 0.038);
    g.add(c); rounds.push(c);
  }
  const H = pitch * 6 + 0.004;
  const sheet = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sm); m.position.set(x, y, z); g.add(m); };
  sheet(0.0007, H, 0.034, 0.0095, H / 2 - 0.003, 0.016);   // lateral direita
  sheet(0.0007, H, 0.034, -0.0095, H / 2 - 0.003, 0.016);  // lateral esquerda
  sheet(0.0192, H, 0.0007, 0, H / 2 - 0.003, 0.0335);     // fundo
  g.userData.rounds = rounds; g.userData.height = H;
  return g;
}

/** Luneta simples (tubo + torretas) montada num trilho; eixo ao longo de -Z (frente). */
export function makeScope(len = 0.31) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.6, roughness: 0.45 });
  const lens = new THREE.MeshStandardMaterial({ color: 0x24406a, metalness: 0.2, roughness: 0.15, emissive: 0x0a1626 });
  const tube = (r0, r1, l, z, mat = dark) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, 20), mat);
    m.rotation.x = Math.PI / 2; m.position.z = z; g.add(m); return m;
  };
  tube(0.0175, 0.0175, len * 0.78, -len * 0.39);                 // corpo
  tube(0.0245, 0.0215, len * 0.22, -len * 0.89);                 // objetiva (sino)
  tube(0.0205, 0.0205, 0.014, 0.003);                            // ocular
  tube(0.0165, 0.0165, 0.0005, -len, lens);
  tube(0.0165, 0.0165, 0.0005, 0.0105, lens);
  const turret = (x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 16), dark); m.position.set(x, y, z); g.add(m); return m; };
  turret(0, 0.0235, -len * 0.45).rotation.set(0, 0, 0);
  const t2 = turret(0.0235, 0, -len * 0.45); t2.rotation.z = Math.PI / 2;
  // aneis de montagem
  for (const z of [-len * 0.22, -len * 0.72]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 20), dark);
    ring.rotation.x = Math.PI / 2; ring.position.z = z; g.add(ring);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.03), dark);
    base.position.set(0, -0.0245, z); g.add(base);
  }
  return g;
}
