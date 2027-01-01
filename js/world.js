const LOOK_PRESETS = {
      natural: { exp:0.78, bri:1.00, con:1.04, sat:1.08, top:"#1f5fa8", mid:"#69b4e3", hor:"#fde4c4", sun:"#fff3c4", sea:"#0c527a", hi:0.44, di:1.08 },
      cinema:  { exp:0.72, bri:0.96, con:1.16, sat:1.14, top:"#123f6b", mid:"#4b8cb0", hor:"#e2c4a2", sun:"#ffe2a6", sea:"#083e59", hi:0.36, di:1.12 },
      golden:  { exp:0.80, bri:1.02, con:1.12, sat:1.24, top:"#3b4c80", mid:"#c47d64", hor:"#f7b267", sun:"#ffd166", sea:"#1a4966", hi:0.42, di:1.28 },
      storm:   { exp:0.62, bri:0.90, con:1.22, sat:0.82, top:"#1a2433", mid:"#3b4e63", hor:"#6e8296", sun:"#cbd5e1", sea:"#0b2436", hi:0.34, di:0.72 }
    };
    let targetLook = LOOK_PRESETS.natural;
    const _cTmp = new THREE.Color();
    function applyLook(name) {
      state.look = name;
      targetLook = LOOK_PRESETS[name] || LOOK_PRESETS.natural;
      const cv = $("fp-canvas");
      if (cv) {
        cv.style.transition = "filter 4s ease";
        cv.style.filter = `brightness(${targetLook.bri}) contrast(${targetLook.con}) saturate(${targetLook.sat})`;
      }
    }
    function lerpLook(dt) {
      if (!fpR || !fpSc) return;
      const p = state.isNight
        ? { exp:0.55, top:"#040d1d", mid:"#0f2e52", hor:"#22466a", sun:"#cbd5e1", sea:"#08263d", hi:0.28, di:0.45 }
        : (targetLook || LOOK_PRESETS.natural);
      const k = Math.min(1, dt * 0.65);
      fpR.toneMappingExposure += (p.exp - fpR.toneMappingExposure) * k;
      if (fpHemi) fpHemi.intensity += (p.hi - fpHemi.intensity) * k;
      if (fpDir) { fpDir.intensity += (p.di - fpDir.intensity) * k; fpDir.color.lerp(_cTmp.set(p.sun), k); }
      if (fpSea) fpSea.material.color.lerp(_cTmp.set(p.sea), k);
      if (fpSc.userData.skyMat) {
        const u = fpSc.userData.skyMat.uniforms;
        u.uTop.value.lerp(_cTmp.set(p.top), k);
        u.uMid.value.lerp(_cTmp.set(p.mid), k);
        u.uHor.value.lerp(_cTmp.set(p.hor), k);
        u.uSunCol.value.lerp(_cTmp.set(p.sun), k);
        fpSc.fog.color.lerp(_cTmp.set(p.hor), k);
        fpSc.background.copy(fpSc.fog.color);
      }
    }
// === 1st-Person Engine v0.1.0 (water reflections, raft physics, splash gravity, breath, pause) ===
    const FACE_STEPS = [2, 4, 8, 16]; // 2x2=4 (min), 4x4=16, 8x8=64, 16x16=256 faces per square unit
    let fpInit = false, fpR, fpSc, fpCam, fpSea, fpSheet, fpRim, fpClouds = [], fpHemi, fpDir, fpEnv;
    const splashes = [], ripples = []; let splashGeo = null, splashMat = null;
    const fp = { x:0, y:1.7, z:2.2, vy:0, yaw:0, pitch:-0.05, onGround:true, inWater:false, jumpHeld:false, swimUp:false, swimDown:false, breath:5.0, paused:false, splashOn:true, faceIdx:1, jx:0, jy:0, joyId:null, lookId:null, lx:0, ly:0, lastT:0, wasInWater:false };
    const EYE = 1.7, GRAV = -19, JUMP = 7.4, SPEED = 4.6, SHEET = 4.5, WATER_Y = -0.25;

    const waveH = (x, z, t) => (Math.sin(x * 0.32 + t * 2.0) * Math.cos(-z * 0.28 + t * 1.5) + 0.35 * Math.sin((x + z) * 0.21 + t * 1.3) + 0.2 * Math.sin(x * 0.47 - z * 0.33 + t * 2.6)) / 1.35 * (0.16 + state.waveBoost * 0.38) + (window.rippleH ? window.rippleH(x, z) : 0);

    function makeSkyEnv(renderer, night) {
      const c2 = document.createElement("canvas"); c2.width = 512; c2.height = 256;
      const g = c2.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
      if (night) { gr.addColorStop(0,"#051126"); gr.addColorStop(0.55,"#1a4269"); gr.addColorStop(1,"#041220"); }
      else { gr.addColorStop(0,"#1f6fb2"); gr.addColorStop(0.48,"#87ceeb"); gr.addColorStop(0.55,"#fde2b8"); gr.addColorStop(1,"#13557a"); }
      g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
      g.fillStyle = night ? "#e2e8f0" : "#fff7c2";
      g.beginPath(); g.arc(280, 74, 24, 0, Math.PI * 2); g.fill();
      const tex = new THREE.CanvasTexture(c2); tex.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(tex);
      tex.dispose(); pm.dispose(); return rt.texture;
    }

    let waterBusy = false;
    function buildWaterGeo() {
      if (!fpSea || waterBusy) return;
      waterBusy = true;
      const sub = FACE_STEPS[fp.faceIdx];
      const segs = Math.min(96, sub * 8);
      const ld = $("water-loader"), txt = $("water-loader-txt");
      if (txt) txt.textContent = `Loading water (${sub * sub} faces/m²)...`;
      if (ld) ld.classList.remove("hidden");
      setTimeout(() => {
        try {
          fpSea.geometry.dispose();
          fpSea.geometry = new THREE.PlaneGeometry(180, 180, segs, segs);
        } finally {
          setTimeout(() => { if (ld) ld.classList.add("hidden"); waterBusy = false; }, 80);
        }
      }, 30);
    }

    function spawnSplashes(x, y, z, count) {
      if (!fp.splashOn || !fpSc) return;
      state.waveBoost = Math.max(state.waveBoost, 0.45);
      // Expanding surface ripple ring
      const rm = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.72, 28),
        new THREE.MeshBasicMaterial({ color:"#e0f2fe", transparent:true, opacity:0.85, side:THREE.DoubleSide, depthWrite:false })
      );
      rm.rotation.x = -Math.PI / 2; rm.position.set(x, y + 0.08, z);
      rm.userData = { life: 1.4, max: 1.4 };
      if (window.addRipple) addRipple(x, z, 0.2, false);
      // Bigger foaming splash droplets bursting upward around player
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(splashGeo, splashMat);
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 1.8 + Math.random() * 3.4;
        m.position.set(x + Math.cos(a) * 0.7, y + 0.25, z + Math.sin(a) * 0.7);
        m.userData = { vx: Math.cos(a) * sp, vy: 3.8 + Math.random() * 3.4, vz: Math.sin(a) * sp, life: 1.7 };
        fpSc.add(m); splashes.push(m);
      }
    }

    function initFP() {
      if (fpInit || typeof THREE === "undefined") return;
      fpInit = true; splashGeo = new THREE.SphereGeometry(0.16, 7, 7); splashMat = new THREE.MeshBasicMaterial({ color:"#e0f2fe", transparent:true, opacity:0.85 });
      fpR = new THREE.WebGLRenderer({ canvas: $("fp-canvas"), antialias: true });
      fpR.shadowMap.enabled = true; fpR.shadowMap.type = THREE.PCFSoftShadowMap;
      fpR.toneMapping = THREE.ACESFilmicToneMapping; fpR.toneMappingExposure = 0.72;
      fpSc = new THREE.Scene();
      fpEnv = makeSkyEnv(fpR, state.isNight);
      fpSc.environment = fpEnv;
      fpSc.background = new THREE.Color("#87ceeb");
      fpSc.fog = new THREE.FogExp2("#87ceeb", 0.008);
      fpCam = new THREE.PerspectiveCamera(68, 1, 0.1, 220); fpSc.add(fpCam);
      fpHemi = new THREE.HemisphereLight("#bfe0ff", "#2c5a78", 0.42); fpSc.add(fpHemi);
      fpDir = new THREE.DirectionalLight("#fff1c2", 1.05); fpDir.position.set(14, 24, 12); fpDir.castShadow = true; fpSc.add(fpDir);
      // Atmospheric Sky Dome (Rayleigh + Mie horizon gradient)
      const skyGeo = new THREE.SphereGeometry(185, 32, 20);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color("#1f5fa8") },
          uMid: { value: new THREE.Color("#69b4e3") },
          uHor: { value: new THREE.Color("#fde4c4") },
          uSunDir: { value: new THREE.Vector3(0.28, 0.46, -0.84).normalize() },
          uSunCol: { value: new THREE.Color("#fff3c4") }
        },
        vertexShader: "varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader: "uniform vec3 uTop,uMid,uHor,uSunDir,uSunCol; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0); vec3 c=mix(uHor,uMid,smoothstep(0.0,0.32,h)); c=mix(c,uTop,smoothstep(0.28,0.92,h)); float sd=max(dot(vP,uSunDir),0.0); c+=uSunCol*pow(sd,22.0)*0.42 + vec3(1.0,0.98,0.9)*pow(sd,420.0)*1.3; gl_FragColor=vec4(c,1.0); }"
      });
      fpSc.add(new THREE.Mesh(skyGeo, skyMat));

      // Ultra-realistic layered Sun glow & corona sprite
      const sc2 = document.createElement("canvas"); sc2.width = sc2.height = 256;
      const sg2 = sc2.getContext("2d"), sgr = sg2.createRadialGradient(128,128,6,128,128,128);
      sgr.addColorStop(0,"rgba(255,253,240,1)"); sgr.addColorStop(0.14,"rgba(255,244,196,0.95)");
      sgr.addColorStop(0.32,"rgba(255,214,130,0.45)"); sgr.addColorStop(0.62,"rgba(255,190,110,0.12)");
      sgr.addColorStop(1,"rgba(255,190,110,0)"); sg2.fillStyle=sgr; sg2.fillRect(0,0,256,256);
      const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(sc2), blending:THREE.AdditiveBlending, depthWrite:false, transparent:true }));
      sunSprite.position.set(34, 56, -102); sunSprite.scale.set(44, 44, 1); fpSc.add(sunSprite);

      // Procedural volumetric-style clouds (sunlit cream top, cool slate underside)
      const makeCloudTex = (seed) => {
        const cc = document.createElement("canvas"); cc.width = 512; cc.height = 256;
        const g = cc.getContext("2d"); let rnd = seed * 9301 + 49297;
        const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 42; i++) {
          const px = 110 + r() * 292, py = 95 + r() * 92 + (1 - Math.abs((px - 256) / 200)) * -32;
          const rad = 28 + r() * 54, isLow = py > 142;
          const cg = g.createRadialGradient(px, py - rad * 0.22, rad * 0.1, px, py, rad);
          if (isLow) { cg.addColorStop(0,"rgba(205,220,238,0.42)"); cg.addColorStop(1,"rgba(175,198,224,0)"); }
          else { cg.addColorStop(0,"rgba(255,252,244,0.68)"); cg.addColorStop(0.55,"rgba(246,248,252,0.34)"); cg.addColorStop(1,"rgba(235,244,252,0)"); }
          g.fillStyle = cg; g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill();
        }
        return new THREE.CanvasTexture(cc);
      };
      const cloudTexes = [makeCloudTex(3), makeCloudTex(11), makeCloudTex(29)];
      for (let i = 0; i < 16; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexes[i % 3], transparent:true, depthWrite:false, opacity:0.88 }));
        const ang = (i / 16) * Math.PI * 2 + (i % 2) * 0.25, dist = 58 + (i % 4) * 24;
        sp.position.set(Math.cos(ang) * dist, 24 + (i % 4) * 5.5, Math.sin(ang) * dist);
        const w = 38 + (i % 3) * 16; sp.scale.set(w, w * 0.48, 1);
        sp.userData.spd = 0.7 + (i % 4) * 0.35; fpSc.add(sp); fpClouds.push(sp);
      }
      fpSc.userData.skyMat = skyMat;

      // Semi-transparent reflective ocean (user's story-engine.js wave equation + envMap reflections)
      const seaMat = new THREE.MeshStandardMaterial({ color:"#0c527a", roughness:0.14, metalness:0.58, transparent:true, opacity:0.78, side:THREE.DoubleSide, envMapIntensity:0.65 });
      fpSea = new THREE.Mesh(new THREE.PlaneGeometry(180, 180, 32, 32), seaMat);
      fpSea.rotation.x = -Math.PI / 2; fpSea.position.y = WATER_Y; fpSc.add(fpSea);

      // Plain white square sheet with wave physics (bobs, pitches, rolls)
      const wc = document.createElement("canvas"); wc.width = wc.height = 512;
      const wg = wc.getContext("2d"); wg.fillStyle = "#9c6639"; wg.fillRect(0, 0, 512, 512);
      const planks = 6, ph = 512 / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph, tone = i % 2 === 0 ? "#a97142" : "#945f34";
        wg.fillStyle = tone; wg.fillRect(0, y + 2, 512, ph - 4);
        for (let g = 0; g < 18; g++) {
          wg.strokeStyle = g % 2 ? "rgba(62,36,16,0.2)" : "rgba(255,224,180,0.1)";
          wg.lineWidth = 1.5 + (g % 3);
          wg.beginPath(); wg.moveTo(0, y + 6 + g * (ph / 19));
          wg.bezierCurveTo(170, y + g * (ph / 19) + 4, 340, y + g * (ph / 19) - 4, 512, y + 6 + g * (ph / 19));
          wg.stroke();
        }
        wg.fillStyle = "#3b2310"; wg.fillRect(0, y, 512, 4);
        [24, 488].forEach(nx => { wg.beginPath(); wg.arc(nx, y + ph * 0.5, 4, 0, Math.PI * 2); wg.fill(); });
      }
      const woodTex = new THREE.CanvasTexture(wc);
      fpSheet = new THREE.Mesh(new THREE.BoxGeometry(SHEET * 2, 0.28, SHEET * 2), new THREE.MeshStandardMaterial({ map:woodTex, bumpMap:woodTex, bumpScale:0.12, roughness:0.86, metalness:0.02, envMapIntensity:0.3 }));
      fpSheet.receiveShadow = true; window.woodMat = fpSheet.material; fpSc.add(fpSheet);
      fpRim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(SHEET * 2, 0.29, SHEET * 2)), new THREE.LineBasicMaterial({ color:"#94a3b8" }));
      fpSheet.add(fpRim);

      const pf = (typeof loadPrefs === "function") ? loadPrefs() : {};
      if (typeof pf.faceIdx === "number") fp.faceIdx = Math.max(0, Math.min(3, pf.faceIdx));
      if (typeof pf.splashOn === "boolean") fp.splashOn = pf.splashOn;
      if (pf.look) state.look = pf.look;
      if (typeof pf.soundOn === "boolean") state.soundOn = pf.soundOn;
      if (typeof pf.isNight === "boolean") state.isNight = pf.isNight;
      const wfSl = $("water-faces-slider"), wfVal = $("water-faces-val"), spBtn = $("toggle-splash");
      if (wfSl) wfSl.value = String(fp.faceIdx);
      if (wfVal) { const sub = FACE_STEPS[fp.faceIdx]; wfVal.textContent = `${sub * sub} faces/m² (${sub}×${sub})`; }
      if (spBtn) { spBtn.textContent = fp.splashOn ? "ON" : "OFF"; spBtn.classList.toggle("on", fp.splashOn); }
      document.querySelectorAll(".look-card").forEach(c => c.classList.toggle("active", c.dataset.look === state.look));
      if (typeof buildWaterGeo === "function") buildWaterGeo();
      if (typeof applyLook === "function" && !state.isNight) applyLook(state.look || "natural");
      const sv = (typeof loadGameState === "function") ? loadGameState() : null;
      if (sv && sv.fp) {
        if (Number.isFinite(sv.fp.x)) fp.x = sv.fp.x;
        if (Number.isFinite(sv.fp.y)) fp.y = sv.fp.y;
        if (Number.isFinite(sv.fp.z)) fp.z = sv.fp.z;
        if (Number.isFinite(sv.fp.yaw)) fp.yaw = sv.fp.yaw;
        if (Number.isFinite(sv.fp.pitch)) fp.pitch = sv.fp.pitch;
        if (Number.isFinite(sv.fp.breath)) fp.breath = Math.max(0.2, Math.min(5.0, sv.fp.breath));
        fp.inWater = !!sv.fp.inWater;
      }
      if (sv && sv.inv && typeof inv !== "undefined") {
        Object.assign(inv, sv.inv); if (!inv.rod || inv.rod < 1) inv.rod = 1;
        if (typeof updateResourceUI === "function") updateResourceUI();
        if (typeof updateHotbarUI === "function") updateHotbarUI();
      }
      if (sv && sv.game && typeof game !== "undefined") {
        Object.assign(game, sv.game);
        if (typeof rebuildDeckProps === "function") rebuildDeckProps();
        if (typeof updateStoryHUD === "function") updateStoryHUD();
      }
      resizeFP(); fp.lastT = performance.now(); requestAnimationFrame(tickFP);
    }

    function resizeFP() {
      if (!fpR || !fpCam) return;
      const w = window.innerWidth, h = window.innerHeight;
      fpR.setPixelRatio(window.GFX === "low" ? 0.8 : Math.min(window.devicePixelRatio || 1, window.GFX === "ultra" ? 2.5 : 1.5));
      fpR.setSize(w, h, false); fpCam.aspect = w / Math.max(1, h); fpCam.updateProjectionMatrix();
    }

    function resetPlayer() {
      fp.x = 0; fp.y = EYE + 0.1; fp.z = 2.2; fp.vy = 0; fp.breath = 5.0; fp.onGround = true; fp.inWater = false;
    }

    function tickFP(now) {
      requestAnimationFrame(tickFP);
      if (state.screen !== "game" || !fpR) return;
      const dt = Math.min((now - fp.lastT) / 1000, 0.05); fp.lastT = now;
      if (fp.paused) { fpR.render(fpSc, fpCam); return; }
      const t = now * 0.001;

      // Floating raft physics (sample wave heights at edges for real tilt/rotation)
      const hC = waveH(0, 0, t), hL = waveH(-SHEET, 0, t), hR = waveH(SHEET, 0, t), hF = waveH(0, SHEET, t), hB = waveH(0, -SHEET, t);
      fpSheet.position.y = hC - 0.12;
      fpSheet.rotation.z = Math.atan2(hR - hL, SHEET * 2) * 0.85;
      fpSheet.rotation.x = Math.atan2(hB - hF, SHEET * 2) * 0.85;

      // Movement (can walk off the sheet into the water!)
      const spd = fp.inWater ? SPEED * 0.62 : SPEED;
      const fwdX = -Math.sin(fp.yaw), fwdZ = -Math.cos(fp.yaw), rgtX = Math.cos(fp.yaw), rgtZ = -Math.sin(fp.yaw);
      fp.x += (fwdX * (-fp.jy) + rgtX * fp.jx) * spd * dt;
      fp.z += (fwdZ * (-fp.jy) + rgtZ * fp.jx) * spd * dt;

      const onSheet = Math.abs(fp.x) <= SHEET && Math.abs(fp.z) <= SHEET;
      const surfY = WATER_Y + waveH(fp.x, fp.z, t);
      const sheetTopY = fpSheet.position.y + 0.14;

      // Gravity & Swimming physics
      fp.inWater = !onSheet && (fp.y - EYE * 0.45) < surfY;
      if (fp.inWater && !fp.wasInWater) spawnSplashes(fp.x, surfY + 0.15, fp.z, 12);
      fp.wasInWater = fp.inWater;

      if (onSheet && fp.vy <= 0 && fp.y >= sheetTopY - 0.35 && fp.y <= sheetTopY + EYE + 0.25) {
        if (fp.y < sheetTopY + EYE - 0.05) {
          fp.y += (sheetTopY + EYE - fp.y) * Math.min(1, dt * 10);
          fp.vy = 0; fp.onGround = false;
        } else {
          fp.y = sheetTopY + EYE; fp.vy = 0; fp.onGround = true;
        }
      } else if (fp.inWater) {
        fp.onGround = false;
        const dirY = (fp.swimUp || fp.jumpHeld) ? 14.5 : (fp.swimDown ? -12.0 : -1.2);
        fp.vy += dirY * dt;
        fp.vy *= 0.90;
        fp.y += fp.vy * dt;
        if (fp.y > surfY + 1.2 && !(fp.swimUp || fp.jumpHeld)) fp.y = surfY + 1.2;
      } else {
        fp.onGround = false;
        fp.vy += GRAV * dt;
        fp.y += fp.vy * dt;
      }

      // 5-second Breath System when head is underwater
      const headUnder = fp.y < surfY + 0.05;
      $("uw-tint").classList.toggle("on", headUnder);
      $("btn-jump").classList.toggle("hidden", fp.inWater);
      $("swim-btns").classList.toggle("hidden", !fp.inWater);
      if (headUnder) {
        fp.breath = Math.max(0, fp.breath - dt);
        if (fp.breath <= 0) { toast("Out of breath! Respawned on raft"); resetPlayer(); }
      } else if (fp.breath < 5.0) {
        fp.breath = Math.min(5.0, fp.breath + dt * 2.5);
      }
      const showB = headUnder || fp.breath < 4.95;
      $("breath-wrap").classList.toggle("hidden", !showB);
      $("breath-label").textContent = "Breath " + fp.breath.toFixed(1) + "s";
      $("breath-fill").style.width = ((fp.breath / 5.0) * 100).toFixed(1) + "%";

      fpCam.position.set(fp.x, fp.y, fp.z);
      fpCam.rotation.order = "YXZ"; fpCam.rotation.y = fp.yaw; fpCam.rotation.x = fp.pitch;

      // View-cone wave culling: only simulate water where player is looking + nearby bubble
      if (!waterBusy) {
        const v = fpSea.geometry.attributes.position, amp = 0.16 + state.waveBoost * 0.38;
        const fx = -Math.sin(fp.yaw), fz = -Math.cos(fp.yaw);
        for (let n = 0; n < v.count; n++) {
          const vx = v.getX(n), vy = v.getY(n), dx = vx - fp.x, dz = -vy - fp.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > 576 && (dx * fx + dz * fz) < Math.sqrt(dSq) * 0.2) continue;
          v.setZ(n, waveH(vx, -vy, t));
        }
        v.needsUpdate = true; fpSea.geometry.computeVertexNormals();
      }

      // Update splash droplets (real gravity + sliding on tilted raft surface)
      const gSlideX = -Math.sin(fpSheet.rotation.z) * 12, gSlideZ = Math.sin(fpSheet.rotation.x) * 12;
      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i], u = sp.userData;
        u.vy -= 14 * dt; u.life -= dt;
        sp.position.x += u.vx * dt; sp.position.y += u.vy * dt; sp.position.z += u.vz * dt;
        const onS = Math.abs(sp.position.x) <= SHEET && Math.abs(sp.position.z) <= SHEET;
        if (onS && sp.position.y <= sheetTopY + 0.08 && u.vy < 0) {
          sp.position.y = sheetTopY + 0.08; u.vy = 0;
          u.vx += gSlideX * dt; u.vz += gSlideZ * dt; u.vx *= 0.96; u.vz *= 0.96;
        }
        if (u.life <= 0 || sp.position.y < WATER_Y - 1.5) { fpSc.remove(sp); splashes.splice(i, 1); }
      }

      // Animate expanding water ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i], u = rp.userData; u.life -= dt;
        const sc = 1 + (1 - u.life / u.max) * 7.5;
        rp.scale.set(sc, sc, 1); rp.material.opacity = Math.max(0, (u.life / u.max) * 0.85);
        rp.position.y = WATER_Y + waveH(rp.position.x, rp.position.z, t) + 0.09;
        if (u.life <= 0) { fpSc.remove(rp); rp.geometry.dispose(); rp.material.dispose(); ripples.splice(i, 1); }
      }
      for (const cl of fpClouds) { cl.position.x += cl.userData.spd * dt; if (cl.position.x > 135) cl.position.x = -135; }
      const skyHex = state.isNight ? "#0d2542" : "#b8dff5";
      fpSc.background.set(skyHex); fpSc.fog.color.set(skyHex);
      if (false) {
        const u = fpSc.userData.skyMat.uniforms;
        u.uTop.value.set(state.isNight ? "#040d1d" : "#1f5fa8");
        u.uMid.value.set(state.isNight ? "#0f2e52" : "#69b4e3");
        u.uHor.value.set(state.isNight ? "#22466a" : "#fde4c4");
        u.uSunCol.value.set(state.isNight ? "#cbd5e1" : "#fff3c4");
      }
      fpHemi.intensity = state.isNight ? 0.28 : 0.42; fpDir.intensity = state.isNight ? 0.45 : 1.05;
      if (typeof tickGameplay === "function") tickGameplay(dt, t);
      if (typeof tickStoryCombat === "function") tickStoryCombat(dt, t);
      fpR.render(fpSc, fpCam);
    }
