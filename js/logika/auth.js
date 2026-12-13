/* =====================================================================
 * KaryawanHub — LOGIKA AUTH: login, boot (1 panggilan untuk shell), akun
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.MENU = [
  { id: 'beranda', label: 'Beranda', ikon: 'home', roles: CC.SEMUA },
  { id: 'absen', label: 'Absensi Selfie', ikon: 'camera', roles: ['admin', 'atasan', 'karyawan'], perluKaryawan: true },
  { id: 'tugas', label: 'Tugas & Pengajuan', ikon: 'check', roles: ['admin', 'atasan', 'karyawan'] },
  { id: 'kalender', label: 'Kalender Kerja', ikon: 'calendar', roles: CC.SEMUA },
  { id: 'karyawan', label: 'Karyawan & Kontrak', ikon: 'badge', roles: ['admin'] },
  { id: 'lokasi', label: 'Lokasi & Penempatan', ikon: 'pin', roles: ['admin'] },
  { id: 'monitor', label: 'Monitoring Absensi', ikon: 'radar', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'payroll', label: 'Payroll', ikon: 'wallet', roles: ['admin'] },
  { id: 'slip', label: 'Slip Gaji', ikon: 'receipt', roles: ['admin', 'atasan', 'karyawan'], perluKaryawan: true },
  { id: 'resign', label: 'Resign & Surat', ikon: 'door', roles: CC.SEMUA },
  { id: 'analitik', label: 'Analitik HR', ikon: 'chart', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'laporan', label: 'Laporan', ikon: 'table', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'target', label: 'Target & KPI', ikon: 'target', roles: CC.SEMUA },
  { id: 'catatan', label: 'Catatan Cepat', ikon: 'note', roles: ['admin', 'atasan'] },
  { id: 'notifikasi', label: 'Notifikasi & CRM', ikon: 'bell', roles: ['admin'] },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'gear', roles: ['admin'] },
  { id: 'profil', label: 'Profil', ikon: 'user', roles: CC.SEMUA }
];

CC.aksesTerblokir = function (k) {   // karyawan resign: absensi & pengajuan nonaktif sejak tanggal efektif
  return k && k.TanggalKeluar && CC.tgl() > k.TanggalKeluar;
};

CC.A['auth.login'] = ({
  publik: true, tulis: false,
  fn: function (ctx, p) {
    var email = CC.teks(p.email).toLowerCase(), sandi = String(p.sandi || '');
    if (!email || !sandi) throw CC.galat('VALIDATION', 'Isi email dan kata sandi.');
    var kunciGagal = 'gagal_' + email, gagal = +CC.env.cacheGet(kunciGagal) || 0;
    if (gagal >= 5) throw CC.galat('FORBIDDEN', 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
    var u = null;
    if (email === 'darurat') {
      if (CC.env.cekDarurat(sandi)) u = { id: 'darurat', nama: 'Akses Darurat', peran: 'admin', kid: '', email: '' };
    } else {
      var akun = CC.env.db.all('Pengguna').filter(function (a) { return String(a.Email).toLowerCase() === email; })[0];
      if (akun && akun.Aktif !== false && akun.Hash && CC.env.samaAman(CC.env.hashPass(sandi, akun.Salt), akun.Hash)) {
        u = { id: akun.id, nama: akun.Nama, peran: akun.Peran, kid: akun.KaryawanID || '', email: akun.Email };
        CC.env.db.update('Pengguna', akun.id, { TerakhirMasuk: CC.waktu() });   // di-flush adaptor (baca yang mencatat)
      }
    }
    if (!u) { CC.env.cachePut(kunciGagal, String(gagal + 1), 900); throw CC.galat('AUTH_FAILED', 'Email atau kata sandi salah.'); }
    CC.env.cachePut(kunciGagal, '0', 1);
    return { token: CC.buatToken(u), me: u };
  }
});

CC.A['auth.boot'] = ({
  roles: CC.SEMUA,
  fn: function (ctx) {
    var u = ctx.u, db = CC.env.db, k = u.kid ? db.get('Karyawan', u.kid) : null;
    var menu = CC.MENU.filter(function (m) { return m.roles.indexOf(u.peran) > -1 && (!m.perluKaryawan || k); })
      .map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon }; });
    var setPub = {}; CC.SETTING_PUBLIK.forEach(function (s) { setPub[s] = CC.set(s); });
    return {
      me: { id: u.id, nama: u.nama, peran: u.peran, peranLabel: CC.PERAN[u.peran], email: u.email, kid: u.kid },
      karyawan: k ? { id: k.id, Nama: k.Nama, Jabatan: k.Jabatan, Divisi: k.Divisi, Email: k.Email, TanggalMasuk: k.TanggalMasuk, terblokir: !!CC.aksesTerblokir(k) } : null,
      menu: menu, setelan: setPub, badge: CC.badge(u), hariIni: CC.tgl(), versi: CC.VERSI
    };
  }
});

CC.badge = function (u) {
  var db = CC.env.db, n = 0;
  if (u.peran === 'admin') n = db.all('Pengajuan').filter(function (x) { return x.Status === 'Menunggu HRD'; }).length
    + db.all('Resign').filter(function (x) { return x.Status === 'Verifikasi HRD'; }).length;
  else if (u.peran === 'atasan') { var c = CC.cakupan(u); n = db.all('Pengajuan').filter(function (x) { return x.Status === 'Menunggu Atasan' && c[x.KaryawanID] && x.KaryawanID !== u.kid; }).length; }
  return { tugas: n };
};

CC.A['notif.inapp'] = ({ roles: CC.SEMUA, fn: function (ctx) { return CC.badge(ctx.u); } });

CC.A['auth.gantiSandi'] = ({
  roles: CC.SEMUA, tulis: true,
  fn: function (ctx, p) {
    if (ctx.u.id === 'darurat') throw CC.galat('VALIDATION', 'Sandi darurat diganti lewat fungsi resetAksesDarurat di editor Apps Script.');
    var akun = CC.env.db.get('Pengguna', ctx.u.id);
    if (!akun || !CC.env.samaAman(CC.env.hashPass(String(p.lama || ''), akun.Salt), akun.Hash)) throw CC.galat('VALIDATION', 'Sandi lama salah.', { lama: 'Sandi lama salah' });
    CC.validasiSandi(p.baru);
    var salt = CC.env.uuid();
    CC.env.db.update('Pengguna', akun.id, { Salt: salt, Hash: CC.env.hashPass(String(p.baru), salt) });
    CC.audit(ctx, 'ganti_sandi', 'Pengguna', akun.id);
    return { pesan: 'Kata sandi diperbarui.' };
  }
});
CC.validasiSandi = function (s) {
  s = String(s || '');
  if (s.length < 8 || !/\d/.test(s) || !/[A-Za-z]/.test(s)) throw CC.galat('VALIDATION', 'Sandi minimal 8 karakter, berisi huruf dan angka.', { baru: 'Minimal 8 karakter, huruf + angka' });
};

/* ---------- Manajemen akun (admin) ---------- */
CC.A['pengguna.list'] = ({
  roles: ['admin'],
  fn: function () {
    return CC.env.db.all('Pengguna').map(function (a) { return { id: a.id, Email: a.Email, Nama: a.Nama, Peran: a.Peran, KaryawanID: a.KaryawanID, Aktif: a.Aktif !== false, TerakhirMasuk: a.TerakhirMasuk || '' }; });
  }
});
CC.A['pengguna.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Email', 'Nama', 'Peran']);
    var email = CC.teks(p.Email).toLowerCase();
    if (!CC.emailValid(email)) throw CC.galat('VALIDATION', 'Format email tidak valid.', { Email: 'Format email tidak valid' });
    if (!CC.PERAN[p.Peran]) throw CC.galat('VALIDATION', 'Peran tidak dikenal.', { Peran: 'Pilih peran' });
    var db = CC.env.db, ada = db.all('Pengguna').filter(function (a) { return String(a.Email).toLowerCase() === email && a.id !== p.id; })[0];
    if (ada) throw CC.galat('CONFLICT', 'Email sudah dipakai akun lain.', { Email: 'Sudah dipakai' });
    var data = { Email: email, Nama: CC.teks(p.Nama, 100), Peran: p.Peran, KaryawanID: CC.teks(p.KaryawanID), Aktif: p.Aktif !== false && p.Aktif !== 'false' };
    var sandi = null;
    if (p.id) {
      if (!db.get('Pengguna', p.id)) throw CC.galat('NOT_FOUND', 'Akun tidak ditemukan.');
      db.update('Pengguna', p.id, data);
      if (!data.Aktif) CC.env.cabutSesi(p.id);
    } else {
      sandi = CC.env.sandiAcak(10); var salt = CC.env.uuid();
      p.id = CC.id('USR'); data.id = p.id; data.Salt = salt; data.Hash = CC.env.hashPass(sandi, salt);
      db.insert('Pengguna', [data]);
    }
    CC.audit(ctx, sandi ? 'buat_akun' : 'ubah_akun', 'Pengguna', p.id, { Email: email, Peran: p.Peran, Aktif: data.Aktif });
    return { id: p.id, sandiSementara: sandi };
  }
});
CC.A['pengguna.resetSandi'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var akun = CC.env.db.get('Pengguna', p.id); if (!akun) throw CC.galat('NOT_FOUND', 'Akun tidak ditemukan.');
    var sandi = CC.env.sandiAcak(10), salt = CC.env.uuid();
    CC.env.db.update('Pengguna', akun.id, { Salt: salt, Hash: CC.env.hashPass(sandi, salt) });
    CC.env.cabutSesi(akun.id);
    CC.audit(ctx, 'reset_sandi', 'Pengguna', akun.id);
    return { sandiSementara: sandi };
  }
});

/* Membuat akun karyawan sekaligus (dipakai karyawan.simpan) */
CC.buatAkunKaryawan = function (k, peran) {
  var db = CC.env.db, email = String(k.Email || '').toLowerCase();
  if (!CC.emailValid(email)) return null;
  if (db.all('Pengguna').some(function (a) { return String(a.Email).toLowerCase() === email; })) return null;
  var sandi = CC.env.sandiAcak(10), salt = CC.env.uuid();
  db.insert('Pengguna', [{ id: CC.id('USR'), Email: email, Nama: k.Nama, Peran: peran || 'karyawan', KaryawanID: k.id, Salt: salt, Hash: CC.env.hashPass(sandi, salt), Aktif: true }]);
  return sandi;
};
