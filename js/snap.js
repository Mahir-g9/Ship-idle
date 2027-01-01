(function () {
  const old = tickGameplay;
  tickGameplay = function (dt, t) {
    old(dt, t);
    if (!ghostMesh || !heldItem || !fpSheet) return;
    const p = ghostMesh.position, h = heldItem === "stairs" ? 0.14 : 0.08;
    const base = fpSheet.position.y + 0.14 + h;
    p.x = Math.round(p.x / 1.8) * 1.8; p.z = Math.round(p.z / 1.8) * 1.8;
    p.y = base + Math.max(0, Math.round((p.y - base) / 0.32)) * 0.32;
  };
  const render = renderFullInv;
  renderFullInv = function () {
    render();
    const grid = document.getElementById("full-inv-grid");
    let box = document.getElementById("raft-items");
    if (!box) { box = document.createElement("div"); box.id = "raft-items"; grid.after(box); }
    const list = [["Lantern", game.lanterns], ["Motor", game.motors], ["Bunk", game.bunks], ["Turret", game.turrets], ["Reinforce", Math.round(breakResist / 0.25)]].filter(x => x[1] > 0);
    box.innerHTML = "<b>On your raft</b>" + (list.length ? list.map(x => "<span>" + x[0] + " x" + x[1] + "</span>").join("") : "<span>Nothing yet</span>");
  };
  document.getElementById("btn-inv-more").addEventListener("click", () => renderFullInv());
})();
