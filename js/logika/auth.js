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
  { id: 'bpjs', label: 'BPJS', ikon: 'perisai', roles: ['admin'] },
  { id: 'lokasi', label: 'Lokasi & Penempatan', ikon: 'pin', roles: ['admin'] },
  { id: 'monitor', label: 'Monitoring Absensi', ikon: 'radar', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'payroll', label: 'Payroll', ikon: 'wallet', roles: ['admin'] },
  { id: 'slip', label: 'Slip Gaji', ikon: 'receipt', roles: ['admin', 'atasan', 'karyawan'], perluKaryawan: true },
  { id: 'resign', label: 'Resign & Surat', ikon: 'door', roles: CC.SEMUA },
  { id: 'surat', label: 'Surat HR', ikon: 'file', roles: ['admin'] },
  { id: 'nomor', label: 'Penomoran', ikon: 'list', roles: ['admin'] },
  { id: 'analitik', label: 'Analitik HR', ikon: 'chart', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'laporan', label: 'Laporan', ikon: 'table', roles: ['admin', 'atasan', 'manajemen'] },
  { id: 'target', label: 'Target & KPI', ikon: 'target', roles: CC.SEMUA },
  { id: 'catatan', label: 'Catatan Cepat', ikon: 'note', roles: ['admin', 'atasan'] },
  { id: 'notifikasi', label: 'Notifikasi & CRM', ikon: 'bell', roles: ['admin'] },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'gear', roles: ['admin'] },
  { id: 'profil', label: 'Profil', ikon: 'user', roles: CC.SEMUA }
];

/* ---------- Otorisasi per akun (v1.2) ----------
 * Pengguna.Otorisasi = daftar id menu yang boleh dibuka akun itu (dipisah koma).
 * Kosong = BELUM DIATUR: akun memakai akses bawaan perannya dan ditandai "belum diatur" di menu/modul admin.
 * Beranda & Profil selalu boleh. Penjaga server hanya memeriksa aksi utama tiap modul. */
CC.MENU_SELALU = { beranda: 1, profil: 1 };
CC.MODUL_AKSI = {
  absensi: 'monitor', monitor: 'monitor', pengajuan: 'tugas', kalender: 'kalender', jadwal: 'kalender',
  kontrak: 'karyawan', payroll: 'payroll', komponen: 'payroll', kasbon: 'payroll', slip: 'slip', resign: 'resign',
  surat: 'surat', offering: 'surat', bpjs: 'bpjs', dokkar: 'karyawan', gaji: 'payroll', skk: 'surat', pengalaman: 'surat', phk: 'surat', nomor: 'nomor', laporan: 'laporan', target: 'target', catatan: 'catatan', crm: 'notifikasi', blast: 'notifikasi', pengguna: 'pengaturan', audit: 'pengaturan', sistem: 'pengaturan'
};
CC.MODUL_AKSI_TUNGGAL = { 'absen.kirim': 'absen', 'karyawan.simpan': 'karyawan', 'karyawan.nonaktif': 'karyawan', 'lokasi.simpan': 'lokasi', 'tarif.simpan': 'lokasi', 'analitik.data': 'analitik',
  'notif.antrean': 'notifikasi', 'notif.ulangGagal': 'notifikasi', 'notif.uji': 'notifikasi', 'pengaturan.simpan': 'pengaturan' };
CC.modulAksi = function (aksi) { return CC.MODUL_AKSI_TUNGGAL[aksi] || CC.MODUL_AKSI[String(aksi).split('.')[0]] || ''; };
CC.parseOtorisasi = function (v) {
  if (Array.isArray(v)) return v.map(String);
  return String(v || '').split(/[,\s]+/).filter(function (x) { return x; });
};
/* Daftar id menu yang diizinkan untuk akun ini, atau null bila belum diatur / akses darurat */
CC.otorisasiAkun = function (u) {
  if (!u || u.id === 'darurat') return null;
  var a = CC.env.db.get('Pengguna', u.id); if (!a) return null;
  var l = CC.parseOtorisasi(a.Otorisasi);
  if (l.length && u.peran === 'admin' && l.indexOf('pengaturan') < 0) l.push('pengaturan');   // admin tidak boleh mengunci dirinya dari Pengaturan
  return l.length ? l : null;
};
CC.menuBolehPeran = function (peran) { return CC.MENU.filter(function (m) { return m.roles.indexOf(peran) > -1; }).map(function (m) { return m.id; }); };
CC.akunBelumDiatur = function () { return CC.env.db.all('Pengguna').filter(function (a) { return a.Aktif !== false && !CC.parseOtorisasi(a.Otorisasi).length; }); };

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
    var oto = CC.otorisasiAkun(u);
    var menu = CC.MENU.filter(function (m) { return m.roles.indexOf(u.peran) > -1 && (!m.perluKaryawan || k) && (!oto || CC.MENU_SELALU[m.id] || oto.indexOf(m.id) > -1); })
      .map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon }; });
    var setPub = {}; CC.SETTING_PUBLIK.forEach(function (s) { setPub[s] = CC.set(s); });
    return {
      me: { id: u.id, nama: u.nama, peran: u.peran, peranLabel: CC.PERAN[u.peran], email: u.email, kid: u.kid, otorisasiDiatur: !!oto || u.id === 'darurat' },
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
  var b = { tugas: n };
  if (u.peran === 'admin') b.otorisasi = CC.akunBelumDiatur().length;   // akun yang belum diatur otorisasinya
  return b;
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
    return CC.env.db.all('Pengguna').map(function (a) { var o = CC.parseOtorisasi(a.Otorisasi); return { id: a.id, Email: a.Email, Nama: a.Nama, Peran: a.Peran, KaryawanID: a.KaryawanID, Aktif: a.Aktif !== false, TerakhirMasuk: a.TerakhirMasuk || '', Otorisasi: o, BelumDiatur: !o.length }; });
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
    if (p.Otorisasi !== undefined) data.Otorisasi = CC.normOtorisasi(p.Otorisasi, p.Peran);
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
/* Menu yang sah untuk peran, urut sesuai CC.MENU; selain itu dibuang */
CC.normOtorisasi = function (v, peran) {
  var boleh = CC.menuBolehPeran(peran), l = CC.parseOtorisasi(v);
  if (peran === 'admin' && l.length && l.indexOf('pengaturan') < 0) l.push('pengaturan');
  return boleh.filter(function (id) { return l.indexOf(id) > -1; }).join(',');
};
/* Satu klik: akun yang belum diatur diberi akses bawaan perannya (semua menu peran itu) */
CC.A['pengguna.terapkanBawaan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx) {
    var n = 0;
    CC.akunBelumDiatur().forEach(function (a) { CC.env.db.update('Pengguna', a.id, { Otorisasi: CC.menuBolehPeran(a.Peran).join(',') }); n++; });
    CC.audit(ctx, 'otorisasi_bawaan', 'Pengguna', '', { jumlah: n });
    return { jumlah: n };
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
