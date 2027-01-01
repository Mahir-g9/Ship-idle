(function () {
  function deckTop(x, z) {
    return fpSheet.position.y + 0.14 - Math.sin(fpSheet.rotation.x) * z + Math.sin(fpSheet.rotation.z) * x;
  }
  function support(m) {
    const p = m.position;
    let top = Math.abs(p.x) <= SHEET && Math.abs(p.z) <= SHEET ? deckTop(p.x, p.z) : -99;
    placedMeshes.forEach(o => {
      if (o !== m && o.position.y < p.y - 0.08 && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 1.5) top = Math.max(top, o.position.y + 0.08);
    });
    return top;
  }
  function move(m, dt, t) {
    const u = m.userData, p = m.position;
    if (u.vx === undefined) { u.vx = 0; u.vy = 0; u.vz = 0; u.spin = 0; }
    const feet = fp.y - 1.7, dx = p.x - fp.x, dz = p.z - fp.z, d = Math.hypot(dx, dz);
    if (d < 1.4 && d > 0.01 && p.y > feet - 0.5 && p.y < feet + 1.5) {
      u.loose = true; u.vx += dx / d * 9 * dt; u.vz += dz / d * 9 * dt; u.spin += (dx - dz) * 1.5 * dt;
    }
    const top = support(m), water = WATER_Y + waveH(p.x, p.z, t);
    if (!u.loose && p.y - Math.max(top, water) > 0.4) u.loose = true;
    if (!u.loose) return;
    let tx = 0, tz = 0;
    if (top > water && p.y <= top + 0.12 && u.vy <= 0) {
      p.y = top + (m.isGroup ? 0.14 : 0.08); u.vy = 0;
      u.vx *= 1 - 3 * dt; u.vz *= 1 - 3 * dt; u.spin *= 1 - 3 * dt;
    } else if (p.y <= water + 0.1) {
      if (u.vy < -3 && window.addRipple) addRipple(p.x, p.z, 0.2, false);
      u.vy += ((water + 0.04 - p.y) * 30 - u.vy * 5) * dt;
      const sx = (waveH(p.x + 0.8, p.z, t) - waveH(p.x - 0.8, p.z, t)) / 1.6;
      const sz = (waveH(p.x, p.z + 0.8, t) - waveH(p.x, p.z - 0.8, t)) / 1.6;
      tx = -Math.atan(sz); tz = Math.atan(sx);
      u.vx -= sx * 2 * dt; u.vz -= sz * 2 * dt;
      u.vx *= 1 - 0.8 * dt; u.vz *= 1 - 0.8 * dt; u.spin *= 1 - 0.6 * dt;
    } else u.vy -= 12 * dt;
    p.x += u.vx * dt; p.y += u.vy * dt; p.z += u.vz * dt;
    if (m.rotation.order !== "YXZ") m.rotation.reorder("YXZ");
    const k = Math.min(1, 4 * dt);
    m.rotation.x += (tx - m.rotation.x) * k; m.rotation.z += (tz - m.rotation.z) * k; m.rotation.y += u.spin * dt;
  }
  let last = performance.now(), slow = 0, done = "";
  function quality() {
    const ultra = window.GFX === "ultra";
    placedMeshes.forEach(m => m.traverse(o => { o.castShadow = ultra; o.receiveShadow = ultra; }));
    if (done === window.GFX) return;
    done = window.GFX;
    let sun = null;
    fpSc.traverse(o => { if (o.isDirectionalLight) sun = o; });
    if (sun) {
      sun.castShadow = done !== "low";
      sun.shadow.mapSize.set(ultra ? 2048 : 1024, ultra ? 2048 : 1024);
      const c = sun.shadow.camera;
      c.left = c.bottom = -12; c.right = c.top = 12; c.updateProjectionMatrix();
      sun.shadow.bias = -0.002;
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    [fpSheet.material, window.woodMat].forEach(m => {
      if (m && m.map) { m.map.anisotropy = ultra ? fpR.capabilities.getMaxAnisotropy() : 4; m.map.needsUpdate = true; }
    });
    fpSheet.castShadow = fpSheet.receiveShadow = true;
  }
  (function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    if (!fpSc || !fpSheet || state.screen === "launch" || fp.paused) return;
    slow += dt;
    if (slow > 0.5) { slow = 0; quality(); }
    const t = fp.lastT / 1000;
    const set = new Set(), h = m => m.isGroup ? 0.14 : 0.08;
    placedMeshes.forEach(m => {
      const p = m.position;
      if (Math.abs(p.x) <= SHEET + 1.4 && Math.abs(p.z) <= SHEET + 1.4 && Math.abs(p.y - deckTop(p.x, p.z) - h(m)) < 0.25) set.add(m);
    });
    for (let more = true; more;) {
      more = false;
      placedMeshes.forEach(m => {
        if (set.has(m)) return;
        for (const o of set) {
          if (Math.hypot(o.position.x - m.position.x, o.position.z - m.position.z) < 1.9 && Math.abs(o.position.y - m.position.y) < 0.6) { set.add(m); more = true; break; }
        }
      });
    }
    placedMeshes.forEach(m => {
      if (!set.has(m)) return move(m, dt, t);
      const p = m.position, top = deckTop(p.x, p.z);
      p.y = top + h(m) + Math.max(0, Math.round((p.y - top - h(m)) / 0.32)) * 0.32;
      m.userData.loose = false;
      if (Math.abs(m.rotation.x) < 0.3) { m.rotation.x = fpSheet.rotation.x; m.rotation.z = fpSheet.rotation.z; }
    });
  })(last);
})();
