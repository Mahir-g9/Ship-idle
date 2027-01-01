(function () {
  const S = b => '<svg viewBox="0 0 64 64" width="52" height="52">' + b + '</svg>';
  const P = (d, c) => '<path d="' + d + '" fill="' + c + '"/>';
  const L = (d, c, w) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const C = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
  const box = (x, y, w, h) => P("M" + x + " " + y + "l8-6h" + w + "l-8 6z", "#e8b878") + P("M" + x + " " + y + "h" + w + "v" + h + "h-" + w + "z", "#c08448") + P("M" + (x + w) + " " + y + "l8-6v" + h + "l-8 6z", "#8a5a2c");
  const wood = box(6, 38, 44, 10) + box(10, 22, 38, 10) + L("M12 43h28M18 27h22", "#8a5a2c", 2);
  const metal = P("M14 22h36l8 22H6z", "#9fb0c0") + P("M14 22h36l3 8H11z", "#d5dee6") + P("M6 44h52v6H6z", "#6c7d8d");
  const copper = P("M14 22h36l8 22H6z", "#d9824a") + P("M14 22h36l3 8H11z", "#f4b487") + P("M6 44h52v6H6z", "#a2572a");
  const money = C(32, 32, 24, "#d99a1e") + C(32, 32, 18, "#ffd45e") + L("M32 20v24M39 25c-3-4-14-4-14 2s14 4 14 10-11 6-15 2", "#a66f0c", 4);
  const art = {
    "trade-stair": S(box(6, 46, 40, 10) + box(18, 34, 28, 10) + box(30, 22, 16, 10)),
    "trade-reinforce": S(wood + P("M18 14h7v36h-7zM38 14h7v36h-7z", "#8797a6") + C(21.5, 27, 2, "#fff") + C(41.5, 27, 2, "#fff") + C(21.5, 43, 2, "#fff") + C(41.5, 43, 2, "#fff")),
    "trade-lantern": S(C(32, 36, 28, "rgba(255,200,80,.18)") + L("M22 18c0-16 20-16 20 0", "#c3ced8", 3) + P("M18 18h28l-5-7H23z", "#5b6875") + P("M21 20h22l3 28H18z", "#ffd45e") + P("M32 27c10 11 6 18 0 18s-10-7 0-18z", "#ff8a2a") + P("M15 48h34v8H15z", "#5b6875")),
    "trade-motor": S(P("M14 12q2-8 14-8h12q10 0 10 12v14H14z", "#e0503f") + P("M18 10q4-4 12-4h8l-2 5H18z", "#ff8a7c") + P("M27 30h10v20H27z", "#8797a6") + P("M22 30h20v6H22z", "#5b6875") + P("M32 50C14 36 10 62 32 53c22 9 18-17 0-3z", "#e8b44c") + C(32, 52, 4, "#5b6875")),
    "trade-bunk": S(P("M6 14h7v42H6zM51 28h7v28h-7z", "#8a5a2c") + P("M8 40h48v9H8z", "#c08448") + P("M13 31h38v9H13z", "#e9eef2") + P("M27 31h24v9H27z", "#3d82bd") + '<rect x="14" y="25" width="13" height="8" rx="3" fill="#fff"/>'),
    "trade-turret": S(P("M8 56l8-14h32l8 14z", "#c08448") + P("M16 42c0-24 32-24 32 0z", "#6c7d8d") + L("M34 30l22-16", "#43505d", 9) + L("M52 14l7 8", "#2d3843", 4) + C(29, 35, 5, "#d5dee6")),
    "trade-buy-board": S(wood)
  };
  ICONS.boards = S(wood); ICONS.metal = S(metal); ICONS.copper = S(copper); ICONS.money = S(money);
  ICONS.stairs = art["trade-stair"];
  ICONS.rod = S(L("M10 56L50 8", "#c08448", 5) + L("M10 56l10-12", "#5b6875", 8) + C(24, 45, 5, "#9fb0c0") + L("M50 8c8 10 8 24 4 34", "#d5dee6", 2) + C(54, 45, 5, "#e0503f"));
  document.getElementById("btn-upgrade").innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l3 12h10l3-9H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>';
  const cost = {
    "trade-stair": { boards: 2 }, "trade-reinforce": { boards: 3 }, "trade-lantern": { boards: 2 },
    "trade-motor": { copper: 3, metal: 1, raft: 1 }, "trade-bunk": { boards: 4 },
    "trade-turret": { metal: 2, copper: 1 }, "trade-buy-board": { money: 2 }
  };
  const names = { boards: "Wood", copper: "Copper", metal: "Metal", money: "Money", raft: "Reinforced raft" };
  const hud = document.getElementById("res-hud");
  function paint() {
    hud.querySelectorAll(".res-chip").forEach(c => {
      const w = c.textContent.trim().indexOf("Wood") === 0;
      c.classList.toggle("tap", w);
      c.classList.toggle("on", w && heldItem === "boards");
    });
    for (const id in cost) {
      const btn = document.getElementById(id);
      if (!btn) continue;
      btn.closest(".shop-card").querySelector(".shop-ic").innerHTML = art[id];
      btn.previousElementSibling.innerHTML = Object.entries(cost[id]).map(([k, need]) => {
        const have = k === "raft" ? (breakResist > 0 ? 1 : 0) : (inv[k] || 0);
        const color = have >= need ? "#4ade80" : have > 0 ? "#facc15" : "#ffffff";
        return '<em style="color:' + color + '">' + names[k] + " " + have + "/" + need + "</em>";
      }).join("");
    }
  }
  hud.addEventListener("click", e => {
    if (!e.target.closest(".res-chip.tap")) return;
    heldItem = heldItem === "boards" ? null : "boards";
    updateHotbarUI(); updateHeldVisual(); paint();
  });
  new MutationObserver(paint).observe(hud, { childList: true });
  new MutationObserver(paint).observe(document.getElementById("inv-slots"), { childList: true });
  document.getElementById("btn-upgrade").addEventListener("click", paint);
  updateResourceUI(); updateHotbarUI(); paint();
})();
