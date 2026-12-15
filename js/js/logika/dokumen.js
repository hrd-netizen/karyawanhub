/* =====================================================================
 * KaryawanHub — TEMPLAT DOKUMEN PDF (kontrak, slip gaji, surat pengalaman kerja, laporan)
 * Templat berupa HTML murni; adaptor server mengubahnya menjadi PDF di Google Drive.
 * Ubah teks pasal/kalimat di sini sesuai kebijakan perusahaan.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];
CC.JOB = CC.JOB || {};

CC.cssDok = function () {
  return '<style>body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#1A1D2E;margin:0}' +
    '.kop{border-bottom:3px solid #5B5BF2;padding-bottom:8px;margin-bottom:16px}.kop b{font-size:15pt;color:#1A1D2E}.kop span{display:block;font-size:9pt;color:#555}' +
    'h1{font-size:13pt;text-align:center;margin:8px 0 2px;text-transform:uppercase}.no{text-align:center;font-size:10pt;margin-bottom:14px}' +
    'table{border-collapse:collapse;width:100%}td,th{padding:5px 6px;vertical-align:top;font-size:10pt}th{background:#E7E7FD;text-align:left}.g td,.g th{border:1px solid #ccc}' +
    '.r{text-align:right}.tot td{font-weight:bold;border-top:2px solid #1A1D2E;font-size:11pt}.muted{color:#666;font-size:9pt}.ttd{margin-top:28px;width:100%}.ttd td{text-align:center;width:50%}' +
    'p{margin:6px 0;line-height:1.45;text-align:justify}.pasal{font-weight:bold;margin-top:10px}</style>';
};
CC.kop = function () {
  return '<div class="kop"><b>' + CC.esc(CC.set('NAMA_PERUSAHAAN')) + '</b><span>' + CC.esc(CC.set('ALAMAT_PERUSAHAAN')) + '</span></div>';
};
CC.ttd = function (kiri, kanan) {
  var kota = CC.esc(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(CC.tgl());
  return '<table class="ttd"><tr><td>' + (kiri ? CC.esc(kiri.jabatan) : '') + '</td><td>' + kota + '<br>' + CC.esc(kanan.jabatan) + '</td></tr>' +
    '<tr><td style="height:60px"></td><td></td></tr><tr><td>' + (kiri ? '<b><u>' + CC.esc(kiri.nama) + '</u></b>' : '') + '</td><td><b><u>' + CC.esc(kanan.nama) + '</u></b></td></tr></table>';
};
CC.dok = function (isi) { return '<html><head><meta charset="utf-8">' + CC.cssDok() + '</head><body>' + CC.kop() + isi + '</body></html>'; };

CC.htmlKontrak = function (kt, k) {
  var pihak1 = { nama: CC.set('NAMA_PENANDATANGAN'), jabatan: CC.set('PENANDATANGAN') };
  var pkwtt = kt.Jenis === 'PKWTT';
  return CC.dok('<h1>Perjanjian Kerja ' + (pkwtt ? 'Waktu Tidak Tertentu' : 'Waktu Tertentu') + '</h1><div class="no">Nomor: ' + CC.esc(kt.Nomor) + '</div>' +
    '<p>Pada hari ini, ' + CC.tglPanjang(kt.Dibuat || CC.tgl()) + ', yang bertanda tangan di bawah ini:</p>' +
    '<table><tr><td style="width:30%">1. Nama</td><td>: ' + CC.esc(pihak1.nama) + '</td></tr><tr><td>&nbsp;&nbsp;&nbsp;Jabatan</td><td>: ' + CC.esc(pihak1.jabatan) + ', mewakili ' + CC.esc(CC.set('NAMA_PERUSAHAAN')) + ' (PIHAK PERTAMA)</td></tr>' +
    '<tr><td>2. Nama</td><td>: ' + CC.esc(k.Nama) + '</td></tr><tr><td>&nbsp;&nbsp;&nbsp;NIK</td><td>: ' + CC.esc(k.NIK) + '</td></tr><tr><td>&nbsp;&nbsp;&nbsp;Alamat</td><td>: ' + CC.esc(k.Alamat || '-') + ' (PIHAK KEDUA)</td></tr></table>' +
    '<p>Kedua pihak sepakat mengikatkan diri dalam perjanjian kerja dengan ketentuan sebagai berikut:</p>' +
    '<p class="pasal">Pasal 1 — Jabatan dan Penempatan</p><p>PIHAK KEDUA dipekerjakan sebagai <b>' + CC.esc(k.Jabatan) + '</b> pada divisi ' + CC.esc(k.Divisi) + ', dan bersedia ditempatkan di lokasi proyek maupun standby sesuai penugasan PIHAK PERTAMA.</p>' +
    '<p class="pasal">Pasal 2 — Jangka Waktu</p><p>' + (pkwtt ? 'Perjanjian ini berlaku sejak ' + CC.tglPanjang(kt.TanggalMulai) + ' untuk waktu tidak tertentu.' : 'Perjanjian ini berlaku sejak ' + CC.tglPanjang(kt.TanggalMulai) + ' sampai dengan ' + CC.tglPanjang(kt.TanggalAkhir) + '.') + '</p>' +
    '<p class="pasal">Pasal 3 — Upah dan Fasilitas</p><p>PIHAK KEDUA menerima upah bulanan sesuai status penempatan: <b>gaji proyek ' + CC.rupiah(kt.GajiProyek || kt.GajiPokok) + '</b> dan <b>gaji standby ' + CC.rupiah(kt.GajiStandby || kt.GajiPokok) + '</b> per bulan, dibayar harian sebesar gaji bulanan dibagi 30 (Februari dibagi jumlah hari Februari) untuk setiap hari kalender sesuai status penempatan pada hari tersebut. Uang makan, tunjangan, dan lembur diberikan sesuai kebijakan perusahaan, dikurangi potongan yang berlaku.</p>' +
    '<p class="pasal">Pasal 4 — Waktu Kerja dan Absensi</p><p>PIHAK KEDUA wajib mematuhi jam kerja lokasi penempatan dan melakukan absensi melalui aplikasi KaryawanHub (selfie dan lokasi GPS) sesuai ketentuan.</p>' +
    '<p class="pasal">Pasal 5 — Berakhirnya Perjanjian</p><p>Perjanjian berakhir sesuai jangka waktu, atas kesepakatan bersama, atau karena pengunduran diri dengan pemberitahuan tertulis paling lambat 30 hari sebelumnya.</p>' +
    '<p class="pasal">Pasal 6 — Penutup</p><p>Hal-hal yang belum diatur mengikuti Peraturan Perusahaan dan peraturan perundang-undangan ketenagakerjaan yang berlaku.</p>' +
    CC.ttd({ nama: k.Nama, jabatan: 'PIHAK KEDUA' }, { nama: pihak1.nama, jabatan: 'PIHAK PERTAMA' }));
};

CC.htmlSlip = function (s) {
  var r = s.rincian || {}, baris = function (a, b, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + a + '</td><td class="r">' + b + '</td></tr>'; };
  var tg = r.tarifGaji || {}, pb = s.Pembagi || 30, pend = '';
  if (s.HariProyek) pend += baris('Gaji proyek<br><span class="muted">' + s.HariProyek + ' hari × ' + CC.rupiah(tg.proyek) + ' ÷ ' + pb + '</span>', CC.rupiah(s.GajiProyek));
  if (s.HariStandby) pend += baris('Gaji standby<br><span class="muted">' + s.HariStandby + ' hari × ' + CC.rupiah(tg.standby) + ' ÷ ' + pb + '</span>', CC.rupiah(s.GajiStandby));
  if (!s.HariProyek && !s.HariStandby) pend += baris('Gaji', CC.rupiah(s.GajiPokok));
  (r.tunjangan || []).forEach(function (t) { pend += baris(CC.esc(t.nama) + (t.basis !== 'Bulanan' && t.basis !== 'Sekali' ? '<br><span class="muted">' + t.qty + ' hari × ' + CC.rupiah(t.nominal) + '</span>' : ''), CC.rupiah(t.total)); });
  (r.lokasi || []).forEach(function (l) { pend += baris('Uang makan ' + l.status.toLowerCase() + ' — ' + CC.esc(l.lokasi) + '<br><span class="muted">' + l.hari + ' hari × ' + (l.tarif === 'campuran' ? 'tarif campuran' : CC.rupiah(l.tarif)) + '</span>', CC.rupiah(l.total)); });
  if (s.Lembur) pend += baris('Upah lembur <span class="muted">(' + s.JamLembur + ' jam)</span>', CC.rupiah(s.Lembur));
  var pot = '';
  if (s.PotTerlambat) pot += baris('Terlambat <span class="muted">(' + s.MenitTerlambat + ' menit)</span>', '-' + CC.rupiah(s.PotTerlambat));
  if (s.Kasbon) pot += baris('Kasbon', '-' + CC.rupiah(s.Kasbon));
  if (s.PotLain) pot += baris('Potongan lain', '-' + CC.rupiah(s.PotLain));
  if (s.Pajak) pot += baris('Pajak', '-' + CC.rupiah(s.Pajak));
  if (s.Iuran) pot += baris('Iuran (BPJS)', '-' + CC.rupiah(s.Iuran));
  var hr = (r.harian || []).map(function (h) { return '<tr><td>' + h[0] + '</td><td>' + CC.esc(h[1]) + '</td><td>' + CC.esc(h[2]) + '</td><td class="r">' + (h[3] ? CC.rupiah(h[3]) : '-') + '</td><td class="r">' + (h[4] ? CC.rupiah(h[4]) : '-') + '</td><td>' + CC.esc(h[5]) + '</td></tr>'; }).join('');
  return CC.dok('<h1>Slip Gaji</h1><div class="no">Periode ' + CC.namaPeriode(s.PeriodeID) + (s.Revisi ? ' · Revisi ' + s.Revisi : '') + '</div>' +
    '<table style="margin-bottom:10px"><tr><td style="width:20%">Nama</td><td>: <b>' + CC.esc(s.Nama) + '</b></td><td style="width:20%">NIK</td><td>: ' + CC.esc(s.NIK || '-') + '</td></tr>' +
    '<tr><td>Jabatan</td><td>: ' + CC.esc(s.Jabatan) + '</td><td>Divisi</td><td>: ' + CC.esc(s.Divisi) + '</td></tr>' +
    '<tr><td>Hari proyek</td><td>: ' + s.HariProyek + ' hari</td><td>Hari standby</td><td>: ' + s.HariStandby + ' hari</td></tr>' +
    '<tr><td>Hari dibayar</td><td>: ' + s.HariDibayar + ' hari (pembagi ' + pb + ')</td><td>Alfa</td><td>: ' + s.HariAlfa + ' hari (tidak dibayar)</td></tr></table>' +
    '<table class="g"><tr><th>Pendapatan</th><th class="r">Jumlah</th></tr>' + pend + '</table><br>' +
    (pot ? '<table class="g"><tr><th>Potongan</th><th class="r">Jumlah</th></tr>' + pot + '</table><br>' : '') +
    '<table>' + baris('TOTAL DITERIMA', CC.rupiah(s.Total), 'tot') + '</table>' +
    (hr ? '<h1 style="font-size:11pt;text-align:left;margin-top:18px">Rincian per hari</h1><table class="g" style="font-size:9pt"><tr><th>Tgl</th><th>Status</th><th>Lokasi</th><th class="r">Gaji harian</th><th class="r">Uang makan</th><th>Keterangan</th></tr>' + hr + '</table>' : '') +
    '<p class="muted">Dokumen ini dibuat otomatis oleh sistem KaryawanHub dan sah tanpa tanda tangan basah.</p>');
};

CC.htmlSurat = function (sp, k) {
  var ttd = { nama: CC.set('NAMA_PENANDATANGAN'), jabatan: CC.set('PENANDATANGAN') };
  return CC.dok('<h1>Surat Pengalaman Kerja</h1><div class="no">Nomor: ' + CC.esc(sp.Nomor) + '</div>' +
    '<p>Yang bertanda tangan di bawah ini, ' + CC.esc(ttd.nama) + ' selaku ' + CC.esc(ttd.jabatan) + ' ' + CC.esc(CC.set('NAMA_PERUSAHAAN')) + ', menerangkan bahwa:</p>' +
    '<table style="margin:10px 0 10px 24px;width:auto"><tr><td style="width:140px">Nama</td><td>: <b>' + CC.esc(sp.Nama) + '</b></td></tr><tr><td>NIK</td><td>: ' + CC.esc(k ? k.NIK : '-') + '</td></tr>' +
    '<tr><td>Jabatan</td><td>: ' + CC.esc(sp.Jabatan) + '</td></tr><tr><td>Periode kerja</td><td>: ' + CC.esc(sp.PeriodeKerja) + '</td></tr></table>' +
    '<p>adalah benar pernah bekerja di perusahaan kami pada periode tersebut di atas. Selama bekerja, yang bersangkutan telah menunjukkan dedikasi dan tanggung jawab yang baik terhadap pekerjaannya.</p>' +
    '<p>Kami mengucapkan terima kasih atas kontribusi yang telah diberikan dan berharap kesuksesan untuk karier selanjutnya.</p>' +
    '<p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>' + CC.ttd(null, ttd));
};

CC.htmlLaporan = function (judul, sub, kolom, baris) {
  var th = kolom.map(function (c) { return '<th>' + CC.esc(c.label) + '</th>'; }).join('');
  var tr = baris.slice(0, 2000).map(function (b) { return '<tr>' + kolom.map(function (c) { var v = b[c.k]; return '<td' + (c.uang || c.angka ? ' class="r"' : '') + '>' + CC.esc(c.uang ? CC.rupiah(v) : v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('');
  return CC.dok('<h1>' + CC.esc(judul) + '</h1><div class="no">' + CC.esc(sub || '') + ' · dicetak ' + CC.waktu().slice(0, 16) + '</div><table class="g"><tr>' + th + '</tr>' + tr + '</table>');
};

/* ---------- Tugas latar pembuat PDF: siapkan() tanpa kunci, selesai() di dalam kunci ---------- */
CC.JOB.PDF_KONTRAK = {
  siapkan: function (t) {
    var db = CC.env.db, kt = db.get('Kontrak', t.RefID); if (!kt) return null;
    var k = db.get('Karyawan', kt.KaryawanID) || {};
    return { html: CC.htmlKontrak(kt, k), nama: 'Kontrak_' + String(kt.Nomor).replace(/\//g, '-') + '_' + String(k.Nama).replace(/\s+/g, '_') + '.pdf', folder: 'Kontrak' };
  },
  selesai: function (t, fileId) {
    var db = CC.env.db, kt = db.get('Kontrak', t.RefID); db.update('Kontrak', kt.id, { FileID: fileId });
    var p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    var k = db.get('Karyawan', kt.KaryawanID);
    if (p.kirimEmail) CC.notif('KONTRAK_TERBIT', [CC.penerimaKaryawan(k)], { nomor: kt.Nomor, mulai: CC.tglPanjang(kt.TanggalMulai), akhir: kt.TanggalAkhir ? CC.tglPanjang(kt.TanggalAkhir) : 'tidak tertentu' }, kt.id, fileId);
    return { tabel: 'Kontrak', id: kt.id, kolom: 'FileID' };
  }
};
CC.JOB.PDF_SLIP = {
  siapkan: function (t) {
    var s = CC.cariSlip(t.RefID); if (!s) return null;
    var p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    if (s.FileID && !p.buatUlang) return { pakaiFile: s.FileID };
    var r = CC.barisSlip(s);
    return { html: CC.htmlSlip(r), nama: 'Slip_' + s.PeriodeID + '_' + String(s.Nama).replace(/\s+/g, '_') + '.pdf', folder: 'Slip_Gaji/' + s.PeriodeID };
  },
  selesai: function (t, fileId) {
    var s = CC.cariSlip(t.RefID), p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    CC.env.db.update('Slip_Gaji', s.id, { FileID: fileId, Terkirim: !!p.kirim || s.Terkirim === true });
    if (p.kirim) CC.notif('SLIP_TERBIT', [CC.penerimaKaryawan(CC.env.db.get('Karyawan', s.KaryawanID))], { periode: CC.namaPeriode(s.PeriodeID), total: CC.rupiah(s.Total) }, s.id, fileId);
    return { tabel: 'Slip_Gaji', id: s.id, kolom: 'FileID' };
  }
};
CC.JOB.PDF_SURAT = {
  siapkan: function (t) {
    var db = CC.env.db, sp = db.get('Surat_Pengalaman_Kerja', t.RefID); if (!sp) return null;
    return { html: CC.htmlSurat(sp, db.get('Karyawan', sp.KaryawanID)), nama: 'Surat_Pengalaman_Kerja_' + String(sp.Nama).replace(/\s+/g, '_') + '.pdf', folder: 'Surat_Pengalaman_Kerja' };
  },
  selesai: function (t, fileId) {
    var db = CC.env.db, sp = db.get('Surat_Pengalaman_Kerja', t.RefID); db.update('Surat_Pengalaman_Kerja', sp.id, { FileID: fileId });
    var p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    var r = p.resignId ? db.get('Resign', p.resignId) : null;
    CC.notif('RESIGN_DISETUJUI', [CC.penerimaKaryawan(db.get('Karyawan', sp.KaryawanID))], { efektif: r ? CC.tglPanjang(r.TanggalEfektif) : '' }, sp.id, fileId);
    return { tabel: 'Surat_Pengalaman_Kerja', id: sp.id, kolom: 'FileID' };
  }
};

/* ---------- Unduh dokumen (dengan pemeriksaan hak akses) ---------- */
CC.A['dok.unduh'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var db = CC.env.db, u = ctx.u, fileId = '', nama = 'dokumen.pdf', jenisTugas = '', refId = p.id;
    if (p.jenis === 'slip') {
      var s = CC.cariSlip(p.id); if (!s) throw CC.galat('NOT_FOUND', 'Slip tidak ditemukan.');
      if (u.peran !== 'admin' && (s.KaryawanID !== u.kid || !CC.periodeTerkunci(s.PeriodeID))) throw CC.galat('FORBIDDEN', 'Slip tidak tersedia.');
      fileId = s.FileID; nama = 'Slip_' + s.PeriodeID + '_' + s.Nama + '.pdf'; jenisTugas = 'PDF_SLIP';
      if (!fileId && !CC.periodeTerkunci(s.PeriodeID)) return { html: CC.htmlSlip(CC.barisSlip(s)), nama: nama, pratinjau: true };   // draf: pratinjau tanpa berkas
    } else if (p.jenis === 'kontrak') {
      var kt = db.get('Kontrak', p.id); if (!kt) throw CC.galat('NOT_FOUND', 'Kontrak tidak ditemukan.');
      if (u.peran !== 'admin' && kt.KaryawanID !== u.kid) throw CC.galat('FORBIDDEN', 'Kontrak tidak tersedia.');
      fileId = kt.FileID; nama = 'Kontrak_' + kt.Nomor + '.pdf'; jenisTugas = 'PDF_KONTRAK';
    } else if (p.jenis === 'surat') {
      var sp = db.get('Surat_Pengalaman_Kerja', p.id); if (!sp) throw CC.galat('NOT_FOUND', 'Surat tidak ditemukan.');
      if (u.peran !== 'admin' && sp.KaryawanID !== u.kid) throw CC.galat('FORBIDDEN', 'Surat tidak tersedia.');
      fileId = sp.FileID; nama = 'Surat_Pengalaman_Kerja_' + sp.Nama + '.pdf'; jenisTugas = 'PDF_SURAT';
      if (fileId) { var rw = []; try { rw = JSON.parse(sp.RiwayatUnduh || '[]'); } catch (e) { } rw.push({ oleh: u.nama, waktu: CC.waktu().slice(0, 16) }); db.update('Surat_Pengalaman_Kerja', sp.id, { RiwayatUnduh: JSON.stringify(rw.slice(-50)) }); }
    } else throw CC.galat('VALIDATION', 'Jenis dokumen tidak dikenal.');
    if (!fileId) {
      var antri = db.all('Antrian_Tugas').some(function (t) { return t.RefID === refId && t.Jenis === jenisTugas && (t.Status === 'Antri' || t.Status === 'Proses'); });
      if (!antri) CC.tugas(jenisTugas, refId, { buatUlang: true });
      else CC.env.antreanBaru();
      throw CC.galat('NOT_READY', 'Dokumen sedang dibuat. Coba lagi dalam beberapa detik.');
    }
    var f = CC.env.bacaFile(fileId);
    return { nama: nama.replace(/[^\w.\- ]/g, '_'), mime: 'application/pdf', data: f.data, html: f.html || '' };
  }
});

CC.A['laporan.pdf'] = ({
  roles: ['admin', 'atasan', 'manajemen'],
  fn: function (ctx, p) {
    var kolom = (p.kolom || []).slice(0, 14), baris = (p.baris || []).slice(0, 2000);
    var html = CC.htmlLaporan(CC.teks(p.judul, 120) || 'Laporan', CC.teks(p.sub, 200), kolom, baris);
    return CC.env.pdfLangsung(html, (CC.teks(p.judul, 60) || 'Laporan').replace(/[^\w\- ]/g, '_') + '.pdf');
  }
});
