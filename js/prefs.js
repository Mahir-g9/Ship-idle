(function () {
  const KEY = "shipidle-prefs", $id = i => document.getElementById(i);
  let p = {}, ready = false;
  try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const slider = $id("water-faces-slider");
  function save() {
    if (!ready) return;
    p.faces = slider.value; p.sound = state.soundOn; p.splash = fp.splashOn; p.look = state.look;
    p.mode = window.buildMode; p.tilt = window.tilt;
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  }
  $id("toggle-sky").addEventListener("click", () => setTimeout(() => { p.night = state.isNight; save(); }, 0));
  function restore() {
    if (!fpSc || state.screen === "launch") return setTimeout(restore, 300);
    if (p.faces !== undefined) {
      slider.value = p.faces;
      slider.dispatchEvent(new Event("input")); slider.dispatchEvent(new Event("change"));
    }
    if (p.sound !== undefined && p.sound !== state.soundOn) $id("toggle-sound").click();
    if (p.night !== undefined && p.night !== state.isNight) $id("toggle-sky").click();
    if (p.splash !== undefined && p.splash !== fp.splashOn) $id("toggle-splash").click();
    const look = document.querySelector('.look-card[data-look="' + p.look + '"]');
    if (look) look.click();
    const b = document.querySelectorAll("#mode-bar button");
    if (p.mode && b.length === 2) {
      window.tilt = (p.tilt + 2) % 3; b[0].click();
      if (p.mode === "wall") b[1].click();
    }
    ready = true;
  }
  restore();
  setInterval(save, 1500);
  addEventListener("pagehide", save);
})();
