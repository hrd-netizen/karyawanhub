/* =====================================================================
 * KaryawanHub — DOKUMEN KARYAWAN & BPJS (v1.4)
 * - Dokumen_Karyawan: kumpulan lampiran per karyawan (KTP, KK, NPWP, ijazah, CV, sertifikat, …).
 *   Berkas disimpan privat di Drive "Dokumen_Karyawan/<NIK_Nama>", salinan ≤5 MB ikut ke kolom Berkas Airtable.
 * - BPJS: nomor BPJS Kesehatan & Ketenagakerjaan + foto/scan kartu (disimpan sebagai Dokumen_Karyawan).
 * - Hanya Admin HRD yang mengunggah/mengubah; karyawan dapat melihat & mengunduh miliknya sendiri.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.JENIS_DOK = ['KTP', 'Kartu Keluarga', 'NPWP', 'Ijazah', 'Transkrip Nilai', 'CV / Daftar Riwayat Hidup', 'Sertifikat / Pelatihan', 'SKCK', 'Surat Keterangan Sehat', 'Pas Foto', 'Buku Rekening', 'Surat Lamaran', 'Kartu BPJS Kesehatan', 'Kartu BPJS Ketenagakerjaan', 'Lainnya'];
CC.KARTU_BPJS = { kes: 'Kartu BPJS Kesehatan', tk: 'Kartu BPJS Ketenagakerjaan' };
CC.POLA_DOK = /^data:(application\/pdf|image\/png|image\/jpeg|image\/webp);base64,/;
CC.BATAS_DOK = 8e6;   // ≈ 6 MB berkas asli (data URL base64)

/* ---------- Dokumen karyawan ---------- */
CC.barisDok = function (d) { return { id: d.id, KaryawanID: d.KaryawanID, Jenis: d.Jenis, Nama: d.Nama, Mime: d.Mime || '', Ukuran: CC.angka(d.Ukuran), Catatan: d.Catatan || '', Diunggah: d.Diunggah || '', Oleh: d.Oleh || '' }; };
CC.dokumenKaryawan = function (kid) {
  return CC.env.db.all('Dokumen_Karyawan').filter(function (d) { return d.KaryawanID === kid; }).map(CC.barisDok)
    .sort(function (a, b) { var ia = CC.JENIS_DOK.indexOf(a.Jenis), ib = CC.JENIS_DOK.indexOf(b.Jenis); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || String(b.Diunggah).localeCompare(String(a.Diunggah)); });
};
CC.simpanDokumen = function (ctx, kid, jenis, nama, data, catatan) {
  var db = CC.env.db, k = db.get('Karyawan', kid); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' });
  var m = String(data || '').match(CC.POLA_DOK); if (!m) throw CC.galat('VALIDATION', 'Pilih berkas PDF, JPG, atau PNG.', { data: 'PDF / JPG / PNG' });
  if (String(data).length > CC.BATAS_DOK) throw CC.galat('VALIDATION', 'Berkas maksimal 6 MB. Perkecil atau scan ulang dengan resolusi lebih rendah.', { data: 'Maks. 6 MB' });
  jenis = CC.JENIS_DOK.indexOf(jenis) > -1 ? jenis : 'Lainnya';
  var ukuran = Math.round((String(data).length - m[0].length) * 3 / 4);
  var folder = 'Dokumen_Karyawan/' + CC.namaBerkas((k.NIK ? k.NIK + '_' : '') + k.Nama);
  var fileId = CC.env.simpanBerkas(data, CC.namaBerkas(jenis + '_' + k.Nama + '_' + CC.tgl()), folder);
  var d = { id: CC.id('DOK'), KaryawanID: kid, Jenis: jenis, Nama: CC.teks(nama, 120) || jenis, FileID: fileId, Mime: m[1], Ukuran: ukuran, Catatan: CC.teks(catatan, 300), Diunggah: CC.waktu(), Oleh: ctx && ctx.u ? ctx.u.nama : 'sistem' };
  db.insert('Dokumen_Karyawan', [d]);
  if (ukuran <= 4.9e6) CC.tugas('LAMPIRAN', d.id, { tabel: 'Dokumen_Karyawan', fileId: fileId });   // salinan ke kolom Berkas Airtable
  return d;
};
CC.bolehDok = function (u, kid) { return u.peran === 'admin' || (u.kid && u.kid === kid); };

CC.A['dokkar.list'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var kid = p.KaryawanID || ctx.u.kid; if (!CC.bolehDok(ctx.u, kid)) throw CC.galat('FORBIDDEN', 'Dokumen karyawan ini di luar akses Anda.');
    return { rows: CC.dokumenKaryawan(kid), jenis: CC.JENIS_DOK };
  }
});
CC.A['dokkar.unggah'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Jenis', 'data']);
    var d = CC.simpanDokumen(ctx, p.KaryawanID, p.Jenis, p.Nama, p.data, p.Catatan);
    if (CC.KARTU_BPJS.kes === d.Jenis || CC.KARTU_BPJS.tk === d.Jenis) CC.tautKartuBpjs(p.KaryawanID, d.Jenis === CC.KARTU_BPJS.kes ? 'kes' : 'tk', d.id);
    CC.audit(ctx, 'unggah_dokumen', 'Dokumen_Karyawan', d.id, { karyawan: p.KaryawanID, jenis: d.Jenis, nama: d.Nama, ukuran: d.Ukuran });
    return { id: d.id, pesan: d.Jenis + ' tersimpan.' };
  }
});
CC.A['dokkar.ubah'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, d = db.get('Dokumen_Karyawan', p.id); if (!d) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.');
    var u = { Jenis: CC.JENIS_DOK.indexOf(p.Jenis) > -1 ? p.Jenis : d.Jenis, Nama: CC.teks(p.Nama, 120) || d.Nama, Catatan: CC.teks(p.Catatan, 300) };
    db.update('Dokumen_Karyawan', d.id, u); CC.audit(ctx, 'ubah_dokumen', 'Dokumen_Karyawan', d.id, u); return { ok: true };
  }
});
CC.A['dokkar.unduh'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var d = CC.env.db.get('Dokumen_Karyawan', p.id); if (!d) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.');
    if (!CC.bolehDok(ctx.u, d.KaryawanID)) throw CC.galat('FORBIDDEN', 'Dokumen ini di luar akses Anda.');
    var f = CC.env.bacaFile(d.FileID), ext = /pdf/.test(d.Mime) ? 'pdf' : /png/.test(d.Mime) ? 'png' : /webp/.test(d.Mime) ? 'webp' : 'jpg';
    return { nama: CC.namaBerkas(d.Jenis + '_' + d.Nama) + '.' + ext, mime: d.Mime || 'application/octet-stream', data: f.data, html: f.html || '' };
  }
});
CC.A['dokkar.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, d = db.get('Dokumen_Karyawan', p.id); if (!d) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.');
    db.all('BPJS').forEach(function (b) {
      if (b.KartuKesID === d.id) db.update('BPJS', b.id, { KartuKesID: '' });
      if (b.KartuTKID === d.id) db.update('BPJS', b.id, { KartuTKID: '' });
    });
    db.remove('Dokumen_Karyawan', d.id);
    CC.audit(ctx, 'hapus_dokumen', 'Dokumen_Karyawan', d.id, { karyawan: d.KaryawanID, jenis: d.Jenis, nama: d.Nama, fileId: d.FileID });
    return { ok: true, pesan: 'Dokumen dihapus dari daftar (berkas di Google Drive tetap tersimpan sebagai arsip).' };
  }
});

/* ---------- BPJS ---------- */
CC.idBpjs = function (kid) { return 'BPJS-' + kid; };
CC.bpjsKaryawan = function (kid) {
  var b = CC.env.db.get('BPJS', CC.idBpjs(kid)) || {};
  return { NoBPJSKes: b.NoBPJSKes || '', NoBPJSTK: b.NoBPJSTK || '', KartuKesID: b.KartuKesID || '', KartuTKID: b.KartuTKID || '', Catatan: b.Catatan || '', Diubah: b.Diubah || '' };
};
CC.tautKartuBpjs = function (kid, sisi, dokId) {
  var db = CC.env.db, id = CC.idBpjs(kid), kol = sisi === 'kes' ? 'KartuKesID' : 'KartuTKID', patch = {}; patch[kol] = dokId; patch.Diubah = CC.waktu();
  if (db.get('BPJS', id)) db.update('BPJS', id, patch);
  else db.insert('BPJS', [Object.assign({ id: id, KaryawanID: kid, NoBPJSKes: '', NoBPJSTK: '', KartuKesID: '', KartuTKID: '', Catatan: '' }, patch)]);
};
CC.nomorBpjs = function (v) { return String(v || '').replace(/[\s.\-]/g, ''); };

CC.A['bpjs.list'] = ({
  roles: ['admin'],
  fn: function () {
    var db = CC.env.db, peta = {};
    db.all('BPJS').forEach(function (b) { peta[b.KaryawanID] = b; });
    var rows = db.all('Karyawan').map(function (k) {
      var b = peta[k.id] || {};
      return { KaryawanID: k.id, NIK: k.NIK || '', Nama: k.Nama, Jabatan: k.Jabatan || '', Divisi: k.Divisi || '', Aktif: k.Aktif !== false,
        NoBPJSKes: b.NoBPJSKes || '', NoBPJSTK: b.NoBPJSTK || '', KartuKesID: b.KartuKesID || '', KartuTKID: b.KartuTKID || '', Catatan: b.Catatan || '', Diubah: b.Diubah || '' };
    }).sort(function (a, b) { return (b.Aktif - a.Aktif) || String(a.Nama).localeCompare(String(b.Nama)); });
    rows.forEach(function (r) { r.lengkap = !!(r.NoBPJSKes && r.NoBPJSTK && r.KartuKesID && r.KartuTKID); r.status = r.lengkap ? 'Lengkap' : (r.NoBPJSKes || r.NoBPJSTK ? 'Belum lengkap' : 'Belum diisi'); });
    var aktif = rows.filter(function (r) { return r.Aktif; });
    return { rows: rows, stat: { total: aktif.length, kes: aktif.filter(function (r) { return r.NoBPJSKes; }).length, tk: aktif.filter(function (r) { return r.NoBPJSTK; }).length,
      kartuKurang: aktif.filter(function (r) { return (r.NoBPJSKes && !r.KartuKesID) || (r.NoBPJSTK && !r.KartuTKID); }).length, lengkap: aktif.filter(function (r) { return r.lengkap; }).length } };
  }
});
CC.A['bpjs.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID']);
    var db = CC.env.db, k = db.get('Karyawan', p.KaryawanID); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' });
    var kes = CC.nomorBpjs(p.NoBPJSKes), tk = CC.nomorBpjs(p.NoBPJSTK), f = {};
    if (kes && !/^\d{8,20}$/.test(kes)) f.NoBPJSKes = 'Hanya angka (umumnya 13 digit)';
    if (tk && !/^\d{8,20}$/.test(tk)) f.NoBPJSTK = 'Hanya angka (umumnya 11 digit)';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa nomor BPJS.', f);
    db.all('BPJS').forEach(function (b) {
      if (b.KaryawanID === k.id) return;
      var nm = (db.get('Karyawan', b.KaryawanID) || {}).Nama || b.KaryawanID;
      if (kes && b.NoBPJSKes === kes) throw CC.galat('CONFLICT', 'No. BPJS Kesehatan sudah dipakai ' + nm + '.', { NoBPJSKes: 'Sudah dipakai' });
      if (tk && b.NoBPJSTK === tk) throw CC.galat('CONFLICT', 'No. BPJS Ketenagakerjaan sudah dipakai ' + nm + '.', { NoBPJSTK: 'Sudah dipakai' });
    });
    var id = CC.idBpjs(k.id), lama = db.get('BPJS', id), d = { NoBPJSKes: kes, NoBPJSTK: tk, Catatan: CC.teks(p.Catatan, 300), Diubah: CC.waktu() };
    if (p.kartuKes) d.KartuKesID = CC.simpanDokumen(ctx, k.id, CC.KARTU_BPJS.kes, 'Kartu BPJS Kesehatan', p.kartuKes).id;
    if (p.kartuTK) d.KartuTKID = CC.simpanDokumen(ctx, k.id, CC.KARTU_BPJS.tk, 'Kartu BPJS Ketenagakerjaan', p.kartuTK).id;
    if (p.lepasKartuKes) d.KartuKesID = '';
    if (p.lepasKartuTK) d.KartuTKID = '';
    if (lama) db.update('BPJS', id, d); else db.insert('BPJS', [Object.assign({ id: id, KaryawanID: k.id, KartuKesID: '', KartuTKID: '' }, d)]);
    CC.audit(ctx, 'simpan_bpjs', 'BPJS', id, { karyawan: k.id, kartuKes: !!p.kartuKes, kartuTK: !!p.kartuTK });
    return { id: id, pesan: 'Data BPJS ' + k.Nama + ' disimpan.' };
  }
});
