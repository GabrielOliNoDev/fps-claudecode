import * as THREE from 'three';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const deg = Math.PI / 180;
export const rand = (a, b) => a + Math.random() * (b - a);

export const EASE = {
  lin: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  out3: (t) => 1 - Math.pow(1 - t, 3),
  in3: (t) => t * t * t,
  back: (t) => { const c = 1.2; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; },
  snap: (t) => (t >= 1 ? 1 : 0),
};

/** Quaternion a partir de angulos em graus (ordem YXZ: yaw, pitch, roll). */
export function qEuler(pitch = 0, yaw = 0, roll = 0) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * deg, yaw * deg, roll * deg, 'YXZ'));
}

/**
 * Orientacao canonica de uma mao: `fwd` = direcao dos dedos (pulso -> ponta),
 * `palm` = direcao para onde a palma aponta. Retorna uma quaternion.
 */
export function handQ(fwd, palm) {
  const f = fwd.clone().normalize();
  const n = palm.clone().addScaledVector(f, -palm.dot(f)).normalize();
  const s = new THREE.Vector3().crossVectors(n, f);
  const m = new THREE.Matrix4().makeBasis(s, n, f);
  return new THREE.Quaternion().setFromRotationMatrix(m);
}

/** Aplica uma matriz mundo a um objeto, respeitando o pai. */
export function setWorldMatrix(obj, M) {
  obj.parent.updateWorldMatrix(true, false);
  const local = new THREE.Matrix4().copy(obj.parent.matrixWorld).invert().multiply(M);
  local.decompose(obj.position, obj.quaternion, obj.scale);
}

export function b64ToBuf(b64) {
  const bin = atob(b64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
