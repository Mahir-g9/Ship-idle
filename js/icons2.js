(function () {
  const defs = document.createElement("div");
  defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  const grad = (id, a, b, c) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>';
  defs.innerHTML = '<svg><defs>' + grad("gSteel", "#ffffff", "#9fb0c0", "#46525f") + grad("gWood", "#e8b878", "#a86a32", "#5c3516") + grad("gGold", "#fff1b0", "#f2b632", "#9a6a08") + grad("gSkin", "#ffe0bd", "#e0a878", "#9c6640") + '</defs></svg>';
  document.body.appendChild(defs);
  const P = (d, f) => '<path d="' + d + '" fill="url(#' + f + ')" stroke="#1c1108" stroke-width="1.5" stroke-linejoin="round"/>';
  const L = (d, c, w) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  const S = b => '<svg class="ic" viewBox="0 0 48 48" width="34" height="34">' + b + '</svg>';
  const art = {
    ATTACK: S(P("M38 4l6 0 0 6-22 24-8-8z", "gSteel") + L("M40 8L18 30", "#ffffff", 1.5) + P("M8 24l16 16-4 4-16-16z", "gGold") + P("M10 34l4 4-7 7-4-4z", "gWood")),
    BREAK: S(P("M8 40L28 18l5 5-20 22z", "gWood") + P("M18 8c10-6 22 0 26 14l-8-6-6 7-9-9z", "gSteel")),
    JUMP: S(P("M16 6h12v20l12 6c3 2 3 8 0 8H14c-3 0-4-2-4-5z", "gWood") + L("M18 14h8M18 20h8", "#f4e2c8", 2) + L("M10 45h30", "#9fb0c0", 3) + L("M38 18V6M33 11l5-5 5 5", "#ffd45e", 3.5)),
    PLACE: S(P("M6 30l8-6h28l-8 6z", "gGold") + P("M6 30h28v12H6z", "gWood") + P("M34 30l8-6v12l-8 6z", "gWood") + L("M22 3v15M15 12l7 7 7-7", "#1c8f4e", 4)),
    CAST: S(L("M8 42L36 6", "url(#gWood)", 5) + L("M36 6c8 8 8 20 4 28", "#8fa0b0", 1.5) + P("M40 32a6 6 0 110 12 6 6 0 110-12z", "gSteel") + L("M8 42l8-10", "#46525f", 7)),
    REEL: S(P("M24 8a16 16 0 110 32 16 16 0 110-32z", "gSteel") + P("M24 17a7 7 0 110 14 7 7 0 110-14z", "gGold") + L("M24 24l15-13h5", "#46525f", 4) + L("M24 8v6M24 34v6M8 24h6M34 24h6", "#46525f", 2)),
    UP: S(P("M24 6l18 20H31v16H17V26H6z", "gGold")),
    DOWN: S(P("M24 42L6 22h11V6h14v16h11z", "gGold"))
  };
  function decorate() {
    document.querySelectorAll("#br-actions button, #btn-place, #swim-btns button, #btn-br-attack, #btn-br-jump").forEach(b => {
      if (b.querySelector(".ic")) return;
      const word = (b.textContent.toUpperCase().match(/ATTACK|BREAK|JUMP|PLACE|CAST|REEL|DOWN|UP/) || [])[0];
      if (!word) return;
      b.innerHTML = art[word] + '<span class="lbl">' + word + '</span>';
      b.classList.add("art-btn");
    });
  }
  setInterval(decorate, 120);
  decorate();
})();
