/* =====================================================================
 * KaryawanHub — LOGIKA KARYAWAN, KONTRAK, LOKASI, TARIF, PENEMPATAN
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

/* Penempatan yang berlaku pada tanggal tertentu (riwayat tidak pernah diubah) */
CC.penempatanPada = function (kid, tgl) {
  var cocok = CC.env.db.all('Penempatan_Karyawan').filter(function (p) { return p.KaryawanID === kid && CC.dalamRentang(tgl, p.TanggalMulai, p.TanggalSelesai); });
  cocok.sort(function (a, b) { return String(b.TanggalMulai).localeCompare(String(a.TanggalMulai)); });
  return cocok[0] || null;
};
/* Tarif uang makan: status + masa berlaku, lalu urutan (v1.5.5):
 * 1) khusus karyawan di lokasi itu  2) khusus karyawan semua lokasi  3) tarif lokasi  4) tarif umum (LokasiID kosong).
 * Hasil { nominal, khusus } atau null bila belum diatur. Tanpa kid = hanya tarif lokasi/umum (seperti sebelum v1.5.5). */
CC.tarifInfo = function (lokasiId, status, tgl, kid) {
  var semua = CC.env.db.all('Tarif_Uang_Makan').filter(function (t) { return t.Status === status && CC.dalamRentang(tgl, t.BerlakuMulai, t.BerlakuSampai); });
  var lok = lokasiId || '', tingkat = [
    function (t) { return !!kid && t.KaryawanID === kid && (t.LokasiID || '') === lok && !!lok; },
    function (t) { return !!kid && t.KaryawanID === kid && !t.LokasiID; },
    function (t) { return !t.KaryawanID && (t.LokasiID || '') === lok && !!lok; },
    function (t) { return !t.KaryawanID && !t.LokasiID; }];
  for (var i = 0; i < tingkat.length; i++) {
    var pilih = semua.filter(tingkat[i]);
    if (!pilih.length) continue;
    pilih.sort(function (a, b) { return String(b.BerlakuMulai).localeCompare(String(a.BerlakuMulai)); });
    return { nominal: CC.angka(pilih[0].Nominal), khusus: i < 2 };
  }
  return null;
};
CC.tarifPada = function (lokasiId, status, tgl, kid) { var x = CC.tarifInfo(lokasiId, status, tgl, kid); return x ? x.nominal : null; };
CC.statusKontrak = function (k) {
  if (!k) return 'Tidak ada';
  if (k.Status === 'Diakhiri') return 'Diakhiri';
  var hari = CC.tgl();
  if (k.TanggalAkhir && k.TanggalAkhir < hari) return 'Habis';
  if (k.TanggalAkhir && CC.selisihHari(hari, k.TanggalAkhir) <= 30) return 'Akan Habis';
  return 'Aktif';
};
CC.kontrakTerakhir = function (kid) {
  var ks = CC.env.db.all('Kontrak').filter(function (k) { return k.KaryawanID === kid && k.Status !== 'Dibatalkan'; });
  ks.sort(function (a, b) { return String(b.TanggalMulai).localeCompare(String(a.TanggalMulai)); });
  return ks[0] || null;
};
CC.ringkasKaryawan = function (k) {
  var db = CC.env.db, hari = CC.tgl(), pen = CC.penempatanPada(k.id, hari), lok = pen ? db.get('Lokasi_Proyek', pen.LokasiID) : null, kon = CC.kontrakTerakhir(k.id);
  var at = k.AtasanID ? db.get('Karyawan', k.AtasanID) : null;
  return {
    id: k.id, NIK: k.NIK, Nama: k.Nama, Email: k.Email, NoHP: k.NoHP, Jabatan: k.Jabatan, Divisi: k.Divisi, StatusKerja: k.StatusKerja,
    AtasanID: k.AtasanID || '', Atasan: at ? at.Nama : '', TanggalMasuk: k.TanggalMasuk, TanggalKeluar: k.TanggalKeluar || '', Aktif: k.Aktif !== false,
    GajiPokok: CC.angka(k.GajiPokok), GajiProyek: CC.gajiStatus(k, 'Proyek'), GajiStandby: CC.gajiStatus(k, 'Standby'), DapatUMProyek: k.DapatUMProyek === true, DapatUMStandby: k.DapatUMStandby === true, BebasAbsen: k.BebasAbsen === true, TunjanganTetap: CC.angka(k.TunjanganTetap), KuotaCuti: k.KuotaCuti === '' || k.KuotaCuti == null ? CC.setAngka('KUOTA_CUTI_DEFAULT') : CC.angka(k.KuotaCuti),
    Bank: k.Bank || '', NoRekening: k.NoRekening || '', Alamat: k.Alamat || '',
    NoKTP: k.NoKTP || '', TempatLahir: k.TempatLahir || '', TanggalLahir: k.TanggalLahir || '', JenisKelamin: k.JenisKelamin || '', Agama: k.Agama || '',
    penempatan: pen ? { id: pen.id, Status: pen.Status, LokasiID: pen.LokasiID, Lokasi: lok ? lok.Nama : '-', WajibSelfie: pen.WajibSelfie !== false, Shift: String(pen.Shift || '1') } : null,
    kontrak: kon ? { id: kon.id, Nomor: kon.Nomor, Jenis: kon.Jenis, TanggalAkhir: kon.TanggalAkhir, status: CC.statusKontrak(kon), FileID: kon.FileID || '' } : null
  };
};

CC.A['karyawan.list'] = ({
  roles: ['admin', 'atasan', 'manajemen'],
  fn: function (ctx) {
    var c = CC.cakupan(ctx.u), db = CC.env.db;
    var rows = db.all('Karyawan').filter(function (k) { return !c || c[k.id]; }).map(CC.ringkasKaryawan);
    if (ctx.u.peran !== 'admin') rows.forEach(function (r) { delete r.GajiPokok; delete r.GajiProyek; delete r.GajiStandby; delete r.TunjanganTetap; delete r.NoRekening; delete r.Bank; delete r.NoKTP; delete r.TanggalLahir; delete r.TempatLahir; delete r.Agama; delete r.Alamat; });
    var aktif = rows.filter(function (r) { return r.Aktif; });
    return {
      rows: rows,
      stat: {
        total: aktif.length,
        kontrakAktif: aktif.filter(function (r) { return r.kontrak && (r.kontrak.status === 'Aktif' || r.kontrak.status === 'Akan Habis'); }).length,
        habis30: aktif.filter(function (r) { return r.kontrak && r.kontrak.status === 'Akan Habis'; }).length,
        resign: db.all('Resign').filter(function (r) { return r.Status !== 'Disetujui' && r.Status !== 'Ditolak'; }).length
      },
      divisi: Array.from(new Set(aktif.map(function (r) { return r.Divisi; }).filter(Boolean))).sort()
    };
  }
});

CC.A['karyawan.detail'] = ({
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var id = p.id || ctx.u.kid; CC.pastikanLihat(ctx.u, id);
    var db = CC.env.db, k = db.get('Karyawan', id); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.');
    var r = CC.ringkasKaryawan(k);
    if (ctx.u.peran !== 'admin' && id !== ctx.u.kid) { delete r.GajiPokok; delete r.GajiProyek; delete r.GajiStandby; delete r.NoRekening; delete r.Bank; delete r.TunjanganTetap; delete r.NoKTP; delete r.TanggalLahir; delete r.TempatLahir; delete r.Agama; delete r.Alamat; }
    r.riwayatPenempatan = db.all('Penempatan_Karyawan').filter(function (x) { return x.KaryawanID === id; }).sort(function (a, b) { return String(b.TanggalMulai).localeCompare(String(a.TanggalMulai)); })
      .map(function (x) { var l = db.get('Lokasi_Proyek', x.LokasiID), js = CC.jamShift(l, x.Shift); return { id: x.id, Status: x.Status, Lokasi: l ? l.Nama : '-', TanggalMulai: x.TanggalMulai, TanggalSelesai: x.TanggalSelesai || '', WajibSelfie: x.WajibSelfie !== false, Shift: js.Shift, NamaShift: js.NamaShift, JamShift: js.JamMasuk + '–' + js.JamPulang }; });
    r.riwayatKontrak = db.all('Kontrak').filter(function (x) { return x.KaryawanID === id; }).sort(function (a, b) { return String(b.TanggalMulai).localeCompare(String(a.TanggalMulai)); })
      .map(function (x) { return { id: x.id, Nomor: x.Nomor, Jenis: x.Jenis, TanggalMulai: x.TanggalMulai, TanggalAkhir: x.TanggalAkhir, status: CC.statusKontrak(x), FileID: x.FileID || '', ttd: !!x.FileTTD }; });
    r.sisaCuti = CC.sisaCuti(id, CC.tgl().slice(0, 4));
    if (ctx.u.peran === 'admin' || id === ctx.u.kid) r.tarifKhusus = db.all('Tarif_Uang_Makan').filter(function (t) { return t.KaryawanID === id && (!t.BerlakuSampai || t.BerlakuSampai >= CC.tgl()); })
      .sort(function (a, b) { return String(a.BerlakuMulai).localeCompare(String(b.BerlakuMulai)); })
      .map(function (t) { var l = db.get('Lokasi_Proyek', t.LokasiID); return { Lokasi: l ? l.Nama : 'Semua lokasi', Status: t.Status, Nominal: CC.angka(t.Nominal), BerlakuMulai: t.BerlakuMulai || '', BerlakuSampai: t.BerlakuSampai || '' }; });
    if (ctx.u.peran === 'admin') r.akun = db.all('Pengguna').filter(function (a) { return a.KaryawanID === id; }).map(function (a) { return { id: a.id, Email: a.Email, Peran: a.Peran, Aktif: a.Aktif !== false }; })[0] || null;
    /* v1.4: tunjangan berulang aktif, perubahan gaji terjadwal, BPJS & dokumen (admin atau diri sendiri) */
    if (ctx.u.peran === 'admin' || id === ctx.u.kid) {
      var pk = CC.paketPada(id, CC.tgl()); r.tunjangan = pk.tunjangan;
      r.gajiTerjadwal = CC.riwayatGaji(id).filter(function (x) { return x.BerlakuMulai > CC.tgl(); }).map(function (x) { return { BerlakuMulai: x.BerlakuMulai, GajiProyek: CC.angka(x.GajiProyek), GajiStandby: CC.angka(x.GajiStandby), Alasan: x.Alasan }; });
      r.bpjs = CC.bpjsKaryawan ? CC.bpjsKaryawan(id) : null;
      r.dokumen = CC.dokumenKaryawan ? CC.dokumenKaryawan(id) : [];
    }
    return r;
  }
});

CC.A['karyawan.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama', 'Jabatan', 'Divisi', 'TanggalMasuk']);
    var db = CC.env.db, nik = CC.teks(p.NIK, 30), lamaK = p.id ? db.get('Karyawan', p.id) : null;
    if (nik && db.all('Karyawan').some(function (k) { return String(k.NIK) === nik && k.id !== p.id; })) throw CC.galat('CONFLICT', 'NIK sudah terdaftar.', { NIK: 'NIK harus unik' });
    if (!nik) nik = lamaK && lamaK.NIK ? lamaK.NIK : CC.nomorBaru('NIK', p.TanggalMasuk, {}, true);   // v1.3: NIK otomatis dari menu Penomoran
    if (p.NoKTP && !/^\d{8,20}$/.test(String(p.NoKTP).replace(/\s/g, ''))) throw CC.galat('VALIDATION', 'No. KTP/SIM hanya angka.', { NoKTP: 'Hanya angka (8–20 digit)' });
    /* v1.4: tunjangan tetap kontrak (daftar baku) + komponen lain, keduanya hanya saat tambah karyawan */
    var komponen = !p.id ? [].concat(Array.isArray(p.Tunjangan) ? p.Tunjangan.map(function (t) { return { Jenis: 'Tunjangan', Nama: t.Nama, Basis: t.Basis, Nominal: t.Nominal }; }) : [], Array.isArray(p.Komponen) ? p.Komponen : [])
      .slice(0, 30).filter(function (c) { return c && CC.angka(c.Nominal); }) : [];
    komponen.forEach(function (c, i) {
      if (CC.JENIS_KOMPONEN.indexOf(c.Jenis) < 0) throw CC.galat('VALIDATION', 'Komponen gaji baris ' + (i + 1) + ': jenis tidak dikenal.');
      if (!CC.teks(c.Nama)) throw CC.galat('VALIDATION', 'Komponen gaji baris ' + (i + 1) + ': isi nama komponen.');
    });
    if (p.Email && !CC.emailValid(p.Email)) throw CC.galat('VALIDATION', 'Format email tidak valid.', { Email: 'Format email tidak valid' });
    if (p.NoHP && !CC.hpValid(p.NoHP)) throw CC.galat('VALIDATION', 'Nomor HP tidak valid.', { NoHP: 'Contoh: 081234567890' });
    if (p.AtasanID && p.AtasanID === p.id) throw CC.galat('VALIDATION', 'Atasan tidak boleh diri sendiri.', { AtasanID: 'Pilih orang lain' });
    var d = {
      NIK: nik, Nama: CC.teks(p.Nama, 100), Email: CC.teks(p.Email).toLowerCase(), NoHP: CC.hp08(p.NoHP), Jabatan: CC.teks(p.Jabatan, 80), Divisi: CC.teks(p.Divisi, 60),
      AtasanID: CC.teks(p.AtasanID), StatusKerja: CC.teks(p.StatusKerja) || 'PKWT', TanggalMasuk: CC.teks(p.TanggalMasuk), GajiProyek: CC.angka(p.GajiProyek), GajiStandby: CC.angka(p.GajiStandby), GajiPokok: CC.angka(p.GajiStandby) || CC.angka(p.GajiProyek), DapatUMProyek: p.DapatUMProyek === true || p.DapatUMProyek === 'true', DapatUMStandby: p.DapatUMStandby === true || p.DapatUMStandby === 'true', TunjanganTetap: CC.angka(p.TunjanganTetap),
      KuotaCuti: p.KuotaCuti === '' || p.KuotaCuti == null ? CC.setAngka('KUOTA_CUTI_DEFAULT') : CC.angka(p.KuotaCuti), Bank: CC.teks(p.Bank, 40), NoRekening: CC.teks(p.NoRekening, 40), Alamat: CC.teks(p.Alamat, 500), Aktif: true,
      NoKTP: String(p.NoKTP || '').replace(/\s/g, '').slice(0, 20), TempatLahir: CC.teks(p.TempatLahir, 60), TanggalLahir: CC.teks(p.TanggalLahir), JenisKelamin: CC.teks(p.JenisKelamin, 20), Agama: CC.teks(p.Agama, 30)
    };
    if (lamaK && lamaK.Aktif === false) d.Aktif = false;
    /* v1.5.7: bebas absen — kolom hanya dikirim bila dipakai (aman sebelum kolom dibuat di Airtable) */
    if (p.BebasAbsen === true || p.BebasAbsen === 'true') d.BebasAbsen = true; else if (lamaK && lamaK.BebasAbsen === true) d.BebasAbsen = false;
    /* v1.4: gaji karyawan lama TIDAK diubah dari form ini (agar riwayat tidak tertimpa) — pakai Penyesuaian Gaji / kontrak baru */
    if (lamaK) { d.GajiProyek = CC.angka(lamaK.GajiProyek); d.GajiStandby = CC.angka(lamaK.GajiStandby); d.GajiPokok = CC.angka(lamaK.GajiPokok); d.TunjanganTetap = CC.angka(lamaK.TunjanganTetap); }
    else if (!d.GajiProyek && !d.GajiStandby) throw CC.galat('VALIDATION', 'Isi gaji proyek atau gaji standby.', { GajiProyek: 'Wajib diisi' });
    var baru = !p.id, sandi = null;
    if (baru) { d.id = CC.id('KRY'); db.insert('Karyawan', [d]); p.id = d.id; CC.pastikanRiwayat(d.id, ctx.u.nama); if (p.buatAkun && d.Email) sandi = CC.buatAkunKaryawan(d, p.Peran || 'karyawan'); }
    else { if (!db.get('Karyawan', p.id)) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.'); db.update('Karyawan', p.id, d); }
    /* v1.3: komponen gaji awal (tunjangan/potongan berulang); ubah selanjutnya di Payroll → Komponen Gaji */
    komponen.forEach(function (c) {
      var basis = c.Jenis === 'Tunjangan' ? (CC.BASIS.indexOf(c.Basis) > -1 ? c.Basis : 'Bulanan') : '', sekali = basis === 'Sekali';
      db.insert('Komponen_Gaji', [{ id: CC.id('KMP'), KaryawanID: p.id, Jenis: c.Jenis, Nama: CC.teks(c.Nama, 100), Basis: basis, Nominal: Math.abs(CC.angka(c.Nominal)), Periode: sekali ? (c.Periode || CC.periode()) : '', Berulang: !sekali, BerlakuMulai: '', BerlakuSampai: '' }]);
    });
    if (p.LokasiID) CC.tempatkan(p.id, p.LokasiID, p.StatusPenempatan || 'Proyek', p.TanggalPenempatan || d.TanggalMasuk, p.WajibSelfie !== false && p.WajibSelfie !== 'false', p.Shift);
    CC.audit(ctx, baru ? 'tambah_karyawan' : 'ubah_karyawan', 'Karyawan', p.id, d);
    return { id: p.id, NIK: d.NIK, komponen: komponen.length, sandiSementara: sandi, akunEmail: sandi ? d.Email : '' };
  }
});

CC.A['karyawan.nonaktif'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, k = db.get('Karyawan', p.id); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.');
    db.update('Karyawan', p.id, { Aktif: !!p.aktif, TanggalKeluar: p.aktif ? '' : (k.TanggalKeluar || CC.tgl()) });
    db.all('Pengguna').filter(function (a) { return a.KaryawanID === p.id; }).forEach(function (a) { db.update('Pengguna', a.id, { Aktif: !!p.aktif }); if (!p.aktif) CC.env.cabutSesi(a.id); });
    CC.audit(ctx, p.aktif ? 'aktifkan_karyawan' : 'nonaktifkan_karyawan', 'Karyawan', p.id);
    return { ok: true };
  }
});

/* ---------- Penempatan ---------- */
CC.tempatkan = function (kid, lokasiId, status, mulai, wajibSelfie, shift) {
  var db = CC.env.db, lok = db.get('Lokasi_Proyek', lokasiId);
  if (!lok) throw CC.galat('VALIDATION', 'Lokasi tidak ditemukan.', { LokasiID: 'Pilih lokasi' });
  shift = CC.cekShift(lok, shift);
  if (status !== 'Proyek' && status !== 'Standby') throw CC.galat('VALIDATION', 'Status harus Proyek atau Standby.');
  var lama = CC.penempatanPada(kid, mulai);
  if (lama && lama.LokasiID === lokasiId && lama.Status === status && (lama.WajibSelfie !== false) === wajibSelfie && String(lama.Shift || '1') === shift) return lama.id;
  /* tutup penempatan yang masih terbuka sejak sebelum `mulai`; riwayat lama tidak diubah isinya.
     v1.5.8: periksa bentrok dulu, baru ubah, agar penolakan tidak meninggalkan penempatan lama yang sudah terpotong */
  var milik = db.all('Penempatan_Karyawan').filter(function (x) { return x.KaryawanID === kid; });
  milik.forEach(function (x) { if (x.TanggalMulai >= mulai && !x.TanggalSelesai) throw CC.galat('CONFLICT', 'Sudah ada penempatan mulai ' + x.TanggalMulai + '. Ubah dari riwayat penempatan.'); });
  milik.forEach(function (x) { if (x.TanggalMulai < mulai && (!x.TanggalSelesai || x.TanggalSelesai >= mulai)) db.update('Penempatan_Karyawan', x.id, { TanggalSelesai: CC.tambahHari(mulai, -1) }); });
  var id = CC.id('PNM');
  var rec = { id: id, KaryawanID: kid, LokasiID: lokasiId, Status: status, TanggalMulai: mulai, TanggalSelesai: '', WajibSelfie: !!wajibSelfie };
  if (shift === '2') rec.Shift = '2';   // kolom Shift hanya dikirim bila dipakai
  db.insert('Penempatan_Karyawan', [rec]);
  return id;
};
/* v1.5.5: shift '1' / '2'; Shift 2 hanya boleh bila lokasi punya jam Shift 2 */
CC.cekShift = function (lok, shift) {
  var s = String(shift || '1') === '2' ? '2' : '1';
  if (s === '2' && !CC.adaShift2(lok)) throw CC.galat('VALIDATION', 'Lokasi ' + ((lok && lok.Nama) || '') + ' belum punya jam Shift 2. Isi dulu di menu Lokasi.', { Shift: 'Lokasi tanpa Shift 2' });
  return s;
};
CC.JAM_VALID = /^([01]\d|2[0-3]):[0-5]\d$/;
CC.A['penempatan.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'LokasiID', 'Status', 'TanggalMulai']);
    var db = CC.env.db;
    if (p.id) {   // ubah hanya kolom yang tidak memengaruhi periode yang sudah dikunci
      var x = db.get('Penempatan_Karyawan', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Penempatan tidak ditemukan.');
      var kunci = CC.periodeTerkunci(String(x.TanggalMulai).slice(0, 7));
      if (kunci) throw CC.galat('CONFLICT', 'Penempatan ini sudah dipakai payroll terkunci. Buat penempatan baru.');
      var ub = { LokasiID: p.LokasiID, Status: p.Status, TanggalMulai: p.TanggalMulai, TanggalSelesai: p.TanggalSelesai || '', WajibSelfie: p.WajibSelfie !== false && p.WajibSelfie !== 'false' };
      var sh = CC.cekShift(db.get('Lokasi_Proyek', p.LokasiID) || {}, p.Shift); if (sh === '2' || x.Shift) ub.Shift = sh;
      db.update('Penempatan_Karyawan', p.id, ub);
      CC.audit(ctx, 'ubah_penempatan', 'Penempatan_Karyawan', p.id, p); return { id: p.id };
    }
    var id = CC.tempatkan(p.KaryawanID, p.LokasiID, p.Status, p.TanggalMulai, p.WajibSelfie !== false && p.WajibSelfie !== 'false', p.Shift);
    CC.audit(ctx, 'penempatan', 'Penempatan_Karyawan', id, p);
    return { id: id };
  }
});

/* v1.5.8: pindah/tempatkan banyak karyawan sekaligus (mis. satu kru selesai proyek → Standby). Satu karyawan gagal tidak membatalkan yang lain. */
CC.A['penempatan.massal'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['LokasiID', 'Status', 'TanggalMulai']);
    var ids = (p.KaryawanIDs || []).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    if (!ids.length) throw CC.galat('VALIDATION', 'Pilih minimal satu karyawan.');
    if (ids.length > 200) throw CC.galat('VALIDATION', 'Maksimal 200 karyawan sekali pindah.');
    var db = CC.env.db, lok = db.get('Lokasi_Proyek', p.LokasiID);
    if (!lok) throw CC.galat('VALIDATION', 'Lokasi tidak ditemukan.', { LokasiID: 'Pilih lokasi' });
    CC.cekShift(lok, p.Shift);
    if (CC.periodeTerkunci(String(p.TanggalMulai).slice(0, 7))) throw CC.galat('CONFLICT', 'Tanggal mulai jatuh di periode payroll yang sudah dikunci.', { TanggalMulai: 'Periode terkunci' });
    var selfie = p.WajibSelfie !== false && p.WajibSelfie !== 'false', hasil = { dipindah: [], sama: [], gagal: [] };
    ids.forEach(function (kid) {
      var k = db.get('Karyawan', kid), nama = k ? k.Nama : kid;
      if (!k) { hasil.gagal.push({ id: kid, Nama: kid, pesan: 'Karyawan tidak ditemukan' }); return; }
      try {
        var lama = CC.penempatanPada(kid, p.TanggalMulai), id = CC.tempatkan(kid, p.LokasiID, p.Status, p.TanggalMulai, selfie, p.Shift);
        (lama && lama.id === id ? hasil.sama : hasil.dipindah).push({ id: kid, Nama: nama });
      } catch (e) { hasil.gagal.push({ id: kid, Nama: nama, pesan: e.message || String(e) }); }
    });
    CC.audit(ctx, 'penempatan_massal', 'Penempatan_Karyawan', '', { LokasiID: p.LokasiID, Status: p.Status, TanggalMulai: p.TanggalMulai, Shift: p.Shift || '1', dipindah: hasil.dipindah.length, sama: hasil.sama.length, gagal: hasil.gagal.length });
    return hasil;
  }
});

/* ---------- Lokasi & tarif ---------- */
CC.A['lokasi.list'] = ({
  roles: CC.SEMUA,
  fn: function (ctx) {
    var db = CC.env.db, hari = CC.tgl(), aktif = CC.karyawanAktif();
    var lok = db.all('Lokasi_Proyek').map(function (l) {
      var n = aktif.filter(function (k) { var p = CC.penempatanPada(k.id, hari); return p && p.LokasiID === l.id; }).length;
      return { id: l.id, Nama: l.Nama, Jenis: l.Jenis, Alamat: l.Alamat, Lat: CC.angka(l.Lat), Lng: CC.angka(l.Lng), Radius: CC.angka(l.Radius) || 100, JamMasuk: l.JamMasuk || '08:00', JamPulang: l.JamPulang || '17:00', JamMasuk2: l.JamMasuk2 || '', JamPulang2: l.JamPulang2 || '', Zona: CC.zonaLok(l), HariKerja: l.HariKerja || '', MasukMerah: l.MasukMerah === true, TidakAbsenLibur: l.TidakAbsenLibur === 'alfa' ? 'alfa' : 'dibayar', OffDayTiap: CC.angka(l.OffDayTiap) || '', Aktif: l.Aktif !== false, jumlah: n, tarifProyek: CC.tarifPada(l.id, 'Proyek', hari), tarifStandby: CC.tarifPada(l.id, 'Standby', hari) };
    });
    if (ctx.u.peran !== 'admin') return { lokasi: lok };
    var nama = function (id) { var l = db.get('Lokasi_Proyek', id); return l ? l.Nama : (id ? '-' : 'Semua lokasi (umum)'); };
    return {
      lokasi: lok, hariKerjaKantor: String(CC.set('HARI_KERJA')),
      libur: CC.hariLiburSemua().map(function (x) { return { id: x.id, Nama: x.Nama, Tanggal: x.Tanggal, Selesai: x.Selesai || x.Tanggal, Cakupan: x.Cakupan || 'Merah', LokasiID: x.LokasiID || '', berlaku: CC.teksCakupan(x), DibayarGaji: x.DibayarGaji === 'tidak' ? 'tidak' : 'ya', DibayarUM: x.DibayarUM === 'tidak' ? 'tidak' : 'ya' }; }).sort(function (a, b) { return String(b.Tanggal).localeCompare(String(a.Tanggal)); }),
      tarif: db.all('Tarif_Uang_Makan').map(function (t) { var k = t.KaryawanID ? db.get('Karyawan', t.KaryawanID) : null; return { id: t.id, LokasiID: t.LokasiID || '', Lokasi: nama(t.LokasiID), Status: t.Status, Nominal: CC.angka(t.Nominal), BerlakuMulai: t.BerlakuMulai || '', BerlakuSampai: t.BerlakuSampai || '', KaryawanID: t.KaryawanID || '', Karyawan: t.KaryawanID ? (k ? k.Nama : t.KaryawanID) : '' }; }),
      penempatan: aktif.map(function (k) { var p = CC.penempatanPada(k.id, hari); return { KaryawanID: k.id, Nama: k.Nama, Jabatan: k.Jabatan, Divisi: k.Divisi, id: p ? p.id : '', LokasiID: p ? p.LokasiID : '', Lokasi: p ? nama(p.LokasiID) : 'Belum ditempatkan', Status: p ? p.Status : '', TanggalMulai: p ? p.TanggalMulai : '', WajibSelfie: p ? p.WajibSelfie !== false : true, Shift: p ? String(p.Shift || '1') : '', JamShift: p ? (function (j) { return j.JamMasuk + '–' + j.JamPulang; })(CC.jamShift(db.get('Lokasi_Proyek', p.LokasiID), p.Shift)) : '' }; })
    };
  }
});
CC.A['lokasi.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama', 'Jenis', 'Lat', 'Lng']);
    var lat = CC.angka(p.Lat), lng = CC.angka(p.Lng);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (!lat && !lng)) throw CC.galat('VALIDATION', 'Koordinat tidak valid.', { Lat: 'Periksa koordinat' });
    var d = { Nama: CC.teks(p.Nama, 100), Jenis: p.Jenis === 'Standby' ? 'Standby' : 'Proyek', Alamat: CC.teks(p.Alamat, 500), Lat: lat, Lng: lng, Radius: Math.max(20, CC.angka(p.Radius) || 100), JamMasuk: CC.teks(p.JamMasuk) || '08:00', JamPulang: CC.teks(p.JamPulang) || '17:00', Aktif: p.Aktif !== false && p.Aktif !== 'false' };
    var db = CC.env.db, lama = p.id ? db.get('Lokasi_Proyek', p.id) : null, m2 = CC.teks(p.JamMasuk2), p2 = CC.teks(p.JamPulang2);
    [['JamMasuk', d.JamMasuk], ['JamPulang', d.JamPulang], ['JamMasuk2', m2], ['JamPulang2', p2]].forEach(function (x) { if (x[1] && !CC.JAM_VALID.test(x[1])) { var e = {}; e[x[0]] = 'Format jam HH:MM'; throw CC.galat('VALIDATION', 'Format jam tidak valid (HH:MM).', e); } });
    if (!!m2 !== !!p2) throw CC.galat('VALIDATION', 'Isi jam masuk dan jam pulang Shift 2, atau kosongkan keduanya.', m2 ? { JamPulang2: 'Isi jam pulang' } : { JamMasuk2: 'Isi jam masuk' });
    if (d.JamMasuk === d.JamPulang) throw CC.galat('VALIDATION', 'Jam masuk dan jam pulang Shift 1 tidak boleh sama.', { JamPulang: 'Periksa jam' });
    if (m2 && m2 === p2) throw CC.galat('VALIDATION', 'Jam masuk dan jam pulang Shift 2 tidak boleh sama.', { JamPulang2: 'Periksa jam' });
    if (m2 || (lama && (lama.JamMasuk2 || lama.JamPulang2))) {   // kolom Shift 2 hanya dikirim bila dipakai
      if (!m2 && lama && db.all('Penempatan_Karyawan').some(function (x) { return x.LokasiID === p.id && String(x.Shift) === '2' && (!x.TanggalSelesai || x.TanggalSelesai >= CC.tgl()); }))
        throw CC.galat('CONFLICT', 'Masih ada karyawan di Shift 2 lokasi ini. Pindahkan dulu ke Shift 1 lewat Penempatan.', { JamMasuk2: 'Masih dipakai' });
      d.JamMasuk2 = m2; d.JamPulang2 = p2;
    }
    /* v1.5.12: kolom zona & hari kerja hanya dikirim bila dipakai */
    var z = CC.ZONA[p.Zona] ? p.Zona : 'WIB', hk = CC.teks(p.HariKerja).split(',').filter(function (x) { return /^[0-6]$/.test(x); }).join(','), mm = p.MasukMerah === true || p.MasukMerah === 'true';
    if (z !== 'WIB' || (lama && lama.Zona)) d.Zona = z;
    if (hk || (lama && lama.HariKerja)) d.HariKerja = hk;
    if (mm || (lama && lama.MasukMerah === true)) d.MasukMerah = mm;
    var ta = p.TidakAbsenLibur === 'alfa' ? 'alfa' : 'dibayar'; if (ta === 'alfa' || (lama && lama.TidakAbsenLibur)) d.TidakAbsenLibur = ta;
    var od = Math.round(CC.angka(p.OffDayTiap)); if (od && (od < 2 || od > 60)) throw CC.galat('VALIDATION', 'Jarak Off Day 2–60 hari, atau kosongkan.', { OffDayTiap: '2–60 hari' });
    if (od || (lama && CC.angka(lama.OffDayTiap))) d.OffDayTiap = od || 0;
    if (p.id) db.update('Lokasi_Proyek', p.id, d); else { d.id = CC.id('LOK'); db.insert('Lokasi_Proyek', [d]); p.id = d.id; }
    CC.audit(ctx, 'simpan_lokasi', 'Lokasi_Proyek', p.id, d);
    return { id: p.id };
  }
});
/* ---------- v1.5.12: hari libur ---------- */
CC.teksCakupan = function (x) {
  if (x.Cakupan === 'Semua') return 'Semua lokasi';
  if (x.Cakupan !== 'Lokasi') return 'Tanggal merah';
  return String(x.LokasiID || '').split(',').filter(Boolean).map(function (id) { return (CC.env.db.get('Lokasi_Proyek', id) || {}).Nama || id; }).join(', ');
};
CC.cekPeriodeLibur = function (mulai, selesai) {
  for (var ym = mulai.slice(0, 7), i = 0; ym <= selesai.slice(0, 7) && i++ < 13; ym = CC.tambahHari(CC.akhirBulan(ym), 1).slice(0, 7)) if (CC.periodeTerkunci(ym)) throw CC.galat('CONFLICT', 'Payroll ' + CC.namaPeriode(ym) + ' sudah dikunci.');
};
CC.A['libur.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama', 'Tanggal']);
    var db = CC.env.db, s = p.Selesai || p.Tanggal, cak = ['Merah', 'Semua', 'Lokasi'].indexOf(p.Cakupan) > -1 ? p.Cakupan : 'Merah', lama = p.id ? db.get('Hari_Libur', p.id) : null;
    if (p.id && !lama) throw CC.galat('NOT_FOUND', 'Hari libur tidak ditemukan.');
    if (s < p.Tanggal) throw CC.galat('VALIDATION', 'Tanggal selesai sebelum tanggal mulai.', { Selesai: 'Periksa tanggal' });
    if (CC.selisihHari(p.Tanggal, s) > 60) throw CC.galat('VALIDATION', 'Rentang libur maksimal 60 hari.', { Selesai: 'Periksa tanggal' });
    var ids = cak === 'Lokasi' ? String(p.LokasiID || '').split(',').filter(function (id) { return id && db.get('Lokasi_Proyek', id); }) : [];
    if (cak === 'Lokasi' && !ids.length) throw CC.galat('VALIDATION', 'Pilih minimal satu lokasi.');
    CC.cekPeriodeLibur(p.Tanggal, s); if (lama) CC.cekPeriodeLibur(lama.Tanggal, lama.Selesai || lama.Tanggal);
    var d = { Nama: CC.teks(p.Nama, 100), Tanggal: p.Tanggal, Selesai: s, Cakupan: cak, LokasiID: ids.join(','), DibayarGaji: p.DibayarGaji === 'tidak' ? 'tidak' : 'ya', DibayarUM: p.DibayarUM === 'tidak' ? 'tidak' : 'ya' };
    if (lama) db.update('Hari_Libur', p.id, d); else { d.id = CC.id('LBR'); d.Dibuat = CC.tgl(); db.insert('Hari_Libur', [d]); }
    CC.audit(ctx, 'simpan_hari_libur', 'Hari_Libur', p.id || d.id, d);
    return { id: p.id || d.id };
  }
});
CC.A['libur.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var x = CC.env.db.get('Hari_Libur', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Hari libur tidak ditemukan.');
    CC.cekPeriodeLibur(x.Tanggal, x.Selesai || x.Tanggal);
    CC.env.db.remove('Hari_Libur', p.id); CC.audit(ctx, 'hapus_hari_libur', 'Hari_Libur', p.id, x);
    return { ok: true };
  }
});
CC.A['tarif.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Status', 'Nominal', 'BerlakuMulai']);
    var d = { LokasiID: CC.teks(p.LokasiID), Status: p.Status === 'Standby' ? 'Standby' : 'Proyek', Nominal: CC.angka(p.Nominal), BerlakuMulai: p.BerlakuMulai, BerlakuSampai: p.BerlakuSampai || '' };
    if (d.Nominal <= 0) throw CC.galat('VALIDATION', 'Nominal harus lebih dari 0.', { Nominal: 'Isi nominal' });
    var db = CC.env.db, kid = CC.teks(p.KaryawanID), kar = kid ? db.get('Karyawan', kid) : null, lama = p.id ? db.get('Tarif_Uang_Makan', p.id) : null, peringatan = '';
    if (kid && !kar) throw CC.galat('VALIDATION', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' });
    if (kid || (lama && lama.KaryawanID)) d.KaryawanID = kid;   // v1.5.5: tarif khusus karyawan (kolom hanya dikirim bila dipakai)
    if (kar && !(d.Status === 'Proyek' ? kar.DapatUMProyek === true : kar.DapatUMStandby === true))
      peringatan = kar.Nama + ' belum dicentang "Berhak uang makan saat ' + d.Status.toLowerCase() + '". Tarif khusus ini baru dibayar setelah centang itu aktif (Karyawan → Ubah).';
    if (p.id) {
      if (lama && CC.periodeTerkunci(String(lama.BerlakuMulai).slice(0, 7))) throw CC.galat('CONFLICT', 'Tarif ini sudah dipakai payroll terkunci. Isi "Berlaku sampai" lalu buat tarif baru.');
      db.update('Tarif_Uang_Makan', p.id, d);
    } else { d.id = CC.id('TRF'); db.insert('Tarif_Uang_Makan', [d]); p.id = d.id; }
    CC.audit(ctx, 'simpan_tarif', 'Tarif_Uang_Makan', p.id, d);
    return { id: p.id, peringatan: peringatan };
  }
});

/* ---------- Kontrak ---------- */
CC.ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
CC.nomorSurat = function (tabel, kode, kolomTgl) {
  var now = CC.env.now(), th = String(now.getFullYear());
  var n = CC.env.db.all(tabel).filter(function (x) { return String(x[kolomTgl] || '').slice(0, 4) === th; }).length + 1;
  return ('00' + n).slice(-3) + '/' + kode + '/HRD/' + CC.ROMAWI[now.getMonth()] + '/' + th;
};
CC.A['kontrak.list'] = ({
  roles: ['admin'],
  fn: function () {
    var db = CC.env.db;
    return db.all('Kontrak').map(function (k) {
      var kar = db.get('Karyawan', k.KaryawanID), pk = CC.snapshotKontrak(k);
      return { id: k.id, Nomor: k.Nomor, Jenis: k.Jenis, KaryawanID: k.KaryawanID, Nama: kar ? kar.Nama : '-', NIK: kar ? kar.NIK : '', Jabatan: k.Jabatan || (kar ? kar.Jabatan : ''), TanggalMulai: k.TanggalMulai, TanggalAkhir: k.TanggalAkhir, TanggalSurat: k.TanggalSurat || '', POH: k.POH || '',
        GajiPokok: CC.angka(k.GajiPokok), GajiProyek: CC.angka(pk.gp), GajiStandby: CC.angka(pk.gs), tunjangan: pk.tunjangan || [], um: pk.um || {}, status: CC.statusKontrak(k), StatusDasar: k.Status || '', FileID: k.FileID || '', ttd: !!k.FileTTD };
    })
      .sort(function (a, b) { return String(a.TanggalAkhir).localeCompare(String(b.TanggalAkhir)); });
  }
});
/* v1.4: kontrak membawa PAKET GAJI lengkap (gaji proyek, gaji standby, tunjangan tetap). Paket diterapkan mulai tanggal
 * mulai kontrak lewat Riwayat_Gaji & Komponen_Gaji (data lama tidak ditimpa) dan dibekukan di Kontrak.Komponen agar
 * PDF kontrak tidak berubah walau gaji naik di kemudian hari. Kontrak yang sudah diunggah versi bertanda tangan dikunci. */
CC.A['kontrak.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Jenis', 'TanggalMulai']);
    if (p.Jenis !== 'PKWTT' && !p.TanggalAkhir) throw CC.galat('VALIDATION', 'Kontrak PKWT perlu tanggal berakhir.', { TanggalAkhir: 'Wajib untuk PKWT' });
    if (p.TanggalAkhir && p.TanggalAkhir < p.TanggalMulai) throw CC.galat('VALIDATION', 'Tanggal berakhir sebelum tanggal mulai.', { TanggalAkhir: 'Periksa tanggal' });
    var db = CC.env.db, kar = db.get('Karyawan', p.KaryawanID); if (!kar) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.');
    var ktLama = p.id ? db.get('Kontrak', p.id) : null; if (p.id && !ktLama) throw CC.galat('NOT_FOUND', 'Kontrak tidak ditemukan.');
    if (ktLama && ktLama.FileTTD) throw CC.galat('CONFLICT', 'Kontrak ' + ktLama.Nomor + ' sudah bertanda tangan sehingga isinya dibekukan. Buat kontrak baru (perpanjangan/addendum) untuk perubahan.');
    if (ktLama && ktLama.KaryawanID !== kar.id) throw CC.galat('VALIDATION', 'Karyawan kontrak tidak bisa diganti. Buat kontrak baru.', { KaryawanID: 'Tidak bisa diganti' });
    var id = ktLama ? ktLama.id : CC.id('KTR'), tglSurat = p.TanggalSurat || p.TanggalMulai;
    var d = { KaryawanID: kar.id, Jenis: p.Jenis, TanggalMulai: p.TanggalMulai, TanggalAkhir: p.Jenis === 'PKWTT' ? '' : (p.TanggalAkhir || ''), Status: ktLama ? (ktLama.Status || 'Aktif') : 'Aktif',
      TanggalSurat: tglSurat, Jabatan: CC.teks(p.Jabatan, 80) || kar.Jabatan || '', POH: CC.teks(p.POH, 60) || CC.set('KOTA_PERUSAHAAN'), FileID: '' };
    var nomorV = { jenis: p.Jenis === 'PKWTT' ? 'PKWTT' : 'PKWT', p: CC.akhiranPerpanjangan(kar.id, p.Jenis, p.id) };
    if (ktLama) { if (CC.teks(p.Nomor) && CC.teks(p.Nomor) !== ktLama.Nomor) d.Nomor = CC.nomorAtauBaru('KONTRAK', p.Nomor, ktLama.id); }
    else d.Nomor = CC.nomorAtauBaru('KONTRAK', p.Nomor, '', tglSurat, nomorV);
    var nomor = d.Nomor || ktLama.Nomor;
    /* paket gaji: berlaku sejak tanggal mulai kontrak (digeser ke periode pertama yang belum dikunci) */
    var berlaku = CC.awalTerbuka(p.TanggalMulai), paket = {};
    if (p.GajiProyek !== undefined && p.GajiProyek !== '') paket.GajiProyek = p.GajiProyek;
    if (p.GajiStandby !== undefined && p.GajiStandby !== '') paket.GajiStandby = p.GajiStandby;
    if (Array.isArray(p.Tunjangan)) paket.tunjangan = p.Tunjangan.slice(0, 20);
    var ubah = CC.terapkanPaket(ctx, kar.id, berlaku, paket, { alasan: ktLama ? 'Ubah kontrak ' + nomor : 'Kontrak ' + d.Jenis + ' ' + nomor, noSK: nomor, kontrakId: id });
    var snap = CC.snapshotPaket(kar.id, berlaku);
    d.Komponen = JSON.stringify(snap); d.GajiProyek = snap.gp; d.GajiStandby = snap.gs; d.GajiPokok = snap.gs || snap.gp;
    if (ktLama) db.update('Kontrak', id, d);
    else {
      d.id = id; d.Dibuat = CC.tgl(); d.FileTTD = '';
      db.all('Kontrak').forEach(function (x) { if (x.KaryawanID === kar.id && x.Status === 'Aktif') db.update('Kontrak', x.id, { Status: 'Diperpanjang' }); });
      db.insert('Kontrak', [d]);
    }
    db.update('Karyawan', kar.id, { StatusKerja: p.Jenis });
    CC.tugas('PDF_KONTRAK', id, { kirimEmail: p.kirimEmail !== false });
    CC.audit(ctx, 'simpan_kontrak', 'Kontrak', id, { nomor: nomor, jenis: d.Jenis, berlaku: berlaku, ubah: ubah });
    var info = ubah.length ? ' ' + ubah.length + ' komponen gaji berubah mulai ' + CC.tglPanjang(berlaku) + (berlaku !== p.TanggalMulai ? ' (payroll sebelumnya sudah dikunci)' : '') + '.' : '';
    return { id: id, Nomor: nomor, ubah: ubah, pesan: 'Kontrak disimpan. PDF sedang dibuat.' + info };
  }
});
CC.A['kontrak.akhiri'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) { CC.env.db.update('Kontrak', p.id, { Status: 'Diakhiri' }); CC.audit(ctx, 'akhiri_kontrak', 'Kontrak', p.id); return { ok: true }; }
});
