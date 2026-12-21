(() => { const D = window.D, P = D.P; const out = {};
  const a = P.armedStance(0, 0);
  for (const v of ['cam','q3','tp']) out['hip_'+v] = D.render(a, v);
  const u = P.unarmedStance();
  for (const v of ['cam','q3','tp']) out['un_'+v] = D.render(u, v);
  const sp = P.armedStance(0, 1);
  for (const v of ['cam']) out['sp_'+v] = D.render(sp, v);
  return out; })()
