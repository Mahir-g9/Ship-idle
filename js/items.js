(function () {
  const C = { w:"#a86a32", d:"#5c3516", m:"#8797a6", c:"#d9824a", g:"#bfe9ff", r:"#d9483b", b:"#2f6fa8", y:"#ffd45e", p:"#f1eee4", n:"#3f9b4f" };
  const post = (c, h, x, z) => [c, 0.1, h, 0.1, x, h / 2, z];
  const legs = (h, x, z) => [post("d", h, -x, -z), post("d", h, x, -z), post("d", h, -x, z), post("d", h, x, z)];
  const frame = [["d",0.12,1.8,0.16,-0.84,0.9,0], ["d",0.12,1.8,0.16,0.84,0.9,0], ["d",1.8,0.12,0.16,0,1.74,0]];
  const D = {
    window: ["Window Glass", 2, frame.concat([["d",1.8,0.12,0.16,0,0.06,0], ["d",0.08,1.6,0.1,0,0.9,0], ["d",1.6,0.08,0.1,0,0.9,0], ["g",1.58,1.58,0.04,0,0.9,0]])],
    door: ["Doorway", 3, frame],
    fence: ["Fence", 2, [post("d",0.9,-0.8,0), post("d",0.9,0,0), post("d",0.9,0.8,0), ["w",1.8,0.1,0.08,0,0.75,0], ["w",1.8,0.1,0.08,0,0.4,0]]],
    pillar: ["Pillar", 2, [["d",0.35,1.8,0.35,0,0.9,0], ["w",0.5,0.12,0.5,0,0.06,0], ["w",0.5,0.12,0.5,0,1.74,0]]],
    roof: ["Red Roof Tile", 2, [["r",1.8,0.16,1.8,0,0.08,0], ["d",1.8,0.08,0.12,0,0.18,0]]],
    table: ["Table", 3, legs(0.7, 0.45, 0.3).concat([["w",1.1,0.1,0.8,0,0.75,0]])],
    chair: ["Chair", 2, legs(0.4, 0.2, 0.2).concat([["w",0.5,0.08,0.5,0,0.44,0], ["w",0.5,0.55,0.08,0,0.72,-0.21]])],
    shelf: ["Bookshelf", 4, [["d",1,1.4,0.1,0,0.7,-0.15], ["w",1,0.06,0.35,0,0.45,0], ["w",1,0.06,0.35,0,0.95,0], ["r",0.1,0.35,0.25,-0.3,0.66,0], ["b",0.1,0.3,0.25,-0.15,0.63,0], ["n",0.1,0.38,0.25,0.25,1.17,0]]],
    chest: ["Treasure Chest", 4, [["w",0.8,0.4,0.5,0,0.2,0], ["d",0.84,0.18,0.54,0,0.49,0], ["y",0.12,0.18,0.04,0,0.38,0.27]]],
    barrel: ["Barrel", 2, [["w",0.6,0.9,0.6,0,0.45,0], ["m",0.64,0.07,0.64,0,0.2,0], ["m",0.64,0.07,0.64,0,0.7,0]]],
    crate: ["Storage Crate", 2, [["w",0.7,0.7,0.7,0,0.35,0], ["d",0.74,0.1,0.74,0,0.05,0], ["d",0.74,0.1,0.74,0,0.65,0]]],
    rug: ["Rug", 1, [["r",1.5,0.03,1.1,0,0.02,0], ["y",1.2,0.032,0.8,0,0.022,0], ["b",0.8,0.034,0.5,0,0.024,0]]],
    clock: ["Clock", 2, [["d",0.4,1.5,0.25,0,0.75,0], ["p",0.3,0.3,0.03,0,1.25,0.14], ["d",0.03,0.12,0.02,0,1.29,0.17], ["y",0.06,0.4,0.03,0,0.6,0.14]]],
    painting: ["Painting", 1, [["d",0.9,0.7,0.06,0,1.2,0], ["b",0.76,0.56,0.02,0,1.2,0.035], ["y",0.16,0.16,0.02,0.2,1.32,0.05], ["n",0.76,0.18,0.02,0,1.01,0.05]]],
    torch: ["Torch", 1, [post("d",1.1,0,0), ["r",0.18,0.14,0.18,0,1.16,0], ["y",0.14,0.2,0.14,0,1.32,0]]],
    campfire: ["Campfire", 3, [["m",0.8,0.1,0.8,0,0.05,0], ["d",0.7,0.12,0.14,0,0.16,0], ["d",0.14,0.12,0.7,0,0.22,0], ["r",0.3,0.25,0.3,0,0.4,0], ["y",0.16,0.3,0.16,0,0.52,0]]],
    lamp: ["Lamp Post", 2, [post("m",1.7,0,0), ["y",0.25,0.25,0.25,0,1.82,0], ["d",0.34,0.07,0.34,0,2,0]]],
    stove: ["Cooking Stove", 4, [["m",0.8,0.7,0.6,0,0.35,0], ["d",0.4,0.3,0.03,0,0.3,0.31], ["y",0.25,0.12,0.02,0,0.25,0.33], ["c",0.35,0.22,0.35,0,0.82,0]]],
    planter: ["Planter", 2, [["d",1,0.3,0.45,0,0.15,0], ["n",0.2,0.35,0.2,-0.3,0.47,0], ["n",0.2,0.5,0.2,0,0.55,0], ["n",0.2,0.3,0.2,0.3,0.45,0], ["r",0.12,0.12,0.12,0,0.86,0]]],
    purifier: ["Water Purifier", 4, [["m",0.6,0.15,0.6,0,0.08,0], ["g",0.45,0.6,0.45,0,0.45,0], ["b",0.38,0.35,0.38,0,0.33,0], ["c",0.5,0.12,0.5,0,0.81,0]]],
    wheel: ["Steering Wheel", 3, [post("d",0.9,0,0), ["w",0.8,0.08,0.08,0,1,0.08], ["w",0.08,0.8,0.08,0,1,0.08], ["d",0.55,0.07,0.07,0,1.28,0.08], ["d",0.55,0.07,0.07,0,0.72,0.08], ["c",0.16,0.16,0.12,0,1,0.1]]],
    anchor: ["Anchor", 3, [["m",0.12,1,0.12,0,0.6,0], ["m",0.5,0.1,0.12,0,0.95,0], ["m",0.8,0.14,0.14,0,0.14,0], ["m",0.14,0.3,0.14,-0.38,0.28,0], ["m",0.14,0.3,0.14,0.38,0.28,0]]],
    mast: ["Mast and Sail", 6, [post("d",3,0,0), ["d",1.6,0.08,0.08,0,2.8,0.08], ["p",1.45,1.6,0.03,0,1.95,0.1]]],
    flag: ["Flag", 1, [post("d",2,0,0), ["r",0.75,0.45,0.03,0.42,1.75,0]]],
    cannon: ["Cannon", 4, [["d",0.7,0.25,0.6,0,0.18,0], ["m",0.32,0.32,1.1,0,0.46,0.15], ["d",0.15,0.36,0.36,-0.4,0.18,0], ["d",0.15,0.36,0.36,0.4,0.18,0]]],
    spikes: ["Spike Rail", 3, [["d",1.8,0.16,0.2,0,0.08,0]].concat([-0.75,-0.45,-0.15,0.15,0.45,0.75].map(x => ["m",0.08,0.55,0.08,x,0.42,0]))],
    bell: ["Alarm Bell", 3, [post("d",1.5,-0.35,0), post("d",1.5,0.35,0), ["d",0.9,0.1,0.12,0,1.52,0], ["c",0.35,0.35,0.35,0,1.24,0]]],
    solar: ["Solar Panel", 4, [post("m",0.5,0,0), ["m",1.2,0.06,0.8,0,0.52,0], ["b",1.1,0.07,0.7,0,0.54,0]]],
    trophy: ["Golden Anchor Trophy", 6, [["d",0.4,0.3,0.4,0,0.15,0], ["y",0.08,0.5,0.08,0,0.55,0], ["y",0.4,0.08,0.08,0,0.4,0], ["y",0.25,0.07,0.07,0,0.72,0]]]
  };
  window.isItem = k => !!k && k.indexOf("x_") === 0 && !!D[k.slice(2)];
  const mats = {};
  const mat = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: C[c], roughness: c === "g" ? 0.05 : 0.65, metalness: c === "m" || c === "c" ? 0.6 : 0.05, transparent: c === "g", opacity: c === "g" ? 0.35 : 1, emissive: c === "y" ? "#a06a10" : "#000000" }));
  window.ITEM_LIST = []; window.ITEM_COST = {};
  const list = document.querySelector(".shop-list");
  Object.keys(D).forEach(key => {
    const id = "x_" + key, d = D[key];
    const art = '<svg viewBox="-1 -0.1 2 2.2" width="36" height="36"><g transform="translate(0 2) scale(1 -1)">' +
      d[2].map(p => '<rect x="' + (p[4] - p[1] / 2) * (key === "mast" ? 0.6 : 1) + '" y="' + (p[5] - p[2] / 2) * (key === "mast" ? 0.6 : 1) + '" width="' + p[1] * (key === "mast" ? 0.6 : 1) + '" height="' + p[2] * (key === "mast" ? 0.6 : 1) + '" fill="' + C[p[0]] + '"/>').join("") + '</g></svg>';
    ICONS[id] = art; inv[id] = inv[id] || 0;
    ITEM_LIST.push(id); ITEM_COST[id] = { boards: d[1] };
    const card = document.createElement("div"); card.className = "shop-card";
    card.innerHTML = '<div class="shop-ic">' + art + '</div><div class="shop-info"><b>' + d[0] + '</b></div><button id="trade-' + id + '"></button>';
    card.querySelector("button").onclick = () => {
      if ((inv.boards || 0) < d[1] || !spendInv("boards", d[1])) return toast("Not enough Wood");
      addInv(id, 1); updateHotbarUI(); toast(d[0] + " bought");
    };
    list.appendChild(card);
  });
  const geo = buildPlaceableGeo;
  buildPlaceableGeo = function (kind) {
    if (!isItem(kind)) return geo(kind);
    const g = new THREE.Group();
    D[kind.slice(2)][2].forEach(p => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p[1], p[2], p[3]), mat(p[0]));
      m.position.set(p[4], p[5], p[6]); m.castShadow = true; g.add(m);
    });
    g.userData.kind = kind;
    return g;
  };
  const props = window.propList;
  window.propList = () => props().concat(ITEM_LIST.filter(id => inv[id] > 0).map(id => [id, D[id.slice(2)][0]]));
  const tick = tickGameplay;
  tickGameplay = function (dt, t) {
    tick(dt, t);
    const l = ghostMesh && ghostMesh.userData.l;
    if (!l || !/^x_(window|door|fence|spikes)$/.test(heldItem || "")) return;
    if (l.p.clone().applyMatrix4(fpSheet.matrixWorld).distanceTo(ghostMesh.position) > 0.01) return;
    const a = Math.abs(Math.sin(fp.yaw)) > 0.707 ? "x" : "z", b = a === "x" ? "z" : "x";
    l.p[a] = Math.round((l.p[a] - 0.9) / 1.8) * 1.8 + 0.9;
    l.p[b] = Math.round(l.p[b] / 1.8) * 1.8;
    l.p.y = 0.14 + Math.round((l.p.y - 0.14) / 1.8) * 1.8;
    ghostMesh.position.copy(l.p).applyMatrix4(fpSheet.matrixWorld);
    ghostMesh.quaternion.copy(fpSheet.quaternion).multiply(l.q);
  };
})();
