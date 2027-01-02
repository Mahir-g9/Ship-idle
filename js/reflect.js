(function () {
  const u = { uMirror: { value: null }, uMirrorMatrix: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } };
  const cam = new THREE.PerspectiveCamera(), size = new THREE.Vector2();
  const pos = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion();
  let rt = null;
  const HEAD = [
    "uniform sampler2D uMirror; uniform float uMirrorOn; varying vec4 vMirror; varying vec3 vSeaPos;",
    "uniform vec3 rTop, rMid, rHor, rSunDir, rSunCol;", ""].join("\n");
  const BODY = [
    "vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz);",
    "vec3 V = normalize(cameraPosition - vSeaPos);",
    "vec3 R = reflect(-V, N); R.y = abs(R.y);",
    "float h = clamp(R.y, 0.0, 1.0);",
    "vec3 sky = mix(rHor, rMid, smoothstep(0.0, 0.32, h)); sky = mix(sky, rTop, smoothstep(0.28, 0.92, h));",
    "if (uMirrorOn > 0.5) sky = texture2D(uMirror, vMirror.xy / vMirror.w + N.xz * 0.07).rgb;",
    "float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);",
    "vec3 deep = diffuse * (0.35 + 0.45 * clamp(dot(N, rSunDir), 0.0, 1.0));",
    "float glint = pow(max(dot(R, rSunDir), 0.0), 600.0);",
    "gl_FragColor.rgb = mix(deep, sky, F) + rSunCol * glint * 6.0;",
    "#include <tonemapping_fragment>"].join("\n");
  function start() {
    const sky = fpSc && fpSc.userData.skyMat;
    if (!fpSea || !sky || !fpSea.material.normalMap) return setTimeout(start, 300);
    const m = fpSea.material, k = sky.uniforms;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { rTop: k.uTop, rMid: k.uMid, rHor: k.uHor, rSunDir: k.uSunDir, rSunCol: k.uSunCol });
      s.vertexShader = "uniform mat4 uMirrorMatrix;\nvarying vec4 vMirror;\nvarying vec3 vSeaPos;\n" + s.vertexShader.replace("#include <project_vertex>",
        "#include <project_vertex>\nvSeaPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvMirror = uMirrorMatrix * vec4(vSeaPos, 1.0);");
      s.fragmentShader = HEAD + s.fragmentShader.replace("#include <tonemapping_fragment>", BODY);
    };
    m.customProgramCacheKey = () => "sunsea";
    m.normalScale.set(0.28, 0.28); m.opacity = 0.92; m.needsUpdate = true;
    fpSea.onBeforeRender = (renderer, scene, camera) => {
      const on = window.GFX === "ultra" && camera !== cam;
      u.uMirrorOn.value = on ? 1 : 0;
      if (!on) return;
      renderer.getDrawingBufferSize(size);
      const w = Math.max(2, Math.round(size.x / 2)), h = Math.max(2, Math.round(size.y / 2));
      if (!rt) rt = new THREE.WebGLRenderTarget(w, h);
      else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      camera.getWorldPosition(pos); camera.getWorldQuaternion(q);
      dir.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
      dir.add(pos); dir.y = 2 * WATER_Y - dir.y;
      cam.position.set(pos.x, 2 * WATER_Y - pos.y, pos.z);
      cam.up.set(up.x, -up.y, up.z);
      cam.lookAt(dir);
      cam.far = camera.far; cam.updateMatrixWorld();
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      u.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const target = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
      fpSea.visible = false; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(target);
      renderer.shadowMap.autoUpdate = shadows; fpSea.visible = true;
      u.uMirror.value = rt.texture;
    };
  }
  start();
})();
