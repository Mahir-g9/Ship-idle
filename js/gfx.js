(function () {
  const KEY = "shipidle-gfx";
  let q = "medium";
  try { q = localStorage.getItem(KEY) || q; } catch (e) {}
  window.GFX = q;
  let ripple = null;
  function apply() {
    if (!fpR || !fpSea) return false;
    const dpr = window.devicePixelRatio || 1, q = window.GFX;
    fpR.setPixelRatio(q === "low" ? Math.min(dpr, 1) * .8 : q === "medium" ? Math.min(dpr, 1.5) : Math.min(dpr, 2.5));
    const m = fpSea.material;
    ripple = m.normalMap || ripple;
    m.normalMap = q === "low" ? null : ripple; m.needsUpdate = true;
    document.querySelectorAll("#gfx-row button").forEach(b => b.classList.toggle("on", b.dataset.q === q));
    return true;
  }
  document.querySelectorAll("#gfx-row button").forEach(b => {
    b.classList.toggle("on", b.dataset.q === q);
    b.onclick = () => {
      window.GFX = b.dataset.q;
      try { localStorage.setItem(KEY, window.GFX); } catch (e) {}
      document.querySelectorAll("#gfx-row button").forEach(x => x.classList.toggle("on", x === b));
      apply();
    };
  });
  const wait = setInterval(() => { if (fpSea && fpSea.material.normalMap && apply()) clearInterval(wait); }, 300);
})();
