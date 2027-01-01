// Joystick
    const jz = $("joy-zone"), jk = $("joy-knob"), jMax = 38;
    function setJoy(cx, cy) {
      const r = jz.getBoundingClientRect(); let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy); if (d > jMax) { dx = (dx / d) * jMax; dy = (dy / d) * jMax; }
      jk.style.transform = `translate(${dx}px, ${dy}px)`; fp.jx = dx / jMax; fp.jy = dy / jMax;
    }
    jz.addEventListener("pointerdown", (e) => { e.stopPropagation(); fp.joyId = e.pointerId; jz.setPointerCapture(e.pointerId); setJoy(e.clientX, e.clientY); });
    jz.addEventListener("pointermove", (e) => { if (e.pointerId === fp.joyId) setJoy(e.clientX, e.clientY); });
    const endJoy = (e) => { if (e.pointerId === fp.joyId) { fp.joyId = null; fp.jx = 0; fp.jy = 0; jk.style.transform = "translate(0,0)"; } };
    jz.addEventListener("pointerup", endJoy); jz.addEventListener("pointercancel", endJoy);

    // Jump / Swim-up
    const jb = $("btn-jump");
    jb.addEventListener("pointerdown", (e) => { e.stopPropagation(); fp.jumpHeld = true; if (fp.onGround) { fp.vy = JUMP; fp.onGround = false; } });
    const endJump = () => { fp.jumpHeld = false; };
    jb.addEventListener("pointerup", endJump); jb.addEventListener("pointercancel", endJump); jb.addEventListener("pointerleave", endJump);

    // Touch look
    const cvLook = $("fp-canvas");
    cvLook.addEventListener("pointerdown", (e) => { if (fp.paused || e.clientX < window.innerWidth * 0.5) return; fp.lookId = e.pointerId; fp.lx = e.clientX; fp.ly = e.clientY; cvLook.setPointerCapture(e.pointerId); });
    cvLook.addEventListener("pointermove", (e) => {
      if (e.pointerId !== fp.lookId || e.pointerId === fp.joyId || fp.paused) return;
      fp.yaw -= (e.clientX - fp.lx) * 0.0055; fp.pitch = Math.max(-1.25, Math.min(1.25, fp.pitch - (e.clientY - fp.ly) * 0.005));
      fp.lx = e.clientX; fp.ly = e.clientY;
    });
    const endLook = (e) => { if (e.pointerId === fp.lookId) fp.lookId = null; };
    cvLook.addEventListener("pointerup", endLook); cvLook.addEventListener("pointercancel", endLook);

    // Pause Menu wiring
    const setPaused = (v) => { fp.paused = v; $("modal-pause").classList.toggle("hidden", !v); };
    $("btn-pause").onclick = () => setPaused(!fp.paused);
    $("close-pause").onclick = () => setPaused(false);
    $("pause-resume").onclick = () => setPaused(false);
    $("close-settings").addEventListener("click", () => { fp.paused = false; fp.lastT = performance.now(); });
    $("pause-settings").onclick = () => { $("modal-pause").classList.add("hidden"); $("modal-settings").classList.remove("hidden"); };
    $("pause-title").onclick = () => { setPaused(false); state.screen = "launch"; sync(); };
    $("pause-quit").onclick = () => { setPaused(false); resetPlayer(); state.screen = "launch"; sync(); toast("Session ended"); };

    // Graphics settings
    $("water-faces-slider").oninput = (e) => {
      fp.faceIdx = parseInt(e.target.value, 10); savePrefs({ faceIdx: fp.faceIdx });
      const sub = FACE_STEPS[fp.faceIdx];
      $("water-faces-val").textContent = `${sub * sub} faces/m² (${sub}×${sub})`;
      clearTimeout(window.waterTimer); window.waterTimer = setTimeout(buildWaterGeo, 180);
    };
    $("toggle-splash").onclick = () => {
      fp.splashOn = !fp.splashOn; savePrefs({ splashOn: fp.splashOn });
      $("toggle-splash").textContent = fp.splashOn ? "ON" : "OFF";
      $("toggle-splash").classList.toggle("on", fp.splashOn);
    };

    // Fullscreen & responsive resize
    addEventListener("resize", () => { resize(); resizeFP(); });
    addEventListener("orientationchange", () => setTimeout(() => { resize(); resizeFP(); }, 180));
    document.addEventListener("fullscreenchange", () => setTimeout(() => { resize(); resizeFP(); }, 120));

    const origPlay = $("btn-play").onclick;
    $("btn-play").onclick = () => { origPlay(); initFP(); resizeFP(); fp.paused = false; fp.lastT = performance.now(); };
    addEventListener("load", () => { resize(); sync(); requestAnimationFrame(draw); });

const su = $("btn-swim-up"), sd = $("btn-swim-down");
if (su && sd) {
  su.addEventListener("pointerdown", (e) => { e.stopPropagation(); fp.swimUp = true; });
  const endSu = () => { fp.swimUp = false; };
  su.addEventListener("pointerup", endSu); su.addEventListener("pointercancel", endSu); su.addEventListener("pointerleave", endSu);
  sd.addEventListener("pointerdown", (e) => { e.stopPropagation(); fp.swimDown = true; });
  const endSd = () => { fp.swimDown = false; };
  sd.addEventListener("pointerup", endSd); sd.addEventListener("pointercancel", endSd); sd.addEventListener("pointerleave", endSd);
}

document.querySelectorAll(".look-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".look-card").forEach(c => c.classList.remove("active"));
    card.classList.add("active");
    if (typeof applyLook === "function") applyLook(card.dataset.look); savePrefs({ look: card.dataset.look });
    toast("Look: " + card.querySelector(".look-name").textContent);
  });
});

// === v0.2.0 Split-screen touch: Left = dynamic joystick, Right tap = JUMP, Right drag = LOOK ===
const dJoy = $("dyn-joy"), dKnob = $("dyn-joy-knob");
let rDownT = 0, rMoved = false;
cvLook.addEventListener("pointerdown", (e) => {
  if (fp.paused) return;
  if (e.clientX < window.innerWidth * 0.5) {
    fp.joyId = e.pointerId; fp.jx0 = e.clientX; fp.jy0 = e.clientY;
    dJoy.style.left = e.clientX + "px"; dJoy.style.top = e.clientY + "px";
    dJoy.classList.remove("hidden"); dKnob.style.transform = "translate(0,0)";
    cvLook.setPointerCapture(e.pointerId);
  } else {
    rDownT = performance.now(); rMoved = false;
  }
});
cvLook.addEventListener("pointermove", (e) => {
  if (e.pointerId === fp.joyId) {
    let dx = e.clientX - fp.jx0, dy = e.clientY - fp.jy0;
    const d = Math.hypot(dx, dy), mx = 38;
    if (d > mx) { dx = (dx / d) * mx; dy = (dy / d) * mx; }
    dKnob.style.transform = `translate(${dx}px,${dy}px)`;
    fp.jx = dx / mx; fp.jy = dy / mx;
  } else if (e.pointerId === fp.lookId) {
    rMoved = true;
  }
});
const endDyn = (e) => {
  if (e.pointerId === fp.joyId) {
    fp.joyId = null; fp.jx = 0; fp.jy = 0; dJoy.classList.add("hidden");
  } else if (e.clientX >= window.innerWidth * 0.5 && !rMoved && (performance.now() - rDownT) < 260 && fp.onGround && !fp.inWater) {
    fp.vy = JUMP; fp.onGround = false;
  }
};
cvLook.addEventListener("pointerup", endDyn); cvLook.addEventListener("pointercancel", endDyn);

$("btn-place").onclick = () => placeHeld();
$("btn-inv-more").onclick = () => { renderFullInv(); $("modal-inv").classList.remove("hidden"); };
$("close-inv").onclick = () => $("modal-inv").classList.add("hidden");
$("btn-upgrade").onclick = () => $("modal-upgrade").classList.remove("hidden");
$("close-upgrade").onclick = () => $("modal-upgrade").classList.add("hidden");
$("trade-stair").onclick = () => { if (spendInv("boards", 2)) { addInv("stairs", 1); toast("Crafted 1 Stair!"); } else toast("Need 2 Wood"); };
$("trade-reinforce").onclick = () => { if (spendInv("boards", 3)) { breakResist = Math.min(0.95, breakResist + 0.25); toast("Raft reinforced!"); } else toast("Need 3 Wood"); };
$("trade-buy-board").onclick = () => { if (spendInv("money", 2)) { addInv("boards", 1); toast("Bought 1 Wood!"); } else toast("Need 2 Money"); };
addEventListener("load", () => { updateResourceUI(); updateHotbarUI(); });

$("btn-fire").addEventListener("pointerdown",(e)=>{e.stopPropagation();e.preventDefault();if(typeof fireWeapon==="function")fireWeapon();});
$("trade-lantern").onclick=()=>{if(spendInv("boards",2)){game.lanterns++;rebuildDeckProps();advanceActCheck();toast("Lantern built!");}else toast("Need 2 Wood");};
$("trade-motor").onclick=()=>{if(breakResist<=0)return toast("Reinforce the raft first");if(inv.copper<3||inv.metal<1)return toast("Need 3 Copper & 1 Metal");spendInv("copper",3);spendInv("metal",1);game.motors++;rebuildDeckProps();advanceActCheck();toast("Motor built!");};
$("trade-bunk").onclick=()=>{if(game.crew>=4)return toast("Max 4 Crew!");if(spendInv("boards",4)){game.bunks++;game.crew++;rebuildDeckProps();advanceActCheck();toast("Crewmate rescued!");}else toast("Need 4 Wood");};
$("trade-turret").onclick=()=>{if(inv.copper>=1&&spendInv("metal",2)&&spendInv("copper",1)){game.turrets++;rebuildDeckProps();advanceActCheck();toast("Turret built!");}else toast("Need 2 Metal & 1 Copper");};
$("cheat-loot").onclick=()=>{addInv("boards",50);addInv("metal",50);addInv("copper",50);addInv("money",50);addInv("stairs",10);toast("+50 All Loot!");};
$("cheat-pirate").onclick=()=>{spawnPirate();$("modal-cheats").classList.add("hidden");};
$("cheat-boss").onclick=()=>{game.act=4;spawnBoss();$("modal-cheats").classList.add("hidden");};
$("cheat-crew").onclick=()=>{if(game.crew<4){game.bunks++;game.crew++;rebuildDeckProps();updateStoryHUD();toast("+1 Crewmate!");}};
$("win-replay").onclick=()=>location.reload();
addEventListener("load",()=>{if(typeof updateStoryHUD==="function")updateStoryHUD();});

setInterval(() => { if (typeof state !== "undefined" && state.screen === "game") saveGameState(); }, 1500);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGameState(); });
addEventListener("pagehide", () => saveGameState());

if($("btn-break"))$("btn-break").addEventListener("pointerdown",(e)=>{e.stopPropagation();e.preventDefault();if(typeof breakTargeted==="function")breakTargeted();});
if($("btn-fish"))$("btn-fish").addEventListener("pointerdown",(e)=>{e.stopPropagation();e.preventDefault();if(typeof castFishingRod==="function")castFishingRod();});

if ($("btn-br-jump")) $("btn-br-jump").addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); fp.jumpHeld = true; if (fp.onGround && !fp.inWater) { fp.vy = JUMP; fp.onGround = false; } });
if ($("btn-br-jump")) { const ej = () => { fp.jumpHeld = false; }; $("btn-br-jump").addEventListener("pointerup", ej); $("btn-br-jump").addEventListener("pointercancel", ej); }
if ($("btn-br-break")) $("btn-br-break").addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); if (typeof breakTargeted === "function") breakTargeted(); });
if ($("btn-br-attack")) $("btn-br-attack").addEventListener("pointerdown", (e) => {
  e.stopPropagation(); e.preventDefault();
  if (heldItem === "rod") { if (typeof triggerRodAction === "function") triggerRodAction(); }
  else if (typeof fireWeapon === "function") fireWeapon();
});

;(function settingsResume(){ const m = $("modal-settings"); let open = false; new MutationObserver(() => { const now = !m.classList.contains("hidden"); if (open && !now) { fp.paused = false; fp.lastT = performance.now(); } open = now; }).observe(m, { attributes: true, attributeFilter: ["class"] }); })();
