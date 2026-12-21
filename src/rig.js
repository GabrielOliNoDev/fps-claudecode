import * as THREE from 'three';
import { V3, clamp, deg, handQ } from './util.js';

const FINGERS = { thumb: 'thumb', index: 'point', middle: 'middle', ring: 'ring', pinky: 'pink' };
// angulo maximo (graus) de cada junta quando o dedo esta em 1.0 (punho fechado)
const MAXANG = {
  thumb: [35, 55, 45],
  index: [80, 100, 65],
  middle: [85, 105, 65],
  ring: [88, 105, 65],
  pinky: [90, 100, 60],
};

const AX = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)];

/**
 * Braços em primeira pessoa. Resolve IK de 2 ossos (ombro-cotovelo-pulso),
 * orienta a mao e dobra os dedos. Tudo calculado no espaco do modelo (cm).
 */
export class ArmRig {
  constructor(gltf) {
    this.group = new THREE.Group();
    this.root = gltf.scene;
    this.group.add(this.root);
    this.group.scale.setScalar(0.01);
    this.group.rotation.y = Math.PI; // o modelo olha para +Z; a camera olha para -Z
    this.group.updateMatrixWorld(true);
    this.root.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; } });

    const byName = {};
    this.root.traverse((o) => { if (o.isBone) byName[o.name] = o; });
    const find = (prefix) => {
      const k = Object.keys(byName).find((n) => n.startsWith(prefix));
      if (!k) throw new Error('osso nao encontrado: ' + prefix);
      return byName[k];
    };

    this.toModel = new THREE.Matrix4(); // vm -> modelo (cm)
    this.qInv = new THREE.Quaternion();
    this.refreshTransform();

    const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
    const modelM = (b) => new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld);
    const posOf = (b) => new THREE.Vector3().setFromMatrixPosition(modelM(b));
    const quatOf = (b) => { const q = new THREE.Quaternion(); modelM(b).decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };

    this.arms = {};
    const chestB = find('chest_');
    this.qChest = quatOf(chestB);

    for (const side of ['L', 'R']) {
      const a = { side };
      a.arm = find(`${side}_arm_`);
      a.elbow = find(`${side}_elbow_`);
      a.wrist = find(`${side}_wrist_`);
      a.palm = find(`${side}_palm_`);
      a.S = posOf(a.arm);
      a.E0 = posOf(a.elbow);
      a.W0 = posOf(a.wrist);
      a.l1 = a.S.distanceTo(a.E0);
      a.l2 = a.E0.distanceTo(a.W0);
      a.qUp0 = quatOf(a.arm);
      a.qFo0 = quatOf(a.elbow);
      a.qWr0 = quatOf(a.wrist);
      a.u0 = a.E0.clone().sub(a.S).normalize();
      a.v0 = a.W0.clone().sub(a.E0).normalize();
      // direcao em que o cotovelo "sai" da linha ombro-pulso (referencia de torcao)
      const sw = a.W0.clone().sub(a.S).normalize();
      const off = a.E0.clone().sub(a.S); off.addScaledVector(sw, -off.dot(sw));
      a.n0 = off.lengthSq() > 1e-4 ? off.normalize() : V3(a.side === 'L' ? 1 : -1, -1, 0).normalize();

      // dedos
      a.fingers = {};
      for (const [fk, prefix] of Object.entries(FINGERS)) {
        const chain = [1, 2, 3, 4].map((i) => find(`${side}_${prefix}${i}_`));
        a.fingers[fk] = { chain, rest: chain.map((b) => b.quaternion.clone()) };
      }
      // frame da mao em repouso
      const mid1 = posOf(a.fingers.middle.chain[0]);
      const mid4 = posOf(a.fingers.middle.chain[3]);
      a.f0 = mid1.clone().sub(a.W0).normalize();
      const curl = mid4.clone().sub(mid1);
      a.n0p = curl.addScaledVector(a.f0, -curl.dot(a.f0));
      if (a.n0p.lengthSq() < 1e-6) a.n0p.set(0, -1, 0);
      a.n0p.normalize();
      a.qB0 = handQ(a.f0, a.n0p);
      a.qB0inv = a.qB0.clone().invert();
      // lado do polegar (do mindinho para o indicador)
      const idx1 = posOf(a.fingers.index.chain[0]);
      const pnk1 = posOf(a.fingers.pinky.chain[0]);
      a.sThumb = idx1.clone().sub(pnk1);
      a.sThumb.addScaledVector(a.f0, -a.sThumb.dot(a.f0));
      a.sThumb.addScaledVector(a.n0p, -a.sThumb.dot(a.n0p)).normalize();
      this.arms[side] = a;
    }
    // eixos de flexao (detectados automaticamente)
    for (const side of ['L', 'R']) {
      const a = this.arms[side];
      for (const fk of Object.keys(FINGERS)) {
        const want = fk === 'thumb'
          ? a.n0p.clone().multiplyScalar(0.55).addScaledVector(a.sThumb, -0.85).normalize()
          : a.n0p.clone();
        a.fingers[fk].axis = this._findAxis(a.fingers[fk], want, inv);
      }
    }
    this.curl = { L: null, R: null };
  }

  refreshTransform() {
    this.group.updateMatrix();
    this.toModel.copy(this.group.matrix).invert();
    this.qInv.copy(this.group.quaternion).invert();
  }

  _findAxis(f, wantDir, inv) {
    const b0 = f.chain[0], tip = f.chain[3];
    const tipPos = () => { this.group.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(tip.matrixWorld).applyMatrix4(inv); };
    const base = tipPos();
    let best = AX[0], bestScore = -Infinity;
    for (const ax of AX) {
      b0.quaternion.copy(f.rest[0]).multiply(new THREE.Quaternion().setFromAxisAngle(ax, 25 * deg));
      const d = tipPos().sub(base);
      const s = d.dot(wantDir);
      if (s > bestScore) { bestScore = s; best = ax; }
    }
    b0.quaternion.copy(f.rest[0]);
    this.group.updateMatrixWorld(true);
    return best.clone();
  }

  /** p: { thumb, index, middle, ring, pinky } valores ~0..1 (0 = repouso) */
  setFingers(side, p) {
    const a = this.arms[side];
    const q = new THREE.Quaternion();
    for (const fk of Object.keys(FINGERS)) {
      const f = a.fingers[fk];
      const c = p[fk] ?? 0;
      for (let j = 0; j < 3; j++) {
        q.setFromAxisAngle(f.axis, c * MAXANG[fk][j] * deg);
        f.chain[j].quaternion.copy(f.rest[j]).multiply(q);
      }
    }
  }

  /**
   * IK de braco.  target/handQ/pole no espaco do viewmodel (metros).
   * handQ = quaternion canonica da mao (ver handQ()).
   * Retorna a distancia ate o alvo / alcance (para depurar).
   */
  solve(side, target, handQuat, pole) {
    const a = this.arms[side];
    const T = target.clone().applyMatrix4(this.toModel);
    const P = pole.clone().applyMatrix4(this.toModel);
    const Qh = this.qInv.clone().multiply(handQuat);

    const S = a.S, l1 = a.l1, l2 = a.l2;
    const d = T.clone().sub(S);
    const dist = d.length();
    const dir = d.clone().divideScalar(dist || 1);
    const maxD = l1 + l2 - 0.08, minD = Math.abs(l1 - l2) + 1.0;
    const dc = clamp(dist, minD, maxD);
    const ap = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(l1 * l1 - ap * ap, 0));

    const pv = P.clone().sub(S);
    pv.addScaledVector(dir, -pv.dot(dir));
    if (pv.lengthSq() < 1e-6) pv.copy(a.n0);
    pv.normalize();

    const E = S.clone().addScaledVector(dir, ap).addScaledVector(pv, h);
    const W = S.clone().addScaledVector(dir, dc);

    const u1 = E.clone().sub(S).normalize();
    const v1 = W.clone().sub(E).normalize();
    const qUp = aimTwist(a.qUp0, a.u0, u1, a.n0, pv);
    let qFo = aimTwist(a.qFo0, a.v0, v1, a.n0, pv);

    // Orientacao final do pulso: Qh * qB0^-1 * qWr0
    const qWrist = Qh.clone().multiply(a.qB0inv).multiply(a.qWr0);
    // reparte parte da torcao do pulso no antebraco (evita "candy wrapper")
    const rel = qFo.clone().invert().multiply(qWrist);
    const tw = new THREE.Quaternion(0, 0, rel.z, rel.w);
    if (tw.lengthSq() > 1e-8) {
      tw.normalize();
      const part = new THREE.Quaternion().slerp(tw, 0.55);
      qFo = qFo.clone().multiply(part);
    }

    a.arm.quaternion.copy(this.qChest.clone().invert().multiply(qUp));
    a.elbow.quaternion.copy(qUp.clone().invert().multiply(qFo));
    a.wrist.quaternion.copy(qFo.clone().invert().multiply(qWrist));
    return dist / (l1 + l2);
  }
}

const _R = new THREE.Quaternion(), _T = new THREE.Quaternion();
function aimTwist(restQ, u0, u1, r0, r1) {
  _R.setFromUnitVectors(u0, u1);
  const a = r0.clone().applyQuaternion(_R); a.addScaledVector(u1, -a.dot(u1));
  const b = r1.clone(); b.addScaledVector(u1, -b.dot(u1));
  let out;
  if (a.lengthSq() > 1e-8 && b.lengthSq() > 1e-8) {
    a.normalize(); b.normalize();
    const ang = Math.atan2(u1.dot(new THREE.Vector3().crossVectors(a, b)), a.dot(b));
    _T.setFromAxisAngle(u1, ang);
    out = _T.clone().multiply(_R).multiply(restQ);
  } else {
    out = _R.clone().multiply(restQ);
  }
  return out;
}
