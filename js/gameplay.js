// === Gameplay Module v0.2.0 ===
const MAX_STACK = 64;
const inv = { boards: 0, stairs: 0, metal: 0, copper: 0, money: 0 };
const PHASES = ["day", "night", "storm", "wave"];
let phaseIdx = 0, phaseTimer = 0, breakResist = 0, heldItem = null;
let shark = null, woodDrops = [], placedMeshes = [], handMesh = null, ghostMesh = null;
let woodSpawnT = 3, sharkSpawnT = 8, lastPlacedAngle = 0;

function addInv(key, amt) {
  inv[key] = Math.min(MAX_STACK, (inv[key] || 0) + amt);
  updateResourceUI(); updateHotbarUI();
}
function spendInv(key, amt) {
  if ((inv[key] || 0) < amt) return false;
  inv[key] -= amt;
  if (inv[key] <= 0 && heldItem === key) { heldItem = null; updateHeldVisual(); }
  updateResourceUI(); updateHotbarUI();
  return true;
}

function updateResourceUI() {
  const box = $("res-hud"); if (!box) return;
  const defs = [["boards","Boards","🪵"],["metal","Metal","🔩"],["copper","Copper","🥉"],["money","Money","💰"]];
  box.innerHTML = "";
  for (const [k, label, icon] of defs) {
    if ((inv[k] || 0) > 0) {
      const d = document.createElement("div");
      d.className = "res-chip";
      d.innerHTML = `${svgIcon(k)}<span>${label}: ${inv[k]}</span>`;
      box.appendChild(d);
    }
  }
}

function updateHotbarUI() {
  const bar = $("inv-slots"); if (!bar) return;
  bar.innerHTML = "";
  bar.classList.remove("hidden");
  const owned = [["boards","Board"],["stairs","Stair"],["metal","Metal"],["copper","Copper"],["money","Money"]].filter(([k]) => (inv[k] || 0) > 0);
  for (let i = 0; i < 4; i++) {
    const b = document.createElement("button");
    const entry = owned[i];
    if (entry) {
      const [k, label] = entry, qty = inv[k] || 0;
      b.className = "inv-slot" + (heldItem === k ? " active" : "");
      b.innerHTML = `<span class="inv-ic">${svgIcon(k)}</span><span class="inv-qt">${qty}</span>`;
      b.onclick = (e) => {
        e.stopPropagation();
        if (k !== "boards" && k !== "stairs") return toast(`${label}: ${qty}/${MAX_STACK}`);
        heldItem = heldItem === k ? null : k;
        updateHotbarUI(); updateHeldVisual();
      };
    } else {
      b.className = "inv-slot empty";
      b.onclick = (e) => e.stopPropagation();
    }
    bar.appendChild(b);
  }
  const pb = $("btn-place");
  if (pb) pb.classList.toggle("hidden", !heldItem || (inv[heldItem] || 0) <= 0);
  renderFullInv();
}

function renderFullInv() {
  const box = $("full-inv-grid"); if (!box) return;
  box.innerHTML = "";
  const owned = [["boards","Board"],["stairs","Stair"],["metal","Metal"],["copper","Copper"],["money","Money"]].filter(([k]) => (inv[k] || 0) > 0);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement("div");
    const entry = owned[i];
    if (entry) {
      const [k, name] = entry, qty = inv[k] || 0;
      c.className = "full-inv-item" + (heldItem === k ? " active" : "");
      c.innerHTML = `<span class="inv-ic">${svgIcon(k)}</span><span class="inv-qt">${qty}</span>`;
      c.title = `${name} (${qty}/${MAX_STACK})`;
      c.onclick = () => {
        if (k === "boards" || k === "stairs") {
          heldItem = k; updateHotbarUI(); updateHeldVisual();
          $("modal-inv").classList.add("hidden");
        } else {
          toast(`${name}: ${qty}/${MAX_STACK}`);
        }
      };
    } else {
      c.className = "full-inv-item empty";
    }
    box.appendChild(c);
  }
}

function buildPlaceableGeo(kind) {
  if (kind === "stairs") {
    const g = new THREE.Group();
    const mat = window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86, metalness:0.02 });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.48), mat);
      s.position.set(0, i * 0.28, -i * 0.42); g.add(s);
    }
    return g;
  }
  return new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.8), (window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86, metalness:0.02 })));
}

function updateHeldVisual() {
  if (!fpCam || !fpSc) return;
  if (handMesh) { fpCam.remove(handMesh); handMesh = null; }
  if (ghostMesh) { fpSc.remove(ghostMesh); ghostMesh = null; }
  if (!heldItem) return;
  // Held item in right hand
  handMesh = buildPlaceableGeo(heldItem);
  handMesh.scale.setScalar(0.32);
  handMesh.position.set(0.46, -0.34, -0.78);
  handMesh.rotation.set(0.2, -0.5, 0.08);
  fpCam.add(handMesh);
  // 50% transparent placement ghost
  ghostMesh = buildPlaceableGeo(heldItem);
  ghostMesh.traverse(o => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.transparent = true; o.material.opacity = 0.5;
      o.material.color.set("#bae6fd");
    }
  });
  fpSc.add(ghostMesh);
}

function calcPlaceAngle() {
  const p = fp.pitch;
  if (p > 0.45) return Math.PI / 2;       // looking up -> 90° vertical
  if (p > 0.14) return Math.PI / 4;       // upper-mid -> +45°
  if (p < -0.55) return -Math.PI / 4;     // too far down -> -45°
  return 0;                               // looking down -> flat
}

function placeHeld() {
  if (!heldItem || !ghostMesh || !spendInv(heldItem, 1)) return;
  const obj = buildPlaceableGeo(heldItem);
  obj.position.copy(ghostMesh.position);
  obj.rotation.copy(ghostMesh.rotation);
  fpSc.add(obj); placedMeshes.push(obj);
  toast("Placed!");
  if ((inv[heldItem] || 0) <= 0) { heldItem = null; updateHeldVisual(); updateHotbarUI(); }
}

function spawnWoodDrop() {
  if (!fpSc || woodDrops.length >= 6) return;
  const a = Math.random() * Math.PI * 2, d = 6.5 + Math.random() * 10;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.16, 0.55),
    (window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86, metalness:0.02 }))
  );
  m.position.set(Math.cos(a) * d, WATER_Y, Math.sin(a) * d);
  m.userData = { rot: Math.random() * Math.PI };
  fpSc.add(m); woodDrops.push(m);
}

function spawnShark() {
  if (!fpSc || shark) return;
  const seg = Math.max(8, Math.min(28, FACE_STEPS[fp.faceIdx] * 2));
  const grp = new THREE.Group();
  const sMat = new THREE.MeshStandardMaterial({ color:"#263847", roughness:0.18, metalness:0.65, envMapIntensity:1.25 });
  const bellyMat = new THREE.MeshStandardMaterial({ color:"#94a3b8", roughness:0.35, metalness:0.3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, seg, seg), sMat);
  body.scale.set(0.85, 0.72, 3.2); grp.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, seg, seg), bellyMat);
  belly.scale.set(0.75, 0.45, 2.5); belly.position.y = -0.18; grp.add(belly);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, Math.max(4, seg >> 1)), sMat);
  fin.position.set(0, 0.58, 0.25); fin.rotation.x = -0.35; grp.add(fin);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.2, 4), sMat);
  tail.position.set(0, 0.08, -2.0); tail.rotation.x = -Math.PI / 2; grp.add(tail);
  const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6), eyeMat = new THREE.MeshBasicMaterial({ color:"#ff2a2a" });
  const eL = new THREE.Mesh(eyeGeo, eyeMat); eL.position.set(-0.28, 0.14, 1.15);
  const eR = eL.clone(); eR.position.x = 0.28; grp.add(eL, eR);
  grp.userData = { angle: Math.random() * Math.PI * 2, dist: 15 };
  fpSc.add(grp); shark = grp;
  toast("⚠️ Shark spotted nearby!");
}

function tickGameplay(dt, t) {
  if (!fpSc || !fpCam) return;
  // Auto Day -> Night -> Storm -> Wave cycle (22s each)
  phaseTimer += dt;
  if (phaseTimer > 22) {
    phaseTimer = 0; phaseIdx = (phaseIdx + 1) % PHASES.length;
    const ph = PHASES[phaseIdx];
    state.isNight = (ph === "night");
    if (ph === "storm") { state.waveBoost = 0.75; if (Math.random() > breakResist && placedMeshes.length) { const br = placedMeshes.pop(); fpSc.remove(br); toast("Storm broke a board!"); } }
    if (ph === "wave") state.waveBoost = 0.55;
    if (typeof applyLook === "function" && ph !== "night") applyLook(ph === "storm" ? "storm" : (ph === "wave" ? "cinema" : "natural"));
    toast("Weather: " + ph.toUpperCase());
  }

  // Spawn drifting wood pieces
  woodSpawnT -= dt;
  if (woodSpawnT <= 0) { woodSpawnT = 6 + Math.random() * 5; spawnWoodDrop(); }
  for (let i = woodDrops.length - 1; i >= 0; i--) {
    const wd = woodDrops[i];
    wd.position.y = WATER_Y + waveH(wd.position.x, wd.position.z, t) + 0.06;
    wd.rotation.y += dt * 0.25;
    if (Math.hypot(wd.position.x - fp.x, wd.position.z - fp.z) < 2.2) {
      fpSc.remove(wd); woodDrops.splice(i, 1);
      addInv("boards", 1); toast("+1 Board");
    }
  }

  // Spawn & animate horror shark
  if (!shark) { sharkSpawnT -= dt; if (sharkSpawnT <= 0) { sharkSpawnT = 16; if (Math.random() < 0.65) spawnShark(); } }
  else {
    const u = shark.userData;
    const hunting = fp.inWater;
    const spd = hunting ? 4.2 : 0.75;
    if (hunting) {
      const dx = fp.x - shark.position.x, dz = fp.z - shark.position.z, d = Math.hypot(dx, dz) || 1;
      shark.position.x += (dx / d) * spd * dt; shark.position.z += (dz / d) * spd * dt;
      shark.rotation.y = Math.atan2(dx, dz);
      if (d < 1.35 && !state.godMode) {
        toast("Shark got you!"); resetPlayer(); fpSc.remove(shark); shark = null; sharkSpawnT = 14;
      }
    } else {
      u.angle += dt * 0.35;
      shark.position.x = Math.cos(u.angle) * u.dist;
      shark.position.z = Math.sin(u.angle) * u.dist;
      shark.rotation.y = -u.angle;
    }
    if (shark) {
      shark.position.y = WATER_Y + waveH(shark.position.x, shark.position.z, t) - 0.1;
      shark.rotation.z = Math.sin(t * 5) * 0.07;
    }
  }

  // Update 50% transparent placement ghost
  if (ghostMesh && heldItem) {
    const fwdX = -Math.sin(fp.yaw), fwdZ = -Math.cos(fp.yaw);
    ghostMesh.position.set(fp.x + fwdX * 3.1, Math.max(WATER_Y + 0.1, fp.y - 0.4 + Math.sin(fp.pitch) * 1.8), fp.z + fwdZ * 3.1);
    lastPlacedAngle = calcPlaceAngle();
    ghostMesh.rotation.set(lastPlacedAngle, fp.yaw, 0);
  }
}
