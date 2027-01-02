(function () {
  const KEY = "shipidle-spots";
  let spots = {};
  try { spots = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  window.isProp = k => /^(Lantern|Motor|Bunk|Turret)\d$/.test(k || "");
  const owned = () => [["Lantern", Math.min(game.lanterns, 2)], ["Motor", Math.min(game.motors, 1)], ["Bunk", Math.min(game.bunks, 2)], ["Turret", Math.min(game.turrets, 2)]]
    .reduce((a, x) => a.concat(Array.from({ length: x[1] }, (_, i) => [x[0] + i, x[0]])), []);
  const icon = d => '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#ffd45e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  const art = { Lantern: "M9 4h6M8 8h8l-1 11H9z", Motor: "M7 5h10v7H7zM12 12v5M7 20l5-3 5 3", Bunk: "M3 6v13M3 15h18v4M7 11h14v4", Turret: "M5 20h14M8 20v-5h8v5M12 15v-3l8-6" };
  Object.keys(art).forEach(n => { ICONS[n + "0"] = ICONS[n + "1"] = icon(art[n]); });
  window.propList = () => owned().filter(x => !spots[x[0]]).map(x => { inv[x[0]] = 1; return x; });

  const rebuild = rebuildDeckProps;
  rebuildDeckProps = function () {
    rebuild();
    owned().forEach((x, i) => {
      const m = deckProps[i], s = spots[x[0]];
      if (!m) return;
      m.visible = !!s;
      if (s) { m.position.x = s[0]; m.position.z = s[1]; } else m.position.x = 999;
    });
  };
  const geo = buildPlaceableGeo;
  buildPlaceableGeo = function (kind) {
    if (!isProp(kind)) return geo(kind);
    const m = deckProps[owned().findIndex(x => x[0] === kind)];
    const c = m ? m.clone() : geo("boards");
    c.visible = true; c.position.set(0, 0, 0);
    return c;
  };

  const cache = {}, ray = new THREE.Raycaster(), one = new THREE.Vector3(1, 1, 1);
  const base = k => cache[k] || (cache[k] = new THREE.Box3().setFromObject(buildPlaceableGeo(k)));
  const boxAt = (k, p, q) => base(k).clone().applyMatrix4(new THREE.Matrix4().compose(p, q, one));
  const kindOf = m => m.userData.kind || (m.isGroup ? "stairs" : "boards");
  let snapped = false;
  function aim() {
    fpSheet.updateMatrixWorld(); fpCam.updateMatrixWorld();
    ray.setFromCamera({ x: 0, y: 0 }, fpCam); ray.far = 9;
    const hits = ray.intersectObject(fpSheet, false).concat(ray.intersectObjects(placedMeshes, true));
    return hits.sort((a, b) => a.distance - b.distance)[0];
  }
  function ghost() {
    snapped = false;
    const hit = aim();
    
    const prop = isProp(heldItem);
    const e = new THREE.Euler(prop || heldItem === "ladder" || (window.isItem && window.isItem(heldItem)) ? 0 : calcPlaceAngle(), Math.round(fp.yaw / (Math.PI / 2)) * (Math.PI / 2), 0, "YXZ");
    const q = new THREE.Quaternion().setFromEuler(e);
    const gb = prop ? new THREE.Box3().setFromObject(buildPlaceableGeo(heldItem)) : boxAt(heldItem, new THREE.Vector3(), q);
    const onPiece = hit && hit.object !== fpSheet;
    const r = ray.ray.clone().applyMatrix4(fpSheet.matrixWorld.clone().invert());
    const feet = fpSheet.worldToLocal(new THREE.Vector3(fp.x, fp.y - EYE, fp.z)).y;
    const level = feet > 0.4 ? feet : 0.14, upper = level > 0.4;
    const flat = r.direction.y < -0.01 ? r.origin.clone().addScaledVector(r.direction, (level - r.origin.y) / r.direction.y) : null;
    const p = new THREE.Vector3();
    let o = onPiece ? hit.object : fpSheet;
    while (o !== fpSheet && placedMeshes.indexOf(o) < 0 && o.parent) o = o.parent;
    if (heldItem === "boards") {
      let found = null, best = 9, tmp = new THREE.Vector3();
      placedMeshes.forEach(m => {
        if (!m.userData.l) return;
        const b = boxAt(kindOf(m), m.userData.l.p, m.userData.l.q);
        if (b.max.y - b.min.y <= 1) return;
        b.max.y += 1.8;
        if (!r.intersectBox(b, tmp)) return;
        const d = tmp.distanceTo(r.origin);
        if (d < best) { best = d; found = m; }
      });
      if (found) {
        for (let up = true; up;) {
          up = false;
          const a = found.userData.l.p;
          placedMeshes.forEach(m => {
            const l = m.userData.l;
            if (l && Math.abs(l.p.x - a.x) < 0.1 && Math.abs(l.p.z - a.z) < 0.1 && l.p.y > found.userData.l.p.y + 1 && l.p.y < found.userData.l.p.y + 2.2) { found = m; up = true; }
          });
        }
        const l = found.userData.l, b = boxAt(kindOf(found), l.p, l.q), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
        if (window.buildMode === "wall") { q.copy(l.q); p.set(c.x, b.max.y + 0.9, c.z); }
        else {
          const a = size.x < size.z ? "x" : "z";
          p.set(c.x, b.max.y - gb.max.y, c.z);
          p[a] = c[a] + (r.origin[a] < c[a] ? -0.9 : 0.9);
        }
        ghostMesh.userData.l = { p: p.clone(), q: q.clone() };
        ghostMesh.position.copy(p).applyMatrix4(fpSheet.matrixWorld);
        ghostMesh.quaternion.copy(fpSheet.quaternion).multiply(q);
        snapped = true;
        return;
      }
    }
    if (upper && flat && hit && flat.distanceTo(r.origin) < hit.distance) o = fpSheet;
    if (o === fpSheet || !o.userData.l) {
      if (!flat || flat.distanceTo(r.origin) > 10) return;
      const x = Math.round(flat.x / 1.8) * 1.8, z = Math.round(flat.z / 1.8) * 1.8;
      const outside = Math.abs(x) > SHEET || Math.abs(z) > SHEET;
      if (outside && prop) return;
      const wall = !prop && (window.buildMode === "wall" || heldItem === "ladder");
      const low = !wall && !prop && (window.tilt === 2 || (window.tilt === 0 && outside && heldItem === "boards"));
      const flush = low || (upper && !wall && !prop && window.tilt === 0);
      p.set(x, flush ? level - gb.max.y : level - gb.min.y, z);
      if (wall) {
        const a = Math.abs(Math.sin(e.y)) > 0.5 ? "x" : "z";
        p[a] = Math.round((flat[a] - 0.9) / 1.8) * 1.8 + 0.9;
      }
    } else {
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).applyQuaternion(fpSheet.quaternion.clone().invert());
      if (prop) return;
      const b = boxAt(kindOf(o), o.userData.l.p, o.userData.l.q), c = b.getCenter(new THREE.Vector3()), gc = gb.getCenter(new THREE.Vector3());
      p.set(c.x - gc.x, b.max.y - gb.max.y, c.z - gc.z);
      if (n.y > 0.6) p.y = b.max.y - gb.min.y;
      else if (n.y < -0.6) p.y = b.min.y - gb.max.y;
      else if (Math.abs(n.x) > Math.abs(n.z)) p.x = n.x > 0 ? b.max.x - gb.min.x : b.min.x - gb.max.x;
      else p.z = n.z > 0 ? b.max.z - gb.min.z : b.min.z - gb.max.z;
    }
    if (heldItem === "boards" && window.buildMode === "floor" && o !== fpSheet && o.userData.l) {
      const b = boxAt(kindOf(o), o.userData.l.p, o.userData.l.q), d = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
      if (d.y > 1) {
        const a = d.x < d.z ? "x" : "z";
        p.set(c.x, b.max.y - gb.max.y, c.z);
        p[a] = c[a] + (r.origin[a] < c[a] ? -0.9 : 0.9);
      }
    }
    ghostMesh.userData.l = { p: p.clone(), q: q };
    ghostMesh.position.copy(p).applyMatrix4(fpSheet.matrixWorld);
    ghostMesh.quaternion.copy(fpSheet.quaternion).multiply(q);
    snapped = true;
  }

  const place = placeHeld;
  placeHeld = function () {
    if (!ghostMesh || !heldItem) return;
    const l = snapped ? ghostMesh.userData.l : null;
    if (isProp(heldItem)) {
      if (!l) return toast("Aim at the raft");
      spots[heldItem] = [l.p.x, l.p.z];
      try { localStorage.setItem(KEY, JSON.stringify(spots)); } catch (e) {}
      inv[heldItem] = 0; heldItem = null;
      updateHeldVisual(); rebuildDeckProps(); updateHotbarUI();
      return toast("Placed!");
    }
    const count = placedMeshes.length;
    place();
    if (l && placedMeshes.length > count) placedMeshes[placedMeshes.length - 1].userData.l = { p: l.p.clone(), q: l.q.clone() };
  };

  const old = tickGameplay;
  tickGameplay = function (dt, t) {
    old(dt, t);
    if (!fpSheet) return;
    fpSheet.updateMatrixWorld();
    const inverse = fpSheet.quaternion.clone().invert();
    placedMeshes.forEach(m => {
      const u = m.userData;
      if (!u.l && u.glued) u.l = { p: fpSheet.worldToLocal(m.position.clone()), q: inverse.clone().multiply(m.quaternion) };
      if (!u.l) return;
      m.position.copy(u.l.p).applyMatrix4(fpSheet.matrixWorld);
      m.quaternion.copy(fpSheet.quaternion).multiply(u.l.q);
    });
    if (ghostMesh && heldItem) {
      ghost();
      if (isProp(heldItem)) document.getElementById("btn-place").classList.remove("hidden");
    }
    placedMeshes.filter(m => m.userData.kind !== "ladder").forEach(m => (m.isGroup ? m.children : [m]).forEach(w => {
      const b = new THREE.Box3().setFromObject(w), low = fp.y - EYE;
      if (b.max.y <= low + 0.45 || b.min.y >= fp.y + 0.1) return;
      const left = fp.x - (b.min.x - 0.3), right = b.max.x + 0.3 - fp.x, back = fp.z - (b.min.z - 0.3), front = b.max.z + 0.3 - fp.z;
      const least = Math.min(left, right, back, front);
      if (least <= 0) return;
      if (least === left) fp.x -= left;
      else if (least === right) fp.x += right;
      else if (least === back) fp.z -= back;
      else fp.z += front;
      fpCam.position.x = fp.x; fpCam.position.z = fp.z;
    }));
    const feet = fp.y - EYE;
    let floor = -99;
    placedMeshes.filter(m => m.userData.kind !== "ladder").forEach(m => (m.isGroup ? m.children : [m]).forEach(s => {
      const b = new THREE.Box3().setFromObject(s);
      if (fp.x > b.min.x - 0.15 && fp.x < b.max.x + 0.15 && fp.z > b.min.z - 0.15 && fp.z < b.max.z + 0.15 && b.max.y <= feet + 0.45) floor = Math.max(floor, b.max.y);
    }));
    const stick = fp.stood ? 0.3 : 0.08;
    fp.stood = fp.vy <= 0 && feet <= floor + stick;
    if (fp.stood) { fp.y = floor + EYE; fp.vy = 0; fp.onGround = true; fpCam.position.y = fp.y; }
  };
  document.getElementById("btn-inv-more").addEventListener("click", () => renderFullInv());
  if (fpSheet) rebuildDeckProps();
  updateHotbarUI();
})();

;(function tidyRaft() {
  ["hull-fill", "hull-txt"].forEach(id => {
    const e = document.getElementById(id);
    if (e) (id === "hull-fill" ? e.parentElement : e).style.display = "none";
  });
  const KEY = "shipidle-tidy";
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  const timer = setInterval(() => {
    if (state.screen === "launch" || !placedMeshes.every(m => m.userData.l)) return;
    clearInterval(timer);
    const seen = [];
    placedMeshes.slice().forEach(m => {
      const l = m.userData.l;
      if (m.isGroup || l.p.y > 0.4 || new THREE.Vector3(0, 1, 0).applyQuaternion(l.q).y < 0.95) return;
      l.p.x = Math.round(l.p.x / 1.8) * 1.8; l.p.z = Math.round(l.p.z / 1.8) * 1.8;
      l.p.y = Math.abs(l.p.x) > SHEET || Math.abs(l.p.z) > SHEET ? 0.06 : 0.22;
      l.q.setFromEuler(new THREE.Euler(0, 0, 0));
      const key = l.p.x.toFixed(1) + "," + l.p.z.toFixed(1);
      if (seen.indexOf(key) < 0) return seen.push(key);
      fpSc.remove(m); placedMeshes.splice(placedMeshes.indexOf(m), 1); addInv("boards", 1);
    });
    localStorage.setItem(KEY, "1");
  }, 700);
})();

;(function retidy() {
  try { if (localStorage.getItem("shipidle-tidy2")) return; } catch (e) { return; }
  const timer = setInterval(() => {
    if (state.screen === "launch" || !placedMeshes.every(m => m.userData.l)) return;
    clearInterval(timer);
    placedMeshes.forEach(m => {
      const l = m.userData.l;
      if (m.isGroup || new THREE.Vector3(0, 1, 0).applyQuaternion(l.q).y < 0.95) return;
      l.p.x = Math.round(l.p.x / 1.8) * 1.8; l.p.z = Math.round(l.p.z / 1.8) * 1.8;
      l.q.setFromEuler(new THREE.Euler(0, 0, 0));
    });
    localStorage.setItem("shipidle-tidy2", "1");
  }, 700);
})();
