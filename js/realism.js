(function () {
  var started = false;
  var lastTime = performance.now();
  var prevShark = { x: 0, y: 0, z: 0, yaw: 0, init: false };
  var sharkState = { phase: 0, bank: 0, pitch: 0, wakeTimer: 0, styled: false };
  var heldState = { baseRotX: null, baseRotY: null, baseRotZ: null, basePosY: null, swayT: 0 };
  var mistPts = null;
  var mistVel = null;
  var mistCount = 48;
  var ripplePool = [];
  var activeRipples = 0;

  function findScene() {
    if (window.fpScene && window.fpScene.isScene) return window.fpScene;
    if (window.scene && window.scene.isScene) return window.scene;
    return null;
  }

  function findCamera() {
    if (window.fpCamera && window.fpCamera.isCamera) return window.fpCamera;
    if (window.camera && window.camera.isCamera) return window.camera;
    return null;
  }

  function findShark(scene) {
    if (window.shark && window.shark.position) return window.shark;
    if (window.sharkGroup && window.sharkGroup.position) return window.sharkGroup;
    if (window.sharkObj && window.sharkObj.mesh) return window.sharkObj.mesh;
    if (!scene || !scene.children) return null;
    for (var i = 0; i < scene.children.length; i++) {
      var c = scene.children[i];
      if (!c) continue;
      var nm = (c.name || "").toLowerCase();
      if (nm.indexOf("shark") !== -1) return c;
    }
    return null;
  }

  function findHeldItem(cam) {
    if (window.rodGroup && window.rodGroup.position) return window.rodGroup;
    if (window.heldGroup && window.heldGroup.position) return window.heldGroup;
    if (window.heldMesh && window.heldMesh.position) return window.heldMesh;
    if (!cam || !cam.children || !cam.children.length) return null;
    return cam.children[0];
  }

  function upgradeSharkMaterial(shark) {
    if (sharkState.styled || !shark || !shark.traverse) return;
    sharkState.styled = true;
    shark.traverse(function (o) {
      if (o.isMesh && o.material) {
        var m = o.material;
        if (typeof m.roughness === "number") m.roughness = 0.14;
        if (typeof m.metalness === "number") m.metalness = 0.42;
        if (typeof m.envMapIntensity === "number") m.envMapIntensity = 1.15;
        m.needsUpdate = true;
      }
      if (o.userData && o.userData._origZ === undefined) {
        o.userData._origZ = o.position.z;
        o.userData._origX = o.position.x;
        o.userData._origY = o.position.y;
        o.userData._origRotY = o.rotation.y;
        o.userData._origRotZ = o.rotation.z;
        o.userData._origRotX = o.rotation.x;
      }
    });
  }

  function initRipples(scene) {
    if (ripplePool.length || typeof THREE === "undefined") return;
    var geo = new THREE.RingGeometry(0.28, 0.42, 20);
    geo.rotateX(-Math.PI / 2);
    for (var i = 0; i < 12; i++) {
      var mat = new THREE.MeshBasicMaterial({
        color: 0xdff4ff,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      var m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.userData.life = 0;
      m.userData.maxLife = 1.3;
      scene.add(m);
      ripplePool.push(m);
    }
  }

  function spawnWake(x, z, scale) {
    if (!ripplePool.length) return;
    var r = ripplePool[activeRipples % ripplePool.length];
    activeRipples++;
    r.position.set(x, 0.06, z);
    r.scale.set(scale, 1, scale);
    r.userData.life = r.userData.maxLife;
    r.material.opacity = 0.36;
    r.visible = true;
  }

  function initMist(scene) {
    if (mistPts || typeof THREE === "undefined") return;
    var pos = new Float32Array(mistCount * 3);
    mistVel = new Float32Array(mistCount * 3);
    for (var i = 0; i < mistCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 28;
      pos[i * 3 + 1] = 0.25 + Math.random() * 2.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 28;
      mistVel[i * 3] = 0.55 + Math.random() * 0.85;
      mistVel[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      mistVel[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      color: 0xe6f4fb,
      size: 0.22,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    mistPts = new THREE.Points(g, mat);
    mistPts.frustumCulled = false;
    scene.add(mistPts);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function tickShark(shark, dt, nowSec) {
    upgradeSharkMaterial(shark);

    var sx = shark.position.x;
    var sy = shark.position.y;
    var sz = shark.position.z;
    var yaw = shark.rotation.y || 0;

    if (!prevShark.init) {
      prevShark.x = sx;
      prevShark.y = sy;
      prevShark.z = sz;
      prevShark.yaw = yaw;
      prevShark.init = true;
      return;
    }

    var dx = sx - prevShark.x;
    var dz = sz - prevShark.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    var speed = Math.min(18, dist / Math.max(dt, 0.001));
    var dYaw = wrapAngle(yaw - prevShark.yaw) / Math.max(dt, 0.001);

    prevShark.x = sx;
    prevShark.y = sy;
    prevShark.z = sz;
    prevShark.yaw = yaw;

    // Faster, sharper tail whip when lunging; smooth glide when cruising
    var swimFreq = 3.2 + Math.min(6.5, speed * 0.85);
    sharkState.phase += dt * swimFreq;
    var amp = 0.09 + Math.min(0.14, speed * 0.014);

    // Smooth bank (roll) into turns + subtle wave pitch glide
    var targetBank = Math.max(-0.42, Math.min(0.42, -dYaw * 0.22));
    var wavePitch = Math.sin(nowSec * 1.45 + sx * 0.2) * 0.08;
    sharkState.bank += (targetBank - sharkState.bank) * Math.min(1, dt * 4.5);
    sharkState.pitch += (wavePitch - sharkState.pitch) * Math.min(1, dt * 3.2);

    shark.rotation.z = sharkState.bank + Math.sin(sharkState.phase) * 0.04;
    shark.rotation.x = sharkState.pitch;

    // Articulated S-curve body & fin micro-motion across child parts
    var kids = shark.children || [];
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (!k || k.userData._origZ === undefined) continue;
      var oz = k.userData._origZ;
      var oy = k.userData._origY;
      var ox = k.userData._origX;
      var distBack = Math.max(0, -oz);
      var flex = Math.sin(sharkState.phase - distBack * 1.35);

      // Tail / rear body sways laterally with travelling sine wave
      if (distBack > 0.25) {
        k.position.x = ox + flex * amp * (0.45 + distBack * 0.45);
        k.rotation.y = k.userData._origRotY + flex * (0.18 + distBack * 0.14);
      } else {
        // Subtle head counter-sway
        k.position.x = ox + Math.sin(sharkState.phase) * 0.025;
        k.rotation.y = k.userData._origRotY - Math.sin(sharkState.phase) * 0.045;
      }

      // Pectoral fin feathering on left/right side parts
      if (Math.abs(ox) > 0.22 && oy < 0.25) {
        k.rotation.z = k.userData._origRotZ + Math.sin(nowSec * 2.4 + oz) * 0.12 * (ox > 0 ? 1 : -1);
      }
      // Subtle dorsal fin slice roll
      if (oy > 0.28) {
        k.rotation.z = k.userData._origRotZ + flex * 0.09;
      }
    }

    // Wake foam ripples behind shark when skimming near the surface
    sharkState.wakeTimer -= dt;
    if (sy > -1.45 && speed > 0.35 && sharkState.wakeTimer <= 0) {
      sharkState.wakeTimer = Math.max(0.18, 0.52 - speed * 0.03);
      var backX = sx - Math.sin(yaw) * 1.15;
      var backZ = sz - Math.cos(yaw) * 1.15;
      if (typeof window.spawnRipple === "function") {
        window.spawnRipple(backX, backZ, 0.8 + Math.min(0.6, speed * 0.08));
      } else {
        spawnWake(backX, backZ, 0.75 + Math.min(0.55, speed * 0.07));
      }
    }
  }

  function tickMist(cam, dt) {
    if (!mistPts || !cam) return;
    var attr = mistPts.geometry.attributes.position;
    var arr = attr.array;
    var cx = cam.position.x;
    var cz = cam.position.z;
    for (var i = 0; i < mistCount; i++) {
      var idx = i * 3;
      arr[idx] += mistVel[idx] * dt;
      arr[idx + 1] += mistVel[idx + 1] * dt;
      arr[idx + 2] += mistVel[idx + 2] * dt;
      if (arr[idx] - cx > 14) arr[idx] = cx - 14;
      if (arr[idx] - cx < -14) arr[idx] = cx + 14;
      if (arr[idx + 2] - cz > 14) arr[idx + 2] = cz - 14;
      if (arr[idx + 2] - cz < -14) arr[idx + 2] = cz + 14;
      if (arr[idx + 1] < 0.15 || arr[idx + 1] > 2.8) mistVel[idx + 1] *= -1;
    }
    attr.needsUpdate = true;
  }

  function tickRipples(dt) {
    for (var i = 0; i < ripplePool.length; i++) {
      var r = ripplePool[i];
      if (!r.visible) continue;
      r.userData.life -= dt;
      if (r.userData.life <= 0) {
        r.visible = false;
        continue;
      }
      var p = 1 - r.userData.life / r.userData.maxLife;
      var s = 0.7 + p * 3.1;
      r.scale.set(s, 1, s);
      r.material.opacity = (1 - p) * 0.34;
    }
  }

  function tickHeldSway(cam, dt) {
    var held = findHeldItem(cam);
    if (!held || !held.position) return;
    if (heldState.basePosY === null) {
      heldState.basePosY = held.position.y;
      heldState.baseRotX = held.rotation.x;
      heldState.baseRotY = held.rotation.y;
      heldState.baseRotZ = held.rotation.z;
    }
    heldState.swayT += dt;
    var t = heldState.swayT;
    var breathing = Math.sin(t * 1.9) * 0.008;
    var swell = Math.cos(t * 1.15) * 0.012;
    held.position.y = heldState.basePosY + breathing;
    held.rotation.z = heldState.baseRotZ + swell;
    held.rotation.x = heldState.baseRotX + Math.sin(t * 1.35) * 0.01;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (window.fp && window.fp.paused) return;

    var scene = findScene();
    var cam = findCamera();
    if (!scene) return;

    if (!started) {
      started = true;
      initMist(scene);
      initRipples(scene);
    }

    var shark = findShark(scene);
    if (shark) tickShark(shark, dt, now / 1000);
    tickMist(cam, dt);
    tickRipples(dt);
    tickHeldSway(cam, dt);
  }

  requestAnimationFrame(loop);
})();
