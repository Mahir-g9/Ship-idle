(function () {
  const S = b => '<svg viewBox="0 0 64 64" width="52" height="52" stroke="#2b1a0e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + b + '</svg>';
  const art = {
    "trade-stair": S('<path d="M6 54V44h13V34h13V24h13V12h13v42z" fill="#b97a3f"/><path d="M6 44h13M19 34h13M32 24h13M45 12h13" stroke="#f0c48a" stroke-width="4"/>'),
    "trade-reinforce": S('<rect x="6" y="14" width="52" height="12" rx="3" fill="#b97a3f"/><rect x="6" y="26" width="52" height="12" rx="3" fill="#a86a32"/><rect x="6" y="38" width="52" height="12" rx="3" fill="#b97a3f"/><path d="M17 10h8v44h-8zM39 10h8v44h-8z" fill="#8d9aa8"/><g fill="#e8edf2"><circle cx="21" cy="20" r="2"/><circle cx="43" cy="20" r="2"/><circle cx="21" cy="44" r="2"/><circle cx="43" cy="44" r="2"/></g>'),
    "trade-lantern": S('<path d="M22 14c0-12 20-12 20 0" fill="none" stroke="#c9d1d9" stroke-width="3"/><path d="M18 14h28l-4 8H22z" fill="#55606c"/><path d="M22 22h20l4 28H18z" fill="#ffd45e"/><path d="M32 29c9 9 5 16 0 16s-9-7 0-16z" fill="#ff8a2a"/><rect x="15" y="50" width="34" height="8" rx="2" fill="#55606c"/>'),
    "trade-motor": S('<rect x="14" y="8" width="34" height="22" rx="7" fill="#d9483b"/><path d="M20 15h22M20 21h22" stroke="#ffd2cc"/><path d="M26 30h10v18H26z" fill="#8d9aa8"/><path d="M31 50C18 38 12 58 31 52c19 6 13-14 0-2z" fill="#e2b04a"/><circle cx="31" cy="51" r="3" fill="#55606c"/>'),
    "trade-bunk": S('<path d="M6 16v40M58 30v26" stroke="#8a5a2e" stroke-width="6"/><rect x="8" y="36" width="50" height="12" fill="#b97a3f"/><rect x="10" y="28" width="17" height="9" rx="4" fill="#f4f1e8"/><path d="M26 30h26q6 0 6 8H26z" fill="#3d7fb8"/>'),
    "trade-turret": S('<path d="M10 56l6-14h30l6 14z" fill="#b97a3f"/><path d="M18 42c0-20 26-20 26 0z" fill="#6f7d8c"/><path d="M34 26l22-14 5 8-22 13z" fill="#45515e"/><circle cx="31" cy="36" r="4" fill="#d9dee4"/>'),
    "trade-buy-board": S('<path d="M10 22h40v24H10z" fill="#a86a32"/><ellipse cx="50" cy="34" rx="8" ry="12" fill="#e7bd85"/><ellipse cx="50" cy="34" rx="4" ry="6" fill="none" stroke="#a86a32"/><path d="M16 29h20M20 39h18" stroke="#70431f"/>')
  };
  const cost = {
    "trade-stair": { boards: 2 }, "trade-reinforce": { boards: 3 }, "trade-lantern": { boards: 2 },
    "trade-motor": { copper: 3, metal: 1, raft: 1 }, "trade-bunk": { boards: 4 },
    "trade-turret": { metal: 2, copper: 1 }, "trade-buy-board": { money: 2 }
  };
  const names = { boards: "Wood", copper: "Copper", metal: "Metal", money: "Money", raft: "Reinforced raft" };
  function paint() {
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
  new MutationObserver(paint).observe(document.getElementById("res-hud"), { childList: true, subtree: true });
  document.getElementById("btn-upgrade").addEventListener("click", paint);
  paint();
})();
