/* =====================================================================
 * KaryawanHub — LOGIKA ABSENSI SELFIE + GPS, MONITORING HARIAN
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.STATUS_HADIR = { 'Hadir': 1, 'Terlambat': 1, 'Pulang Cepat': 1, 'Dinas Luar': 1, 'FPD': 1 };

CC.jarak = function (lat1, lng1, lat2, lng2) {   // meter (haversine)
  var R = 6371000, r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
};
CC.absensiBulan = function (ym) { return CC.env.db.where('Absensi', 'Periode', ym); };
CC.absenHari = function (kid, tgl) { return CC.absensiBulan(tgl.slice(0, 7)).filter(function (a) { return a.KaryawanID === kid && a.Tanggal === tgl; })[0] || null; };
CC.pengajuanPada = function (kid, tgl) {
  return CC.env.db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && x.Status === 'Disetujui' && x.Jenis !== 'Lembur' && CC.dalamRentang(tgl, x.TanggalMulai, x.TanggalSelesai || x.TanggalMulai); })[0] || null;
};
/* v1.5.5: dua shift per lokasi. Shift 1 = JamMasuk–JamPulang, Shift 2 = JamMasuk2–JamPulang2 (opsional).
 * Jam pulang ≤ jam masuk = shift lintas tengah malam (pulang esok hari). Kosong/tidak dikenal = Shift 1. */
CC.BATAS_PULANG_LINTAS = 360;   // menit sesudah jam pulang shift malam: absen pulang esok pagi masih masuk ke baris kemarin
CC.adaShift2 = function (l) { return !!(l && l.JamMasuk2 && l.JamPulang2); };
CC.jamShift = function (l, shift) {
  l = l || {}; var dua = String(shift || '') === '2' && CC.adaShift2(l);
  var m = dua ? l.JamMasuk2 : (l.JamMasuk || '08:00'), p = dua ? l.JamPulang2 : (l.JamPulang || '17:00');
  return { Shift: dua ? '2' : '1', NamaShift: dua ? 'Shift 2' : 'Shift 1', JamMasuk: m, JamPulang: p, LintasHari: CC.menit(p) <= CC.menit(m) };
};
CC.teksShift = function (j) { return j.NamaShift + ' ' + j.JamMasuk + '–' + j.JamPulang + (j.LintasHari ? ' (pulang esok hari)' : ''); };
/* jam shift yang berlaku untuk satu baris absensi (Shift tersimpan di baris; cadangan = penempatan tanggal itu) */
CC.shiftAbsen = function (a) {
  var pen = CC.penempatanPada(a.KaryawanID, a.Tanggal);
  return CC.jamShift(CC.env.db.get('Lokasi_Proyek', a.LokasiID || (pen && pen.LokasiID)) || {}, a.Shift || (pen && pen.Shift));
};
/* baris absensi shift malam kemarin yang belum absen pulang dan masih dalam batas waktu (untuk absen pulang esok pagi) */
CC.absenMalamTerbuka = function (kid, hariIni, jam) {
  var kem = CC.absenHari(kid, CC.tambahHari(hariIni, -1));
  if (!kem || !kem.JamMasuk || kem.JamPulang) return null;
  var js = CC.shiftAbsen(kem);
  return js.LintasHari && CC.menit(jam) <= CC.menit(js.JamPulang) + CC.BATAS_PULANG_LINTAS ? kem : null;
};
/* baris absensi yang ditampilkan sebagai "hari ini": baris hari ini, atau shift malam kemarin yang masih terbuka,
 * atau yang baru selesai (selama karyawan masih di shift malam dan belum lewat batas) agar tombol Masuk tidak muncul pagi itu */
CC.absenShiftKini = function (kid, hari, jam) {
  var hi = CC.absenHari(kid, hari); if (hi && hi.JamMasuk) return hi;
  var buka = CC.absenMalamTerbuka(kid, hari, jam); if (buka) return buka;
  var kem = CC.absenHari(kid, CC.tambahHari(hari, -1)), penH = CC.infoPenempatan(CC.penempatanPada(kid, hari));
  if (kem && kem.JamMasuk && kem.JamPulang && penH && penH.LintasHari) { var js = CC.shiftAbsen(kem); if (js.LintasHari && CC.menit(jam) <= CC.menit(js.JamPulang) + CC.BATAS_PULANG_LINTAS) return kem; }
  return hi;
};
CC.infoPenempatan = function (pen) {
  if (!pen) return null;
  var l = CC.env.db.get('Lokasi_Proyek', pen.LokasiID) || {}, js = CC.jamShift(l, pen.Shift);
  return { id: pen.id, Status: pen.Status, LokasiID: pen.LokasiID, Lokasi: l.Nama || '-', Jenis: l.Jenis || pen.Status, Lat: CC.angka(l.Lat), Lng: CC.angka(l.Lng), Radius: CC.angka(l.Radius) || 100, JamMasuk: js.JamMasuk, JamPulang: js.JamPulang, Shift: js.Shift, NamaShift: js.NamaShift, LintasHari: js.LintasHari, WajibSelfie: pen.WajibSelfie !== false, Alamat: l.Alamat || '' };
};

CC.A['absen.status'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx) {
    var kid = ctx.u.kid; if (!kid) throw CC.galat('VALIDATION', 'Akun Anda belum terhubung ke data karyawan.');
    var db = CC.env.db, k = db.get('Karyawan', kid), hari = CC.tgl();
    var riwayat = CC.absensiBulan(hari.slice(0, 7)).concat(hari.slice(8) < '08' ? CC.absensiBulan(CC.periodeSebelum(hari.slice(0, 7))) : [])
      .filter(function (a) { return a.KaryawanID === kid; }).sort(function (a, b) { return String(b.Tanggal).localeCompare(String(a.Tanggal)); }).slice(0, 7)
      .map(function (a) { var l = db.get('Lokasi_Proyek', a.LokasiID); return { Tanggal: a.Tanggal, JamMasuk: a.JamMasuk || '', JamPulang: a.JamPulang || '', Status: a.Status, Lokasi: l ? l.Nama : '-', Anomali: a.Anomali || '' }; });
    var hi = CC.absenShiftKini(kid, hari, CC.jam(CC.env.now())), tglShift = hi ? hi.Tanggal : hari;
    return {
      tanggal: hari, tanggalShift: tglShift, terblokir: !!CC.aksesTerblokir(k), bebasAbsen: !!(k && CC.bebasAbsenPada(k, hari)), penempatan: CC.infoPenempatan(CC.penempatanPada(kid, tglShift)),
      hariIni: hi ? { Tanggal: hi.Tanggal, JamMasuk: hi.JamMasuk || '', JamPulang: hi.JamPulang || '', Status: hi.Status, JarakMasuk: hi.JarakMasuk, Anomali: hi.Anomali || '', kemarin: tglShift !== hari } : null,
      pengajuan: (function () { var x = CC.pengajuanPada(kid, hari); return x ? x.Jenis : ''; })(),
      riwayat: riwayat, akurasiMaks: CC.setAngka('AKURASI_MAKS'), toleransi: CC.setAngka('TOLERANSI_TERLAMBAT')
    };
  }
});

CC.A['absen.kirim'] = ({
  roles: ['admin', 'atasan', 'karyawan'], tulis: true,
  fn: function (ctx, p) {
    var kid = ctx.u.kid; if (!kid) throw CC.galat('VALIDATION', 'Akun Anda belum terhubung ke data karyawan.');
    var db = CC.env.db, k = db.get('Karyawan', kid), now = CC.env.now(), server = now, offline = false;
    /* absen offline: dicatat di perangkat saat tanpa sinyal, dikirim kemudian (maks. 24 jam) → selalu ditinjau HRD */
    if (p.offline && p.waktuPerangkat) { var wp = new Date(CC.angka(p.waktuPerangkat)), sel = now.getTime() - wp.getTime(); if (sel > 0 && sel < 24 * 36e5) { offline = true; now = wp; } else throw CC.galat('VALIDATION', 'Absen offline kedaluwarsa (lebih dari 24 jam).'); }
    var hari = CC.tgl(now), jam = CC.jam(now), jenis = p.jenis === 'pulang' ? 'pulang' : 'masuk';
    if (!k || k.Aktif === false || CC.aksesTerblokir(k)) throw CC.galat('FORBIDDEN', 'Akses absensi Anda sudah dinonaktifkan.');
    /* v1.5.5: tanggal shift. Shift malam (lintas tengah malam) yang pulang esok pagi, atau masuk terlambat
     * lewat tengah malam, dicatat pada tanggal shift dimulai (kemarin). */
    var kemarin = CC.tambahHari(hari, -1), tglShift = hari, adaHari = CC.absenHari(kid, hari);
    if (jenis === 'pulang' && (!adaHari || !adaHari.JamMasuk) && CC.absenMalamTerbuka(kid, hari, jam)) tglShift = kemarin;
    if (jenis === 'masuk' && (!adaHari || !adaHari.JamMasuk)) {
      var penK = CC.infoPenempatan(CC.penempatanPada(kid, kemarin)), adaK = CC.absenHari(kid, kemarin);
      if (penK && penK.LintasHari && CC.menit(jam) <= CC.menit(penK.JamPulang) && (!adaK || !adaK.JamMasuk)) tglShift = kemarin;
    }
    var lewat = tglShift !== hari ? 1440 : 0, label = lewat ? 'untuk shift ' + CC.tglPanjang(tglShift) : 'hari ini';
    var pen = CC.penempatanPada(kid, tglShift); if (!pen) throw CC.galat('VALIDATION', 'Anda belum memiliki penempatan untuk hari ini. Hubungi HRD.');
    var info = CC.infoPenempatan(pen), ada = CC.absenHari(kid, tglShift);
    if (jenis === 'masuk' && ada && ada.JamMasuk) throw CC.galat('CONFLICT', 'Anda sudah absen masuk ' + label + ' pukul ' + ada.JamMasuk + '.');
    if (jenis === 'pulang' && (!ada || !ada.JamMasuk)) throw CC.galat('CONFLICT', 'Absen masuk dulu sebelum absen pulang.');
    if (jenis === 'pulang' && ada.JamPulang) throw CC.galat('CONFLICT', 'Anda sudah absen pulang ' + label + ' pukul ' + ada.JamPulang + '.');

    var lat = CC.angka(p.lat), lng = CC.angka(p.lng), akurasi = CC.angka(p.akurasi), adaGps = !!(lat || lng);
    if (info.WajibSelfie) {
      if (!adaGps) throw CC.galat('VALIDATION', 'Lokasi GPS wajib aktif untuk absensi di penempatan ini.');
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(p.foto || ''))) throw CC.galat('VALIDATION', 'Selfie wajib diambil langsung dari kamera.');
      if (String(p.foto).length > 1400000) throw CC.galat('VALIDATION', 'Ukuran foto terlalu besar. Coba ulangi.');
    }
    var jarak = adaGps ? CC.jarak(lat, lng, info.Lat, info.Lng) : null, alasan = [];
    if (adaGps && jarak > info.Radius) alasan.push('Di luar radius (' + jarak + ' m)');
    if (adaGps && akurasi > CC.setAngka('AKURASI_MAKS')) alasan.push('Akurasi GPS rendah (±' + Math.round(akurasi) + ' m)');
    if (info.WajibSelfie && !adaGps) alasan.push('GPS tidak tersedia');
    if (offline) alasan.push('Absen offline, terkirim ' + CC.tgl(server).slice(5) + ' ' + CC.jam(server));
    else if (p.waktuPerangkat && Math.abs(CC.angka(p.waktuPerangkat) - now.getTime()) > 10 * 6e4) alasan.push('Jam perangkat berbeda >10 menit');
    if (p.mock) alasan.push('Terdeteksi lokasi tiruan');
    /* lonjakan lokasi: bandingkan dengan titik absen sebelumnya */
    var titikLalu = null;
    if (jenis === 'pulang' && ada && ada.LatMasuk) titikLalu = { lat: ada.LatMasuk, lng: ada.LngMasuk, t: CC.keTanggal(ada.Tanggal).getTime() + CC.menit(ada.JamMasuk) * 6e4 };
    if (titikLalu && adaGps) {
      var km = CC.jarak(lat, lng, titikLalu.lat, titikLalu.lng) / 1000, jamSelisih = Math.max((now.getTime() - titikLalu.t) / 36e5, 1 / 60);
      if (km / jamSelisih > CC.setAngka('KECEPATAN_MAKS') && km > 2) alasan.push('Lonjakan lokasi (' + Math.round(km) + ' km)');
    }
    var foto = info.WajibSelfie && p.foto ? CC.env.simpanFoto(p.foto, kid + '_' + tglShift + '_' + jenis) : '';
    var anomali = alasan.join('; ');

    if (jenis === 'masuk') {
      var telat = Math.max(0, CC.menit(jam) + lewat - CC.menit(info.JamMasuk)), status = telat > CC.setAngka('TOLERANSI_TERLAMBAT') ? 'Terlambat' : 'Hadir';
      var rec = { id: CC.id('ABS'), KaryawanID: kid, Tanggal: tglShift, Periode: tglShift.slice(0, 7), JamMasuk: jam, LatMasuk: lat || '', LngMasuk: lng || '', JarakMasuk: jarak === null ? '' : jarak, AkurasiMasuk: akurasi || '', FotoMasuk: foto, Status: status, MenitTerlambat: status === 'Terlambat' ? telat : 0, MenitPulangCepat: 0, LokasiID: pen.LokasiID, StatusPenempatan: pen.Status, Anomali: anomali, Ditinjau: !anomali };
      if (info.Shift === '2') rec.Shift = '2';   // kolom Shift hanya dikirim bila dipakai
      db.insert('Absensi', [rec]);
      if (foto) CC.tugas('LAMPIRAN', rec.id, { tabel: 'Absensi', kolom: 'FotoMasuk', fileId: foto });
      ada = rec;
    } else {
      var js = CC.shiftAbsen(ada), akhir = CC.menit(js.JamPulang) + (js.LintasHari ? 1440 : 0);
      var cepat = Math.max(0, akhir - (CC.menit(jam) + lewat));
      var patch = { JamPulang: jam, LatPulang: lat || '', LngPulang: lng || '', JarakPulang: jarak === null ? '' : jarak, FotoPulang: foto, MenitPulangCepat: cepat };
      if (anomali) { patch.Anomali = (ada.Anomali ? ada.Anomali + '; ' : '') + 'Pulang: ' + anomali; patch.Ditinjau = false; }
      if (cepat > 0 && ada.Status === 'Hadir') patch.Status = 'Pulang Cepat';
      db.update('Absensi', ada.id, patch);
      if (foto) CC.tugas('LAMPIRAN', ada.id, { tabel: 'Absensi', kolom: 'FotoPulang', fileId: foto });
      Object.keys(patch).forEach(function (x) { ada[x] = patch[x]; });
    }
    if (anomali) CC.notif('ABSEN_ANOMALI', CC.penerimaAdmin(), { pegawai: k.Nama, tanggal: CC.tglPanjang(tglShift), alasan: anomali }, ada.id);
    return { jenis: jenis, jam: jam, status: ada.Status, jarak: jarak, anomali: anomali, lokasi: info.Lokasi, tanggal: tglShift, shift: info.NamaShift };
  }
});

/* Status harian satu karyawan (dipakai monitoring & kalender) */
/* v1.5.8: hari bebas absen = karyawan bebas absen (semua hari), atau hari berstatus Standby bila setelan STANDBY_BEBAS_ABSEN = ya */
CC.standbyBebas = function () { return String(CC.set('STANDBY_BEBAS_ABSEN')).toLowerCase() !== 'tidak'; };
CC.bebasAbsenPada = function (k, tgl, pen) {
  if (!k) return false;
  if (k.BebasAbsen === true) return true;
  if (!CC.standbyBebas()) return false;
  if (pen === undefined) pen = CC.penempatanPada(k.id, tgl);
  return !!pen && pen.Status === 'Standby';
};
CC.statusHarian = function (k, tgl, absen, sekarang) {
  if (absen) return absen.Status === 'Ditolak' ? 'Alfa' : absen.Status;
  var aj = CC.pengajuanPada(k.id, tgl); if (aj) return aj.Jenis;
  if (k.TanggalMasuk && tgl < k.TanggalMasuk) return '-';
  if (k.TanggalKeluar && tgl > k.TanggalKeluar) return '-';
  var hari = CC.tgl(sekarang);
  if (CC.bebasAbsenPada(k, tgl)) return tgl > hari ? '-' : 'Bebas Absen';   // v1.5.7: tidak wajib absen (setiap hari); v1.5.8: juga hari Standby
  if (!CC.hariKerja(tgl)) return 'Libur';
  if (tgl < hari) return 'Alfa';
  if (tgl > hari) return '-';
  var pen = CC.infoPenempatan(CC.penempatanPada(k.id, tgl));
  return pen && !pen.LintasHari && CC.jam(sekarang) > pen.JamPulang ? 'Alfa' : 'Belum Absen';
};

CC.A['monitor.hari'] = ({
  roles: ['admin', 'atasan', 'manajemen'],
  fn: function (ctx, p) {
    var db = CC.env.db, now = CC.env.now(), tgl = p.tanggal || CC.tgl(now), c = CC.cakupan(ctx.u);
    var abs = {}; CC.absensiBulan(tgl.slice(0, 7)).forEach(function (a) { if (a.Tanggal === tgl) abs[a.KaryawanID] = a; });
    var hitung = {}, proyek = {}, rows = [];
    CC.karyawanAktif().filter(function (k) { return (!c || c[k.id]) && (!k.TanggalKeluar || k.TanggalKeluar >= tgl); }).forEach(function (k) {
      var a = abs[k.id], st = CC.statusHarian(k, tgl, a, now), pen = CC.infoPenempatan(CC.penempatanPada(k.id, tgl));
      if (st === '-') return;
      hitung[st] = (hitung[st] || 0) + 1;
      var key = pen ? pen.Lokasi : 'Belum ditempatkan';
      proyek[key] = proyek[key] || { lokasi: key, status: pen ? pen.Status : '-', total: 0, hadir: 0, terlambat: 0 };
      if (st !== 'Bebas Absen') proyek[key].total++; if (CC.STATUS_HADIR[st]) proyek[key].hadir++; if (st === 'Terlambat') proyek[key].terlambat++;
      var js = a ? CC.shiftAbsen(a) : pen ? CC.jamShift(db.get('Lokasi_Proyek', pen.LokasiID), pen.Shift) : null;
      rows.push({ id: k.id, Nama: k.Nama, Jabatan: k.Jabatan, Divisi: k.Divisi, status: st, JamMasuk: a ? a.JamMasuk : '', JamPulang: a ? a.JamPulang : '', Lokasi: key, StatusPenempatan: pen ? pen.Status : '', Shift: js ? js.NamaShift : '', JamShift: js ? js.JamMasuk + '–' + js.JamPulang : '', Anomali: a ? a.Anomali || '' : '', absensiId: a ? a.id : '', Ditinjau: a ? a.Ditinjau !== false : true, punyaFoto: !!(a && (a.FotoMasuk || a.FotoPulang)) });
    });
    var wajib = rows.filter(function (r) { return r.status !== 'Libur' && r.status !== 'Bebas Absen'; }).length, hadir = rows.filter(function (r) { return CC.STATUS_HADIR[r.status]; }).length;
    /* rekap bulan berjalan: terlambat & pulang cepat */
    var rekap = {};
    CC.absensiBulan(tgl.slice(0, 7)).forEach(function (a) {
      if ((c && !c[a.KaryawanID]) || a.Tanggal > tgl) return;
      var r = rekap[a.KaryawanID] = rekap[a.KaryawanID] || { id: a.KaryawanID, telat: 0, menitTelat: 0, cepat: 0, menitCepat: 0 };
      if (CC.angka(a.MenitTerlambat) > 0 && a.Status === 'Terlambat') { r.telat++; r.menitTelat += CC.angka(a.MenitTerlambat); }
      if (CC.angka(a.MenitPulangCepat) > 0) { r.cepat++; r.menitCepat += CC.angka(a.MenitPulangCepat); }
    });
    var rekapRows = Object.keys(rekap).map(function (id) { var k = db.get('Karyawan', id) || {}; var r = rekap[id]; r.Nama = k.Nama || id; var pen = CC.infoPenempatan(CC.penempatanPada(id, tgl)); r.Lokasi = pen ? pen.Lokasi : '-'; return r; })
      .filter(function (r) { return r.telat || r.cepat; }).sort(function (a, b) { return b.menitTelat - a.menitTelat; });
    var out = { tanggal: tgl, hitung: hitung, wajib: wajib, hadir: hadir, persen: wajib ? Math.round(hadir / wajib * 100) : 0, proyek: Object.keys(proyek).map(function (x) { return proyek[x]; }), rekap: rekapRows.slice(0, 50) };
    out.rows = ctx.u.peran === 'manajemen' ? [] : rows;
    return out;
  }
});

CC.A['absensi.list'] = ({
  roles: ['admin', 'atasan'],
  fn: function (ctx, p) {
    var db = CC.env.db, ym = p.periode || CC.periode(), c = CC.cakupan(ctx.u);
    return CC.absensiBulan(ym).filter(function (a) { return (!c || c[a.KaryawanID]) && (!p.anomali || (a.Anomali && a.Ditinjau === false)); }).map(function (a) {
      var k = db.get('Karyawan', a.KaryawanID) || {}, l = db.get('Lokasi_Proyek', a.LokasiID) || {};
      return { id: a.id, KaryawanID: a.KaryawanID, Nama: k.Nama || '-', Tanggal: a.Tanggal, JamMasuk: a.JamMasuk || '', JamPulang: a.JamPulang || '', Status: a.Status, MenitTerlambat: CC.angka(a.MenitTerlambat), Lokasi: l.Nama || '-', StatusPenempatan: a.StatusPenempatan, JarakMasuk: a.JarakMasuk, Anomali: a.Anomali || '', Ditinjau: a.Ditinjau !== false, punyaFoto: !!(a.FotoMasuk || a.FotoPulang) };
    }).sort(function (a, b) { return String(b.Tanggal).localeCompare(String(a.Tanggal)) || String(a.Nama).localeCompare(String(b.Nama)); });
  }
});

CC.cariAbsensi = function (id) {
  var ym = String(id).indexOf('|') > 0 ? id.split('|')[1] : null;   // id boleh "ABS-xxx|2026-12" agar tidak memindai semua bulan
  var rid = String(id).split('|')[0];
  var bulan = ym ? [ym] : [CC.periode(), CC.periodeSebelum(CC.periode())];
  for (var i = 0; i < bulan.length; i++) { var r = CC.absensiBulan(bulan[i]).filter(function (a) { return a.id === rid; })[0]; if (r) return r; }
  return null;
};
CC.A['absensi.tinjau'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var a = CC.cariAbsensi(p.id + (p.periode ? '|' + p.periode : '')); if (!a) throw CC.galat('NOT_FOUND', 'Data absensi tidak ditemukan.');
    if (CC.periodeTerkunci(a.Periode)) throw CC.galat('CONFLICT', 'Periode ' + a.Periode + ' sudah dikunci.');
    var patch = { Ditinjau: true, Catatan: CC.teks(p.catatan, 500) };
    if (p.keputusan === 'tolak') patch.Status = 'Ditolak';
    CC.env.db.update('Absensi', a.id, patch);
    CC.audit(ctx, 'tinjau_absensi', 'Absensi', a.id, { keputusan: p.keputusan, catatan: p.catatan });
    return { ok: true };
  }
});
CC.A['absensi.foto'] = ({
  roles: ['admin', 'atasan'],
  fn: function (ctx, p) {
    var a = CC.cariAbsensi(p.id + (p.periode ? '|' + p.periode : '')); if (!a) throw CC.galat('NOT_FOUND', 'Data absensi tidak ditemukan.');
    CC.pastikanLihat(ctx.u, a.KaryawanID);
    return { masuk: a.FotoMasuk ? CC.env.bacaFoto(a.FotoMasuk) : '', pulang: a.FotoPulang ? CC.env.bacaFoto(a.FotoPulang) : '' };
  }
});
CC.A['absensi.manual'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Tanggal', 'Status']);
    if (CC.periodeTerkunci(p.Tanggal.slice(0, 7))) throw CC.galat('CONFLICT', 'Periode sudah dikunci. Gunakan revisi payroll.');
    var db = CC.env.db, ada = CC.absenHari(p.KaryawanID, p.Tanggal), pen = CC.penempatanPada(p.KaryawanID, p.Tanggal);
    var d = { Status: p.Status, JamMasuk: p.JamMasuk || '', JamPulang: p.JamPulang || '', Catatan: 'Koreksi admin: ' + CC.teks(p.Catatan, 400), Ditinjau: true, MenitTerlambat: CC.angka(p.MenitTerlambat) };
    if (ada) db.update('Absensi', ada.id, d);
    else { d.id = CC.id('ABS'); d.KaryawanID = p.KaryawanID; d.Tanggal = p.Tanggal; d.Periode = p.Tanggal.slice(0, 7); d.LokasiID = pen ? pen.LokasiID : ''; d.StatusPenempatan = pen ? pen.Status : ''; if (pen && String(pen.Shift) === '2') d.Shift = '2'; db.insert('Absensi', [d]); }
    CC.audit(ctx, 'koreksi_absensi', 'Absensi', ada ? ada.id : d.id, p);
    return { ok: true };
  }
});
