/* =====================================================================
 * KaryawanHub — halaman3.js (v1.3): Surat HR (offering letter, keterangan kerja, pengalaman kerja,
 * pemberhentian, kop & penanda tangan) dan Penomoran (NIK & nomor surat).
 * ===================================================================== */

/* ---------- Unggah / unduh PDF bertanda tangan ---------- */
function pilihBerkas(accept) {
  return new Promise(function (ok) {
    var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none';
    i.addEventListener('change', function () { var f = i.files && i.files[0]; i.remove(); ok(f || null); });
    document.body.appendChild(i); i.click();
  });
}
function bacaDataUrl(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(new ApiError('VALIDATION', 'Berkas tidak bisa dibaca.')); }; r.readAsDataURL(file); }); }
function unggahTTD(jenis, id, btn) {
  return pilihBerkas('application/pdf').then(function (f) {
    if (!f) return;
    if (f.type !== 'application/pdf') return toast('Pilih berkas PDF.', 'err');
    if (f.size > 8e6) return toast('PDF maksimal 8 MB.', 'err');
    if (btn) btn.classList.add('sibuk');
    return bacaDataUrl(f).then(function (d) { return T('dok.unggah', { jenis: jenis, id: id, data: d }, { batasMs: 120000 }); })
      .then(function (r) { if (btn) btn.classList.remove('sibuk'); toast(r.pesan || 'PDF bertanda tangan tersimpan', 'ok'); Router.muatUlang(); }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
  });
}
function unduhTTD(jenis, id, btn) {
  if (btn) btn.classList.add('sibuk');
  return T('dok.unduh', { jenis: jenis, id: id, versi: 'ttd' }, { diam: true }).then(function (r) {
    if (btn) btn.classList.remove('sibuk'); if (r.data) { unduhB64(r.data, r.nama); toast('PDF bertanda tangan diunduh', 'ok'); }
  }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
}
/* Gambar PNG transparan tetap PNG (logo, cap, tanda tangan); diperkecil bila terlalu besar */
function gambarKeDataUrl(file, maks) {
  return new Promise(function (ok, no) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/png'));
    };
    img.onerror = function () { no(new ApiError('VALIDATION', 'Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}
/* v1.5: kertas kop A4 → bagian atas & bawah. Baris berisi = ada piksel tidak putih; celah putih terpanjang = bidang isi.
 * Hasil JPEG lebar ≤ 1800 px (±215 dpi pada A4). Pemakaian di PDF: tinggi dihitung dari rasio, lebar 210 mm. */
function pecahKertasKop(file) {
  return new Promise(function (ok, no) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(url);
      var s = Math.min(1, 1800 / img.width), W = Math.round(img.width * s), H = Math.round(img.height * s), c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
      var d = x.getImageData(0, 0, W, H).data, isi = new Uint8Array(H);
      for (var y = 0; y < H; y++) { var n = 0; for (var i = y * W * 4, e = i + W * 4; i < e; i += 4) { if (Math.min(d[i], d[i + 1], d[i + 2]) < 231 && ++n > 2) break; } isi[y] = n > 2 ? 1 : 0; }
      var best = [0, 0, 0];
      for (var a = 0; a < H;) { if (isi[a]) { a++; continue; } var b = a; while (b < H && !isi[b]) b++; if (b - a > best[0]) best = [b - a, a, b]; a = b; }
      if (best[0] < H * 0.35) return no(new ApiError('VALIDATION', 'Bagian tengah kertas kop tidak kosong. Unggah kertas kop A4 dengan area tulisan yang putih bersih.'));
      var y1 = Math.min(H, best[1] + 2), y2 = Math.max(0, best[2] - 2);
      var potong = function (ya, yb) { if (yb - ya < 4) return ''; var k = document.createElement('canvas'); k.width = W; k.height = yb - ya; k.getContext('2d').drawImage(c, 0, ya, W, yb - ya, 0, 0, W, yb - ya); return k.toDataURL('image/jpeg', 0.9); };
      ok({ atas: potong(0, y1) || '__HAPUS__', bawah: potong(y2, H) || '__HAPUS__' });
    };
    img.onerror = function () { URL.revokeObjectURL(url); no(new ApiError('VALIDATION', 'Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}
/* Tombol dokumen standar: PDF | unggah TTD | unduh TTD */
function tombolDok(jenis, r) {
  return '<div class="row nw" style="justify-content:flex-end;gap:6px">' +
    '<button class="btn ik sm o" data-pdf="' + r.id + '" data-j="' + jenis + '" aria-label="Unduh PDF" title="Unduh PDF">' + ik('pdf', 's') + '</button>' +
    '<button class="btn ik sm o" data-up="' + r.id + '" data-j="' + jenis + '" aria-label="Unggah PDF bertanda tangan" title="Unggah PDF bertanda tangan">' + ik('upload', 's') + '</button>' +
    (r.ttd ? '<button class="btn ik sm soft" data-ttd="' + r.id + '" data-j="' + jenis + '" aria-label="Unduh PDF bertanda tangan" title="Unduh PDF bertanda tangan">' + ik('download', 's') + '</button>' : '') + '</div>';
}
function statusDok(r) { return (r.siap ? tag('PDF siap', 'low') : tag('PDF diproses', 'abu')) + ' ' + (r.ttd ? tag('Bertanda tangan', 'ungu') : tag('Belum TTD', 'med')); }
function pasangTombolDok(ctx) {
  ctx.on('click', '[data-pdf]', function (e, b) { e.stopPropagation(); unduhDok(b.getAttribute('data-j'), b.getAttribute('data-pdf'), b); });
  ctx.on('click', '[data-up]', function (e, b) { e.stopPropagation(); unggahTTD(b.getAttribute('data-j'), b.getAttribute('data-up'), b); });
  ctx.on('click', '[data-ttd]', function (e, b) { e.stopPropagation(); unduhTTD(b.getAttribute('data-j'), b.getAttribute('data-ttd'), b); });
}
/* Lembar aksi satu surat */
function lembarSurat(jenis, r, judul, isi, ubah) {
  var l = Lembar.buka({ judul: judul, isi: '<div class="kv"><span class="k">Nomor</span><span class="v"><b>' + esc(r.Nomor) + '</b></span></div>' + isi +
    '<div class="row mt">' + statusDok(r) + '</div><div class="row mt2"><button class="btn sm o" data-x="pra">' + ik('mata', 's') + ' Pratinjau</button><button class="btn sm o" data-x="pdf">' + ik('pdf', 's') + ' Unduh PDF</button>' +
    '<button class="btn sm o" data-x="up">' + ik('upload', 's') + ' Unggah PDF bertanda tangan</button>' + (r.ttd ? '<button class="btn sm soft" data-x="ttd">' + ik('download', 's') + ' Unduh versi TTD</button>' : '') +
    '<button class="btn sm o" data-x="ulang">' + ik('refresh', 's') + ' Buat ulang PDF</button>' + (jenis !== 'kontrak' ? '<button class="btn sm bahaya" data-x="hapus">' + ik('hapus', 's') + ' Hapus</button>' : '') + '</div>',
    tombol: ubah ? [{ label: ik('edit', 's') + ' Ubah', kelas: 'p', aksi: function () { ubah(); } }] : [] });
  l.el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-x]'); if (!b) return; var x = b.getAttribute('data-x');
    if (x === 'pra') T('surat.pratinjau', { jenis: jenis, id: r.id }).then(function (h) { cetakHTML(h.html); }, gagal);
    if (x === 'pdf') unduhDok(jenis, r.id, b);
    if (x === 'up') unggahTTD(jenis, r.id, b).then(function () { l.tutup(); });
    if (x === 'ttd') unduhTTD(jenis, r.id, b);
    if (x === 'ulang') T('surat.buatUlang', { jenis: jenis, id: r.id }).then(function (h) { toast(h.pesan, 'ok'); kurasNotif(); Router.muatUlang(); }, gagal);
    if (x === 'hapus') konfirmasi('Hapus surat ' + r.Nomor + '?', 'Data surat dihapus dari daftar. Nomornya tidak dipakai ulang otomatis.', 'Hapus', 'bahaya').then(function (y) { if (y) T('surat.hapus', { jenis: jenis, id: r.id }).then(function () { l.tutup(); toast('Surat dihapus', 'ok'); Router.muatUlang(); }, gagal); });
  });
  return l;
}
var BANTU_NOMOR = 'Kosongkan agar dibuat otomatis (atur format di menu Penomoran). Isi hanya untuk arsip surat lama.';
function opsiKaryawan(d, semua) { return d.karyawan.filter(function (k) { return semua || k.Aktif; }).map(function (k) { return { v: k.id, l: k.Nama + ' — ' + (k.Jabatan || '') + (k.Aktif ? '' : ' (nonaktif)') }; }); }

/* ---------- Form tiap jenis surat ---------- */
function formOffering(d, o) {
  /* v1.5: rincian = pilihan komponen gaji (sama dengan paket kontrak) + "Lainnya" untuk tunjangan di luar daftar */
  var KOMP = CC.KOMPONEN_OFFERING, SAT = CC.SATUAN_OFFERING;
  var rinci = o && o.Rincian && o.Rincian.length ? o.Rincian : [{ label: 'Gaji Pokok Proyek', nominal: '', satuan: '/Bulan' }];
  var baris = function (x) {
    var lbl = x.label || '', lain = !!lbl && KOMP.indexOf(lbl) < 0, sat = x.satuan || '/Bulan';
    var opsiK = KOMP.map(function (k) { return '<option' + (k === lbl ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '<option value="__lain"' + (lain ? ' selected' : '') + '>Lainnya…</option>';
    var opsiS = SAT.concat(SAT.indexOf(sat) < 0 ? [sat] : []).map(function (k) { return '<option' + (k === sat ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
    return '<div class="ol-r" style="margin-bottom:8px"><div class="row nw" style="gap:6px"><select class="inp" data-l aria-label="Komponen" style="flex:2;min-width:0">' + (lbl ? '' : '<option value="">— Pilih komponen —</option>') + opsiK + '</select>' +
      '<input class="inp" data-n inputmode="numeric" placeholder="Nominal" aria-label="Nominal" value="' + (x.nominal ? angka(x.nominal) : '') + '" style="flex:1.3;min-width:0">' +
      '<select class="inp" data-s aria-label="Satuan" style="flex:1.1;min-width:0">' + opsiS + '</select><button type="button" class="btn ik sm o" data-hps aria-label="Hapus baris">' + ik('x', 's') + '</button></div>' +
      '<input class="inp" data-lain placeholder="Nama tunjangan lainnya (mis. Tunjangan Kemahalan Daerah)" aria-label="Nama komponen lainnya" value="' + (lain ? esc(lbl) : '') + '" style="margin-top:6px"' + (lain ? '' : ' hidden') + '></div>';
  };
  var el = null;
  Form.buka({ judul: o ? 'Ubah Offering Letter' : 'Buat Offering Letter', lebar: true, nilai: o || { Tanggal: tglISO(), Status: 'Draf' }, fields: [
    { k: 'KaryawanID', label: 'Kandidat sudah terdaftar sebagai karyawan? (opsional)', type: 'select', penuh: true, opsi: opsiKaryawan(d, true), kosong: '— Kandidat baru —' },
    { k: 'Nama', label: 'Nama kandidat', wajib: true }, { k: 'Posisi', label: 'Posisi yang ditawarkan', wajib: true },
    { k: 'Email', label: 'Email', type: 'email' }, { k: 'NoHP', label: 'No. HP', type: 'tel' },
    { k: 'Tanggal', label: 'Tanggal surat', type: 'date', wajib: true }, { k: 'Status', label: 'Status', type: 'select', kosong: false, opsi: ['Draf', 'Terkirim', 'Diterima', 'Ditolak'] },
    { k: 'Nomor', label: 'Nomor (opsional)', bantuan: BANTU_NOMOR, penuh: true }, { k: 'Catatan', label: 'Catatan tambahan di surat (opsional)', type: 'textarea' }
  ], catatan: '<div class="tebal mt">Rincian penawaran</div><p class="muted kecil" style="margin:2px 0 8px">Pilih komponen gaji; pilih <b>Lainnya…</b> untuk tunjangan yang tidak ada di daftar. Komponen yang tidak dipilih tidak dicetak.</p><div id="olR">' + rinci.map(baris).join('') + '</div><button type="button" class="btn sm o" id="olT">' + ik('plus', 's') + ' Tambah rincian</button>',
    tambahan: function (e) {
      el = e; var box = $('#olR', e);
      $('#olT', e).addEventListener('click', function () {
        var dipakai = $$('[data-l]', box).map(function (x) { return x.value; }), saran = KOMP.filter(function (k) { return dipakai.indexOf(k) < 0; })[0] || '';
        box.insertAdjacentHTML('beforeend', baris({ label: saran, satuan: /^Tunjangan (Kehadiran|Transport)$/.test(saran) ? '/Hari Hadir' : '/Bulan' }));
      });
      box.addEventListener('change', function (ev) {
        if (!ev.target.hasAttribute('data-l')) return; var r = ev.target.closest('.ol-r'), l = $('[data-lain]', r), sat = $('[data-s]', r);
        sat.value = /^Tunjangan (Kehadiran|Transport)$/.test(ev.target.value) ? '/Hari Hadir' : '/Bulan';   // satuan menyesuaikan komponen (tetap bisa diubah)
        l.hidden = ev.target.value !== '__lain'; if (!l.hidden) l.focus();
      });
      box.addEventListener('click', function (ev) { var b = ev.target.closest('[data-hps]'); if (b) b.closest('.ol-r').remove(); });
      box.addEventListener('input', function (ev) { if (ev.target.hasAttribute('data-n')) { var n = ev.target.value.replace(/\D/g, ''); ev.target.value = n ? angka(n) : ''; } });
      var sel = $('[name=KaryawanID]', e); sel.addEventListener('change', function () { var k = d.karyawan.filter(function (x) { return x.id === sel.value; })[0]; if (k) { $('[name=Nama]', e).value = k.Nama; if (!$('[name=Posisi]', e).value) $('[name=Posisi]', e).value = k.Jabatan || ''; } });
    },
    simpan: function (v) {
      v.Rincian = $$('.ol-r', el).map(function (r) { var k = $('[data-l]', r).value; return { label: (k === '__lain' ? $('[data-lain]', r).value : k).trim(), nominal: Number($('[data-n]', r).value.replace(/\D/g, '')) || 0, satuan: $('[data-s]', r).value.trim() }; }).filter(function (x) { return x.label; });
      if (!v.Rincian.length) return Promise.reject(new ApiError('VALIDATION', 'Pilih minimal satu komponen rincian penawaran.'));
      return T('offering.simpan', v);
    }, setelah: function (r) { toast(r.pesan, 'ok'); kurasNotif(); Router.muatUlang(); } });
}
function formSKK(d, s) {
  Form.buka({ judul: s ? 'Ubah Surat Keterangan Kerja' : 'Buat Surat Keterangan Kerja', nilai: s || { Tanggal: tglISO() }, fields: [
    { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: opsiKaryawan(d, true) },
    { k: 'Tanggal', label: 'Tanggal surat', type: 'date', wajib: true }, { k: 'Jabatan', label: 'Jabatan (kosong = jabatan saat ini)' },
    { k: 'Keperluan', label: 'Keperluan', type: 'textarea', ph: 'mis. pengajuan KPR subsidi' }, { k: 'Nomor', label: 'Nomor (opsional)', bantuan: BANTU_NOMOR, penuh: true }
  ], catatan: '<p class="muted kecil" style="margin:10px 0 0">Ditandatangani HRD (atur nama & tanda tangan di tab <b>Kop & Penanda Tangan</b>). Masa kerja diambil dari tanggal masuk karyawan.</p>',
    simpan: function (v) { return T('skk.simpan', v); }, setelah: function (r) { toast(r.pesan, 'ok'); kurasNotif(); Router.muatUlang(); } });
}
function formPengalaman(d, s) {
  Form.buka({ judul: s ? 'Ubah Surat Pengalaman Kerja' : 'Buat Surat Pengalaman Kerja', nilai: s || { Tanggal: tglISO(), AlasanBerhenti: 'Habis Kontrak Kerja' }, fields: [
    { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: opsiKaryawan(d, true) },
    { k: 'Tanggal', label: 'Tanggal surat', type: 'date', wajib: true }, { k: 'AlasanBerhenti', label: 'Alasan berhenti', wajib: true, ph: 'Habis Kontrak Kerja / Mengundurkan diri' },
    { k: 'Departemen', label: 'Departemen (kosong = divisi)' }, { k: 'Jabatan', label: 'Jabatan (kosong = saat ini)' },
    { k: 'MasaMulai', label: 'Masa kerja mulai', type: 'date', bantuan: 'Kosong = tanggal masuk' }, { k: 'MasaAkhir', label: 'Masa kerja berakhir', type: 'date', bantuan: 'Kosong = tanggal keluar' },
    { k: 'Nomor', label: 'Nomor (opsional)', bantuan: BANTU_NOMOR, penuh: true }
  ], simpan: function (v) { return T('pengalaman.simpan', v); }, setelah: function (r) { toast(r.pesan, 'ok'); kurasNotif(); Router.muatUlang(); },
    tambahan: function (e) {
      var sel = $('[name=KaryawanID]', e); sel.addEventListener('change', function () { var k = d.karyawan.filter(function (x) { return x.id === sel.value; })[0]; if (!k) return; if (!$('[name=MasaMulai]', e).value) $('[name=MasaMulai]', e).value = k.TanggalMasuk || ''; if (!$('[name=MasaAkhir]', e).value && k.TanggalKeluar) $('[name=MasaAkhir]', e).value = k.TanggalKeluar; });
    } });
}
function formPHK(d, s) {
  var kontrakDari = function (kid) { return d.kontrak.filter(function (x) { return x.KaryawanID === kid; }).map(function (x) { return { v: x.id, l: x.Nomor + ' (' + tglP(x.TanggalMulai, 1) + ' – ' + (x.TanggalAkhir ? tglP(x.TanggalAkhir, 1) : 'tetap') + ')' }; }); };
  var nilai = s || { Tanggal: tglISO(), Isi: d.bawaan.isiPHK, Tembusan: d.bawaan.tembusan, Judul: 'Surat Pemberitahuan Berakhirnya PKWT', Perihal: 'Pemberitahuan Tidak Diperpanjangnya PKWT', akhiriKontrak: true };
  Form.buka({ judul: s ? 'Ubah Surat Pemberhentian' : 'Buat Surat Pemberhentian Kerja', lebar: true, nilai: nilai, fields: [
    { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, opsi: opsiKaryawan(d, true) }, { k: 'KontrakID', label: 'Kontrak (PKWT) yang berakhir', type: 'select', opsi: s ? kontrakDari(s.KaryawanID) : [] },
    { k: 'Tanggal', label: 'Tanggal dikeluarkan', type: 'date', wajib: true }, { k: 'TanggalBerakhir', label: 'Hubungan kerja berakhir pada', type: 'date', wajib: true },
    { k: 'Judul', label: 'Judul surat' }, { k: 'Perihal', label: 'Perihal' },
    { k: 'Isi', label: 'Isi surat setelah data karyawan', type: 'textarea', bantuan: 'Pisahkan paragraf dengan baris kosong. {tanggal} = tanggal berakhir. Apit dengan ** untuk huruf tebal, mis. **tidak diperpanjang**.' },
    { k: 'Tembusan', label: 'Tembusan (satu per baris)', type: 'textarea' }, { k: 'Nomor', label: 'Nomor (opsional)', bantuan: BANTU_NOMOR, penuh: true },
    { k: 'akhiriKontrak', label: 'Tandai kontrak "Diakhiri" dan isi tanggal keluar karyawan', type: 'checkbox' }
  ], simpan: function (v) { return T('phk.simpan', v); }, setelah: function (r) { toast(r.pesan, 'ok'); kurasNotif(); Router.muatUlang(); },
    tambahan: function (e) {
      var sel = $('[name=KaryawanID]', e), kt = $('[name=KontrakID]', e), akhir = $('[name=TanggalBerakhir]', e);
      var isiKt = function () { kt.innerHTML = '<option value="">— Tanpa kontrak —</option>' + kontrakDari(sel.value).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.l) + '</option>'; }).join(''); var aktif = d.kontrak.filter(function (x) { return x.KaryawanID === sel.value; }).sort(function (a, b) { return String(b.TanggalMulai).localeCompare(String(a.TanggalMulai)); })[0]; if (aktif) { kt.value = aktif.id; if (!akhir.value) akhir.value = aktif.TanggalAkhir || ''; } };
      sel.addEventListener('change', isiKt); kt.addEventListener('change', function () { var x = d.kontrak.filter(function (y) { return y.id === kt.value; })[0]; if (x && x.TanggalAkhir) akhir.value = x.TanggalAkhir; });
      if (s) kt.value = s.KontrakID || '';
    } });
}

/* ---------- Halaman Surat HR ---------- */
var JENIS_SURAT = {
  offering: { judul: 'Offering Letter', tombol: 'Buat Offering Letter', form: formOffering, cari: ['Nomor', 'Nama', 'Posisi'],
    kolom: function () { return [{ k: 'Nomor', label: 'Nomor', render: function (r) { return '<b>' + esc(r.Nomor) + '</b><small>' + tglP(r.Tanggal) + '</small>'; } }, { k: 'Nama', label: 'Kandidat', render: function (r) { return esc(r.Nama) + '<small>' + esc(r.Posisi) + '</small>'; } }, { k: 'Status', label: 'Status', render: function (r) { return tag(r.Status, r.Status === 'Diterima' ? 'low' : r.Status === 'Ditolak' ? 'high' : r.Status === 'Terkirim' ? 'ungu' : 'abu'); } }]; },
    detail: function (r) { return [['Kandidat', r.Nama], ['Posisi', r.Posisi], ['Tanggal', tglP(r.Tanggal)], ['Status', r.Status]].concat((r.Rincian || []).map(function (x) { return [x.label, (x.nominal ? rp(x.nominal) + ' ' : '') + (x.satuan || '')]; })); } },
  skk: { judul: 'Surat Keterangan Kerja', tombol: 'Buat Surat Keterangan', form: formSKK, cari: ['Nomor', 'Nama', 'NIK', 'Keperluan'],
    kolom: function () { return [{ k: 'Nomor', label: 'Nomor', render: function (r) { return '<b>' + esc(r.Nomor) + '</b><small>' + tglP(r.Tanggal) + '</small>'; } }, { k: 'Nama', label: 'Karyawan', render: function (r) { return esc(r.Nama) + '<small>NIK ' + esc(r.NIK) + ' · ' + esc(r.Jabatan) + '</small>'; } }, { k: 'Keperluan', label: 'Keperluan' }]; },
    detail: function (r) { return [['Karyawan', r.Nama], ['NIK', r.NIK], ['Jabatan', r.Jabatan], ['Tanggal', tglP(r.Tanggal)], ['Keperluan', r.Keperluan || '-']]; } },
  pengalaman: { judul: 'Surat Pengalaman Kerja', tombol: 'Buat Surat Pengalaman', form: formPengalaman, cari: ['Nomor', 'Nama', 'AlasanBerhenti'],
    kolom: function () { return [{ k: 'Nomor', label: 'Nomor', render: function (r) { return '<b>' + esc(r.Nomor) + '</b><small>' + tglP(r.Tanggal) + '</small>'; } }, { k: 'Nama', label: 'Karyawan', render: function (r) { return esc(r.Nama) + '<small>' + esc(r.Jabatan) + ' · ' + esc(r.Departemen) + '</small>'; } }, { k: 'MasaAkhir', label: 'Masa kerja', render: function (r) { return tglP(r.MasaMulai, 1) + ' – ' + (r.MasaAkhir ? tglP(r.MasaAkhir, 1) : 'sekarang') + '<small>' + esc(r.AlasanBerhenti) + '</small>'; } }]; },
    detail: function (r) { return [['Karyawan', r.Nama], ['Departemen', r.Departemen], ['Jabatan', r.Jabatan], ['Masa kerja', tglP(r.MasaMulai) + ' – ' + (r.MasaAkhir ? tglP(r.MasaAkhir) : 'sekarang')], ['Alasan berhenti', r.AlasanBerhenti || '-']]; } },
  phk: { judul: 'Surat Pemberhentian Kerja', tombol: 'Buat Surat Pemberhentian', form: formPHK, cari: ['Nomor', 'Nama', 'NomorPKWT'],
    kolom: function () { return [{ k: 'Nomor', label: 'Nomor', render: function (r) { return '<b>' + esc(r.Nomor) + '</b><small>' + tglP(r.Tanggal) + '</small>'; } }, { k: 'Nama', label: 'Karyawan', render: function (r) { return esc(r.Nama) + '<small>' + esc(r.Jabatan) + '</small>'; } }, { k: 'TanggalBerakhir', label: 'Berakhir', render: function (r) { return tglP(r.TanggalBerakhir, 1) + '<small>PKWT ' + esc(r.NomorPKWT || '-') + '</small>'; } }]; },
    detail: function (r) { return [['Karyawan', r.Nama], ['Jabatan', r.Jabatan], ['Nomor PKWT', r.NomorPKWT || '-'], ['Masa berlaku', tglP(r.MasaMulai) + ' – ' + tglP(r.MasaAkhir)], ['Berakhir pada', tglP(r.TanggalBerakhir)], ['Perihal', r.Perihal]]; } }
};
var KOP_FS = [
  { judul: 'Perusahaan' }, { k: 'NAMA_PERUSAHAAN', label: 'Nama perusahaan', ph: 'PT. Mega Corindo Asia' }, { k: 'KODE_PERUSAHAAN', label: 'Kode di nomor surat {kode}', ph: 'MCA' },
  { k: 'KOTA_PERUSAHAAN', label: 'Kota (tempat surat dibuat & POH bawaan)' }, { k: 'ALAMAT_PERUSAHAAN', label: 'Alamat perusahaan', type: 'textarea' },
  { judul: 'Direktur (PIHAK PERTAMA kontrak & penanda tangan offering letter)' }, { k: 'NAMA_DIREKTUR', label: 'Nama direktur' }, { k: 'JABATAN_DIREKTUR', label: 'Jabatan' }, { k: 'ALAMAT_DIREKTUR', label: 'Alamat direktur (tampil di kontrak)', type: 'textarea' },
  { judul: 'HRD (penanda tangan surat keterangan, pengalaman, pemberhentian)' }, { k: 'NAMA_PENANDATANGAN', label: 'Nama' }, { k: 'PENANDATANGAN', label: 'Jabatan', ph: 'HRD' },
  { judul: 'Isi kontrak' }, { k: 'JAM_KERJA_MINGGU', label: 'Jam kerja efektif per minggu', type: 'number' }, { k: 'HARI_KERJA_BULAN', label: 'Jumlah hari kerja per bulan', type: 'number' },
  { k: 'MASA_PEMBERITAHUAN', label: 'Pemberitahuan putus kerja (hari)', type: 'number' }, { k: 'KOMPENSASI_RESIGN', label: 'Kompensasi bila mengundurkan diri' },
  { k: 'PENYELESAIAN_DI', label: 'Tempat penyelesaian perselisihan' }, { k: 'TEMBUSAN_DEFAULT', label: 'Tembusan bawaan surat pemberhentian', type: 'textarea' },
  { k: 'KONTRAK_CADANGAN_MM', label: 'Ruang cadangan di bawah isi tiap halaman surat (mm)', type: 'number', min: 0, max: 60, ph: '6', bantuan: 'Bawaan 6. Naikkan bila isi kontrak tumpah ke halaman berikutnya; turunkan agar halaman lebih penuh. Klik Buat ulang PDF sesudahnya.' },
  { k: 'TTD_DIGITAL', label: 'Cetak cap & tanda tangan gambar di PDF', type: 'select', kosong: false, opsi: [{ v: 'ya', l: 'Ya — PDF langsung bertanda tangan' }, { v: 'tidak', l: 'Tidak — ditandatangani basah lalu diunggah' }] }
];
function htmlKop(v, g) {
  var kotak = function (k, label, ket) { return '<div class="card flat" style="text-align:center"><div class="kecil tebal">' + label + '</div><div style="height:90px;display:flex;align-items:center;justify-content:center;margin:8px 0;background:var(--surface-2);border-radius:10px">' + (g[k] ? '<img src="' + g[k] + '" alt="" style="max-height:80px;max-width:100%">' : '<span class="muted kecil">Belum diunggah</span>') + '</div><div class="muted kecil" style="min-height:32px">' + ket + '</div><div class="row" style="justify-content:center"><button class="btn sm o" data-g="' + k + '">' + ik('upload', 's') + ' Unggah</button>' + (g[k] ? '<button class="btn sm o" data-gh="' + k + '">Hapus</button>' : '') + '</div></div>'; };
  /* v1.5: kertas kop A4 (logo perusahaan tidak dipakai lagi); pratinjau mini = bagian atas + bawah pada kertas A4 */
  var ada = g.KOP_ATAS_ID || g.KOP_BAWAH_ID;
  var kertas = '<div class="card flat kop-kertas"><div class="kop-a4">' + (ada ? (g.KOP_ATAS_ID ? '<img src="' + g.KOP_ATAS_ID + '" alt="Kop bagian atas">' : '') + '<div class="kop-isi"><i></i><i></i><i></i><i></i><i></i></div>' + (g.KOP_BAWAH_ID ? '<img src="' + g.KOP_BAWAH_ID + '" alt="Kop bagian bawah">' : '') : '<span class="muted kecil">Belum diunggah</span>') + '</div>' +
    '<div><div class="tebal">Kertas kop surat (A4)</div><div class="muted kecil" style="margin:4px 0 10px">Unggah gambar kertas kop satu halaman A4 (JPG/PNG, mis. hasil ekspor dari Word/Canva). Bagian atas dan bawahnya dipasang di <b>setiap halaman semua surat</b>: PKWT/PKWTT, offering letter, keterangan kerja, pengalaman kerja, dan pemberhentian. Bagian tengah gambar harus kosong.</div>' +
    '<div class="row"><button class="btn sm p" data-g="KOP">' + ik('upload', 's') + (ada ? ' Ganti kertas kop' : ' Unggah kertas kop') + '</button>' + (ada ? '<button class="btn sm o" data-gh="KOP">Hapus</button>' : '') + '</div></div></div>';
  return '<div class="card"><div class="card-h"><h2>Kertas kop, cap & tanda tangan</h2><p>Gambar disimpan di Google Drive, bukan di kode aplikasi. Untuk cap dan tanda tangan, PNG berlatar transparan memberi hasil terbaik.</p></div>' + kertas +
    '<div class="g3 mt">' + kotak('CAP_ID', 'Cap / stempel', 'Ditumpuk dengan tanda tangan') + kotak('TTD_DIREKTUR_ID', 'Tanda tangan direktur', 'Kontrak & offering letter') + kotak('TTD_HRD_ID', 'Tanda tangan HRD', 'Keterangan, pengalaman, pemberhentian') + '</div></div>' +
    '<div class="card mt"><div id="fKop">' + Form.html(KOP_FS, v) + '</div><button class="btn p besar mt" data-kop>' + ik('ok') + ' Simpan setelan surat</button></div>';
}
Router.daftar('surat', {
  judul: 'Surat HR', kerangka: 'tabel',
  muat: function () { return [['surat.data', {}]]; },
  render: function (ctx) {
    var st = hst('surat', { tab: 'offering', q: '' }), butuh = [Q('surat.data', {})];
    if (st.tab === 'kop') butuh.push(Q('surat.gambar', {}));
    return Promise.all(butuh).then(function (x) {
      if (ctx.basi()) return;
      var d = x[0], J = JENIS_SURAT[st.tab];
      var tabs = [['offering', 'Offering Letter', d.offering.length], ['skk', 'Keterangan Kerja', d.skk.length], ['pengalaman', 'Pengalaman Kerja', d.pengalaman.length], ['phk', 'Pemberhentian', d.phk.length], ['kop', 'Kop & Penanda Tangan']];
      var belumKop = !d.gambarAda.KOP_ATAS_ID || !d.setelan.NAMA_DIREKTUR || d.setelan.NAMA_DIREKTUR === 'Direktur Utama';
      var tombol = J ? '<button class="btn p" data-baru>' + ik('plus', 's') + ' ' + J.tombol + '</button>' : '';
      var h = hdrM('Surat HR', { back: true, kanan: J ? '<button class="btn ik p" data-baru aria-label="Buat">' + ik('plus') + '</button>' : '' }) + hdrD('Surat HR', 'Offering letter, surat keterangan kerja, pengalaman kerja, dan pemberhentian — PDF otomatis + unggah versi bertanda tangan.', tombol);
      h += '<div class="seg" style="margin-bottom:16px;flex-wrap:wrap">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[2] != null ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div>';
      if (belumKop && st.tab !== 'kop') h += '<div class="card mb" style="background:var(--med-bg);color:var(--med)"><b>Kop surat belum lengkap</b><div class="kecil" style="margin:4px 0 8px">Unggah kertas kop, cap, dan tanda tangan, lalu isi nama direktur & HRD agar PDF sama seperti surat resmi perusahaan.</div><button class="btn sm p" data-tab="kop">Atur kop & penanda tangan</button></div>';
      if (J) h += '<div class="card"><div id="tblS"></div></div>';
      else h += htmlKop(Object.assign({}, d.setelan, st.draf || {}), x[1] || {});
      ctx.el.innerHTML = h;
      if (J) Tabel(ctx.el.querySelector('#tblS'), {
        baris: d[st.tab], state: st, cari: J.cari, phCari: 'Cari nomor atau nama…',
        kolom: J.kolom().concat([{ k: 'ttd', label: 'Dokumen', render: function (r) { return statusDok(r); } }, { k: 'aksi', label: 'Aksi', sort: false, r: true, render: function (r) { return tombolDok(st.tab, r); } }]),
        kartu: function (r) { return '<div class="top"><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.Nomor) + '</small></div></div><div class="kv"><span>Tanggal</span><span>' + tglP(r.Tanggal, 1) + '</span></div><div class="row mt">' + statusDok(r) + '</div>' + tombolDok(st.tab, r); },
        klik: function (r) { var l = lembarSurat(st.tab, r, J.judul, J.detail(r).map(function (z) { return '<div class="kv"><span class="k">' + esc(z[0]) + '</span><span class="v">' + esc(z[1] == null ? '-' : z[1]) + '</span></div>'; }).join(''), function () { l.tutup(); J.form(d, r); }); },
        kosong: '<b>Belum ada ' + J.judul.toLowerCase() + '</b><br><span class="kecil">Klik "' + J.tombol + '". Nomor surat dibuat otomatis.</span>'
      });
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(); });
      ctx.on('click', '[data-baru]', function () { J.form(d); });
      pasangTombolDok(ctx);
      if (!J) {
        var catat = function (e) { var t = e.target; if (!t.name || !t.closest('#fKop')) return; st.draf = st.draf || {}; st.draf[t.name] = t.value; };   // isian tidak hilang saat data disegarkan di latar
        ctx.on('input', '#fKop', catat); ctx.on('change', '#fKop', catat);
        ctx.on('click', '[data-kop]', function (e, b) { b.classList.add('sibuk'); Form.baca($('#fKop', ctx.el), KOP_FS).then(function (v) { return T('surat.setelan', { nilai: v }); }).then(function (r) { b.classList.remove('sibuk'); st.draf = null; toast(r.pesan, 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); });
        ctx.on('click', '[data-g]', function (e, b) {
          var k = b.getAttribute('data-g'), g = {};
          pilihBerkas('image/png,image/jpeg,image/webp').then(function (f) {
            if (!f) return; b.classList.add('sibuk');
            (k === 'KOP' ? pecahKertasKop(f).then(function (x) { g.KOP_ATAS_ID = x.atas; g.KOP_BAWAH_ID = x.bawah; }) : gambarKeDataUrl(f, 500).then(function (u) { g[k] = u; }))
              .then(function () { return T('surat.setelan', { gambar: g }, { batasMs: 120000 }); })
              .then(function () { toast('Gambar disimpan', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); gagal(er); });
          });
        });
        ctx.on('click', '[data-gh]', function (e, b) { var g = {}, k = b.getAttribute('data-gh'); if (k === 'KOP') { g.KOP_ATAS_ID = '__HAPUS__'; g.KOP_BAWAH_ID = '__HAPUS__'; } else g[k] = '__HAPUS__'; T('surat.setelan', { gambar: g }).then(function () { toast('Gambar dihapus', 'ok'); Router.muatUlang(); }, gagal); });
      }
    });
  }
});

/* ---------- Halaman Penomoran ---------- */
function formNomor(j, reset) {
  Form.buka({ judul: 'Atur Nomor — ' + j.label, nilai: { Format: j.format, Digit: j.digit, Reset: j.reset, Terakhir: j.terakhir }, fields: [
    { k: 'Format', label: 'Format nomor', wajib: true, penuh: true, bantuan: '{no} urutan · {rom} bulan Romawi · {yyyy}/{yy} tahun · {mm} bulan · {dd} tanggal · {kode} kode perusahaan' + (j.id === 'KONTRAK' ? ' · {jenis} PKWT/PKWTT · {p} -P1/-P2 perpanjangan' : '') },
    { k: 'Digit', label: 'Jumlah digit urutan', type: 'number', min: 1, max: 8 }, { k: 'Reset', label: 'Urutan diulang dari 1', type: 'select', kosong: false, opsi: reset.map(function (x) { return { v: x, l: x === 'Tahunan' ? 'Setiap tahun' : x === 'Bulanan' ? 'Setiap bulan' : 'Tidak pernah' }; }) },
    { k: 'Terakhir', label: 'Urutan terakhir yang sudah terpakai (periode ini)', type: 'number', min: 0, bantuan: 'Mis. surat terakhir di arsip bernomor 040 → isi 40, maka surat berikutnya 041.' }
  ], simpan: function (v) { v.id = j.id; return T('nomor.simpan', v); }, setelah: function (r) { toast('Disimpan. Nomor berikutnya: ' + r.berikut, 'ok'); Router.muatUlang(); } });
}
Router.daftar('nomor', {
  judul: 'Penomoran', kerangka: 'tabel',
  muat: function () { return [['nomor.data', {}]]; },
  render: function (ctx) {
    var st = hst('nomor', { tab: 'daftar', q: '', chip: '' });
    return Q('nomor.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var ganda = d.daftar.filter(function (x) { return x.ganda; }).length;
      var h = hdrM('Penomoran', { back: true }) + hdrD('Penomoran NIK & Surat', 'Satu tempat untuk mengetahui dan mengatur NIK karyawan serta nomor kontrak, offering letter, surat keterangan, pengalaman, dan pemberhentian.');
      h += '<div class="g3">' + d.jenis.map(function (j) { return '<div class="card"><div class="row nw between"><b>' + esc(j.label) + '</b><button class="btn ik sm o" data-atur="' + j.id + '" aria-label="Atur">' + ik('edit', 's') + '</button></div><div class="muted kecil" style="margin:4px 0 8px"><code>' + esc(j.format) + '</code></div><div class="muted kecil">Nomor berikutnya</div><div style="font-size:17px;font-weight:700;overflow-wrap:anywhere;margin-bottom:4px">' + esc(j.berikut) + '</div><div class="kv"><span class="k">Terakhir (' + esc(j.periode === 'semua' ? 'semua' : j.periode) + ')</span><span class="v">' + j.terakhir + '</span></div><div class="kv"><span class="k">Total terbit</span><span class="v">' + j.jumlah + '</span></div>' + (j.ket ? '<div class="muted kecil">' + esc(j.ket) + '</div>' : '') + '</div>'; }).join('') + '</div>';
      if (ganda) h += '<div class="card mt" style="background:var(--high-bg);color:var(--high)"><b>' + ganda + ' nomor ganda</b> ditemukan — saring "Nomor ganda" di bawah lalu perbaiki nomornya di dokumen terkait.</div>';
      h += '<div class="card mt"><div class="card-h"><h2>Daftar nomor terbit</h2></div><div id="tblN"></div></div>';
      ctx.el.innerHTML = h;
      Tabel(ctx.el.querySelector('#tblN'), {
        baris: d.daftar, state: st, cari: ['nomor', 'nama', 'ket', 'label'], phCari: 'Cari nomor, nama, atau keterangan…',
        chips: { opsi: d.jenis.map(function (j) { return j.label; }).concat(ganda ? ['Nomor ganda'] : []), cocok: function (r, c) { return c === 'Nomor ganda' ? r.ganda : r.label === c; } },
        kolom: [{ k: 'nomor', label: 'Nomor', render: function (r) { return '<b>' + esc(r.nomor) + '</b>' + (r.ganda ? ' ' + tag('Ganda', 'high') : ''); } }, { k: 'label', label: 'Jenis', render: function (r) { return tag(r.label, r.jenis === 'NIK' ? 'ungu' : 'abu'); } },
          { k: 'nama', label: 'Nama', render: function (r) { return esc(r.nama) + '<small>' + esc(r.ket) + '</small>'; } }, { k: 'tanggal', label: 'Tanggal', render: function (r) { return tglP(r.tanggal, 1); } }],
        kartu: function (r) { return '<div class="top"><div class="tx"><b>' + esc(r.nomor) + '</b><small>' + esc(r.label) + '</small></div>' + (r.ganda ? tag('Ganda', 'high') : '') + '</div><div class="kv"><span>' + esc(r.nama) + '</span><span>' + tglP(r.tanggal, 1) + '</span></div>'; },
        kosong: '<b>Belum ada nomor terbit</b>'
      });
      ctx.on('click', '[data-atur]', function (e, b) { formNomor(d.jenis.filter(function (j) { return j.id === b.getAttribute('data-atur'); })[0], d.reset); });
    });
  }
});
