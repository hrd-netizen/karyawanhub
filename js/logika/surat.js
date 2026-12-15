/* =====================================================================
 * KaryawanHub — SURAT HR & PENOMORAN (v1.3)
 * - Penomoran terpusat: NIK karyawan, kontrak, offering letter, surat pengalaman kerja,
 *   surat pemberhentian, surat keterangan kerja. Format & hitungan bisa diatur di menu Penomoran.
 * - Templat PDF mengikuti contoh perusahaan: kop logo, cap & tanda tangan (gambar diunggah sendiri),
 *   PKWT 13 pasal dengan kolom paraf di setiap halaman.
 * - Setiap surat bisa diunduh PDF-nya dan diunggah versi bertanda tangan (scan PDF).
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.JOB = CC.JOB || {};

/* ---------- Penomoran ---------- */
CC.NOMOR = {
  NIK: { label: 'NIK Karyawan', format: '{yy}{mm}{dd}{no}', digit: 3, reset: 'Tahunan', tabel: 'Karyawan', kolom: 'NIK', ket: 'Tanggal masuk + urutan (contoh 250213004)' },
  KONTRAK: { label: 'Kontrak Kerja (PKWT/PKWTT)', format: '{no}/{kode}/{jenis}{p}/{rom}/{yyyy}', digit: 3, reset: 'Tahunan', tabel: 'Kontrak', kolom: 'Nomor', ket: '{p} = -P1, -P2 untuk perpanjangan ke-1, ke-2' },
  OFFERING: { label: 'Offering Letter', format: '{no}/OL-{kode}/{rom}/{yyyy}', digit: 3, reset: 'Tahunan', tabel: 'Offering_Letter', kolom: 'Nomor' },
  PENGALAMAN: { label: 'Surat Pengalaman Kerja', format: '{no}/{kode}/HRD-SPK/{rom}/{yyyy}', digit: 3, reset: 'Tahunan', tabel: 'Surat_Pengalaman_Kerja', kolom: 'Nomor' },
  PEMBERHENTIAN: { label: 'Surat Pemberhentian Kerja', format: '{no}/HRD/{kode}/{rom}/{yyyy}', digit: 3, reset: 'Tahunan', tabel: 'Surat_Pemberhentian', kolom: 'Nomor' },
  SKK: { label: 'Surat Keterangan Kerja', format: '{no}/{kode}-HRD/SKK/{rom}/{yyyy}', digit: 3, reset: 'Tahunan', tabel: 'Surat_Keterangan_Kerja', kolom: 'Nomor' }
};
CC.RESET_NOMOR = ['Tahunan', 'Bulanan', 'Tidak'];
CC.ROMAWI = CC.ROMAWI || ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
CC.aturNomor = function (jenis) {
  var d = CC.NOMOR[jenis], r = CC.env.db.get('Penomoran', jenis) || {}, h = {};
  try { h = JSON.parse(r.Hitungan || '{}') || {}; } catch (e) { h = {}; }
  return { id: jenis, label: d.label, ket: d.ket || '', format: r.Format || d.format, digit: CC.angka(r.Digit) || d.digit, reset: CC.RESET_NOMOR.indexOf(r.Reset) > -1 ? r.Reset : d.reset, hitungan: h, ada: !!r.id };
};
CC.kunciPeriodeNomor = function (reset, tgl) { return reset === 'Tahunan' ? tgl.slice(0, 4) : reset === 'Bulanan' ? tgl.slice(0, 7) : 'semua'; };
CC.formatNomor = function (fmt, n, digit, tgl, v) {
  var no = String(n); while (no.length < digit) no = '0' + no;
  var p = String(tgl || CC.tgl()).slice(0, 10).split('-');
  return String(fmt).replace(/\{(\w+)\}/g, function (m, k) {
    return k === 'no' ? no : k === 'yyyy' ? p[0] : k === 'yy' ? p[0].slice(2) : k === 'mm' ? p[1] : k === 'dd' ? p[2] : k === 'rom' ? CC.ROMAWI[+p[1] - 1]
      : k === 'kode' ? CC.set('KODE_PERUSAHAAN') : (v && v[k] != null ? v[k] : '');
  });
};
CC.nomorDipakai = function (jenis, nomor, kecualiId) {
  var d = CC.NOMOR[jenis];
  return CC.env.db.all(d.tabel).some(function (x) { return String(x[d.kolom]) === String(nomor) && x.id !== kecualiId; });
};
/* Hitung nomor berikutnya. simpan=true (di dalam aksi tulis) menaikkan hitungan periode itu. */
CC.nomorBaru = function (jenis, tgl, v, simpan) {
  var a = CC.aturNomor(jenis), tg = String(tgl || CC.tgl()).slice(0, 10), kunci = CC.kunciPeriodeNomor(a.reset, tg);
  var n = (CC.angka(a.hitungan[kunci]) || 0) + 1, nomor = CC.formatNomor(a.format, n, a.digit, tg, v), batas = 0;
  while (CC.nomorDipakai(jenis, nomor) && batas++ < 500) { n++; nomor = CC.formatNomor(a.format, n, a.digit, tg, v); }
  if (simpan !== false) {
    a.hitungan[kunci] = n;
    var d = { Label: a.label, Format: a.format, Digit: a.digit, Reset: a.reset, Hitungan: JSON.stringify(a.hitungan), Diubah: CC.waktu() };
    if (a.ada) CC.env.db.update('Penomoran', jenis, d); else { d.id = jenis; CC.env.db.insert('Penomoran', [d]); }
  }
  return nomor;
};
/* Nomor manual (impor arsip): harus unik; tidak menaikkan hitungan */
CC.nomorAtauBaru = function (jenis, manual, kecualiId, tgl, v) {
  manual = CC.teks(manual, 80);
  if (manual) { if (CC.nomorDipakai(jenis, manual, kecualiId)) throw CC.galat('CONFLICT', 'Nomor ' + manual + ' sudah dipakai.', { Nomor: 'Nomor sudah dipakai' }); return manual; }
  return CC.nomorBaru(jenis, tgl, v, true);
};
CC.akhiranPerpanjangan = function (kid, jenis, kecualiId) {
  if (jenis === 'PKWTT') return '';
  var n = CC.env.db.all('Kontrak').filter(function (x) { return x.KaryawanID === kid && x.id !== kecualiId && x.Jenis !== 'PKWTT'; }).length;
  return n ? '-P' + n : '';
};

/* ---------- Gambar kop / cap / tanda tangan ---------- */
CC.GAMBAR_SURAT = { LOGO_ID: 'Logo perusahaan', CAP_ID: 'Cap / stempel perusahaan', TTD_DIREKTUR_ID: 'Tanda tangan direktur', TTD_HRD_ID: 'Tanda tangan HRD' };
CC.gambarSet = function (k) { var id = CC.set(k); if (!id || !CC.env.gambar) return ''; try { return CC.env.gambar(id) || ''; } catch (e) { return ''; } };
CC.ttdDigital = function () { return String(CC.set('TTD_DIGITAL')).toLowerCase() !== 'tidak'; };

/* ---------- Kerangka surat ---------- */
CC.cssSurat = function () {
  return '<style>@page{size:A4;margin:14mm 18mm 14mm 20mm}body{font-family:"Times New Roman",Times,serif;font-size:11.5pt;color:#111;margin:0;line-height:1.42}' +
    'p{margin:7px 0;text-align:justify}table{border-collapse:collapse}td{vertical-align:top}.kops{width:100%;border-bottom:2px solid #2b2b2b;margin-bottom:16px}.kops td{vertical-align:middle;padding:0 0 6px}' +
    '.kops .nm{font-family:Arial,Helvetica,sans-serif;font-size:19pt;font-weight:bold;letter-spacing:.3px;padding-left:14px}.kops .al{font-family:Arial,Helvetica,sans-serif;font-size:8pt;color:#555;padding-left:14px}' +
    '.jdl{text-align:center;font-weight:bold;font-size:12.5pt;margin:4px 0 0}.u{text-decoration:underline}.nos{text-align:center;margin:0 0 16px}.b{font-weight:bold}' +
    'table.f td{padding:2px 4px}table.f td.k{width:150px}table.f td.t{width:10px}table.f.lega td{padding:7px 4px}.ttd{width:100%;margin-top:18px}.ttd td{padding:0}.ttdimg{height:70px}.ttdimg img{height:66px}' +
    '.kecil{font-size:9.5pt}.ind{padding-left:28px}ol,ul{margin:4px 0 4px 0;padding-left:24px}li{margin:2px 0}</style>';
};
CC.kopSurat = function (gaya) {
  var logo = CC.gambarSet('LOGO_ID'), nm = CC.esc(String(CC.set('NAMA_PERUSAHAAN')).replace(/^PT\.?\s*/i, '').toUpperCase());
  if (gaya === 'kanan') return '<table style="width:100%;margin-bottom:18px"><tr><td></td><td style="text-align:right">' + (logo ? '<img src="' + logo + '" style="height:56px">' : '<b style="font-family:Arial;font-size:16pt">' + nm + '</b>') + '</td></tr></table>';
  return '<table class="kops"><tr><td style="width:1%;white-space:nowrap">' + (logo ? '<img src="' + logo + '" style="height:58px">' : '') + '</td><td><div class="nm">' + nm + '</div></td></tr></table>';
};
CC.dokSurat = function (isi, gaya) { return '<html><head><meta charset="utf-8">' + CC.cssSurat() + '</head><body>' + CC.kopSurat(gaya) + isi + '</body></html>'; };
CC.baris = function (rows, kelas) {
  return '<table class="f' + (kelas ? ' ' + kelas : '') + '">' + rows.map(function (r) { return '<tr><td class="k">' + r[0] + '</td><td class="t">:</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
};
/* Blok tanda tangan satu orang. o: {atas, perusahaan, gambar:'TTD_HRD_ID'|'TTD_DIREKTUR_ID', nama, jabatan} */
CC.blokTtd = function (o) {
  var img = '';
  if (o.gambar && CC.ttdDigital()) { var cap = CC.gambarSet('CAP_ID'), tt = CC.gambarSet(o.gambar); img = (cap ? '<img src="' + cap + '">' : '') + (tt ? '<img src="' + tt + '"' + (cap ? ' style="margin-left:-34px"' : '') + '>' : ''); }
  return (o.atas ? '<div>' + o.atas + '</div>' : '') + (o.perusahaan ? '<div>' + CC.esc(CC.set('NAMA_PERUSAHAAN')) + '</div>' : '') +
    '<div class="ttdimg">' + img + '</div><div class="u">' + CC.esc(o.nama || '') + '</div><div>' + CC.esc(o.jabatan || '') + '</div>';
};
CC.hrd = function () { return { nama: CC.set('NAMA_PENANDATANGAN'), jabatan: CC.set('PENANDATANGAN') }; };
CC.direktur = function () { return { nama: CC.set('NAMA_DIREKTUR'), jabatan: CC.set('JABATAN_DIREKTUR') }; };
CC.rpSurat = function (n) { return 'Rp. ' + Math.round(CC.angka(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
CC.paragraf = function (teks, v) {
  return String(teks || '').split(/\n\s*\n/).map(function (x) { x = x.trim(); if (!x) return ''; return '<p>' + CC.esc(x).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }).replace(/\n/g, '<br>') + '</p>'; }).join('');
};

/* ---------- PKWT / PKWTT (13 pasal, kolom paraf di setiap halaman) ---------- */
CC.lamaBulan = function (a, b) { if (!a || !b) return 0; return Math.max(1, Math.round((CC.keTanggal(b) - CC.keTanggal(a)) / 864e5 / 30.4375)); };
CC.htmlKontrak = function (kt, k) {
  k = k || {}; var E = CC.esc, pkwtt = kt.Jenis === 'PKWTT', S = pkwtt ? 'PKWTT' : 'PKWT', JUDUL = pkwtt ? 'PERJANJIAN KERJA WAKTU TIDAK TERTENTU' : 'PERJANJIAN KERJA WAKTU TERTENTU';
  var P1 = '<b>PIHAK PERTAMA</b>', P2 = '<b>PIHAK KEDUA</b>', pt = E(CC.set('NAMA_PERUSAHAAN')), alamatPt = E(CC.set('ALAMAT_PERUSAHAAN')), dir = CC.direktur();
  var tglSurat = kt.TanggalSurat || kt.TanggalMulai || CC.tgl(), jabatan = E(kt.Jabatan || k.Jabatan || '-');
  var gp = CC.angka(kt.GajiProyek) || CC.angka(kt.GajiPokok), gs = CC.angka(kt.GajiStandby) || CC.angka(kt.GajiPokok);
  var upah = gp === gs || !gs || !gp ? [['Gaji Pokok', CC.rpSurat(gp || gs) + '/Bulan']] : [['Gaji Proyek', CC.rpSurat(gp) + '/Bulan'], ['Gaji Standby', CC.rpSurat(gs) + '/Bulan']];
  CC.env.db.all('Komponen_Gaji').forEach(function (c) {
    if (c.KaryawanID !== kt.KaryawanID || c.Jenis !== 'Tunjangan' || !c.Berulang || !CC.angka(c.Nominal)) return;
    upah.push([E(c.Nama), CC.rpSurat(c.Nominal) + (c.Basis === 'Bulanan' ? '/Bulan' : '/Hari' + (c.Basis === 'Per hari hadir' ? ' hadir' : c.Basis === 'Per hari proyek' ? ' proyek' : c.Basis === 'Per hari standby' ? ' standby' : ''))]);
  });
  var ayat = function (n, isi) { return '<div class="b" style="margin-top:6px">Ayat ' + n + '</div>' + isi; };
  var pasal = function (n, judul, isi) { return '<div class="jdl" style="margin-top:14px;font-size:11.5pt">PASAL ' + n + '<br>' + judul + '</div>' + isi; };
  var hal = [];
  hal.push('<div class="jdl">' + JUDUL + '</div><div class="nos">Nomor: ' + E(kt.Nomor) + '</div><p>Yang bertanda tangan di bawah ini:</p>' +
    '<table class="f" style="margin-left:16px"><tr><td style="width:18px">1.</td><td class="k">Nama</td><td class="t">:</td><td>' + E(dir.nama) + '</td></tr><tr><td></td><td class="k">Jabatan</td><td class="t">:</td><td>' + E(dir.jabatan) + '</td></tr>' +
    (CC.set('ALAMAT_DIREKTUR') ? '<tr><td></td><td class="k">Alamat</td><td class="t">:</td><td>' + E(CC.set('ALAMAT_DIREKTUR')) + '</td></tr>' : '') + '</table>' +
    '<p class="ind">Dalam hal ini bertindak atas nama direksi ' + pt + ' yang berkedudukan di ' + alamatPt + ' dan selanjutnya disebut ' + P1 + '.</p>' +
    '<table class="f" style="margin:12px 0 0 16px"><tr><td style="width:18px">2.</td><td class="k">Nama</td><td class="t">:</td><td>' + E(k.Nama) + '</td></tr>' +
    [['Tempat dan tanggal lahir', (k.TempatLahir ? E(k.TempatLahir) + ', ' : '') + (k.TanggalLahir ? CC.tglPanjang(k.TanggalLahir) : '-')], ['Jenis kelamin', E(k.JenisKelamin || '-')], ['Agama', E(k.Agama || '-')], ['Alamat', E(k.Alamat || '-')], ['No. KTP / SIM', E(k.NoKTP || '-')]]
      .map(function (r) { return '<tr><td></td><td class="k">' + r[0] + '</td><td class="t">:</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>' +
    '<p class="ind">Dalam hal ini bertindak untuk dan atas nama diri pribadi dan selanjutnya disebut ' + P2 + '.</p>');
  hal.push(pasal(1, 'MASA KERJA', ayat(1, '<p>' + P1 + ' menyatakan menerima ' + P2 + ' sebagai karyawan ' + (pkwtt ? 'tetap (waktu tidak tertentu)' : 'kontrak waktu tertentu') + ' dengan jabatan <b>' + jabatan + '</b> di perusahaan ' + pt + ' yang berkedudukan di ' + alamatPt + ' dan ' + P2 + ' dengan ini menyatakan kesediaannya.</p>') +
      ayat(2, '<p>' + (pkwtt ? S + ' ini berlaku sejak tanggal ' + CC.tglPanjang(kt.TanggalMulai) + ' untuk waktu tidak tertentu.' : S + ' ini berlaku selama ' + CC.lamaBulan(kt.TanggalMulai, kt.TanggalAkhir) + ' bulan terhitung sejak tanggal ' + CC.tglPanjang(kt.TanggalMulai) + ' dan berakhir pada tanggal ' + CC.tglPanjang(kt.TanggalAkhir) + '.') + '</p>') +
      ayat(3, '<p>Selama jangka waktu tersebut masing-masing pihak dapat memutuskan hubungan kerja dengan pemberitahuan secara tertulis minimal ' + E(CC.set('MASA_PEMBERITAHUAN')) + ' hari kerja.</p>') +
      (pkwtt ? '' : ayat(4, '<p>' + S + ' ini dapat diperpanjang jika ' + P1 + ' masih membutuhkan ' + P2 + ' dan ' + P2 + ' juga menyatakan kesediaannya.</p>'))) +
    pasal(2, 'TATA TERTIB PERUSAHAAN', ayat(1, '<p>' + P2 + ' menyatakan kesediaannya untuk mematuhi serta mentaati seluruh peraturan tata tertib perusahaan yang telah ditetapkan ' + P1 + '.</p>') +
      ayat(2, '<p>Pelanggaran terhadap peraturan-peraturan tersebut di atas dapat mengakibatkan ' + P2 + ' dijatuhi:</p><ol><li>Skorsing, atau</li><li>Pemutusan Hubungan Pekerjaan (PHK), atau</li><li>Hukuman dalam bentuk lain dengan merujuk kepada Peraturan Pemerintah yang mengaturnya.</li></ol>')));
  hal.push(pasal(3, 'JAM KERJA', ayat(1, '<p>Berdasarkan peraturan ketenagakerjaan yang berlaku, jam kerja efektif perusahaan ditetapkan ' + E(CC.set('JAM_KERJA_MINGGU')) + ' jam setiap minggu dengan jumlah hari kerja ' + E(CC.set('HARI_KERJA_BULAN')) + ' dalam satu bulan.</p>') +
      ayat(2, '<p>Waktu kerja dan jam kerja serta jam istirahat diatur sesuai dengan jadwal yang diberlakukan di masing-masing wilayah/lokasi dimana ' + P2 + ' ditugaskan oleh ' + P1 + '.</p>')) +
    pasal(4, 'UPAH', ayat(1, '<p>' + P1 + ' akan memberikan Upah/Gaji kepada ' + P2 + ' dengan rincian:</p><div class="ind">Perhitungan Gaji :</div><div class="ind">' + CC.baris(upah) + '</div>') +
      ayat(2, '<p>' + P1 + ' akan membayarkan gaji melalui transfer, sehingga ' + P2 + ' diwajibkan memiliki rekening bank.</p>') +
      ayat(3, '<p>' + P1 + ' berhak menempatkan ' + P2 + ' dalam melaksanakan tugas dan pekerjaan di seluruh wilayah Indonesia. Dengan Point of Hire (POH) ' + E(kt.POH || CC.set('KOTA_PERUSAHAAN')) + '.</p>') +
      ayat(4, '<p>' + P1 + ' tidak akan membayar apapun selain yang diatur dalam ' + S + ' ini dan ' + P2 + ' tidak berhak atas apapun selain yang diatur dalam ' + S + ' ini.</p>')));
  hal.push(pasal(5, 'JAMINAN SOSIAL', '<p>' + P1 + ' akan memberikan fasilitas jaminan sosial berupa BPJS Ketenagakerjaan dan BPJS Kesehatan kepada ' + P2 + ' sesuai dengan syarat, peraturan, dan ketentuan yang telah ditetapkan oleh perusahaan. Apabila ' + P2 + ' tidak melengkapi data sebagaimana yang disyaratkan pihak BPJS yang mengakibatkan tidak bisa didaftarkannya BPJS maka sepenuhnya menjadi tanggung jawab ' + P2 + '.</p>') +
    pasal(6, 'CUTI', ayat(1, '<p>Hak cuti timbul setelah ' + P2 + ' mempunyai masa kerja selama 1 tahun.</p>') +
      ayat(2, '<p>Jika telah mempunyai masa kerja seperti ayat 1 tersebut di atas, maka ' + P2 + ' akan mendapatkan cuti selama ' + (CC.angka(k.KuotaCuti) || CC.setAngka('KUOTA_CUTI_DEFAULT') || 12) + ' hari setiap tahun.</p>') +
      ayat(3, '<p>Sebelum melaksanakan cuti, ' + P2 + ' telah mengajukan permohonan terlebih dahulu secara tertulis, selambat-lambatnya 7 hari dengan mendapat pengesahan berupa tanda tangan dan ijin dari atasan langsung yang bersangkutan.</p>')));
  hal.push(pasal(7, 'KONFLIK KEPENTINGAN DIANTARA HUBUNGAN ANTAR SESAMA PEKERJA', ayat(1, '<p>' + P1 + ' dapat mengambil dan atau membuat segala keputusan dan/atau kebijakan untuk menghindari dan atau mengantisipasi timbulnya kondisi yang dapat berakibat kepada konflik kepentingan dari dan antara:</p><div class="ind">1.1 ' + P2 + ' dengan dan/atau manajemen atau karyawan lain dan atau sebaliknya.<br>1.2 ' + P2 + ' dengan pelanggan/customer/client/vendor perusahaan dan atau sebaliknya.</div>') +
      ayat(2, '<p>' + P2 + ' tidak diperkenankan bertindak untuk dan atau atas nama ' + P1 + ' tanpa ijin dari ' + P1 + '.</p>')) +
    pasal(8, 'PEMUTUSAN HUBUNGAN KERJA (PHK)', ayat(1, '<p>Dengan memperhatikan Undang-Undang dan Peraturan Ketenagakerjaan yang berlaku, ' + P1 + ' dapat mengakhiri hubungan kerja dengan ' + P2 + ' karena pengingkaran perjanjian ini.</p>') +
      ayat(2, '<p>Jika terjadi Pemutusan Hubungan Kerja (PHK), maka ' + P2 + ' diharuskan mengembalikan barang-barang yang selama itu dipercayakan padanya.</p>') +
      ayat(3, '<p>' + P2 + ' juga diharuskan menyelesaikan hal-hal yang berhubungan dengan administrasi keuangan, seperti hutang atau pinjaman yang dilakukan ' + P2 + '.</p>')));
  hal.push(pasal(9, 'PENGUNDURAN DIRI', ayat(1, '<p>Apabila ' + P2 + ' mengundurkan diri atau membatalkan sepihak kontrak yang sudah ditanda tangani, maka ' + P2 + ' wajib memberikan kompensasi ' + E(CC.set('KOMPENSASI_RESIGN')) + '.</p>') +
      ayat(2, '<p>Pengunduran diri secara baik-baik diperlihatkan dengan cara-cara sebagai berikut:</p><ol><li>' + P2 + ' telah mengajukan surat permohonan pengunduran diri sesuai Pasal 1 ayat 3 perjanjian ini.</li><li>' + P2 + ' tetap melaksanakan tugas dan kewajibannya hingga batas waktu pengunduran dirinya berlaku. ' + P2 + ' telah menyerahkan barang-barang yang dipercayakan kepadanya dan juga telah menyelesaikan administrasi keuangan yang harus diselesaikannya.</li></ol>')) +
    pasal(10, 'BERAKHIRNYA PERJANJIAN', '<p>Selain seperti yang tertulis dalam perjanjian ini, perjanjian kerja ini akan berakhir dengan sendirinya jika ' + P2 + ' meninggal dunia.</p>') +
    pasal(11, 'KEADAAN DARURAT (FORCE MAJEUR)', '<p>Perjanjian kerja ini batal dengan sendirinya jika karena keadaan atau situasi yang memaksa, seperti: bencana alam, pemberontakan, perang, huru-hara, kerusuhan, Peraturan Pemerintah atau apapun yang mengakibatkan perjanjian kerja ini tidak mungkin lagi untuk diwujudkan.</p>'));
  hal.push(pasal(12, 'PENYELESAIAN PERSELISIHAN', ayat(1, '<p>Apabila terjadi perselisihan antara kedua belah pihak, akan diselesaikan secara musyawarah untuk mencapai mufakat.</p>') +
      ayat(2, '<p>Apabila dengan cara ayat 1 pasal ini tidak tercapai kata sepakat, maka kedua belah pihak sepakat untuk menyelesaikan permasalahan tersebut dilakukan di ' + E(CC.set('PENYELESAIAN_DI')) + '.</p>')) +
    pasal(13, 'PENUTUP', '<p>Demikianlah perjanjian ini dibuat, disetujui, dan ditandatangani dalam keadaan sadar tanpa ada paksaan dari pihak manapun. Dibuat rangkap dua, asli dan tembusan bermaterai cukup dan berkekuatan hukum yang sama. Satu dipegang oleh ' + P1 + ' dan lainnya untuk ' + P2 + '.</p>' +
      '<table class="f" style="margin-top:12px"><tr><td style="width:70px">Dibuat di</td><td class="t">:</td><td>' + E(CC.set('KOTA_PERUSAHAAN')) + '</td></tr><tr><td>Tanggal</td><td class="t">:</td><td>' + CC.tglPanjang(tglSurat) + '</td></tr></table>' +
      '<table class="ttd"><tr><td style="width:50%">' + CC.blokTtd({ atas: '<b>PIHAK PERTAMA</b>', gambar: 'TTD_DIREKTUR_ID', nama: dir.nama, jabatan: dir.jabatan }) + '</td><td>' + CC.blokTtd({ atas: '<b>PIHAK KEDUA</b>', nama: k.Nama, jabatan: 'Karyawan' }) + '</td></tr></table>'));
  var kotak = function (l) { return '<td style="width:52px;padding-left:6px"><div style="border:1px solid #333;height:46px;font-size:5.5pt;padding:2px;line-height:1.1">' + l + '</div></td>'; };
  var halaman = hal.map(function (isi, i) {
    return '<table style="width:100%;height:262mm' + (i < hal.length - 1 ? ';page-break-after:always' : '') + '"><tr><td style="height:1%">' + CC.kopSurat() + '</td></tr><tr><td style="vertical-align:top">' + isi + '</td></tr>' +
      '<tr><td style="height:1%;vertical-align:bottom"><table style="width:100%"><tr><td style="vertical-align:bottom;font-size:9pt"><b>' + (i + 1) + '</b> | H a l a m a n<div style="font-size:6.5pt;font-style:italic">' + JUDUL + '</div></td>' +
      '<td style="vertical-align:bottom;text-align:right;font-size:6.5pt;font-style:italic;padding-bottom:2px">Bubuhkan Paraf pada kolom</td>' + kotak('PIHAK<br>PERTAMA') + kotak('PIHAK<br>KEDUA') + '</tr></table></td></tr></table>';
  }).join('');
  return '<html><head><meta charset="utf-8">' + CC.cssSurat() + '</head><body>' + halaman + '</body></html>';
};

/* ---------- Surat Pengalaman Kerja ---------- */
CC.htmlSurat = function (sp, k) {
  k = k || {}; var E = CC.esc, h = CC.hrd();
  var mulai = sp.MasaMulai || k.TanggalMasuk, akhir = sp.MasaAkhir || k.TanggalKeluar;
  var masa = mulai ? CC.tglPanjang(mulai) + ' - ' + (akhir ? CC.tglPanjang(akhir) : 'sekarang') : E(sp.PeriodeKerja || '-');
  return CC.dokSurat('<div class="jdl u">Surat Pengalaman Kerja</div><div class="nos b">No. ' + E(sp.Nomor) + '</div><p>Dengan ini menerangkan bahwa:</p>' +
    CC.baris([['Nama', E(sp.Nama || k.Nama)], ['Departement', E(sp.Departemen || k.Divisi || '-')], ['Jabatan', E(sp.Jabatan || k.Jabatan || '-')], ['Masa Kerja', masa], ['Alasan Berhenti', E(sp.AlasanBerhenti || '-')]], 'lega') +
    '<p style="margin-top:18px">Kami mengucapkan terima kasih atas kontribusi yang telah diberikan selama masa kerjanya di ' + E(CC.set('NAMA_PERUSAHAAN')) + '. Dan kami berharap semoga prestasi dan keberhasilan senantiasa menyertai Saudara dimasa mendatang.</p>' +
    '<div style="margin-top:22px">' + E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(sp.TanggalTerbit || CC.tgl()) + '</div>' +
    '<div style="margin-top:6px">' + CC.blokTtd({ atas: 'Hormat kami,', gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan }) + '</div>');
};

/* ---------- Offering Letter ---------- */
CC.rincianOffering = function (o) { var r = []; try { r = JSON.parse(o.Rincian || '[]'); } catch (e) { r = []; } return Array.isArray(r) ? r : []; };
CC.htmlOffering = function (o) {
  var E = CC.esc, d = CC.direktur(), pt = E(CC.set('NAMA_PERUSAHAAN'));
  var rinci = [['Nama', E(o.Nama)], ['Posisi', E(o.Posisi)]].concat(CC.rincianOffering(o).filter(function (x) { return x && x.label; }).map(function (x) { return [E(x.label), (CC.angka(x.nominal) ? CC.rpSurat(x.nominal) + ' ' : '') + E(x.satuan || '')]; }));
  return CC.dokSurat('<div class="jdl u" style="margin-bottom:22px">OFFERING LETTER</div>' + CC.baris([['Tanggal', CC.tglPanjang(o.Tanggal)], ['Nomor', E(o.Nomor)], ['Perihal', 'Offering Letter']]).replace(/class="k"/g, 'class="k" style="width:70px"') +
    '<p style="margin-top:18px">Kepada Yth.<br>' + E(o.Nama) + '<br>di Tempat</p>' +
    '<p style="margin-top:18px">Dengan ini kami sampaikan bahwa ' + pt + ' menawarkan Anda posisi sebagai ' + E(o.Posisi) + ' dengan rincian sebagai berikut:</p>' + CC.baris(rinci).replace(/class="k"/g, 'class="k" style="width:90px"') +
    (o.Catatan ? CC.paragraf(o.Catatan) : '') +
    '<p style="margin-top:14px">Surat konfirmasi Penawaran Kerja efektif setelah Anda menandatangani Offering Letter ini dan selanjutnya kami akan memberikan Perjanjian Kerja Waktu Tertentu (PKWT) yang akan Anda tandatangani.</p>' +
    '<table class="ttd" style="margin-top:40px"><tr><td style="width:60%">' + CC.blokTtd({ perusahaan: true, gambar: 'TTD_DIREKTUR_ID', nama: d.nama, jabatan: d.jabatan }) + '</td><td style="vertical-align:bottom;padding-bottom:18px"><div style="height:70px"></div><div class="u">' + E(o.Nama) + '</div><div>&nbsp;</div></td></tr></table>', 'kanan');
};

/* ---------- Surat Keterangan Kerja ---------- */
CC.htmlSKK = function (s, k) {
  k = k || {}; var E = CC.esc, h = CC.hrd(), pt = E(CC.set('NAMA_PERUSAHAAN'));
  var keluar = k.TanggalKeluar && k.TanggalKeluar <= (s.Tanggal || CC.tgl());
  return CC.dokSurat('<div class="jdl u">Surat Keterangan Kerja</div><div class="nos">Nomor : ' + E(s.Nomor) + '</div><p>Yang bertanda tangan di bawah ini:</p>' +
    CC.baris([['Nama', E(h.nama)], ['Jabatan', E(h.jabatan)], ['Perusahaan', pt], ['Alamat', E(CC.set('ALAMAT_PERUSAHAAN'))]]) +
    '<p style="margin-top:12px">Dengan ini menerangkan bahwa:</p>' + CC.baris([['Nama', E(s.Nama || k.Nama)], ['NIK', E(s.NIK || k.NIK)], ['Jabatan', E(s.Jabatan || k.Jabatan)]]) +
    '<p style="margin-top:12px">Adalah benar merupakan karyawan ' + pt + ' yang telah bekerja sejak ' + CC.tglPanjang(k.TanggalMasuk) + (keluar ? ' sampai dengan ' + CC.tglPanjang(k.TanggalKeluar) : ' hingga saat ini') + '.' +
    (s.Keperluan ? ' Surat keterangan ini dibuat untuk keperluan ' + E(s.Keperluan).replace(/\.$/, '') + '.' : '') + ' Semua hal yang berkaitan dengan pembayaran dan administrasi lainnya menjadi tanggung jawab penuh karyawan yang disebut diatas.</p>' +
    '<p>Demikian surat keterangan ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>' +
    '<div style="margin-top:20px">' + E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(s.Tanggal) + '</div><div style="margin-top:6px">' + CC.blokTtd({ atas: 'Hormat kami,', perusahaan: true, gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan }) + '</div>');
};

/* ---------- Surat Pemberhentian Kerja (pemberitahuan berakhirnya PKWT) ---------- */
CC.ISI_PHK = 'akan berakhir pada tanggal {tanggal} dan tidak akan diperpanjang.\n\nKeputusan ini diambil berdasarkan evaluasi kebutuhan perusahaan serta berakhirnya masa kontrak kerja sesuai ketentuan yang tercantum dalam perjanjian kerja. Dengan demikian, terhitung sejak tanggal tersebut, hubungan kerja antara Saudara dengan perusahaan dinyatakan berakhir secara sah dan tanpa perpanjangan kontrak.\n\nKami mengucapkan terima kasih atas kerja sama, dedikasi, dan kontribusi Saudara selama bekerja di perusahaan. Semoga Saudara sukses dalam karier dan perjalanan profesional selanjutnya.';
CC.htmlPHK = function (s) {
  var E = CC.esc, h = CC.hrd(), pt = E(CC.set('NAMA_PERUSAHAAN'));
  var tembusan = String(s.Tembusan || '').split(/\n|,/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
  var li = function (k, v) { return '<li><table class="f"><tr><td class="k" style="width:110px;padding:0">' + k + '</td><td class="t" style="padding:0">:</td><td style="padding:0 0 0 4px">' + v + '</td></tr></table></li>'; };
  return CC.dokSurat('<div class="jdl">' + E(s.Judul || 'Surat Pemberitahuan Berakhirnya PKWT') + '</div><div class="nos">Nomor: ' + E(s.Nomor) + '</div>' +
    '<p>Kepada Yth,<br><b>' + E(s.Nama) + '</b><br>Di Tempat</p><p><b>Perihal:</b> ' + E(s.Perihal || '') + '</p><p>Dengan hormat,</p>' +
    '<p>Bersama surat ini, manajemen ' + pt + ' memberitahukan bahwa Perjanjian Kerja Waktu Tertentu (PKWT) antara perusahaan dengan Saudara:</p>' +
    '<ul style="list-style:disc">' + li('Nama', E(s.Nama)) + li('Jabatan', E(s.Jabatan || '-')) + li('Nomor PKWT', E(s.NomorPKWT || '-')) + li('Masa Berlaku', (s.MasaMulai ? CC.tglPanjang(s.MasaMulai) : '-') + ' sampai dengan ' + (s.MasaAkhir ? CC.tglPanjang(s.MasaAkhir) : '-')) + '</ul>' +
    CC.paragraf(s.Isi || CC.ISI_PHK, { tanggal: CC.tglPanjang(s.TanggalBerakhir || s.MasaAkhir), nama: E(s.Nama), perusahaan: pt }) +
    '<div style="margin-top:16px">Dikeluarkan di : ' + E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(s.Tanggal) + '</div><div style="margin-top:6px">' + CC.blokTtd({ atas: 'Hormat kami,', perusahaan: true, gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan }) + '</div>' +
    (tembusan.length ? '<div class="kecil" style="margin-top:16px">Tembusan:<ol style="margin:2px 0 0">' + tembusan.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ol></div>' : ''));
};

/* ---------- Registri jenis surat (dipakai daftar, PDF, unduh, unggah) ---------- */
CC.SURAT = {
  kontrak: { tabel: 'Kontrak', label: 'Kontrak', tugas: 'PDF_KONTRAK', karyawanBoleh: true },
  pengalaman: { tabel: 'Surat_Pengalaman_Kerja', label: 'Surat Pengalaman Kerja', tugas: 'PDF_SURAT', nomor: 'PENGALAMAN', karyawanBoleh: true },
  offering: { tabel: 'Offering_Letter', label: 'Offering Letter', tugas: 'PDF_DOK', nomor: 'OFFERING', folder: 'Offering_Letter', html: function (r) { return CC.htmlOffering(r); } },
  skk: { tabel: 'Surat_Keterangan_Kerja', label: 'Surat Keterangan Kerja', tugas: 'PDF_DOK', nomor: 'SKK', folder: 'Surat_Keterangan_Kerja', karyawanBoleh: true, html: function (r) { return CC.htmlSKK(r, CC.env.db.get('Karyawan', r.KaryawanID)); } },
  phk: { tabel: 'Surat_Pemberhentian', label: 'Surat Pemberhentian Kerja', tugas: 'PDF_DOK', nomor: 'PEMBERHENTIAN', folder: 'Surat_Pemberhentian', karyawanBoleh: true, html: function (r) { return CC.htmlPHK(r); } }
};
CC.jenisSurat = function (j) { var r = CC.SURAT[j === 'surat' ? 'pengalaman' : j]; if (!r) throw CC.galat('VALIDATION', 'Jenis surat tidak dikenal.'); return r; };
CC.namaBerkas = function (s) { return String(s || '').replace(/\//g, '-').replace(/[^\w.\- ]/g, '_').replace(/\s+/g, '_'); };
CC.JOB.PDF_DOK = {
  siapkan: function (t) {
    var p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    var reg = CC.SURAT[p.jenis]; if (!reg || !reg.html) return null;
    var r = CC.env.db.get(reg.tabel, t.RefID); if (!r) return null;
    return { html: reg.html(r), nama: CC.namaBerkas(reg.label + '_' + r.Nomor + '_' + r.Nama) + '.pdf', folder: reg.folder };
  },
  selesai: function (t, fileId) {
    var p = {}; try { p = JSON.parse(t.Payload || '{}'); } catch (e) { }
    var reg = CC.SURAT[p.jenis]; CC.env.db.update(reg.tabel, t.RefID, { FileID: fileId });
    return { tabel: reg.tabel, id: t.RefID, kolom: 'FileID' };
  }
};
CC.antrePdf = function (jenis, id, payload) { var reg = CC.SURAT[jenis]; CC.tugas(reg.tugas, id, Object.assign({ jenis: jenis, buatUlang: true }, payload || {})); };

/* ---------- Data halaman Surat HR (1 panggilan) ---------- */
CC.ringkasSurat = function (r) { return { id: r.id, Nomor: r.Nomor, Nama: r.Nama, KaryawanID: r.KaryawanID || '', siap: !!r.FileID, ttd: !!r.FileTTD }; };
CC.A['surat.data'] = ({
  roles: ['admin'],
  fn: function () {
    var db = CC.env.db, kar = {};
    db.all('Karyawan').forEach(function (k) { kar[k.id] = k; });
    var map = function (t, f) { return db.all(t).map(function (r) { return Object.assign(CC.ringkasSurat(r), f(r)); }).sort(function (a, b) { return String(b.Tanggal || '').localeCompare(String(a.Tanggal || '')); }); };
    return {
      offering: map('Offering_Letter', function (r) { return { Tanggal: r.Tanggal, Posisi: r.Posisi, Email: r.Email, NoHP: r.NoHP, Alamat: r.Alamat, Status: r.Status || 'Draf', Catatan: r.Catatan, Rincian: CC.rincianOffering(r) }; }),
      skk: map('Surat_Keterangan_Kerja', function (r) { return { Tanggal: r.Tanggal, NIK: r.NIK, Jabatan: r.Jabatan, Keperluan: r.Keperluan }; }),
      pengalaman: map('Surat_Pengalaman_Kerja', function (r) { var k = kar[r.KaryawanID] || {}; return { Tanggal: r.TanggalTerbit, Jabatan: r.Jabatan, Departemen: r.Departemen || k.Divisi || '', MasaMulai: r.MasaMulai || k.TanggalMasuk || '', MasaAkhir: r.MasaAkhir || k.TanggalKeluar || '', AlasanBerhenti: r.AlasanBerhenti || '' }; }),
      phk: map('Surat_Pemberhentian', function (r) { return { Tanggal: r.Tanggal, Jabatan: r.Jabatan, KontrakID: r.KontrakID, NomorPKWT: r.NomorPKWT, MasaMulai: r.MasaMulai, MasaAkhir: r.MasaAkhir, TanggalBerakhir: r.TanggalBerakhir, Judul: r.Judul, Perihal: r.Perihal, Isi: r.Isi, Tembusan: r.Tembusan }; }),
      karyawan: db.all('Karyawan').map(function (k) { return { id: k.id, Nama: k.Nama, NIK: k.NIK, Jabatan: k.Jabatan, Divisi: k.Divisi, TanggalMasuk: k.TanggalMasuk, TanggalKeluar: k.TanggalKeluar, Aktif: k.Aktif !== false }; }).sort(function (a, b) { return String(a.Nama).localeCompare(String(b.Nama)); }),
      kontrak: db.all('Kontrak').map(function (x) { return { id: x.id, KaryawanID: x.KaryawanID, Nomor: x.Nomor, Jenis: x.Jenis, TanggalMulai: x.TanggalMulai, TanggalAkhir: x.TanggalAkhir, Jabatan: x.Jabatan || (kar[x.KaryawanID] || {}).Jabatan || '', Status: x.Status }; }),
      bawaan: { isiPHK: CC.ISI_PHK, tembusan: CC.set('TEMBUSAN_DEFAULT') },
      setelan: CC.SETELAN_SURAT.reduce(function (o, k) { o[k] = CC.set(k); return o; }, {}),
      gambarAda: Object.keys(CC.GAMBAR_SURAT).reduce(function (o, k) { o[k] = !!CC.set(k); return o; }, {})
    };
  }
});

/* ---------- Simpan surat ---------- */
CC.wajibKaryawan = function (id) { var k = CC.env.db.get('Karyawan', id); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' }); return k; };
CC.simpanSurat = function (ctx, jenis, p, d) {
  var reg = CC.SURAT[jenis], db = CC.env.db, baru = !p.id, tgl = d.Tanggal || d.TanggalTerbit || CC.tgl();
  if (!baru && !db.get(reg.tabel, p.id)) throw CC.galat('NOT_FOUND', reg.label + ' tidak ditemukan.');
  if (baru || CC.teks(p.Nomor)) { var lama = baru ? null : db.get(reg.tabel, p.id); if (baru || CC.teks(p.Nomor) !== lama.Nomor) d.Nomor = CC.nomorAtauBaru(reg.nomor, p.Nomor, p.id, tgl); }
  d.FileID = '';
  if (baru) { d.id = CC.id(reg.nomor.slice(0, 3)); d.Dibuat = CC.waktu(); d.FileTTD = ''; db.insert(reg.tabel, [d]); p.id = d.id; } else db.update(reg.tabel, p.id, d);
  CC.antrePdf(jenis, p.id);
  CC.audit(ctx, (baru ? 'buat_' : 'ubah_') + jenis, reg.tabel, p.id, { nomor: d.Nomor });
  return { id: p.id, Nomor: d.Nomor || db.get(reg.tabel, p.id).Nomor, pesan: reg.label + ' disimpan. PDF sedang dibuat.' };
};
CC.A['offering.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama', 'Posisi', 'Tanggal']);
    if (p.Email && !CC.emailValid(p.Email)) throw CC.galat('VALIDATION', 'Format email tidak valid.', { Email: 'Format email tidak valid' });
    var rinci = (Array.isArray(p.Rincian) ? p.Rincian : []).slice(0, 12).map(function (x) { return { label: CC.teks(x.label, 60), nominal: CC.angka(x.nominal), satuan: CC.teks(x.satuan, 30) }; }).filter(function (x) { return x.label; });
    if (!rinci.length) throw CC.galat('VALIDATION', 'Isi minimal satu rincian (mis. Gaji Pokok).');
    var st = ['Draf', 'Terkirim', 'Diterima', 'Ditolak'].indexOf(p.Status) > -1 ? p.Status : 'Draf';
    return CC.simpanSurat(ctx, 'offering', p, { KaryawanID: CC.teks(p.KaryawanID), Tanggal: p.Tanggal, Nama: CC.teks(p.Nama, 100), Email: CC.teks(p.Email).toLowerCase(), NoHP: CC.hp08(p.NoHP), Alamat: CC.teks(p.Alamat, 300), Posisi: CC.teks(p.Posisi, 80), Rincian: JSON.stringify(rinci), Catatan: CC.teks(p.Catatan, 1500), Status: st });
  }
});
CC.A['offering.status'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    if (['Draf', 'Terkirim', 'Diterima', 'Ditolak'].indexOf(p.Status) < 0) throw CC.galat('VALIDATION', 'Status tidak dikenal.');
    if (!CC.env.db.get('Offering_Letter', p.id)) throw CC.galat('NOT_FOUND', 'Offering letter tidak ditemukan.');
    CC.env.db.update('Offering_Letter', p.id, { Status: p.Status }); CC.audit(ctx, 'status_offering', 'Offering_Letter', p.id, { status: p.Status }); return { ok: true };
  }
});
CC.A['skk.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Tanggal']); var k = CC.wajibKaryawan(p.KaryawanID);
    return CC.simpanSurat(ctx, 'skk', p, { KaryawanID: k.id, Tanggal: p.Tanggal, Nama: k.Nama, NIK: k.NIK, Jabatan: CC.teks(p.Jabatan, 80) || k.Jabatan, Keperluan: CC.teks(p.Keperluan, 300) });
  }
});
CC.A['pengalaman.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Tanggal', 'AlasanBerhenti']); var k = CC.wajibKaryawan(p.KaryawanID);
    var mulai = p.MasaMulai || k.TanggalMasuk, akhir = p.MasaAkhir || k.TanggalKeluar || p.Tanggal;
    if (akhir && mulai && akhir < mulai) throw CC.galat('VALIDATION', 'Akhir masa kerja sebelum tanggal mulai.', { MasaAkhir: 'Periksa tanggal' });
    var d = { KaryawanID: k.id, TanggalTerbit: p.Tanggal, Nama: k.Nama, Jabatan: CC.teks(p.Jabatan, 80) || k.Jabatan, Departemen: CC.teks(p.Departemen, 80) || k.Divisi, MasaMulai: mulai, MasaAkhir: akhir, AlasanBerhenti: CC.teks(p.AlasanBerhenti, 120), PeriodeKerja: CC.tglPanjang(mulai) + ' s.d. ' + CC.tglPanjang(akhir) };
    if (!p.id) d.RiwayatUnduh = '[]';
    return CC.simpanSurat(ctx, 'pengalaman', p, d);
  }
});
CC.A['phk.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Tanggal', 'TanggalBerakhir']); var db = CC.env.db, k = CC.wajibKaryawan(p.KaryawanID), kt = p.KontrakID ? db.get('Kontrak', p.KontrakID) : null;
    if (p.KontrakID && (!kt || kt.KaryawanID !== k.id)) throw CC.galat('VALIDATION', 'Kontrak tidak cocok dengan karyawan.', { KontrakID: 'Pilih kontrak karyawan ini' });
    var d = { KaryawanID: k.id, KontrakID: kt ? kt.id : '', Tanggal: p.Tanggal, Nama: k.Nama, Jabatan: CC.teks(p.Jabatan, 80) || (kt && kt.Jabatan) || k.Jabatan, NomorPKWT: CC.teks(p.NomorPKWT, 80) || (kt ? kt.Nomor : ''),
      MasaMulai: p.MasaMulai || (kt ? kt.TanggalMulai : ''), MasaAkhir: p.MasaAkhir || (kt ? kt.TanggalAkhir : ''), TanggalBerakhir: p.TanggalBerakhir,
      Judul: CC.teks(p.Judul, 120) || 'Surat Pemberitahuan Berakhirnya PKWT', Perihal: CC.teks(p.Perihal, 160) || 'Pemberitahuan Tidak Diperpanjangnya PKWT', Isi: CC.teks(p.Isi, 4000) || CC.ISI_PHK, Tembusan: CC.teks(p.Tembusan, 500) };
    var r = CC.simpanSurat(ctx, 'phk', p, d);
    if (p.akhiriKontrak && kt && kt.Status === 'Aktif') db.update('Kontrak', kt.id, { Status: 'Diakhiri' });
    if (p.akhiriKontrak && (!k.TanggalKeluar || k.TanggalKeluar > p.TanggalBerakhir)) db.update('Karyawan', k.id, { TanggalKeluar: p.TanggalBerakhir });
    return r;
  }
});
CC.A['surat.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var reg = CC.jenisSurat(p.jenis); if (reg.tabel === 'Kontrak') throw CC.galat('VALIDATION', 'Kontrak tidak dihapus dari sini — gunakan Akhiri kontrak.');
    var r = CC.env.db.get(reg.tabel, p.id); if (!r) throw CC.galat('NOT_FOUND', reg.label + ' tidak ditemukan.');
    if (CC.env.db.all('Resign').some(function (x) { return x.SuratID === r.id; })) throw CC.galat('CONFLICT', 'Surat ini terbit dari persetujuan resign dan tidak bisa dihapus.');
    CC.env.db.remove(reg.tabel, p.id); CC.audit(ctx, 'hapus_' + p.jenis, reg.tabel, p.id, { nomor: r.Nomor }); return { ok: true };
  }
});
CC.A['surat.buatUlang'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) { var j = p.jenis === 'surat' ? 'pengalaman' : p.jenis, reg = CC.jenisSurat(j); if (!CC.env.db.get(reg.tabel, p.id)) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.'); CC.env.db.update(reg.tabel, p.id, { FileID: '' }); CC.antrePdf(j, p.id); return { pesan: 'PDF sedang dibuat ulang.' }; }
});

/* ---------- Unggah PDF bertanda tangan (scan) ---------- */
CC.A['dok.unggah'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var j = p.jenis === 'surat' ? 'pengalaman' : p.jenis, reg = CC.jenisSurat(j), r = CC.env.db.get(reg.tabel, p.id);
    if (!r) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.');
    if (p.hapus) { CC.env.db.update(reg.tabel, p.id, { FileTTD: '' }); CC.audit(ctx, 'hapus_ttd_' + j, reg.tabel, p.id); return { ok: true }; }
    if (!/^data:application\/pdf;base64,/.test(String(p.data || ''))) throw CC.galat('VALIDATION', 'Pilih berkas PDF.', { data: 'Hanya PDF' });
    if (String(p.data).length > 11e6) throw CC.galat('VALIDATION', 'PDF maksimal 8 MB.');
    var id = CC.env.simpanBerkas(p.data, CC.namaBerkas(reg.label + '_' + r.Nomor + '_TTD'), 'Bertanda_Tangan/' + reg.tabel);
    CC.env.db.update(reg.tabel, p.id, { FileTTD: id }); CC.audit(ctx, 'unggah_ttd_' + j, reg.tabel, p.id, { nomor: r.Nomor });
    return { ok: true, pesan: 'PDF bertanda tangan tersimpan.' };
  }
});

/* ---------- Setelan surat (kop, penanda tangan, gambar) ---------- */
CC.SETELAN_SURAT = ['NAMA_PERUSAHAAN', 'ALAMAT_PERUSAHAAN', 'KOTA_PERUSAHAAN', 'KODE_PERUSAHAAN', 'NAMA_DIREKTUR', 'JABATAN_DIREKTUR', 'ALAMAT_DIREKTUR', 'NAMA_PENANDATANGAN', 'PENANDATANGAN',
  'TTD_DIGITAL', 'JAM_KERJA_MINGGU', 'HARI_KERJA_BULAN', 'MASA_PEMBERITAHUAN', 'KOMPENSASI_RESIGN', 'PENYELESAIAN_DI', 'TEMBUSAN_DEFAULT'];
CC.simpanSet = function (k, v) { var db = CC.env.db; v = String(v == null ? '' : v).slice(0, 5000); if (db.get('Pengaturan', k)) db.update('Pengaturan', k, { Nilai: v }); else db.insert('Pengaturan', [{ id: k, Nilai: v, Keterangan: '' }]); };
CC.A['surat.setelan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var ubah = [];
    Object.keys(p.nilai || {}).forEach(function (k) { if (CC.SETELAN_SURAT.indexOf(k) < 0) return; CC.simpanSet(k, p.nilai[k]); ubah.push(k); });
    Object.keys(p.gambar || {}).forEach(function (k) {
      if (!CC.GAMBAR_SURAT[k]) return; var v = String(p.gambar[k] || '');
      if (v === '__HAPUS__') { CC.simpanSet(k, ''); ubah.push(k); return; }
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(v)) throw CC.galat('VALIDATION', CC.GAMBAR_SURAT[k] + ' harus berupa gambar PNG/JPG.');
      if (v.length > 2e6) throw CC.galat('VALIDATION', CC.GAMBAR_SURAT[k] + ' terlalu besar (maks. ±1,4 MB).');
      CC.simpanSet(k, CC.env.simpanBerkas(v, k.toLowerCase(), 'Kop_Surat')); ubah.push(k);
    });
    CC.audit(ctx, 'ubah_setelan_surat', 'Pengaturan', '', { kunci: ubah });
    return { ok: true, pesan: 'Setelan surat disimpan. Klik "Buat ulang PDF" pada surat lama bila ingin memakai kop baru.' };
  }
});
CC.A['surat.gambar'] = ({ roles: ['admin'], fn: function () { var o = {}; Object.keys(CC.GAMBAR_SURAT).forEach(function (k) { o[k] = CC.gambarSet(k); }); return o; } });
CC.A['surat.pratinjau'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var j = p.jenis === 'surat' ? 'pengalaman' : p.jenis, reg = CC.jenisSurat(j), r = CC.env.db.get(reg.tabel, p.id); if (!r) throw CC.galat('NOT_FOUND', 'Dokumen tidak ditemukan.');
    var k = CC.env.db.get('Karyawan', r.KaryawanID);
    return { html: j === 'kontrak' ? CC.htmlKontrak(r, k) : j === 'pengalaman' ? CC.htmlSurat(r, k) : reg.html(r) };
  }
});

/* ---------- Penomoran: pengaturan & daftar nomor terbit ---------- */
CC.A['nomor.data'] = ({
  roles: ['admin'],
  fn: function () {
    var db = CC.env.db, hari = CC.tgl(), kar = {};
    db.all('Karyawan').forEach(function (k) { kar[k.id] = k; });
    var jenis = Object.keys(CC.NOMOR).map(function (j) {
      var a = CC.aturNomor(j), kunci = CC.kunciPeriodeNomor(a.reset, hari);
      return { id: j, label: a.label, ket: a.ket, format: a.format, digit: a.digit, reset: a.reset, periode: kunci, terakhir: CC.angka(a.hitungan[kunci]) || 0, berikut: CC.nomorBaru(j, hari, { jenis: 'PKWT', p: '' }, false), jumlah: db.all(CC.NOMOR[j].tabel).filter(function (x) { return x[CC.NOMOR[j].kolom]; }).length };
    });
    var daftar = [], tambah = function (j, r, tgl, nama, ket) { daftar.push({ jenis: j, label: CC.NOMOR[j].label, nomor: String(r[CC.NOMOR[j].kolom] || ''), tanggal: tgl || '', nama: nama || '', ket: ket || '', id: r.id }); };
    db.all('Karyawan').forEach(function (k) { if (k.NIK) tambah('NIK', k, k.TanggalMasuk, k.Nama, (k.Jabatan || '') + (k.Aktif === false ? ' · nonaktif' : '')); });
    db.all('Kontrak').forEach(function (x) { tambah('KONTRAK', x, x.TanggalSurat || x.TanggalMulai, (kar[x.KaryawanID] || {}).Nama, x.Jenis + ' · ' + (x.Status || '')); });
    db.all('Offering_Letter').forEach(function (x) { tambah('OFFERING', x, x.Tanggal, x.Nama, x.Posisi + ' · ' + (x.Status || 'Draf')); });
    db.all('Surat_Pengalaman_Kerja').forEach(function (x) { tambah('PENGALAMAN', x, x.TanggalTerbit, x.Nama, x.AlasanBerhenti || ''); });
    db.all('Surat_Pemberhentian').forEach(function (x) { tambah('PEMBERHENTIAN', x, x.Tanggal, x.Nama, 'Berakhir ' + (x.TanggalBerakhir || '')); });
    db.all('Surat_Keterangan_Kerja').forEach(function (x) { tambah('SKK', x, x.Tanggal, x.Nama, x.Keperluan || ''); });
    var hit = {}; daftar.forEach(function (d) { var key = d.jenis + '|' + d.nomor; hit[key] = (hit[key] || 0) + 1; });
    daftar.forEach(function (d) { d.ganda = d.nomor && hit[d.jenis + '|' + d.nomor] > 1; });
    daftar.sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)) || String(b.nomor).localeCompare(String(a.nomor)); });
    return { jenis: jenis, daftar: daftar, reset: CC.RESET_NOMOR };
  }
});
CC.A['nomor.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    if (!CC.NOMOR[p.id]) throw CC.galat('VALIDATION', 'Jenis nomor tidak dikenal.');
    var fmt = CC.teks(p.Format, 120); if (fmt.indexOf('{no}') < 0) throw CC.galat('VALIDATION', 'Format wajib memuat {no}.', { Format: 'Wajib memuat {no}' });
    var reset = CC.RESET_NOMOR.indexOf(p.Reset) > -1 ? p.Reset : 'Tahunan', digit = Math.min(8, Math.max(1, CC.angka(p.Digit) || 3));
    var a = CC.aturNomor(p.id), kunci = CC.kunciPeriodeNomor(reset, CC.tgl());
    if (p.Terakhir !== '' && p.Terakhir != null) a.hitungan[kunci] = Math.max(0, Math.floor(CC.angka(p.Terakhir)));
    var d = { Label: a.label, Format: fmt, Digit: digit, Reset: reset, Hitungan: JSON.stringify(a.hitungan), Diubah: CC.waktu() };
    if (a.ada) CC.env.db.update('Penomoran', p.id, d); else { d.id = p.id; CC.env.db.insert('Penomoran', [d]); }
    CC.audit(ctx, 'ubah_penomoran', 'Penomoran', p.id, d);
    return { ok: true, berikut: CC.nomorBaru(p.id, CC.tgl(), { jenis: 'PKWT', p: '' }, false) };
  }
});
