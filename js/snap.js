(function () {
  const KEY = "shipidle-spots";
  let spots = {};
  try { spots = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const ray = new THREE.Raycaster();
  function aim() {
    fpCam.updateMatrixWorld();
    ray.setFromCamera({ x: 0, y: 0 }, fpCam); ray.far = 8;
    const hits = ray.intersectObject(fpSheet, false).concat(ray.intersectObjects(placedMeshes, true));
    return hits.sort((a, b) => a.distance - b.distance)[0];
  }
  const old = tickGameplay;
  tickGameplay = function (dt, t) {
    old(dt, t);
    if (!ghostMesh || !heldItem || !fpSheet) return;
    const hit = aim();
    if (!hit) return;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const h = heldItem === "stairs" ? 0.14 : 0.08, p = ghostMesh.position;
    let o = hit.object;
    while (o.parent && o !== fpSheet && placedMeshes.indexOf(o) < 0) o = o.parent;
    if (o === fpSheet) p.set(Math.round(hit.point.x / 1.8) * 1.8, hit.point.y + h, Math.round(hit.point.z / 1.8) * 1.8);
    else {
      const b = new THREE.Box3().setFromObject(o);
      p.copy(o.position);
      if (n.y > 0.5) p.y = b.max.y + h;
      else if (n.y < -0.5) p.y = b.min.y - h;
      else if (Math.abs(n.x) > Math.abs(n.z)) p.x += Math.sign(n.x) * 1.8;
      else p.z += Math.sign(n.z) * 1.8;
    }
    if (fp.pitch <= 0.14) ghostMesh.rotation.set(0, Math.round(fp.yaw / (Math.PI / 2)) * (Math.PI / 2), 0, "YXZ");
  };

  const NAMES = () => [].concat(
    Array.from({ length: Math.min(game.lanterns, 2) }, (_, i) => ["Lantern", i]),
    game.motors > 0 ? [["Motor", 0]] : [],
    Array.from({ length: Math.min(game.bunks, 2) }, (_, i) => ["Bunk", i]),
    Array.from({ length: Math.min(game.turrets, 2) }, (_, i) => ["Turret", i]));
  const bar = document.createElement("div"); bar.id = "build-bar";
  document.getElementById("game-screen").appendChild(bar);
  const rebuild = rebuildDeckProps;
  rebuildDeckProps = function () {
    rebuild();
    bar.innerHTML = "";
    NAMES().forEach((item, i) => {
      const m = deckProps[i], key = item[0] + item[1], s = spots[key];
      if (!m) return;
      if (s) { m.position.x = s[0]; m.position.z = s[1]; m.visible = true; return; }
      m.visible = false; m.position.x = 999;
      const b = document.createElement("button");
      b.textContent = "Place " + item[0];
      b.onclick = e => {
        e.stopPropagation();
        const hit = aim();
        if (!hit || hit.object !== fpSheet) return toast("Aim at an empty spot on the raft");
        spots[key] = [hit.point.x, hit.point.z];
        try { localStorage.setItem(KEY, JSON.stringify(spots)); } catch (x) {}
        rebuildDeckProps(); toast(item[0] + " placed");
      };
      bar.appendChild(b);
    });
  };
  if (fpSheet) rebuildDeckProps();

  const render = renderFullInv;
  renderFullInv = function () {
    render();
    const grid = document.getElementById("full-inv-grid");
    let box = document.getElementById("raft-items");
    if (!box) { box = document.createElement("div"); box.id = "raft-items"; grid.after(box); }
    const list = [["Lantern", game.lanterns], ["Motor", game.motors], ["Bunk", game.bunks], ["Turret", game.turrets], ["Reinforce", Math.round(breakResist / 0.25)]].filter(x => x[1] > 0);
    box.innerHTML = "<b>You own</b>" + (list.length ? list.map(x => "<span>" + x[0] + " x" + x[1] + "</span>").join("") : "<span>Nothing yet</span>");
  };
  document.getElementById("btn-inv-more").addEventListener("click", () => renderFullInv());
})();
