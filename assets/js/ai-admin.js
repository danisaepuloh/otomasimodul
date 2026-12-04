/* Manajemen penyedia AI (khusus administrator). Dipicu oleh event "omk:admin" dari dashboard.js. */
document.addEventListener("omk:admin", () => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* Preset: jenis API (gemini | anthropic | openai) + endpoint. Endpoint dan nama model tetap bisa diubah. */
  const PRESETS = [
    { id: "gemini", label: "Google Gemini", type: "gemini", endpoint: "", model: "contoh: gemini-3.6-flash" },
    { id: "anthropic", label: "Anthropic Claude", type: "anthropic", endpoint: "", model: "contoh: claude-sonnet-5-5" },
    { id: "openai", label: "OpenAI", type: "openai", endpoint: "https://api.openai.com/v1", model: "nama model dari dokumentasi OpenAI" },
    { id: "kimi", label: "Kimi (Moonshot AI), global", type: "openai", endpoint: "https://api.moonshot.ai/v1", model: "contoh: kimi-k2.6" },
    { id: "kimi-cn", label: "Kimi (Moonshot AI), China", type: "openai", endpoint: "https://api.moonshot.cn/v1", model: "contoh: kimi-k2.6" },
    { id: "deepseek", label: "DeepSeek", type: "openai", endpoint: "https://api.deepseek.com", model: "nama model dari dokumentasi DeepSeek" },
    { id: "groq", label: "Groq", type: "openai", endpoint: "https://api.groq.com/openai/v1", model: "nama model dari konsol Groq" },
    { id: "openrouter", label: "OpenRouter", type: "openai", endpoint: "https://openrouter.ai/api/v1", model: "contoh: penyedia/nama-model" },
    { id: "mistral", label: "Mistral AI", type: "openai", endpoint: "https://api.mistral.ai/v1", model: "nama model dari dokumentasi Mistral" },
    { id: "custom", label: "Kustom (kompatibel OpenAI)", type: "openai", endpoint: "", model: "nama model dari penyedia Anda" }
  ];
  const norm = u => String(u || "").replace(/\/+$/, "").toLowerCase();
  const presetOf = p => PRESETS.find(x => x.type === p.provider && x.type !== "openai") || PRESETS.find(x => x.type === "openai" && x.endpoint && norm(x.endpoint) === norm(p.endpoint)) || (p.provider === "openai" ? PRESETS[PRESETS.length - 1] : PRESETS[0]);
  const form = $("ai-form"), cache = {}; let editId = null;
  const note = (type, text) => { const el = $("ai-msg"); el.className = "alert alert--" + type; el.textContent = text; el.hidden = false; };
  $("ai-provider").innerHTML = PRESETS.map(x => `<option value="${x.id}">${esc(x.label)}</option>`).join("");
  const cur = () => PRESETS.find(x => x.id === $("ai-provider").value);
  function sync(fillEndpoint) {
    const p = cur(); $("ai-endpoint-field").hidden = p.type !== "openai"; $("ai-model").placeholder = p.model;
    if (fillEndpoint) $("ai-endpoint").value = p.endpoint;
  }
  $("ai-panel").hidden = false; $("ai-provider").addEventListener("change", () => sync(true));

  function openForm(p) {
    editId = p ? p.id : null; form.reset(); $("ai-msg").hidden = true;
    $("ai-form-title").textContent = p ? "Ubah penyedia AI" : "Tambah penyedia AI";
    if (p) { $("ai-name").value = p.name; $("ai-provider").value = presetOf(p).id; $("ai-model").value = p.model; }
    sync(!p); if (p) $("ai-endpoint").value = p.endpoint;
    $("ai-key-req").hidden = !!p; $("ai-key").required = !p;
    $("ai-key-hint").textContent = p ? `Kosongkan untuk tetap memakai kunci lama (${p.keyHint || "tersimpan"}).` : "Wajib diisi untuk penyedia baru. Kunci disimpan di server dan tidak akan ditampilkan lagi.";
    form.hidden = false; $("ai-name").focus(); form.scrollIntoView({ block: "center" });
  }
  const closeForm = () => { form.hidden = true; editId = null; form.reset(); document.querySelectorAll("#ai-form .invalid").forEach(x => x.classList.remove("invalid")); };
  $("ai-new").addEventListener("click", () => openForm(null));
  $("ai-cancel").addEventListener("click", closeForm);
  form.addEventListener("input", e => e.target.classList.remove("invalid"));

  async function load() {
    try {
      const list = await Api.call("listAiProviders"); list.forEach(p => cache[p.id] = p);
      $("ai-body").innerHTML = list.length ? list.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(presetOf(p).label)}</td><td>${esc(p.model)}</td>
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
    e.preventDefault(); const b = form.querySelector("button[type=submit]");
    const need = [["ai-name", "Isi nama penyedia."], ["ai-model", "Isi nama model."]]; if (!editId) need.push(["ai-key", "Isi API key."]);
    for (const [id, msg] of need) if (!$(id).value.trim()) { $(id).classList.add("invalid"); $(id).focus(); return note("err", msg); }
    b.disabled = true;
    try {
      await Api.call("saveAiProvider", { id: editId, name: $("ai-name").value, provider: cur().type, model: $("ai-model").value, endpoint: $("ai-endpoint").value, apiKey: $("ai-key").value });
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
  sync(true); load();
});
