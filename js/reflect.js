(function () {
  const u = { uMirror: { value: null }, uMirrorMatrix: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 } };
  const cam = new THREE.PerspectiveCamera(), size = new THREE.Vector2();
  const pos = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion();
  let rt = null;
  function start() {
    if (!fpSea || !fpSea.material.normalMap) return setTimeout(start, 300);
    const m = fpSea.material;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = "uniform mat4 uMirrorMatrix;\nvarying vec4 vMirror;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvMirror = uMirrorMatrix * modelMatrix * vec4(transformed, 1.0);");
      s.fragmentShader = "uniform sampler2D uMirror;\nuniform float uMirrorOn;\nvarying vec4 vMirror;\n" + s.fragmentShader.replace("#include <tonemapping_fragment>",
        "vec3 flatUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\n" +
        "vec2 bend = (normal - flatUp).xy * 0.09;\n" +
        "vec3 mirrored = texture2D(uMirror, vMirror.xy / vMirror.w + bend).rgb;\n" +
        "float fres = 0.12 + 0.88 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);\n" +
        "gl_FragColor.rgb = mix(gl_FragColor.rgb, mirrored, clamp(fres, 0.0, 0.85) * uMirrorOn);\n" +
        "#include <tonemapping_fragment>");
    };
    m.customProgramCacheKey = () => "mirror";
    m.needsUpdate = true;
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
