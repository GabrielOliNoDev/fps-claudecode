import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const out = {};
const L = new GLTFLoader();
const load = u => new Promise((res,rej)=>L.load(u,res,undefined,rej));
const [arms, gun] = await Promise.all([load('/assets/arms.glb'), load('/assets/pistol.glb')]);
const renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
renderer.setSize(900,600); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x667788);
scene.add(new THREE.HemisphereLight(0xffffff,0x444444,2)); const dl=new THREE.DirectionalLight(0xffffff,2); dl.position.set(1,2,3); scene.add(dl);
function info(name, root){
  root.updateMatrixWorld(true);
  const o={meshes:[],bones:[]};
  root.traverse(n=>{
    if(n.isSkinnedMesh){
      const g=n.geometry, j=g.attributes.skinIndex, w=g.attributes.skinWeight; const acc={};
      for(let i=0;i<j.count;i++)for(let k=0;k<4;k++){const wt=w.getComponent(i,k); if(wt>0){const b=n.skeleton.bones[j.getComponent(i,k)].name; acc[b]=(acc[b]||0)+wt;}}
      const top=Object.entries(acc).sort((a,b)=>b[1]-a[1]).slice(0,4).map(e=>e[0]+':'+e[1].toFixed(0));
      g.computeBoundingBox();
      o.meshes.push({name:n.name,mat:n.material.name,color:n.material.color&&n.material.color.getHexString(),verts:j.count,top,bb:[g.boundingBox.min.toArray().map(v=>+v.toFixed(2)),g.boundingBox.max.toArray().map(v=>+v.toFixed(2))]});
    }
    if(n.isBone){const p=new THREE.Vector3();n.getWorldPosition(p);o.bones.push(n.name+' '+p.toArray().map(v=>+v.toFixed(2)).join(','));}
  });
  const box=new THREE.Box3().setFromObject(root); o.box=[box.min.toArray(),box.max.toArray()];
  out[name]=o;
}
info('arms',arms.scene); info('gun',gun.scene);
console.log('INFO '+JSON.stringify(out));
window.__done=true;
// views
function shot(obj, cam){ scene.add(obj); renderer.render(scene,cam); scene.remove(obj); return renderer.domElement.toDataURL('image/png'); }
window.__shots={};
const b1=new THREE.Box3().setFromObject(arms.scene), c1=b1.getCenter(new THREE.Vector3()), s1=b1.getSize(new THREE.Vector3()).length();
const b2=new THREE.Box3().setFromObject(gun.scene), c2=b2.getCenter(new THREE.Vector3()), s2=b2.getSize(new THREE.Vector3()).length();
function views(name,obj,c,s){
  const cam=new THREE.PerspectiveCamera(40,900/600,0.01,1000);
  const dirs={front:[0,0,1],back:[0,0,-1],top:[0,1,0.001],side:[1,0,0],iso:[1,0.7,1]};
  for(const k in dirs){const d=new THREE.Vector3(...dirs[k]).normalize().multiplyScalar(s*1.3); cam.position.copy(c).add(d); cam.lookAt(c); cam.updateProjectionMatrix(); window.__shots[name+'_'+k]=shot(obj,cam);}
}
views('arms',arms.scene,c1,s1); views('gun',gun.scene,c2,s2);
window.__shotsReady=true;
