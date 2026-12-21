import * as THREE from 'three';

/**
 * Extrai de um GLB riggado (pesos 100% rigidos) os triangulos em espaco MUNDO
 * na pose de repouso, agrupados por osso dominante + material.
 * Retorna { bones: {nome: Vector3 (posicao mundo)}, buckets: [{bone, mat, p[], n[], u[]}] }
 */
export function extractRest(gltf) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const bones = {};
  scene.traverse((o) => { if (o.isBone) bones[o.name] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); });

  const buckets = {};
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    mesh.skeleton.update();
    const g = mesh.geometry;
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const n = pos.count;
    const wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), wb = new Array(n);
    const v = new THREE.Vector3(), nv = new THREE.Vector3();
    const MW = mesh.matrixWorld;
    const bm = new THREE.Matrix4(), full = new THREE.Matrix4(), m3 = new THREE.Matrix3();
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, v);
      v.applyMatrix4(MW);
      wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z;
      // osso dominante
      let best = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      wb[i] = mesh.skeleton.bones[best].name;
      // normal: bind -> bone -> bindInv -> mundo (rigido)
      bm.fromArray(mesh.skeleton.boneMatrices, best * 16);
      full.copy(mesh.bindMatrixInverse).multiply(bm).multiply(mesh.bindMatrix).premultiply(MW);
      m3.setFromMatrix4(full);
      nv.set(nor.getX(i), nor.getY(i), nor.getZ(i)).applyMatrix3(m3).normalize();
      wn[i * 3] = nv.x; wn[i * 3 + 1] = nv.y; wn[i * 3 + 2] = nv.z;
    }
    const idx = g.index;
    const tris = idx ? idx.count / 3 : n / 3;
    for (let t = 0; t < tris; t++) {
      const i3 = [0, 1, 2].map((k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k));
      const bone = wb[i3[0]];
      const key = bone + '|' + mesh.material.uuid;
      const b = (buckets[key] ||= { bone, mat: mesh.material, p: [], n: [], u: [] });
      for (const i of i3) {
        b.p.push(wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2]);
        b.n.push(wn[i * 3], wn[i * 3 + 1], wn[i * 3 + 2]);
        if (uv) b.u.push(uv.getX(i), uv.getY(i));
      }
    }
  });
  return { bones, buckets: Object.values(buckets) };
}
