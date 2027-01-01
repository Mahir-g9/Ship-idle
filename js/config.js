const APP_VERSION = "v2.2.1";
    const IS_DEV_BUILD = true;
    const state = { screen:"launch", soundOn:true, isNight:false, godMode:false, freeBuild:false, waveBoost:0, look:"natural" };
    const $ = (id) => document.getElementById(id);
    const toast = (m) => { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 1400); };
    function sync() {
      const l = state.screen === "launch";
      $("launch-screen").classList.toggle("hidden", !l);
      $("game-screen").classList.toggle("hidden", l);
      $("launch-version").textContent = APP_VERSION;
      $("launch-version").classList.toggle("hidden", !l);
      $("toggle-sound").textContent = state.soundOn ? "ON" : "OFF";
      $("toggle-sound").classList.toggle("on", state.soundOn);
      $("toggle-sky").textContent = state.isNight ? "NIGHT" : "DAY";
      $("toggle-sky").classList.toggle("on", !state.isNight);
      $("btn-open-cheats").classList.toggle("hidden", !IS_DEV_BUILD);
      $("cheat-god").textContent = "God Mode: " + (state.godMode ? "ON" : "OFF");
      $("cheat-god").classList.toggle("active", state.godMode);
      $("cheat-free").textContent = "Free Build: " + (state.freeBuild ? "ON" : "OFF");
      $("cheat-free").classList.toggle("active", state.freeBuild);
    }
    $("btn-play").onclick = () => { state.screen = "game"; sync(); };
    if ($("btn-back")) $("btn-back").onclick = () => { state.screen = "launch"; sync(); };
    if ($("btn-settings")) $("btn-settings").onclick = () => $("modal-settings").classList.remove("hidden");
    $("close-settings").onclick = () => $("modal-settings").classList.add("hidden");
    $("btn-open-cheats").onclick = () => { $("modal-settings").classList.add("hidden"); $("modal-cheats").classList.remove("hidden"); };
    $("close-cheats").onclick = () => $("modal-cheats").classList.add("hidden");
    $("modal-settings").onclick = (e) => { if (e.target.id === "modal-settings") $("modal-settings").classList.add("hidden"); };
    $("modal-cheats").onclick = (e) => { if (e.target.id === "modal-cheats") $("modal-cheats").classList.add("hidden"); };
    $("toggle-sound").onclick = () => { state.soundOn = !state.soundOn; sync(); };
    $("toggle-sky").onclick = () => { state.isNight = !state.isNight; sync(); };
    $("cheat-sky").onclick = () => { state.isNight = !state.isNight; sync(); toast(state.isNight ? "Night mode" : "Day mode"); };
    $("cheat-wave").onclick = () => { state.waveBoost = 1; $("modal-cheats").classList.add("hidden"); toast("Big wave!"); };
    $("cheat-god").onclick = () => { state.godMode = !state.godMode; sync(); };
    $("cheat-free").onclick = () => { state.freeBuild = !state.freeBuild; sync(); };

window.onerror = (msg, src, ln) => {
  const el = document.getElementById("toast"); if (!el) return;
  const txt = `${(src || "").split("/").pop() || "app"} L${ln}: ${msg}`;
  el.textContent = txt + " (tap to copy)";
  el.classList.add("show", "err");
  el.onclick = () => {
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => {
      const a = document.createElement("textarea"); a.value = txt; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove();
    }).finally(() => { el.textContent = "Copied error!"; setTimeout(() => el.classList.remove("show", "err"), 1100); });
  };
};

const PREFS_KEY = "ship_idle_prefs_v1";
function savePrefs(extra = {}) {
  try {
    const cur = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    localStorage.setItem(PREFS_KEY, JSON.stringify(Object.assign(cur, {
      soundOn: state.soundOn, isNight: state.isNight, look: state.look || "natural"
    }, extra)));
  } catch (e) {}
}
function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); } catch (e) { return {}; }
}

const SAVE_STATE_KEY = "ship_idle_state_v1";
function saveGameState() {
  if (typeof fp === "undefined") return;
  try {
    const data = {
      fp: { x: fp.x, y: fp.y, z: fp.z, yaw: fp.yaw, pitch: fp.pitch, breath: fp.breath, inWater: fp.inWater },
      inv: (typeof inv !== "undefined") ? inv : null,
      game: (typeof game !== "undefined") ? {
        act: game.act, hull: game.hull, lanterns: game.lanterns, motors: game.motors,
        bunks: game.bunks, turrets: game.turrets, crew: game.crew, piratesSunk: game.piratesSunk
      } : null
    };
    localStorage.setItem(SAVE_STATE_KEY, JSON.stringify(data));
  } catch (e) {}
}
function loadGameState() {
  try { return JSON.parse(localStorage.getItem(SAVE_STATE_KEY) || "null"); } catch (e) { return null; }
}
