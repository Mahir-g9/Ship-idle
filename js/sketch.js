(function () {
  const $id = i => document.getElementById(i);
  const el = (cls, parent, html) => { const e = document.createElement("div"); e.className = cls; if (html !== undefined) e.innerHTML = html; parent.appendChild(e); return e; };
  const KEYS = ["boards", "metal", "copper", "money"];
  const bal = () => KEYS.map(k => '<span>' + ICONS[k] + (inv[k] || 0) + '</span>').join("");

  const hud = $id("res-hud");
  function strip() {
    hud.querySelectorAll(".res-chip").forEach(c => {
      const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      let n, list = [];
      while ((n = w.nextNode())) if (n.nodeValue.indexOf(":") > 0 && !n.parentNode.classList.contains("hid")) list.push(n);
      list.forEach(t => {
        const at = t.nodeValue.indexOf(":") + 1, h = document.createElement("i");
        h.className = "hid"; h.textContent = t.nodeValue.slice(0, at);
        t.nodeValue = t.nodeValue.slice(at).trim(); t.parentNode.insertBefore(h, t);
      });
    });
  }
  new MutationObserver(strip).observe(hud, { childList: true }); strip();

  const TABS = [["Building & Sailing", ["stair", "ladder", "reinforce", "motor", "buy-board"]], ["Defence", ["turret"]], ["Home", ["lantern", "bunk"]]];
  const COST = { stair: { boards: 2 }, ladder: { boards: 2 }, reinforce: { boards: 3 }, motor: { copper: 3, metal: 1 }, "buy-board": { money: 2 }, turret: { metal: 2, copper: 1 }, lantern: { boards: 2 }, bunk: { boards: 4 } };
  if (window.ITEM_LIST) { TABS.push(["Decor", ITEM_LIST]); Object.assign(COST, ITEM_COST); }
  let tab = 0, pick = "stair", qty = 1;
  const page = document.querySelector("#modal-upgrade .shop-page"), shop = el("sk-shop", page);
  const src = id => $id("trade-" + id).closest(".shop-card");
  const need = (id, times) => Object.keys(COST[id]).map(k => '<span class="' + ((inv[k] || 0) >= COST[id][k] * times ? "ok" : "") + '">' + ICONS[k] + (inv[k] || 0) + "/" + COST[id][k] * times + '</span>').join("");
  function draw() {
    const pic = id => src(id).querySelector(".shop-ic").innerHTML;
    shop.innerHTML = '<div class="sk-bal">' + bal() + '</div><div class="sk-tabs">' + TABS.map((t, i) => '<button data-t="' + i + '" class="' + (i === tab ? "on" : "") + '">' + t[0] + '</button>').join("") +
      '</div><div class="sk-body"><div class="sk-grid">' + TABS[tab][1].map(id => '<button data-i="' + id + '" class="' + (id === pick ? "on" : "") + '"><b>' + pic(id) + '</b>' + need(id, 1) + '</button>').join("") +
      '</div><div class="sk-craft"><h3>Crafting table</h3><div class="sk-pic">' + pic(pick) + '</div><p>' + src(pick).querySelector(".shop-info b").textContent + '</p>' + need(pick, qty) +
      '<div class="sk-qty"><button data-q="-1">−</button><b>' + qty + '</b><button data-q="1">+</button></div><button class="sk-buy">Buy</button></div></div>';
  }
  shop.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.t) { tab = +b.dataset.t; pick = TABS[tab][1][0]; qty = 1; }
    else if (b.dataset.i) { pick = b.dataset.i; qty = 1; }
    else if (b.dataset.q) qty = Math.max(1, Math.min(20, qty + +b.dataset.q));
    else for (let i = 0; i < qty; i++) $id("trade-" + pick).click();
    draw();
  };
  $id("btn-upgrade").addEventListener("click", () => setTimeout(draw, 30));

  const TIER = [["Wood", "#c08448", "#8a5a2c", 1], ["Iron", "#b9c6d2", "#68798a", 2], ["Gold", "#ffd45e", "#c28a12", 3], ["Legendary", "#ff9ad5", "#d4479b", 5]];
  const tierOf = n => n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;
  const crate = t => '<svg viewBox="0 0 64 64" width="56" height="56" stroke="#111" stroke-width="2" stroke-linejoin="round"><path d="M6 20L32 6l26 14-26 14z" fill="' + TIER[t][1] + '"/><path d="M6 20v28l26 12V34z" fill="' + TIER[t][2] + '"/><path d="M58 20v28L32 60V34z" fill="' + TIER[t][1] + '"/><path d="M19 27v27M45 27v27" stroke-width="4" fill="none"/></svg>';
  const screen = el("sk-screen hidden", document.body);
  let view = "quest";
  function paint() {
    const D = window.QD, q = D.q;
    q.box = q.box || []; q.ready = q.ready || [];
    while (q.crates > 0) { q.box.push(1); q.crates--; }
    let body = "";
    if (view === "quest") {
      const row = (i, ready) => { const x = D.Q[i]; return '<div class="sk-quest"><div><b>' + x[0] + '</b>' + (ready ? '<button data-take="' + i + '">Take</button>' : i === q.i ? '<small>' + Math.min(x[2], x[1]()) + "/" + x[2] + '</small>' : "") + '</div><div class="sk-prize">' + (x[4] ? crate(tierOf(x[4])) : "") + '<span>' + ICONS.money + x[3] + '</span></div></div>'; };
      body = q.ready.map(i => row(i, true)).join("") + D.Q.map((x, i) => i >= q.i ? row(i, false) : "").join("") || "<p>All quests claimed!</p>";
    } else body = '<div class="sk-crates">' + (q.box.map((t, i) => '<div class="sk-crate t' + t + '">' + crate(t) + '<b>' + TIER[t][0] + '</b><button data-open="' + i + '">Open</button></div>').join("") || "<p>No crates yet.</p>") + '</div>';
    screen.innerHTML = '<div class="sk-bal">' + bal() + '<button class="sk-x">×</button></div><div class="sk-tabs"><button data-v="quest" class="' + (view === "quest" ? "on" : "") + '">QUEST</button><button data-v="crates" class="' + (view === "crates" ? "on" : "") + '">CRATES</button></div><div class="sk-list">' + body + '</div>';
    D.save();
  }
  screen.onclick = e => {
    const b = e.target.closest("button"), D = window.QD, q = D.q;
    if (!b) return;
    e.stopPropagation();
    if (b.className === "sk-x") return screen.classList.add("hidden");
    if (b.className === "sk-close") return paint();
    if (b.dataset.v) view = b.dataset.v;
    if (b.dataset.take) {
      const i = +b.dataset.take, x = D.Q[i];
      q.ready.splice(q.ready.indexOf(i), 1); addInv("money", x[3]);
      if (x[4]) q.box.push(tierOf(x[4]));
    }
    if (b.dataset.open) {
      const t = q.box.splice(+b.dataset.open, 1)[0], m = TIER[t][3], got = {};
      KEYS.forEach(k => { got[k] = (1 + Math.floor(Math.random() * 5)) * m; addInv(k, got[k]); });
      q.opened++; paint();
      el("sk-got", screen, '<div><h2>You got</h2>' + KEYS.map(k => '<span>' + ICONS[k] + "+" + got[k] + '</span>').join("") + '<button class="sk-close">Close</button></div>');
      return;
    }
    paint();
  };
  window.openQuests = () => { paint(); screen.classList.remove("hidden"); };
})();
