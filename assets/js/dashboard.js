(async () => {
  if (!Api.getToken()) { location.href = "login.html"; return; }
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fail = (el, e) => { el.textContent = e.message; el.hidden = false; };
  const STATUS = { pending: "Menunggu", active: "Aktif", rejected: "Ditolak" }, MS = { draft: "Draf", final: "Final" };
  let isAdmin = false;

  /* ----- Tab ----- */
  const tabs = [...document.querySelectorAll("[data-tab]")];
  function show(name) {
    const t = tabs.find(x => x.dataset.tab === name && !x.hidden) || tabs[0]; name = t.dataset.tab;
    tabs.forEach(x => x.setAttribute("aria-selected", String(x === t)));
    document.querySelectorAll("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== name);
    document.querySelectorAll("#nav a[data-nav]").forEach(a => a.dataset.nav === name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  }
  tabs.forEach(t => t.addEventListener("click", () => { location.hash = t.dataset.tab; show(t.dataset.tab); }));
  window.addEventListener("hashchange", () => show(location.hash.slice(1) || "modul"));

  try {
    const me = await Api.call("me"); AppShell.fill(me);
    $("welcome").textContent = `Selamat datang, ${me.name || me.email}. Kelola modul pelatihan Anda di sini.`;
    if (me.role === "admin") {
      isAdmin = true; ["semua-modul", "pengguna", "ai"].forEach(n => $("tab-" + n).hidden = false);
      $("st-pending-box").hidden = false; document.dispatchEvent(new Event("omk:admin")); loadUsers();
    }
  } catch (e) { Api.clear(); location.href = "login.html"; return; }
  show(location.hash.slice(1) || "modul");

  /* ----- Modul (CRUD) ----- */
  const form = $("module-form"), btnNew = $("new-module");
  let editId = null; const cache = {};
  function openForm(m) {
    editId = m ? m.id : null; form.reset(); $("form-msg").hidden = true;
    $("form-title").textContent = m ? "Ubah modul" : "Buat modul baru"; $("status-field").hidden = !m;
    if (m) { form.title.value = m.title; form.description.value = m.description || ""; $("m-status").value = m.status; }
    form.hidden = false; btnNew.setAttribute("aria-expanded", "true"); $("m-title").focus(); form.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  const closeForm = () => { form.hidden = true; editId = null; form.reset(); $("form-msg").hidden = true; btnNew.setAttribute("aria-expanded", "false"); };
  btnNew.addEventListener("click", () => form.hidden || editId ? openForm(null) : closeForm());
  $("cancel-module").addEventListener("click", closeForm);
  form.addEventListener("submit", async e => {
    e.preventDefault(); const b = form.querySelector("button[type=submit]"); b.disabled = true; $("form-msg").hidden = true;
    try {
      if (!form.title.value.trim()) { $("m-title").classList.add("invalid"); $("m-title").focus(); throw new Error("Isi judul modul."); }
      if (editId) await Api.call("updateModule", { id: editId, title: form.title.value, description: form.description.value, status: $("m-status").value });
      else await Api.call("createModule", { title: form.title.value, description: form.description.value });
      closeForm(); await reloadModules();
    } catch (err) { fail($("form-msg"), err); } finally { b.disabled = false; }
  });
  form.addEventListener("input", e => e.target.classList.remove("invalid"));

  const card = m => `<article class="mcard"><div class="mcard__top"><span class="badge badge--${m.status === "final" ? "final" : "pending"}">${esc(MS[m.status] || m.status)}</span><span class="mcard__meta">${esc(m.updatedAt)}</span></div>
    <h3>${esc(m.title)}</h3><p>${m.description ? esc(m.description) : "Belum ada deskripsi."}</p>
    <div class="mcard__foot"><a class="btn btn--primary btn--sm" href="module.html?id=${encodeURIComponent(m.id)}">Susun modul</a>
    <span class="row-actions"><button class="btn btn--outline" type="button" data-edit="${esc(m.id)}">Ubah</button>
    <button class="btn btn--outline" type="button" data-del="${esc(m.id)}" data-confirm="${esc(`Hapus modul "${m.title}"? Seluruh isinya ikut terhapus dan tidak dapat dikembalikan.`)}">Hapus</button></span></div></article>`;
  const rowActions = (m, confirmText) => `<td class="row-actions"><a class="btn btn--primary" href="module.html?id=${encodeURIComponent(m.id)}">Buka</a>
    <button class="btn btn--outline" type="button" data-edit="${esc(m.id)}">Ubah</button>
    <button class="btn btn--outline" type="button" data-del="${esc(m.id)}" data-confirm="${esc(confirmText)}">Hapus</button></td>`;
  const row = m => `<tr><td><strong>${esc(m.title)}</strong></td><td>${esc(m.ownerEmail)}</td><td><span class="badge badge--${m.status === "final" ? "final" : "pending"}">${esc(MS[m.status] || m.status)}</span></td><td>${esc(m.updatedAt)}</td>${rowActions(m, `Hapus modul "${m.title}" milik ${m.ownerEmail}? Tindakan ini tidak dapat dikembalikan.`)}</tr>`;

  /* Daftar modul: pencarian, filter status, dan halaman (diproses di server) */
  const LS = { own: { q: "", status: "", page: 1, seq: 0 }, all: { q: "", status: "", page: 1, seq: 0 } };
  function pager(el, d, go) {
    if (d.pages <= 1) { el.innerHTML = ""; return; }
    const nums = []; for (let i = 1; i <= d.pages; i++) if (i === 1 || i === d.pages || Math.abs(i - d.page) <= 1) nums.push(i);
    let html = `<button class="btn btn--outline btn--sm" type="button" data-p="${d.page - 1}" ${d.page <= 1 ? "disabled" : ""}>‹ Sebelumnya</button>`, prev = 0;
    nums.forEach(i => { if (i - prev > 1) html += '<span class="pager__gap">…</span>'; html += `<button class="btn btn--sm ${i === d.page ? "btn--primary" : "btn--outline"}" type="button" data-p="${i}" ${i === d.page ? 'aria-current="page"' : ""}>${i}</button>`; prev = i; });
    el.innerHTML = html + `<button class="btn btn--outline btn--sm" type="button" data-p="${d.page + 1}" ${d.page >= d.pages ? "disabled" : ""}>Berikutnya ›</button>`;
    el.onclick = e => { const b = e.target.closest("[data-p]"); if (b && !b.disabled) go(+b.dataset.p); };
  }
  async function loadList(key) {
    const s = LS[key], own = key === "own", pre = own ? "mod" : "all", body = $(own ? "modules-body" : "all-modules-body"), msg = $(own ? "modules-msg" : "all-modules-msg"), seq = ++s.seq;
    msg.hidden = true;
    try {
      const d = await Api.call(own ? "listModules" : "listAllModules", { q: s.q, status: s.status, page: s.page, pageSize: own ? 9 : 10 });
      if (seq !== s.seq) return;  // abaikan jawaban lama bila ada pencarian yang lebih baru
      s.page = d.page; d.items.forEach(m => cache[m.id] = m);
      if (own) { $("st-total").textContent = d.counts.total; $("st-draft").textContent = d.counts.draft; $("st-final").textContent = d.counts.final; }
      const from = (d.page - 1) * d.pageSize + 1;
      $(pre + "-info").textContent = d.total ? `Menampilkan ${from}–${from + d.items.length - 1} dari ${d.total} modul` : (d.counts.total ? "0 modul cocok" : "");
      pager($(pre + "-pager"), d, n => { s.page = n; loadList(key); body.scrollIntoView({ block: "start", behavior: "smooth" }); });
      if (d.items.length) body.innerHTML = own ? d.items.map(card).join("") : d.items.map(row).join("");
      else if (!d.counts.total) body.innerHTML = own ? '<div class="empty-state"><strong>Belum ada modul</strong><p>Mulai dengan membuat modul pertama Anda. AI akan membantu menyusun naskahnya.</p><button class="btn btn--primary" type="button" data-new>Buat modul pertama</button></div>' : '<tr><td colspan="5" class="empty">Belum ada modul.</td></tr>';
      else body.innerHTML = own ? '<div class="empty-state"><strong>Tidak ada modul yang cocok</strong><p>Coba kata kunci atau status yang lain.</p><button class="btn btn--outline" type="button" data-clear>Hapus pencarian</button></div>' : '<tr><td colspan="5" class="empty">Tidak ada modul yang cocok.</td></tr>';
    } catch (e) {
      if (seq !== s.seq) return; fail(msg, e);
      if (own) body.innerHTML = `<div class="empty-state"><strong>Modul belum bisa dimuat</strong><p>${esc(e.message)}</p><button class="btn btn--primary" type="button" data-reload>Coba lagi</button></div>`;
    }
  }
  const loadModules = () => loadList("own"), loadAllModules = () => isAdmin ? loadList("all") : Promise.resolve();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  [["own", "mod"], ["all", "all"]].forEach(([key, pre]) => {
    $(pre + "-q").addEventListener("input", debounce(e => { LS[key].q = e.target.value.trim(); LS[key].page = 1; loadList(key); }, 350));
    $(pre + "-status").addEventListener("change", e => { LS[key].status = e.target.value; LS[key].page = 1; loadList(key); });
  });
  const reloadModules = () => Promise.all([loadModules(), loadAllModules()]);
  async function onModuleClick(e) {
    if (e.target.closest("[data-reload]")) return loadModules();
    if (e.target.closest("[data-clear]")) { Object.assign(LS.own, { q: "", status: "", page: 1 }); $("mod-q").value = ""; $("mod-status").value = ""; return loadModules(); }
    if (e.target.closest("[data-new]")) { show("modul"); return openForm(null); }
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
    if (ed) { show("modul"); return openForm(cache[ed.dataset.edit]); }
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
      const s = await Api.call("usersSummary"), n = s.counts.pending || 0;
      $("st-pending").textContent = n; $("tab-users-count").textContent = n; $("tab-users-count").hidden = !n;
      $("users-info").textContent = `Total pengguna: ${s.total} · Menunggu: ${n} · Aktif: ${s.counts.active || 0} · Ditolak: ${s.counts.rejected || 0}`;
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
