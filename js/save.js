(function () {
  const KEY = "shipidle-save";
  let data = null, ready = false;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const KEEP = ["act", "hull", "maxHull", "lanterns", "motors", "bunks", "turrets", "crew", "piratesSunk", "won"];
  function save() {
    if (!ready) return;
    const g = {}; KEEP.forEach(k => g[k] = game[k]);
    const placed = placedMeshes.map(m => ({ k: m.isGroup ? "stairs" : "boards", p: m.position.toArray(), r: [m.rotation.x, m.rotation.y, m.rotation.z, m.rotation.order] }));
    const pos = state.screen === "launch" && data ? data.pos : [fp.x, fp.y, fp.z, fp.yaw, fp.pitch];
    data = { inv: Object.assign({}, inv), g: g, br: breakResist, placed: placed, pos: pos };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function place() {
    if (!data || !data.pos) return;
    [fp.x, fp.y, fp.z, fp.yaw, fp.pitch] = data.pos; fp.vy = 0;
  }
  function restore() {
    if (!fpSc || !fpSheet || window.woodMat === fpSheet.material) return setTimeout(restore, 200);
    if (data) {
      Object.assign(inv, data.inv); Object.assign(game, data.g); breakResist = data.br || 0;
      (data.placed || []).forEach(o => {
        const m = buildPlaceableGeo(o.k);
        m.position.fromArray(o.p); m.rotation.set(o.r[0], o.r[1], o.r[2], o.r[3]);
        fpSc.add(m); placedMeshes.push(m);
      });
      rebuildDeckProps(); updateResourceUI(); updateHotbarUI(); updateStoryHUD(); place();
    }
    ready = true;
  }
  restore();
  document.getElementById("btn-play").addEventListener("click", () => setTimeout(place, 300));
  setInterval(save, 1500);
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

  const rings = [], geo = new THREE.RingGeometry(0.95, 1, 72);
  function wave(x, z, from, to) {
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, WATER_Y, z); fpSc.add(m);
      rings.push({ m: m, age: -i * 0.28, from: from, to: to });
    }
  }
  let ground = true, water = false, vy = 0, last = performance.now();
  (function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    if (!ready || state.screen === "launch") return;
    if (fp.inWater && !water) wave(fp.x, fp.z, 0.5, 8);
    else if (fp.onGround && !ground && vy < -3 && Math.abs(fp.x) <= SHEET && Math.abs(fp.z) <= SHEET) wave(0, 0, SHEET * 1.25, SHEET * 3.5);
    ground = fp.onGround; water = fp.inWater; vy = fp.vy;
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.age += dt;
      if (r.age < 0) continue;
      const u = r.age / 2.4;
      if (u >= 1) { fpSc.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
      r.m.scale.setScalar(r.from + (r.to - r.from) * u);
      r.m.material.opacity = 0.8 * (1 - u);
      r.m.position.y = WATER_Y + 0.35;
    }
  })(last);
})();
