/* =====================================================================
 * KaryawanHub — LOGIKA RESIGN & SURAT PENGALAMAN KERJA
 * Alur: karyawan ajukan → atasan setujui → HRD verifikasi checklist serah terima → surat terbit otomatis
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.CHECKLIST_RESIGN = ['Serah terima pekerjaan & dokumen', 'Pengembalian aset/inventaris kantor', 'Pelunasan kasbon', 'Pencabutan akses sistem & email', 'Exit interview'];

CC.barisResign = function (r, u) {
  var db = CC.env.db, k = db.get('Karyawan', r.KaryawanID) || {}, cl = [];
  try { cl = JSON.parse(r.Checklist || '[]'); } catch (e) { }
  var surat = r.SuratID ? db.get('Surat_Pengalaman_Kerja', r.SuratID) : null;
  return {
    id: r.id, KaryawanID: r.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', Divisi: k.Divisi || '', TanggalPengajuan: r.TanggalPengajuan, TanggalEfektif: r.TanggalEfektif,
    Alasan: r.Alasan || '', Status: r.Status, ApproverAtasan: r.ApproverAtasan || '', ApproverHRD: r.ApproverHRD || '', checklist: cl,
    surat: surat ? { id: surat.id, Nomor: surat.Nomor, TanggalTerbit: surat.TanggalTerbit, siap: !!surat.FileID } : null,
    milikSendiri: r.KaryawanID === u.kid,
    bolehAtasan: u.peran === 'atasan' && r.Status === 'Menunggu Atasan' && k.AtasanID === u.kid,
    bolehHRD: u.peran === 'admin' && (r.Status === 'Verifikasi HRD' || r.Status === 'Menunggu Atasan')
  };
};

CC.A['resign.list'] = ({
  roles: CC.SEMUA,
  fn: function (ctx) {
    var db = CC.env.db, u = ctx.u, semua = db.all('Resign');
    var ringkas = { menunggu: semua.filter(function (r) { return /Menunggu|Verifikasi/.test(r.Status); }).length, disetujui: semua.filter(function (r) { return r.Status === 'Disetujui'; }).length, tahunIni: semua.filter(function (r) { return r.Status === 'Disetujui' && String(r.TanggalEfektif).slice(0, 4) === CC.tgl().slice(0, 4); }).length };
    if (u.peran === 'manajemen') return { ringkas: ringkas, rows: [] };
    var c = CC.cakupan(u);
    var rows = semua.filter(function (r) { return !c || c[r.KaryawanID]; }).map(function (r) { return CC.barisResign(r, u); })
      .sort(function (a, b) { return String(b.TanggalPengajuan).localeCompare(String(a.TanggalPengajuan)); });
    var saya = u.kid ? semua.filter(function (r) { return r.KaryawanID === u.kid && r.Status !== 'Ditolak' && r.Status !== 'Dibatalkan'; })[0] : null;
    return { ringkas: ringkas, rows: rows, punyaAktif: !!saya, checklistBawaan: CC.CHECKLIST_RESIGN };
  }
});

CC.A['resign.ajukan'] = ({
  roles: ['atasan', 'karyawan', 'admin'], tulis: true,
  fn: function (ctx, p) {
    var u = ctx.u; if (!u.kid) throw CC.galat('VALIDATION', 'Akun belum terhubung ke data karyawan.');
    CC.wajib(p, ['TanggalEfektif', 'Alasan']);
    if (p.TanggalEfektif < CC.tgl()) throw CC.galat('VALIDATION', 'Tanggal efektif tidak boleh sebelum hari ini.', { TanggalEfektif: 'Pilih tanggal mendatang' });
    var db = CC.env.db, k = db.get('Karyawan', u.kid);
    if (db.all('Resign').some(function (r) { return r.KaryawanID === u.kid && r.Status !== 'Ditolak' && r.Status !== 'Dibatalkan'; })) throw CC.galat('CONFLICT', 'Anda sudah memiliki pengajuan resign.');
    var atasan = k.AtasanID ? db.get('Karyawan', k.AtasanID) : null;
    var r = { id: CC.id('RSG'), KaryawanID: u.kid, TanggalPengajuan: CC.tgl(), TanggalEfektif: p.TanggalEfektif, Alasan: CC.teks(p.Alasan, 1000), Status: atasan ? 'Menunggu Atasan' : 'Verifikasi HRD', Checklist: JSON.stringify(CC.CHECKLIST_RESIGN.map(function (x) { return { item: x, selesai: false }; })) };
    db.insert('Resign', [r]);
    CC.notif('RESIGN_DIAJUKAN', atasan ? [CC.penerimaKaryawan(atasan)] : CC.penerimaAdmin(), { pemohon: k.Nama, efektif: CC.tglPanjang(p.TanggalEfektif) }, r.id);
    CC.audit(ctx, 'ajukan_resign', 'Resign', r.id, { efektif: p.TanggalEfektif });
    return CC.barisResign(r, u);
  }
});

CC.A['resign.checklist'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var r = CC.env.db.get('Resign', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Resign tidak ditemukan.');
    if (r.Status === 'Disetujui' || r.Status === 'Ditolak') throw CC.galat('CONFLICT', 'Resign sudah diputuskan.');
    var cl = (p.checklist || []).map(function (x) { return { item: CC.teks(x.item, 120), selesai: !!x.selesai }; }).filter(function (x) { return x.item; });
    CC.env.db.update('Resign', r.id, { Checklist: JSON.stringify(cl) });
    return { ok: true };
  }
});

CC.A['resign.putuskan'] = ({
  roles: ['admin', 'atasan'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, r = db.get('Resign', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Resign tidak ditemukan.');
    var row = CC.barisResign(r, ctx.u), setuju = p.keputusan === 'setuju', nama = ctx.u.nama + ' (' + CC.tgl() + ')';
    if (!row.bolehAtasan && !row.bolehHRD) throw CC.galat('FORBIDDEN', 'Anda tidak dapat memutuskan resign ini.');
    var k = db.get('Karyawan', r.KaryawanID);
    if (!setuju) {
      db.update('Resign', r.id, { Status: 'Ditolak', ApproverHRD: ctx.u.peran === 'admin' ? nama : '', ApproverAtasan: ctx.u.peran === 'atasan' ? nama : r.ApproverAtasan });
      CC.audit(ctx, 'tolak_resign', 'Resign', r.id, { catatan: p.catatan }); return { status: 'Ditolak' };
    }
    if (ctx.u.peran === 'atasan') {
      db.update('Resign', r.id, { Status: 'Verifikasi HRD', ApproverAtasan: nama });
      CC.notif('RESIGN_DIAJUKAN', CC.penerimaAdmin(), { pemohon: k.Nama, efektif: CC.tglPanjang(r.TanggalEfektif) }, r.id);
      CC.audit(ctx, 'setujui_resign_atasan', 'Resign', r.id); return { status: 'Verifikasi HRD' };
    }
    var belum = row.checklist.filter(function (x) { return !x.selesai; });
    if (belum.length && !p.paksa) throw CC.galat('VALIDATION', 'Checklist serah terima belum lengkap: ' + belum.map(function (x) { return x.item; }).join(', ') + '.');
    /* disetujui HRD → tutup masa kerja + terbitkan surat */
    db.update('Karyawan', k.id, { TanggalKeluar: r.TanggalEfektif });
    db.all('Kontrak').forEach(function (x) { if (x.KaryawanID === k.id && x.Status === 'Aktif') db.update('Kontrak', x.id, { Status: 'Diakhiri' }); });
    db.all('Penempatan_Karyawan').forEach(function (x) { if (x.KaryawanID === k.id && (!x.TanggalSelesai || x.TanggalSelesai > r.TanggalEfektif) && x.TanggalMulai <= r.TanggalEfektif) db.update('Penempatan_Karyawan', x.id, { TanggalSelesai: r.TanggalEfektif }); });
    var surat = {
      id: CC.id('SPK'), KaryawanID: k.id, Nomor: CC.nomorBaru('PENGALAMAN', CC.tgl(), {}, true), TanggalTerbit: CC.tgl(), Nama: k.Nama, Jabatan: k.Jabatan || '',
      Departemen: k.Divisi || '', MasaMulai: k.TanggalMasuk, MasaAkhir: r.TanggalEfektif, AlasanBerhenti: 'Mengundurkan diri', FileTTD: '',
      PeriodeKerja: CC.tglPanjang(k.TanggalMasuk) + ' s.d. ' + CC.tglPanjang(r.TanggalEfektif), FileID: '', RiwayatUnduh: '[]'
    };
    db.insert('Surat_Pengalaman_Kerja', [surat]);
    db.update('Resign', r.id, { Status: 'Disetujui', ApproverHRD: nama, SuratID: surat.id, ApproverAtasan: r.ApproverAtasan || (r.Status === 'Menunggu Atasan' ? 'dilewati HRD' : '') });
    CC.tugas('PDF_SURAT', surat.id, { resignId: r.id });
    CC.audit(ctx, 'setujui_resign', 'Resign', r.id, { surat: surat.Nomor, efektif: r.TanggalEfektif, paksa: !!p.paksa });
    return { status: 'Disetujui', surat: surat.Nomor };
  }
});

CC.A['resign.batal'] = ({
  roles: ['atasan', 'karyawan', 'admin'], tulis: true,
  fn: function (ctx, p) {
    var r = CC.env.db.get('Resign', p.id); if (!r || r.KaryawanID !== ctx.u.kid) throw CC.galat('NOT_FOUND', 'Resign tidak ditemukan.');
    if (r.Status === 'Disetujui') throw CC.galat('CONFLICT', 'Resign yang sudah disetujui tidak dapat dibatalkan.');
    CC.env.db.update('Resign', r.id, { Status: 'Dibatalkan' }); CC.audit(ctx, 'batal_resign', 'Resign', r.id); return { ok: true };
  }
});
