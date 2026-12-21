import esbuild from 'esbuild';
import fs from 'fs';
const b64 = (f) => fs.readFileSync(f).toString('base64');
const W = ['deagle','colt','m4a1','winchester','carcano','m14','scar','mp5sd','l118a1'];
let gen = `export const ARMS='${b64('assets/arms.glb')}';\nexport const PISTOL='${b64('assets/pistol.glb')}';\nexport const WEAPONS={`;
gen += W.map((n) => `${n}:'${b64('assets/weapons/' + n + '.glb')}'`).join(',') + '};\n';
fs.writeFileSync('src/assets.gen.js', gen);
const entry = process.argv[2] || 'src/main.js';
const out = process.argv[3] || 'dist/game.js';
await esbuild.build({ entryPoints: [entry], bundle: true, format: process.argv[2] ? 'esm' : 'iife', outfile: out, minify: false, target: 'es2022', logLevel: 'warning' });
if (!process.argv[2]) {
  const js = fs.readFileSync(out, 'utf8').replace(/<\/script>/g, '<\\/script>');
  const html = fs.readFileSync('src/index.template.html', 'utf8').replace('/*GAME*/', () => js);
  fs.writeFileSync('dist/fps-armas.html', html);
  console.log('ok dist/fps-armas.html', (html.length / 1e6).toFixed(2) + ' MB');
}
