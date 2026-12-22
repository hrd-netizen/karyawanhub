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
/* v1.5: logo perusahaan tidak dipakai lagi; setiap surat dicetak di atas KERTAS KOP (gambar A4 yang dipecah otomatis menjadi
 * bagian atas & bawah saat diunggah, karena bagian tengahnya kosong). */
CC.GAMBAR_SURAT = { KOP_ATAS_ID: 'Kertas kop surat (bagian atas)', KOP_BAWAH_ID: 'Kertas kop surat (bagian bawah)', CAP_ID: 'Cap / stempel perusahaan', TTD_DIREKTUR_ID: 'Tanda tangan direktur', TTD_HRD_ID: 'Tanda tangan HRD' };
CC.gambarSet = function (k) { var id = CC.set(k); if (!id || !CC.env.gambar) return ''; try { return CC.env.gambar(id) || ''; } catch (e) { return ''; } };
CC.ttdDigital = function () { return String(CC.set('TTD_DIGITAL')).toLowerCase() !== 'tidak'; };

/* ---------- Kerangka surat ---------- */
CC.cssSurat = function () {
  return '<style>@page{size:A4;margin:0}body{font-family:"Times New Roman",Times,serif;font-size:11.5pt;color:#111;margin:0;line-height:1.42}' +
    'p{margin:7px 0;text-align:justify}table{border-collapse:collapse}td{vertical-align:top}' +
    '.kops{width:100%;border-bottom:0.6mm solid #2b2b2b;margin-bottom:4mm}.kops td{vertical-align:middle;padding:0 0 1.5mm}' +
    '.kops .nm{font-family:Arial,Helvetica,sans-serif;font-size:19pt;line-height:1.2;font-weight:bold;letter-spacing:.3px}.kops .al{font-family:Arial,Helvetica,sans-serif;font-size:8pt;line-height:1.25;color:#555}' +
    '.jdl{text-align:center;font-weight:bold;font-size:12.5pt;margin:4px 0 0}.u{text-decoration:underline}.nos{text-align:center;margin:0 0 16px}.b{font-weight:bold}' +
    'table.f td{padding:2px 4px}table.f td.k{width:150px}table.f td.t{width:10px}.ttd{width:100%;margin-top:18px}.ttd td{padding:0}.ttdimg{height:70px}.ttdimg img{height:66px}' +
    '.kecil{font-size:9.5pt}.ind{padding-left:28px}ol,ul{margin:4px 0 4px 0;padding-left:24px}li{margin:2px 0}</style>';
};
/* v1.4.1: gaya khusus kontrak. Semua jarak hanya margin/padding BAWAH (tanpa margin atas) dalam mm, sehingga tinggi blok
 * dapat dijumlahkan persis; ukuran huruf & spasi baris ditulis ulang pada sel tabel (mode quirks tidak mewariskannya). */
CC.cssKontrak = function () {
  var T = CC.TATA_KONTRAK, f = 'font-size:' + T.pt + 'pt;line-height:' + T.lh;
  return '<style>.lbr{width:210mm}td.la,td.lb{padding:0}td.lb{vertical-align:bottom}.la img,.lb img{display:block}td.kt{vertical-align:top}' +
    '.kt,.kt td{' + f + '}.kt p{margin:0 0 ' + T.p + 'mm;text-align:justify}.kt p.ind{padding-left:' + T.ind + 'mm}' +
    '.kt .jdl{font-size:' + T.jdlPt + 'pt;line-height:1.3;margin:0}.kt .nos{margin:0 0 ' + T.jdlBawah + 'mm}' +
    '.kt .psl{text-align:center;font-weight:bold;font-size:' + T.pt + 'pt;line-height:' + T.pslLh + ';margin:0;padding:' + T.pslAtas + 'mm 0 ' + T.pslBawah + 'mm}.kt .psl.awal{padding-top:0}' +
    '.kt table.ay{width:100%;margin:0 0 ' + T.ay + 'mm}.kt table.ay td{padding:0;text-align:justify}.kt table.ay td.n{width:' + T.nAy + 'mm;white-space:nowrap}' +
    '.kt ol{margin:' + T.ol + 'mm 0 0;padding-left:' + T.olKiri + 'mm}.kt li{margin:0}' +
    '.kt table.idt{width:100%;margin:0 0 ' + T.p + 'mm}.kt table.idt td{padding:0}.kt table.idt td.no{width:' + T.idt[0] + 'mm}.kt table.idt td.k{width:' + T.idt[1] + 'mm}.kt table.idt td.t{width:' + T.idt[2] + 'mm}' +
    '.kt table.upah{width:100%;margin:' + T.ol + 'mm 0 0}.kt table.upah td{padding:0}.kt table.upah td.no{width:' + T.upah[0] + 'mm}.kt table.upah td.k{width:' + T.upah[1] + 'mm}.kt table.upah td.t{width:' + T.upah[2] + 'mm}' +
    '.kt table.tgl{margin:' + T.tglAtas + 'mm 0 0}.kt table.tgl td{padding:0}.kt table.tgl td.k{width:22mm}.kt table.tgl td.t{width:4mm}' +
    '.kt .ttd{width:100%;margin-top:' + T.ttdAtas + 'mm}.kt .ttd td{padding:0;width:50%}.kt .ttdimg{height:' + T.ttdGbr + 'mm}.kt .ttdimg img{height:' + (T.ttdGbr - 1) + 'mm}' +
    '.kaki{width:100%}.kaki td{vertical-align:bottom;padding:0;line-height:1.2}.kaki .hl{font-size:8.5pt}.kaki .jd{font-size:6.5pt;font-style:italic;color:#555}' +
    '.kaki .pr{text-align:right;font-size:6.5pt;font-style:italic;padding:0 1.5mm 0.6mm 0}.kaki .kp{width:13mm;padding-left:1.5mm}.kaki .kp div{border:0.3mm solid #333;height:10mm;font-size:5pt;padding:0.5mm;line-height:1.1;color:#444}' +
    '.kt table.kv td{padding:0}.kt.srt,.kt.srt td{line-height:' + T.lhS + '}</style>';
};
/* v1.4.1: ukuran asli gambar dibaca dari kepala berkas (PNG/JPEG/GIF/WebP) agar <img> diberi lebar & tinggi pasti.
 * Pengubah HTML→PDF Apps Script tidak melebarkan sel tabel mengikuti gambar, sehingga logo tanpa ukuran bisa hilang. */
CC.b64Awal = function (s, n) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', P = {}, out = [], buf = 0, bit = 0;
  for (var q = 0; q < 64; q++) P[A.charAt(q)] = q;
  for (var i = 0; i < s.length && out.length < n; i++) { var v = P[s.charAt(i)]; if (v === undefined) continue; buf = (buf << 6) | v; bit += 6; if (bit >= 8) { bit -= 8; out.push((buf >> bit) & 255); buf &= (1 << bit) - 1; } }
  return out;
};
CC.ukuranGambar = function (src) {
  var m = String(src || '').match(/^data:image\/[\w+.-]+;base64,(.*)$/); if (!m) return null;
  var b = CC.b64Awal(m[1].slice(0, 90000), 65000), u16 = function (i) { return (b[i] << 8) | b[i + 1]; }, le16 = function (i) { return b[i] | (b[i + 1] << 8); };
  if (b[0] === 137 && b[1] === 80) return { w: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, h: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0 };
  if (b[0] === 71 && b[1] === 73) return { w: le16(6), h: le16(8) };
  if (b[0] === 255 && b[1] === 216) {
    for (var i = 2; i + 9 < b.length;) {
      if (b[i] !== 255) { i++; continue; }
      var mk = b[i + 1]; if (mk >= 192 && mk <= 207 && mk !== 196 && mk !== 200 && mk !== 204) return { w: u16(i + 7), h: u16(i + 5) };
      i += 2 + u16(i + 2);
    }
    return null;
  }
  if (b[8] === 87 && b[9] === 69 && b[12] === 86) {   // WEBP
    if (b[15] === 88) return { w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) };
    if (b[15] === 32) return { w: le16(26) & 16383, h: le16(28) & 16383 };
    if (b[15] === 76) return { w: 1 + (((b[22] & 63) << 8) | b[21]), h: 1 + (((b[24] & 15) << 10) | (b[23] << 2) | ((b[22] & 192) >> 6)) };
  }
  return null;
};
/* <img> dengan tinggi tetap (mm) dan lebar mengikuti rasio asli, dibatasi maksLebar (mm) */
CC.imgUkuran = function (src, tinggi, maksLebar) {
  var u = CC.ukuranGambar(src), r = u && u.w && u.h ? u.w / u.h : 1.6, h = tinggi, w = h * r;
  if (maksLebar && w > maksLebar) { w = maksLebar; h = w / r; }
  var px = function (mm) { return Math.round(mm * 3.7795); };
  return { w: w, h: h, html: '<img src="' + src + '" width="' + px(w) + '" height="' + px(h) + '" style="width:' + w.toFixed(1) + 'mm;height:' + h.toFixed(1) + 'mm">' };
};
/* Kertas kop: <img> bagian atas & bawah selebar halaman (210 mm) dengan tinggi pasti dari ukuran asli gambar.
 * Belum diunggah → kop teks sederhana (nama & alamat perusahaan, tanpa logo). */
CC.imgPenuh = function (src) {
  var u = CC.ukuranGambar(src), h = u && u.w && u.h ? 210 * u.h / u.w : 30, px = function (mm) { return Math.round(mm * 3.7795); };
  return { h: h, html: '<img src="' + src + '" width="' + px(210) + '" height="' + px(h) + '" style="display:block;width:210mm;height:' + h.toFixed(2) + 'mm">' };
};
CC.kertasKop = function () {
  var T = CC.TATA_KONTRAK, a = CC.gambarSet('KOP_ATAS_ID'), b = CC.gambarSet('KOP_BAWAH_ID'), atas, bawah;
  if (a) atas = CC.imgPenuh(a);
  else {
    var nm = CC.esc(CC.set('NAMA_PERUSAHAAN')), al = String(CC.set('ALAMAT_PERUSAHAAN') || '');
    atas = { h: 14 + CC.tinggiBaris(19, 1.2) + (al ? Math.ceil(al.length / 95) * CC.tinggiBaris(8, 1.25) : 0) + 2.1 + 4,
      html: '<div style="padding:14mm ' + T.kanan + 'mm 0 ' + T.kiri + 'mm"><table class="kops"><tr><td><div class="nm">' + nm + '</div>' + (al ? '<div class="al">' + CC.esc(al) + '</div>' : '') + '</td></tr></table></div>' };
  }
  bawah = b ? CC.imgPenuh(b) : { h: 12, html: '<div style="height:12mm"></div>' };
  return { atas: atas.html, tAtas: atas.h, bawah: bawah.html, tBawah: bawah.h, gambar: !!(a || b) };
};
CC.baris = function (rows, kelas) {
  return '<table class="f' + (kelas ? ' ' + kelas : '') + '">' + rows.map(function (r) { return '<tr><td class="k">' + r[0] + '</td><td class="t">:</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
};
/* Blok tanda tangan satu orang. o: {atas, perusahaan, gambar:'TTD_HRD_ID'|'TTD_DIREKTUR_ID', nama, jabatan} */
CC.blokTtd = function (o) {
  var img = '';
  if (o.gambar && CC.ttdDigital()) { var cap = CC.gambarSet('CAP_ID'), tt = CC.gambarSet(o.gambar); img = (cap ? '<img src="' + cap + '">' : '') + (tt ? '<img src="' + tt + '"' + (cap ? ' style="margin-left:-34px"' : '') + '>' : ''); }
  return (o.atas ? '<div>' + o.atas + '</div>' : '') + (o.perusahaan ? '<div>' + CC.esc(CC.set('NAMA_PERUSAHAAN')) + '</div>' : '') + (o.kosong ? new Array(o.kosong + 1).join('<div>&nbsp;</div>') : '') +
    '<div class="ttdimg">' + img + '</div><div class="u' + (o.tebal ? ' b' : '') + '">' + (CC.esc(o.nama || '') || '&nbsp;') + '</div><div>' + (CC.esc(o.jabatan || '') || '&nbsp;') + '</div>';
};
CC.hrd = function () { return { nama: CC.set('NAMA_PENANDATANGAN'), jabatan: CC.set('PENANDATANGAN') }; };
CC.direktur = function () { return { nama: CC.set('NAMA_DIREKTUR'), jabatan: CC.set('JABATAN_DIREKTUR') }; };
CC.rpSurat = function (n) { return 'Rp. ' + Math.round(CC.angka(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
CC.tebalMarkup = function (s) { return String(s).replace(/\*\*([^*]+?)\*\*/g, '<b>$1</b>'); };
CC.paragraf = function (teks, v) {
  return String(teks || '').split(/\n\s*\n/).map(function (x) { x = x.trim(); if (!x) return ''; return '<p>' + CC.esc(x).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }).replace(/\n/g, '<br>') + '</p>'; }).join('');
};

/* ---------- PKWT / PKWTT (13 pasal, kolom paraf di setiap halaman) ----------
 * v1.4: Pasal 4 memuat paket gaji yang DIBEKUKAN di Kontrak.Komponen (gaji pokok proyek, gaji standby, tunjangan tetap,
 * uang makan). Baris bernilai 0 / kosong tidak dicetak, huruf a, b, c… dan nomor ayat menyesuaikan.
 * Data pihak kedua yang kosong juga tidak dicetak. Ayat ditulis (1), (2), … dengan indentasi gantung. */
CC.lamaBulan = function (a, b) { if (!a || !b) return 0; return Math.max(1, Math.round((CC.keTanggal(b) - CC.keTanggal(a)) / 864e5 / 30.4375)); };
CC.SATUAN_KONTRAK = { 'Bulanan': 'per bulan', 'Per hari hadir': 'per hari hadir', 'Per hari proyek': 'per hari proyek', 'Per hari standby': 'per hari standby' };
/* Baris rincian upah kontrak dari snapshot paket: [[label, nilai]] — hanya yang terisi */
CC.barisUpahKontrak = function (snap) {
  snap = snap || {}; var rows = [], gp = CC.angka(snap.gp), gs = CC.angka(snap.gs);
  if (gp) rows.push(['Gaji Pokok Proyek', CC.rpSurat(gp) + ' per bulan']);
  if (gs) rows.push(['Gaji Standby', CC.rpSurat(gs) + ' per bulan']);
  var urut = function (n) { var i = CC.TUNJANGAN_KONTRAK.indexOf(n); return i < 0 ? 99 : i; };
  (snap.tunjangan || []).filter(function (t) { return t && t.Nama && CC.angka(t.Nominal); })
    .sort(function (a, b) { return urut(a.Nama) - urut(b.Nama) || String(a.Nama).localeCompare(String(b.Nama)); })
    .forEach(function (t) { rows.push([CC.esc(t.Nama), CC.rpSurat(t.Nominal) + ' ' + (CC.SATUAN_KONTRAK[t.Basis] || 'per bulan')]); });
  var um = snap.um || {};
  if (um.proyek || um.standby) rows.push(['Uang Makan', 'Sesuai tarif lokasi penempatan' + (um.proyek && um.standby ? ' (proyek &amp; standby)' : um.proyek ? ' (saat proyek)' : ' (saat standby)') + ', per hari hadir']);
  return rows;
};
/* v1.4.1: halaman kontrak disusun MENGALIR. Isi dipecah menjadi blok (judul, identitas, judul pasal, ayat, tanda tangan).
 * Tinggi tiap blok dihitung dari jumlah baris hasil pemenggalan kata dengan lebar huruf Times New Roman yang sebenarnya
 * (tabel lebar di bawah, per 1000 em; sama dengan Liberation Serif/Tinos). Blok lalu diisikan berurutan ke halaman:
 * pasal berikutnya langsung menyambung bila masih ada ruang. Judul pasal selalu ikut ayat pertamanya, dan Pasal 13 tidak
 * dipisah dari tanda tangan. Setiap halaman tetap memuat kop (logo) dan kolom paraf. Satuan mm, halaman A4. */
CC.TATA_KONTRAK = {
  pt: 11.5, lh: 1.4, kiri: 21, kanan: 21, lebar: 168, halaman: 296, celahAtas: 7, aman: 6, kakiParaf: 14, kakiNomor: 6.5,   // kaki = baris nomor halaman (+ kotak paraf PKWT) di atas kop bawah   // lebar = 210 − kiri − kanan (sejajar garis kop); aman = bawaan bila setelan KONTRAK_CADANGAN_MM kosong
  pS: 3.2, lhS: 1.25,   // surat selain kontrak: jarak antarparagraf (mm) & spasi baris (mendekati spasi tunggal templat Word)
  p: 2.2, ay: 1.3, ind: 8, nAy: 8, ol: 0.8, olKiri: 6.5, idt: [7, 44, 4], upah: [6, 48, 4],
  pslLh: 1.25, pslAtas: 3.4, pslBawah: 1.4, jdlPt: 12.5, jdlBawah: 4.5, tglAtas: 2.5, ttdAtas: 4, ttdGbr: 18.5
};
CC.LEBAR_HURUF = {
  r: '6y99bcdwdwn5lm509999dwfo6y996y7qdwdwdwdwdwdwdwdwdwdw7q7qfofofoccplk2ijijk2gzfgk2k299atk2gzopk2k2fgk2ijfggzk2k2q8k2k2gz997q99d1dw99ccdwccdwcc99dwdw7q7qdw7qlmdwdwdwdw99at7qdwdwk2dwdwccdc5kdcf1',
  b: '6y99ffdwdwrsn57q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwpuk2ijk2k2ijgzlmlmatdwlmijq8k2lmgzlmk2fgijk2k2rsk2k2ij997q99g5dw99dwfgccfgcc99dwfg7q99fg7qn5fgdwfgfgccat99fgdwk2dwdwccay64ayeg'
};
CC._lebar = null;
CC.lebarHuruf = function (c, tebal) {
  if (!CC._lebar) {
    var d = function (s) { var o = []; for (var i = 0; i < s.length; i += 2) o.push(parseInt(s.substr(i, 2), 36)); return o; };
    CC._lebar = { r: d(CC.LEBAR_HURUF.r), b: d(CC.LEBAR_HURUF.b) };
  }
  var k = c.charCodeAt(0), t = CC._lebar[tebal ? 'b' : 'r'];
  return k >= 32 && k < 127 ? t[k - 32] : k === 160 ? 250 : k === 183 ? 250 : k === 8211 ? 500 : k === 8212 ? 1000 : 560;
};
CC.teksPolos = function (x) { return String(x || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, 'x').replace(/\s+/g, ' ').trim(); };
/* Jumlah baris teks HTML sederhana (<b>, <br>) pada lebar lebarMm, ukuran pt. Pemenggalan serakah seperti peramban,
 * boleh memotong sesudah tanda hubung. Dibuat sedikit hati-hati (lebar efektif −0,3 mm). */
CC.jumlahBaris = function (html, lebarMm, pt, tebalSemua) {
  var s = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/?(?:strong)>/gi, function (m) { return m.replace('strong', 'b'); });
  var em = pt * 0.352778 / 1000, W = lebarMm - 0.3, tebal = !!tebalSemua, baris = 1, x = 0, kata = [], seg = 0, adaSeg = false;
  var ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '\u00b7', ndash: '\u2013', mdash: '\u2014' };
  var tutupSeg = function () { if (adaSeg) { kata.push(seg); seg = 0; adaSeg = false; } };
  var taruhKata = function () {
    tutupSeg(); if (!kata.length) return;
    var total = kata.reduce(function (a, b) { return a + b; }, 0), sp = 250 * em;
    if (x === 0) x = 0; else if (x + sp + total <= W) { x += sp + total; kata = []; return; }
    else {
      var acc = x + sp, i = 0;
      while (i < kata.length - 1 && acc + kata[i] <= W) { acc += kata[i]; i++; }
      if (i > 0) kata = kata.slice(i);
      baris++; x = 0;
    }
    kata.forEach(function (w) { if (x > 0 && x + w > W) { baris++; x = 0; } x += w; });
    kata = [];
  };
  var i = 0, n = s.length;
  while (i < n) {
    var c = s.charAt(i);
    if (c === '<') { var j = s.indexOf('>', i); if (j < 0) j = n - 1; var tag = s.slice(i + 1, j).toLowerCase(); if (/^b(\s|$)/.test(tag)) tebal = true; else if (tag === '/b') tebal = !!tebalSemua; i = j + 1; continue; }
    if (c === '&') { var m = s.slice(i).match(/^&([a-z]+|#\d+);/i); if (m) { c = m[1].charAt(0) === '#' ? String.fromCharCode(+m[1].slice(1)) : (ent[m[1].toLowerCase()] || '?'); i += m[0].length - 1; } }
    i++;
    if (c === '\n') { taruhKata(); baris++; x = 0; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { taruhKata(); continue; }
    seg += CC.lebarHuruf(c, tebal) * em; adaSeg = true;
    if (c === '-' && /[A-Za-z]/.test(s.charAt(i))) tutupSeg();
  }
  taruhKata();
  return baris;
};
/* Tinggi baris (mm) untuk ukuran pt & spasi lh */
CC.tinggiBaris = function (pt, lh) { return pt * lh * 0.352778; };
/* Tinggi isi sel ayat: teks utama + daftar <ol><li> + tabel rincian upah (bila ada) */
CC.tinggiAyat = function (x, lebar) {
  var T = CC.TATA_KONTRAK, LH = CC.tinggiBaris(T.pt, T.lh), s = String(x), utama = s.split(/<ol|<table/)[0], t = CC.jumlahBaris(utama, lebar, T.pt) * LH;
  var lis = s.match(/<li>[\s\S]*?<\/li>/g) || [];
  if (lis.length) t += T.ol + lis.reduce(function (a, li) { return a + CC.jumlahBaris(li.replace(/<\/?li>/g, ''), lebar - T.olKiri, T.pt) * LH; }, 0);
  var rows = s.match(/<tr><td class="no">[\s\S]*?<\/tr>/g) || [];
  if (rows.length && /class="f upah"/.test(s)) {
    var wNil = lebar - T.upah[0] - T.upah[1] - T.upah[2];
    t += T.ol + rows.reduce(function (a, r) { var c = r.match(/<td[^>]*>([\s\S]*?)<\/td>/g) || []; var isi = function (k) { return (c[k] || '').replace(/^<td[^>]*>|<\/td>$/g, ''); };
      return a + Math.max(CC.jumlahBaris(isi(1), T.upah[1], T.pt), CC.jumlahBaris(isi(3), wNil, T.pt)) * LH; }, 0);
  }
  var lain = s.match(/<div class="ind">[\s\S]*?<\/div>/g) || [];
  lain.forEach(function (d) { t += CC.jumlahBaris(d, lebar - T.ind, T.pt) * LH; });
  return t;
};
/* Susun blok ke halaman. Blok {h, t, t0, ikat}: t0 = tinggi bila blok berada paling atas halaman; ikat = harus satu
 * halaman dengan blok sesudahnya. Grup yang terikat dipindah utuh ke halaman baru bila tidak muat. */
CC.susunHalaman = function (blok, kapasitas) {
  var hal = [[]], sisa = kapasitas, grup = [], g = [];
  blok.forEach(function (b) { g.push(b); if (!b.ikat) { grup.push(g); g = []; } });
  if (g.length) grup.push(g);
  var baru = function () { hal.push([]); sisa = kapasitas; };
  var tinggi = function (b, atas) { return atas && b.t0 != null ? b.t0 : b.t; };
  var taruh = function (b) { var atas = !hal[hal.length - 1].length; if (!atas && b.t > sisa) { baru(); atas = true; } hal[hal.length - 1].push(b); sisa -= tinggi(b, atas); };
  grup.forEach(function (gr) {
    var atas = !hal[hal.length - 1].length, tg = gr.reduce(function (s, b, i) { return s + tinggi(b, atas && !i); }, 0);
    if (!atas && tg > sisa) { var tgBaru = gr.reduce(function (s, b, i) { return s + tinggi(b, !i); }, 0); if (tgBaru <= kapasitas) baru(); }
    gr.forEach(taruh);
  });
  return hal;
};
CC.blokKontrak = function (kt, k) {
  k = k || {}; var E = CC.esc, T = CC.TATA_KONTRAK, LH = CC.tinggiBaris(T.pt, T.lh), W = T.lebar, wAy = W - T.nAy;
  var pkwtt = kt.Jenis === 'PKWTT', S = pkwtt ? 'PKWTT' : 'PKWT', JUDUL = pkwtt ? 'PERJANJIAN KERJA WAKTU TIDAK TERTENTU' : 'PERJANJIAN KERJA WAKTU TERTENTU';
  var P1 = '<b>PIHAK PERTAMA</b>', P2 = '<b>PIHAK KEDUA</b>', pt = E(CC.set('NAMA_PERUSAHAAN')), alamatPt = E(CC.set('ALAMAT_PERUSAHAAN')), dir = CC.direktur();
  var kedudukan = alamatPt ? ' yang berkedudukan di ' + alamatPt : '';
  var tglSurat = kt.TanggalSurat || kt.TanggalMulai || CC.tgl(), jabatan = E(kt.Jabatan || k.Jabatan || '-');
  var snap = CC.snapshotKontrak ? CC.snapshotKontrak(kt) : { gp: kt.GajiProyek, gs: kt.GajiStandby, tunjangan: [] };
  var upah = CC.barisUpahKontrak(snap), huruf = 'abcdefghijklmnopqrstuvwxyz';
  var adaHarian = (snap.tunjangan || []).some(function (t) { return CC.angka(t.Nominal) && /^Per hari/.test(t.Basis); });
  var bl = [], tb = function (h, t, ikat, t0) { bl.push({ h: h, t: t, t0: t0, ikat: !!ikat }); };
  var para = function (x, kelas, ikat) { tb('<p' + (kelas ? ' class="' + kelas + '"' : '') + '>' + x + '</p>', CC.jumlahBaris(x, kelas === 'ind' ? W - T.ind : W, T.pt) * LH + T.p, ikat); };
  /* ayat: isi kosong dilewati sehingga nomor tetap berurutan */
  var pasal = function (n, judul, daftar) {
    var tj = CC.jumlahBaris('Pasal ' + n + '<br>' + judul, W, T.pt, true) * CC.tinggiBaris(T.pt, T.pslLh) + T.pslBawah;
    tb('<div class="psl">Pasal ' + n + '<br>' + judul + '</div>', tj + T.pslAtas, true, tj);
    var isi = (Array.isArray(daftar) ? daftar : [daftar]).filter(function (x) { return x; });
    if (isi.length === 1) { tb('<p>' + isi[0] + '</p>', CC.tinggiAyat(isi[0], W) + T.p, n === 13); return; }
    isi.forEach(function (x, i) { tb('<table class="ay"><tr><td class="n">(' + (i + 1) + ')</td><td>' + x + '</td></tr></table>', CC.tinggiAyat(x, wAy) + T.ay, false); });
  };
  var identitas = function (no, rows) {
    rows = rows.filter(function (r) { return r[1] !== '' && r[1] != null; });
    var wNil = W - T.idt[0] - T.idt[1] - T.idt[2];
    var t = rows.reduce(function (s, r) { return s + Math.max(CC.jumlahBaris(r[0], T.idt[1], T.pt), CC.jumlahBaris(r[1], wNil, T.pt)) * LH; }, T.p);
    tb('<table class="f idt">' + rows.map(function (r, i) { return '<tr><td class="no">' + (i ? '' : no + '.') + '</td><td class="k">' + r[0] + '</td><td class="t">:</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>', t, true);
  };
  var ttl = (k.TempatLahir ? E(k.TempatLahir) : '') + (k.TempatLahir && k.TanggalLahir ? ', ' : '') + (k.TanggalLahir ? CC.tglPanjang(k.TanggalLahir) : '');
  /* --- pembuka --- */
  tb('<div class="jdl">' + JUDUL + '</div><div class="nos">Nomor: ' + E(kt.Nomor) + '</div>',
    CC.jumlahBaris(JUDUL, W, T.jdlPt, true) * CC.tinggiBaris(T.jdlPt, 1.3) + CC.jumlahBaris('Nomor: ' + E(kt.Nomor), W, T.pt) * LH + T.jdlBawah, true);
  para('Yang bertanda tangan di bawah ini:', '', true);
  identitas(1, [['Nama', E(dir.nama)], ['Jabatan', E(dir.jabatan)], ['Alamat', E(CC.set('ALAMAT_DIREKTUR'))]]);
  para('Dalam hal ini bertindak untuk dan atas nama direksi ' + pt + kedudukan + ', selanjutnya disebut ' + P1 + '.', 'ind');
  identitas(2, [['Nama', E(k.Nama || '')], ['NIK Karyawan', E(k.NIK || '')], ['Tempat, tanggal lahir', ttl], ['Jenis kelamin', E(k.JenisKelamin || '')], ['Agama', E(k.Agama || '')], ['Alamat', E(k.Alamat || '')], ['No. KTP / SIM', E(k.NoKTP || '')]]);
  para('Dalam hal ini bertindak untuk dan atas nama diri pribadi, selanjutnya disebut ' + P2 + '.', 'ind');
  para(P1 + ' dan ' + P2 + ' secara bersama-sama disebut <b>PARA PIHAK</b>. PARA PIHAK sepakat untuk mengadakan ' + (pkwtt ? 'Perjanjian Kerja Waktu Tidak Tertentu' : 'Perjanjian Kerja Waktu Tertentu') + ' (' + S + ') dengan ketentuan sebagai berikut.');
  /* --- pasal --- */
  pasal(1, 'MASA KERJA', [
    P1 + ' menyatakan menerima ' + P2 + ' sebagai karyawan ' + (pkwtt ? 'tetap (waktu tidak tertentu)' : 'kontrak waktu tertentu') + ' dengan jabatan <b>' + jabatan + '</b> di ' + pt + kedudukan + ', dan ' + P2 + ' menyatakan kesediaannya.',
    pkwtt ? S + ' ini berlaku sejak tanggal ' + CC.tglPanjang(kt.TanggalMulai) + ' untuk waktu tidak tertentu.' : S + ' ini berlaku selama ' + CC.lamaBulan(kt.TanggalMulai, kt.TanggalAkhir) + ' bulan, terhitung sejak tanggal ' + CC.tglPanjang(kt.TanggalMulai) + ' sampai dengan tanggal ' + CC.tglPanjang(kt.TanggalAkhir) + '.',
    'Selama jangka waktu tersebut masing-masing pihak dapat memutuskan hubungan kerja dengan pemberitahuan tertulis paling lambat ' + E(CC.set('MASA_PEMBERITAHUAN')) + ' hari kerja sebelumnya.',
    pkwtt ? '' : S + ' ini dapat diperpanjang apabila ' + P1 + ' masih membutuhkan ' + P2 + ' dan ' + P2 + ' menyatakan kesediaannya.']);
  pasal(2, 'TATA TERTIB PERUSAHAAN', [
    P2 + ' bersedia mematuhi dan menaati seluruh peraturan dan tata tertib perusahaan yang ditetapkan ' + P1 + '.',
    'Pelanggaran terhadap peraturan tersebut dapat mengakibatkan ' + P2 + ' dijatuhi:<ol type="a"><li>skorsing;</li><li>Pemutusan Hubungan Kerja (PHK); atau</li><li>sanksi lain sesuai peraturan perundang-undangan yang berlaku.</li></ol>']);
  pasal(3, 'JAM KERJA', [
    'Sesuai peraturan ketenagakerjaan yang berlaku, jam kerja efektif perusahaan ditetapkan ' + E(CC.set('JAM_KERJA_MINGGU')) + ' jam per minggu dengan ' + E(CC.set('HARI_KERJA_BULAN')) + ' hari kerja dalam satu bulan.',
    'Waktu kerja, jam kerja, dan jam istirahat mengikuti jadwal yang berlaku di wilayah/lokasi tempat ' + P2 + ' ditugaskan oleh ' + P1 + '.']);
  var rincian = '<table class="f upah">' + upah.map(function (r, i) { return '<tr><td class="no">' + huruf.charAt(i) + '.</td><td class="k">' + r[0] + '</td><td class="t">:</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
  pasal(4, 'UPAH', [
    P1 + ' memberikan upah kepada ' + P2 + ' dengan rincian sebagai berikut:' + (upah.length ? rincian : '<div class="ind">(rincian upah belum diisi)</div>'),
    CC.angka(snap.gp) && CC.angka(snap.gs) ? 'Gaji pokok dibayarkan per hari kalender sesuai status penempatan ' + P2 + ' (proyek atau standby), yaitu gaji bulanan status tersebut dibagi jumlah hari kalender pada bulan berjalan.' : '',
    adaHarian ? 'Tunjangan yang dihitung per hari dibayarkan sesuai jumlah hari yang memenuhi syarat dalam bulan berjalan; tunjangan bulanan dibayarkan setiap bulan selama ' + P2 + ' bekerja.' : '',
    'Upah dibayarkan melalui transfer bank, sehingga ' + P2 + ' wajib memiliki rekening bank atas nama sendiri.',
    P1 + ' berhak menempatkan ' + P2 + ' untuk melaksanakan tugas di seluruh wilayah Indonesia dengan Point of Hire (POH) ' + E(kt.POH || CC.set('KOTA_PERUSAHAAN')) + '.',
    P1 + ' tidak membayar apa pun selain yang diatur dalam ' + S + ' ini, dan ' + P2 + ' tidak berhak atas apa pun selain yang diatur dalam ' + S + ' ini.']);
  pasal(5, 'JAMINAN SOSIAL', P1 + ' mengikutsertakan ' + P2 + ' dalam program BPJS Ketenagakerjaan dan BPJS Kesehatan sesuai syarat dan ketentuan yang berlaku di perusahaan. Apabila ' + P2 + ' tidak melengkapi data yang disyaratkan sehingga tidak dapat didaftarkan, hal tersebut sepenuhnya menjadi tanggung jawab ' + P2 + '.');
  pasal(6, 'CUTI', [
    'Hak cuti timbul setelah ' + P2 + ' mempunyai masa kerja 12 (dua belas) bulan secara terus-menerus.',
    'Setelah memenuhi ketentuan ayat (1), ' + P2 + ' berhak atas cuti tahunan selama ' + (CC.angka(k.KuotaCuti) || CC.setAngka('KUOTA_CUTI_DEFAULT') || 12) + ' hari kerja setiap tahun.',
    'Permohonan cuti diajukan secara tertulis paling lambat 7 (tujuh) hari sebelumnya dan wajib mendapat persetujuan atasan langsung.']);
  pasal(7, 'KONFLIK KEPENTINGAN', [
    P1 + ' berhak mengambil keputusan dan/atau kebijakan untuk mencegah timbulnya konflik kepentingan antara:<ol type="a"><li>' + P2 + ' dengan manajemen atau karyawan lain; dan/atau</li><li>' + P2 + ' dengan pelanggan, klien, atau vendor perusahaan.</li></ol>',
    P2 + ' tidak diperkenankan bertindak untuk dan/atau atas nama ' + P1 + ' tanpa izin tertulis dari ' + P1 + '.']);
  pasal(8, 'PEMUTUSAN HUBUNGAN KERJA', [
    'Dengan memperhatikan peraturan ketenagakerjaan yang berlaku, ' + P1 + ' dapat mengakhiri hubungan kerja apabila ' + P2 + ' melanggar perjanjian ini.',
    'Dalam hal terjadi Pemutusan Hubungan Kerja, ' + P2 + ' wajib mengembalikan seluruh barang milik perusahaan yang dipercayakan kepadanya.',
    P2 + ' juga wajib menyelesaikan seluruh kewajiban administrasi keuangan, seperti utang atau pinjaman kepada perusahaan.']);
  pasal(9, 'PENGUNDURAN DIRI', [
    'Apabila ' + P2 + ' mengundurkan diri atau membatalkan secara sepihak perjanjian yang telah ditandatangani, ' + P2 + ' wajib memberikan kompensasi sebesar ' + E(CC.set('KOMPENSASI_RESIGN')) + '.',
    'Pengunduran diri secara baik ditunjukkan dengan:<ol type="a"><li>mengajukan surat permohonan pengunduran diri sesuai Pasal 1 ayat (3); dan</li><li>tetap melaksanakan tugas sampai tanggal pengunduran diri berlaku, menyerahkan barang yang dipercayakan, serta menyelesaikan kewajiban administrasi keuangan.</li></ol>']);
  pasal(10, 'BERAKHIRNYA PERJANJIAN', 'Selain sebab yang diatur dalam perjanjian ini, perjanjian kerja berakhir dengan sendirinya apabila ' + P2 + ' meninggal dunia.');
  pasal(11, 'KEADAAN MEMAKSA (FORCE MAJEURE)', 'Perjanjian kerja ini batal dengan sendirinya apabila terjadi keadaan memaksa, seperti bencana alam, pemberontakan, perang, huru-hara, kerusuhan, atau kebijakan pemerintah yang mengakibatkan perjanjian ini tidak mungkin dilaksanakan.');
  pasal(12, 'PENYELESAIAN PERSELISIHAN', [
    'Perselisihan antara PARA PIHAK diselesaikan secara musyawarah untuk mencapai mufakat.',
    'Apabila musyawarah sebagaimana dimaksud ayat (1) tidak mencapai kesepakatan, PARA PIHAK sepakat menyelesaikannya melalui ' + E(CC.set('PENYELESAIAN_DI')) + '.']);
  pasal(13, 'PENUTUP', 'Demikian perjanjian ini dibuat, disetujui, dan ditandatangani PARA PIHAK dalam keadaan sadar tanpa paksaan dari pihak mana pun, dibuat rangkap 2 (dua) bermeterai cukup dengan kekuatan hukum yang sama, masing-masing untuk ' + P1 + ' dan ' + P2 + '.');
  /* --- tempat & tanggal + tanda tangan (tinggi: baris teks + ruang tanda tangan) --- */
  var nmPt = E(CC.set('NAMA_PERUSAHAAN')), wT = W / 2, bk = function (x) { return CC.jumlahBaris(x, wT, T.pt); };
  var kiri = 1 + (nmPt ? bk(nmPt) : 0) + bk(E(dir.nama || '')) + bk(E(dir.jabatan || '')), kanan = 2 + bk(E(k.Nama || '')) + 1;
  tb('<table class="f tgl"><tr><td class="k">Dibuat di</td><td class="t">:</td><td>' + E(CC.set('KOTA_PERUSAHAAN')) + '</td></tr><tr><td class="k">Tanggal</td><td class="t">:</td><td>' + CC.tglPanjang(tglSurat) + '</td></tr></table>' +
    '<table class="ttd"><tr><td>' + CC.blokTtd({ atas: '<b>PIHAK PERTAMA</b>', perusahaan: true, gambar: 'TTD_DIREKTUR_ID', nama: dir.nama, jabatan: dir.jabatan }) + '</td>' +
    '<td><div><b>PIHAK KEDUA</b></div><div>&nbsp;</div><div class="ttdimg"></div><div class="u">' + (E(k.Nama) || '&nbsp;') + '</div><div>Karyawan</div></td></tr></table>',
    T.tglAtas + 2 * LH + T.ttdAtas + Math.max(kiri, kanan) * LH + T.ttdGbr, false);
  return { blok: bl, judul: JUDUL };
};
CC.htmlKontrak = function (kt, k) { var r = CC.blokKontrak(kt, k); return CC.halamanSurat(r.blok, '', { paraf: true, judul: r.judul + ' \u00b7 ' + CC.esc(kt.Nomor || '') }); };

/* ---------- v1.5: halaman kertas kop untuk SEMUA surat ----------
 * Setiap halaman = tabel 210 × 296 mm: baris atas gambar kop bagian atas, baris tengah isi (sejajar garis kop, kiri/kanan
 * 21 mm), baris kecil nomor halaman (+ kotak paraf untuk PKWT), lalu gambar kop bagian bawah. @page tanpa margin, jadi
 * browser tidak menambah tanggal/alamat. Isi disusun mengalir dengan CC.susunHalaman; surat yang panjang otomatis
 * berlanjut ke halaman berkertas kop berikutnya. */
CC.halamanSurat = function (blok, kelas, o) {
  o = o || {}; var T = CC.TATA_KONTRAK, kk = CC.kertasKop();
  var c = String(CC.set('KONTRAK_CADANGAN_MM')).trim(), aman = c === '' || isNaN(+c) ? T.aman : Math.max(0, Math.min(60, +c));
  var dasar = T.halaman - kk.tAtas - kk.tBawah - T.celahAtas - aman;
  /* PKWT: nomor halaman + kotak paraf di setiap halaman. Surat lain: nomor halaman hanya bila lebih dari 1 halaman. */
  var hal = CC.susunHalaman(blok, dasar - (o.paraf ? T.kakiParaf : 0)), kaki = o.paraf ? 'paraf' : '';
  if (!o.paraf && hal.length > 1) { hal = CC.susunHalaman(blok, dasar - T.kakiNomor); kaki = 'nomor'; }
  var n = hal.length, kotak = function (l) { return '<td class="kp"><div>' + l + '</div></td>'; };
  var baris = function (i) {
    if (!kaki) return '';
    return '<tr><td class="kk" style="height:1%;padding:0 ' + T.kanan + 'mm 2mm ' + T.kiri + 'mm"><table class="kaki"><tr><td class="hl">Halaman <b>' + (i + 1) + '</b> dari ' + n + (o.judul ? '<div class="jd">' + o.judul + '</div>' : '') + '</td>' +
      (kaki === 'paraf' ? '<td class="pr">Paraf</td>' + kotak('PIHAK<br>PERTAMA') + kotak('PIHAK<br>KEDUA') : '') + '</tr></table></td></tr>';
  };
  return '<html><head><meta charset="utf-8">' + CC.cssSurat() + CC.cssKontrak() + '</head><body>' + hal.map(function (isi, i) {
    var h = isi.map(function (b, j) { return j ? b.h : b.h.replace(/^<div class="psl">/, '<div class="psl awal">'); }).join('');
    return '<table class="lbr" style="height:' + T.halaman + 'mm' + (i < n - 1 ? ';page-break-after:always' : '') + '"><tr><td class="la" style="height:1%">' + kk.atas + '</td></tr>' +
      '<tr><td class="kt' + (kelas ? ' ' + kelas : '') + '" style="padding:' + T.celahAtas + 'mm ' + T.kanan + 'mm 0 ' + T.kiri + 'mm">' + h + '</td></tr>' + baris(i) + '<tr><td class="lb" style="height:1%">' + kk.bawah + '</td></tr></table>';
  }).join('') + '</body></html>';
};
/* Penyusun blok surat: setiap fungsi menambah satu blok {h, t} dengan tinggi (mm) dari jumlah baris sebenarnya.
 * Jarak antarblok hanya margin bawah, sehingga tinggi dapat dijumlahkan persis (sama seperti kontrak). */
CC.penyusun = function () {
  var T = CC.TATA_KONTRAK, LH = CC.tinggiBaris(T.pt, T.lhS), W = T.lebar, bl = [], S = { blok: bl };
  S.tb = function (h, t, ikat, t0) { bl.push({ h: h, t: t, t0: t0, ikat: !!ikat }); return S; };
  S.ikat = function () { if (bl.length) bl[bl.length - 1].ikat = true; return S; };
  S.para = function (x, o) {
    o = o || {}; var mb = o.mb != null ? o.mb : T.pS, ind = o.ind || 0;
    var st = 'margin:0 0 ' + mb + 'mm' + (ind ? ';padding-left:' + ind + 'mm' : '') + (o.kiri ? ';text-align:left' : '');
    return S.tb('<p style="' + st + '">' + x + '</p>', CC.jumlahBaris(x, W - ind, T.pt) * LH + mb, o.ikat);
  };
  S.teks = function (teks, v, o) {
    String(teks || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).forEach(function (x) {
      x = x.trim(); if (!x) return;
      S.para(CC.tebalMarkup(CC.esc(x).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; })).replace(/\n/g, '<br>'), o);
    });
    return S;
  };
  S.ruang = function (mm) { return S.tb('<div style="height:' + mm + 'mm;font-size:1pt;line-height:1pt">&nbsp;</div>', mm, true); };
  S.judul = function (judul, nomor, o) {
    o = o || {}; var mb = o.mb != null ? o.mb : T.jdlBawah;
    var t = CC.jumlahBaris(judul, W, T.jdlPt, true) * CC.tinggiBaris(T.jdlPt, 1.3) + (nomor ? CC.jumlahBaris(nomor, W, T.pt) * LH : 0) + mb;
    return S.tb('<div class="jdl"' + (nomor ? '' : ' style="margin-bottom:' + mb + 'mm"') + '>' + judul + '</div>' + (nomor ? '<div class="nos" style="margin-bottom:' + mb + 'mm">' + nomor + '</div>' : ''), t, true);
  };
  /* baris "label : nilai"; baris berisi kosong tidak dicetak. o: {k: lebar label mm, peluru, gap, mb, ind} */
  S.kv = function (rows, o) {
    o = o || {}; rows = rows.filter(function (r) { return r[1] !== '' && r[1] != null; });
    var k = o.k || 40, tw = 4, pw = o.peluru ? 6 : 0, ind = o.ind || 0, gap = o.gap || 0, mb = o.mb != null ? o.mb : T.pS, wv = W - ind - pw - k - tw;
    var t = rows.reduce(function (a, r) { return a + Math.max(CC.jumlahBaris(r[0], k, T.pt), CC.jumlahBaris(r[1], wv, T.pt)) * LH + gap; }, mb);
    var td = function (w, x) { return '<td style="' + (w ? 'width:' + w + 'mm;' : '') + 'padding:0 0 ' + gap + 'mm 0">' + x + '</td>'; };
    return S.tb('<table class="kv" style="width:' + (W - ind) + 'mm;margin:0 0 ' + mb + 'mm ' + ind + 'mm">' + rows.map(function (r) {
      return '<tr>' + (pw ? td(pw, '&bull;') : '') + td(k, r[0]) + td(tw, ':') + td(0, r[1]) + '</tr>'; }).join('') + '</table>', t, o.ikat);
  };
  /* kolom tanda tangan berdampingan; c = opsi CC.blokTtd. o: {lebar: [%...], mb} */
  S.ttd = function (kolom, o) {
    o = o || {}; var lb = o.lebar || kolom.map(function () { return 100 / kolom.length; }), maks = 0, mb = o.mb || 0;
    var tds = kolom.map(function (c, i) {
      var w = W * lb[i] / 100, bk = function (x) { return CC.jumlahBaris(x, w, T.pt); };
      var n = (c.atas ? bk(c.atas) : 0) + (c.perusahaan ? bk(CC.esc(CC.set('NAMA_PERUSAHAAN'))) : 0) + (c.kosong || 0) + bk(CC.esc(c.nama || 'x')) + bk(CC.esc(c.jabatan || 'x'));
      maks = Math.max(maks, n * LH + T.ttdGbr);
      return '<td style="width:' + lb[i] + '%">' + CC.blokTtd(c) + '</td>';
    });
    return S.tb('<table class="ttd" style="margin:0 0 ' + mb + 'mm"><tr>' + tds.join('') + '</tr></table>', maks + mb, o.ikat);
  };
  S.daftar = function (judul, item, o) {
    o = o || {}; var mb = o.mb || 0;
    var t = (CC.jumlahBaris(judul, W, T.pt) + item.reduce(function (a, x) { return a + CC.jumlahBaris(x, W - T.olKiri, T.pt); }, 0)) * LH + T.ol + mb;
    return S.tb('<div style="margin:0 0 ' + mb + 'mm">' + judul + '<ol>' + item.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>', t, o.ikat);
  };
  return S;
};
CC.sapaan = function (jk) { jk = String(jk || '').toLowerCase(); return /^(laki|pria|l$)/.test(jk) ? 'Bapak' : /^(perempuan|wanita|p$)/.test(jk) ? 'Ibu' : 'Bapak/Ibu'; };

/* ---------- Surat Pengalaman Kerja ---------- */
CC.htmlSurat = function (sp, k) {
  k = k || {}; var E = CC.esc, h = CC.hrd(), S = CC.penyusun();
  var mulai = sp.MasaMulai || k.TanggalMasuk, akhir = sp.MasaAkhir || k.TanggalKeluar;
  var masa = mulai ? CC.tglPanjang(mulai) + ' - ' + (akhir ? CC.tglPanjang(akhir) : 'sekarang') : E(sp.PeriodeKerja || '-');
  S.judul('<span class="u">Surat Pengalaman Kerja</span>', '<b>No. ' + E(sp.Nomor) + '</b>');
  S.para('Dengan ini menerangkan bahwa:', { mb: 2 });
  S.kv([['Nama', E(sp.Nama || k.Nama)], ['Departement', E(sp.Departemen || k.Divisi || '-')], ['Jabatan', E(sp.Jabatan || k.Jabatan || '-')], ['Masa Kerja', masa], ['Alasan Berhenti', E(sp.AlasanBerhenti || '-')]], { k: 40, gap: 1.8, mb: 4, ind: 1 });
  S.para('Kami mengucapkan terima kasih atas kontribusi yang telah diberikan selama masa kerjanya di ' + E(CC.set('NAMA_PERUSAHAAN')) + '. Dan kami berharap semoga prestasi dan keberhasilan senantiasa menyertai Saudara dimasa mendatang.', { mb: 7, ikat: true });
  S.para(E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(sp.TanggalTerbit || CC.tgl()), { mb: 1.5, kiri: true, ikat: true });
  S.ttd([{ atas: 'Hormat kami,', gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan }]);
  return CC.halamanSurat(S.blok, 'srt');
};

/* ---------- Offering Letter ----------
 * v1.5: rincian dipilih dari daftar komponen gaji (gaji pokok proyek, gaji standby, 6 tunjangan) + "Lainnya" (nama bebas). */
CC.KOMPONEN_OFFERING = ['Gaji Pokok Proyek', 'Gaji Standby'].concat(CC.TUNJANGAN_KONTRAK || []);
CC.SATUAN_OFFERING = ['/Bulan', '/Hari Hadir', '/Hari Proyek', '/Hari Standby', 'Sekali'];
CC.rincianOffering = function (o) { var r = []; try { r = JSON.parse(o.Rincian || '[]'); } catch (e) { r = []; } return Array.isArray(r) ? r : []; };
CC.htmlOffering = function (o) {
  var E = CC.esc, d = CC.direktur(), pt = E(CC.set('NAMA_PERUSAHAAN')), S = CC.penyusun();
  var rinci = [['Nama', E(o.Nama)], ['Posisi', E(o.Posisi)]].concat(CC.rincianOffering(o).filter(function (x) { return x && x.label; }).map(function (x) { return [E(x.label), (CC.angka(x.nominal) ? CC.rpSurat(x.nominal) + ' ' : '') + E(x.satuan || '')]; }));
  S.judul('<span class="u">OFFERING LETTER</span>', '', { mb: 5 });
  S.kv([['Tanggal', CC.tglPanjang(o.Tanggal)], ['Nomor', E(o.Nomor)], ['Perihal', 'Offering Letter']], { k: 20, mb: 5 });
  S.para('Kepada Yth.<br>' + E(o.Nama) + '<br>di Tempat', { mb: 5, kiri: true });
  S.para('Dengan ini kami sampaikan bahwa ' + pt + ' menawarkan Anda posisi sebagai ' + E(o.Posisi) + ' dengan rincian sebagai berikut:', { mb: 2, ikat: true });
  S.kv(rinci, { k: 52, gap: 0.6, mb: 4, ind: 1 });
  if (o.Catatan) S.teks(o.Catatan);
  S.para('Surat konfirmasi Penawaran Kerja efektif setelah Anda menandatangani Offering Letter ini dan selanjutnya kami akan memberikan Perjanjian Kerja Waktu Tertentu (PKWT) yang akan Anda tandatangani.', { mb: 9, ikat: true });
  S.ttd([{ perusahaan: true, gambar: 'TTD_DIREKTUR_ID', nama: d.nama, jabatan: d.jabatan }, { atas: '&nbsp;', nama: o.Nama, jabatan: '' }], { lebar: [60, 40] });
  return CC.halamanSurat(S.blok, 'srt');
};

/* ---------- Surat Keterangan Kerja ---------- */
CC.htmlSKK = function (s, k) {
  k = k || {}; var E = CC.esc, h = CC.hrd(), pt = E(CC.set('NAMA_PERUSAHAAN')), S = CC.penyusun();
  var keluar = k.TanggalKeluar && k.TanggalKeluar <= (s.Tanggal || CC.tgl());
  S.judul('<span class="u">Surat Keterangan Kerja</span>', 'Nomor : ' + E(s.Nomor));
  S.para('Yang bertanda tangan di bawah ini:', { mb: 2 });
  S.kv([['Nama', E(h.nama)], ['Jabatan', E(h.jabatan)], ['Perusahaan', pt], ['Alamat', E(CC.set('ALAMAT_PERUSAHAAN'))]], { k: 40, gap: 0.6, mb: 4, ind: 1 });
  S.para('Dengan ini menerangkan bahwa:', { mb: 2 });
  S.kv([['Nama', E(s.Nama || k.Nama)], ['NIK', E(s.NIK || k.NIK)], ['Jabatan', E(s.Jabatan || k.Jabatan)]], { k: 40, gap: 0.6, mb: 4, ind: 1 });
  S.para('Adalah benar merupakan karyawan ' + pt + ' yang telah bekerja sejak ' + CC.tglPanjang(k.TanggalMasuk) + (keluar ? ' sampai dengan ' + CC.tglPanjang(k.TanggalKeluar) : ' hingga saat ini') + '.' +
    (s.Keperluan ? ' Surat keterangan ini dibuat untuk keperluan ' + E(s.Keperluan).replace(/\.$/, '') + '.' : '') + ' Semua hal yang berkaitan dengan pembayaran dan administrasi lainnya menjadi tanggung jawab penuh karyawan yang disebut diatas.');
  S.para('Demikian surat keterangan ini dibuat agar dapat dipergunakan sebagaimana mestinya.', { mb: 7, ikat: true });
  S.para(E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(s.Tanggal), { mb: 1.5, kiri: true, ikat: true });
  S.ttd([{ atas: 'Hormat kami,', perusahaan: true, gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan }]);
  return CC.halamanSurat(S.blok, 'srt');
};

/* ---------- Surat Pemberhentian Kerja (pemberitahuan berakhirnya PKWT) ----------
 * v1.5: isi mengikuti templat perusahaan (Surat_Pemberitahuan_Berakhirnya_PKWT.docx). **teks** = tebal.
 * Surat lama yang isinya masih teks bawaan v1.3–v1.4 otomatis memakai teks baru saat PDF dibuat ulang. */
CC.ISI_PHK = 'akan **berakhir pada tanggal {tanggal}** dan **tidak diperpanjang**.\n\nKeputusan ini diambil berdasarkan hasil evaluasi kebutuhan operasional perusahaan serta telah berakhirnya masa kontrak kerja sebagaimana ketentuan yang tercantum dalam perjanjian kerja. Dengan demikian, terhitung sejak tanggal tersebut, hubungan kerja antara Saudara dengan perusahaan dinyatakan **berakhir secara sah dan tanpa perpanjangan kontrak**.\n\nKami mengucapkan terima kasih atas kerja sama, dedikasi, dan kontribusi Saudara selama bekerja di perusahaan. Semoga Saudara sukses dalam karier dan perjalanan profesional selanjutnya. Atas perhatian dan pengertian Saudara, kami ucapkan terima kasih.';
CC.ISI_PHK_LAMA = ['akan berakhir pada tanggal {tanggal} dan tidak akan diperpanjang.\n\nKeputusan ini diambil berdasarkan evaluasi kebutuhan perusahaan serta berakhirnya masa kontrak kerja sesuai ketentuan yang tercantum dalam perjanjian kerja. Dengan demikian, terhitung sejak tanggal tersebut, hubungan kerja antara Saudara dengan perusahaan dinyatakan berakhir secara sah dan tanpa perpanjangan kontrak.\n\nKami mengucapkan terima kasih atas kerja sama, dedikasi, dan kontribusi Saudara selama bekerja di perusahaan. Semoga Saudara sukses dalam karier dan perjalanan profesional selanjutnya.'];
CC.isiPHK = function (s) { var x = String(s.Isi || '').replace(/\r\n?/g, '\n').trim(); return !x || CC.ISI_PHK_LAMA.indexOf(x) > -1 ? CC.ISI_PHK : x; };
CC.htmlPHK = function (s) {
  var E = CC.esc, h = CC.hrd(), pt = E(CC.set('NAMA_PERUSAHAAN')), S = CC.penyusun(), k = s.KaryawanID ? CC.env.db.get('Karyawan', s.KaryawanID) : null;
  var tembusan = String(s.Tembusan || '').split(/\n|,/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
  S.judul(E(s.Judul || 'Surat Pemberitahuan Berakhirnya PKWT'), 'Nomor: ' + E(s.Nomor));
  S.para('Kepada Yth,<br>' + CC.sapaan(k && k.JenisKelamin) + ' ' + E(s.Nama) + '<br>di Tempat', { mb: 4, kiri: true });
  S.para('<b>Perihal: ' + E(s.Perihal || 'Pemberitahuan Tidak Diperpanjangnya PKWT') + '</b>', { mb: 4, kiri: true });
  S.para('Dengan hormat,');
  S.para('Bersama surat ini, manajemen <b>' + pt + '</b> memberitahukan bahwa <b>Perjanjian Kerja Waktu Tertentu (PKWT)</b> antara perusahaan dengan Saudara:', { mb: 1.5, ikat: true });
  S.kv([['Nama', '<b>' + E(s.Nama) + '</b>'], ['Jabatan', E(s.Jabatan || '-')], ['Nomor PKWT', E(s.NomorPKWT || '-')], ['Masa Berlaku', (s.MasaMulai ? CC.tglPanjang(s.MasaMulai) : '-') + ' \u2013 ' + (s.MasaAkhir ? CC.tglPanjang(s.MasaAkhir) : '-')]], { k: 28, peluru: true, mb: 2.5, ind: 6, ikat: true });
  S.teks(CC.isiPHK(s), { tanggal: CC.tglPanjang(s.TanggalBerakhir || s.MasaAkhir), nama: E(s.Nama), perusahaan: pt });
  S.ikat();
  S.para('Dikeluarkan di : ' + E(CC.set('KOTA_PERUSAHAAN')) + ', ' + CC.tglPanjang(s.Tanggal), { mb: 4, kiri: true, ikat: true });
  S.ttd([{ atas: 'Hormat kami,', perusahaan: true, gambar: 'TTD_HRD_ID', nama: h.nama, jabatan: h.jabatan, tebal: true }, { atas: 'Telah diterima oleh,', kosong: 1, nama: s.Nama, jabatan: s.Jabatan, tebal: true }], { lebar: [62, 38], mb: 4 });
  if (tembusan.length) S.daftar('Tembusan:', tembusan.map(E));
  return CC.halamanSurat(S.blok, 'srt');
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
  'TTD_DIGITAL', 'JAM_KERJA_MINGGU', 'HARI_KERJA_BULAN', 'MASA_PEMBERITAHUAN', 'KOMPENSASI_RESIGN', 'PENYELESAIAN_DI', 'TEMBUSAN_DEFAULT', 'KONTRAK_CADANGAN_MM'];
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
