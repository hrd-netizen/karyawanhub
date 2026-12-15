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

/* Slip 1 halaman A4: pendapatan | potongan berdampingan, baris bernilai 0 disembunyikan, tiap potongan berketerangan,
 * rincian harian dipadatkan menjadi dua kolom berdampingan. Hanya tabel (konverter HTML→PDF Google tidak mendukung flex/grid). */
CC.htmlSlip = function (s) {
  var r = s.rincian || {}, tg = r.tarifGaji || {}, pb = s.Pembagi || 30, E = CC.esc, Rp = CC.rupiah;
  var item = function (nama, ket, nom, min) { return '<tr><td>' + nama + (ket ? '<div class="muted">' + ket + '</div>' : '') + '</td><td class="r nw">' + (min ? '−' : '') + Rp(nom) + '</td></tr>'; };
  var pend = '', pot = '';
  if (s.HariProyek && CC.angka(s.GajiProyek)) pend += item('Gaji proyek', s.HariProyek + ' hari × ' + Rp(tg.proyek) + ' ÷ ' + pb, s.GajiProyek);
  if (s.HariStandby && CC.angka(s.GajiStandby)) pend += item('Gaji standby', s.HariStandby + ' hari × ' + Rp(tg.standby) + ' ÷ ' + pb, s.GajiStandby);
  if (!s.HariProyek && !s.HariStandby && CC.angka(s.GajiPokok)) pend += item('Gaji', '', s.GajiPokok);
  (r.tunjangan || []).forEach(function (t) { if (!CC.angka(t.total)) return; pend += item(E(t.nama), t.basis !== 'Bulanan' && t.basis !== 'Sekali' ? t.qty + ' hari × ' + Rp(t.nominal) : '', t.total); });
  (r.lokasi || []).forEach(function (l) { if (!CC.angka(l.total)) return; pend += item('Uang makan ' + E(String(l.status).toLowerCase()), E(l.lokasi) + ' · ' + l.hari + ' hari × ' + (l.tarif === 'campuran' ? 'tarif campuran' : Rp(l.tarif)), l.total); });
  if (CC.angka(s.Lembur)) pend += item('Upah lembur', s.JamLembur + ' jam', s.Lembur);
  var potRinci = r.potongan;
  if (!potRinci) {   // slip lama (sebelum v1.2): susun dari kolom
    potRinci = []; if (s.PotTerlambat) potRinci.push({ nama: 'Terlambat', ket: s.MenitTerlambat + ' menit', nominal: s.PotTerlambat });
    if (s.Kasbon) potRinci.push({ nama: 'Kasbon', ket: '', nominal: s.Kasbon }); if (s.PotLain) potRinci.push({ nama: 'Potongan lain', ket: '', nominal: s.PotLain });
    if (s.Pajak) potRinci.push({ nama: 'Pajak', ket: '', nominal: s.Pajak }); if (s.Iuran) potRinci.push({ nama: 'Iuran (BPJS)', ket: '', nominal: s.Iuran });
  }
  potRinci.forEach(function (x) { if (CC.angka(x.nominal)) pot += item(E(x.nama), E(x.ket || ''), x.nominal, true); });
  if (!pot) pot = '<tr><td class="muted">Tidak ada potongan</td><td></td></tr>';
  var bruto = CC.angka(s.Total) + CC.angka(s.PotTerlambat) + CC.angka(s.Kasbon) + CC.angka(s.PotLain) + CC.angka(s.Pajak) + CC.angka(s.Iuran);
  var totPot = bruto - CC.angka(s.Total);
  /* kasbon aktif: blok ringkas hanya bila ada */
  var kb = (r.kasbon || []).filter(function (x) { return x.jumlah > 1 || x.sisa > 0; }).map(function (x) {
    return '<tr><td>' + E(x.keperluan) + '</td><td class="r">Cicilan ke-' + x.ke + ' dari ' + x.jumlah + '</td><td class="r">Sisa kasbon <b>' + Rp(x.sisa) + '</b></td></tr>'; }).join('');
  /* rincian harian: dua kolom berdampingan, font kecil */
  var h = (r.harian || []), setengah = Math.ceil(h.length / 2);
  var cel = function (x) { return x ? '<td>' + x[0] + '</td><td>' + E(x[1]) + ' · ' + E(x[2]) + '</td><td class="r">' + (x[3] ? Rp(x[3]) : '-') + '</td><td class="r">' + (x[4] ? Rp(x[4]) : '-') + '</td>' : '<td></td><td></td><td></td><td></td>'; };
  var hr = ''; for (var i = 0; i < setengah; i++) hr += '<tr>' + cel(h[i]) + '<td class="sp"></td>' + cel(h[i + setengah]) + '</tr>';
  var head = '<th>Tgl</th><th>Status · Lokasi</th><th class="r">Gaji</th><th class="r">UM</th>';
  var info = '<table class="id"><tr><td class="k">Nama</td><td><b>' + E(s.Nama) + '</b></td><td class="k">NIK</td><td>' + E(s.NIK || '-') + '</td></tr>' +
    '<tr><td class="k">Jabatan</td><td>' + E(s.Jabatan) + '</td><td class="k">Divisi</td><td>' + E(s.Divisi) + '</td></tr></table>';
  var hariTxt = [];
  if (s.HariProyek) hariTxt.push('Proyek ' + s.HariProyek + ' hari'); if (s.HariStandby) hariTxt.push('Standby ' + s.HariStandby + ' hari'); if (s.HariAlfa) hariTxt.push('Alfa ' + s.HariAlfa + ' hari (tidak dibayar)');
  return '<html><head><meta charset="utf-8">' + CC.cssDok() + '<style>@page{size:A4;margin:14mm}body{font-size:9.5pt}.kop{margin-bottom:8px;padding-bottom:5px}h1{margin:4px 0 0;font-size:13pt}.no{margin-bottom:6px;font-size:9.5pt}' +
    'td,th{padding:3px 5px;font-size:9pt}.id td{padding:1px 5px}.id .k{width:14%;color:#555}.cols>tbody>tr>td{padding:0;width:50%}.cols .sp{width:3%}' +
    '.box{border:1px solid #bbb;width:100%}.box th{font-size:9pt;background:#E7E7FD}.muted{font-size:8pt;color:#666}.nw{white-space:nowrap}' +
    '.sum td{padding:4px 6px;font-size:9.5pt}.grand td{font-size:12pt;font-weight:bold;background:#E7E7FD;border-top:2px solid #1A1D2E;padding:6px}' +
    '.hr td,.hr th{font-size:7.5pt;padding:1px 3px;border-bottom:1px solid #e3e3e3}.hr .sp{width:2%;border:0}h2{font-size:9.5pt;margin:8px 0 3px}</style></head><body>' +
    CC.kop() + '<h1>Slip Gaji</h1><div class="no">Periode ' + CC.namaPeriode(s.PeriodeID) + (s.Revisi ? ' · Revisi ' + s.Revisi : '') + '</div>' + info +
    (hariTxt.length ? '<div class="muted" style="margin:2px 5px 6px">' + hariTxt.join(' · ') + '</div>' : '<div style="height:6px"></div>') +
    '<table class="cols"><tr><td style="padding-right:6px"><table class="box g"><tr><th>Pendapatan</th><th class="r">Jumlah</th></tr>' + pend + '<tr><td><b>Total pendapatan</b></td><td class="r nw"><b>' + Rp(bruto) + '</b></td></tr></table></td>' +
    '<td style="padding-left:6px"><table class="box g"><tr><th>Potongan <span class="muted">(beserta keterangan)</span></th><th class="r">Jumlah</th></tr>' + pot + '<tr><td><b>Total potongan</b></td><td class="r nw"><b>' + (totPot ? '−' : '') + Rp(totPot) + '</b></td></tr></table></td></tr></table>' +
    (kb ? '<h2>Kasbon &amp; cicilan</h2><table class="box g">' + kb + '</table>' : '') +
    '<table class="sum" style="margin-top:8px"><tr class="grand"><td>TOTAL DITERIMA</td><td class="r">' + Rp(s.Total) + '</td></tr></table>' +
    (hr ? '<h2>Rincian per hari</h2><table class="hr"><tr>' + head + '<th class="sp"></th>' + head + '</tr>' + hr + '</table>' : '') +
    '<p class="muted" style="margin-top:6px;text-align:left">Dokumen ini dibuat otomatis oleh sistem KaryawanHub dan sah tanpa tanda tangan basah.</p></body></html>';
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
