import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ARMS, PISTOL, WEAPONS } from './assets.gen.js';
import { V3, clamp, lerp, damp, rand, b64ToBuf, deg } from './util.js';
import { Viewmodel } from './viewmodel.js';
import { Weapon } from './weapon.js';
import { DEFS, ORDER } from './wdefs.js';
import { buildWeaponModel } from './gunbuild.js';
import { weaponPoses, gripOf } from './poses.js';
import { Sfx } from './audio.js';
import { buildWorld, ImpactFx } from './world.js';

const parse = (b) => new Promise((res, rej) => new GLTFLoader().parse(b, '', res, rej));
const $ = (id) => document.getElementById(id);

async function main() {
  const raw = { pistol: PISTOL, ...WEAPONS };
  const ids = ORDER.filter((i) => raw[i]);
  const [armsG, ...gl] = await Promise.all([parse(b64ToBuf(ARMS)), ...ids.map((i) => parse(b64ToBuf(raw[i])))]);
  const models = {};
  ids.forEach((id, n) => {
    const def = DEFS[id];
    const m = buildWeaponModel(gl[n], def);
    m.poses = weaponPoses(def); m.grip = gripOf(def);
    models[id] = m;
  });

  /* ---------------- renderer / cenas ---------------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const vmScene = new THREE.Scene();
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env; scene.environmentIntensity = 0.3;
  vmScene.environment = env; vmScene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 600);
  camera.rotation.order = 'YXZ';
  const vmCam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.01, 5);

  const world = buildWorld(scene);
  const fx = new ImpactFx(scene);
  const sfx = new Sfx();
  const vm = new Viewmodel(armsG);
  vmScene.add(vm.root);

  /* ---------------- jogador ---------------- */
  const player = { pos: V3(0, 0, 12), vel: V3(), yaw: 0, pitch: 0, grounded: true, vy: 0, eye: 1.7, kickP: 0, kickVP: 0, kickY: 0, kickVY: 0, stepAcc: 0, sprinting: false };
  const keys = {};
  const mouse = { dx: 0, dy: 0 };
  let locked = false, timeScale = 1;
  const dynamic = []; // casings e carregadores caindo

  /* ---------------- arma ---------------- */
  const hud = () => {
    const el = $('ammo'), nm = $('wname');
    if (weapon.state === 'unarmed') { el.innerHTML = '<span class="dim">sem arma</span>'; return; }
    const d = weapon.def, f = d.family;
    nm.textContent = d.name + (d.stats.modes.length > 1 ? ' · ' + ({ semi: 'SEMI', auto: 'AUTO', burst: 'RAJADA' })[weapon.modeName] : '');
    const ch = f === 'revolver' ? '' : (weapon.chamber ? '+1' : '');
    el.innerHTML = `<b>${weapon.mag}</b><span class="ch">${ch}</span><span class="dim"> / ${weapon.reserve}</span>`;
    $('info').innerHTML = d.info.join('<br>');
  };
  let weapon;
  const hooks = {
    hud,
    shot: ({ ads, def }) => doShot(ads, def),
    casing: () => spawnCasing(),
    dropMag: () => spawnDroppedMag('mag'),
    dropClip: () => spawnDroppedMag('clip'),
    equip: () => {},
  };
  weapon = new Weapon(vm, sfx, hooks, models);
  hud();

  const raycaster = new THREE.Raycaster();
  function doShot(ads, def) {
    const st = def.stats;
    const moving = clamp(player.vel.length() / 3.2, 0, 1.5);
    const spread = (lerp(st.spread.hip, st.spread.ads, ads) + moving * lerp(1.4, 0.4, ads) * (1 + weapon.bloom)) * deg;
    const ang = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random()) * spread;
    const dir = V3(Math.tan(rad) * Math.cos(ang), Math.tan(rad) * Math.sin(ang), -1).normalize().applyQuaternion(camera.quaternion);
    raycaster.set(camera.getWorldPosition(V3()), dir);
    raycaster.far = 250;
    const hit = raycaster.intersectObjects(world.pick, false)[0];
    if (hit) {
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (n.dot(dir) > 0) n.negate();
      const kind = hit.object.userData.kind || 'concrete';
      fx.hit(hit.point, n, kind);
      const delay = hit.distance / Math.min(st.vel, 340) * (st.vel > 340 ? 1 : 1.2);
      setTimeout(() => sfx.impact(kind), delay * 1000);
      const pl = hit.object.userData.plate;
      if (pl) pl.v += (dir.x * 6 + dir.z * -6) * (Math.random() * 0.5 + 0.75);
    }
    // coice na camera
    player.kickVP += (st.kick + Math.random() * st.kick * 0.25) * (1 - ads * 0.4);
    player.kickVY += (Math.random() - 0.5) * st.kick * 0.25;
  }

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.95, roughness: 0.3 });
  const brassGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.021, 10);
  function spawnCasing() {
    const cs = weapon.def.stats.casing || 1;
    const m = new THREE.Mesh(brassGeo, brassMat); m.scale.set(cs, cs, cs);
    const p = vm.ejectionPoint();
    camera.updateMatrixWorld(true);
    m.position.copy(p).applyMatrix4(camera.matrixWorld);
    m.castShadow = true;
    const right = V3(1, 0, 0).applyQuaternion(camera.quaternion), up = V3(0, 1, 0), back = V3(0, 0, 1).applyQuaternion(camera.quaternion);
    const v = right.multiplyScalar(rand(1.7, 2.6)).addScaledVector(up, rand(1.2, 2)).addScaledVector(back, rand(0, 0.7)).add(player.vel);
    scene.add(m);
    dynamic.push({ m, v, w: V3(rand(-30, 30), rand(-30, 30), rand(-30, 30)), kind: 'casing', life: 0, bounced: 0, r: 0.006 });
    if (dynamic.length > 60) { const o = dynamic.shift(); scene.remove(o.m); }
  }
  function spawnDroppedMag(kind = 'mag') {
    vm.root.updateMatrixWorld(true);
    const { obj: g, matrix } = kind === 'clip' ? vm.spawnItemClone('clip') : vm.spawnMagClone();
    camera.updateMatrixWorld(true);
    new THREE.Matrix4().multiplyMatrices(camera.matrixWorld, matrix).decompose(g.position, g.quaternion, g.scale);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    dynamic.push({ m: g, v: V3(rand(-0.15, 0.15), -0.4, rand(-0.1, 0.1)).add(player.vel.clone().multiplyScalar(0.6)), w: V3(rand(-2, 2), rand(-1, 1), rand(-3, 3)), kind: 'mag', life: 0, bounced: 0, r: 0.05, rest: false });
  }
  function updateDynamic(dt) {
    for (let i = dynamic.length - 1; i >= 0; i--) {
      const d = dynamic[i]; d.life += dt;
      if (d.rest) { if (d.life > 60) { scene.remove(d.m); dynamic.splice(i, 1); } else if (d.lie) d.m.quaternion.slerp(d.lie, 1 - Math.exp(-14 * dt)); continue; }
      d.v.y -= 9.8 * dt;
      d.m.position.addScaledVector(d.v, dt);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(d.w.x * dt, d.w.y * dt, d.w.z * dt));
      d.m.quaternion.premultiply(q);
      if (d.m.position.y < d.r) {
        d.m.position.y = d.r;
        if (Math.abs(d.v.y) > 0.8) {
          d.v.y *= -0.32; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); d.bounced++;
          const delay = 10; setTimeout(() => (d.kind === 'casing' ? sfx.casing() : sfx.magDrop()), delay);
        } else {
          d.rest = true;
          if (d.kind === 'mag') d.lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6, Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1)));
          else d.lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.random() * 6));
          d.m.position.y = d.kind === 'mag' ? 0.03 : 0.006;
        }
      }
    }
  }

  /* ---------------- entrada ---------------- */
  const down = (code) => {
    if (keys[code]) return; keys[code] = true;
    const dn = /^Digit(\d)$/.exec(code);
    if (dn) { const n = (+dn[1] + 9) % 10; if (ids[n]) weapon.select(ids[n]); }
    if (code === 'KeyH') weapon.toggleEquip();
    if (code === 'KeyB') weapon.cycleMode();
    if (code === 'KeyR') weapon.reload();
    if (code === 'KeyV') { timeScale = timeScale === 1 ? 0.25 : 1; $('slow').style.display = timeScale === 1 ? 'none' : 'block'; }
    if (code === 'Space' && player.grounded) { player.vy = 4.6; player.grounded = false; }
  };
  addEventListener('keydown', (e) => { if (locked || fps.forceInput) { down(e.code); if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); } });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('mousedown', (e) => {
    if (!locked && !fps.forceInput) return;
    if (e.button === 0) weapon.press();
    if (e.button === 2) weapon.adsWant = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) weapon.release(); if (e.button === 2) weapon.adsWant = false; });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => {
    if (!locked) return;
    const s = 0.0022 * lerp(1, 0.55, weapon.ads);
    player.yaw -= e.movementX * s; player.pitch -= e.movementY * s;
    player.pitch = clamp(player.pitch, -1.45, 1.45);
    mouse.dx += e.movementX; mouse.dy += e.movementY;
  });
  const overlay = $('overlay');
  overlay.addEventListener('click', () => { sfx.init(); renderer.domElement.requestPointerLock?.(); });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === renderer.domElement;
    overlay.style.display = locked ? 'none' : 'flex';
    if (!locked) { for (const k in keys) keys[k] = false; weapon.adsWant = false; }
  });
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = vmCam.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix();
  });

  /* ---------------- loop ---------------- */
  const tmpDir = V3(), right = V3();
  function updatePlayer(dt) {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const wantSprint = !!keys.ShiftLeft && f > 0 && s === 0 && player.grounded && weapon.state !== 'reloading';
    player.sprinting = wantSprint;
    const speed = wantSprint ? 5.4 : lerp(3.1, 1.6, weapon.ads);
    tmpDir.set(-Math.sin(player.yaw) * f + Math.cos(player.yaw) * s, 0, -Math.cos(player.yaw) * f - Math.sin(player.yaw) * s);
    if (tmpDir.lengthSq() > 0) tmpDir.normalize().multiplyScalar(speed);
    const k = player.grounded ? 12 : 2.5;
    player.vel.x = damp(player.vel.x, tmpDir.x, k, dt); player.vel.z = damp(player.vel.z, tmpDir.z, k, dt);
    player.pos.x += player.vel.x * dt; player.pos.z += player.vel.z * dt;
    player.vy -= 14 * dt; player.pos.y += player.vy * dt;
    if (player.pos.y <= 0) { player.pos.y = 0; player.vy = 0; player.grounded = true; }
    // colisao (circulo x AABB)
    const R = 0.32;
    for (const c of world.colliders) {
      if (player.pos.y >= c.h - 0.05) { if (player.pos.y < c.h + 0.01 && player.vy <= 0 && player.pos.x > c.minX - R && player.pos.x < c.maxX + R && player.pos.z > c.minZ - R && player.pos.z < c.maxZ + R) { player.pos.y = c.h; player.vy = 0; player.grounded = true; } continue; }
      const cx = clamp(player.pos.x, c.minX, c.maxX), cz = clamp(player.pos.z, c.minZ, c.maxZ);
      const dx = player.pos.x - cx, dz = player.pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2), p = R - d; player.pos.x += (dx / d) * p; player.pos.z += (dz / d) * p; }
        else { const px = Math.min(player.pos.x - c.minX, c.maxX - player.pos.x), pz = Math.min(player.pos.z - c.minZ, c.maxZ - player.pos.z); if (px < pz) player.pos.x += (player.pos.x - c.minX < c.maxX - player.pos.x ? -1 : 1) * (px + R); else player.pos.z += (player.pos.z - c.minZ < c.maxZ - player.pos.z ? -1 : 1) * (pz + R); }
      }
    }
    const hs = Math.hypot(player.vel.x, player.vel.z);
    if (player.grounded && hs > 0.5) {
      player.stepAcc += hs * dt;
      if (player.stepAcc > (wantSprint ? 1.6 : 1.9)) { player.stepAcc = 0; sfx.step(wantSprint ? 0.32 : 0.2); }
    }
    return hs;
  }

  let lastT = performance.now(), bobPh = 0;
  function frame(dtReal) {
    const dt = Math.min(dtReal, 0.05) * timeScale;
    const lookDx = mouse.dx, lookDy = mouse.dy; mouse.dx = mouse.dy = 0;
    const hs = updatePlayer(dt);
    // coice da camera (mola)
    const kk = (x, v, k, c) => { v += (-k * x - c * v) * dt; return [x + v * dt, v]; };
    [player.kickP, player.kickVP] = kk(player.kickP, player.kickVP, 90, 11);
    [player.kickY, player.kickVY] = kk(player.kickY, player.kickVY, 90, 11);
    bobPh += hs * dt * 3.3;
    const wb = clamp(hs / 3.2, 0, 1.6) * (1 - weapon.ads * 0.7);

    camera.position.set(player.pos.x, player.pos.y + player.eye + Math.abs(Math.sin(bobPh)) * -0.018 * wb, player.pos.z);
    camera.rotation.set(player.pitch + player.kickP * deg, player.yaw + player.kickY * deg, Math.sin(bobPh) * 0.004 * wb);
    camera.fov = lerp(72, weapon.state === 'unarmed' ? 72 : weapon.def.ads.fov, weapon.ads) + (player.sprinting ? 4 : 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    weapon.update(dt, { speed: hs, sprinting: player.sprinting, lookDx, lookDy });

    // luz do viewmodel coerente com o sol do mundo
    const sunVM = world.sunDir.clone().applyQuaternion(camera.quaternion.clone().invert());
    vm.setLighting(sunVM, 2.6, 0.85);

    for (const p of world.plates) { p.v += (-p.a * 40 - p.v * 1.6) * dt; p.a += p.v * dt; p.pivot.rotation.x = p.a * 0.5; }
    fx.update(dt); updateDynamic(dt);

    // sombra do sol segue o jogador
    world.sun.position.set(player.pos.x - 18, 32, player.pos.z + 14);
    world.sun.target.position.set(player.pos.x, 0, player.pos.z);

    // mira
    $('scope').style.display = (weapon.state !== 'unarmed' && weapon.def.scope && weapon.ads > 0.9) ? 'block' : 'none';
    vm.root.visible = !(weapon.def.scope && weapon.ads > 0.9);
    const cross = $('cross');
    const showCross = weapon.state !== 'unarmed' && weapon.ads < 0.5 && !weapon.busy;
    cross.style.opacity = showCross ? 1 : 0;
    const gap = 5 + hs * 3 + (weapon.fireT < 0.2 ? 6 : 0);
    cross.style.setProperty('--g', gap + 'px');
    $('sprinthint').style.opacity = 0;

    vmCam.position.set(0, 0, 0);
    vmCam.quaternion.identity();
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(vmScene, vmCam);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = (now - lastT) / 1000; lastT = now;
    if (fps.manual) return;
    if (!locked && !fps.forceInput) { frame(0.0001); return; }
    frame(dt);
  }
  requestAnimationFrame(loop);

  const fps = {
    weapon, vm, player, camera, keys, world, THREE, manual: false, forceInput: false,
    step(dt, n = 1) { for (let i = 0; i < n; i++) frame(dt); },
    down, up: (c) => { keys[c] = false; },
    setMouse(b, v) { if (b === 0) v ? weapon.press() : weapon.release(); if (b === 2) weapon.adsWant = v; },
    fireOnce() { return weapon.fire(); },
    dynamic, sfx,
  };
  window.__fps = fps;
  $('loading').style.display = 'none';
  window.__ready = true;
}

main().catch((e) => { console.error(e); const l = document.getElementById('loading'); if (l) l.textContent = 'Erro: ' + e.message; });
