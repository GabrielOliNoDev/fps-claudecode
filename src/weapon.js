import * as THREE from 'three';
import { V3, clamp, lerp, qEuler, EASE } from './util.js';
import { Pose } from './viewmodel.js';
import { armedStance, unarmedStance, setHand } from './poses.js';
import { compileClip, evalClip, eventsBetween } from './clips.js';
import * as RC from './recipes.js';

const ST = (d) => d.stats;

function newState(def) {
  const st = def.stats;
  const ws = { mag: st.mag, chamber: 1, reserve: st.reserve, mode: 0, cocked: false, cylSteps: 0,
    ch: { 1: 'live', 2: 'live', 3: 'live', 4: 'live', 5: 'live', 6: 'live' }, dustOpen: false, needCycle: false };
  if (def.family === 'revolver') { ws.mag = 6; ws.chamber = 0; }
  if (def.family === 'bolt_clip') { ws.mag = 5; ws.chamber = 1; }
  if (def.family === 'bolt_mag') { ws.mag = 10; ws.chamber = 1; }
  if (def.family === 'lever') { ws.mag = st.mag; ws.chamber = 1; }
  return ws;
}

/** Controle das armas: inventario, estados, municao, recuo, mira, animacoes. */
export class Weapon {
  constructor(vm, sfx, hooks, models) {
    this.vm = vm; this.sfx = sfx; this.hooks = hooks; this.models = models;
    this.ids = Object.keys(models);
    this.wss = {}; this.compiled = {};
    for (const id of this.ids) this.wss[id] = newState(models[id].def);
    this.id = this.ids[0];
    this._attach(this.id);
    this.state = 'unarmed';           // unarmed | drawing | idle | reloading | holstering
    this.pending = null;
    this.ads = 0; this.adsWant = false;
    this.sprintT = 0;
    this.clip = null; this.clipT = 0; this.from = null;
    this.ov = null; this.ovT = 0;     // clipe de sobreposicao (ciclo / armar)
    this.fireT = 99; this.lockedAfter = false; this.dryT = 99;
    this.trigger = false; this.burstLeft = 0; this.dryDone = false;
    this.bloom = 0;
    this.rec = { z: 0, vz: 0, p: 0, vp: 0, y: 0, vy: 0 };
    this.sway = { x: 0, vx: 0, y: 0, vy: 0 };
    this.bobPhase = 0; this.time = 0;
    this.base = unarmedStance(this.model);
    this.final = new Pose();
    this.pendingCasing = -1; this.cycleDelay = -1; this.pendingShot = false;
  }

  /* ----- acesso ao estado da arma atual */
  get ws() { return this.wss[this.id]; }
  get def() { return this.model.def; }
  get mag() { return this.def.family === 'revolver' ? Object.values(this.ws.ch).filter((v) => v === 'live').length : this.ws.mag; }
  get chamber() { return this.ws.chamber; }
  get reserve() { return this.ws.reserve; }
  get modeName() { const d = this.def; return d.stats.modes[this.ws.mode]; }
  get locked() { const d = this.def; return d.family === 'auto' && !d.noLock && this.ws.chamber === 0 && this.ws.mag === 0; }
  get busy() { return this.state === 'drawing' || this.state === 'holstering' || this.state === 'reloading'; }
  get cycling() { return !!this.ov || this.pendingShot || this.cycleDelay >= 0; }

  _attach(id) {
    this.id = id; this.model = this.models[id];
    this.vm.setModel(this.model);
    if (!this.compiled[id]) {
      const base = armedStance(this.model, 0, 0, false, this.wss[id]);
      const dh = RC.drawHolster(this.vm);
      const c = { draw: compileClip(dh.draw, this.vm, base), holster: compileClip(dh.holster, this.vm, base) };
      const d = this.model.def;
      if (d.family === 'auto' || d.family === 'bolt_mag') { const r = RC.boxReloads(this.vm); c.reload_empty = compileClip(r.reload_empty, this.vm, base); c.reload_tactical = compileClip(r.reload_tactical, this.vm, base); }
      if (d.family === 'lever') c.cycle = compileClip(RC.leverCycle(this.vm), this.vm, base);
      if (d.family === 'bolt_clip' || d.family === 'bolt_mag') c.cycle = compileClip(RC.boltCycle(this.vm), this.vm, base);
      this.compiled[id] = c;
    }
    this.clips = this.compiled[id];
  }

  _compile(def) { return compileClip(def, this.vm, armedStance(this.model, 0, 0, false, this.ws)); }

  _start(name, state, clipObj) {
    this.clip = clipObj || this.clips[name]; this.clipT = 0; this.state = state;
    this.from = this.base.clone();
    this.ov = null;
    this.ads = 0; this.sprintT = 0; this.adsWant = false;
    this.hooks.hud();
  }

  /* ----- troca / sacar / guardar */
  select(id) {
    if (!this.models[id]) return;
    if (this.state === 'unarmed') { this._attach(id); this.hooks.hud(); this._start('draw', 'drawing'); this.hooks.equip?.(this.def); }
    else if (this.state === 'idle' && !this.cycling) {
      if (id === this.id) return;
      this.pending = id; this._start('holster', 'holstering');
    }
  }
  toggleEquip() {
    if (this.state === 'unarmed') this.select(this.id);
    else if (this.state === 'idle' && !this.cycling) this._start('holster', 'holstering');
  }

  cycleMode() {
    if (this.state !== 'idle') return;
    const n = this.def.stats.modes.length; if (n < 2) return;
    this.ws.mode = (this.ws.mode + 1) % n; this.burstLeft = 0;
    this.sfx.cloth(0.12); this.sfx.dry(); this.hooks.hud();
  }

  /* ----- recarga */
  reload() {
    if (this.state !== 'idle' || this.cycling) return;
    const d = this.def, ws = this.ws, st = d.stats;
    if (ws.reserve <= 0) return;
    if (d.family === 'auto' || d.family === 'bolt_mag') {
      if (ws.mag >= st.mag && ws.chamber) return;
      this._start('', 'reloading', ws.chamber ? this.clips.reload_tactical : this.clips.reload_empty);
    } else if (d.family === 'revolver') {
      if (this.mag >= 6) return;
      this._start('', 'reloading', this._compile(RC.revolverReload(this.vm, ws)));
    } else if (d.family === 'lever') {
      if (ws.mag >= st.mag) return;
      this._start('', 'reloading', this._compile(RC.leverReload(this.vm, ws)));
    } else if (d.family === 'bolt_clip') {
      if (ws.mag >= 6 || (ws.mag === 5 && ws.chamber)) return;
      this._start('', 'reloading', this._compile(RC.clipReload(this.vm, ws)));
    }
  }

  /* ----- gatilho */
  press() {
    this.trigger = true; this.dryDone = false;
    const d = this.def;
    if (this.modeName === 'burst') this.burstLeft = d.stats.burst || 3;
    this.fire(true);
  }
  release() { this.trigger = false; this.burstLeft = 0; }

  _interval() { const st = this.def.stats; return Math.max(st.minInterval, 60 / st.rpm); }

  fire(fromPress = false) {
    if (this.state !== 'idle' || this.sprintT > 0.25 || this.cycling) return false;
    if (this.fireT < this._interval()) return false;
    const d = this.def, ws = this.ws, f = d.family;
    if (f === 'revolver') {
      const gi = RC.colt.fireIdx(ws.cylSteps + (ws.cocked ? 0 : 1));
      if (!ws.cocked) {
        // engatilha (gira o tambor um passo) e dispara ao terminar
        this.ov = this._compile(RC.revolverCock(ws.cylSteps)); this.ovT = 0; this.pendingShot = true; ws.cocked = true; ws.cylSteps += 1;
        this.fireT = 0; return true;
      }
      return this._revolverTrigger();
    }
    if (ws.needCycle) return false;
    if (ws.chamber > 0) { this._shoot(); return true; }
    if (fromPress || !this.dryDone) { this.dryT = 0; this.dryDone = true; this.sfx.dry(); this.fireT = 0; }
    return false;
  }

  _revolverTrigger() {
    const ws = this.ws;
    const id = RC.colt.fireIdx(ws.cylSteps);
    ws.cocked = false;
    this.fireT = 0;
    if (ws.ch[id] === 'live') { ws.ch[id] = 'spent'; this._shotFx(); }
    else { this.dryT = 0; this.sfx.dry(); this.hooks.hud(); }
    this.hooks.hud();
    return true;
  }

  _shoot() {
    const d = this.def, ws = this.ws, f = d.family;
    ws.chamber = 0;
    if (f === 'auto') {
      if (ws.mag > 0) { ws.mag--; ws.chamber = 1; this.lockedAfter = false; } else this.lockedAfter = !d.noLock;
      if (d.model.kin.dust) ws.dustOpen = true;
      this.pendingCasing = 0.03;
    } else if (f === 'lever' || f === 'bolt_clip' || f === 'bolt_mag') {
      ws.needCycle = true; this.cycleDelay = f === 'lever' ? 0.18 : 0.22;
    }
    this.fireT = 0;
    this._shotFx();
  }

  _shotFx() {
    const d = this.def, st = d.stats;
    const k = 1 - this.ads * 0.45;
    const r = this.rec;
    r.vz += st.rec.z * k; r.vp += st.rec.p * k; r.vy += (Math.random() - 0.5) * st.rec.y * k;
    this.vm.triggerFlash();
    this.sfx.shot(st.snd);
    this.hooks.shot({ ads: this.ads, def: d, bloom: this.bloom });
    this.bloom = Math.min(1, this.bloom + (this.modeName === 'auto' || this.modeName === 'burst' ? 0.09 : 0.03));
    this.slideSnd = false;
    this.hooks.hud();
  }

  /* ----- eventos dos clipes */
  _event(name) {
    const [kind, id, arg] = name.split(':');
    const s = this.sfx, ws = this.ws, d = this.def, st = d.stats;
    if (kind === 'snd') {
      const fn = { draw: () => s.cloth(0.35), unholster: () => s.unholster(), holster: () => s.holster(), clap: () => s.clap(),
        magOut: () => s.magOut(), magIn: () => s.magIn(), cloth: () => s.cloth(0.25), slideRelease: () => s.slideForward(),
        click: () => s.click(), cock: () => s.cock(), gate: () => s.gate(), rod: () => s.rod(), cylstep: () => s.click(0.5), cartin: () => s.cartIn(),
        rack1: () => s.slideBack(), rack2: () => s.slideForward(), boltup: () => s.boltUp(), boltback: () => s.boltBack(), boltfwd: () => s.boltFwd(), boltdown: () => s.boltDown(),
        leverOpen: () => s.leverOpen(), leverClose: () => s.leverClose(), clipout: () => s.clipPing(), clipin: () => s.clipIn() }[id];
      fn?.();
    } else if (kind === 'mag') {
      if (id === 'drop') { this.hooks.dropMag(); s.magDrop(); }
      if (id === 'stow') { ws.reserve += ws.mag; ws.mag = 0; }
      if (id === 'insert') { const take = Math.min(st.mag, ws.reserve); ws.mag = take; ws.reserve -= take; }
      if (id === 'chamber') { if (ws.mag > 0) { ws.mag--; ws.chamber = 1; } this.lockedAfter = false; }
      this.hooks.hud();
    } else if (kind === 'rev') {
      const steps = +arg;
      const cid = id === 'end' ? 0 : RC.colt.gateIdx(steps);
      if (id === 'eject') { if (ws.ch[cid] === 'spent') this.hooks.casing(); ws.ch[cid] = 'empty'; }
      if (id === 'load') { ws.ch[cid] = 'live'; ws.reserve--; }
      if (id === 'end') { ws.cylSteps = steps; ws.cocked = false; }
      this.hooks.hud();
    } else if (kind === 'tube') {
      if (id === 'load') { ws.mag++; ws.reserve--; }
      this.hooks.hud();
    } else if (kind === 'clip') {
      if (id === 'drop') { ws.reserve += ws.mag; ws.mag = 0; this.hooks.dropClip?.(); }
      if (id === 'insert') { const take = Math.min(6, ws.reserve); ws.mag = take; ws.reserve -= take; }
      this.hooks.hud();
    } else if (kind === 'cyc') {
      if (id === 'eject') { if (ws.needCycle) this.hooks.casing(); }
      if (id === 'feed') {
        ws.needCycle = false;
        if (ws.mag > 0) { ws.mag--; ws.chamber = 1; ws.cocked = true; if (d.family === 'bolt_clip' && ws.mag === 0) this.hooks.dropClip?.(); }
        this.hooks.hud();
      }
    }
  }

  /** ctx: { speed, sprinting, lookDx, lookDy, dt } */
  update(dt, ctx) {
    this.time += dt;
    this.fireT += dt; this.dryT += dt;
    const d = this.def, st = d.stats, ws = this.ws;
    this.bloom = Math.max(0, this.bloom - dt * 0.9);

    // ---- mira / corrida
    const adsIn = 0.14 + 0.03 * st.kg, adsOut = 0.12 + 0.02 * st.kg;
    const canAds = this.state === 'idle' && !ctx.sprinting;
    const adsTarget = this.adsWant && canAds ? 1 : 0;
    this.ads = clamp(this.ads + clamp(adsTarget - this.ads, -dt / adsOut, dt / adsIn), 0, 1);
    const spTarget = ctx.sprinting && (this.state === 'idle' || this.state === 'unarmed') && !this.ov ? 1 : 0;
    this.sprintT = clamp(this.sprintT + clamp(spTarget - this.sprintT, -dt / 0.22, dt / 0.28), 0, 1);

    // ---- gatilho automatico / rajada
    if (this.state === 'idle' && !this.cycling) {
      if (this.trigger && this.modeName === 'auto') this.fire();
      else if (this.burstLeft > 0 && this.fireT >= this._interval()) { this.burstLeft--; if (!this.fire()) this.burstLeft = 0; }
    }
    // ---- ciclo automatico de ferrolho / alavanca apos o tiro
    if (this.cycleDelay >= 0 && this.state === 'idle' && !this.ov) {
      this.cycleDelay -= dt;
      if (this.cycleDelay < 0) this._startCycle();
    }
    if (this.state === 'idle' && ws.needCycle && !this.ov && this.cycleDelay < 0 && !this.cycleWaiting) { /* ciclo pendente (ex.: apos recarga) */ }

    // ---- pose base
    if (this.clip) {
      const t0 = this.clipT; this.clipT += dt;
      for (const e of eventsBetween(this.clip, t0 - 1e-6, this.clipT)) this._event(e);
      evalClip(this.clip, this.clipT, this.base, this.from);
      if (this.clipT >= this.clip.dur) {
        const prev = this.state;
        this.clip = null;
        if (prev === 'holstering') {
          this.state = 'unarmed';
          if (this.pending) { const p = this.pending; this.pending = null; this.select(p); }
        } else this.state = 'idle';
        if (prev === 'reloading') this._afterReload();
        this.hooks.hud();
      }
    } else if (this.state === 'unarmed') {
      unarmedStance(this.model, this.base);
    } else {
      armedStance(this.model, EASE.smooth(this.ads), EASE.smooth(this.sprintT), this.locked && this.fireT > 0.2, ws, this.base);
    }
    const P = this.final.copy(this.base);

    // ---- sobreposicao (ciclo de ferrolho/alavanca, armar o cao)
    if (this.ov) {
      const t0 = this.ovT; this.ovT += dt;
      for (const e of eventsBetween(this.ov, t0 - 1e-6, this.ovT)) this._event(e);
      const tmp = evalClip(this.ov, this.ovT, this._ovTmp ||= new Pose(), P);
      P.R.sp = tmp.R.sp; P.R.p.copy(tmp.R.p); P.R.q.copy(tmp.R.q); Object.assign(P.R.f, tmp.R.f);
      P.k = { ...P.k, ...tmp.k };
      if (this.ovT >= this.ov.dur) {
        const wasCock = this.pendingShot;
        this.ov = null;
        if (wasCock) { this.pendingShot = false; this._revolverTrigger(); }
      }
    }

    // ---- disparo: mecanismo (auto)
    if (this.state === 'idle' && !this.clip && d.family === 'auto') {
      const s = this.fireT, ch = d.slideCh;
      const sd = Math.min(0.09, this._interval() * 0.9);
      if (s < sd + 0.02) {
        const back = s < 0.35 * sd ? s / (0.35 * sd) : (this.lockedAfter ? (ch === 'slide' ? 0.92 : 0.88) : Math.max(0, 1 - (s - 0.35 * sd) / (0.65 * sd)));
        P.k[ch] = Math.max(P.k[ch] || 0, back);
        if (d.model.kin.hammer) P.k.hammer = s < 0.03 ? 1 : 0;
        if (d.model.kin.trigger) P.k.trigger = s < 0.07 ? 1 : 0;
        if (s > 0.35 * sd && !this.slideSnd && this._interval() > 0.12) { this.slideSnd = true; this.sfx.slideBack(); }
      }
      if (this.dryT < 0.1 && d.model.kin.trigger) P.k.trigger = 1;
      if (this.pendingCasing >= 0) {
        this.pendingCasing -= dt;
        if (this.pendingCasing < 0) { this.hooks.casing(); this.pendingCasing = -1; }
      }
    } else if (this.state === 'idle' && !this.clip && d.family === 'revolver' && !this.ov) {
      if (this.fireT < 0.04) P.k.hammer = 1;
    }

    // ---- mola do recuo (armas pesadas recuperam mais devagar)
    const r = this.rec;
    const rk = 420 / (0.7 + 0.17 * st.kg), rc = 2 * Math.sqrt(rk) * 0.62;
    const step = (x, v, k, c) => { v += (-k * x - c * v) * dt; return [x + v * dt, v]; };
    [r.z, r.vz] = step(r.z, r.vz, rk, rc);
    [r.p, r.vp] = step(r.p, r.vp, rk * 0.72, rc * 0.85);
    [r.y, r.vy] = step(r.y, r.vy, rk * 0.72, rc * 0.85);

    // ---- balanco ao mexer o mouse (inercia: arma pesada oscila mais devagar)
    const sw = this.sway;
    const swK = 130 / (1 + 0.16 * st.kg);
    sw.vx += clamp(-ctx.lookDx * 0.012, -1.2, 1.2); sw.vy += clamp(-ctx.lookDy * 0.012, -1.2, 1.2);
    [sw.x, sw.vx] = step(sw.x, sw.vx, swK, 11);
    [sw.y, sw.vy] = step(sw.y, sw.vy, swK, 11);

    // ---- andar
    const walk = clamp(ctx.speed / 3.2, 0, 1.8);
    this.bobPhase += ctx.speed * dt * 3.3;
    const adsK = 1 - this.ads * 0.8;
    const bob = walk * adsK * (this.clip ? 0.5 : 1);
    const ph = this.bobPhase;
    const breath = Math.sin(this.time * 1.7) * (1 - this.ads * 0.65) * (0.7 + 0.12 * st.kg);

    const addP = V3(
      Math.sin(ph) * 0.0045 * bob + sw.x * 0.012 * adsK,
      Math.abs(Math.cos(ph)) * -0.006 * bob + Math.sin(ph * 2) * 0.0015 * bob + breath * 0.0009 + sw.y * 0.01 * adsK,
      0);
    addP.z = this.clip ? 0 : r.z * 0.4;
    addP.y += this.clip ? 0 : r.p * 0.004;
    const pitch = (this.clip ? 0 : r.p * 2.4) + breath * 0.12 + sw.y * 2.2 * adsK + Math.cos(ph * 2) * 0.35 * bob;
    const yaw = (this.clip ? 0 : r.y * 5) + sw.x * 2.4 * adsK;
    const roll = Math.sin(ph) * 0.7 * bob + sw.x * 1.2 * adsK;

    P.w.p.add(addP);
    P.w.q.premultiply(qEuler(pitch, yaw, roll));
    for (const s of ['R', 'L']) if (P[s].sp === 'v') P[s].p.addScaledVector(addP, 0.7);

    this.vm.apply(P, dt);
    return P;
  }

  _startCycle() {
    const c = this.clips.cycle;
    if (!c) { this.ws.needCycle = false; return; }
    this.ov = c; this.ovT = 0;
  }

  _afterReload() {
    const d = this.def, ws = this.ws;
    if (d.family === 'lever' && ws.chamber === 0 && ws.mag > 0) { ws.needCycle = true; this.cycleDelay = 0.05; }
  }
}
