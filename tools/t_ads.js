(() => { const D = window.D, P = D.P; const out = {};
  const a = P.armedStance(1, 0);
  for (const v of ['cam','sR','sL','tp']) out[v] = D.render(a, v);
  return out; })()
