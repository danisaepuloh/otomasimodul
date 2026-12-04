/* Manajemen penyedia AI (khusus administrator). Dipicu oleh event "omk:admin" dari dashboard.js. */
document.addEventListener("omk:admin", () => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NAMA = { gemini: "Google Gemini", anthropic: "Anthropic Claude", openai: "OpenAI / kompatibel" };
  const HINT = { gemini: "contoh: gemini-3.6-flash", anthropic: "contoh: claude-sonnet-5-5", openai: "nama model dari penyedia" };
  const form = $("ai-form"), cache = {}; let editId = null;
  const note = (type, text) => { const el = $("ai-msg"); el.className = "alert alert--" + type; el.textContent = text; el.hidden = false; };
  const sync = () => { const p = $("ai-provider").value; $("ai-endpoint-field").hidden = p !== "openai"; $("ai-model").placeholder = HINT[p]; };
  $("ai-panel").hidden = false; $("ai-provider").addEventListener("change", sync);

  function openForm(p) {
    editId = p ? p.id : null; form.reset(); $("ai-msg").hidden = true;
    $("ai-form-title").textContent = p ? "Ubah penyedia AI" : "Tambah penyedia AI";
    if (p) { $("ai-name").value = p.name; $("ai-provider").value = p.provider; $("ai-model").value = p.model; $("ai-endpoint").value = p.endpoint; }
    $("ai-key-hint").textContent = p ? `Kosongkan untuk tetap memakai kunci lama (${p.keyHint || "tersimpan"}).` : "Wajib diisi untuk penyedia baru.";
    sync(); form.hidden = false; $("ai-name").focus(); form.scrollIntoView({ block: "center" });
  }
  const closeForm = () => { form.hidden = true; editId = null; form.reset(); };
  $("ai-new").addEventListener("click", () => openForm(null));
  $("ai-cancel").addEventListener("click", closeForm);

  async function load() {
    try {
      const list = await Api.call("listAiProviders"); list.forEach(p => cache[p.id] = p);
      $("ai-body").innerHTML = list.length ? list.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(NAMA[p.provider] || p.provider)}</td><td>${esc(p.model)}</td>
        <td>${p.hasKey ? esc(p.keyHint || "tersimpan") : "<em>belum ada</em>"}</td>
        <td>${p.active ? '<span class="badge badge--active">Aktif</span>' : '<span class="badge badge--pending">Tidak aktif</span>'}</td>
        <td class="row-actions">${p.active ? "" : `<button class="btn btn--primary" type="button" data-act="on" data-id="${esc(p.id)}">Aktifkan</button>`}
        <button class="btn btn--outline" type="button" data-act="test" data-id="${esc(p.id)}">Uji</button>
        <button class="btn btn--outline" type="button" data-act="edit" data-id="${esc(p.id)}">Ubah</button>
        <button class="btn btn--outline" type="button" data-act="del" data-id="${esc(p.id)}">Hapus</button></td></tr>`).join("")
        : `<tr><td colspan="6" class="empty">Belum ada penyedia. Klik "Tambah penyedia". Selama kosong, sistem memakai GEMINI_API_KEY lama di Script Properties bila ada.</td></tr>`;
    } catch (e) { note("err", e.message); }
  }
  form.addEventListener("submit", async e => {
    e.preventDefault(); const b = form.querySelector("button[type=submit]"); b.disabled = true;
    try {
      await Api.call("saveAiProvider", { id: editId, name: $("ai-name").value, provider: $("ai-provider").value, model: $("ai-model").value, endpoint: $("ai-endpoint").value, apiKey: $("ai-key").value });
      closeForm(); note("ok", "Penyedia AI tersimpan. Klik Uji untuk memastikan koneksinya."); await load();
    } catch (err) { note("err", err.message); } finally { b.disabled = false; }
  });
  $("ai-body").addEventListener("click", async e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const p = cache[b.dataset.id], act = b.dataset.act;
    if (act === "edit") return openForm(p);
    if (act === "del" && !confirm(`Hapus penyedia "${p.name}"? API key-nya ikut dihapus dari server.`)) return;
    b.disabled = true; $("ai-msg").hidden = true;
    try {
      if (act === "test") { note("ok", `Menguji ${p.name}…`); const r = await Api.call("testAiProvider", { id: p.id }); note("ok", `${p.name}: koneksi berhasil (${r.sample}).`); }
      else if (act === "on") { await Api.call("setActiveAiProvider", { id: p.id }); note("ok", `${p.name} sekarang aktif.`); await load(); }
      else if (act === "del") { await Api.call("deleteAiProvider", { id: p.id }); note("ok", "Penyedia dihapus."); await load(); }
    } catch (err) { note("err", `${p.name}: ${err.message}`); } finally { b.disabled = false; }
  });
  sync(); load();
});
