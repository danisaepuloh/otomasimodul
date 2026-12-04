(async () => {
  if (!Api.getToken()) { location.href = "login.html"; return; }
  const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get("id");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  if (!id) { location.href = "dashboard.html"; return; }
  const note = (type, text) => { const el = $("mod-msg"); el.className = "alert alert--" + type; el.textContent = text; el.hidden = false; };
  $("logout").addEventListener("click", () => { Api.clear(); location.href = "login.html"; });

  let state;
  try { state = await Api.call("getModule", { id }); }
  catch (e) { if (e.code === "UNAUTHORIZED") { Api.clear(); location.href = "login.html"; } else note("err", e.message); return; }
  const yr = String(new Date().getFullYear());
  const meta = Object.assign({ judul: state.title, tahun: yr, versi: yr, elemen: [{ nama: "", kuk: [], jp: "" }],
    institusi: "KEMENTERIAN KELAUTAN DAN PERIKANAN\nBADAN PENYULUHAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA KELAUTAN DAN PERIKANAN\nPUSAT PELATIHAN KELAUTAN DAN PERIKANAN" }, state.meta);
  state.parts = state.parts || {};
  const form = $("meta-form");
  const editor = createPartsEditor({ $, esc, state, getMeta: () => meta, preview: () => render(), call: Api.call, id });
  window.addEventListener("beforeunload", e => { if (editor.isDirty()) { e.preventDefault(); e.returnValue = ""; } });

  const R = '<span class="req" aria-hidden="true">*</span>';
  function drawElemen() {
    $("elemen-list").innerHTML = meta.elemen.map((e, i) => `<div class="elemen" data-i="${i}"><div class="elemen__head"><span>Elemen ${i + 1}</span><button class="btn btn--outline btn--sm" type="button" data-del="${i}">Hapus</button></div>
      <div class="field"><label>Nama elemen kompetensi ${R}</label><input data-f="nama" required aria-required="true" placeholder="Contoh: Menyiapkan alat pengukur kepekatan air" value="${esc(e.nama)}"></div>
      <div class="field"><label>Kriteria unjuk kerja ${R}</label><textarea data-f="kuk" rows="4" required aria-required="true" placeholder="Satu kriteria per baris, contoh:&#10;Alat pengukur dipilih sesuai jenis sampel&#10;Alat dikalibrasi sebelum digunakan">${esc((e.kuk || []).join("\n"))}</textarea></div>
      <div class="field"><label>Waktu praktek elemen ini (JP)</label><input data-f="jp" type="number" min="0" placeholder="Contoh: 2" value="${esc(e.jp)}"></div></div>`).join("");
  }
  function fill() { ["pelatihan", "judul", "kode", "tahun", "teori", "praktik", "kompetensi", "deskripsiUnit", "institusi", "kepala", "pustaka", "tim"].forEach(k => { if (form[k]) form[k].value = meta[k] ?? ""; }); drawElemen(); }
  function read() {
    ["pelatihan", "judul", "kode", "tahun", "teori", "praktik", "kompetensi", "deskripsiUnit", "institusi", "kepala", "pustaka", "tim"].forEach(k => meta[k] = form[k].value.trim());
    meta.versi = meta.tahun;
    meta.elemen = [...document.querySelectorAll(".elemen")].map(d => ({
      nama: d.querySelector('[data-f="nama"]').value.trim(),
      kuk: d.querySelector('[data-f="kuk"]').value.split(/\n/).map(x => x.trim()).filter(Boolean),
      jp: d.querySelector('[data-f="jp"]').value }));
  }
  const render = () => { read(); $("doc").innerHTML = ModuleGen.toHtml(ModuleGen.buildBlocks(meta, state.parts), meta); };
  const REQ = [["f-pelatihan", "Isi nama pelatihan."], ["f-judul", "Isi judul modul."], ["f-tahun", "Isi tahun."], ["f-teori", "Isi waktu teori (boleh 0)."], ["f-praktik", "Isi waktu praktek (boleh 0)."], ["f-kompetensi", "Isi kompetensi."]];
  const bad = (el, msg) => { el.classList.add("invalid"); el.focus(); throw new Error(msg); };
  document.addEventListener("input", e => e.target.classList && e.target.classList.remove("invalid"));
  async function save() {
    read(); document.querySelectorAll(".invalid").forEach(x => x.classList.remove("invalid"));
    for (const [fid, msg] of REQ) if (!$(fid).value.trim()) bad($(fid), msg);
    if (meta.judul.length < 5) bad($("f-judul"), "Judul modul minimal 5 karakter.");
    [...document.querySelectorAll(".elemen")].forEach((d, i) => {
      const n = d.querySelector('[data-f="nama"]'), k = d.querySelector('[data-f="kuk"]');
      if (!n.value.trim()) bad(n, `Elemen ${i + 1}: isi nama elemen kompetensi.`);
      if (!k.value.trim()) bad(k, `Elemen ${i + 1}: isi minimal satu kriteria unjuk kerja.`);
    });
    if (!meta.elemen.length) throw new Error("Tambahkan minimal satu elemen kompetensi.");
    await Api.call("saveMeta", { id, meta });
  }
  $("add-elemen").addEventListener("click", () => { read(); meta.elemen.push({ nama: "", kuk: [], jp: "" }); drawElemen(); });
  $("elemen-list").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b || meta.elemen.length < 2) return; read(); meta.elemen.splice(+b.dataset.del, 1); drawElemen(); });
  $("save-meta").addEventListener("click", async () => { $("mod-msg").hidden = true; try { await save(); render(); editor.draw(); note("ok", "Data modul tersimpan."); } catch (e) { note("err", e.message); } });

  const busy = on => document.querySelectorAll("#gen-missing,#gen-all,#save-meta").forEach(b => b.disabled = on);
  async function generate(onlyMissing) {
    $("mod-msg").hidden = true; busy(true); $("progress").innerHTML = "";
    try {
      await save();
      const names = { umum: "Bagian umum (Bab I)" }; meta.elemen.forEach((e, i) => names["e" + (i + 1)] = `Elemen ${i + 1}: ${e.nama}`); names.pustaka = "Daftar pustaka";
      for (const p of Object.keys(names)) {
        if (onlyMissing && state.parts[p]) continue;
        const li = document.createElement("li"); li.textContent = `${names[p]}: sedang dibuat…`; $("progress").appendChild(li);
        try { state.parts[p] = await Api.call("generatePart", { id, part: p }); li.textContent = `${names[p]}: selesai`; li.className = "ok"; render(); editor.draw(); }
        catch (e) { li.textContent = `${names[p]}: gagal. ${e.message}`; li.className = "err"; return; }
      }
      note("ok", "Generasi selesai. Periksa isi modul sebelum diunduh.");
    } catch (e) { note("err", e.message); } finally { busy(false); }
  }
  $("gen-missing").addEventListener("click", () => generate(true));
  $("gen-all").addEventListener("click", () => { if (confirm("Semua hasil generasi, termasuk sunting Anda, akan ditimpa. Lanjutkan?")) generate(false); });

  const slug = () => (meta.judul || "modul").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const save_ = (blob, ext) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${slug()}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const blocks = () => { read(); return ModuleGen.buildBlocks(meta, state.parts); };
  $("dl-md").addEventListener("click", () => save_(new Blob([ModuleGen.toMd(blocks(), meta)], { type: "text/markdown;charset=utf-8" }), "md"));
  $("dl-docx").addEventListener("click", async () => {
    if (!window.docx) return note("err", "Pustaka DOCX gagal dimuat. Periksa koneksi internet.");
    try { save_(await docx.Packer.toBlob(ModuleGen.toDocx(docx, blocks(), meta)), "docx"); } catch (e) { note("err", "Gagal membuat DOCX: " + e.message); }
  });
  $("dl-pdf").addEventListener("click", () => {
    if (!window.html2pdf) return note("err", "Pustaka PDF gagal dimuat. Periksa koneksi internet.");
    render();
    html2pdf().set({ margin: [18, 15, 18, 15], filename: slug() + ".pdf", html2canvas: { scale: 2 }, jsPDF: { unit: "mm", format: "a4" }, pagebreak: { mode: ["css", "legacy"] } })
      .from($("doc")).toPdf().get("pdf").then(pdf => {
        const n = pdf.internal.getNumberOfPages(), h = pdf.internal.pageSize.getHeight(); pdf.setFontSize(8);
        for (let i = 2; i <= n; i++) { pdf.setPage(i); pdf.text(`Modul ${meta.pelatihan} | Kode Modul: ${meta.kode || "-"}`, 15, 10); pdf.text(`Judul Modul: ${meta.judul} | Versi: ${meta.versi}    Halaman: ${i}`, 15, h - 8); }
      }).save().catch(e => note("err", "Gagal membuat PDF: " + e.message));
  });
  fill(); render(); editor.draw();
})();
