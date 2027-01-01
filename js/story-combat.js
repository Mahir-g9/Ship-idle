// === Complete Story, Crew, Combat & Boss Module v1.0.0 ===
const STORY_ACTS = [
  { id:1, name:"Act 1: Floating Square", goal:"Build 1 Lantern & 1 Motor" },
  { id:2, name:"Act 2: Castaway Reef",   goal:"Build 1 Bunk to recruit crew" },
  { id:3, name:"Act 3: The Iron Fog",    goal:"Build 1 Turret & sink 2 Pirates" },
  { id:4, name:"Act 4: The Maelstrom",   goal:"Defeat the Leviathan Boss!" }
];
const game = { act:1, hull:100, maxHull:100, lanterns:0, motors:0, bunks:0, turrets:0, crew:0, piratesSunk:0, bossActive:false, bossHp:0, bossMax:120, won:false, crewTick:0, pirateTick:12, fireCd:0 };
let crewMeshes = [], deckProps = [], pirates = [], bolts = [], bossMesh = null;

function updateStoryHUD() {
  const chip = $("story-chip"), hf = $("hull-fill"), ht = $("hull-txt");
  if (chip) chip.textContent = "";
  if (hf) hf.style.width = Math.max(0, (game.hull / game.maxHull) * 100).toFixed(0) + "%";
  if (ht) ht.textContent = "Hull " + Math.ceil(game.hull) + "%";
  const bw = $("boss-wrap");
  if (bw) {
    bw.classList.toggle("hidden", !game.bossActive);
    if (game.bossActive) {
      $("boss-fill").style.width = Math.max(0, (game.bossHp / game.bossMax) * 100).toFixed(0) + "%";
      $("boss-txt").textContent = "LEVIATHAN " + Math.ceil(game.bossHp) + "/" + game.bossMax;
    }
  }
}

function advanceActCheck() {
  if (game.act === 1 && game.lanterns >= 1 && game.motors >= 1) { game.act = 2; addInv("money", 5); toast("Act 2: Castaway Reef!"); }
  else if (game.act === 2 && game.bunks >= 1) { game.act = 3; addInv("metal", 4); addInv("copper", 2); toast("Act 3: The Iron Fog!"); }
  else if (game.act === 3 && game.turrets >= 1 && game.piratesSunk >= 2) { game.act = 4; spawnBoss(); toast("ACT 4: LEVIATHAN AWAKENS!"); }
  updateStoryHUD();
}

function rebuildDeckProps() {
  if (!fpSheet) return;
  for (const m of deckProps) fpSheet.remove(m);
  for (const m of crewMeshes) fpSheet.remove(m);
  deckProps = []; crewMeshes = [];
  for (let i = 0; i < Math.min(game.lanterns, 2); i++) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 6), new THREE.MeshStandardMaterial({ color:"#4a2e16" }));
    pole.position.y = 1.05; g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshBasicMaterial({ color:"#ffe599" }));
    bulb.position.y = 2.15; g.add(bulb);
    const pl = new THREE.PointLight("#ffd27d", 1.4, 14); pl.position.y = 2.15; g.add(pl);
    g.position.set(i === 0 ? -3.4 : 3.4, 0.14, -3.4); fpSheet.add(g); deckProps.push(g);
  }
  if (game.motors > 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.9), new THREE.MeshStandardMaterial({ color:"#475569", roughness:0.45, metalness:0.65 }));
    m.position.set(0, 0.56, 3.6); fpSheet.add(m); deckProps.push(m);
  }
  for (let i = 0; i < Math.min(game.bunks, 2); i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.9), new THREE.MeshStandardMaterial({ color:"#b91c1c", roughness:0.85 }));
    b.position.set(-2.9 + i * 2.2, 0.42, 2.2); fpSheet.add(b); deckProps.push(b);
  }
  for (let i = 0; i < Math.min(game.turrets, 2); i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.9, 8), new THREE.MeshStandardMaterial({ color:"#334155", roughness:0.35, metalness:0.75 }));
    t.position.set(i === 0 ? -3.2 : 3.2, 0.6, 0.2); fpSheet.add(t); deckProps.push(t);
  }
  const shirts = ["#38bdf8","#fb7185","#34d399","#fbbf24"];
  for (let i = 0; i < game.crew; i++) {
    const p = new THREE.Group();
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.95, 8), new THREE.MeshStandardMaterial({ color:shirts[i % 4] }));
    bd.position.y = 0.48; p.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshStandardMaterial({ color:"#fde68a" }));
    hd.position.y = 1.18; p.add(hd);
    p.position.set(-2.2 + i * 1.4, 0.14, -1.6); fpSheet.add(p); crewMeshes.push(p);
  }
}

function spawnPirate() {
  if (!fpSc || pirates.length >= 2) return;
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 4.0), new THREE.MeshStandardMaterial({ color:"#3f2410", roughness:0.85 }));
  g.add(hull);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.2), new THREE.MeshStandardMaterial({ color:"#991b1b", side:THREE.DoubleSide }));
  sail.position.set(0, 1.8, 0); g.add(sail);
  const a = Math.random() * Math.PI * 2;
  g.position.set(Math.cos(a) * 24, WATER_Y + 0.1, Math.sin(a) * 24);
  g.userData = { hp: 30, angle: a, dist: 14 + Math.random() * 6, cd: 3 };
  fpSc.add(g); pirates.push(g); toast("Pirate boat approaching!");
}

function spawnBoss() {
  if (!fpSc || bossMesh) return;
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color:"#0f293a", roughness:0.22, metalness:0.55 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 16), mat);
  body.scale.set(1.1, 0.85, 2.4); g.add(body);
  const eyeM = new THREE.MeshBasicMaterial({ color:"#ff2e2e" });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), eyeM); e1.position.set(-1.3, 0.9, 4.6);
  const e2 = e1.clone(); e2.position.x = 1.3; g.add(e1, e2);
  g.position.set(0, WATER_Y + 1.2, -26);
  fpSc.add(g); bossMesh = g;
  game.bossActive = true; game.bossHp = game.bossMax; updateStoryHUD();
}

function fireWeapon() {
  if (!fpSc || !fpCam || game.fireCd > 0) return;
  game.fireCd = 0.28;
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(fpCam.quaternion).normalize();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshBasicMaterial({ color:"#fef08a" }));
  b.position.set(fp.x, fp.y - 0.12, fp.z).addScaledVector(dir, 0.8);
  b.userData = { vx: dir.x * 32, vy: dir.y * 32, vz: dir.z * 32, life: 2.2 };
  fpSc.add(b); bolts.push(b);
}

function damageHull(amt) {
  if (state.godMode || game.won) return;
  game.hull = Math.max(0, game.hull - amt * (1 - breakResist * 0.5));
  if (game.hull <= 0) { game.hull = 100; resetPlayer(); toast("Hull breached! Restarting checkpoint"); }
  updateStoryHUD();
}

function tickStoryCombat(dt, t) {
  if (!fpSc || game.won) return;
  game.fireCd = Math.max(0, game.fireCd - dt);
  if (game.crew > 0) {
    game.crewTick += dt;
    if (game.crewTick >= 5) {
      game.crewTick = 0;
      addInv("boards", 1); addInv("money", 1);
      if (Math.random() < 0.35) addInv("metal", 1);
      if (game.hull < game.maxHull) game.hull = Math.min(game.maxHull, game.hull + game.crew * 2);
      updateStoryHUD();
    }
  }
  if (game.act >= 3 && pirates.length < 2) {
    game.pirateTick -= dt;
    if (game.pirateTick <= 0) { game.pirateTick = 18; spawnPirate(); }
  }
  for (let i = pirates.length - 1; i >= 0; i--) {
    const pr = pirates[i], u = pr.userData;
    u.angle += dt * 0.25; pr.position.set(Math.cos(u.angle) * u.dist, WATER_Y + waveH(pr.position.x, pr.position.z, t) + 0.1, Math.sin(u.angle) * u.dist);
    pr.lookAt(0, pr.position.y, 0);
    u.cd -= dt; if (u.cd <= 0) { u.cd = 4.2; damageHull(6); }
  }
  if (bossMesh && game.bossActive) {
    bossMesh.position.x = Math.sin(t * 0.55) * 14;
    bossMesh.position.z = -18 + Math.cos(t * 0.45) * 8;
    bossMesh.position.y = WATER_Y + 0.9 + Math.sin(t * 1.8) * 0.8;
    bossMesh.lookAt(fp.x, bossMesh.position.y, fp.z);
    if (Math.random() < dt * 0.28) { damageHull(8); state.waveBoost = 0.65; }
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i], u = b.userData; u.life -= dt;
    b.position.x += u.vx * dt; b.position.y += u.vy * dt; b.position.z += u.vz * dt;
    let hit = false;
    if (shark && b.position.distanceTo(shark.position) < 2.3) {
      shark.userData.hp = (shark.userData.hp ?? 40) - 10; hit = true;
      if (shark.userData.hp <= 0) {
        fpSc.remove(shark); shark = null; sharkSpawnT = 14; addInv("money", 3); addInv("metal", 1); toast("Shark defeated!");
      }
    }
    if (!hit) for (let j = pirates.length - 1; j >= 0; j--) {
      if (b.position.distanceTo(pirates[j].position) < 2.8) {
        pirates[j].userData.hp -= 12; hit = true;
        if (pirates[j].userData.hp <= 0) {
          fpSc.remove(pirates[j]); pirates.splice(j, 1); game.piratesSunk++;
          addInv("money", 5); addInv("metal", 2); addInv("copper", 1); toast("Pirate sunk!"); advanceActCheck();
        }
        break;
      }
    }
    if (!hit && bossMesh && game.bossActive && b.position.distanceTo(bossMesh.position) < 4.5) {
      game.bossHp -= 10; hit = true; updateStoryHUD();
      if (game.bossHp <= 0) {
        fpSc.remove(bossMesh); bossMesh = null; game.bossActive = false; game.won = true;
        $("modal-win").classList.remove("hidden");
      }
    }
    if (hit || u.life <= 0) { fpSc.remove(b); bolts.splice(i, 1); }
  }
}
