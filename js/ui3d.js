(function () {
  const card = document.querySelector("#modal-settings .modal-card");
  if (!card) return;
  const row = document.createElement("div"); row.className = "setting-row";
  row.innerHTML = '<span>Screen</span><button class="toggle-btn" id="btn-full">Fullscreen</button>';
  const head = card.querySelector(".modal-header");
  head.after(row);
  const btn = row.querySelector("button"), root = document.documentElement;
  const isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  btn.onclick = e => {
    e.stopPropagation();
    const go = isFull() ? (document.exitFullscreen || document.webkitExitFullscreen) : (root.requestFullscreen || root.webkitRequestFullscreen);
    if (!go) return toast("Fullscreen is not supported on this browser");
    const done = go.call(isFull() ? document : root);
    if (done && done.catch) done.catch(() => toast("Fullscreen was blocked"));
  };
  const paint = () => { btn.textContent = isFull() ? "Exit Fullscreen" : "Fullscreen"; };
  document.addEventListener("fullscreenchange", paint);
  document.addEventListener("webkitfullscreenchange", paint);
})();
