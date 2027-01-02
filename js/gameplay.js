// === Gameplay Module v0.2.0 ===
const MAX_STACK = 64;
const inv = { rod: 1, boards: 0, stairs: 0, metal: 0, copper: 0, money: 0 };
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
  const defs = [["boards","Wood","🪵"],["metal","Metal","🔩"],["copper","Copper","🥉"],["money","Money","💰"]];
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
  const owned = [["rod","Fishing Rod"],["boards","Wood"],["stairs","Stair"],["ladder","Ladder"]].filter(([k]) => (inv[k] || 0) > 0).concat(window.propList ? window.propList() : []);
  for (let i = 0; i < 4; i++) {
    const b = document.createElement("button");
    const entry = owned[i];
    if (entry) {
      const [k, label] = entry, qty = inv[k] || 0;
      b.className = "inv-slot" + (heldItem === k ? " active" : "");
      b.innerHTML = `<span class="inv-ic">${svgIcon(k)}</span><span class="inv-qt">${qty}</span>`;
      b.onclick = (e) => {
        e.stopPropagation();
        if (k !== "boards" && k !== "stairs" && k !== "rod" && !window.isProp(k) && k !== "ladder" && !(window.isItem && window.isItem(k))) return toast(`${label}: ${qty}/${MAX_STACK}`);
        heldItem = heldItem === k ? null : k;
        updateHotbarUI(); updateHeldVisual();
      };
    } else {
      b.className = "inv-slot empty";
      b.onclick = (e) => { e.stopPropagation(); heldItem = null; updateHotbarUI(); updateHeldVisual(); };
    }
    bar.appendChild(b);
  }
  const pb = $("btn-place");
  if (pb) pb.classList.toggle("hidden", !heldItem || heldItem === "rod" || (inv[heldItem] || 0) <= 0);
  const fb = $("btn-fish"); if (fb) fb.classList.add("hidden");
  if (typeof updateActionLabels === "function") updateActionLabels();
  renderFullInv();
}

function renderFullInv() {
  const box = $("full-inv-grid"); if (!box) return;
  box.innerHTML = "";
  const owned = [["rod","Fishing Rod"],["boards","Wood"],["stairs","Stair"],["ladder","Ladder"]].filter(([k]) => (inv[k] || 0) > 0).concat(window.propList ? window.propList() : []);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement("div");
    const entry = owned[i];
    if (entry) {
      const [k, name] = entry, qty = inv[k] || 0;
      c.className = "full-inv-item" + (heldItem === k ? " active" : "");
      c.innerHTML = `<span class="inv-ic">${svgIcon(k)}</span><span class="inv-qt">${qty}</span>`;
      c.title = `${name} (${qty}/${MAX_STACK})`;
      c.onclick = () => {
        if (k === "boards" || k === "stairs" || k === "rod" || window.isProp(k) || k === "ladder" || (window.isItem && window.isItem(k))) {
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
  if (kind === "ladder") {
    const g = new THREE.Group();
    const mat = window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86 });
    [-0.36, 0.36].forEach(x => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.1), mat); r.position.x = x; g.add(r); });
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.08), mat); s.position.y = -0.75 + i * 0.3; g.add(s); }
    g.userData.kind = "ladder";
    return g;
  }
  if (kind === "stairs") {
    const g = new THREE.Group();
    const mat = window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86, metalness:0.02 });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, (3 - i) * 0.6), mat);
      s.position.set(0, i * 0.28, -i * 0.3); g.add(s);
    }
    return g;
  }
  return new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.8), (window.woodMat || new THREE.MeshStandardMaterial({ color:"#9c6639", roughness:0.86, metalness:0.02 })));
}

function updateHeldVisual() {
  if (!fpCam || !fpSc) return;
  if (handMesh) { fpCam.remove(handMesh); handMesh = null; }
  if (ghostMesh) { fpSc.remove(ghostMesh); ghostMesh = null; }
  if (!heldItem || heldItem === "rod") {
    if (heldItem === "rod") {
      const rg = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.036, 1.7, 7), new THREE.MeshStandardMaterial({ color:"#8c5d33", roughness:0.75 })); sh.position.y = 0.5; rg.add(sh); const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 10), new THREE.MeshStandardMaterial({ color:"#64748b", metalness:0.7, roughness:0.3 })); rl.rotation.z = Math.PI/2; rl.position.set(0,-0.08,0.06); rg.add(rl); handMesh = rg; handMesh.position.set(0.44, -0.26, -0.68); handMesh.rotation.set(-0.72, 0.1, 0.08); fpCam.add(handMesh);
    }
    return;
  }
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
  if (!heldItem || !ghostMesh) return;
  const pos = ghostMesh.position.clone(), rot = ghostMesh.rotation.clone(), kind = heldItem;
  if (!spendInv(kind, 1)) return;
  const obj = buildPlaceableGeo(kind);
  obj.position.copy(pos);
  obj.rotation.copy(rot);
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
  grp.userData = { angle: Math.random() * Math.PI * 2, dist: 15, hp: 40, ripT: 0 };
  fpSc.add(grp); shark = grp;
  toast("⚠️ Shark spotted nearby!");
}

function tickGameplay(dt, t) {
  if (typeof tickRodRope === "function") tickRodRope(dt, t);
  if (typeof updateActionLabels === "function") updateActionLabels();
  if (!fpSc || !fpCam) return;
  // Auto Day -> Night -> Storm -> Wave cycle (22s each)
  phaseTimer += dt;
  if (phaseTimer > 60) {
    phaseTimer = 0; phaseIdx = (phaseIdx + 1) % PHASES.length;
    const ph = PHASES[phaseIdx];
    state.isNight = (ph === "night");
    if (ph === "storm") { state.waveBoost = 0.75; if (Math.random() > breakResist && placedMeshes.length) { const br = placedMeshes.pop(); fpSc.remove(br); toast("Storm broke some wood!"); } }
    if (ph === "wave") state.waveBoost = 0.55;
    if (typeof applyLook === "function" && ph !== "night") applyLook(ph === "storm" ? "storm" : (ph === "wave" ? "cinema" : "natural"));
    // silent smooth weather transition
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
      addInv("boards", 1); toast("+1 Wood");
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
      u.ripT = (u.ripT || 0) - dt;
      if (u.ripT <= 0 && typeof ripples !== "undefined" && fpSc) {
        u.ripT = 0.45;
        const rm = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.82, 20),
          new THREE.MeshBasicMaterial({ color:"#e0f2fe", transparent:true, opacity:0.6, side:THREE.DoubleSide, depthWrite:false })
        );
        rm.rotation.x = -Math.PI / 2; rm.position.set(shark.position.x, WATER_Y + 0.08, shark.position.z);
        rm.userData = { life: 1.1, max: 1.1 }; fpSc.add(rm); ripples.push(rm);
      }
    }
  }

  const bb = $("btn-break");
  if (bb && fpCam) {
    let canBrk = false;
    if (placedMeshes.length > 0) {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(fpCam.quaternion).normalize();
      const org = new THREE.Vector3(fp.x, fp.y, fp.z);
      for (let i = 0; i < placedMeshes.length; i++) {
        const to = placedMeshes[i].position.clone().sub(org);
        if (to.length() < 7.5 && to.normalize().dot(fwd) > 0.78) { canBrk = true; break; }
      }
    }
    bb.classList.add("hidden"); const brb = $("btn-br-break"); if (brb) brb.classList.toggle("hidden", !canBrk);
  }
  // Update 50% transparent placement ghost
  if (ghostMesh && heldItem) {
    const fwdX = -Math.sin(fp.yaw), fwdZ = -Math.cos(fp.yaw);
    ghostMesh.position.set(fp.x + fwdX * 3.1, Math.max(WATER_Y + 0.1, fp.y - 0.4 + Math.sin(fp.pitch) * 1.8), fp.z + fwdZ * 3.1);
    lastPlacedAngle = calcPlaceAngle();
    ghostMesh.rotation.set(lastPlacedAngle, fp.yaw, 0, "YXZ");
  }
}

function breakTargeted() {
  if (!fpSc || !fpCam || placedMeshes.length === 0) return;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(fpCam.quaternion).normalize();
  const origin = new THREE.Vector3(fp.x, fp.y, fp.z);
  let best = -1, bestD = 7.5;
  for (let i = 0; i < placedMeshes.length; i++) {
    const to = placedMeshes[i].position.clone().sub(origin);
    const d = to.length();
    if (d < bestD && to.normalize().dot(fwd) > 0.78) { bestD = d; best = i; }
  }
  if (best >= 0) {
    const m = placedMeshes.splice(best, 1)[0];
    fpSc.remove(m); addInv("boards", 1); toast("+1 Wood (broken)");
  }
}
function castFishingRod() {
  if (heldItem !== "rod") return;
  const r = Math.random();
  if (r < 0.5) { addInv("boards", 1); toast("Caught +1 Wood"); }
  else if (r < 0.74) { addInv("money", 2); toast("Caught +2 Money"); }
  else if (r < 0.9) { addInv("metal", 1); toast("Caught +1 Metal"); }
  else { addInv("copper", 1); toast("Caught +1 Copper"); }
}

// === Realistic 3D Fishing Rod + 12-point Rope Physics ===
const rodState = { active:false, flying:false, inWater:false, pos:new THREE.Vector3(), vel:new THREE.Vector3() };
let fishLine = null, bobberMesh = null, rodTipLocal = new THREE.Vector3(0.42, 0.38, -1.62);

function ensureRodRig() {
  if (!fpSc || fishLine) return;
  const pts = new Float32Array(12 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  fishLine = new THREE.Line(geo, new THREE.LineBasicMaterial({ color:"#e2e8f0", transparent:true, opacity:0.88 }));
  fishLine.frustumCulled = false; fishLine.visible = false; fpSc.add(fishLine);
  bobberMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color:"#dc2626", roughness:0.35 }));
  bobberMesh.visible = false; fpSc.add(bobberMesh);
}

function updateActionLabels() {
  const ab = $("btn-br-attack"), jb = $("btn-br-jump");
  if (ab) {
    if (heldItem === "rod") {
      ab.textContent = (rodState.active || rodState.flying) ? "REEL" : "CAST";
      ab.className = "act-btn cast";
    } else {
      ab.textContent = "ATTACK";
      ab.className = "act-btn danger";
    }
  }
  if (jb) jb.classList.toggle("hidden", !!fp.inWater);
}

function triggerRodAction() {
  ensureRodRig();
  if (!rodState.active && !rodState.flying) {
    // Cast bobber forward along camera look direction
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(fpCam.quaternion).normalize();
    rodState.pos.set(fp.x, fp.y + 0.1, fp.z).addScaledVector(dir, 0.9);
    const eye = new THREE.Vector3(); fpCam.getWorldPosition(eye);
    const reach = dir.y < -0.01 ? (eye.y - WATER_Y) / -dir.y : 100;
    const flat = Math.hypot(dir.x, dir.z) || 1;
    const dist = Math.min(20, reach * flat);
    const tx = eye.x + dir.x / flat * dist, tz = eye.z + dir.z / flat * dist;
    const T = 0.35 + dist * 0.035;
    rodState.vel.set((tx - rodState.pos.x) / T, (WATER_Y - rodState.pos.y + 6.75 * T * T) / T, (tz - rodState.pos.z) / T);
    rodState.flying = true; rodState.active = false; rodState.inWater = false;
    bobberMesh.visible = true; fishLine.visible = true;
    updateActionLabels();
  } else {
    // Reel back in! Pull any drifting wood touched along the way
    let caught = 0;
    for (let i = woodDrops.length - 1; i >= 0; i--) {
      const wd = woodDrops[i];
      if (wd.position.distanceTo(rodState.pos) < 0.75) {
        fpSc.remove(wd); woodDrops.splice(i, 1); addInv("boards", 1); caught++;
      }
    }
    if (caught > 0) toast(`Reeled +${caught} Wood!`);
    else if (rodState.inWater) {
      const r = Math.random();
      if (r < 0.48) { addInv("boards", 1); toast("Reeled +1 Wood"); }
      else if (r < 0.72) { addInv("money", 2); toast("Reeled +2 Money"); }
      else if (r < 0.88) { addInv("metal", 1); toast("Reeled +1 Metal"); }
      else { addInv("copper", 1); toast("Reeled +1 Copper"); }
    }
    rodState.flying = false; rodState.active = false; rodState.inWater = false;
    bobberMesh.visible = false; fishLine.visible = false;
    updateActionLabels();
  }
}

function tickRodRope(dt, t) {
  if (!fishLine || !bobberMesh || (!rodState.flying && !rodState.active)) return;
  if (heldItem !== "rod") {
    rodState.flying = false; rodState.active = false;
    fishLine.visible = false; bobberMesh.visible = false; updateActionLabels(); return;
  }
  if (rodState.flying) {
    rodState.vel.y -= 13.5 * dt;
    rodState.pos.addScaledVector(rodState.vel, dt);
    const wy = WATER_Y + waveH(rodState.pos.x, rodState.pos.z, t);
    if (rodState.pos.y <= wy) {
      rodState.pos.y = wy; rodState.flying = false; rodState.active = true; rodState.inWater = true;
      if (typeof spawnSplashes === "function") spawnSplashes(rodState.pos.x, wy, rodState.pos.z, 5);
      updateActionLabels();
    }
  } else if (rodState.inWater) {
    rodState.pos.y = WATER_Y + waveH(rodState.pos.x, rodState.pos.z, t) + 0.04;
    // Gently drift any wood touching the bobber toward the player
    for (const wd of woodDrops) {
      if (wd.position.distanceTo(rodState.pos) < 0.75) {
        wd.position.x += (fp.x - wd.position.x) * dt * 1.4;
        wd.position.z += (fp.z - wd.position.z) * dt * 1.4;
      }
    }
  }
  bobberMesh.position.copy(rodState.pos);
  // Update 12-point hanging catenary rope between rod tip & bobber
  const tip = rodTipLocal.clone().applyMatrix4(fpCam.matrixWorld);
  const pa = fishLine.geometry.attributes.position;
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const x = tip.x + (rodState.pos.x - tip.x) * u;
    const z = tip.z + (rodState.pos.z - tip.z) * u;
    const sag = Math.sin(u * Math.PI) * (rodState.inWater ? 0.65 : 0.28);
    const y = tip.y + (rodState.pos.y - tip.y) * u - sag + Math.sin(t * 4 + u * 5) * 0.02;
    pa.setXYZ(i, x, y, z);
  }
  pa.needsUpdate = true;
}
