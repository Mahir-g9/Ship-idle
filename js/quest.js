(function () {
  const KEY = "shipidle-quest";
  let q = { i: 0, crates: 0, fish: 0, opened: 0, gold: 0 };
  try { Object.assign(q, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) {} };
  const Q = [
    ["Catch 3 things with your rod", () => q.fish, 3, 5, 1],
    ["Place 3 pieces", () => placedMeshes.length, 3, 5, 1],
    ["Open a crate", () => q.opened, 1, 5, 0],
    ["Build a Lantern", () => game.lanterns, 1, 10, 1],
    ["Build a Motor", () => game.motors, 1, 15, 1],
    ["Grab a golden crate", () => q.gold, 1, 20, 1],
    ["Build a Bunk and get a crewmate", () => game.bunks, 1, 15, 1],
    ["Make 15 catches", () => q.fish, 15, 20, 2],
    ["Build a Turret", () => game.turrets, 1, 20, 2],
    ["Sink 2 pirate boats", () => game.piratesSunk, 2, 30, 2],
    ["Hold 60 money", () => inv.money, 60, 10, 3],
    ["Defeat the Leviathan", () => game.won ? 1 : 0, 1, 64, 5]
  ];
  const el = (tag, id, parent, cls) => { const e = document.createElement(tag); e.id = id; if (cls) e.className = cls; parent.appendChild(e); return e; };
  const scr = document.getElementById("game-screen");
  const btn = el("button", "btn-quest", document.querySelector(".game-top-right"), "icon-btn");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4h13l-3 4 3 4H5"/></svg>';
  const track = el("button", "q-track", scr), banner = el("div", "q-banner", scr);
  const modal = el("div", "q-modal", document.body, "modal-backdrop hidden");
  const pop = el("div", "q-pop", document.body, "hidden");
  function have(x) { return Math.min(x[2], x[1]()); }
  function panel() {
    modal.innerHTML = '<div class="modal-card q-card"><div class="modal-header"><h2 class="modal-title">Quests</h2><button class="close-btn" id="q-close">×</button></div>' +
      '<button class="menu-row-btn primary" id="q-open">Open crate (' + q.crates + ')</button><div class="q-list">' +
      Q.map((x, i) => '<div class="q-row' + (i < q.i ? " done" : i === q.i ? " now" : "") + '"><b>' + x[0] + '</b><span>' + (i < q.i ? "Done" : (i === q.i ? have(x) + "/" + x[2] + " · " : "") + x[3] + " money, " + x[4] + " crate") + '</span></div>').join("") + '</div></div>';
    modal.querySelector("#q-close").onclick = () => modal.classList.add("hidden");
    modal.querySelector("#q-open").onclick = open;
  }
  function show(title, text, gold) {
    pop.innerHTML = '<div class="q-box' + (gold ? " gold" : "") + '"><h3>' + title + '</h3><p>' + text + '</p></div>';
    pop.classList.remove("hidden");
    clearTimeout(pop.t); pop.t = setTimeout(() => pop.classList.add("hidden"), 2200);
  }
  function open() {
    if (q.crates < 1) return toast("No crates yet. Finish a quest!");
    q.crates--; q.opened++;
    const jack = Math.random() < 0.08, n = (a, b) => (a + Math.floor(Math.random() * (b - a + 1))) * (jack ? 5 : 1);
    const loot = { boards: n(3, 8), metal: n(1, 4), copper: n(1, 3), money: n(2, 8) };
    Object.keys(loot).forEach(k => addInv(k, loot[k]));
    show(jack ? "JACKPOT x5!" : "Crate opened", "+" + loot.boards + " Wood<br>+" + loot.metal + " Metal<br>+" + loot.copper + " Copper<br>+" + loot.money + " Money", jack);
    save(); panel();
  }
  btn.onclick = track.onclick = e => { e.stopPropagation(); panel(); modal.classList.remove("hidden"); };
  modal.onclick = e => { if (e.target === modal) modal.classList.add("hidden"); };
  const reel = triggerRodAction;
  triggerRodAction = function () { if (rodState.inWater) { q.fish++; save(); } reel(); };

  let gold = null, wait = 25, last = Date.now();
  function spawn() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), new THREE.MeshStandardMaterial({ color: "#ffc93c", metalness: 0.7, roughness: 0.25, emissive: "#7a5200" })));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.35, depthWrite: false }));
    beam.position.y = 7; g.add(beam);
    const a = Math.random() * 6.28, d = 8 + Math.random() * 4;
    g.position.set(Math.cos(a) * d, WATER_Y, Math.sin(a) * d);
    fpSc.add(g); gold = { m: g, left: 30 };
  }
  function end() { fpSc.remove(gold.m); gold = null; banner.textContent = ""; wait = 45 + Math.random() * 45; }
  setInterval(() => {
    const now = Date.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
    if (state.screen === "launch" || fp.paused || !fpSc) return;
    const x = Q[q.i];
    if (x && x[1]() >= x[2]) {
      q.i++; q.crates += x[4]; addInv("money", x[3]); save();
      show("Quest complete", x[0] + "<br>+" + x[3] + " Money, +" + x[4] + " crate", true);
      if (!modal.classList.contains("hidden")) panel();
    }
    const c = Q[q.i];
    track.textContent = c ? "Goal: " + c[0] + " (" + have(c) + "/" + c[2] + ")" : "All quests done!";
    if (!gold) { wait -= dt; if (wait <= 0) { spawn(); toast("Golden crate spotted!"); } return; }
    gold.left -= dt;
    const p = gold.m.position;
    p.y = WATER_Y + waveH(p.x, p.z, fp.lastT / 1000) + 0.25; gold.m.rotation.y += dt * 0.8;
    banner.textContent = "GOLDEN CRATE " + Math.ceil(gold.left) + "s";
    const hooked = rodState.inWater && Math.hypot(rodState.pos.x - p.x, rodState.pos.z - p.z) < 1.6;
    if (hooked || Math.hypot(fp.x - p.x, fp.z - p.z) < 1.6) {
      q.gold++; q.crates++; addInv("money", 15); save();
      show("GOLDEN CRATE!", "+15 Money, +1 crate", true); end();
    } else if (gold.left <= 0) { toast("The golden crate sank"); end(); }
  }, 50);
})();
