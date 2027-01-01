(function () {
  const KEY = "shipidle-raid";
  let save = { night: 1, best: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const screen = document.getElementById("game-screen"), atk = document.getElementById("btn-br-attack");
  const chip = document.createElement("button"); chip.id = "raid-chip"; screen.appendChild(chip);
  const red = document.createElement("div"); red.id = "raid-red"; screen.appendChild(red);
  let sharks = [], active = false, wait = 120, cool = 0, gun = 0, shake = 0, ac = null;

  function sound(freq, len, type) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || "square"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq / 3, t + len);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len);
    } catch (e) {}
  }
  function model() {
    const g = new THREE.Group(), grey = new THREE.MeshStandardMaterial({ color: "#3b4d5e", roughness: 0.4, metalness: 0.3 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.SphereGeometry(0.6, 16, 12), grey, 0, 0, 0).scale.set(0.9, 0.75, 2.8);
    add(new THREE.ConeGeometry(0.35, 1.1, 4), grey, 0, 0.75, 0);
    add(new THREE.ConeGeometry(0.55, 1, 4), grey, 0, 0.15, -1.9).rotation.x = -Math.PI / 2;
    const eye = new THREE.MeshBasicMaterial({ color: "#ff2a2a" });
    [-0.35, 0.35].forEach(x => add(new THREE.SphereGeometry(0.09, 8, 8), eye, x, 0.15, 1.25));
    return g;
  }
  function start() {
    if (active || !fpSc) return;
    active = true; state.isNight = true;
    const n = Math.min(1 + Math.floor(save.night / 2), 4);
    for (let i = 0; i < n; i++) {
      const m = model(), a = Math.random() * 6.28, hp = 60 + save.night * 20;
      fpSc.add(m); sharks.push({ m: m, a: a, d: 18 + i * 5, hp: hp, max: hp, cd: 2, flash: 0 });
    }
    toast("Night " + save.night + ": they are coming!"); sound(110, 1.2, "sawtooth");
  }
  function hurt(s, dmg) {
    s.hp -= dmg; s.flash = 0.2; s.d += 0.7;
    if (window.addRipple) addRipple(s.m.position.x, s.m.position.z, 0.25, false);
    if (s.hp > 0) return;
    fpSc.remove(s.m); sharks.splice(sharks.indexOf(s), 1);
    addInv("money", 10); toast("Shark down! +10 Money"); sound(500, 0.4);
    if (!sharks.length) win();
  }
  function end() {
    sharks.forEach(s => fpSc.remove(s.m)); sharks = [];
    active = false; state.isNight = false; wait = 120; store();
  }
  function win() {
    const n = save.night;
    addInv("boards", 8 + n * 2); addInv("metal", 2 + n); addInv("copper", 1 + n); addInv("money", 10 * n);
    save.best = Math.max(save.best, n); save.night++;
    game.hull = Math.min(game.maxHull, game.hull + 40); updateStoryHUD();
    toast("You survived night " + n + "! Loot collected"); sound(880, 0.8, "triangle"); end();
  }
  function lose() {
    inv.boards = Math.floor((inv.boards || 0) / 2); updateResourceUI(); updateHotbarUI();
    save.night = 1; game.hull = 50; updateStoryHUD();
    toast("Your raft was wrecked. Best: " + save.best + " nights"); end();
  }
  function bite() {
    game.hull = Math.max(0, game.hull - 7); updateStoryHUD(); shake = 0.4; sound(80, 0.35, "sawtooth");
    if (placedMeshes.length && Math.random() < 0.25 * (1 - breakResist)) { fpSc.remove(placedMeshes.pop()); toast("A shark broke a piece!"); }
    if (game.hull <= 0) lose();
  }
  atk.addEventListener("pointerdown", () => {
    if (!active || cool > 0) return;
    cool = 0.45; sound(220, 0.12);
    let best = null, d = 8;
    sharks.forEach(s => { const x = Math.hypot(s.m.position.x - fp.x, s.m.position.z - fp.z); if (x < d) { d = x; best = s; } });
    if (best) { shake = 0.2; sound(160, 0.25, "sawtooth"); hurt(best, 25); } else toast("Too far. Wait for it to come close");
  });
  chip.onclick = e => { e.stopPropagation(); start(); };

  let last = Date.now();
  setInterval(() => {
    const now = Date.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (state.screen === "launch" || fp.paused || !fpSc) return;
    cool -= dt; shake = Math.max(0, shake - dt);
    screen.style.transform = shake > 0 ? "translate(" + (Math.random() - 0.5) * 30 * shake + "px," + (Math.random() - 0.5) * 30 * shake + "px)" : "";
    red.style.opacity = shake > 0 ? shake * 2 : 0;
    if (!active) {
      wait -= dt;
      chip.textContent = "Night " + save.night + " in " + Math.ceil(wait) + "s · Raft " + Math.round(game.hull) + "%";
      if (wait <= 0) start();
      return;
    }
    atk.classList.remove("hidden");
    const t = fp.lastT / 1000;
    sharks.slice().forEach(s => {
      if (!active) return;
      const edge = SHEET + 1.6;
      if (s.d > edge) { s.d -= dt * (2.2 + save.night * 0.2); s.a += dt * 0.25; }
      else { s.cd -= dt; if (s.cd <= 0) { s.cd = 3; bite(); } }
      if (!active) return;
      const x = Math.cos(s.a) * s.d, z = Math.sin(s.a) * s.d, lunge = s.d <= edge && s.cd < 0.5 ? 0.8 : 0;
      s.flash -= dt;
      s.m.position.set(x, WATER_Y + waveH(x, z, t) + lunge - 0.05, z);
      s.m.rotation.set(-lunge * 0.4, Math.atan2(-x, -z), Math.sin(t * 6) * 0.1);
      s.m.scale.setScalar(s.flash > 0 ? 1.25 : 1);
    });
    if (!active) return;
    gun -= dt;
    if (game.turrets > 0 && gun <= 0 && sharks.length) { gun = 2; sound(320, 0.15); hurt(sharks[0], 8 * Math.min(game.turrets, 2)); }
    if (active) chip.textContent = "Raft " + Math.round(game.hull) + "% · " + sharks.map(s => "Shark " + Math.max(0, Math.round(s.hp / s.max * 100)) + "%").join(" · ");
  }, 33);
})();
