(function () {
  const H = 1.8, KEY = "shipidle-fit";
  const isWall = m => !m.isGroup && Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(m.userData.l.q).y) < 0.1;
  const thin = q => Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(q).x) > 0.5 ? "x" : "z";
  const row = y => 0.14 + Math.round((y - 0.9 - 0.14) / H) * H + 0.9;
  function wallFit(p, q) {
    const a = thin(q), b = a === "x" ? "z" : "x";
    p[a] = Math.round((p[a] - 0.9) / 1.8) * 1.8 + 0.9;
    p[b] = Math.round(p[b] / 1.8) * 1.8;
    p.y = row(p.y);
  }
  function ladderFit(p, q, from) {
    let best = null, d = 2;
    placedMeshes.forEach(m => {
      if (!m.userData.l || !isWall(m)) return;
      const x = m.userData.l.p.distanceTo(p);
      if (x < d) { d = x; best = m.userData.l; }
    });
    if (!best) return;
    const a = thin(best.q), b = a === "x" ? "z" : "x";
    p[a] = best.p[a] + (from[a] < best.p[a] ? -1 : 1) * 0.13;
    p[b] = best.p[b]; p.y = best.p.y;
    q.setFromEuler(new THREE.Euler(0, a === "x" ? Math.PI / 2 : 0, 0));
  }
  const old = tickGameplay;
  tickGameplay = function (dt, t) {
    old(dt, t);
    const l = ghostMesh && ghostMesh.userData.l;
    if (!heldItem || !l || !fpSheet) return;
    if (l.p.clone().applyMatrix4(fpSheet.matrixWorld).distanceTo(ghostMesh.position) > 0.01) return;
    if (heldItem === "boards" && window.buildMode === "wall") wallFit(l.p, l.q);
    else if (heldItem === "ladder") ladderFit(l.p, l.q, fpSheet.worldToLocal(new THREE.Vector3(fp.x, fp.y, fp.z)));
    else return;
    ghostMesh.position.copy(l.p).applyMatrix4(fpSheet.matrixWorld);
    ghostMesh.quaternion.copy(fpSheet.quaternion).multiply(l.q);
  };
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  const timer = setInterval(() => {
    if (state.screen === "launch" || !placedMeshes.every(m => m.userData.l)) return;
    clearInterval(timer);
    placedMeshes.filter(isWall).forEach(m => wallFit(m.userData.l.p, m.userData.l.q));
    placedMeshes.filter(m => m.userData.kind === "ladder").forEach(m => ladderFit(m.userData.l.p, m.userData.l.q, m.userData.l.p.clone()));
    localStorage.setItem(KEY, "1");
  }, 800);
})();
