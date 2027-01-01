(function () {
  const card = document.querySelector("#modal-settings .modal-card");
  if (!card) return;
  const box = document.createElement("div"); box.className = "setting-row backup";
  box.innerHTML = '<span>My ship</span><div><button id="save-export">Export</button> <button id="save-import">Import</button></div><textarea id="save-code" rows="3" placeholder="Paste your save code here, then tap Import"></textarea>';
  card.appendChild(box);
  const area = box.querySelector("textarea");
  box.querySelector("#save-export").onclick = async e => {
    e.stopPropagation();
    window.dispatchEvent(new Event("pagehide"));
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.indexOf("shipidle") === 0) data[k] = localStorage.getItem(k);
    }
    area.value = JSON.stringify(data); area.select();
    try { await navigator.clipboard.writeText(area.value); toast("Save code copied"); }
    catch (x) { toast("Hold the code below and copy it"); }
  };
  box.querySelector("#save-import").onclick = e => {
    e.stopPropagation();
    let data = null;
    try { data = JSON.parse(area.value.trim()); } catch (x) {}
    if (!data || !data["shipidle-save"]) return toast("That is not a Ship Idle save code");
    const set = Storage.prototype.setItem;
    Object.keys(localStorage).filter(k => k.indexOf("shipidle") === 0).forEach(k => localStorage.removeItem(k));
    Object.keys(data).filter(k => k.indexOf("shipidle") === 0).forEach(k => set.call(localStorage, k, data[k]));
    Storage.prototype.setItem = function () {};
    location.reload();
  };
})();
