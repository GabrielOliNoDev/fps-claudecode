import { V3 } from './util.js';

/**
 * Receitas de animacao por familia de arma. Cada receita devolve definicoes de
 * clipe (keys) que clips.js compila. Eventos ('ev') acionam logica/sons em weapon.js.
 */
const MF = { thumb: 0.5, index: 0.62, middle: 0.8, ring: 0.82, pinky: 0.82 };
const OPEN = { thumb: 0.1, index: 0.15, middle: 0.2, ring: 0.22, pinky: 0.22 };
const POUCH_L = { p: [-0.13, -0.40, -0.02], fwd: [0.1, 0.5, -0.9], palm: [0.8, -0.1, 0.4] };
const POUCH_R = { p: [0.13, -0.40, -0.02], fwd: [-0.1, 0.5, -0.9], palm: [-0.8, -0.1, 0.4] };
const HAND_FREE_L = { sp: 'v', p: [-0.085, -0.16, -0.27], fwd: [0.45, 0.1, -1], palm: [0.9, 0.0, 0.2], f: { thumb: 0.1, index: 0.4, middle: 0.5, ring: 0.5, pinky: 0.5 } };

/** converte tempos conforme escala (rifles mais lentos) */
const T = (keys, s) => keys.map((k) => ({ ...k, t: +(k.t * s).toFixed(3) }));

/* =============================================================== sacar / guardar */
export function drawHolster(vm) {
  const d = vm.model.def;
  if (d.cls === 'pistol') {
    return {
      draw: { name: 'draw', keys: [
        { t: 0, cur: true },
        { t: 0.30, w: { base: 'holster' }, vis: true,
          R: { from: 'grip', f: { thumb: 0.0, index: 0.1, middle: 0.5, ring: 0.6, pinky: 0.6 } },
          L: { from: 'free', dp: [0.0, 0.01, 0.0] }, ease: 'smooth', ev: ['snd:draw'] },
        { t: 0.38, w: { base: 'holster', dp: [0, 0.02, 0] }, ev: ['snd:unholster'] },
        { t: 0.70, w: { base: 'hip', dp: [0.035, -0.1, 0.06], dr: [-24, -6, -4] }, L: HAND_FREE_L, ease: 'out3' },
        { t: 0.98, w: { base: 'hip', dp: [0.0, 0.006, 0.012], dr: [3, 0, 0] }, L: 'grip', ease: 'smooth', ev: ['snd:clap'] },
        { t: 1.18, w: { base: 'hip' }, ease: 'smooth' },
      ] },
      holster: { name: 'holster', keys: [
        { t: 0, cur: true },
        { t: 0.28, w: { base: 'hip', dp: [0.035, -0.1, 0.06], dr: [-24, -6, -4] }, L: HAND_FREE_L, ease: 'smooth' },
        { t: 0.55, w: { base: 'holster', dp: [0, 0.02, 0] }, L: 'free', ease: 'smooth' },
        { t: 0.68, w: { base: 'holster' }, ev: ['snd:holster'] },
        { t: 0.69, vis: false, R: { from: 'grip' } },
        { t: 1.0, R: 'free', ease: 'smooth' },
      ] },
    };
  }
  // armas longas: as maos vao ate a arma (pendurada na tipoia / lateral) e a erguem
  return {
    draw: { name: 'draw', keys: [
      { t: 0, cur: true },
      { t: 0.16, w: { base: 'holster' }, vis: true, R: { from: 'grip' }, L: { from: 'grip' }, ease: 'in', ev: ['snd:draw'] },
      { t: 0.34, ev: ['snd:unholster'] },
      { t: 0.80, w: { base: 'hip', dp: [0.0, -0.05, 0.05], dr: [-14, -2, 0] }, ease: 'out3' },
      { t: 1.05, w: { base: 'hip' }, ease: 'smooth', ev: ['snd:clap'] },
    ] },
    holster: { name: 'holster', keys: [
      { t: 0, cur: true },
      { t: 0.40, w: { base: 'hip', dp: [0.0, -0.05, 0.05], dr: [-14, -2, 0] }, ease: 'smooth' },
      { t: 0.75, w: { base: 'holster' }, ease: 'in', ev: ['snd:holster'] },
      { t: 0.76, vis: false },
      { t: 0.95, R: 'free', L: 'free', ease: 'smooth' },
    ] },
  };
}

/* =============================================================== recarga por pente destacavel */
/**
 * o: { at, r, wait, finish, lock }
 *  finish: 'slide' (pistola: soltar o ferrolho), 'brel' (M4/SCAR: tapa no retem), 'rack' (M14/L118: puxa o ferrolho / manopla),
 *          'ch' (MP5: manopla de armar), 'none'
 */
function boxReload(vm, empty, o) {
  const d = vm.model.def, m = vm.model;
  const len = m.magLen || 0.1;
  const out = len * 1.3;
  const s = o.s || 1;
  const lock = d.slideCh === 'slide' ? 0.92 : 0.88;
  const ch = d.slideCh;
  const rock = !!o.rock;
  const wpose = { anchor: 'magTop', at: o.at, r: o.r };
  const keys = [{ t: 0, cur: true }];
  let t = 0.30;
  const first = { t, w: wpose, L: { sp: 'w', from: 'grip' }, ease: 'smooth' };
  if (empty && d.family === 'auto' && !d.noLock) first.k = { [ch]: lock };
  keys.push(first);
  // mao esquerda no pente
  keys.push({ t: (t += 0.18), L: { mag: { out: 0 }, f: MF }, mag: { mode: 'gun', out: 0 }, ease: 'smooth' });
  if (empty) {
    keys.push({ t: (t += 0.10), ev: ['mag:drop', 'snd:magOut'], mag: { mode: 'hidden' }, L: { sp: 'v', p: [-0.1, -0.22, -0.22], fwd: [0.3, 0.2, -1], palm: [0.9, 0, 0.3], f: MF }, ease: 'out' });
    keys.push({ t: (t += 0.42), L: { sp: 'v', p: POUCH_L.p, fwd: POUCH_L.fwd, palm: POUCH_L.palm, f: MF }, ease: 'smooth' });
    keys.push({ t: (t += 0.04), mag: { mode: 'hand', out: 0 }, ev: ['snd:cloth'] });
  } else {
    keys.push({ t: (t += 0.16), L: { mag: { out: 0 }, f: MF }, mag: { mode: 'hand', out: 0 }, ev: ['snd:magOut'] });
    keys.push({ t: (t += 0.28), L: { mag: { out }, f: MF }, mag: { mode: 'hand', out }, ease: 'out' });
    keys.push({ t: (t += 0.34), L: { sp: 'v', p: POUCH_L.p, fwd: POUCH_L.fwd, palm: POUCH_L.palm, f: MF }, mag: { mode: 'hand', out }, ease: 'smooth' });
    keys.push({ t: (t += 0.04), mag: { mode: 'hidden' }, ev: ['mag:stow', 'snd:cloth'] });
    keys.push({ t: (t += 0.06), mag: { mode: 'hand', out: 0 } });
  }
  // traz o pente novo
  keys.push({ t: (t += 0.40), mag: { mode: 'hand', out }, L: { mag: { out, tilt: rock ? -16 : 0 }, f: MF }, ease: 'smooth' });
  keys.push({ t: (t += 0.20), mag: { mode: 'hand', out: out * 0.12, tilt: rock ? -10 : 0 }, L: { mag: { out: out * 0.12, tilt: rock ? -10 : 0 }, f: MF }, ease: 'in' });
  keys.push({ t: (t += 0.07), mag: { mode: 'gun', out: 0, tilt: 0 }, L: { mag: { out: 0, tilt: 0 } }, ev: ['mag:insert', 'snd:magIn'], ease: 'out' });
  keys.push({ t: (t += 0.08), ease: 'out' });
  // acabamento
  const fin = o.finish || 'none';
  if (!empty || fin === 'none') {
    keys.push({ t: (t += 0.32), w: { base: 'hip', dr: [-2, 0, 0] }, L: 'grip', ease: 'smooth' });
    keys.push({ t: (t += 0.26), w: { base: 'hip' }, ease: 'smooth' });
    return { name: empty ? 'reload_empty' : 'reload_tactical', keys: T(keys, s) };
  }
  if (fin === 'slide') {
    keys.push({ t: (t += 0.28), w: { p: [0.085, -0.075, -0.35], r: [6, 11, -12] }, L: 'grip', ease: 'smooth' });
    keys.push({ t: (t += 0.04), k: { [ch]: 0 }, ev: ['mag:chamber', 'snd:slideRelease'], ease: 'snap' });
  } else if (fin === 'brel') {
    // tapa o retem do ferrolho com a mao esquerda (lado esquerdo da arma)
    keys.push({ t: (t += 0.22), L: { at: 'brel', off: o.brelOff || [-0.04, 0.0, 0.05], fwd: [0.3, 0.1, -1], palm: [1, 0.2, 0], f: OPEN }, ease: 'smooth' });
    keys.push({ t: (t += 0.07), L: { at: 'brel', off: o.brelOff2 || [-0.03, 0.0, 0.045] } , ease: 'in' });
    keys.push({ t: (t += 0.02), k: { [ch]: 0, ...(m.def.model.kin.brel ? { brel: 1 } : {}) }, ev: ['mag:chamber', 'snd:slideRelease'], ease: 'snap' });
    keys.push({ t: (t += 0.12), k: { brel: 0 } });
    keys.push({ t: (t += 0.20), L: 'grip', w: { base: 'hip' }, ease: 'smooth' });
  } else if (fin === 'bolt') {
    const hnd = (k) => ({ follow: { anchor: 'handle', part: 'bolt', k, off: [0.0, -0.005, 0.025] }, fwd: [-0.3, 0.1, -1], palm: [-1, 0.2, 0], f: { thumb: 0.5, index: 0.8, middle: 0.8, ring: 0.8, pinky: 0.8 } });
    keys.push({ t: (t += 0.26), R: hnd({}), ease: 'smooth' });
    keys.push({ t: (t += 0.18), k: { boltrot: 1 }, R: hnd({ boltrot: 1 }), ev: ['snd:boltup'], ease: 'out' });
    keys.push({ t: (t += 0.22), k: { boltrot: 1, bolt: 1 }, R: hnd({ boltrot: 1, bolt: 1 }), ev: ['snd:boltback'], ease: 'out' });
    keys.push({ t: (t += 0.22), k: { boltrot: 1, bolt: 0 }, R: hnd({ boltrot: 1, bolt: 0 }), ev: ['mag:chamber', 'snd:boltfwd'], ease: 'in' });
    keys.push({ t: (t += 0.14), k: { boltrot: 0, bolt: 0 }, R: hnd({}), ev: ['snd:boltdown'], ease: 'smooth' });
    keys.push({ t: (t += 0.24), R: 'grip', w: { base: 'hip' }, ease: 'smooth' });
  } else if (fin === 'ch' || fin === 'rack') {
    // puxa a manopla/alavanca de armar e solta
    const at = 'ch';
    const side = fin === 'ch' ? 'L' : 'R';
    const offs = o.chOff || [-0.03, 0.0, 0.03];
    keys.push({ t: (t += 0.28), w: { base: 'hip', dp: [0, 0.0, 0.0] }, [side]: { follow: { anchor: at, part: 'ch', k: { ch: 0 }, off: offs }, fwd: [0.2, 0, -1], palm: [0.9, 0.3, 0], f: MF }, ease: 'smooth' });
    keys.push({ t: (t += 0.16), k: { ch: 1, bolt: 1 }, [side]: { follow: { anchor: at, part: 'ch', k: { ch: 1 }, off: offs } }, ev: ['snd:rack1'], ease: 'out' });
    keys.push({ t: (t += 0.12), k: { ch: 0, bolt: 0 }, [side]: { follow: { anchor: at, part: 'ch', k: { ch: 0 }, off: offs } }, ev: ['mag:chamber', 'snd:rack2'], ease: 'snap' });
    keys.push({ t: (t += 0.14) });
    keys.push({ t: (t += 0.24), [side]: 'grip', ease: 'smooth' });
    keys.push({ t: (t += 0.2), w: { base: 'hip' }, ease: 'smooth' });
  }
  return { name: 'reload_empty', keys: T(keys, s) };
}

export function boxReloads(vm) {
  const d = vm.model.def;
  const pistol = d.cls === 'pistol';
  const o = pistol
    ? { at: [0.02, -0.085, -0.30], r: [16, 17, -34], finish: 'slide', s: 1 }
    : { at: [0.03, -0.105, -0.34], r: [12, 22, -28], finish: d.id === 'mp5sd' ? 'ch' : d.id === 'm14' ? 'rack' : d.id === 'l118a1' ? 'bolt' : 'brel', s: 1.12, rock: d.id === 'm14' || d.id === 'm4a1' || d.id === 'scar' || d.id === 'mp5sd' };
  if (d.id === 'm14') { o.chOff = [0.0, 0.0, 0.0]; }
  if (d.id === 'mp5sd') { o.s = 1.0; }
  return {
    reload_tactical: boxReload(vm, false, { ...o }),
    reload_empty: boxReload(vm, true, { ...o }),
  };
}

/* =============================================================== revolver (Colt SAA) */
const RING = [1, 6, 5, 4, 3, 2];
export const colt = {
  ring: RING,
  gateIdx: (steps) => RING[(((2 - steps) % 6) + 6) % 6],
  fireIdx: (steps) => RING[(((0 - steps) % 6) + 6) % 6],
};

/** ws.ch: estado de cada camara (id 1..6) */
export function revolverReload(vm, ws) {
  const keys = [{ t: 0, cur: true }];
  let t = 0.35;
  const at = [0.02, -0.07, -0.30], r = [28, 42, -12];
  keys.push({ t, w: { anchor: 'gate', at, r }, L: { sp: 'w', from: 'grip' }, R: { from: 'grip', f: { thumb: 0.3, index: 0.4, middle: 0.7, ring: 0.7, pinky: 0.7 } }, k: { hammer: 0.5 }, ev: ['snd:click'], ease: 'smooth' });
  keys.push({ t: (t += 0.22), k: { hammer: 0.5, gate: 1 }, ev: ['snd:gate'], ease: 'smooth' });
  let steps = ws.cylSteps;
  const fingerL = { thumb: 0.3, index: 0.3, middle: 0.5, ring: 0.5, pinky: 0.5 };
  // 1) ejeta, uma camara por vez (ate dar a volta completa, so as vazias/gastas)
  const state = { ...ws.ch };
  const rodTip = (k) => ({ follow: { anchor: 'rodtip', part: 'rod', k, off: [0.0, -0.015, 0.05] } });
  for (let n = 0; n < 6; n++) {
    const id = colt.gateIdx(steps);
    if (state[id] === 'live') { steps += 1; keys.push({ t: (t += 0.15), k: { cyl: steps, hammer: 0.5, gate: 1 }, ease: 'smooth' }); continue; }
    if (state[id] === 'spent') {
      keys.push({ t: (t += 0.10), L: { ...rodTip({ rod: 0 }), fwd: [0, 0, -1], palm: [1, 0.2, 0], f: fingerL }, k: { rod: 0, cyl: steps }, ease: 'smooth' });
      keys.push({ t: (t += 0.14), L: rodTip({ rod: 1 }), k: { rod: 1 }, ev: [`rev:eject:${steps}`, 'snd:rod'], ease: 'out' });
      keys.push({ t: (t += 0.10), L: rodTip({ rod: 0 }), k: { rod: 0 }, ease: 'smooth' });
      state[id] = 'empty';
    }
    steps += 1;
    keys.push({ t: (t += 0.14), k: { cyl: steps }, ev: ['snd:cylstep'], ease: 'smooth' });
  }
  // 2) carrega, uma por vez (a mao esquerda busca no cinto)
  const need = Math.min(ws.reserve, Object.values(state).filter((v) => v !== 'live').length);
  let loaded = 0;
  for (let n = 0; n < 6 && loaded < need; n++) {
    const id = colt.gateIdx(steps);
    if (state[id] === 'live') { steps += 1; keys.push({ t: (t += 0.12), k: { cyl: steps }, ease: 'smooth' }); continue; }
    keys.push({ t: (t += 0.26), L: { sp: 'v', p: POUCH_L.p, fwd: POUCH_L.fwd, palm: POUCH_L.palm, f: MF }, item: 'none', k: { cyl: steps }, ease: 'smooth' });
    keys.push({ t: (t += 0.04), item: 'cart', itemHand: 'L', ev: ['snd:cloth'] });
    keys.push({ t: (t += 0.28), L: { at: 'gate', off: [0.055, 0.0, 0.075], fwd: [-0.7, 0.0, -0.7], palm: [0.2, 0.9, 0.4], f: { thumb: 0.15, index: 0.25, middle: 0.6, ring: 0.6, pinky: 0.6 } }, ease: 'smooth' });
    keys.push({ t: (t += 0.08), L: { at: 'gate', off: [0.03, 0.0, 0.06] }, ease: 'in', ev: [`rev:load:${steps}`, 'snd:cartin'] });
    keys.push({ t: (t += 0.04), item: 'none' });
    state[id] = 'live'; loaded++;
    steps += 1;
    keys.push({ t: (t += 0.10), L: { at: 'gate', off: [0.05, 0.0, 0.07] }, k: { cyl: steps }, ev: ['snd:cylstep'], ease: 'smooth' });
  }
  // 3) fecha a portinhola e abaixa o cao (volta a camara vazia/viva sob o cao)
  keys.push({ t: (t += 0.22), L: { sp: 'w', from: 'grip' }, k: { gate: 0, hammer: 0.5 }, ev: ['snd:gate'], ease: 'smooth' });
  keys.push({ t: (t += 0.22), k: { gate: 0, hammer: 0 }, ev: ['snd:click'], ease: 'smooth' });
  keys.push({ t: (t += 0.30), w: { base: 'hip' }, R: 'grip', k: { hammer: 0 }, ease: 'smooth', ev: [`rev:end:${steps}`] });
  return { name: 'reload_revolver', keys };
}

/* =============================================================== alavanca (Winchester) */
export function leverReload(vm, ws) {
  const st = vm.model.def.stats;
  const keys = [{ t: 0, cur: true }];
  let t = 0.38;
  const at = [0.03, -0.065, -0.31], r = [24, 40, -8];
  keys.push({ t, w: { anchor: 'gate', at, r }, L: { sp: 'w', from: 'grip' }, R: { sp: 'v', p: POUCH_R.p, fwd: POUCH_R.fwd, palm: POUCH_R.palm, f: MF }, ease: 'smooth' });
  keys.push({ t: (t += 0.18), k: { gate: 1 }, ev: ['snd:gate'] });
  const need = Math.min(st.mag - ws.mag, ws.reserve);
  for (let n = 0; n < need; n++) {
    keys.push({ t: (t += n === 0 ? 0.2 : 0.14), R: { sp: 'v', p: POUCH_R.p, fwd: POUCH_R.fwd, palm: POUCH_R.palm, f: MF }, item: 'none', ease: 'smooth' });
    keys.push({ t: (t += 0.03), item: 'cart', itemHand: 'R', ev: n === 0 ? ['snd:cloth'] : [] });
    keys.push({ t: (t += 0.26), R: { at: 'gate', off: [0.06, 0.005, 0.085], fwd: [-0.6, 0, -0.8], palm: [-0.2, 0.9, 0.3], f: { thumb: 0.1, index: 0.3, middle: 0.6, ring: 0.6, pinky: 0.6 } }, ease: 'smooth' });
    keys.push({ t: (t += 0.07), R: { at: 'gate', off: [0.04, 0.005, 0.07] }, ev: ['tube:load', 'snd:cartin'], ease: 'in' });
    keys.push({ t: (t += 0.03), item: 'none' });
  }
  keys.push({ t: (t += 0.22), k: { gate: 0 }, R: 'grip', ev: ['snd:gate'], ease: 'smooth' });
  keys.push({ t: (t += 0.28), w: { base: 'hip' }, ease: 'smooth' });
  return { name: 'reload_lever', keys };
}

/* =============================================================== clipe en-bloc (Carcano) */
export function clipReload(vm, ws) {
  const keys = [{ t: 0, cur: true }];
  let t = 0.38;
  const at = [0.03, -0.07, -0.30], r = [30, 12, -14];
  const hnd = (k, off = [0.0, -0.005, 0.03]) => ({ follow: { anchor: 'handle', part: 'bolt', k, off }, fwd: [-0.3, 0.1, -1], palm: [-1, 0.2, 0], f: { thumb: 0.5, index: 0.8, middle: 0.8, ring: 0.8, pinky: 0.8 } });
  keys.push({ t, w: { anchor: 'port', at, r }, L: { sp: 'w', from: 'grip' }, R: hnd({}), ease: 'smooth' });
  keys.push({ t: (t += 0.2), k: { boltrot: 1 }, R: hnd({ boltrot: 1 }), ev: ['snd:boltup'], ease: 'smooth' });
  keys.push({ t: (t += 0.26), k: { boltrot: 1, bolt: 1 }, R: hnd({ boltrot: 1, bolt: 1 }), ev: ['snd:boltback'], ease: 'out' });
  if (ws.mag > 0) keys.push({ t: (t += 0.16), ev: ['clip:drop', 'snd:clipout'] });
  keys.push({ t: (t += 0.22), R: { sp: 'v', p: POUCH_R.p, fwd: POUCH_R.fwd, palm: POUCH_R.palm, f: MF }, ease: 'smooth' });
  keys.push({ t: (t += 0.04), item: 'clip', itemHand: 'R', ev: ['snd:cloth'] });
  keys.push({ t: (t += 0.36), R: { at: 'port', off: [0.0, 0.07, 0.04], fwd: [-0.1, -0.4, -1], palm: [-1, 0.2, 0], f: MF }, ease: 'smooth' });
  keys.push({ t: (t += 0.18), R: { at: 'port', off: [0.0, 0.025, 0.04] }, ease: 'in' });
  keys.push({ t: (t += 0.06), item: 'none', ev: ['clip:insert', 'snd:clipin'] });
  keys.push({ t: (t += 0.2), R: hnd({ boltrot: 1, bolt: 1 }), ease: 'smooth' });
  keys.push({ t: (t += 0.2), k: { boltrot: 1, bolt: 0 }, R: hnd({ boltrot: 1, bolt: 0 }), ev: ['mag:chamber', 'snd:boltfwd'], ease: 'in' });
  keys.push({ t: (t += 0.14), k: { boltrot: 0, bolt: 0 }, R: hnd({}), ev: ['snd:boltdown'], ease: 'smooth' });
  keys.push({ t: (t += 0.26), R: 'grip', w: { base: 'hip' }, ease: 'smooth' });
  return { name: 'reload_clip', keys };
}

/* =============================================================== ciclos (sobreposicao: mantem a mira) */
/** ciclo de alavanca (Winchester) */
export function leverCycle(vm) {
  const hold = (k, off = [0.005, 0.0, 0.0]) => ({ follow: { anchor: 'lever', part: 'lever', k, off }, fwd: [0, -0.3, -1], palm: [-1, 0.1, 0], f: { thumb: 0.2, index: 0.7, middle: 0.8, ring: 0.8, pinky: 0.8 } });
  const keys = [
    { t: 0, cur: true },
    { t: 0.10, R: hold({ lever: 0 }), ease: 'smooth' },
    { t: 0.36, k: { lever: 1, bolt: 1, hammer: 1 }, R: hold({ lever: 1 }), ev: ['cyc:eject', 'snd:leverOpen'], ease: 'out' },
    { t: 0.50, ease: 'smooth' },
    { t: 0.72, k: { lever: 0, bolt: 0, hammer: 1 }, R: hold({ lever: 0 }), ev: ['cyc:feed', 'snd:leverClose'], ease: 'in' },
    { t: 0.90, R: 'grip', ease: 'smooth' },
  ];
  return { name: 'cycle', overlay: true, keys };
}

/** ciclo de ferrolho (Carcano / L118A1): levanta, puxa, empurra, abaixa */
export function boltCycle(vm) {
  const hnd = (k, off) => ({ follow: { anchor: 'handle', part: 'bolt', k, off: off || [0.0, -0.005, 0.025] }, fwd: [-0.3, 0.1, -1], palm: [-1, 0.2, 0], f: { thumb: 0.5, index: 0.8, middle: 0.8, ring: 0.8, pinky: 0.8 } });
  const keys = [
    { t: 0, cur: true },
    { t: 0.14, R: hnd({}), ease: 'smooth' },
    { t: 0.32, k: { boltrot: 1 }, R: hnd({ boltrot: 1 }), ev: ['snd:boltup'], ease: 'out' },
    { t: 0.54, k: { boltrot: 1, bolt: 1 }, R: hnd({ boltrot: 1, bolt: 1 }), ev: ['cyc:eject', 'snd:boltback'], ease: 'out' },
    { t: 0.66, ease: 'smooth' },
    { t: 0.88, k: { boltrot: 1, bolt: 0 }, R: hnd({ boltrot: 1, bolt: 0 }), ev: ['cyc:feed', 'snd:boltfwd'], ease: 'in' },
    { t: 1.02, k: { boltrot: 0, bolt: 0 }, R: hnd({}), ev: ['snd:boltdown'], ease: 'smooth' },
    { t: 1.22, R: 'grip', ease: 'smooth' },
  ];
  return { name: 'cycle', overlay: true, keys };
}

/** armar o cao (revolver): cao 0->1 e gira o tambor um passo */
export function revolverCock(steps) {
  return { name: 'cock', overlay: true, keys: [
    { t: 0, cur: true },
    { t: 0.18, k: { hammer: 1, cyl: steps + 1 }, ev: ['snd:cock'], ease: 'out' },
  ] };
}
