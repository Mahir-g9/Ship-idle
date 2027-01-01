const c = $("world-canvas"), ctx = c.getContext("2d"); let cw = 0, ch = 0;
    function resize() { const d = Math.min(window.devicePixelRatio || 1, 2); cw = innerWidth; ch = innerHeight; c.width = cw * d; c.height = ch * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    function draw(now) {
      const t = now * 0.001, hy = ch * 0.44, sx = cw * 0.5, sy = hy - Math.min(cw, ch) * 0.09, sr = Math.max(30, Math.min(cw, ch) * 0.075);
      state.waveBoost *= 0.96;
      const sg = ctx.createLinearGradient(0, 0, 0, hy);
      if (state.isNight) { sg.addColorStop(0,"#051126"); sg.addColorStop(1,"#2a567d"); }
      else { sg.addColorStop(0,"#195891"); sg.addColorStop(.58,"#4da4db"); sg.addColorStop(1,"#f7d4a3"); }
      ctx.fillStyle = sg; ctx.fillRect(0, 0, cw, hy + 2);
      const gl = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 4.4);
      gl.addColorStop(0, state.isNight ? "rgba(226,232,240,.95)" : "rgba(255,249,214,1)");
      gl.addColorStop(0.28, state.isNight ? "rgba(186,210,235,.32)" : "rgba(255,214,122,.5)");
      gl.addColorStop(1, "rgba(255,214,122,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, sr * 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = state.isNight ? "#eef2f6" : "#fff7d4";
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      const wg = ctx.createLinearGradient(0, hy, 0, ch);
      if (state.isNight) { wg.addColorStop(0,"#1d4b6e"); wg.addColorStop(1,"#041220"); }
      else { wg.addColorStop(0,"#3b92b5"); wg.addColorStop(.32,"#156389"); wg.addColorStop(1,"#051e31"); }
      ctx.fillStyle = wg; ctx.fillRect(0, hy, cw, ch - hy);
      for (let i = 0; i < 36; i++) {
        const p = i / 36, y = hy + Math.pow(p, 1.55) * (ch - hy);
        const w = sr * (0.85 + p * 2.4) * (0.65 + 0.35 * Math.sin(t * 3 + i * 1.7));
        const wob = Math.sin(t * 2.5 + i * 0.8) * (4 + p * 18 + state.waveBoost * 16);
        const a = (1 - p * 0.72) * (state.isNight ? 0.3 : 0.48);
        ctx.fillStyle = state.isNight ? `rgba(219,234,254,${a})` : `rgba(255,236,179,${a})`;
        ctx.fillRect(sx - w / 2 + wob, y, w, 2 + p * 5);
      }
      for (let i = 0; i < 7; i++) {
        const p = (i + 1) / 8, by = hy + Math.pow(p, 1.4) * (ch - hy), amp = (2.5 + p * 7) * (1 + state.waveBoost * 1.8);
        ctx.beginPath(); ctx.moveTo(0, ch);
        for (let x = 0; x <= cw; x += 24) ctx.lineTo(x, by + Math.sin(x * 0.012 + t * (1.1 + i * 0.16) + i) * amp);
        ctx.lineTo(cw, ch); ctx.closePath();
        ctx.fillStyle = `rgba(8,42,68,${(0.06 + p * 0.08).toFixed(3)})`; ctx.fill();
        ctx.strokeStyle = `rgba(224,242,254,${(0.12 + p * 0.1).toFixed(3)})`; ctx.lineWidth = 1.2 + p; ctx.stroke();
      }
      requestAnimationFrame(draw);
    }
    addEventListener("resize", resize);
