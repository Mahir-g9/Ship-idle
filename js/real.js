(function () {
  const R = (a, b) => a + Math.random() * (b - a);
  const canvas = n => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
  function woodCanvas() {
    const N = 1024, c = canvas(N), g = c.getContext("2d"), rows = 12, h = N / rows;
    function nail(x, y) {
      g.fillStyle = "rgba(70,30,8,.45)"; g.beginPath(); g.ellipse(x + 2, y + 5, 8, 11, 0, 0, 7); g.fill();
      const s = g.createRadialGradient(x - 2, y - 2, 1, x, y, 6);
      s.addColorStop(0, "#d9dde0"); s.addColorStop(.5, "#6d6a68"); s.addColorStop(1, "#241c18");
      g.fillStyle = s; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
    }
    function plank(x, y, w) {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      const hue = R(22, 33), sat = R(34, 55), lit = R(29, 45);
      g.fillStyle = "hsl(" + hue + "," + sat + "%," + lit + "%)"; g.fillRect(x, y, w, h);
      for (let i = 0; i < 70; i++) {
        let py = y + R(0, h);
        g.strokeStyle = "hsla(" + hue + "," + sat + "%," + (Math.random() < .65 ? lit - R(8, 18) : lit + R(6, 16)) + "%," + R(.2, .6) + ")";
        g.lineWidth = R(.5, 2.4); g.beginPath(); g.moveTo(x, py);
        for (let px = x; px <= x + w + 32; px += 32) { py += R(-1.4, 1.4); g.lineTo(px, py); }
        g.stroke();
      }
      if (Math.random() < .6) {
        const kx = x + R(30, Math.max(31, w - 30)), ky = y + R(18, h - 18);
        for (let r = 12; r > 1; r -= 2.5) { g.strokeStyle = "rgba(45,22,8," + (.9 - r / 18) + ")"; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, r * 1.8, r * .8, 0, 0, 7); g.stroke(); }
      }
      g.strokeStyle = "rgba(25,12,4,.7)"; g.lineWidth = 1.5;
      let cx = Math.random() < .5 ? x : x + w, cy = y + R(20, h - 20); const d = cx === x ? 1 : -1;
      g.beginPath(); g.moveTo(cx, cy);
      for (let i = 0; i < 6; i++) { cx += d * R(6, 16); cy += R(-3, 3); g.lineTo(cx, cy); }
      g.stroke();
      g.fillStyle = "rgba(255,225,180,.28)"; g.fillRect(x, y + 3, w, 3);
      g.fillStyle = "#1d1008"; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);
      [x + 20, x + w - 18].forEach(nx => { nail(nx, y + h * .28); nail(nx, y + h * .72); });
      g.restore();
    }
    for (let r = 0; r < rows; r++) {
      let x = 0;
      while (x < N) { let w = R(280, 620); if (N - x - w < 200) w = N - x; plank(x, r * h, w); x += w; }
    }
    return c;
  }
  function rippleCanvas() {
    const N = 256, c = canvas(N), g = c.getContext("2d"), img = g.createImageData(N, N), w = [];
    for (let i = 0; i < 14; i++) { const fx = Math.round(R(-8, 8)), fy = Math.round(R(-8, 8)); w.push([fx, fy, R(0, 6.28), 1 / (1 + Math.hypot(fx, fy))]); }
    const H = (x, y) => w.reduce((s, k) => s + k[3] * Math.sin((k[0] * x + k[1] * y) / N * 6.2832 + k[2]), 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 5, dy = (H(x, y + 1) - H(x, y - 1)) * 5, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      img.data[i] = 128 - dx / l * 127; img.data[i + 1] = 128 + dy / l * 127; img.data[i + 2] = 128 + 127 / l; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  }
  function start() {
    if (!fpSheet || !fpSea) return requestAnimationFrame(start);
    const tex = new THREE.CanvasTexture(woodCanvas()); tex.anisotropy = 8;
    const deck = fpSheet.material;
    deck.map = tex; deck.bumpMap = tex; deck.bumpScale = .05; deck.roughness = .72; deck.needsUpdate = true;
    const small = tex.clone(); small.repeat.set(.34, .34); small.needsUpdate = true;
    window.woodMat = deck.clone(); window.woodMat.map = window.woodMat.bumpMap = small;

    const ripple = new THREE.CanvasTexture(rippleCanvas());
    ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping; ripple.repeat.set(28, 28);
    const sea = fpSea.material;
    sea.normalMap = ripple; sea.normalScale.set(.45, .45); sea.roughness = .1; sea.opacity = .86; sea.needsUpdate = true;

    const wc = canvas(256), w = wc.getContext("2d");
    w.fillStyle = "#000"; w.fillRect(0, 0, 256, 256);
    const wetTex = new THREE.CanvasTexture(wc);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(SHEET * 2, SHEET * 2), new THREE.MeshStandardMaterial({ color: "#120a05", alphaMap: wetTex, transparent: true, opacity: .55, roughness: .05, metalness: .3, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2; wet.position.y = .143; fpSheet.add(wet);
    function soak(x, z, r, a) {
      const px = (x + SHEET) / (SHEET * 2) * 256, py = (z + SHEET) / (SHEET * 2) * 256;
      const s = w.createRadialGradient(px, py, 0, px, py, r);
      s.addColorStop(0, "rgba(255,255,255," + a + ")"); s.addColorStop(1, "rgba(255,255,255,0)");
      w.fillStyle = s; w.fillRect(px - r, py - r, r * 2, r * 2);
    }
    const geo = new THREE.SphereGeometry(.045, 10, 8);
    const water = new THREE.MeshStandardMaterial({ color: "#dff3ff", transparent: true, opacity: .6, roughness: .02, metalness: .6 });
    const drops = [];
    function splashAboard() {
      const side = Math.floor(R(0, 4)), along = R(-SHEET, SHEET), inn = SHEET - R(.1, 1.2);
      const x = side === 0 ? inn : side === 1 ? -inn : along, z = side === 2 ? inn : side === 3 ? -inn : along;
      soak(x, z, R(12, 26), .8);
      for (let i = 0; i < 7 && drops.length < 70; i++) {
        const m = new THREE.Mesh(geo, water), s = R(.5, 1.4);
        m.position.set(x + R(-.35, .35), .155, z + R(-.35, .35)); m.scale.set(s, s * .45, s);
        fpSheet.add(m); drops.push({ m: m, vx: R(-.3, .3), vz: R(-.3, .3), life: R(5, 10) });
      }
    }
    let last = performance.now(), next = 1, upload = 0;
    (function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
      if (state.screen === "launch") return;
      wet.visible = window.GFX !== "low";
      if (!wet.visible) { drops.splice(0).forEach(d => fpSheet.remove(d.m)); return; }
      ripple.offset.x = (now * .000018) % 1; ripple.offset.y = (now * .000011) % 1;
      next -= dt;
      if (next <= 0) { splashAboard(); next = R(.8, 2.4) / (1 + state.waveBoost * 3) * (window.GFX === "medium" ? 2.5 : 1); }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i], p = d.m.position;
        d.vx += -fpSheet.rotation.z * 14 * dt; d.vz += fpSheet.rotation.x * 14 * dt;
        d.vx *= .97; d.vz *= .97; p.x += d.vx * dt; p.z += d.vz * dt; d.life -= dt;
        soak(p.x, p.z, 3.5, .25);
        if (d.life <= 0 || Math.abs(p.x) > SHEET || Math.abs(p.z) > SHEET) { fpSheet.remove(d.m); drops.splice(i, 1); }
      }
      upload += dt;
      if (upload > .12) { w.fillStyle = "rgba(0,0,0,.018)"; w.fillRect(0, 0, 256, 256); wetTex.needsUpdate = true; upload = 0; }
    })(last);
  }
  start();
})();
