(async () => {
  if (!Api.getToken()) { location.href = "login.html"; return; }
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fail = (el, e) => { el.textContent = e.message; el.hidden = false; };
  const STATUS = { pending: "Menunggu", active: "Aktif", rejected: "Ditolak" };
  const MOD_STATUS = { draft: "Draf" };
  $("logout").addEventListener("click", () => { Api.clear(); location.href = "login.html"; });

  try {
    const me = await Api.call("me"); $("user-name").textContent = me.email;
    if (me.role === "admin") { $("admin-panel").hidden = false; loadUsers(); }
  } catch (e) { Api.clear(); location.href = "login.html"; return; }

  /* ----- Modul ----- */
  const form = $("module-form"), btnNew = $("new-module");
  const toggleForm = open => { form.hidden = !open; btnNew.setAttribute("aria-expanded", open); if (open) $("m-title").focus(); else { form.reset(); $("form-msg").hidden = true; } };
  btnNew.addEventListener("click", () => toggleForm(form.hidden));
  $("cancel-module").addEventListener("click", () => toggleForm(false));
  form.addEventListener("submit", async e => {
    e.preventDefault(); const b = form.querySelector("button[type=submit]"); b.disabled = true; $("form-msg").hidden = true;
    try { await Api.call("createModule", { title: form.title.value, description: form.description.value }); toggleForm(false); await loadModules(); }
    catch (err) { fail($("form-msg"), err); }
    finally { b.disabled = false; }
  });
  async function loadModules() {
    $("modules-msg").hidden = true;
    try {
      const mods = await Api.call("listModules");
      $("modules-body").innerHTML = mods.length
        ? mods.map(m => `<tr><td class="wrap"><strong>${esc(m.title)}</strong>${m.description ? `<br><span class="field__hint">${esc(m.description)}</span>` : ""}</td><td>${esc(MOD_STATUS[m.status] || m.status)}</td><td>${esc(m.updatedAt)}</td></tr>`).join("")
        : `<tr><td colspan="3" class="empty">Belum ada modul. Klik "Buat Modul" untuk memulai.</td></tr>`;
    } catch (e) { fail($("modules-msg"), e); }
  }
  loadModules();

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
