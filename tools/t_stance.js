(() => {
  const D = window.D, P = D.P; const out = {};
  const pHip = P.armedStance(0, 0);
  const pAds = P.armedStance(1, 0);
  out.hip_cam = D.render(pHip, 'cam');
  out.hip_side = D.render(pHip, 'side');
  out.hip_top = D.render(pHip, 'top');
  out.ads_cam = D.render(pAds, 'cam');
  out.ads_side = D.render(pAds, 'side');
  out.ads_top = D.render(pAds, 'top');
  out.un_cam = D.render(P.unarmedStance(), 'cam');
  out.un_q3 = D.render(P.unarmedStance(), 'q3');
  return out;
})()
