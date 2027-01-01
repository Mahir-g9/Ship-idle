(function () {
  window.buildMode = "floor";
  const bar = document.createElement("div"); bar.id = "mode-bar";
  document.getElementById("game-screen").appendChild(bar);
  ["floor", "wall"].forEach(name => {
    const b = document.createElement("button");
    b.textContent = name === "floor" ? "Floor" : "Wall";
    b.dataset.m = name;
    b.addEventListener("pointerdown", e => e.stopPropagation());
    b.onclick = e => { e.stopPropagation(); window.buildMode = name; paint(); };
    bar.appendChild(b);
  });
  function paint() {
    bar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.m === window.buildMode));
  }
  calcPlaceAngle = function () {
    if (window.buildMode === "wall") return Math.PI / 2;
    if (fp.pitch > 0.14) return Math.PI / 4;
    if (fp.pitch < -0.75) return -Math.PI / 4;
    return 0;
  };
  setInterval(() => { bar.style.display = heldItem === "boards" || heldItem === "stairs" ? "flex" : "none"; }, 150);
  paint();
})();
