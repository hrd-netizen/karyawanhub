/* =====================================================================
 * KaryawanHub — LOGIKA CUTI, IZIN, SAKIT, DINAS LUAR, LEMBUR
 * Alur: karyawan → atasan → HRD (cuti, lembur, FPD selalu sampai HRD karena memengaruhi payroll)
 * FPD = Formulir Perjalanan Dinas: dibayar gaji proyek + uang makan proyek lokasi tujuan.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.JENIS_PENGAJUAN = ['Cuti Standby', 'Cuti Pulang', 'Cuti Tahunan', 'Sakit', 'Izin', 'Lembur', 'FPD'];
CC.PERLU_HRD = { 'Cuti Standby': 1, 'Cuti Pulang': 1, 'Cuti Tahunan': 1, Lembur: 1, FPD: 1 };
/* durasi dihitung hari kalender (rotasi lapangan) atau hari kerja (memotong kuota / alfa) */
CC.DURASI_KALENDER = { 'Cuti Standby': 1, 'Cuti Pulang': 1, FPD: 1 };
CC.JENIS_LAMA = { Cuti: 'Cuti Tahunan', 'Dinas Luar': 'FPD' };

CC.hitungHariKerja = function (mulai, selesai) {
  var n = 0, t = mulai, batas = 0; selesai = selesai || mulai;
  while (t <= selesai && batas++ < 400) { if (CC.hariKerja(t)) n++; t = CC.tambahHari(t, 1); }
  return n;
};
CC.sisaCuti = function (kid, tahun) {
  var k = CC.env.db.get('Karyawan', kid) || {};
  var kuota = k.KuotaCuti === '' || k.KuotaCuti == null ? CC.setAngka('KUOTA_CUTI_DEFAULT') : CC.angka(k.KuotaCuti);
  var pakai = CC.env.db.all('Pengajuan').filter(function (x) { return x.KaryawanID === kid && (x.Jenis === 'Cuti Tahunan' || x.Jenis === 'Cuti') && (x.Status === 'Disetujui' || /^Menunggu/.test(x.Status)) && String(x.TanggalMulai).slice(0, 4) === String(tahun); })
    .reduce(function (s, x) { return s + CC.angka(x.Durasi); }, 0);
  return { kuota: kuota, terpakai: pakai, sisa: kuota - pakai };
};

CC.barisPengajuan = function (x, u) {
  var db = CC.env.db, k = db.get('Karyawan', x.KaryawanID) || {};
  var milikSendiri = x.KaryawanID === u.kid;
  var boleh = !milikSendiri && ((u.peran === 'admin' && /^Menunggu/.test(x.Status)) || (u.peran === 'atasan' && x.Status === 'Menunggu Atasan' && k.AtasanID === u.kid));
  return {
    id: x.id, Jenis: x.Jenis, KaryawanID: x.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', TanggalMulai: x.TanggalMulai, TanggalSelesai: x.TanggalSelesai || x.TanggalMulai,
    LokasiID: x.LokasiID || '', LokasiTujuan: x.LokasiID ? ((db.get('Lokasi_Proyek', x.LokasiID) || {}).Nama || '') : '',
    Durasi: CC.angka(x.Durasi), satuan: x.Jenis === 'Lembur' ? 'jam' : 'hari', Alasan: x.Alasan || '', Prioritas: x.Prioritas || 'Sedang', Status: x.Status, Catatan: x.Catatan || '',
    ApproverAtasan: x.ApproverAtasan || '', ApproverHRD: x.ApproverHRD || '', punyaLampiran: !!x.LampiranID, Dibuat: x.Dibuat || '',
    milikSendiri: milikSendiri, bolehPutuskan: boleh, bolehBatal: milikSendiri && /^Menunggu/.test(x.Status)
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
      sisaCuti: u.kid ? CC.sisaCuti(u.kid, hari.slice(0, 4)) : null,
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
    else { durasi = CC.hitungHariKerja(mulai, selesai); if (!durasi) throw CC.galat('VALIDATION', 'Rentang tanggal tidak memuat hari kerja.', { TanggalMulai: 'Pilih hari kerja' }); }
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
    var x = CC.env.db.get('Pengajuan', p.id); if (!x || x.KaryawanID !== ctx.u.kid) throw CC.galat('NOT_FOUND', 'Pengajuan tidak ditemukan.');
    if (!/^Menunggu/.test(x.Status)) throw CC.galat('CONFLICT', 'Pengajuan yang sudah diputuskan tidak dapat dibatalkan.');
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
