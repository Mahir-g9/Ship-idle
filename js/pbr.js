(function () {
  const R = (a, b) => a + Math.random() * (b - a), pool = [], N = 256;
  function canvas() { const c = document.createElement("canvas"); c.width = c.height = N; return c; }
  function wood() {
    const col = canvas(), hi = canvas(), g = col.getContext("2d"), h = hi.getContext("2d"), w = N / 4;
    for (let i = 0; i < 4; i++) {
      const x = i * w, hue = R(20, 34), lit = R(24, 48);
      g.fillStyle = "hsl(" + hue + "," + R(35, 58) + "%," + lit + "%)"; g.fillRect(x, 0, w, N);
      h.fillStyle = "#999"; h.fillRect(x, 0, w, N);
      for (let k = 0; k < 38; k++) {
        let px = x + R(2, w - 2); const dark = Math.random() < 0.65, t = R(0.4, 2);
        g.strokeStyle = "hsla(" + hue + ",45%," + (dark ? lit - 16 : lit + 14) + "%," + R(0.25, 0.75) + ")";
        h.strokeStyle = dark ? "rgba(40,40,40,.6)" : "rgba(220,220,220,.5)";
        g.lineWidth = h.lineWidth = t; g.beginPath(); h.beginPath(); g.moveTo(px, 0); h.moveTo(px, 0);
        for (let y = 16; y <= N; y += 16) { px = Math.max(x + 2, Math.min(x + w - 2, px + R(-1.6, 1.6))); g.lineTo(px, y); h.lineTo(px, y); }
        g.stroke(); h.stroke();
      }
      g.fillStyle = h.fillStyle = "#140a04"; g.fillRect(x, 0, 3, N); h.fillRect(x, 0, 3, N);
      [14, N - 14].forEach(y => {
        const s = g.createRadialGradient(x + w / 2 - 1, y - 1, 0, x + w / 2, y, 5);
        s.addColorStop(0, "#cfd3d6"); s.addColorStop(1, "#241a14");
        g.fillStyle = s; g.beginPath(); g.arc(x + w / 2, y, 5, 0, 7); g.fill();
        h.fillStyle = "#fff"; h.beginPath(); h.arc(x + w / 2, y, 5, 0, 7); h.fill();
      });
    }
    const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(hi);
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: map, bumpMap: bump, bumpScale: 0.03, roughness: 0.62, metalness: 0.03 });
  }
  function skin() {
    placedMeshes.forEach(m => {
      if (m.userData.skinned || m.userData.kind === "ladder") return;
      m.userData.skinned = true;
      const mat = pool.length < 96 ? wood() : pool[Math.floor(R(0, pool.length))];
      if (pool.length < 96) pool.push(mat);
      (m.isGroup ? m.children : [m]).forEach(o => o.material = mat);
    });
  }

  const time = { value: 0 };
  function cloth(bunk) {
    const old = bunk.children.find(o => o.material && o.material.color && o.material.color.getHexString() === "2f6690");
    if (!old) return;
    const n = window.GFX === "ultra" ? 256 : window.GFX === "low" ? 32 : 128;
    const geo = new THREE.PlaneGeometry(0.98, 1.14, n, n); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: "#2f6fa8", roughness: 0.92, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      s.uniforms.uT = time;
      s.vertexShader = "uniform float uT;\nfloat cloth(vec2 p){ float edge = max(abs(p.y) - 0.43, 0.0);" +
        " float fold = sin(p.x * 17.0 + sin(p.y * 9.0) * 2.0) * 0.012 + sin(p.y * 23.0 + p.x * 7.0) * 0.007 + sin(p.x * 41.0 - p.y * 31.0) * 0.003;" +
        " float wind = sin(uT * 2.3 + p.x * 8.0 + p.y * 5.0) * (0.005 + edge * 0.18);" +
        " return fold + wind - edge * 1.5 + 0.025 * cos(p.y * 3.6); }\n" +
        s.vertexShader
          .replace("#include <beginnormal_vertex>", "vec2 c = position.xz; vec3 objectNormal = normalize(vec3(cloth(c - vec2(0.006, 0.0)) - cloth(c + vec2(0.006, 0.0)), 0.012, cloth(c - vec2(0.0, 0.006)) - cloth(c + vec2(0.0, 0.006))));")
          .replace("#include <begin_vertex>", "vec3 transformed = position; transformed.y += cloth(position.xz);");
    };
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0.33, 0.52, 0); m.receiveShadow = true;
    bunk.remove(old); bunk.add(m);
  }

  let known = new Set(), broken = [], hull = game.hull, work = 0, told = false;
  function repair() {
    const now = new Set(placedMeshes);
    if (state.isNight && game.hull < hull) known.forEach(m => { if (!now.has(m)) broken.push(m); });
    known = now; hull = game.hull;
    if (state.isNight) return;
    if (!crewMeshes.length) {
      if (broken.length && !told) { told = true; toast("Build a Bunk to get a repair crew"); }
      return;
    }
    if (!broken.length) {
      if (game.hull < game.maxHull) { game.hull = Math.min(game.maxHull, game.hull + 0.1 * crewMeshes.length); updateStoryHUD(); }
      return;
    }
    const m = broken[0], c = crewMeshes[0], p = m.userData.l ? m.userData.l.p : m.position, edge = SHEET - 0.4;
    const x = Math.max(-edge, Math.min(edge, p.x)), z = Math.max(-edge, Math.min(edge, p.z));
    c.position.x += (x - c.position.x) * 0.08; c.position.z += (z - c.position.z) * 0.08;
    if (Math.hypot(x - c.position.x, z - c.position.z) > 0.6) return;
    c.rotation.x = Math.sin(time.value * 14) * 0.15;
    if (++work < 30) return;
    work = 0; c.rotation.x = 0; broken.shift();
    fpSc.add(m); placedMeshes.push(m); known.add(m); toast("Your crew repaired a piece");
  }

  (function frame(now) { requestAnimationFrame(frame); time.value = now / 1000; })(0);
  setInterval(() => {
    if (!fpSc || state.screen === "launch" || fp.paused) return;
    skin();
    deckProps.forEach(b => { if (b.userData.bunk && b.userData.detail !== window.GFX) { if (!b.userData.detail) cloth(b); b.userData.detail = window.GFX; } });
    repair();
  }, 100);
})();
