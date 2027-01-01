(function () {
  const rings = [], drops = [];
  const ringGeo = new THREE.RingGeometry(0.9, 1, 48), dropGeo = new THREE.SphereGeometry(0.05, 6, 6);
  let was = false, age = 9;
  const surf = (x, z, t) => WATER_Y + waveH(x, z, t);
  function impact(p) {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y, p.z);
      fpSc.add(m); rings.push({ m: m, age: -i * 0.22 });
    }
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(dropGeo, new THREE.MeshBasicMaterial({ color: "#e0f2fe", transparent: true, opacity: 0.9 }));
      const a = Math.random() * 6.28, jet = i < 12, s = jet ? Math.random() * 0.4 : 0.6 + Math.random() * 1.8;
      m.position.set(p.x, p.y + 0.05, p.z); m.scale.setScalar(0.5 + Math.random());
      fpSc.add(m); drops.push({ m: m, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: jet ? 3 + Math.random() * 2.5 : 1.2 + Math.random() * 2 });
    }
    age = 0;
  }
  const old = tickRodRope;
  tickRodRope = function (dt, t) {
    old(dt, t);
    if (!fpSc) return;
    if (rodState.inWater && !was) impact(rodState.pos);
    was = rodState.inWater;
    age += dt;
    if (rodState.inWater && age < 3) bobberMesh.position.y += Math.sin(age * 11) * 0.22 * Math.exp(-age * 1.6);
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.age += dt;
      if (r.age < 0) continue;
      const u = r.age / 2.2;
      if (u >= 1) { fpSc.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
      r.m.scale.setScalar(0.2 + u * 3.5);
      r.m.material.opacity = 0.75 * (1 - u);
      r.m.position.y = surf(r.m.position.x, r.m.position.z, t) + 0.1;
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], p = d.m.position;
      d.vy -= 12 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt;
      if (d.vy < 0 && p.y < surf(p.x, p.z, t)) { fpSc.remove(d.m); d.m.material.dispose(); drops.splice(i, 1); }
    }
  };
})();
