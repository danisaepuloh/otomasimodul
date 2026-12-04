(async () => {
  if (!Api.getToken()) { location.href = "login.html"; return; }
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fail = (el, e) => { el.textContent = e.message; el.hidden = false; };
  const STATUS = { pending: "Menunggu", active: "Aktif", rejected: "Ditolak" };
  const MOD_STATUS = { draft: "Draf" };
  let isAdmin = false;
  $("logout").addEventListener("click", () => { Api.clear(); location.href = "login.html"; });

  try {
    const me = await Api.call("me"); $("user-name").textContent = me.email;
    if (me.role === "admin") { isAdmin = true; document.dispatchEvent(new Event("omk:admin")); $("admin-panel").hidden = false; $("all-modules-panel").hidden = false; loadUsers(); }
  } catch (e) { Api.clear(); location.href = "login.html"; return; }

  /* ----- Modul (CRUD) ----- */
  const form = $("module-form"), btnNew = $("new-module"), MS = { draft: "Draf", final: "Final" };
  let editId = null; const cache = {};
  function openForm(m) {
    editId = m ? m.id : null; form.reset(); $("form-msg").hidden = true;
    $("form-title").textContent = m ? "Ubah modul" : "Buat modul baru"; $("status-field").hidden = !m;
    if (m) { form.title.value = m.title; form.description.value = m.description || ""; $("m-status").value = m.status; }
    form.hidden = false; btnNew.setAttribute("aria-expanded", "true"); $("m-title").focus(); form.scrollIntoView({ block: "center" });
  }
  const closeForm = () => { form.hidden = true; editId = null; form.reset(); $("form-msg").hidden = true; btnNew.setAttribute("aria-expanded", "false"); };
  btnNew.addEventListener("click", () => form.hidden || editId ? openForm(null) : closeForm());
  $("cancel-module").addEventListener("click", closeForm);
  form.addEventListener("submit", async e => {
    e.preventDefault(); const b = form.querySelector("button[type=submit]"); b.disabled = true; $("form-msg").hidden = true;
    try {
      if (editId) await Api.call("updateModule", { id: editId, title: form.title.value, description: form.description.value, status: $("m-status").value });
      else await Api.call("createModule", { title: form.title.value, description: form.description.value });
      closeForm(); await reloadModules();
    } catch (err) { fail($("form-msg"), err); } finally { b.disabled = false; }
  });
  const rowActions = (m, confirmText) => `<td class="row-actions"><a class="btn btn--primary" href="module.html?id=${encodeURIComponent(m.id)}">Buka</a>
    <button class="btn btn--outline" type="button" data-edit="${esc(m.id)}">Ubah</button>
    <button class="btn btn--outline" type="button" data-del="${esc(m.id)}" data-confirm="${esc(confirmText)}">Hapus</button></td>`;
  async function loadModules() {
    $("modules-msg").hidden = true;
    try {
      const mods = await Api.call("listModules"); mods.forEach(m => cache[m.id] = m);
      $("modules-body").innerHTML = mods.length
        ? mods.map(m => `<tr><td class="wrap"><strong>${esc(m.title)}</strong>${m.description ? `<br><span class="field__hint">${esc(m.description)}</span>` : ""}</td><td>${esc(MS[m.status] || m.status)}</td><td>${esc(m.updatedAt)}</td>${rowActions(m, `Hapus modul "${m.title}"? Seluruh isinya ikut terhapus dan tidak dapat dikembalikan.`)}</tr>`).join("")
        : `<tr><td colspan="4" class="empty">Belum ada modul. Klik "Buat Modul" untuk memulai.</td></tr>`;
    } catch (e) { fail($("modules-msg"), e); }
  }
  async function loadAllModules() {
    if (!isAdmin) return; $("all-modules-msg").hidden = true;
    try {
      const mods = await Api.call("listAllModules"); mods.forEach(m => cache[m.id] = m);
      $("all-modules-body").innerHTML = mods.length
        ? mods.map(m => `<tr><td class="wrap"><strong>${esc(m.title)}</strong></td><td>${esc(m.ownerEmail)}</td><td>${esc(MS[m.status] || m.status)}</td><td>${esc(m.updatedAt)}</td>${rowActions(m, `Hapus modul "${m.title}" milik ${m.ownerEmail}? Tindakan ini tidak dapat dikembalikan.`)}</tr>`).join("")
        : `<tr><td colspan="5" class="empty">Belum ada modul.</td></tr>`;
    } catch (e) { fail($("all-modules-msg"), e); }
  }
  const reloadModules = () => Promise.all([loadModules(), loadAllModules()]);
  async function onModuleClick(e) {
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
    if (ed) return openForm(cache[ed.dataset.edit]);
    if (!del || !confirm(del.dataset.confirm)) return;
    del.disabled = true;
    try { await Api.call("deleteModule", { id: del.dataset.del }); await reloadModules(); }
    catch (err) { fail($("modules-msg"), err); del.disabled = false; }
  }
  $("modules-body").addEventListener("click", onModuleClick); $("all-modules-body").addEventListener("click", onModuleClick);
  loadModules(); if (isAdmin) loadAllModules();

  /* ----- Pengguna (admin) ----- */
  const actions = u => {
    const id = esc(u.id);
    if (u.role === "admin") return "–";
    if (u.status === "pending") return `<button class="btn btn--primary" data-id="${id}" data-act="approveUser">Setujui</button><button class="btn btn--outline" data-id="${id}" data-act="rejectUser" data-confirm="Tolak pendaftaran ${esc(u.email)}?">Tolak</button>`;
    if (u.status === "active") return `<button class="btn btn--outline" data-id="${id}" data-act="rejectUser" data-confirm="Nonaktifkan akun ${esc(u.email)}? Pengguna tidak bisa masuk lagi.">Nonaktifkan</button>`;
    return `<button class="btn btn--primary" data-id="${id}" data-act="approveUser">Aktifkan</button>`;
  };
  async function loadUsers() {
    $("users-msg").hidden = true;
    try {
      const users = await Api.call("listUsers");
      $("users-body").innerHTML = users.length ? users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role === "admin" ? "Admin" : "Pengguna"}</td>
        <td><span class="badge badge--${esc(u.status)}">${esc(STATUS[u.status] || u.status)}</span></td><td class="row-actions">${actions(u)}</td></tr>`).join("")
        : `<tr><td colspan="5" class="empty">Belum ada pengguna terdaftar.</td></tr>`;
    } catch (e) { fail($("users-msg"), e); }
    try {
      const s = await Api.call("usersSummary");
      $("users-info").textContent = `Total pengguna: ${s.total} · Menunggu: ${s.counts.pending || 0} · Aktif: ${s.counts.active || 0} · Ditolak: ${s.counts.rejected || 0}`;
    } catch (e) { $("users-info").textContent = ""; }
  }
  $("users-body").addEventListener("click", async e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    b.disabled = true;
    try { await Api.call(b.dataset.act, { id: b.dataset.id }); loadUsers(); }
    catch (err) { fail($("users-msg"), err); b.disabled = false; }
  });
})();
