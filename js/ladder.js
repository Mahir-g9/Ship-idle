(function () {
  const art = '<svg viewBox="0 0 64 64" width="36" height="36" fill="none" stroke-linecap="round"><path d="M18 6v52M46 6v52" stroke="#a86a32" stroke-width="7"/><path d="M18 16h28M18 28h28M18 40h28M18 52h28" stroke="#e8b878" stroke-width="5"/></svg>';
  ICONS.ladder = art;
  inv.ladder = inv.ladder || 0;
  const card = document.createElement("div"); card.className = "shop-card";
  card.innerHTML = '<div class="shop-ic">' + art + '</div><div class="shop-info"><b>Ladder</b><span>Climb by holding Jump</span></div><div class="shop-buy"><span></span><button id="trade-ladder">Buy</button></div>';
  const list = document.querySelector(".shop-list");
  list.appendChild(card);
  const price = card.querySelector(".shop-buy span");
  function paint() {
    const have = inv.boards || 0;
    price.style.color = have >= 2 ? "#4ade80" : have > 0 ? "#facc15" : "#ffffff";
    price.textContent = "Wood " + have + "/2";
  }
  card.querySelector("button").onclick = () => {
    if ((inv.boards || 0) < 2 || !spendInv("boards", 2)) return toast("Need 2 Wood");
    addInv("ladder", 1); paint(); updateHotbarUI(); toast("Ladder bought!");
  };
  document.getElementById("btn-upgrade").addEventListener("click", paint);
  paint();
  const old = tickGameplay;
  tickGameplay = function (dt, t) {
    old(dt, t);
    const feet = fp.y - EYE;
    const near = placedMeshes.some(m => {
      if (m.userData.kind !== "ladder") return false;
      const b = new THREE.Box3().setFromObject(m);
      return fp.x > b.min.x - 0.6 && fp.x < b.max.x + 0.6 && fp.z > b.min.z - 0.6 && fp.z < b.max.z + 0.6 && feet > b.min.y - 0.5 && feet < b.max.y + 0.15;
    });
    if (!near || fp.inWater) return;
    if (fp.jumpHeld) { fp.vy = 3.2; fp.onGround = false; }
    else if (fp.vy < -1.5) fp.vy = -1.5;
  };
  updateHotbarUI();
})();
