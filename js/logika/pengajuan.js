/* =====================================================================
 * KaryawanHub — LOGIKA CUTI, IZIN, SAKIT, DINAS LUAR, LEMBUR
 * Alur: karyawan → atasan → HRD (cuti, lembur, FPD selalu sampai HRD karena memengaruhi payroll)
 * FPD = Formulir Perjalanan Dinas: dibayar gaji proyek + uang makan proyek lokasi tujuan.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.JENIS_PENGAJUAN = ['Cuti Standby', 'Cuti Pulang', 'Cuti Tahunan', 'Sakit', 'Izin', 'Lembur', 'FPD'];
CC.PERLU_HRD = { 'Off Day': 1, 'Cuti Standby': 1, 'Cuti Pulang': 1, 'Cuti Tahunan': 1, Lembur: 1, FPD: 1 };
/* durasi dihitung hari kalender (rotasi lapangan) atau hari kerja (memotong kuota / alfa) */
CC.DURASI_KALENDER = { 'Cuti Standby': 1, 'Cuti Pulang': 1, FPD: 1 };
CC.JENIS_LAMA = { Cuti: 'Cuti Tahunan', 'Dinas Luar': 'FPD' };

CC.hitungHariKerja = function (mulai, selesai, kid) {   // v1.5.12: mengikuti hari kerja & libur lokasi penempatan karyawan
  var n = 0, t = mulai, batas = 0; selesai = selesai || mulai;
  while (t <= selesai && batas++ < 400) { if (CC.hariKerja(t, kid ? CC.lokasiPada(kid, t) : '')) n++; t = CC.tambahHari(t, 1); }
  return n;
};
CC.sisaCuti = function (kid, tahun) {
  var k = CC.env.db.get('Karyawan', kid) || {};
  var kuota = k.KuotaCuti === '' || k.KuotaCuti == null ? CC.setAngka('KUOTA_CUTI_DEFAULT') : CC.angka(k.KuotaCuti);
  var pakai = CC.env.db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && (x.Jenis === 'Cuti Tahunan' || x.Jenis === 'Cuti') && (x.Status === 'Disetujui' || /^Menunggu/.test(x.Status)) && String(x.TanggalMulai).slice(0, 4) === String(tahun); })
    .reduce(function (s, x) { return s + CC.angka(x.Durasi); }, 0);
  return { kuota: kuota, terpakai: pakai, sisa: kuota - pakai };
};

/* ---------- v1.5.13: Off Day — 1 hari libur wajib dalam setiap N hari, diajukan karyawan sendiri ----------
 * N = Lokasi_Proyek.OffDayTiap (0/kosong = lokasi tanpa off day). Jarak antar-off day minimal N hari.
 * Gaji hari itu tetap dibayar sesuai penempatan; uang makan mengikuti setelan OFF_DAY_UM. */
CC.OFF_MUNDUR = 3;    // hari ke belakang yang masih boleh diajukan (lupa mengajukan) → selalu menunggu HRD
CC.OFF_MAJU = 60;
CC.offTiap = function (kid, tgl) {
  var k = CC.env.db.get('Karyawan', kid), p = CC.penempatanPada(kid, tgl), l = p ? CC.env.db.get('Lokasi_Proyek', p.LokasiID) : null;
  return !k || !l || CC.bebasAbsenPada(k, tgl, p) ? 0 : Math.round(CC.angka(l.OffDayTiap));
};
CC.offAktif = function (kid) {
  return CC.env.db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && x.Jenis === 'Off Day' && x.Status !== 'Ditolak' && x.Status !== 'Dibatalkan'; }).sort(function (a, b) { return String(a.TanggalMulai).localeCompare(String(b.TanggalMulai)); });
};
/* jumlah hari masuk kerja berturut-turut sampai `hari` (atau kemarin bila hari ini belum absen) */
CC.hariBerturut = function (kid, hari, peta) {
  var ada = peta ? function (t) { var a = peta[kid + t]; return !!a && !!CC.STATUS_HADIR[a.Status]; } : function (t) { var a = CC.absenHari(kid, t); return !!a && !!CC.STATUS_HADIR[a.Status]; };
  var t = ada(hari) ? hari : CC.tambahHari(hari, -1), n = 0;
  while (n < 60 && ada(t)) { n++; t = CC.tambahHari(t, -1); }
  return n;
};
CC.infoOff = function (kid, hari) {
  hari = hari || CC.tgl(CC.kiniKar(kid)); var tiap = CC.offTiap(kid, hari); if (!tiap) return null;
  var rows = CC.offAktif(kid), lalu = null, nanti = null, boleh = hari, jaga = 0;
  rows.forEach(function (x) { if (x.TanggalMulai <= hari) lalu = x; else if (!nanti) nanti = x; });
  var aHi = CC.absenHari(kid, hari); if (aHi && CC.STATUS_HADIR[aHi.Status]) boleh = CC.tambahHari(hari, 1);   // sudah masuk hari ini
  while (jaga++ < 120 && rows.some(function (x) { return Math.abs(CC.selisihHari(x.TanggalMulai, boleh)) < tiap; })) boleh = CC.tambahHari(boleh, 1);
  var n = CC.hariBerturut(kid, hari), hi = lalu && lalu.TanggalMulai === hari ? lalu : null;
  return { tiap: tiap, terakhir: lalu ? lalu.TanggalMulai : '', berikut: nanti ? { id: nanti.id, tanggal: nanti.TanggalMulai, status: nanti.Status } : null, bolehMulai: boleh, hariIni: hi ? { id: hi.id, status: hi.Status } : null,
    berturut: n, perlu: !hi && n >= tiap - 2 && !(nanti && CC.selisihHari(hari, nanti.TanggalMulai) <= Math.max(0, tiap - n)), langsung: CC.set('OFF_DAY_LANGSUNG') !== 'tidak', um: CC.set('OFF_DAY_UM') !== 'tidak' };
};
CC.bolehBatalOff = function (x, u) {
  if (x.Jenis !== 'Off Day' || x.Status !== 'Disetujui' || CC.periodeTerkunci(String(x.TanggalMulai).slice(0, 7))) return false;
  return u.peran === 'admin' || (x.KaryawanID === u.kid && x.TanggalMulai >= CC.tgl(CC.kiniKar(x.KaryawanID)));
};
CC.A['pengajuan.offday'] = ({
  roles: ['admin', 'atasan', 'karyawan'], tulis: true,
  fn: function (ctx, p) {
    var u = ctx.u, kid = u.kid; if (!kid) throw CC.galat('VALIDATION', 'Akun Anda belum terhubung ke data karyawan.');
    CC.wajib(p, ['Tanggal']);
    var db = CC.env.db, k = db.get('Karyawan', kid), t = p.Tanggal, hari = CC.tgl(CC.kiniKar(kid));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { Tanggal: 'Periksa tanggal' });
    if (CC.aksesTerblokir(k)) throw CC.galat('FORBIDDEN', 'Akses pengajuan Anda sudah dinonaktifkan.');
    var tiap = CC.offTiap(kid, t); if (!tiap) throw CC.galat('VALIDATION', 'Lokasi penempatan Anda pada tanggal itu tidak memakai Off Day.', { Tanggal: 'Hubungi HRD' });
    if (CC.selisihHari(t, hari) > CC.OFF_MUNDUR) throw CC.galat('VALIDATION', 'Off Day paling lambat diajukan ' + CC.OFF_MUNDUR + ' hari sesudahnya. Hubungi HRD.', { Tanggal: 'Terlalu lama' });
    if (CC.selisihHari(hari, t) > CC.OFF_MAJU) throw CC.galat('VALIDATION', 'Off Day paling jauh ' + CC.OFF_MAJU + ' hari ke depan.', { Tanggal: 'Terlalu jauh' });
    if (CC.periodeTerkunci(t.slice(0, 7))) throw CC.galat('CONFLICT', 'Payroll ' + CC.namaPeriode(t.slice(0, 7)) + ' sudah dikunci.');
    var dekat = CC.offAktif(kid).filter(function (x) { return Math.abs(CC.selisihHari(x.TanggalMulai, t)) < tiap; })[0];
    if (dekat) throw CC.galat('CONFLICT', 'Off Day hanya 1 hari dalam setiap ' + tiap + ' hari. Anda sudah off ' + CC.tglPanjang(dekat.TanggalMulai) + '.', { Tanggal: 'Pilih tanggal lain' });
    var lain = db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && x.Jenis !== 'Lembur' && x.Status !== 'Ditolak' && x.Status !== 'Dibatalkan' && CC.dalamRentang(t, x.TanggalMulai, x.TanggalSelesai || x.TanggalMulai); })[0];
    if (lain) throw CC.galat('CONFLICT', 'Sudah ada pengajuan ' + lain.Jenis + ' pada tanggal tersebut.');
    var a = CC.absenHari(kid, t); if (a && CC.STATUS_HADIR[a.Status]) throw CC.galat('CONFLICT', 'Anda sudah absen pada ' + CC.tglPanjang(t) + '.', { Tanggal: 'Pilih hari lain' });
    var mundur = t < hari, langsung = CC.set('OFF_DAY_LANGSUNG') !== 'tidak' && !mundur;
    var rec = { id: CC.id('PGJ'), KaryawanID: kid, Jenis: 'Off Day', LokasiID: '', TanggalMulai: t, TanggalSelesai: t, Durasi: 1, Alasan: CC.teks(p.Catatan, 500) || 'Off day rutin', LampiranID: '', Prioritas: 'Sedang', Status: langsung ? 'Disetujui' : 'Menunggu HRD', Periode: t.slice(0, 7), Dibuat: CC.waktu() };
    if (langsung) rec.ApproverHRD = 'Otomatis (Off Day)';
    db.insert('Pengajuan', [rec]);
    CC.notif('PENGAJUAN_BARU', CC.penerimaAdmin(), { pemohon: k.Nama, jenis: 'Off Day' + (langsung ? ' (langsung berlaku)' : mundur ? ' (susulan)' : ''), tanggal: CC.tglPanjang(t), prioritas: 'Sedang' }, rec.id);
    CC.audit(ctx, 'ajukan_off_day', 'Pengajuan', rec.id, { tanggal: t, status: rec.Status });
    return CC.barisPengajuan(rec, u);
  }
});

CC.barisPengajuan = function (x, u) {
  var db = CC.env.db, k = db.get('Karyawan', x.KaryawanID) || {};
  var milikSendiri = x.KaryawanID === u.kid;
  var boleh = !milikSendiri && ((u.peran === 'admin' && /^Menunggu/.test(x.Status)) || (u.peran === 'atasan' && x.Status === 'Menunggu Atasan' && k.AtasanID === u.kid));
  return {
    id: x.id, Jenis: x.Jenis, KaryawanID: x.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', TanggalMulai: x.TanggalMulai, TanggalSelesai: x.TanggalSelesai || x.TanggalMulai,
    LokasiID: x.LokasiID || '', LokasiTujuan: x.LokasiID ? ((db.get('Lokasi_Proyek', x.LokasiID) || {}).Nama || '') : '',
    Durasi: CC.angka(x.Durasi), satuan: x.Jenis === 'Lembur' ? 'jam' : 'hari', Alasan: x.Alasan || '', Prioritas: x.Prioritas || 'Sedang', Status: x.Status, Catatan: x.Catatan || '',
    ApproverAtasan: x.ApproverAtasan || '', ApproverHRD: x.ApproverHRD || '', punyaLampiran: !!x.LampiranID, Dibuat: x.Dibuat || '',
    milikSendiri: milikSendiri, bolehPutuskan: boleh, bolehBatal: (milikSendiri && /^Menunggu/.test(x.Status)) || CC.bolehBatalOff(x, u)
  };
};

CC.A['pengajuan.list'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx, p) {
    var u = ctx.u, c = CC.cakupan(u), hari = CC.tgl();
    var rows = CC.env.db.all('Pengajuan').filter(function (x) { return !c || c[x.KaryawanID]; }).map(function (x) { return CC.barisPengajuan(x, u); });
    var urut = { Mendesak: 0, Sedang: 1, Rendah: 2 };
    rows.sort(function (a, b) { return (b.bolehPutuskan - a.bolehPutuskan) || (urut[a.Prioritas] - urut[b.Prioritas]) || String(b.Dibuat).localeCompare(String(a.Dibuat)); });
    return {
      rows: rows, hariIni: hari,
      sisaCuti: u.kid ? CC.sisaCuti(u.kid, hari.slice(0, 4)) : null, offDay: u.kid ? CC.infoOff(u.kid) : null,
      jumlahPersetujuan: rows.filter(function (r) { return r.bolehPutuskan; }).length
    };
  }
});

CC.A['pengajuan.ajukan'] = ({
  roles: ['admin', 'atasan', 'karyawan'], tulis: true,
  fn: function (ctx, p) {
    var u = ctx.u; if (!u.kid) throw CC.galat('VALIDATION', 'Akun Anda belum terhubung ke data karyawan.');
    CC.wajib(p, ['Jenis', 'TanggalMulai', 'Alasan']);
    if (CC.JENIS_PENGAJUAN.indexOf(p.Jenis) < 0) throw CC.galat('VALIDATION', 'Jenis pengajuan tidak dikenal.', { Jenis: 'Pilih jenis' });
    var db = CC.env.db, k = db.get('Karyawan', u.kid);
    if (CC.aksesTerblokir(k)) throw CC.galat('FORBIDDEN', 'Akses pengajuan Anda sudah dinonaktifkan.');
    var mulai = p.TanggalMulai, selesai = p.Jenis === 'Lembur' ? mulai : (p.TanggalSelesai || mulai), durasi;
    if (selesai < mulai) throw CC.galat('VALIDATION', 'Tanggal selesai sebelum tanggal mulai.', { TanggalSelesai: 'Periksa tanggal' });
    if (p.Jenis === 'Lembur') { durasi = CC.angka(p.Durasi); if (durasi <= 0 || durasi > 12) throw CC.galat('VALIDATION', 'Durasi lembur 0,5–12 jam.', { Durasi: 'Isi jam lembur' }); }
    else if (CC.DURASI_KALENDER[p.Jenis]) durasi = CC.selisihHari(mulai, selesai) + 1;
    else { durasi = CC.hitungHariKerja(mulai, selesai, u.kid); if (!durasi) throw CC.galat('VALIDATION', 'Rentang tanggal tidak memuat hari kerja.', { TanggalMulai: 'Pilih hari kerja' }); }
    if (p.Jenis === 'FPD' && p.LokasiID && !db.get('Lokasi_Proyek', p.LokasiID)) throw CC.galat('VALIDATION', 'Lokasi tujuan tidak ditemukan.', { LokasiID: 'Pilih lokasi' });
    if (p.Jenis === 'Cuti Tahunan') { var s = CC.sisaCuti(u.kid, mulai.slice(0, 4)); if (durasi > s.sisa) throw CC.galat('VALIDATION', 'Sisa cuti Anda ' + s.sisa + ' hari, pengajuan ' + durasi + ' hari.', { TanggalSelesai: 'Melebihi sisa cuti' }); }
    if (p.Jenis === 'Sakit' && !p.lampiran && durasi > 1) throw CC.galat('VALIDATION', 'Sakit lebih dari 1 hari wajib melampirkan surat dokter.', { lampiran: 'Unggah foto surat dokter' });
    var bentrok = db.all('Pengajuan').filter(function (x) { return x.KaryawanID === u.kid && x.Jenis !== 'Lembur' && p.Jenis !== 'Lembur' && x.Status !== 'Ditolak' && x.Status !== 'Dibatalkan' && !(selesai < x.TanggalMulai || mulai > (x.TanggalSelesai || x.TanggalMulai)); })[0];
    if (bentrok) throw CC.galat('CONFLICT', 'Sudah ada pengajuan ' + bentrok.Jenis + ' pada tanggal tersebut.');
    var lampiran = '';
    if (p.lampiran) { if (String(p.lampiran).length > 3000000) throw CC.galat('VALIDATION', 'Lampiran terlalu besar (maks ±2 MB).'); lampiran = CC.env.simpanFoto(p.lampiran, 'lampiran_' + u.kid + '_' + mulai); }
    var atasan = k.AtasanID ? db.get('Karyawan', k.AtasanID) : null;
    var status = atasan && u.peran !== 'admin' ? 'Menunggu Atasan' : 'Menunggu HRD';
    var rec = { id: CC.id('PGJ'), KaryawanID: u.kid, Jenis: p.Jenis, LokasiID: p.Jenis === 'FPD' ? CC.teks(p.LokasiID) : '', TanggalMulai: mulai, TanggalSelesai: selesai, Durasi: durasi, Alasan: CC.teks(p.Alasan, 1000), LampiranID: lampiran, Prioritas: ['Mendesak', 'Sedang', 'Rendah'].indexOf(p.Prioritas) > -1 ? p.Prioritas : 'Sedang', Status: status, Periode: mulai.slice(0, 7), Dibuat: CC.waktu() };
    db.insert('Pengajuan', [rec]);
    if (lampiran) CC.tugas('LAMPIRAN', rec.id, { tabel: 'Pengajuan', kolom: 'LampiranID', fileId: lampiran });
    var tujuan = status === 'Menunggu Atasan' ? [CC.penerimaKaryawan(atasan)] : CC.penerimaAdmin();
    CC.notif('PENGAJUAN_BARU', tujuan, { pemohon: k.Nama, jenis: p.Jenis, tanggal: CC.tglPanjang(mulai) + (selesai !== mulai ? ' – ' + CC.tglPanjang(selesai) : ''), prioritas: rec.Prioritas }, rec.id);
    CC.audit(ctx, 'ajukan_' + p.Jenis.toLowerCase().replace(' ', '_'), 'Pengajuan', rec.id, { Jenis: p.Jenis, mulai: mulai, durasi: durasi });
    return CC.barisPengajuan(rec, u);
  }
});

CC.A['pengajuan.putuskan'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, x = db.get('Pengajuan', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Pengajuan tidak ditemukan.');
    var row = CC.barisPengajuan(x, ctx.u); if (!row.bolehPutuskan) throw CC.galat('FORBIDDEN', 'Anda tidak dapat memutuskan pengajuan ini (status: ' + x.Status + ').');
    var setuju = p.keputusan === 'setuju', patch = { Catatan: CC.teks(p.catatan, 500) }, nama = ctx.u.nama + ' (' + CC.waktu().slice(0, 16) + ')';
    if (!setuju) patch.Status = 'Ditolak';
    else if (x.Status === 'Menunggu Atasan' && ctx.u.peran === 'atasan') patch.Status = CC.PERLU_HRD[x.Jenis] ? 'Menunggu HRD' : 'Disetujui';
    else patch.Status = 'Disetujui';
    if (x.Status === 'Menunggu Atasan') patch.ApproverAtasan = nama; else patch.ApproverHRD = nama;
    if (ctx.u.peran === 'admin' && x.Status === 'Menunggu Atasan') patch.ApproverHRD = nama;
    db.update('Pengajuan', x.id, patch);
    var k = db.get('Karyawan', x.KaryawanID);
    if (patch.Status === 'Menunggu HRD') CC.notif('PENGAJUAN_BARU', CC.penerimaAdmin(), { pemohon: k.Nama, jenis: x.Jenis, tanggal: CC.tglPanjang(x.TanggalMulai), prioritas: x.Prioritas }, x.id);
    else CC.notif('PENGAJUAN_DIPUTUSKAN', [CC.penerimaKaryawan(k)], { jenis: x.Jenis, tanggal: CC.tglPanjang(x.TanggalMulai), status: patch.Status, catatan: patch.Catatan ? 'Catatan: ' + patch.Catatan : '' }, x.id);
    CC.audit(ctx, setuju ? 'setujui_pengajuan' : 'tolak_pengajuan', 'Pengajuan', x.id, { status: patch.Status, catatan: patch.Catatan });
    Object.keys(patch).forEach(function (f) { x[f] = patch[f]; });
    return CC.barisPengajuan(x, ctx.u);
  }
});

CC.A['pengajuan.batal'] = ({
  roles: ['admin', 'atasan', 'karyawan'], tulis: true,
  fn: function (ctx, p) {
    var x = CC.env.db.get('Pengajuan', p.id); if (!x || (x.KaryawanID !== ctx.u.kid && !CC.bolehBatalOff(x, ctx.u))) throw CC.galat('NOT_FOUND', 'Pengajuan tidak ditemukan.');
    if (!/^Menunggu/.test(x.Status) && !CC.bolehBatalOff(x, ctx.u)) throw CC.galat('CONFLICT', 'Pengajuan yang sudah diputuskan tidak dapat dibatalkan.');
    CC.env.db.update('Pengajuan', x.id, { Status: 'Dibatalkan' });
    CC.audit(ctx, 'batal_pengajuan', 'Pengajuan', x.id);
    return { ok: true };
  }
});

CC.A['pengajuan.lampiran'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx, p) {
    var x = CC.env.db.get('Pengajuan', p.id); if (!x || !x.LampiranID) throw CC.galat('NOT_FOUND', 'Lampiran tidak ada.');
    CC.pastikanLihat(ctx.u, x.KaryawanID);
    return { data: CC.env.bacaFoto(x.LampiranID) };
  }
});
