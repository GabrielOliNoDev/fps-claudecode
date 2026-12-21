import * as THREE from 'three';
import { V3, qEuler, handQ } from './util.js';
import { Pose } from './viewmodel.js';

/** Todas as medidas em metros, espaco da camera (vm) ou da arma (w). */

// ---------- maos livres (espaco vm) ----------
export const FREE = {
  R: { p: V3(0.17, -0.125, -0.27), fwd: V3(-0.12, 0.05, -1), palm: V3(-0.55, -0.85, 0.0),
       f: { thumb: 0.12, index: 0.28, middle: 0.34, ring: 0.4, pinky: 0.45 } },
  L: { p: V3(-0.17, -0.125, -0.27), fwd: V3(0.12, 0.05, -1), palm: V3(0.55, -0.85, 0.0),
       f: { thumb: 0.12, index: 0.28, middle: 0.34, ring: 0.4, pinky: 0.45 } },
};

export function setHand(h, space, def, over = {}) {
  h.sp = space;
  h.p.copy(over.p || def.p);
  h.q.copy(handQ(over.fwd || def.fwd, over.palm || def.palm));
  Object.assign(h.f, def.f, over.f || {});
  return h;
}

const v3 = (a) => (Array.isArray(a) ? V3(...a) : a.clone());

/** empunhaduras (espaco-arma, metros) de uma definicao ja finalizada */
export function gripOf(def) {
  const out = {};
  for (const s of ['R', 'L']) { const g = def.G[s]; out[s] = { p: v3(g.p), fwd: v3(g.fwd), palm: v3(g.palm), f: g.f }; }
  return out;
}

/** poses da arma no espaco da camera: hip / ads / sprint / holster */
export function weaponPoses(def) {
  const D = def.ads.D;
  const ads = { p: V3(0, def.ads.y ?? 0, -D), q: qEuler(def.pitch, 0, 0) };
  let hip, sprint, holster;
  if (def.cls === 'pistol') {
    hip = { p: ads.p.clone().add(V3(0.115, -0.055, 0.03)), q: qEuler(2, 8, -3) };
    sprint = { p: ads.p.clone().add(V3(0.1, -0.09, 0.09)), q: qEuler(-30, 26, 12) };
    holster = { p: V3(0.17, -0.52, 0.0), q: qEuler(-30, 0, 0) };
  } else {
    const c = def.cls === 'carbine' ? 0.08 : 0.1;
    hip = { p: ads.p.clone().add(V3(0.1, -0.075, -c)), q: qEuler(-1.5, 6, -3) };
    sprint = { p: ads.p.clone().add(V3(0.1, -0.1, -0.02)), q: qEuler(-38, 26, 6) };
    holster = { p: V3(0.22, -0.55, -0.1), q: qEuler(-50, 20, 0) };
  }
  return { ads, hip, sprint, holster };
}

/** Valores "em repouso" dos canais, conforme o estado da arma. */
export function restChannels(def, ws, locked) {
  const k = {};
  const st = def.stats;
  if (def.family === 'auto') {
    k[def.slideCh] = locked ? (def.slideCh === 'slide' ? 0.92 : 0.88) : 0;
    if (def.model.kin.hammer) k.hammer = 0;
    if (def.stats.modes.length > 1 && def.model.kin.sel) k.sel = ws.mode / Math.max(1, st.modes.length - 1);
    if (def.model.kin.dust) k.dust = ws.dustOpen ? 1 : 0;
  } else if (def.family === 'revolver') {
    k.hammer = ws.cocked ? 1 : 0;
    k.cyl = ws.cylSteps;
  } else if (def.family === 'lever') {
    k.hammer = ws.cocked ? 1 : 0;
  }
  return k;
}

/** Pose "arma pronta" com ads/sprint de 0..1 */
export function armedStance(model, ads = 0, sprint = 0, locked = false, ws = null, out = new Pose()) {
  const def = model.def, P = model.poses;
  out.w.p.copy(P.hip.p).lerp(P.ads.p, ads).lerp(P.sprint.p, sprint);
  out.w.q.copy(P.hip.q).slerp(P.ads.q, ads).slerp(P.sprint.q, sprint);
  out.wVis = true;
  setHand(out.R, 'w', model.grip.R);
  setHand(out.L, 'w', model.grip.L);
  out.k = restChannels(def, ws || { mode: 0 }, locked);
  out.magOut = 0; out.magMode = 'gun'; out.magTilt = 0; out.item = 'none';
  return out;
}

export function unarmedStance(model, out = new Pose()) {
  const P = model.poses;
  out.w.p.copy(P.holster.p); out.w.q.copy(P.holster.q);
  out.wVis = false;
  setHand(out.R, 'v', FREE.R);
  setHand(out.L, 'v', FREE.L);
  out.k = {}; out.magOut = 0; out.magMode = 'gun'; out.magTilt = 0; out.item = 'none';
  return out;
}
