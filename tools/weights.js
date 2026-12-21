import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const L = new GLTFLoader();
const gun = await new Promise((r,j)=>L.load('/assets/pistol.glb',r,undefined,j));
const out=[];
gun.scene.traverse(n=>{ if(!n.isSkinnedMesh) return;
  const g=n.geometry, si=g.attributes.skinIndex, sw=g.attributes.skinWeight; const idx=g.index; 
  let rigid=0, mixed=0; const byBone={};
  for(let i=0;i<si.count;i++){ let best=0,bw=0; for(let k=0;k<4;k++){const w=sw.getComponent(i,k); if(w>bw){bw=w;best=si.getComponent(i,k);} }
    if(bw>0.99) rigid++; else mixed++; const b=n.skeleton.bones[best].name; byBone[b]=(byBone[b]||0)+1; }
  out.push({mesh:n.name,mat:n.material.name,verts:si.count,tris:idx?idx.count/3:si.count/3,rigid,mixed,byBone});
});
// root info
const m=[]; gun.scene.traverse(n=>{ if(n.isBone||n.name.startsWith('Armature')||n.name.startsWith('GLTF')||n.name=='root'||n.name=='Sketchfab_model'){ m.push(n.name+' pos='+n.position.toArray().map(v=>+v.toFixed(3))+' quat='+n.quaternion.toArray().map(v=>+v.toFixed(3))+' scl='+n.scale.toArray().map(v=>+v.toFixed(3)));}});
console.log('INFO '+JSON.stringify({out,m},null,0));
window.__shotsReady=true; window.__shots={};
