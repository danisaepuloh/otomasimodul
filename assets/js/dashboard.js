(async () => {
  if (!Api.getToken()) { location.href = "login.html"; return; }
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fail = (el, e) => { el.textContent = e.message; el.hidden = false; };
  $("logout").addEventListener("click", () => { Api.clear(); location.href = "login.html"; });

  try {
    const me = await Api.call("me"); $("user-name").textContent = me.email;
    if (me.role === "admin") { $("admin-panel").hidden = false; loadUsers(); }
  } catch (e) { Api.clear(); location.href = "login.html"; return; }

  try {
    const mods = await Api.call("listModules");
    $("modules-body").innerHTML = mods.length
      ? mods.map(m => `<tr><td>${esc(m.title)}</td><td>${esc(m.status)}</td><td>${esc(m.updatedAt)}</td></tr>`).join("")
      : `<tr><td colspan="3" class="empty">Belum ada modul. Modul yang Anda buat akan tampil di sini.</td></tr>`;
  } catch (e) { fail($("modules-msg"), e); }

  async function loadUsers() {
    try {
      const users = await Api.call("listPendingUsers");
      $("users-body").innerHTML = users.length ? users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
        <td><span class="badge badge--pending">Menunggu</span></td>
        <td class="row-actions"><button class="btn btn--primary" data-id="${esc(u.id)}" data-act="approveUser">Setujui</button>
        <button class="btn btn--outline" data-id="${esc(u.id)}" data-act="rejectUser">Tolak</button></td></tr>`).join("")
        : `<tr><td colspan="4" class="empty">Tidak ada pendaftaran yang menunggu persetujuan.</td></tr>`;
    } catch (e) { fail($("users-msg"), e); }
  }
  $("users-body").addEventListener("click", async e => {
    const b = e.target.closest("button[data-act]"); if (!b) return; b.disabled = true;
    try { await Api.call(b.dataset.act, { id: b.dataset.id }); loadUsers(); }
    catch (err) { fail($("users-msg"), err); b.disabled = false; }
  });
})();
