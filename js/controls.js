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
    cvLook.addEventListener("pointerdown", (e) => { if (fp.paused) return; fp.lookId = e.pointerId; fp.lx = e.clientX; fp.ly = e.clientY; cvLook.setPointerCapture(e.pointerId); });
    cvLook.addEventListener("pointermove", (e) => {
      if (e.pointerId !== fp.lookId || fp.paused) return;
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
    $("pause-settings").onclick = () => { $("modal-pause").classList.add("hidden"); $("modal-settings").classList.remove("hidden"); };
    $("pause-title").onclick = () => { setPaused(false); state.screen = "launch"; sync(); };
    $("pause-quit").onclick = () => { setPaused(false); resetPlayer(); state.screen = "launch"; sync(); toast("Session ended"); };

    // Graphics settings
    $("water-faces-slider").oninput = (e) => {
      fp.faceIdx = parseInt(e.target.value, 10);
      const sub = FACE_STEPS[fp.faceIdx];
      $("water-faces-val").textContent = `${sub * sub} faces/m² (${sub}×${sub})`;
      clearTimeout(window.waterTimer); window.waterTimer = setTimeout(buildWaterGeo, 180);
    };
    $("toggle-splash").onclick = () => {
      fp.splashOn = !fp.splashOn;
      $("toggle-splash").textContent = fp.splashOn ? "ON" : "OFF";
      $("toggle-splash").classList.toggle("on", fp.splashOn);
    };

    // Fullscreen & responsive resize
    $("btn-fullscreen").onclick = () => {
      const el = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
      else (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
      setTimeout(() => { resize(); resizeFP(); }, 150);
    };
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
    if (typeof applyLook === "function") applyLook(card.dataset.look);
    toast("Look: " + card.querySelector(".look-name").textContent);
  });
});
