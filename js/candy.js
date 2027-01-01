(function () {
  const bottom = document.querySelector(".launch-bottom");
  if (!bottom || document.getElementById("launch-settings")) return;
  const b = document.createElement("button");
  b.id = "launch-settings"; b.textContent = "Settings";
  b.onclick = e => { e.stopPropagation(); document.getElementById("modal-settings").classList.remove("hidden"); };
  bottom.appendChild(b);
})();
