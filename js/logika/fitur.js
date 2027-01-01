/* =====================================================================
 * KaryawanHub — BERANDA, KALENDER, CATATAN, TARGET, ANALITIK, LAPORAN, AUDIT, PENGATURAN
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

/* ---------- Beranda ---------- */
/* v1.5.13: pembagi kehadiran = hari wajib absen + hari libur yang tetap masuk kerja, tanpa off day (agar tidak muncul "hadir 13 dari 11") */
CC.hariWajibAtauHadir = function (kid, mulai, selesai, map) {
  var n = 0, t = mulai, j = 0;
  while (t <= selesai && j++ < 32) { if (map[t] && CC.STATUS_HADIR[map[t].Status]) n++; else if (CC.hariKerja(t, CC.lokasiPada(kid, t)) && (CC.pengajuanPada(kid, t) || {}).Jenis !== 'Off Day') n++; t = CC.tambahHari(t, 1); }
  return n;
};
CC.ringkasPribadi = function (kid) {
  var db = CC.env.db, kini = CC.kiniKar(kid), hari = CC.tgl(kini), ym = hari.slice(0, 7), k = db.get('Karyawan', kid); if (!k) return null;
  var rows = CC.absensiBulan(ym).filter(function (a) { return a.KaryawanID === kid; });
  var hadir = rows.filter(function (a) { return CC.STATUS_HADIR[a.Status]; }).length, map = {};
  rows.forEach(function (a) { map[a.Tanggal] = a; });
  var streak = 0, t = map[hari] ? hari : CC.tambahHari(hari, -1), jaga = 0, bulanLalu = null;
  while (jaga++ < 60) {
    if (t.slice(0, 7) !== ym && !bulanLalu) { bulanLalu = {}; CC.absensiBulan(t.slice(0, 7)).forEach(function (a) { if (a.KaryawanID === kid) bulanLalu[a.Tanggal] = a; }); }
    var a = map[t] || (bulanLalu && bulanLalu[t]);
    if (a && CC.STATUS_HADIR[a.Status]) streak++; else if (CC.hariKerja(t, CC.lokasiPada(kid, t)) && (CC.pengajuanPada(kid, t) || {}).Jenis !== 'Off Day') break;
    t = CC.tambahHari(t, -1);
  }
  var hi = CC.absenShiftKini(kid, hari, CC.jam(kini)), tglShift = hi ? hi.Tanggal : hari;   // v1.5.5: termasuk shift malam kemarin
  var penT = CC.penempatanPada(kid, tglShift), oto = CC.aturanShift(kid, hari), pen = CC.infoPenempatan(oto ? CC.penDenganShift(penT, hi && (hi.JamMasuk || hi.JamPulang) ? CC.shiftAbsen(hi).Shift : CC.pilihShift(oto, CC.jam(kini)).shift) : penT);
  return {
    bebasAbsen: CC.bebasAbsenPada(k, CC.tgl()), offDay: CC.infoOff(kid, hari), hadirBulanIni: hadir, hariKerjaBulanIni: CC.hariWajibAtauHadir(kid, ym + '-01', hari, map), streak: streak, sisaCuti: CC.sisaCuti(kid, hari.slice(0, 4)).sisa,
    absenHariIni: hi ? { JamMasuk: hi.JamMasuk || '', JamPulang: hi.JamPulang || '', Status: hi.Status } : null, penempatan: pen,
    pengajuanMenunggu: db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && /^Menunggu/.test(x.Status); }).length
  };
};
CC.A['dash.data'] = ({
  roles: CC.SEMUA,
  fn: function (ctx) {
    var u = ctx.u, db = CC.env.db, out = { peran: u.peran, pribadi: u.kid ? CC.ringkasPribadi(u.kid) : null, tugas: [] };
    if (u.peran === 'karyawan') {
      out.tugas = db.all('Pengajuan').filter(function (x) { return x.KaryawanID === u.kid; }).sort(function (a, b) { return String(b.Dibuat).localeCompare(String(a.Dibuat)); }).slice(0, 4)
        .map(function (x) { return { judul: x.Jenis + ' · ' + CC.tglPanjang(x.TanggalMulai), waktu: x.Status, prioritas: x.Prioritas, ke: 'tugas', selesai: !/^Menunggu/.test(x.Status) }; });
      return out;
    }
    var m = CC.A['monitor.hari'].fn(ctx, {});
    out.hadir = { hadir: m.hadir, wajib: m.wajib, persen: m.persen, total: CC.karyawanAktif().filter(function (k) { var c = CC.cakupan(u); return !c || c[k.id]; }).length, terlambat: m.hitung.Terlambat || 0, alfa: m.hitung.Alfa || 0, belum: m.hitung['Belum Absen'] || 0, cuti: Object.keys(m.hitung).filter(function (x) { return /^Cuti|^Izin|^Sakit/.test(x); }).reduce(function (n, x) { return n + m.hitung[x]; }, 0) };
    if (u.peran !== 'manajemen') {
      var pj = CC.A['pengajuan.list'].fn(ctx, {}).rows.filter(function (r) { return r.bolehPutuskan; });
      out.tugas = pj.slice(0, 5).map(function (r) { return { judul: 'Persetujuan ' + r.Jenis + ' — ' + r.Nama, waktu: CC.tglPanjang(r.TanggalMulai), prioritas: r.Prioritas, ke: 'tugas', id: r.id }; });
      var an = m.rows.filter(function (r) { return r.Anomali && !r.Ditinjau; }).length;
      if (an && u.peran === 'admin') out.tugas.unshift({ judul: 'Tinjau ' + an + ' absensi beranomali', waktu: 'Hari ini', prioritas: 'Mendesak', ke: 'monitor' });
    }
    if (u.peran === 'admin') {
      out.kontrakHabis = db.all('Kontrak').filter(function (k) { return CC.statusKontrak(k) === 'Akan Habis'; }).map(function (k) { var kar = db.get('Karyawan', k.KaryawanID) || {}; return { id: k.id, KaryawanID: k.KaryawanID, Nama: kar.Nama, TanggalAkhir: k.TanggalAkhir, sisaHari: CC.selisihHari(CC.tgl(), k.TanggalAkhir) }; })
        .sort(function (a, b) { return a.sisaHari - b.sisaHari; });
      out.kontrakHabis.slice(0, 2).forEach(function (k) { out.tugas.push({ judul: 'Kontrak ' + k.Nama + ' berakhir ' + k.sisaHari + ' hari lagi', waktu: CC.tglPanjang(k.TanggalAkhir), prioritas: k.sisaHari <= 7 ? 'Mendesak' : 'Sedang', ke: 'karyawan' }); });
      var per = db.get('Payroll_Periode', CC.periode()); out.payroll = per ? { status: per.Status, total: CC.angka(per.TotalBiaya) } : null;
    }
    return out;
  }
});

/* ---------- Kalender ---------- */
CC.A['kalender.bulan'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var db = CC.env.db, ym = p.periode || CC.periode(), awal = ym + '-01', akhir = CC.akhirBulan(ym), c = CC.cakupan(ctx.u), ev = [];
    var nama = function (id) { var k = db.get('Karyawan', id); return k ? k.Nama : ''; }, lok = function (id) { var l = db.get('Lokasi_Proyek', id); return l || {}; };
    var pribadi = ctx.u.peran === 'karyawan' || p.saya;
    var boleh = function (kid) { return pribadi ? kid === ctx.u.kid : (!c || c[kid]); };
    db.all('Penempatan_Karyawan').forEach(function (x) {
      if (!boleh(x.KaryawanID) || (x.TanggalSelesai && x.TanggalSelesai < awal) || x.TanggalMulai > akhir) return;
      var l = lok(x.LokasiID);
      ev.push({ jenis: x.Status === 'Standby' ? 'standby' : 'proyek', judul: (x.Status === 'Standby' ? 'Standby ' : 'Penempatan ') + (l.Nama || ''), mulai: x.TanggalMulai < awal ? awal : x.TanggalMulai, selesai: !x.TanggalSelesai || x.TanggalSelesai > akhir ? akhir : x.TanggalSelesai, jam: (l.JamMasuk || '08:00') + '–' + (l.JamPulang || '17:00'), lokasi: l.Alamat || l.Nama || '', orang: pribadi ? '' : nama(x.KaryawanID), kelompok: x.LokasiID + x.Status });
    });
    db.all('Pengajuan').forEach(function (x) {
      if (!boleh(x.KaryawanID) || x.Status === 'Ditolak' || x.Status === 'Dibatalkan') return;
      var s = x.TanggalSelesai || x.TanggalMulai; if (s < awal || x.TanggalMulai > akhir) return;
      ev.push({ jenis: x.Jenis === 'Lembur' ? 'lembur' : x.Jenis === 'FPD' ? 'proyek' : 'cuti', judul: x.Jenis + (pribadi ? '' : ' — ' + nama(x.KaryawanID)) + (x.Status !== 'Disetujui' ? ' (menunggu)' : ''), mulai: x.TanggalMulai < awal ? awal : x.TanggalMulai, selesai: s > akhir ? akhir : s, jam: x.Jenis === 'Lembur' ? CC.angka(x.Durasi) + ' jam' : 'Sepanjang hari', lokasi: x.Alasan || '' });
    });
    db.all('Jadwal').forEach(function (j) {
      if (j.Tanggal < awal || j.Tanggal > akhir || (j.KaryawanID && !boleh(j.KaryawanID))) return;
      ev.push({ id: j.id, jenis: (j.Jenis || 'agenda').toLowerCase(), judul: j.Judul, mulai: j.Tanggal, selesai: j.Tanggal, jam: (j.JamMulai || '') + (j.JamSelesai ? '–' + j.JamSelesai : ''), lokasi: lok(j.LokasiID).Nama || j.Catatan || '', orang: j.KaryawanID ? nama(j.KaryawanID) : '', bisaHapus: ctx.u.peran === 'admin' || ctx.u.peran === 'atasan' });
    });
    /* untuk tampilan tim: gabungkan penempatan per lokasi agar kalender tidak penuh */
    if (!pribadi) {
      var grup = {}, sisa = [];
      ev.forEach(function (e) { if (e.kelompok) { var g = grup[e.kelompok + e.mulai + e.selesai] = grup[e.kelompok + e.mulai + e.selesai] || Object.assign({}, e, { n: 0 }); g.n++; } else sisa.push(e); });
      ev = sisa.concat(Object.keys(grup).map(function (k) { var g = grup[k]; g.orang = g.n + ' orang'; delete g.kelompok; return g; }));
    }
    /* v1.5.12: hari libur. Pribadi = menurut lokasi penempatan karyawan; tim = semua hari libur beserta cakupannya */
    CC.hariLiburSemua().forEach(function (x) {
      var s = x.Selesai || x.Tanggal; if (!x.Tanggal || s < awal || x.Tanggal > akhir) return;
      if (pribadi && ctx.u.kid) { var li = CC.lokasiPada(ctx.u.kid, x.Tanggal), lo = lok(li); if (x.Cakupan === 'Lokasi' ? String(x.LokasiID).split(',').indexOf(li) < 0 : x.Cakupan === 'Merah' && lo.MasukMerah === true) return; }
      ev.push({ jenis: 'libur', judul: x.Nama || 'Hari libur', mulai: x.Tanggal < awal ? awal : x.Tanggal, selesai: s > akhir ? akhir : s, jam: 'Sepanjang hari', lokasi: CC.teksCakupan(x) });
    });
    var liburT = [], tt = awal, jg = 0;
    while (tt <= akhir && jg++ < 32) { var ih = CC.infoHari(tt, pribadi && ctx.u.kid ? CC.lokasiPada(ctx.u.kid, tt) : ''); if (!ih.kerja && !ih.tetapMasuk) liburT.push(tt); tt = CC.tambahHari(tt, 1); }
    return { periode: ym, events: ev, libur: liburT, hariKerja: '0,1,2,3,4,5,6' };
  }
});
CC.A['jadwal.simpan'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Judul', 'Tanggal']);
    if (p.KaryawanID) CC.pastikanLihat(ctx.u, p.KaryawanID);
    var d = { Judul: CC.teks(p.Judul, 120), Jenis: ['Proyek', 'Standby', 'Lembur', 'Cuti', 'Agenda'].indexOf(p.Jenis) > -1 ? p.Jenis : 'Agenda', Tanggal: p.Tanggal, JamMulai: CC.teks(p.JamMulai), JamSelesai: CC.teks(p.JamSelesai), LokasiID: CC.teks(p.LokasiID), KaryawanID: CC.teks(p.KaryawanID), Catatan: CC.teks(p.Catatan, 500) };
    var db = CC.env.db; if (p.id) db.update('Jadwal', p.id, d); else { d.id = CC.id('JDW'); db.insert('Jadwal', [d]); p.id = d.id; }
    return { id: p.id };
  }
});
CC.A['jadwal.hapus'] = ({ roles: ['admin', 'atasan'], tulis: true, fn: function (ctx, p) { CC.env.db.remove('Jadwal', p.id); return { ok: true }; } });

/* ---------- Catatan cepat ---------- */
CC.A['catatan.list'] = ({
  roles: ['admin', 'atasan'],
  fn: function (ctx, p) {
    var db = CC.env.db, c = CC.cakupan(ctx.u);
    return db.all('Catatan').filter(function (x) { return !x.KaryawanID ? (ctx.u.peran === 'admin' || x.Penulis === ctx.u.id) : (!c || c[x.KaryawanID]); })
      .filter(function (x) { return !p.KaryawanID || x.KaryawanID === p.KaryawanID; })
      .map(function (x) { var k = db.get('Karyawan', x.KaryawanID) || {}; return { id: x.id, KaryawanID: x.KaryawanID || '', Nama: k.Nama || 'Umum', Judul: x.Judul || '', Isi: x.Isi || '', Warna: x.Warna || 'ungu', Penulis: x.Penulis || '', Tanggal: x.Tanggal || '', bolehUbah: ctx.u.peran === 'admin' || String(x.Penulis).indexOf(ctx.u.id) > -1 }; })
      .sort(function (a, b) { return String(b.Tanggal).localeCompare(String(a.Tanggal)); });
  }
});
CC.A['catatan.simpan'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) {
    if (!CC.teks(p.Isi).replace(/<[^>]+>/g, '').trim()) throw CC.galat('VALIDATION', 'Catatan masih kosong.', { Isi: 'Tulis sesuatu' });
    if (p.KaryawanID) CC.pastikanLihat(ctx.u, p.KaryawanID);
    var isi = CC.bersihkanHTML(p.Isi), judul = CC.teks(p.Judul, 80) || CC.teks(isi.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), 50);
    var d = { KaryawanID: CC.teks(p.KaryawanID), Judul: judul, Isi: isi, Warna: CC.teks(p.Warna, 12) || 'ungu', Tanggal: CC.waktu().slice(0, 16) };
    var db = CC.env.db;
    if (p.id) { var x = db.get('Catatan', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Catatan tidak ditemukan.'); if (ctx.u.peran !== 'admin' && String(x.Penulis).indexOf(ctx.u.id) < 0) throw CC.galat('FORBIDDEN', 'Hanya penulis yang dapat mengubah.'); db.update('Catatan', p.id, d); }
    else { d.id = CC.id('CTT'); d.Penulis = ctx.u.nama + ' <' + ctx.u.id + '>'; db.insert('Catatan', [d]); p.id = d.id; }
    return { id: p.id };
  }
});
CC.A['catatan.hapus'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) { var x = CC.env.db.get('Catatan', p.id); if (!x) return { ok: true }; if (ctx.u.peran !== 'admin' && String(x.Penulis).indexOf(ctx.u.id) < 0) throw CC.galat('FORBIDDEN', 'Hanya penulis yang dapat menghapus.'); CC.env.db.remove('Catatan', p.id); return { ok: true }; }
});

/* ---------- Target & KPI ---------- */
CC.A['target.list'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var db = CC.env.db, u = ctx.u, c = CC.cakupan(u), ym = p.periode || CC.periode();
    var rows = db.all('Target').filter(function (t) { return !t.Periode || t.Periode === ym; }).filter(function (t) {
      if (t.PemilikJenis === 'Tim') return u.peran !== 'karyawan' || (db.get('Karyawan', u.kid) || {}).Divisi === t.PemilikID;
      return !c || c[t.PemilikID];
    }).map(function (t) {
      var real = CC.angka(t.NilaiRealisasi);
      if (t.Kategori === 'Kehadiran' && t.PemilikJenis !== 'Tim') real = CC.absensiBulan(ym).filter(function (a) { return a.KaryawanID === t.PemilikID && CC.STATUS_HADIR[a.Status]; }).length;
      var target = CC.angka(t.NilaiTarget) || 1, pemilik = t.PemilikJenis === 'Tim' ? 'Tim ' + t.PemilikID : ((db.get('Karyawan', t.PemilikID) || {}).Nama || '-');
      return { id: t.id, Nama: t.Nama, Kategori: t.Kategori || 'Lainnya', PemilikJenis: t.PemilikJenis || 'Karyawan', PemilikID: t.PemilikID, Pemilik: pemilik, NilaiTarget: CC.angka(t.NilaiTarget), NilaiRealisasi: real, Satuan: t.Satuan || '', Periode: t.Periode || '', persen: Math.min(100, Math.round(real / target * 100)), Status: real >= target ? 'Tercapai' : (t.Status || 'Berjalan') };
    });
    return { rows: rows, periode: ym, bolehUbah: u.peran === 'admin' || u.peran === 'atasan' };
  }
});
CC.A['target.simpan'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama', 'PemilikID', 'NilaiTarget']);
    if (p.PemilikJenis !== 'Tim') CC.pastikanLihat(ctx.u, p.PemilikID);
    var d = { Nama: CC.teks(p.Nama, 120), Kategori: CC.teks(p.Kategori) || 'Lainnya', PemilikJenis: p.PemilikJenis === 'Tim' ? 'Tim' : 'Karyawan', PemilikID: CC.teks(p.PemilikID), NilaiTarget: CC.angka(p.NilaiTarget), NilaiRealisasi: CC.angka(p.NilaiRealisasi), Satuan: CC.teks(p.Satuan, 20), Periode: CC.teks(p.Periode) || CC.periode(), Status: 'Berjalan' };
    var db = CC.env.db; if (p.id) db.update('Target', p.id, d); else { d.id = CC.id('TRG'); db.insert('Target', [d]); p.id = d.id; }
    return { id: p.id };
  }
});
CC.A['target.hapus'] = ({ roles: ['admin', 'atasan'], tulis: true, fn: function (ctx, p) { CC.env.db.remove('Target', p.id); return { ok: true }; } });

/* ---------- Analitik ---------- */
CC.A['analitik.data'] = ({
  roles: ['admin', 'atasan', 'manajemen'],
  fn: function (ctx, p) {
    var db = CC.env.db, u = ctx.u, c = CC.cakupan(u), ym = p.periode || CC.periode(), hari = CC.tgl(), lalu = CC.periodeSebelum(ym);
    var kar = CC.env.db.all('Karyawan').filter(function (k) { return !c || c[k.id]; });
    var skor = function (bulan) {
      var akhir = CC.akhirBulan(bulan) < hari ? CC.akhirBulan(bulan) : hari, abs = {}, wajib = 0, hadir = 0;
      CC.absensiBulan(bulan).forEach(function (a) { abs[a.KaryawanID + a.Tanggal] = a; });
      kar.forEach(function (k) { var t = bulan + '-01', j = 0; while (t <= akhir && j++ < 32) { var st = CC.statusHarian(k, t, abs[k.id + t], CC.env.now()); if (!CC.STATUS_TAK_WAJIB[st]) { wajib++; if (CC.STATUS_HADIR[st]) hadir++; } t = CC.tambahHari(t, 1); } });
      return { persen: wajib ? Math.round(hadir / wajib * 1000) / 10 : 0, wajib: wajib, hadir: hadir };
    };
    var s1 = skor(ym), s0 = skor(lalu);
    /* garis 7 hari terakhir (atau seluruh bulan) */
    var abs = {}, absL = {};
    CC.absensiBulan(ym).forEach(function (a) { abs[a.KaryawanID + a.Tanggal] = a; });
    var akhirSeri = CC.akhirBulan(ym) < hari ? CC.akhirBulan(ym) : hari, seri = [], n = p.rentang === 'bulan' ? CC.keTanggal(akhirSeri).getDate() : 7;
    var butuhLalu = false;
    for (var i = n - 1; i >= 0; i--) { var t = CC.tambahHari(akhirSeri, -i); if (t.slice(0, 7) !== ym) butuhLalu = true; seri.push(t); }
    if (butuhLalu) CC.absensiBulan(CC.periodeSebelum(ym)).forEach(function (a) { absL[a.KaryawanID + a.Tanggal] = a; });
    var garis = seri.map(function (t) {
      var w = 0, h = 0, tl = 0;
      kar.forEach(function (k) { var a = abs[k.id + t] || absL[k.id + t], st = CC.statusHarian(k, t, a, CC.env.now()); if (!CC.STATUS_TAK_WAJIB[st]) { w++; if (CC.STATUS_HADIR[st]) h++; if (st === 'Terlambat') tl++; } });
      return { tanggal: t, persen: w ? Math.round(h / w * 100) : null, hadir: h, terlambat: tl };
    });
    /* donat status sebulan */
    var donat = { Proyek: 0, Standby: 0, Cuti: 0, Izin: 0, Sakit: 0, FPD: 0, Alfa: 0 };
    kar.forEach(function (k) { var t = ym + '-01', j = 0; while (t <= akhirSeri && j++ < 32) { var a = abs[k.id + t], st = CC.statusHarian(k, t, a, CC.env.now()); if (st === 'Dinas Luar' || st === 'FPD') donat.FPD++; else if (/^Cuti/.test(st)) donat.Cuti++; else if (CC.STATUS_HADIR[st]) donat[(a && a.StatusPenempatan) === 'Standby' ? 'Standby' : 'Proyek']++; else if (donat[st] !== undefined) donat[st]++; t = CC.tambahHari(t, 1); } });
    /* keterlambatan per lokasi */
    var telat = {};
    CC.absensiBulan(ym).forEach(function (a) { if ((c && !c[a.KaryawanID]) || a.Status !== 'Terlambat') return; var l = (db.get('Lokasi_Proyek', a.LokasiID) || {}).Nama || '-'; telat[l] = telat[l] || { lokasi: l, kali: 0, menit: 0 }; telat[l].kali++; telat[l].menit += CC.angka(a.MenitTerlambat); });
    var out = { periode: ym, skor: s1, skorLalu: s0, selisih: Math.round((s1.persen - s0.persen) * 10) / 10, garis: garis, donat: donat, telat: Object.keys(telat).map(function (x) { return telat[x]; }).sort(function (a, b) { return b.kali - a.kali; }) };
    if (u.peran !== 'atasan') {
      /* biaya tenaga kerja per proyek (alokasi slip proporsional hari) + tren uang makan 6 bulan */
      var biaya = {};
      CC.slipBulan(ym).forEach(function (s) {
        var r = {}; try { r = JSON.parse(s.RincianLokasi || '{}'); } catch (e) { }
        var tot = (r.lokasi || []).reduce(function (a, l) { return a + l.hari; }, 0);
        (r.lokasi || []).forEach(function (l) { biaya[l.lokasi] = biaya[l.lokasi] || { lokasi: l.lokasi, biaya: 0, uangMakan: 0 }; biaya[l.lokasi].biaya += tot ? CC.angka(s.Total) * l.hari / tot : 0; biaya[l.lokasi].uangMakan += l.total; });
      });
      out.biaya = Object.keys(biaya).map(function (x) { biaya[x].biaya = Math.round(biaya[x].biaya); return biaya[x]; }).sort(function (a, b) { return b.biaya - a.biaya; });
      out.tren = []; for (var j = 5; j >= 0; j--) { var per = CC.periodeSebelum(ym, j), pp = db.get('Payroll_Periode', per); out.tren.push({ periode: per, label: CC.BULAN[+per.slice(5) - 1].slice(0, 3), proyek: pp ? CC.angka(pp.UangMakanProyek) : 0, standby: pp ? CC.angka(pp.UangMakanStandby) : 0, total: pp ? CC.angka(pp.TotalBiaya) : 0 }); }
      out.resign = CC.A['resign.list'].fn({ u: { peran: 'manajemen' } }, {}).ringkas;
    }
    return out;
  }
});

/* ---------- Laporan tabel (dengan filter; ekspor di klien/server) ---------- */
CC.A['laporan.data'] = ({
  roles: ['admin', 'atasan', 'manajemen'],
  fn: function (ctx, p) {
    var db = CC.env.db, u = ctx.u, c = CC.cakupan(u), ym = p.periode || CC.periode(), jenis = p.jenis || 'absensi';
    var lok = function (id) { return (db.get('Lokasi_Proyek', id) || {}).Nama || '-'; };
    if (jenis === 'payroll') {
      if (u.peran === 'atasan') throw CC.galat('FORBIDDEN', 'Laporan payroll hanya untuk HRD dan manajemen.');
      return { kolom: [{ k: 'Nama', label: 'Nama' }, { k: 'Divisi', label: 'Divisi' }, { k: 'lokasi', label: 'Lokasi' }, { k: 'HariProyek', label: 'Hari Proyek', angka: 1 }, { k: 'HariStandby', label: 'Hari Standby', angka: 1 }, { k: 'GajiProyek', label: 'Gaji Proyek', uang: 1 }, { k: 'GajiStandby', label: 'Gaji Standby', uang: 1 }, { k: 'UangMakanProyek', label: 'UM Proyek', uang: 1 }, { k: 'UangMakanStandby', label: 'UM Standby', uang: 1 }, { k: 'Tunjangan', label: 'Tunjangan', uang: 1 }, { k: 'Lembur', label: 'Lembur', uang: 1 }, { k: 'potongan', label: 'Potongan', uang: 1 }, { k: 'Total', label: 'Total', uang: 1 }],
        baris: CC.slipBulan(ym).map(CC.barisSlip), filter: ['Divisi', 'lokasi'] };
    }
    if (jenis === 'karyawan') {
      return { kolom: [{ k: 'NIK', label: 'NIK' }, { k: 'Nama', label: 'Nama' }, { k: 'Jabatan', label: 'Jabatan' }, { k: 'Divisi', label: 'Divisi' }, { k: 'StatusKerja', label: 'Status Kerja' }, { k: 'lokasi', label: 'Penempatan' }, { k: 'statusPenempatan', label: 'Proyek/Standby' }, { k: 'kontrakAkhir', label: 'Kontrak Berakhir' }, { k: 'statusKontrak', label: 'Status Kontrak' }],
        baris: db.all('Karyawan').filter(function (k) { return k.Aktif !== false && (!c || c[k.id]); }).map(function (k) { var r = CC.ringkasKaryawan(k); return { NIK: r.NIK, Nama: r.Nama, Jabatan: r.Jabatan, Divisi: r.Divisi, StatusKerja: r.StatusKerja, lokasi: r.penempatan ? r.penempatan.Lokasi : '-', statusPenempatan: r.penempatan ? r.penempatan.Status : '-', kontrakAkhir: r.kontrak ? r.kontrak.TanggalAkhir || 'Tetap' : '-', statusKontrak: r.kontrak ? r.kontrak.status : '-' }; }),
        filter: ['Divisi', 'statusPenempatan', 'statusKontrak'] };
    }
    if (jenis === 'pengajuan') {
      return { kolom: [{ k: 'Nama', label: 'Nama' }, { k: 'Jenis', label: 'Jenis' }, { k: 'TanggalMulai', label: 'Mulai' }, { k: 'TanggalSelesai', label: 'Selesai' }, { k: 'Durasi', label: 'Durasi', angka: 1 }, { k: 'Status', label: 'Status' }, { k: 'Prioritas', label: 'Prioritas' }],
        baris: db.all('Pengajuan').filter(function (x) { return (!c || c[x.KaryawanID]) && (x.Periode === ym || String(x.TanggalMulai).slice(0, 7) === ym); }).map(function (x) { var r = CC.barisPengajuan(x, u); return r; }),
        filter: ['Jenis', 'Status'] };
    }
    return { kolom: [{ k: 'Tanggal', label: 'Tanggal' }, { k: 'Nama', label: 'Nama' }, { k: 'Divisi', label: 'Divisi' }, { k: 'Lokasi', label: 'Lokasi' }, { k: 'StatusPenempatan', label: 'Proyek/Standby' }, { k: 'Shift', label: 'Shift' }, { k: 'JamMasuk', label: 'Masuk' }, { k: 'JamPulang', label: 'Pulang' }, { k: 'Status', label: 'Status' }, { k: 'MenitTerlambat', label: 'Telat (mnt)', angka: 1 }, { k: 'Anomali', label: 'Anomali' }],
      baris: CC.absensiBulan(ym).filter(function (a) { return !c || c[a.KaryawanID]; }).map(function (a) { var k = db.get('Karyawan', a.KaryawanID) || {}; return { Tanggal: a.Tanggal, Nama: k.Nama || '-', Divisi: k.Divisi || '', Lokasi: lok(a.LokasiID), StatusPenempatan: a.StatusPenempatan || '', Shift: CC.shiftAbsen(a).NamaShift, JamMasuk: a.JamMasuk || '', JamPulang: a.JamPulang || '', Status: a.Status, MenitTerlambat: CC.angka(a.MenitTerlambat), Anomali: a.Anomali || '' }; }).sort(function (a, b) { return String(b.Tanggal).localeCompare(String(a.Tanggal)); }),
      filter: ['Divisi', 'Lokasi', 'StatusPenempatan', 'Shift', 'Status'] };
  }
});

CC.A['audit.list'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    return CC.env.db.where('Log_Audit', 'Periode', p.periode || CC.periode()).map(function (x) { return { Waktu: x.Waktu, Pengguna: x.Pengguna, Aksi: x.Aksi, Tabel: x.Tabel, RefID: x.RefID, Data: x.Data }; })
      .sort(function (a, b) { return String(b.Waktu).localeCompare(String(a.Waktu)); }).slice(0, 500);
  }
});

/* ---------- Pengaturan (Kelas C) ---------- */
CC.A['pengaturan.get'] = ({
  roles: ['admin'],
  fn: function () { var o = {}; Object.keys(CC.SET_DEFAULT).forEach(function (k) { o[k] = CC.set(k); }); return { nilai: o, matriks: CC.matriksNotif(), rahasia: CC.env.rahasiaStatus() }; }
});
CC.A['pengaturan.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, ubah = {};
    Object.keys(p.nilai || {}).forEach(function (k) {
      if (CC.SET_DEFAULT[k] === undefined) return;   // allowlist
      var v = String(p.nilai[k] == null ? '' : p.nilai[k]).slice(0, 5000);
      if (db.get('Pengaturan', k)) db.update('Pengaturan', k, { Nilai: v }); else db.insert('Pengaturan', [{ id: k, Nilai: v, Keterangan: '' }]);
      ubah[k] = v;
    });
    if (p.matriks) { var v2 = JSON.stringify(p.matriks); if (db.get('Pengaturan', 'NOTIF_MATRIKS')) db.update('Pengaturan', 'NOTIF_MATRIKS', { Nilai: v2 }); else db.insert('Pengaturan', [{ id: 'NOTIF_MATRIKS', Nilai: v2, Keterangan: 'Matriks notifikasi per kejadian' }]); }
    if (p.rahasia) CC.env.simpanRahasia(p.rahasia);   // allowlist ada di adaptor
    CC.audit(ctx, 'ubah_pengaturan', 'Pengaturan', '', { kunci: Object.keys(ubah), rahasia: p.rahasia ? Object.keys(p.rahasia) : [] });
    return { ok: true };
  }
});

/* ---------- Pekerjaan harian (pemicu 06:00) ---------- */
CC.harian = function () {
  var db = CC.env.db, hari = CC.tgl(), kirim = 0;
  var sudah = {}; db.all('AntrianNotif').forEach(function (a) { if (a.Event === 'KONTRAK_HABIS') sudah[a.RefID] = 1; });
  db.all('Kontrak').forEach(function (k) {
    if (CC.statusKontrak(k) !== 'Akan Habis' || sudah[k.id]) return;
    var kar = db.get('Karyawan', k.KaryawanID) || {}, at = kar.AtasanID ? db.get('Karyawan', kar.AtasanID) : null;
    kirim += CC.notif('KONTRAK_HABIS', CC.penerimaAdmin().concat(at ? [CC.penerimaKaryawan(at)] : []), { pegawai: kar.Nama, akhir: CC.tglPanjang(k.TanggalAkhir) }, k.id);
  });
  db.all('Karyawan').forEach(function (k) { if (k.Aktif !== false && k.TanggalKeluar && k.TanggalKeluar < hari) db.update('Karyawan', k.id, { Aktif: false }); });
  return kirim;
};

/* ---------- v1.5.2: Segarkan data dari Airtable (admin) ----------
 * Membuang semua cache server (tabel & respons) lalu membaca ulang tabel utama, sehingga data yang diubah langsung di
 * Airtable langsung terlihat. Sekaligus melaporkan baris tanpa kolom id (tidak bisa dibuka aplikasi). Tidak mengubah data. */
CC.SEGARKAN_TABEL = [['Karyawan', 'karyawan', 'Nama'], ['Lokasi_Proyek', 'lokasi', 'Nama'], ['Kontrak', 'kontrak', 'Nomor']];
CC.A['sistem.segarkan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx) {
    if (CC.env.segarkanCache) CC.env.segarkanCache();
    var ringkas = CC.SEGARKAN_TABEL.map(function (t) {
      var rows = CC.env.db.all(t[0]), kosong = rows.filter(function (r) { return !String(r.id || '').trim(); });
      return { tabel: t[0], label: t[1], jumlah: rows.length - kosong.length, tanpaId: kosong.length, contoh: kosong.slice(0, 8).map(function (r) { return String(r[t[2]] || r.NIK || '(tanpa nama)'); }) };
    });
    CC.audit(ctx, 'sistem.segarkan', 'Sistem', '', ringkas.map(function (x) { return x.tabel + ' ' + x.jumlah + (x.tanpaId ? ' (+' + x.tanpaId + ' tanpa id)' : ''); }).join(', '));
    return { waktu: CC.waktu(CC.env.now()), tabel: ringkas };
  }
});
