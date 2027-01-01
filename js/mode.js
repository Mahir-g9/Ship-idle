(function () {
  window.buildMode = "floor";
  window.tilt = 0;
  const svg = d => '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const floorIcons = [
    svg('<path d="M3 17h18"/>'),
    svg('<path d="M5 19L19 5M11 5h8v8"/>'),
    svg('<path d="M5 5l14 14M11 19h8v-8"/>')
  ];
  const bar = document.createElement("div"); bar.id = "mode-bar";
  document.getElementById("game-screen").appendChild(bar);
  const make = () => { const b = document.createElement("button"); b.addEventListener("pointerdown", e => e.stopPropagation()); bar.appendChild(b); return b; };
  const floor = make(), wall = make();
  wall.innerHTML = svg('<path d="M12 3v18M5 21h14"/>');
  function paint() {
    floor.innerHTML = floorIcons[window.tilt];
    floor.classList.toggle("on", window.buildMode === "floor");
    wall.classList.toggle("on", window.buildMode === "wall");
  }
  floor.onclick = e => {
    e.stopPropagation();
    if (window.buildMode === "floor") window.tilt = (window.tilt + 1) % 3;
    window.buildMode = "floor"; paint();
  };
  wall.onclick = e => { e.stopPropagation(); window.buildMode = "wall"; paint(); };
  calcPlaceAngle = () => window.buildMode === "wall" ? Math.PI / 2 : [0, Math.PI / 4, -Math.PI / 4][window.tilt];
  setInterval(() => { bar.style.display = heldItem === "boards" || heldItem === "stairs" ? "flex" : "none"; }, 150);
  paint();
})();
