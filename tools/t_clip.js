(async () => { const D = window.D, P = D.P, CL = D.CL; const out = {};
  const clips = CL.compileAll(D.vm);
  const name = window.__clip || 'draw';
  const from = name.startsWith('draw') ? P.unarmedStance() : P.armedStance(window.__ads||0, 0, window.__locked||false);
  const c = clips[name]; 
  const N = window.__n || 12; const view = window.__view || 'cam';
  const imgs = [];
  for (let i = 0; i < N; i++) { const t = c.dur * i / (N - 1); const p = from.clone(); CL.evalClip(c, t, p, from); if (name.startsWith('reload') && (window.__locked)) p.slide = Math.min(p.slide, 0.92); imgs.push(D.render(p, view)); }
  return Object.fromEntries(imgs.map((v, i) => ['f' + String(i).padStart(2, '0'), v]));
})()
