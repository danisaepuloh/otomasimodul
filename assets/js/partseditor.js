/* Editor naskah per bagian modul. Mengubah state.parts, memperbarui pratinjau, dan menyimpan lewat aksi savePart. */
function createPartsEditor(ctx) {
  const { $, esc, state, getMeta, preview, call, id } = ctx;
  const BAB = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const dirty = new Set(); let timer = null;
  const L = a => (a || []).join("\n"), unL = t => String(t).split(/\n/).map(x => x.trim()).filter(Boolean);
  const P = a => (a || []).join("\n\n"), unP = t => String(t).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  const ta = (label, k, v, rows, hint) => `<div class="field"><label>${label}</label><textarea data-k="${k}" rows="${rows}">${esc(v)}</textarea>${hint ? `<p class="field__hint">${hint}</p>` : ""}</div>`;
  const note = (type, text) => { const el = $("pe-msg"); el.className = "alert alert--" + type; el.textContent = text; el.hidden = false; };
  const idx = part => +part.slice(1) - 1, elemenOf = part => getMeta().elemen[idx(part)] || { kuk: [] };
  const title = p => p === "umum" ? "Bab I: bagian umum" : p === "pustaka" ? "Daftar pustaka" : `Bab ${BAB[idx(p) + 1]}: ${elemenOf(p).nama || ""}`;
  const order = () => ["umum", ...getMeta().elemen.map((_, i) => "e" + (i + 1)), "pustaka"];

  const secHtml = (s, n) => `<div class="sec" data-sec><div class="elemen__head"><span>Subbagian ${n}</span><button class="btn btn--outline btn--sm" type="button" data-delsec>Hapus</button></div>
    <div class="field"><label>Judul subbagian</label><input data-k="judul" value="${esc(s.judul)}" placeholder="Contoh: Jenis dan fungsi alat"></div>
    ${ta("Uraian", "paragraf", P(s.paragraf), 8, "Pisahkan paragraf dengan satu baris kosong.")}
    ${ta("Butir (opsional)", "butir", L(s.butir), 3, "Satu butir per baris.")}
    ${ta("Placeholder gambar atau tabel (opsional)", "placeholder", (s.placeholder || []).map(p => `${p.jenis}: ${p.keterangan}`).join("\n"), 2, "Satu per baris, format: Gambar: keterangan atau Tabel: keterangan.")}</div>`;

  function formHtml(part, d) {
    d = d || {};
    if (part === "umum") return ta("Deskripsi", "deskripsi", d.deskripsi, 4) + ta("Prasyarat", "prasyarat", d.prasyarat, 3) + ta("Tujuan", "tujuan", d.tujuan, 3)
      + ta("Pengertian dan istilah", "istilah", (d.istilah || []).map(i => `${i.istilah} | ${i.definisi}`).join("\n"), 6, "Satu per baris, format: Istilah | Definisi.");
    if (part === "pustaka") return ta("Daftar pustaka", "pustaka", (d.daftar || []).map(r => r.rujukan + (r.verifikasi ? " *verifikasi" : "")).join("\n"), 8,
      "Satu rujukan per baris. Tag *verifikasi di akhir baris menandai rujukan yang belum diperiksa; hapus tag setelah Anda memastikan kebenarannya.");
    const prak = (elemenOf(part).kuk || []).map((k, j) => { const p = (d.praktik || [])[j] || {};
      return `<div class="sec" data-prak><strong>Kriteria ${j + 1}: ${esc(k)}</strong>${ta("Urutan kerja", "langkah", L(p.langkah), 4, "Satu langkah per baris.")}${ta("Alat bantu", "alatBantu", L(p.alatBantu), 2, "Satu per baris.")}</div>`; }).join("");
    return `<h4>Lembar informasi</h4><div>${(d.informasiPokok || []).map((s, i) => secHtml(s, i + 1)).join("")}</div><button class="btn btn--outline btn--sm" type="button" data-addsec>Tambah subbagian</button>`
      + ta("Informasi penunjang", "informasiPenunjang", d.informasiPenunjang, 3)
      + `<h4>Praktek unjuk kerja</h4>` + ta("Alat", "alat", L(d.alat), 3, "Satu per baris.") + ta("Bahan", "bahan", L(d.bahan), 3, "Satu per baris.") + prak
      + `<h4>Evaluasi</h4>` + ta("Tugas", "tugas", L(d.tugas), 4, "Satu perintah per baris, akhiri dengan tanda seru.");
  }
  const val = (root, k) => { const el = root.querySelector(`[data-k="${k}"]`); return el ? el.value : ""; };
  function readPart(part, box) {
    if (part === "umum") return { deskripsi: val(box, "deskripsi").trim(), prasyarat: val(box, "prasyarat").trim(), tujuan: val(box, "tujuan").trim(),
      istilah: unL(val(box, "istilah")).map(l => { const [a, ...b] = l.split("|"); return { istilah: a.trim(), definisi: b.join("|").trim() }; }).filter(i => i.istilah && i.definisi) };
    if (part === "pustaka") return { daftar: unL(val(box, "pustaka")).map(l => ({ rujukan: l.replace(/\s*\*verifikasi\s*$/i, ""), verifikasi: /\*verifikasi\s*$/i.test(l) })) };
    return {
      informasiPokok: [...box.querySelectorAll("[data-sec]")].map(s => ({ judul: val(s, "judul").trim(), paragraf: unP(val(s, "paragraf")), butir: unL(val(s, "butir")),
        placeholder: unL(val(s, "placeholder")).map(l => { const i = l.indexOf(":"); return i > 0 ? { jenis: l.slice(0, i).trim(), keterangan: l.slice(i + 1).trim() } : { jenis: "Gambar", keterangan: l }; }) })),
      informasiPenunjang: val(box, "informasiPenunjang").trim(), alat: unL(val(box, "alat")), bahan: unL(val(box, "bahan")),
      praktik: [...box.querySelectorAll("[data-prak]")].map((p, j) => ({ kuk: (elemenOf(part).kuk || [])[j], langkah: unL(val(p, "langkah")), alatBantu: unL(val(p, "alatBantu")) })),
      tugas: unL(val(box, "tugas")) };
  }

  function mark() { $("pe-saveall").disabled = !dirty.size; document.querySelectorAll("#pe-list details").forEach(d => d.querySelector(".pe__dot").hidden = !dirty.has(d.dataset.part)); }
  function draw() {
    const open = new Set([...document.querySelectorAll("#pe-list details[open]")].map(d => d.dataset.part));
    $("pe-list").innerHTML = order().map(p => state.parts[p]
      ? `<details class="pe" data-part="${p}"${open.has(p) ? " open" : ""}><summary>${esc(title(p))} <span class="pe__dot" hidden>● belum disimpan</span></summary><div class="pe__body">${formHtml(p, state.parts[p])}
        <div class="toolbar"><button class="btn btn--primary btn--sm" type="button" data-save>Simpan bagian ini</button><button class="btn btn--outline btn--sm" type="button" data-regen>Generate ulang bagian ini</button></div></div></details>`
      : `<p class="field__hint">${esc(title(p))}: belum digenerate.</p>`).join(""); mark();
  }
  const changed = (det, redraw) => {
    const part = det.dataset.part; state.parts[part] = readPart(part, det); dirty.add(part);
    if (redraw) draw(); else mark(); clearTimeout(timer); timer = setTimeout(preview, 350);
  };
  async function save(part) {
    await call("savePart", { id, part, data: state.parts[part] }); dirty.delete(part); mark();
  }
  const list = $("pe-list");
  list.addEventListener("input", e => { const d = e.target.closest("details"); if (d) changed(d, false); });
  list.addEventListener("click", async e => {
    const d = e.target.closest("details"); if (!d) return; const part = d.dataset.part, b = e.target;
    $("pe-msg").hidden = true;
    if (b.closest("[data-delsec]")) { b.closest("[data-sec]").remove(); return changed(d, true); }
    if (b.closest("[data-addsec]")) { state.parts[part] = readPart(part, d); state.parts[part].informasiPokok.push({ judul: "", paragraf: [], butir: [], placeholder: [] }); dirty.add(part); draw(); return preview(); }
    const act = b.closest("[data-save]") ? "save" : b.closest("[data-regen]") ? "regen" : null; if (!act) return;
    const btn = b.closest("button"); btn.disabled = true;
    try {
      if (act === "save") { await save(part); note("ok", `${title(part)} tersimpan.`); }
      else if (confirm("Bagian ini akan dibuat ulang oleh AI dan semua sunting Anda pada bagian ini hilang. Lanjutkan?")) {
        note("ok", "AI sedang membuat ulang bagian ini…"); state.parts[part] = await call("generatePart", { id, part }); dirty.delete(part); draw(); preview(); note("ok", `${title(part)} dibuat ulang.`);
      }
    } catch (err) { note("err", err.message); } finally { btn.disabled = false; }
  });
  $("pe-saveall").addEventListener("click", async () => {
    $("pe-saveall").disabled = true; $("pe-msg").hidden = true;
    try { for (const p of [...dirty]) await save(p); note("ok", "Semua perubahan tersimpan."); } catch (err) { note("err", err.message); mark(); }
  });
  return { draw, isDirty: () => dirty.size > 0 };
}
