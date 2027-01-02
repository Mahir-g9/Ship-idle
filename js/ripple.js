(function () {
  let list = [];
  window.addRipple = function (x, z, amp, raft) {
    list.push({ x: x, z: z, amp: amp, raft: raft, t: performance.now(), age: 0 });
    if (list.length > 6) list.shift();
  };
  window.rippleH = function (x, z) {
    let h = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const r = s.raft ? Math.hypot(Math.max(Math.abs(x) - SHEET, 0), Math.max(Math.abs(z) - SHEET, 0)) : Math.hypot(x - s.x, z - s.z);
      const d = r - s.age * 3.2;
      if (d > 2 || d < -3) continue;
      h += s.amp * Math.exp(-s.age * 0.7 - d * d * 0.6) * Math.cos(d * 3.5) / Math.sqrt(1 + r * 0.25);
    }
    return h;
  };
  function seaSegs() {
    const slider = document.getElementById("water-faces-slider");
    try {
      if (window.GFX === "ultra" && fp.faceIdx !== 3 && !localStorage.getItem("shipidle-faces")) {
        slider.value = 3; slider.dispatchEvent(new Event("input"));
        localStorage.setItem("shipidle-faces", "1");
      }
    } catch (e) {}
    const n = window.GFX === "ultra" ? [96, 160, 214, 320][fp.faceIdx] : window.GFX === "low" ? 96 : 160;
    const label = document.getElementById("water-faces-val"), text = "≈" + Math.round(Math.pow(n / 21.6, 2)) + " faces/m² near raft";
    if (label && label.textContent !== text) label.textContent = text;
    return n;
  }
  function dense() {
    const n = seaSegs();
    if (fpSea.geometry.userData.n === n) return;
    const g = new THREE.PlaneGeometry(180, 180, n, n), p = g.attributes.position, uv = g.attributes.uv;
    const bend = v => { const u = v / 90; return 90 * (0.12 * u + 0.88 * u * u * u); };
    for (let i = 0; i < p.count; i++) {
      const x = bend(p.getX(i)), y = bend(p.getY(i));
      p.setXY(i, x, y); uv.setXY(i, x / 180 + 0.5, y / 180 + 0.5);
    }
    g.userData.n = n; fpSea.geometry.dispose(); fpSea.geometry = g;
    fpSea.material.envMapIntensity = 1.15;
  }
  (function tick() {
    requestAnimationFrame(tick);
    const now = performance.now();
    list.forEach(s => s.age = (now - s.t) / 1000);
    list = list.filter(s => s.age < 5);
    if (fpSea) dense();
  })();
})();
