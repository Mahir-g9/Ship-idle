(function () {
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
  function box(g, w, h, d, c, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === "string" ? mat(c) : c);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  }
  function person(p) {
    const shirt = p.children[0].material.color.getStyle();
    p.clear();
    [-0.13, 0.13].forEach(x => box(p, 0.18, 0.55, 0.2, "#27364a", x, 0.28, 0));
    box(p, 0.52, 0.55, 0.3, shirt, 0, 0.83, 0);
    [-0.35, 0.35].forEach(x => { box(p, 0.15, 0.4, 0.17, shirt, x, 0.88, 0); box(p, 0.13, 0.16, 0.15, "#e8b48a", x, 0.6, 0); });
    box(p, 0.36, 0.34, 0.34, "#e8b48a", 0, 1.3, 0);
    box(p, 0.4, 0.12, 0.38, "#4a2b14", 0, 1.5, 0);
    [-0.08, 0.08].forEach(x => box(p, 0.05, 0.05, 0.02, "#111111", x, 1.33, 0.18));
    p.userData.home = p.position.clone();
  }
  function bunk(m) {
    const g = new THREE.Group(), wood = window.woodMat || mat("#8a5a2c");
    g.position.set(m.position.x, 0.14, m.position.z);
    box(g, 1.7, 0.16, 0.95, wood, 0, 0.24, 0);
    [-0.8, 0.8].forEach(x => [-0.42, 0.42].forEach(z => box(g, 0.12, 0.32, 0.12, wood, x, 0.16, z)));
    box(g, 0.12, 0.6, 0.95, wood, -0.85, 0.48, 0);
    box(g, 1.55, 0.16, 0.85, "#e9e4d8", 0.02, 0.39, 0);
    box(g, 0.95, 0.06, 0.88, "#2f6690", 0.33, 0.49, 0);
    box(g, 0.34, 0.12, 0.6, "#ffffff", -0.57, 0.52, 0);
    g.userData.bunk = true;
    return g;
  }
  const old = rebuildDeckProps;
  rebuildDeckProps = function () {
    old();
    if (!fpSheet) return;
    crewMeshes.forEach(person);
    deckProps = deckProps.map(m => {
      if (!(m.isMesh && m.geometry.parameters.width === 1.6)) return m;
      const g = bunk(m); fpSheet.remove(m); fpSheet.add(g); return g;
    });
  };
  if (fpSheet) rebuildDeckProps();
  function block(o, hx, hz, push) {
    const p = o.position, dx = fp.x - p.x, dz = fp.z - p.z;
    const ox = hx + 0.3 - Math.abs(dx), oz = hz + 0.3 - Math.abs(dz);
    if (ox <= 0 || oz <= 0) return;
    const sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1;
    if (ox < oz) { fp.x += sx * ox * (1 - push); p.x -= sx * ox * push; }
    else { fp.z += sz * oz * (1 - push); p.z -= sz * oz * push; }
  }
  let last = performance.now();
  (function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    document.body.classList.toggle("swimming", !!fp.inWater);
    if (!fpSheet || state.screen === "launch" || fp.paused || fp.inWater || fp.y - 1.7 > fpSheet.position.y + 0.8) return;
    deckProps.forEach(m => {
      if (m.userData.bunk) block(m, 0.88, 0.48, 0);
      else if (m.isMesh) block(m, 0.5, 0.45, 0);
      else block(m, 0.1, 0.1, 0);
    });
    crewMeshes.forEach(c => {
      block(c, 0.3, 0.25, 0.6);
      const h = c.userData.home;
      if (h && Math.hypot(fp.x - c.position.x, fp.z - c.position.z) > 1.2) c.position.lerp(h, Math.min(1, dt * 1.5));
      c.position.x = Math.max(-SHEET + 0.3, Math.min(SHEET - 0.3, c.position.x));
      c.position.z = Math.max(-SHEET + 0.3, Math.min(SHEET - 0.3, c.position.z));
      c.rotation.y = Math.atan2(fp.x - c.position.x, fp.z - c.position.z);
    });
  })(last);
})();
