import * as THREE from 'three';
import { V3, setWorldMatrix } from './util.js';
import { ArmRig } from './rig.js';
import { applyChannels, makeCartridge, makeClip, makeScope } from './gunbuild.js';

export function newHand(sp = 'w') {
  return { sp, p: V3(), q: new THREE.Quaternion(), f: { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 } };
}

export class Pose {
  constructor() {
    this.w = { p: V3(), q: new THREE.Quaternion() };
    this.wVis = true;
    this.R = newHand('w');
    this.L = newHand('w');
    this.k = {};              // canais cinematicos da arma (slide, bolt, hammer...)
    this.magOut = 0;          // metros ao longo do eixo do carregador
    this.magMode = 'gun';     // gun | hand | hidden
    this.magTilt = 0;         // graus
    this.item = 'none';       // none | cart | clip  (na mao itemHand)
    this.itemHand = 'L';
  }
  clone() { return new Pose().copy(this); }
  copy(o) {
    this.w.p.copy(o.w.p); this.w.q.copy(o.w.q); this.wVis = o.wVis;
    for (const s of ['R', 'L']) {
      const a = this[s], b = o[s];
      a.sp = b.sp; a.p.copy(b.p); a.q.copy(b.q); Object.assign(a.f, b.f);
    }
    this.k = { ...o.k };
    this.magOut = o.magOut; this.magMode = o.magMode; this.magTilt = o.magTilt;
    this.item = o.item; this.itemHand = o.itemHand;
    return this;
  }
}

const POLE = { L: V3(-0.55, -0.7, 0.5), R: V3(0.55, -0.7, 0.5) };
// base da mao (X=polegar, Y=palma, Z=dedos) <- eixos do espaco-arma (x dir, y cima, z tras)
const MAG_ROT = new THREE.Matrix4().makeBasis(V3(0, 1, 0), V3(1, 0, 0), V3(0, 0, -1));
const HOLD_PT = V3(0, 0.035, 0.075);
// itens segurados (cartucho / clipe) relativos ao frame da mao
const ITEM_M = {
  cart: new THREE.Matrix4().compose(V3(0, 0.026, 0.07), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -Math.PI / 2), V3(1, 1, 1)),
  clip: new THREE.Matrix4().compose(V3(0.0, 0.04, 0.085), new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -Math.PI / 2), V3(1, 1, 1)),
};

export class Viewmodel {
  constructor(armsGltf) {
    this.root = new THREE.Group();
    this.rig = new ArmRig(armsGltf);
    this.rig.group.position.set(0, -0.255, -0.36);
    this.rig.refreshTransform();
    this.root.add(this.rig.group);

    this.weapon = new THREE.Group();
    this.root.add(this.weapon);
    this.model = null;
    this.handView = { L: { p: V3(), q: new THREE.Quaternion() }, R: { p: V3(), q: new THREE.Quaternion() } };
    this.lastReach = { L: 0, R: 0 };

    this.sun = new THREE.DirectionalLight(0xfff1dd, 2.4);
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x3a3128, 0.9);
    this.muzzleLight = new THREE.PointLight(0xffb060, 0, 1.6, 2);
    this.root.add(this.hemi, this.sun, this.sun.target, this.muzzleLight);

    this.flash = this._makeFlash();
    this.weapon.add(this.flash);
    this.flashT = 0; this.flashScale = 1;

    this.items = { cart: makeCartridge(), clip: makeClip() };
    for (const k in this.items) { this.items[k].visible = false; this.root.add(this.items[k]); }
    this.cur = new THREE.Group(); this.weapon.add(this.cur);
  }

  /** Troca o modelo da arma (objeto de buildWeaponModel). */
  setModel(model) {
    if (this.model) this.cur.remove(this.model.group);
    this.model = model;
    this.cur.add(model.group);
    const d = model.def;
    this.mag = model.parts.mag || null;
    this.flash.position.copy(model.anchors.muzzle || V3(0, 0, -0.3));
    this.flashScale = d.stats.flash ?? 1;
    // item de cartucho com o calibre certo
    const cal = d.cart || {};
    this.items.cart.removeFromParent();
    this.items.cart = makeCartridge(cal); this.items.cart.visible = false; this.root.add(this.items.cart);
    // pegada do carregador: mapeia o ponto de seguranca do pente para HOLD_PT no frame da mao
    this.magHold = null;
    if (this.mag) {
      const box = new THREE.Box3();
      this.mag.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
      box.translate(model.pivots.mag);
      const hp = V3((box.min.x + box.max.x) / 2, box.max.y - Math.min(0.06, (box.max.y - box.min.y) * 0.4), (box.min.z + box.max.z) / 2);
      const hl = hp.clone().sub(model.pivots.mag);
      const t = HOLD_PT.clone().sub(hl.applyMatrix4(new THREE.Matrix4().extractRotation(MAG_ROT)));
      this.magHold = MAG_ROT.clone().setPosition(t);
      model.magBox = box;
      model.anchors.magTop = V3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
      model.magLen = box.max.y - box.min.y;
    }
    for (const n in model.parts) model.parts[n].visible = true;
  }

  _makeFlash() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,240,1)');
    grd.addColorStop(0.25, 'rgba(255,214,130,0.95)');
    grd.addColorStop(0.6, 'rgba(255,140,40,0.35)');
    grd.addColorStop(1, 'rgba(255,100,20,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    g.translate(64, 64);
    g.fillStyle = 'rgba(255,230,170,0.9)';
    for (let i = 0; i < 6; i++) {
      g.rotate((Math.PI * 2) / 6 + Math.random() * 0.1);
      g.beginPath(); g.moveTo(0, -3); g.lineTo(60, 0); g.lineTo(0, 3); g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffffff });
    const s = new THREE.Sprite(mat);
    s.scale.setScalar(0.17);
    s.visible = false;
    return s;
  }

  triggerFlash() {
    this.flashT = 0.045;
    this.flash.material.rotation = Math.random() * Math.PI * 2;
    this.flash.scale.setScalar((0.12 + Math.random() * 0.07) * this.flashScale);
  }

  setLighting(sunDirVM, sunIntensity, hemiIntensity) {
    this.sun.position.copy(sunDirVM).multiplyScalar(3);
    this.sun.intensity = sunIntensity;
    this.hemi.intensity = hemiIntensity;
  }

  setPartVisible(name, v) { const p = this.model?.parts[name]; if (p) p.visible = v; }

  handToView(h, M, qW) {
    if (h.sp === 'v') return { p: h.p.clone(), q: h.q.clone() };
    return { p: h.p.clone().applyMatrix4(M), q: qW.clone().multiply(h.q) };
  }

  /** matriz (espaco-arma) do carregador em magOut/tilt; usada p/ calcular a mao que o segura */
  magMatrixW(out, tilt) {
    const m = this.model;
    const pv = m.pivots.mag.clone().addScaledVector(m.magAxis, out);
    return new THREE.Matrix4().compose(pv, new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), tilt * Math.PI / 180), V3(1, 1, 1));
  }
  /** pose da mao esquerda (espaco-arma) que segura o carregador */
  leftHandForMag(out, tilt = 0) {
    const Mh = this.magMatrixW(out, tilt).multiply(this.magHold.clone().invert());
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    Mh.decompose(p, q, sc);
    return { p, q };
  }

  apply(pose, dt = 0) {
    const model = this.model;
    this.root.updateMatrixWorld(true);
    const w = pose.w;
    this.weapon.position.copy(w.p);
    this.weapon.quaternion.copy(w.q);
    this.weapon.visible = pose.wVis;
    this.weapon.updateMatrix();
    const M = this.weapon.matrix;

    for (const s of ['L', 'R']) {
      const hv = this.handToView(pose[s], M, w.q);
      this.handView[s] = hv;
      this.lastReach[s] = this.rig.solve(s, hv.p, hv.q, POLE[s]);
      this.rig.setFingers(s, pose[s].f);
    }

    applyChannels(model, pose.k);
    model.group.updateMatrixWorld(true);

    const mag = this.mag;
    if (mag) {
      if (pose.magMode === 'gun') {
        mag.visible = true;
        mag.position.copy(model.local.mag).addScaledVector(model.magAxis, pose.magOut);
        mag.quaternion.setFromAxisAngle(V3(1, 0, 0), pose.magTilt * Math.PI / 180);
        mag.scale.set(1, 1, 1);
      } else if (pose.magMode === 'hand') {
        mag.visible = true;
        const hv = this.handView.L;
        const Mm = new THREE.Matrix4().compose(hv.p, hv.q, V3(1, 1, 1)).multiply(this.magHold);
        setWorldMatrix(mag, Mm);
      } else mag.visible = false;
    }

    // itens segurados
    for (const k in this.items) this.items[k].visible = pose.item === k;
    if (pose.item !== 'none') {
      const it = this.items[pose.item];
      const hv = this.handView[pose.itemHand];
      it.matrix.copy(new THREE.Matrix4().compose(hv.p, hv.q, V3(1, 1, 1)).multiply(ITEM_M[pose.item]));
      it.matrix.decompose(it.position, it.quaternion, it.scale);
    }

    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      this.flash.visible = on && pose.wVis;
      this.muzzleLight.intensity = on ? 9 * Math.min(1, this.flashScale + 0.2) : 0;
      this.muzzleLight.position.copy(this.flash.position).applyMatrix4(M);
    } else {
      this.flash.visible = false;
      this.muzzleLight.intensity = 0;
    }
  }

  spawnMagClone() {
    this.mag.updateWorldMatrix(true, false);
    const g = new THREE.Group();
    this.mag.traverse((o) => { if (o.isMesh) g.add(new THREE.Mesh(o.geometry, o.material)); });
    return { obj: g, matrix: this.mag.matrixWorld.clone() };
  }

  /** objeto (clone) de um item procedural para cair no mundo */
  spawnItemClone(kind) {
    const src = this.items[kind];
    const g = src.clone();
    g.visible = true;
    return { obj: g, matrix: src.matrixWorld.clone() };
  }

  ejectionPoint() {
    const a = this.model.anchors.eject || V3(0, 0, 0);
    this.weapon.updateMatrix();
    return a.clone().applyMatrix4(this.weapon.matrix);
  }
}
