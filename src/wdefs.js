/**
 * Definicoes das armas. Partes "model" = como montar o GLB (pecas moveis e
 * canais). Eixos do modelo: x = cano (boca em +x), y = topo, z = lado direito.
 * Tudo em unidades do modelo, convertido por gunbuild.js para metros / espaco-arma.
 */
export const DEFS = {};

/* ---------------------------------------------------------------- pistola low-poly (Etapa 1) */
DEFS.pistol = {
  id: 'pistol', file: 'pistol', name: 'Pistola 9mm', short: 'Pistola',
  model: {
    scale: 0.046, eye: [0, 1.62, 0],
    parts: {
      slide: { bones: ['slide_3', 'safety_2'], pivot: 'slide_3' },
      hammer: { bones: ['hammer_5'] },
      trigger: { bones: ['trigger_6'] },
      mag: { bones: ['mag_10', 'bullet_8', 'bullets_9'], pivot: 'mag_10' },
    },
    kin: {
      slide: { part: 'slide', t: [-1, 0, 0], m: 0.95 * 0.046 },
      hammer: { part: 'hammer', r: [0, 0, 1], d: -35.5 },
      trigger: { part: 'trigger', r: [0, 0, 1], d: -21.8 },
    },
    magAxis: [-0.2, -0.98, 0],
    anchors: { muzzle: [2.55, 1.1, 0], eject: [-0.8, 1.45, 0.25], magwell: [-0.62, 0.5, 0] },
  },
};

/* ---------------------------------------------------------------- Desert Eagle */
DEFS.deagle = {
  id: 'deagle', file: 'deagle', name: 'Desert Eagle .50 AE', short: 'Desert Eagle',
  model: {
    scale: 0.273 / 269.6, eye: [-0.4, 75, 0],
    parts: {
      slide: { bones: ['SLIDE_06', 'SAFETY_07'], pivot: 'SLIDE_06' },
      hammer: { bones: ['HAMMER_05'] },
      mag: { bones: ['MAG_02', 'BULLET_03', 'BULLETS_04'], pivot: 'MAG_02' },
      release: { bones: ['SLIDERELEASE_01'] },
    },
    kin: {
      slide: { part: 'slide', t: [-1, 0, 0], m: 0.05 },
      hammer: { part: 'hammer', r: [0, 0, 1], d: -38 },
    },
    magAxis: [-0.22, -0.975, 0],
    anchors: { muzzle: [134, 62, 0], eject: [10, 72, 12], magwell: [-65, -10, 0] },
  },
};

/* ---------------------------------------------------------------- Colt Single Action Army */
DEFS.colt = {
  id: 'colt', file: 'colt', name: 'Colt Single Action Army .45', short: 'Colt SAA',
  model: {
    scale: 0.343 / 487.4, eye: [0, 100, 0],
    parts: {
      hammer: { bones: ['HAMMER_01'] },
      cyl: { bones: ['CYLINDER_03'], pivot: 'CYLINDER_03' },
      r1: { bones: ['BULLET1_05'], parent: 'cyl' }, r2: { bones: ['BULLET2_08'], parent: 'cyl' },
      r3: { bones: ['BULLET3_07'], parent: 'cyl' }, r4: { bones: ['BULLET4_06'], parent: 'cyl' },
      r5: { bones: ['BULLET5_09'], parent: 'cyl' }, r6: { bones: ['BULLET6_04'], parent: 'cyl' },
      gate: { bones: ['CYLINDERDOOR_010'], pivot: [-105, 40, 8] },
      rod: { bones: ['CYLINDERCLEAR_02'], pivot: 'CYLINDERCLEAR_02' },
    },
    kin: {
      hammer: { part: 'hammer', r: [0, 0, 1], d: 40 },
      cyl: { part: 'cyl', r: [1, 0, 0], d: 60 },
      gate: { part: 'gate', r: [0, 1, 0], d: -80 },
      rod: { part: 'rod', t: [-1, 0, 0], m: 0.035 },
    },
    magAxis: [0, -1, 0],
    anchors: { muzzle: [243, 92, 0], eject: [-60, 50, 25], gate: [-110, 40, 30], rodtip: [115, 56, 13] },
  },
};

/* ---------------------------------------------------------------- M4A1 */
DEFS.m4a1 = {
  id: 'm4a1', file: 'm4a1', name: 'M4A1 5.56x45', short: 'M4A1',
  model: {
    scale: 0.838 / 187.7, eye: [-9, 24, 0],
    parts: {
      bolt: { bones: ['bolt_02'] },
      ch: { bones: ['charginghandle_01'] },
      sel: { bones: ['selector_03'] },
      brel: { bones: ['boltrelease_04'] },
      dust: { bones: ['dustcover_09'], pivot: [-5.4, 4.0, 4.4] },
      mag: { bones: ['mag_06', 'bullet_07', 'bullets_08'], pivot: 'mag_06' },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.085 },
      ch: { part: 'ch', t: [-1, 0, 0], m: 0.085 },
      sel: { part: 'sel', r: [0, 0, 1], d: 90 },
      brel: { part: 'brel', r: [0, 0, 1], d: -18 },
      dust: { part: 'dust', r: [1, 0, 0], d: 110 },
    },
    magAxis: [0.2, -0.98, 0],
    anchors: { muzzle: [100, 11, 0], eject: [-4, 8, 6], magwell: [-2.8, -4, 0], ch: [-33, 14.9, 0], brel: [-12.2, 4.4, -3.7] },
  },
};

/* ---------------------------------------------------------------- Winchester 1894 */
DEFS.winchester = {
  id: 'winchester', file: 'winchester', name: 'Winchester 1894 .30-30', short: 'Winchester 94',
  model: {
    scale: 0.96 / 853.2, eye: [-100, 80, 0],
    parts: {
      lever: { bones: ['lever_01'] },
      hammer: { bones: ['hammer_02'] },
      lug: { bones: ['lockinglug_03'] },
      bolt: { bones: ['bolt_04'] },
      gate: { bones: ['loadingport_05'], pivot: [-52, 38, 7] },
    },
    kin: {
      lever: { part: 'lever', r: [0, 0, 1], d: 60 },
      hammer: { part: 'hammer', r: [0, 0, 1], d: 40 },
      lug: { part: 'lug', t: [0, -1, 0], m: 0.012 },
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.07 },
      gate: { part: 'gate', r: [0, 1, 0], d: 35 },
    },
    magAxis: [0, -1, 0],
    anchors: { muzzle: [410, 60, 0], eject: [-80, 62, 6], gate: [-68, 38, 8], lever: [-150, -20, 0] },
  },
};

/* ---------------------------------------------------------------- Carcano M1891 */
DEFS.carcano = {
  id: 'carcano', file: 'carcano', name: 'Carcano M1891 6.5x52', short: 'Carcano M91',
  model: {
    scale: 1.0 / 915.7, eye: [-120, 52, 0],
    parts: {
      bolt: { bones: ['bolt_05', 'cockingpiece_06', 'safety_07'], pivot: [-164, 31.2, 0] },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.11 },
      boltrot: { part: 'bolt', r: [-1, 0, 0], d: 90 },
    },
    magAxis: [0, -1, 0],
    anchors: { muzzle: [456, 40, 0], eject: [-110, 40, 8], port: [-100, 40, 0], handle: [-150, 31, 50] },
  },
};

/* ---------------------------------------------------------------- M14 */
DEFS.m14 = {
  id: 'm14', file: 'm14', name: 'M14 7.62x51', short: 'M14',
  model: {
    scale: 1.126 / 9.854, eye: [-1.6, 0.8, 0],
    parts: {
      bolt: { bones: ['bolt_Armature'] },
      ch: { bones: ['charginghandle_Armature', 'moving_thing_Armature'], pivot: 'charginghandle_Armature' },
      safety: { bones: ['safety_Armature'] },
      sel: { bones: ['selector_Armature'] },
      mrel: { bones: ['magrelease_Armature'] },
      mag: { bones: ['mag_Armature', 'bullet_Armature', 'bullets_Armature'], pivot: 'mag_Armature' },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.075 },
      ch: { part: 'ch', t: [-1, 0, 0], m: 0.075 },
      sel: { part: 'sel', r: [0, 0, 1], d: 60 },
    },
    magAxis: [0.04, -1, 0],
    anchors: { muzzle: [4.9, 0.45, 0], eject: [-1, 0.6, 0.2], magwell: [-0.9, 0, 0], ch: [-0.2, 0.56, 0.3] },
  },
};

/* ---------------------------------------------------------------- FN SCAR-L */
DEFS.scar = {
  id: 'scar', file: 'scar', name: 'FN SCAR-L 5.56x45', short: 'SCAR-L',
  model: {
    scale: 0.889 / 974.5, eye: [-100, 125, 0],
    parts: {
      bolt: { bones: ['bolt_01'] },
      sel: { bones: ['selector_07'] },
      brel: { bones: ['boltrelease_06'] },
      mrel: { bones: ['magrelease_05'] },
      mag: { bones: ['mag_02', 'bullet_03', 'bullets_04'], pivot: 'mag_02' },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.08 },
      sel: { part: 'sel', r: [0, 0, 1], d: 80 },
      brel: { part: 'brel', r: [0, 0, 1], d: -15 },
    },
    magAxis: [0.1, -1, 0],
    anchors: { muzzle: [483, 40, 0], eject: [-20, 40, 25], magwell: [-17, -20, 0], ch: [-60, 30, -30], brel: [-62, 6, -18] },
  },
};

/* ---------------------------------------------------------------- HK MP5SD */
DEFS.mp5sd = {
  id: 'mp5sd', file: 'mp5sd', name: 'H&K MP5SD 9x19 (silenciada)', short: 'MP5SD',
  model: {
    scale: 0.78 / 1114.4, eye: [-30, 183, 0],
    parts: {
      bolt: { bones: ['bolt_01'] },
      ch: { bones: ['charginghandle_02'] },
      sel: { bones: ['selector_07'] },
      mrel: { bones: ['release_06'] },
      stock: { bones: ['stock_08'] },
      mag: { bones: ['mag_03', 'bullet_04', 'bullets_05'], pivot: 'mag_03' },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.03 },
      ch: { part: 'ch', t: [-1, 0, 0], m: 0.07 },
      sel: { part: 'sel', r: [0, 0, 1], d: 60 },
    },
    magAxis: [0.3, -0.95, 0],
    anchors: { muzzle: [645, 80, 0], eject: [150, 100, 30], magwell: [140, 30, 0], ch: [290, 131, -40] },
  },
};

/* ---------------------------------------------------------------- L118A1 */
DEFS.l118a1 = {
  id: 'l118a1', file: 'l118a1', name: 'L118A1 7.62x51 (AI Arctic Warfare)', short: 'L118A1',
  model: {
    scale: 1.18 / 469.8, eye: [-60, 60, 0],
    parts: {
      bolt: { bones: ['boltmove_05', 'firingpin_06', 'boltrotate_07'], pivot: [-74, 36.1, 0] },
      safety: { bones: ['safety_08'] },
      mrel: { bones: ['magrelease_04'] },
      mag: { bones: ['mag_01', 'bullet_02', 'bullets_03'], pivot: 'mag_01' },
    },
    kin: {
      bolt: { part: 'bolt', t: [-1, 0, 0], m: 0.085 },
      boltrot: { part: 'bolt', r: [-1, 0, 0], d: 60 },
    },
    magAxis: [0, -1, 0],
    anchors: { muzzle: [232, 20, 0], eject: [-60, 40, 10], magwell: [-58, 10, 0], handle: [-82, 36, 20] },
  },
};


export const ORDER = ['pistol', 'deagle', 'colt', 'm4a1', 'winchester', 'carcano', 'm14', 'scar', 'mp5sd', 'l118a1'];

/* ====================================================================
 *  Dados de uso (mira, maos, estatisticas).  Pontos "p" em CENTIMETROS no
 *  espaco-arma PROVISORIO (lido da grade): [x lateral(+direita), y, z(+tras)].
 *  finalize() recentra tudo na mira traseira e converte para metros.
 * ==================================================================== */
const F = (th, ix, mi, ri, pi) => ({ thumb: th, index: ix, middle: mi, ring: ri, pinky: pi });
const GR = F(0.1, 0.22, 0.62, 0.68, 0.68);      // mao direita no punho
const FWD_R = [0, -0.05, -1], PALM_R = [-1, 0.02, 0];

Object.assign(DEFS.pistol, {
  family: 'auto', slideCh: 'slide', cls: 'pistol',
  sight: null,
  ads: { D: 0.43, fov: 56, y: -0.003 },
  grip: {
    R: { p: [3, -9, 15], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-3.4, -10.8, 11], fwd: [0.18, 0.02, -1], palm: [1, 0, 0], f: F(0, 0.55, 0.62, 0.65, 0.62) },
  },
  stats: { mag: 12, reserve: 48, rpm: 600, modes: ['semi'], minInterval: 0.1, kg: 0.9, vel: 360,
    rec: { z: 1.5, p: 38, y: 7 }, kick: 22, spread: { hip: 1.3, ads: 0.18 }, snd: 'pistol9', caliber: '9x19mm' },
  info: ['Pistola 9mm semiautomática (modelo da Etapa 1)', '12 tiros no carregador + 1 na câmara', 'Ferrolho trava aberto quando acaba a munição'],
});

Object.assign(DEFS.deagle, {
  family: 'auto', slideCh: 'slide', cls: 'pistol',
  sight: { rear: [8.5, 0.0], front: [-12.6, 0.0] },
  ads: { D: 0.36, fov: 55 },
  grip: {
    R: { p: [3, -9.6, 15], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-3.6, -10.8, 11.9], fwd: [0.18, 0.02, -1], palm: [1, 0, 0], f: F(0, 0.55, 0.62, 0.65, 0.62) },
  },
  stats: { mag: 7, reserve: 28, rpm: 240, modes: ['semi'], minInterval: 0.27, kg: 2.0, vel: 470,
    rec: { z: 2.7, p: 78, y: 11 }, kick: 46, spread: { hip: 1.5, ads: 0.22 }, snd: 'deagle', caliber: '.50 Action Express' },
  info: ['Desert Eagle Mark XIX — semiautomática a gás (ferrolho rotativo)', '.50 AE: 7 tiros no carregador (+1 na câmara) · 2,0 kg · 470 m/s',
    'Pesada e de coice forte: a mira volta devagar. O ferrolho trava aberto no último tiro'],
});

Object.assign(DEFS.colt, {
  family: 'revolver', cls: 'pistol',
  sight: { rear: [8.0, -0.35], front: [-15.3, 0.0] },
  ads: { D: 0.38, fov: 55 },
  grip: {
    R: { p: [3, -8.8, 20.0], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-3.6, -10.5, 16.8], fwd: [0.18, 0.02, -1], palm: [1, 0, 0], f: F(0, 0.55, 0.62, 0.65, 0.62) },
  },
  stats: { mag: 6, reserve: 30, rpm: 100, modes: ['single'], minInterval: 0.55, kg: 1.1, vel: 260,
    rec: { z: 2.2, p: 58, y: 10 }, kick: 36, spread: { hip: 1.6, ads: 0.3 }, snd: 'colt', caliber: '.45 Colt' },
  info: ['Colt Single Action Army — revólver de ação simples, 6 tiros', 'É preciso engatilhar o cão antes de CADA tiro (o clique do botão esquerdo engatilha e dispara)',
    'Recarga: cão em meia-armação, abre a portinhola, ejeta os cartuchos um a um com a haste e coloca um a um'],
});

Object.assign(DEFS.m4a1, {
  family: 'auto', slideCh: 'bolt', cls: 'rifle',
  sight: { rear: [7.8, -0.3], front: [-31.8, -0.9] },
  ads: { D: 0.27, fov: 52 },
  stock: [0, -4.5, 34.6],
  grip: {
    R: { p: [3, -13.5, 15.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.2, -8.6, -10.5], fwd: [0.1, 0.15, -1], palm: [0.9, 0.45, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 30, reserve: 120, rpm: 800, modes: ['semi', 'auto'], minInterval: 0.09, kg: 3.5, vel: 910,
    rec: { z: 0.55, p: 15, y: 4 }, kick: 7, spread: { hip: 1.6, ads: 0.15 }, snd: 'rifle556', caliber: '5.56x45mm NATO' },
  info: ['M4A1 — carabina a gás (impingement direto), ferrolho rotativo', '5,56x45: carregador STANAG de 30 · 700–970 tiros/min · 910 m/s · semi / automático (tecla B)',
    'Ferrolho trava aberto quando vazia: bata no retém do ferrolho depois de inserir o pente'],
});

Object.assign(DEFS.scar, {
  family: 'auto', slideCh: 'bolt', cls: 'rifle',
  sight: { rear: [8.2, -0.3], front: [-32.2, 0.2] },
  ads: { D: 0.27, fov: 52 },
  stock: [0, -8, 35.5],
  grip: {
    R: { p: [3, -18.5, 12.0], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.5, -12.5, -10.5], fwd: [0.1, 0.15, -1], palm: [0.9, 0.45, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 30, reserve: 120, rpm: 625, modes: ['semi', 'auto'], minInterval: 0.095, kg: 3.3, vel: 900,
    rec: { z: 0.5, p: 13, y: 3 }, kick: 6.5, spread: { hip: 1.5, ads: 0.15 }, snd: 'rifle556', caliber: '5.56x45mm NATO' },
  info: ['FN SCAR-L (Mk 16) — pistão de curto curso, ferrolho rotativo', '5,56x45: carregador de 30 · ~625 tiros/min · semi / automático (tecla B)',
    'Mais pesada à frente que a M4A1, coice mais suave e recuperação rápida'],
});

Object.assign(DEFS.mp5sd, {
  family: 'auto', slideCh: 'bolt', cls: 'carbine', noLock: true,
  sight: { rear: [1.9, -0.3], front: [-32.7, -0.15] },
  ads: { D: 0.27, fov: 54 },
  stock: [0, -6.5, 30.8],
  grip: {
    R: { p: [3, -16.5, 6.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.2, -11.0, -13.0], fwd: [0.1, 0.1, -1], palm: [0.9, 0.4, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 30, reserve: 150, rpm: 800, modes: ['semi', 'burst', 'auto'], burst: 3, minInterval: 0.075, kg: 3.0, vel: 285,
    rec: { z: 0.28, p: 8.5, y: 2.2 }, kick: 4, spread: { hip: 1.7, ads: 0.2 }, snd: 'mp5sd', caliber: '9x19mm subsônica' },
  info: ['H&K MP5SD — submetralhadora com supressor integral (roller-delayed blowback, ferrolho fechado)', '9x19 subsônica: carregador curvo de 30 · ~800 tiros/min · semi / rajada de 3 / automático (tecla B)',
    'Quase silenciosa e com pouco coice. NÃO trava aberta: após recarga vazia, puxe a manopla de armar'],
});

Object.assign(DEFS.m14, {
  family: 'auto', slideCh: 'bolt', cls: 'rifle',
  sight: { rear: [1.6, 0.5], front: [-66, 0.7] },
  ads: { D: 0.30, fov: 50 },
  stock: [0, -8.5, 37.8],
  grip: {
    R: { p: [3, -7.5, 9.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.5, -8.0, -22.0], fwd: [0.1, 0.15, -1], palm: [0.9, 0.45, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 20, reserve: 80, rpm: 700, modes: ['semi', 'auto'], minInterval: 0.12, kg: 4.5, vel: 853,
    rec: { z: 1.5, p: 34, y: 6 }, kick: 17, spread: { hip: 1.9, ads: 0.1 }, snd: 'rifle762', caliber: '7.62x51mm NATO' },
  info: ['M14 — fuzil de combate a gás, haste de operação, ferrolho rotativo', '7,62x51: carregador de 20 · 700–750 tiros/min · semi / automático (tecla B)',
    'Em automático é "praticamente incontrolável" (potência do cartucho): rajadas curtas. Ferrolho trava aberto quando vazio'],
});

Object.assign(DEFS.winchester, {
  family: 'lever', cls: 'rifle',
  sight: { rear: [-12.5, -1.1], front: [-54.7, -0.2] },
  ads: { D: 0.40, fov: 54 },
  stock: [0, -13, 37.7],
  grip: {
    R: { p: [3, -8.0, 12.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.5, -8.5, -14.0], fwd: [0.1, 0.1, -1], palm: [0.9, 0.4, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 7, reserve: 42, rpm: 70, modes: ['single'], minInterval: 0.2, kg: 3.1, vel: 759,
    rec: { z: 1.4, p: 44, y: 8 }, kick: 24, spread: { hip: 1.8, ads: 0.25 }, snd: 'lever3030', caliber: '.30-30 Winchester' },
  info: ['Winchester Modelo 1894 — carabina de ação por alavanca', '.30-30: magazine tubular de 7 + 1 na câmara · ~2.490 pés/s (759 m/s) · 3,1 kg',
    'Cada tiro exige operar a alavanca (ejeta, arma o cão e alimenta). Recarga pela portinhola lateral, um cartucho por vez'],
});

Object.assign(DEFS.carcano, {
  family: 'bolt_clip', cls: 'rifle',
  sight: { rear: [-11.0, 0.05], front: [-61.2, -0.9] },
  ads: { D: 0.40, fov: 54 },
  stock: [0, -9, 37.3],
  grip: {
    R: { p: [3, -6.5, 14.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.5, -7.0, -16.0], fwd: [0.1, 0.1, -1], palm: [0.9, 0.4, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 6, reserve: 36, rpm: 40, modes: ['single'], minInterval: 0.2, kg: 3.3, vel: 730,
    rec: { z: 1.6, p: 50, y: 7 }, kick: 26, spread: { hip: 2.0, ads: 0.2 }, snd: 'carcano', caliber: '6,5x52mm Carcano' },
  info: ['Carcano Modelo 1891 — fuzil de ferrolho (ação por ferrolho)', '6,5x52: clipe en-bloc de 6 cartuchos · ~730 m/s · 3,3 kg',
    'Cada tiro exige operar o ferrolho. O clipe inteiro entra por cima com o ferrolho aberto e é ejetado quando acaba'],
});

Object.assign(DEFS.l118a1, {
  family: 'bolt_mag', cls: 'rifle', scope: true,
  sight: { rear: [10.8, 0.2], front: [-60, 0.2] },
  ads: { D: 0.11, fov: 17, scope: true },
  stock: [0, -10, 44.4],
  grip: {
    R: { p: [3, -13.0, 18.5], fwd: FWD_R, palm: PALM_R, f: GR },
    L: { p: [-4.5, -12.5, -15.0], fwd: [0.1, 0.1, -1], palm: [0.9, 0.4, 0], f: F(0.0, 0.62, 0.7, 0.72, 0.7) },
  },
  stats: { mag: 10, reserve: 40, rpm: 40, modes: ['single'], minInterval: 0.2, kg: 6.5, vel: 850,
    rec: { z: 2.2, p: 62, y: 6 }, kick: 34, spread: { hip: 3.0, ads: 0.03 }, snd: 'sniper', caliber: '7.62x51mm NATO' },
  info: ['L118A1 (Accuracy International Arctic Warfare) — fuzil de precisão de ferrolho', '7,62x51: carregador de 10 · 850 m/s · alcance efetivo ~800 m · 6,5 kg',
    'Luneta com zoom: botão direito mira. Pesada (balança bastante e mira devagar). Cada tiro exige operar o ferrolho'],
});

/* ---------------------------------------------------------------- finalize */
export function finalize(def) {
  const M = def.model;
  if (def._done) return def; def._done = true;
  const s = M.scale;
  let ez = 0, ey = 0;   // posicao da nova origem, em cm, no espaco provisorio (z,y)
  def.pitch = 0;
  if (def.sight) {
    const [rz, ry] = def.sight.rear, [fz, fy] = def.sight.front;
    ez = rz; ey = ry + 0.1;
    // alvo do olho em y: 1 mm acima do topo da mira traseira
    M.eye = [M.eye[0] - (ez / 100) / s, M.eye[1] + (ey / 100) / s, M.eye[2]];
    def.pitch = Math.atan2(ey - fy, rz - fz) * 180 / Math.PI;   // + = cano para cima
  }
  // converte um ponto [x,y,z] cm provisorio -> metros no espaco-arma final (x dir, y cima, z tras)
  def.P = (a) => [a[0] / 100, (a[1] - ey) / 100, (a[2] - ez) / 100];
  def.G = {};
  for (const h of ['R', 'L']) { const g = def.grip[h]; def.G[h] = { p: def.P(g.p), fwd: g.fwd, palm: g.palm, f: g.f }; }
  def.stockW = def.stock ? def.P(def.stock) : null;
  return def;
}
for (const d of Object.values(DEFS)) finalize(d);
