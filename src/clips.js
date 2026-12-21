import * as THREE from 'three';
import { V3, qEuler, handQ, lerp, EASE } from './util.js';
import { setHand, FREE } from './poses.js';
import { partPoint } from './gunbuild.js';

/* ------------------------------------------------------------------ */
/*  Clips: sequencias de poses-chave (keyframes). Tudo em metros.       */
/*  Espaco 'w' = relativo a arma;  'v' = espaco da camera (viewmodel). */
/* ------------------------------------------------------------------ */

function applyW(pose, w, model) {
  if (!w) return;
  const base = w.base ? model.poses[w.base] : null;
  if (base) { pose.w.p.copy(base.p); pose.w.q.copy(base.q); }
  if (w.p) pose.w.p.set(...w.p);
  if (w.r) pose.w.q.copy(qEuler(...w.r));
  if (w.dp) pose.w.p.add(V3(...w.dp));
  if (w.dr) pose.w.q.multiply(qEuler(...w.dr));
  if (w.anchor) {
    // posiciona a arma para que o ponto de ancora fique em `at` (espaco da camera)
    const a = model.anchors[w.anchor];
    pose.w.p.set(...w.at).sub(a.clone().applyQuaternion(pose.w.q));
  }
}

function applyHand(pose, side, spec, vm) {
  if (!spec) return;
  const model = vm.model;
  const h = pose[side];
  const base = spec.from || spec.use;
  if (spec === 'grip' || base === 'grip') setHand(h, 'w', model.grip[side]);
  else if (spec === 'free' || base === 'free') setHand(h, 'v', FREE[side]);
  if (typeof spec === 'string') return;
  if (spec.sp) h.sp = spec.sp;
  if (spec.p) h.p.set(...spec.p);
  if (spec.dp) h.p.add(V3(...spec.dp));
  if (spec.fwd || spec.palm) {
    const f = spec.fwd ? V3(...spec.fwd) : V3(0, 0, -1);
    const n = spec.palm ? V3(...spec.palm) : V3(1, 0, 0);
    h.q.copy(handQ(f, n));
  }
  if (spec.q) h.q.copy(spec.q);
  if (spec.f) Object.assign(h.f, spec.f);
  if (spec.mag) {
    const r = vm.leftHandForMag(spec.mag.out ?? 0, spec.mag.tilt ?? 0);
    h.sp = 'w'; h.p.copy(r.p); h.q.copy(r.q);
    if (spec.mag.dp) h.p.add(V3(...spec.mag.dp));
  }
  if (spec.follow) { // segue um ponto de uma peca movel
    const f = spec.follow;
    const pt = partPoint(model, f.part, model.anchors[f.anchor], f.k || {});
    h.sp = 'w'; h.p.copy(pt).add(V3(...(f.off || [0, 0, 0])));
  }
  if (spec.at) { // alvo em espaco-arma: ponto nomeado + deslocamento
    const a = model.anchors[spec.at];
    h.sp = 'w'; h.p.copy(a).add(V3(...(spec.off || [0, 0, 0])));
  }
}

export function compileClip(def, vm, base) {
  const model = vm.model;
  const keys = [];
  let prev = base.clone();
  for (const spec of def.keys) {
    const pose = prev.clone();
    if (!spec.cur) {
      applyW(pose, spec.w, model);
      if (spec.vis !== undefined) pose.wVis = spec.vis;
      applyHand(pose, 'R', spec.R, vm);
      applyHand(pose, 'L', spec.L, vm);
      if (spec.k) Object.assign(pose.k, spec.k);
      if (spec.mag) {
        if (spec.mag.mode) pose.magMode = spec.mag.mode;
        if (spec.mag.out !== undefined) pose.magOut = spec.mag.out;
        if (spec.mag.tilt !== undefined) pose.magTilt = spec.mag.tilt;
      }
      if (spec.item !== undefined) pose.item = spec.item;
      if (spec.itemHand) pose.itemHand = spec.itemHand;
    }
    keys.push({ t: spec.t, ease: spec.ease || 'smooth', pose, cur: !!spec.cur, ev: spec.ev || [] });
    prev = pose;
  }
  return { name: def.name, dur: keys[keys.length - 1].t, keys, tags: def.tags || {} };
}

const _m = new THREE.Matrix4();
function toView(h, w) {
  if (h.sp === 'v') return { p: h.p.clone(), q: h.q.clone() };
  _m.compose(w.p, w.q, V3(1, 1, 1));
  return { p: h.p.clone().applyMatrix4(_m), q: w.q.clone().multiply(h.q) };
}

/** Avalia um clip compilado no tempo t, escrevendo em `out`. `from` = pose atual ao iniciar. */
export function evalClip(clip, t, out, from) {
  const ks = clip.keys;
  if (clip.keys[0].cur && from) clip.keys[0].pose.copy(from);
  t = Math.max(0, Math.min(clip.dur, t));
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const A = ks[i], B = ks[Math.min(i + 1, ks.length - 1)];
  const span = Math.max(1e-5, B.t - A.t);
  const raw = Math.max(0, Math.min(1, (t - A.t) / span));
  const u = (EASE[B.ease] || EASE.smooth)(raw);
  const a = A.pose, b = B.pose;

  out.w.p.copy(a.w.p).lerp(b.w.p, u);
  out.w.q.copy(a.w.q).slerp(b.w.q, u);
  out.wVis = a.wVis;
  if (raw >= 1) out.wVis = b.wVis;

  for (const s of ['R', 'L']) {
    const ha = a[s], hb = b[s], ho = out[s];
    if (ha.sp === hb.sp) {
      ho.sp = ha.sp;
      ho.p.copy(ha.p).lerp(hb.p, u);
      ho.q.copy(ha.q).slerp(hb.q, u);
    } else {
      const va = toView(ha, out.w), vb = toView(hb, out.w);
      ho.sp = 'v';
      ho.p.copy(va.p).lerp(vb.p, u);
      ho.q.copy(va.q).slerp(vb.q, u);
    }
    for (const f in ho.f) ho.f[f] = lerp(ha.f[f], hb.f[f], u);
  }
  const k = {};
  for (const n of new Set([...Object.keys(a.k), ...Object.keys(b.k)])) k[n] = lerp(a.k[n] || 0, b.k[n] || 0, u);
  out.k = k;
  out.magOut = lerp(a.magOut, b.magOut, u);
  out.magTilt = lerp(a.magTilt, b.magTilt, u);
  out.magMode = raw >= 1 ? b.magMode : a.magMode;
  out.item = raw >= 1 ? b.item : a.item;
  out.itemHand = raw >= 1 ? b.itemHand : a.itemHand;
  return out;
}

/** Eventos cruzados entre t0 (exclusivo) e t1 (inclusivo). */
export function eventsBetween(clip, t0, t1) {
  const out = [];
  for (const k of clip.keys) {
    if (k.ev.length && k.t > t0 && k.t <= t1) out.push(...k.ev);
  }
  return out;
}
