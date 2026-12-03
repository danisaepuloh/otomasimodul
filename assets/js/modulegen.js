/* Penyusun blok modul sesuai format baku Pusat Pelatihan KP, serta pengekspor HTML, Markdown, dan DOCX. */
(function (root) {
  const BAB = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const PESERTA = ["Mempelajari modul mulai dari awal hingga akhir secara berurutan dan kerjakan tugas yang telah disediakan.", "Menyiapkan peralatan dan bahan yang diperlukan pada masing-masing kegiatan berlatih.", "Menanyakan kepada pelatih jika menghadapi hal-hal yang tidak dimengerti dari modul ini.", "Memperhatikan dan memahami langkah kerja pada modul ini sebagai panduan dalam berlatih."];
  const PELATIH = ["Memahami secara baik isi modul yang akan diajarkan.", "Memfasilitasi peserta selama proses belajar berlangsung.", "Tidak mendominasi proses berlatih.", "Memberikan tugas baik secara kelompok maupun individu.", "Memberikan arahan, bimbingan, dan contoh kepada peserta menyelesaikan tugas-tugas pada setiap tahap berlatih.", "Mengevaluasi pencapaian kemajuan belajar peserta."];
  const s = v => String(v ?? "").trim();
  const arr = v => Array.isArray(v) ? v : [];
  const num = (a, i) => a.map((x, k) => `${k + 1}. ${x}`).join("\n");
  const kv = (rows, w) => ({ t: "table", rows, w: w || [30, 70] });

  function buildBlocks(m, P) {
    const U = P.umum || {}, E = arr(m.elemen), b = [], jud = s(m.judul), pel = s(m.pelatihan), now = new Date();
    const teori = +m.teori || 0, prak = +m.praktik || 0;
    b.push({ t: "cover" });
    b.push({ t: "h1", x: "KATA PENGANTAR", pb: 1 });
    b.push({ t: "p", x: `Puji dan syukur kami panjatkan kehadirat Tuhan Yang Maha Esa, karena berkat rahmat dan hidayah-Nya, tim penyusun telah berhasil menyelesaikan Modul ${jud} pada ${pel}. Modul ini disusun sebagai acuan dalam penyelenggaraan pelatihan tersebut.` });
    b.push({ t: "p", x: `Modul ini berisi materi pembelajaran yang digunakan dalam pelaksanaan ${pel}. Dengan selesainya modul ini, diharapkan dapat memberikan kontribusi positif terhadap pencapaian tujuan penyelenggaraan pelatihan.` });
    b.push({ t: "p", x: "Kami menyadari sepenuhnya bahwa dalam penyusunan modul ini masih banyak kekurangan. Kritik, usul, atau saran yang konstruktif sangat kami harapkan sebagai bahan pertimbangan untuk menyempurnakan modul tersebut di masa mendatang." });
    b.push({ t: "p", x: `Jakarta, ${BULAN[now.getMonth()]} ${now.getFullYear()}\nKepala Pusat Pelatihan Kelautan dan Perikanan,\n\n\n${s(m.kepala) || "[Nama Kepala Pusat]"}` });
    b.push({ t: "toc" });

    b.push({ t: "h1", x: "BAB I\nPENDAHULUAN" });
    b.push({ t: "h2", x: "A. Deskripsi" }, { t: "p", x: s(U.deskripsi) || "[Deskripsi belum digenerate]" });
    b.push({ t: "h2", x: "B. Peta Kedudukan Modul" }, { t: "ph", x: `Gambar: Diagram peta kedudukan modul "${jud}" terhadap modul lain dalam ${pel}` });
    b.push({ t: "h2", x: "C. Prasyarat" }, { t: "p", x: s(U.prasyarat) || "[Prasyarat belum digenerate]" });
    b.push({ t: "h2", x: "D. Tujuan" }, { t: "p", x: s(U.tujuan) || "[Tujuan belum digenerate]" });
    b.push({ t: "h2", x: "E. Petunjuk Penggunaan Modul" }, { t: "h3", x: "1. Petunjuk bagi peserta" }, { t: "ol", a: PESERTA }, { t: "h3", x: "2. Petunjuk bagi pelatih" }, { t: "ol", a: PELATIH });
    b.push({ t: "h2", x: "F. Materi Elemen Kompetensi" });
    b.push(kv([["JUDUL MODUL", jud], ["KOMPETENSI", s(m.kompetensi)], ["DESKRIPSI", s(m.deskripsiUnit)]]));
    b.push({ t: "table", head: ["No.", "Elemen Kompetensi", "Kriteria Unjuk Kerja"], w: [8, 32, 60],
      rows: E.map((e, i) => [`${i + 1}.`, s(e.nama), arr(e.kuk).map((k, j) => `${i + 1}.${j + 1} ${k}`).join("\n")]) });
    b.push({ t: "h2", x: "G. Waktu" }, { t: "p", x: `Alokasi waktu untuk mata pelatihan ${jud} ini sejumlah ${teori + prak} Jam Pelatihan (${teori} JP Teori; ${prak} JP Praktek).` });
    b.push({ t: "h2", x: "H. Pengertian dan Istilah" });
    const ist = arr(U.istilah).map(i => `${s(i.istilah)} adalah ${s(i.definisi)}`);
    b.push(ist.length ? { t: "ol", a: ist } : { t: "ph", x: "Tabel: Pengertian dan istilah (belum digenerate)" });

    E.forEach((e, i) => {
      const d = P["e" + (i + 1)], nm = s(e.nama), kuk = arr(e.kuk), idn = [["Judul Modul", jud], ["Elemen Kompetensi " + (i + 1), nm]];
      b.push({ t: "h1", x: `BAB ${BAB[i + 1]}\n${nm.toUpperCase()}` });
      if (!d) { b.push({ t: "ph", x: `Materi elemen kompetensi ${i + 1} belum digenerate` }); return; }
      b.push({ t: "h2", x: "A. Lembar Informasi" }, kv(idn), { t: "h3", x: "I. Informasi Pokok" });
      arr(d.informasiPokok).forEach((sec, j) => {
        b.push({ t: "h3", x: `${String.fromCharCode(65 + j)}. ${s(sec.judul)}` });
        arr(sec.paragraf).forEach(p => b.push({ t: "p", x: s(p) }));
        if (arr(sec.butir).length) b.push({ t: "ul", a: sec.butir.map(s) });
        arr(sec.placeholder).forEach(p => b.push({ t: "ph", x: `${s(p.jenis) || "Gambar"}: ${s(p.keterangan)}` }));
      });
      b.push({ t: "h3", x: "II. Informasi Penunjang" }, { t: "p", x: s(d.informasiPenunjang) });
      const jp = +e.jp ? `${+e.jp} JP (@45 menit)` : "[diisi penyusun]";
      b.push({ t: "h2", x: "B. Praktek Unjuk Kerja" });
      b.push(kv([...idn, ["Alat", num(arr(d.alat))], ["Bahan", num(arr(d.bahan))], ["Waktu", jp]]));
      b.push({ t: "table", head: ["No.", "Kriteria Unjuk Kerja", "Urutan Kerja/Kegiatan", "Alat Bantu"], w: [8, 28, 44, 20],
        rows: kuk.map((k, j) => { const p = arr(d.praktik)[j] || {}; return [`${j + 1}.`, k, num(arr(p.langkah)), arr(p.alatBantu).map(x => "- " + x).join("\n")]; }) });
      b.push({ t: "h2", x: "C. Evaluasi" }, kv([["Nama Peserta", ""], ...idn]), { t: "p", x: "Tugas:" }, { t: "ol", a: arr(d.tugas) });
      b.push({ t: "p", x: "Nilai: K = Kompeten; BK = Belum Kompeten\nParaf Pelatih: ……………" });
      b.push({ t: "h2", x: "D. Kemajuan Berlatih" }, kv([["Nama Peserta", ""], ...idn]));
      b.push({ t: "table", head: ["No.", "Kriteria Unjuk Kerja", "Urutan pekerjaan", "K", "BK", "Catatan"], w: [8, 26, 36, 6, 6, 18],
        rows: kuk.map((k, j) => [`${j + 1}.`, k, num(arr((arr(d.praktik)[j] || {}).langkah)), "", "", ""]) });
      b.push({ t: "p", x: "Keterangan: K = Kompeten; BK = Belum Kompeten\nParaf Peserta: ……   Paraf Pelatih: ……" });
    });

    b.push({ t: "h1", x: `BAB ${BAB[E.length + 1]}\nPENUTUP` });
    b.push({ t: "p", x: `Modul ini disusun sebagai acuan dalam proses ${pel}. Segala petunjuk penggunaan modul ini hendaknya dapat dilakukan untuk tercapainya tujuan dan sasaran pelatihan. Hal-hal yang tidak termuat dalam modul ini namun relevan dengan materi dapat diberikan sebagai pengkayaan. Semoga modul ini dapat memberikan manfaat bagi penggunanya.` });
    const ai = arr((P.pustaka || {}).daftar).map(r => s(r.rujukan) + (r.verifikasi ? " *verifikasi" : "")).filter(Boolean);
    const pus = [...s(m.pustaka).split(/\n/).map(s).filter(Boolean), ...ai];
    b.push({ t: "h1", x: "DAFTAR PUSTAKA", pb: 1 }, pus.length ? { t: "ol", a: pus } : { t: "ph", x: "Daftar pustaka belum digenerate" });
    if (pus.some(x => x.endsWith("*verifikasi"))) b.push({ t: "p", x: "*verifikasi: rujukan ini disusun oleh AI dan belum dipastikan kebenarannya. Periksa penulis, tahun, judul, dan nomor sebelum modul diterbitkan." });
    const tim = s(m.tim).split(/\n/).map(s).filter(Boolean).map((l, i) => { const [n, ins] = l.split("|"); return [`${i + 1}.`, s(n), s(ins)]; });
    b.push({ t: "h1", x: "TIM PENYUSUN MODUL", pb: 1 }, { t: "table", head: ["No.", "Nama", "Institusi"], w: [8, 50, 42], rows: tim.length ? tim : [["1.", "", ""], ["2.", "", ""]] });
    return b;
  }

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const br = v => esc(v).replace(/\n/g, "<br>");
  const heads = b => b.filter(x => (x.t === "h1" && x.x !== "KATA PENGANTAR") || x.t === "h2");
  const inst = m => s(m.institusi).split(/\n/).map(s).filter(Boolean);

  function toHtml(b, m) {
    return b.map(x => {
      switch (x.t) {
        case "cover": return `<section class="cv"><p class="cv-i">${inst(m).map(esc).join("<br>")}</p><h2 class="cv-t">${br(s(m.pelatihan).toUpperCase())}</h2><div class="cv-m"><strong>MODUL</strong><br>${br(s(m.judul).toUpperCase())}</div><p class="cv-y">Tahun ${esc(m.tahun)}</p></section><div class="pb"></div>`;
        case "h1": return `<h1${x.pb ? ' class="pbb"' : ""}>${br(x.x)}</h1>`;
        case "h2": return `<h2>${esc(x.x)}</h2>`;
        case "h3": return `<h3>${esc(x.x)}</h3>`;
        case "p": return `<p>${br(x.x)}</p>`;
        case "ul": return `<ul>${x.a.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`;
        case "ol": return `<ol>${x.a.map(i => `<li>${esc(i)}</li>`).join("")}</ol>`;
        case "ph": return `<div class="ph">[${esc(x.x)}]</div>`;
        case "toc": return `<h1 class="pbb">DAFTAR ISI</h1><ul class="toc">${heads(b).map(h => `<li class="${h.t}">${esc(h.x.replace(/\n/g, " "))}</li>`).join("")}</ul>`;
        case "table": return `<table><colgroup>${x.w.map(w => `<col width="${w}%">`).join("")}</colgroup>${x.head ? `<thead><tr>${x.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>` : ""}<tbody>${x.rows.map(r => `<tr>${r.map((c, i) => `<td>${!x.head && i === 0 ? "<strong>" + esc(c) + "</strong>" : br(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      }
      return "";
    }).join("\n");
  }

  function toMd(b, m) {
    const cell = c => String(c).replace(/\|/g, "\\|").replace(/\n/g, "<br>");
    return b.map(x => {
      switch (x.t) {
        case "cover": return `${inst(m).join("  \n")}\n\n# ${s(m.pelatihan).toUpperCase()}\n\n**MODUL ${s(m.judul).toUpperCase()}**\n\nTahun ${m.tahun}\n\n---`;
        case "h1": return `# ${x.x.replace(/\n/g, " ")}`;
        case "h2": return `## ${x.x}`;
        case "h3": return `### ${x.x}`;
        case "p": return x.x.replace(/\n/g, "  \n");
        case "ul": return x.a.map(i => `- ${i}`).join("\n");
        case "ol": return x.a.map((i, k) => `${k + 1}. ${i}`).join("\n");
        case "ph": return `> **[${x.x}]**`;
        case "toc": return `## Daftar Isi\n\n${heads(b).map(h => `- ${h.x.replace(/\n/g, " ")}`).join("\n")}`;
        case "table": { const hd = x.head || x.rows[0].map(() => ""); const rows = x.head ? x.rows : x.rows; return `| ${hd.map(cell).join(" | ")} |\n| ${hd.map(() => "---").join(" | ")} |\n${rows.map(r => `| ${r.map(cell).join(" | ")} |`).join("\n")}`; }
      }
      return "";
    }).join("\n\n") + "\n";
  }

  function toDocx(D, b, m) {
    const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, TableLayoutType, AlignmentType, HeadingLevel, PageBreak, TableOfContents, Header, Footer, PageNumber, ShadingType, BorderStyle } = D;
    const F = "Arial", dxa = w => ({ size: Math.round(w * 90), type: WidthType.DXA }), TW = { size: 9000, type: WidthType.DXA };
    const runs = (t, o = {}) => String(t).split("\n").map((l, i) => new TextRun({ text: l, break: i ? 1 : 0, font: F, size: 22, ...o }));
    const para = (t, o = {}, p = {}) => new Paragraph({ children: runs(t, o), spacing: { after: 120 }, ...p });
    const cellOf = (t, w, o = {}) => new TableCell({ width: dxa(w), children: [para(t, o, { spacing: { after: 0 } })], shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill } : undefined });
    const H = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
    const out = [], dash = { style: BorderStyle.DASHED, size: 4, color: "999999" };
    b.forEach(x => {
      switch (x.t) {
        case "cover":
          inst(m).forEach(l => out.push(para(l, { bold: true }, { alignment: AlignmentType.CENTER, spacing: { after: 40 } })));
          out.push(para("", {}, { spacing: { before: 1800 } }));
          out.push(para(s(m.pelatihan).toUpperCase(), { bold: true, size: 32 }, { alignment: AlignmentType.CENTER, spacing: { after: 800 } }));
          out.push(para("MODUL\n" + s(m.judul).toUpperCase(), { bold: true, size: 28 }, { alignment: AlignmentType.CENTER, spacing: { after: 1600 } }));
          out.push(para("Tahun " + m.tahun, { bold: true }, { alignment: AlignmentType.CENTER }));
          break;
        case "h1": out.push(new Paragraph({ heading: H[1], pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: runs(x.x, { bold: true, size: 26, color: "000000" }) })); break;
        case "h2": out.push(new Paragraph({ heading: H[2], spacing: { before: 200, after: 120 }, children: runs(x.x, { bold: true, color: "000000" }) })); break;
        case "h3": out.push(new Paragraph({ spacing: { before: 120, after: 100 }, children: runs(x.x, { bold: true }) })); break;
        case "p": out.push(para(x.x, {}, { alignment: x.x.includes("\n") ? AlignmentType.LEFT : AlignmentType.JUSTIFIED })); break;
        case "ul": x.a.forEach(i => out.push(para(i, {}, { bullet: { level: 0 }, alignment: AlignmentType.JUSTIFIED }))); break;
        case "ol": x.a.forEach((i, k) => out.push(para(`${k + 1}. ${i}`, {}, { indent: { left: 360, hanging: 360 }, alignment: AlignmentType.JUSTIFIED }))); break;
        case "ph": out.push(new Table({ width: TW, columnWidths: [9000], layout: TableLayoutType.FIXED, rows: [new TableRow({ children: [new TableCell({ width: TW, children: [para(`[${x.x}]`, { italics: true, color: "666666" }, { alignment: AlignmentType.CENTER, spacing: { before: 400, after: 400 } })], shading: { type: ShadingType.CLEAR, fill: "F2F2F2" }, borders: { top: dash, bottom: dash, left: dash, right: dash } })] })] }), para("")); break;
        case "toc": out.push(new Paragraph({ heading: H[1], pageBreakBefore: true, alignment: AlignmentType.CENTER, children: runs("DAFTAR ISI", { bold: true, size: 26, color: "000000" }) }), new TableOfContents("Daftar Isi", { hyperlink: true, headingStyleRange: "1-2" })); break;
        case "table": {
          const rows = [];
          if (x.head) rows.push(new TableRow({ tableHeader: true, children: x.head.map((h, i) => cellOf(h, x.w[i], { bold: true, fill: "D9E2EC" })) }));
          x.rows.forEach(r => rows.push(new TableRow({ children: r.map((c, i) => cellOf(c, x.w[i], !x.head && i === 0 ? { bold: true, fill: "F4F8FB" } : {})) })));
          out.push(new Table({ width: TW, columnWidths: x.w.map(w => Math.round(w * 90)), layout: TableLayoutType.FIXED, rows }), para(""));
        }
      }
    });
    return new Document({
      features: { updateFields: true },
      sections: [{
        headers: { default: new Header({ children: [para(`Modul ${s(m.pelatihan)} | Kode Modul: ${s(m.kode)}`, { size: 16 })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: `Judul Modul: ${s(m.judul)} | Versi: ${s(m.versi)}    Halaman: `, font: F, size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: F, size: 16 })] })] }) },
        children: out
      }]
    });
  }
  const api = { buildBlocks, toHtml, toMd, toDocx };
  if (typeof module !== "undefined") module.exports = api; else root.ModuleGen = api;
})(typeof window !== "undefined" ? window : globalThis);
