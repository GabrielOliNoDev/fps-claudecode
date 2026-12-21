import * as THREE from 'three';
import { V3 } from './util.js';

/**
 * Converte o GLB da pistola (esqueleto "rigido": cada vertice 100% num osso)
 * em pecas independentes (Object3D normais). Assim animamos slide, cao,
 * gatilho e carregador como corpos rigidos, sem depender de skinning.
 *
 * Unidades do modelo: ~4.8 unidades de comprimento, cano em +X, topo em +Y.
 */
const PART_OF_BONE = {
  gun_11: 'frame', barrel_4: 'frame', sliderelease_7: 'frame',
  slide_3: 'slide', safety_2: 'slide',
  hammer_5: 'hammer', trigger_6: 'trigger',
  mag_10: 'mag', bullet_8: 'mag', bullets_9: 'mag',
};
const PIVOT_BONE = { frame: null, slide: 'slide_3', hammer: 'hammer_5', trigger: 'trigger_6', mag: 'mag_10' };

// Acabamento (o GLB so traz cores chapadas)
const MATS = {
  'Material.001': { metalness: 0.85, roughness: 0.32 }, // slide
  'Material.002': { metalness: 0.75, roughness: 0.38 }, // frame
  'Material.003': { metalness: 0.1, roughness: 0.75 },  // empunhadura (polimero)
  'Material.004': { metalness: 0.8, roughness: 0.4 },
  'Material.005': { metalness: 0.8, roughness: 0.35 },
  'Material.006': { metalness: 0.8, roughness: 0.4 },
  'Material.007': { metalness: 0.9, roughness: 0.3 },
  Material: { metalness: 0.2, roughness: 0.6 },
  sights: { metalness: 0.3, roughness: 0.5 },
  'Material.008': { metalness: 0.95, roughness: 0.28 }, // latao
  'Material.009': { metalness: 0.9, roughness: 0.35 },
  'Material.010': { metalness: 0.9, roughness: 0.3 },
};

export function buildPistol(gltf) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);

  const bonePos = {};
  scene.traverse((o) => {
    if (o.isBone) bonePos[o.name] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  });

  // part -> material.uuid -> buffers
  const buckets = {};
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const g = mesh.geometry;
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, si = g.attributes.skinIndex;
    const idx = g.index;
    const tris = idx ? idx.count / 3 : pos.count / 3;
    const bones = mesh.skeleton.bones;
    for (let t = 0; t < tris; t++) {
      const i = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k));
      const bone = bones[si.getX(i[0])].name;
      const part = PART_OF_BONE[bone] || 'frame';
      const key = part + '|' + mesh.material.uuid;
      const b = (buckets[key] ||= { part, mat: mesh.material, p: [], n: [], u: [] });
      for (const v of i) {
        b.p.push(pos.getX(v), pos.getY(v), pos.getZ(v));
        b.n.push(nor.getX(v), nor.getY(v), nor.getZ(v));
        if (uv) b.u.push(uv.getX(v), uv.getY(v));
      }
    }
  });

  const group = new THREE.Group();
  group.name = 'pistol';
  const parts = {};
  const pivots = {};
  for (const name of Object.keys(PIVOT_BONE)) {
    const g = new THREE.Group();
    g.name = name;
    const pv = PIVOT_BONE[name] ? bonePos[PIVOT_BONE[name]].clone() : V3(0, 0, 0);
    g.position.copy(pv);
    pivots[name] = pv;
    parts[name] = g;
    group.add(g);
  }

  for (const key in buckets) {
    const b = buckets[key];
    const pv = pivots[b.part];
    const arr = new Float32Array(b.p);
    for (let i = 0; i < arr.length; i += 3) { arr[i] -= pv.x; arr[i + 1] -= pv.y; arr[i + 2] -= pv.z; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3));
    if (b.u.length) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.u), 2));
    const mat = b.mat.clone();
    const o = MATS[mat.name];
    if (o) Object.assign(mat, o);
    mat.skinning = undefined;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    parts[b.part].add(m);
  }

  return { group, parts, pivots };
}

/** Clona so a peca do carregador (para a mao / queda no chao). */
export function cloneMag(gun) {
  const g = new THREE.Group();
  gun.parts.mag.traverse((o) => {
    if (o.isMesh) {
      const m = new THREE.Mesh(o.geometry, o.material);
      g.add(m);
    }
  });
  return g;
}
