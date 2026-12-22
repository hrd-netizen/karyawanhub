/* =====================================================================
 * KaryawanHub — RIWAYAT GAJI, PAKET GAJI & PENYESUAIAN (v1.4)
 * - Riwayat_Gaji: satu baris per perubahan gaji proyek/standby dengan tanggal "berlaku mulai".
 *   Payroll memakai tarif yang berlaku PADA SETIAP HARI, jadi kenaikan tanggal 15 otomatis
 *   terbagi proporsional dan data lama tidak pernah ditimpa.
 * - Komponen_Gaji berulang punya BerlakuMulai/BerlakuSampai: kenaikan tunjangan = baris lama
 *   ditutup sehari sebelum tanggal berlaku, lalu baris baru dibuat.
 * - Paket gaji (gaji proyek, gaji standby, tunjangan berulang) dipakai bersama oleh:
 *   tambah karyawan, kontrak, dan menu Penyesuaian Gaji.
 * - Tanggal berlaku tidak boleh jatuh di periode payroll yang sudah dikunci.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.ALASAN_GAJI = ['Kenaikan berkala', 'Promosi / mutasi jabatan', 'Kontrak baru / perpanjangan', 'Penyesuaian UMK', 'Koreksi data', 'Lainnya'];

/* ---------- Riwayat gaji ---------- */
CC.riwayatGaji = function (kid) {
  return CC.env.db.all('Riwayat_Gaji').filter(function (r) { return r.KaryawanID === kid; })
    .sort(function (a, b) { return String(a.BerlakuMulai || '').localeCompare(String(b.BerlakuMulai || '')) || String(a.Dibuat || '').localeCompare(String(b.Dibuat || '')); });
};
/* Baris yang berlaku pada tanggal tgl; sebelum baris pertama → baris pertama (gaji awal) */
CC.riwayatGajiPada = function (kid, tgl) {
  var rs = CC.riwayatGaji(kid); if (!rs.length) return null;
  var pilih = null; rs.forEach(function (r) { if (!r.BerlakuMulai || r.BerlakuMulai <= tgl) pilih = r; });
  return pilih || rs[0];
};
/* Gaji mentah (tanpa cadangan antar-status) pada tanggal tgl */
CC.gajiMentah = function (kid, tgl) {
  var r = CC.riwayatGajiPada(kid, tgl || CC.tgl());
  if (r) return { GajiProyek: CC.angka(r.GajiProyek), GajiStandby: CC.angka(r.GajiStandby), id: r.id };
  var k = CC.env.db.get('Karyawan', kid) || {}, p = CC.angka(k.GajiProyek), s = CC.angka(k.GajiStandby);
  if (!p && !s) p = s = CC.angka(k.GajiPokok);
  return { GajiProyek: p, GajiStandby: s, id: '' };
};
/* Pastikan ada baris gaji awal sebelum menambah perubahan (agar hari-hari sebelum kenaikan tetap memakai gaji lama) */
CC.pastikanRiwayat = function (kid, oleh) {
  if (CC.riwayatGaji(kid).length) return null;
  var k = CC.env.db.get('Karyawan', kid) || {}, g = CC.gajiMentah(kid);
  if (!g.GajiProyek && !g.GajiStandby) return null;
  var d = { id: CC.id('RGJ'), KaryawanID: kid, BerlakuMulai: k.TanggalMasuk || '', GajiProyek: g.GajiProyek, GajiStandby: g.GajiStandby, Alasan: 'Gaji awal', NoSK: '', Catatan: '', KontrakID: '', Dibuat: CC.waktu(), Oleh: oleh || 'sistem' };
  CC.env.db.insert('Riwayat_Gaji', [d]);
  return d;
};

/* ---------- Tunjangan berulang dengan masa berlaku ---------- */
CC.jenisTunjangan = function (c) { return /^Tunjangan/.test(c.Jenis); };
CC.komponenDalamPeriode = function (c, awal, akhir) {   // berulang & masa berlakunya beririsan dengan [awal, akhir]
  return c.Berulang === true && (!c.BerlakuMulai || c.BerlakuMulai <= akhir) && (!c.BerlakuSampai || c.BerlakuSampai >= awal);
};
CC.tunjanganPada = function (kid, tgl) {
  return CC.env.db.all('Komponen_Gaji').filter(function (c) {
    return c.KaryawanID === kid && CC.jenisTunjangan(c) && c.Berulang === true && CC.angka(c.Nominal) && CC.dalamRentang(tgl, c.BerlakuMulai, c.BerlakuSampai);
  });
};
/* Ada periode terkunci sejak tanggal `dari` (dan sebelum `sampai`)? → baris itu sudah dipakai slip yang dikunci */
CC.terkunciAntara = function (dari, sampai) {
  var a = String(dari || '0000-00').slice(0, 7), b = String(sampai || '9999-12').slice(0, 7);
  return CC.env.db.all('Payroll_Periode').some(function (p) { return p.Status === 'Terkunci' && p.id >= a && p.id <= b; });
};
/* Tanggal pertama yang periodenya belum dikunci, mulai dari tgl */
CC.awalTerbuka = function (tgl) {
  var t = String(tgl).slice(0, 10), jaga = 0;
  while (CC.periodeTerkunci(t.slice(0, 7)) && jaga++ < 60) t = CC.tambahHari(CC.akhirBulan(t.slice(0, 7)), 1);
  return t;
};
CC.periodeTerkunciTerakhir = function () {
  var ks = CC.env.db.all('Payroll_Periode').filter(function (p) { return p.Status === 'Terkunci'; }).map(function (p) { return p.id; }).sort();
  return ks.length ? ks[ks.length - 1] : '';
};

/* ---------- Paket gaji ---------- */
CC.paketPada = function (kid, tgl) {
  tgl = tgl || CC.tgl();
  var k = CC.env.db.get('Karyawan', kid) || {}, g = CC.gajiMentah(kid, tgl);
  return {
    GajiProyek: g.GajiProyek, GajiStandby: g.GajiStandby,
    tunjangan: CC.tunjanganPada(kid, tgl).map(function (c) { return { id: c.id, Nama: c.Nama, Basis: c.Basis || 'Bulanan', Nominal: CC.angka(c.Nominal), BerlakuMulai: c.BerlakuMulai || '', BerlakuSampai: c.BerlakuSampai || '' }; }),
    DapatUMProyek: k.DapatUMProyek === true, DapatUMStandby: k.DapatUMStandby === true
  };
};
/* Rangkuman untuk lembar kontrak (dibekukan di Kontrak.Komponen saat kontrak disimpan) */
CC.snapshotPaket = function (kid, tgl) {
  var p = CC.paketPada(kid, tgl);
  return { gp: p.GajiProyek, gs: p.GajiStandby, tunjangan: p.tunjangan.map(function (t) { return { Nama: t.Nama, Basis: t.Basis, Nominal: t.Nominal }; }), um: { proyek: p.DapatUMProyek, standby: p.DapatUMStandby } };
};
CC.snapshotKontrak = function (kt) {
  var s = null; try { s = JSON.parse(kt.Komponen || 'null'); } catch (e) { s = null; }
  if (s && typeof s === 'object') return s;
  s = CC.snapshotPaket(kt.KaryawanID, kt.TanggalMulai || CC.tgl());   // kontrak lama tanpa snapshot
  if (CC.angka(kt.GajiProyek) || CC.angka(kt.GajiStandby) || CC.angka(kt.GajiPokok)) { s.gp = CC.angka(kt.GajiProyek) || CC.angka(kt.GajiPokok); s.gs = CC.angka(kt.GajiStandby) || CC.angka(kt.GajiPokok); }
  return s;
};
CC.satuanBasis = function (b) { return b === 'Bulanan' ? '/Bulan' : b === 'Per hari hadir' ? '/Hari hadir' : b === 'Per hari proyek' ? '/Hari proyek' : b === 'Per hari standby' ? '/Hari standby' : b === 'Sekali' ? ' (sekali)' : ''; };

/* Terapkan paket mulai tanggal `berlaku`. Hanya bagian yang dikirim yang diproses:
 * paket = { GajiProyek?, GajiStandby?, tunjangan?: [{ Nama, Basis, Nominal }] } — Nominal 0 = tunjangan dihentikan.
 * o = { alasan, noSK, catatan, kontrakId }. Mengembalikan daftar perubahan [{ label, dari, ke, basis }]. */
CC.terapkanPaket = function (ctx, kid, berlaku, paket, o) {
  o = o || {}; paket = paket || {};
  var db = CC.env.db, ubah = [], oleh = ctx && ctx.u ? ctx.u.nama : 'sistem';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(berlaku || '')) throw CC.galat('VALIDATION', 'Tanggal berlaku tidak valid.', { BerlakuMulai: 'Pilih tanggal' });
  if (CC.periodeTerkunci(berlaku.slice(0, 7))) throw CC.galat('CONFLICT', 'Payroll ' + CC.namaPeriode(berlaku.slice(0, 7)) + ' sudah dikunci. Pilih tanggal berlaku mulai ' + CC.tglPanjang(CC.awalTerbuka(berlaku)) + ' atau sesudahnya; selisih bulan yang sudah dikunci dibayar sebagai rapel (Komponen Gaji → Kompensasi, Sekali).', { BerlakuMulai: 'Periode sudah dikunci' });
  var kar = db.get('Karyawan', kid); if (!kar) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' });
  var masuk = kar.TanggalMasuk || '', sejakMasuk = !!masuk && berlaku <= masuk;   // berlaku sejak awal bekerja = mengoreksi nilai awal
  /* 1) gaji proyek & standby → Riwayat_Gaji */
  if (paket.GajiProyek !== undefined || paket.GajiStandby !== undefined) {
    CC.pastikanRiwayat(kid, oleh);
    var awalRw = CC.riwayatGaji(kid)[0];
    if (awalRw && awalRw.BerlakuMulai && berlaku < awalRw.BerlakuMulai) {   // sebelum baris pertama → koreksi baris pertama, bukan baris baru yang lebih tua
      if (CC.periodeTerkunci(awalRw.BerlakuMulai.slice(0, 7))) throw CC.galat('CONFLICT', 'Gaji awal sudah dipakai payroll yang dikunci.', { BerlakuMulai: 'Periode terkunci' });
      berlaku = awalRw.BerlakuMulai;
    }
    var lama = CC.gajiMentah(kid, berlaku);
    var gp = paket.GajiProyek !== undefined ? Math.abs(CC.angka(paket.GajiProyek)) : lama.GajiProyek;
    var gs = paket.GajiStandby !== undefined ? Math.abs(CC.angka(paket.GajiStandby)) : lama.GajiStandby;
    if (!gp && !gs) throw CC.galat('VALIDATION', 'Isi gaji proyek atau gaji standby.', { GajiProyek: 'Wajib diisi' });
    if (gp !== lama.GajiProyek || gs !== lama.GajiStandby || !CC.riwayatGaji(kid).length) {
      var sama = CC.riwayatGaji(kid).filter(function (r) { return (r.BerlakuMulai || '') === berlaku; })[0];
      var d = { GajiProyek: gp, GajiStandby: gs, Alasan: CC.teks(o.alasan, 80) || 'Penyesuaian', NoSK: CC.teks(o.noSK, 80), Catatan: CC.teks(o.catatan, 300), KontrakID: o.kontrakId || '', Oleh: oleh };
      if (sama) db.update('Riwayat_Gaji', sama.id, d);
      else { d.id = CC.id('RGJ'); d.KaryawanID = kid; d.BerlakuMulai = berlaku; d.Dibuat = CC.waktu(); db.insert('Riwayat_Gaji', [d]); }
      if (gp !== lama.GajiProyek) ubah.push({ label: 'Gaji proyek', dari: lama.GajiProyek, ke: gp, basis: 'Bulanan' });
      if (gs !== lama.GajiStandby) ubah.push({ label: 'Gaji standby', dari: lama.GajiStandby, ke: gs, basis: 'Bulanan' });
    }
  }
  /* 2) tunjangan berulang → Komponen_Gaji (tutup yang lama, buat yang baru) */
  var sudah = {};
  (paket.tunjangan || []).forEach(function (t) {
    var nama = CC.teks(t && t.Nama, 100); if (!nama || sudah[nama]) return; sudah[nama] = 1;
    var basis = CC.BASIS.indexOf(t.Basis) > -1 && t.Basis !== 'Sekali' ? t.Basis : 'Bulanan', nom = Math.abs(CC.angka(t.Nominal));
    var aktif = db.all('Komponen_Gaji').filter(function (c) { return c.KaryawanID === kid && CC.jenisTunjangan(c) && c.Berulang === true && c.Nama === nama && CC.dalamRentang(berlaku, c.BerlakuMulai, c.BerlakuSampai); })[0];
    if (aktif && CC.angka(aktif.Nominal) === nom && (aktif.Basis || 'Bulanan') === basis) return;   // tidak berubah
    if (!aktif && !nom) return;
    if (aktif && ((aktif.BerlakuMulai || '') === berlaku || sejakMasuk)) {   // tanggal sama / sejak awal bekerja → ubah di tempat (periodenya belum dikunci)
      if (nom) db.update('Komponen_Gaji', aktif.id, { Nominal: nom, Basis: basis }); else db.remove('Komponen_Gaji', aktif.id);
    } else {
      var sampaiLama = aktif ? aktif.BerlakuSampai || '' : '';
      if (aktif) db.update('Komponen_Gaji', aktif.id, { BerlakuSampai: CC.tambahHari(berlaku, -1) });
      if (nom) db.insert('Komponen_Gaji', [{ id: CC.id('KMP'), KaryawanID: kid, Jenis: 'Tunjangan', Nama: nama, Basis: basis, Nominal: nom, Periode: '', Berulang: true, BerlakuMulai: sejakMasuk ? '' : berlaku, BerlakuSampai: sampaiLama }]);
    }
    ubah.push({ label: nama, dari: aktif ? CC.angka(aktif.Nominal) : 0, ke: nom, basis: basis });
  });
  /* 3) kolom gaji di tabel Karyawan = gaji yang berlaku hari ini (untuk tampilan & ekspor) */
  var kini = CC.gajiMentah(kid, CC.tgl());
  db.update('Karyawan', kid, { GajiProyek: kini.GajiProyek, GajiStandby: kini.GajiStandby, GajiPokok: kini.GajiStandby || kini.GajiProyek });
  return ubah;
};

/* ---------- Aksi ---------- */
CC.barisRiwayat = function (r, sebelum) {
  return { id: r.id, KaryawanID: r.KaryawanID, BerlakuMulai: r.BerlakuMulai || '', GajiProyek: CC.angka(r.GajiProyek), GajiStandby: CC.angka(r.GajiStandby), Alasan: r.Alasan || '', NoSK: r.NoSK || '', Catatan: r.Catatan || '', KontrakID: r.KontrakID || '', Dibuat: r.Dibuat || '', Oleh: r.Oleh || '',
    dariProyek: sebelum ? CC.angka(sebelum.GajiProyek) : null, dariStandby: sebelum ? CC.angka(sebelum.GajiStandby) : null, terkunci: !!r.BerlakuMulai && CC.periodeTerkunci(String(r.BerlakuMulai).slice(0, 7)) };
};
CC.saranBerlaku = function () { var hari = CC.tgl(); return CC.awalTerbuka(hari.slice(0, 7) + '-01'); };

CC.A['gaji.data'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var db = CC.env.db, kid = p.KaryawanID, k = db.get('Karyawan', kid); if (!k) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.');
    var tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : CC.tgl();
    var rs = CC.riwayatGaji(kid);
    var tunj = db.all('Komponen_Gaji').filter(function (c) { return c.KaryawanID === kid && CC.jenisTunjangan(c) && c.Berulang === true; })
      .map(function (c) { return { id: c.id, Nama: c.Nama, Basis: c.Basis || 'Bulanan', Nominal: CC.angka(c.Nominal), BerlakuMulai: c.BerlakuMulai || '', BerlakuSampai: c.BerlakuSampai || '' }; })
      .sort(function (a, b) { return String(a.Nama).localeCompare(String(b.Nama)) || String(a.BerlakuMulai).localeCompare(String(b.BerlakuMulai)); });
    return {
      KaryawanID: kid, Nama: k.Nama, Jabatan: k.Jabatan, TanggalMasuk: k.TanggalMasuk, tanggal: tgl,
      paket: CC.paketPada(kid, tgl), riwayat: rs.map(function (r, i) { return CC.barisRiwayat(r, rs[i - 1]); }).reverse(), tunjangan: tunj,
      saranBerlaku: k.TanggalMasuk && k.TanggalMasuk > CC.saranBerlaku() ? CC.awalTerbuka(k.TanggalMasuk) : CC.saranBerlaku(), terkunciSampai: CC.periodeTerkunciTerakhir(), daftarTunjangan: CC.TUNJANGAN_KONTRAK, alasan: CC.ALASAN_GAJI, basis: CC.BASIS.filter(function (b) { return b !== 'Sekali'; })
    };
  }
});

/* Daftar semua penyesuaian (tab Payroll → Riwayat Gaji) */
CC.A['gaji.riwayat'] = ({
  roles: ['admin'],
  fn: function () {
    var db = CC.env.db, kar = {}, out = [];
    db.all('Karyawan').forEach(function (k) { kar[k.id] = k; });
    var per = {}; db.all('Riwayat_Gaji').forEach(function (r) { (per[r.KaryawanID] = per[r.KaryawanID] || []).push(r); });
    Object.keys(per).forEach(function (kid) {
      var rs = per[kid].sort(function (a, b) { return String(a.BerlakuMulai || '').localeCompare(String(b.BerlakuMulai || '')); });
      rs.forEach(function (r, i) {
        var k = kar[kid] || {}, b = CC.barisRiwayat(r, rs[i - 1]);
        b.Nama = k.Nama || '-'; b.Jabatan = k.Jabatan || ''; b.jenis = i === 0 ? 'Gaji awal' : 'Gaji';
        out.push(b);
      });
    });
    db.all('Komponen_Gaji').forEach(function (c) {
      if (!CC.jenisTunjangan(c) || c.Berulang !== true || !c.BerlakuMulai) return;
      var k = kar[c.KaryawanID] || {}, kemarin = CC.tambahHari(c.BerlakuMulai, -1);
      var lama = db.all('Komponen_Gaji').filter(function (x) { return x.KaryawanID === c.KaryawanID && x.Nama === c.Nama && x.BerlakuSampai === kemarin; })[0];
      out.push({ id: c.id, KaryawanID: c.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', BerlakuMulai: c.BerlakuMulai, jenis: 'Tunjangan', label: c.Nama, Basis: c.Basis || 'Bulanan', dari: lama ? CC.angka(lama.Nominal) : 0, ke: CC.angka(c.Nominal), BerlakuSampai: c.BerlakuSampai || '', terkunci: CC.periodeTerkunci(c.BerlakuMulai.slice(0, 7)) });
    });
    /* tunjangan yang dihentikan tanpa pengganti */
    db.all('Komponen_Gaji').forEach(function (c) {
      if (!CC.jenisTunjangan(c) || c.Berulang !== true || !c.BerlakuSampai) return;
      var besok = CC.tambahHari(c.BerlakuSampai, 1), ganti = db.all('Komponen_Gaji').some(function (x) { return x.KaryawanID === c.KaryawanID && x.Nama === c.Nama && x.BerlakuMulai === besok; });
      if (ganti) return;
      var k = kar[c.KaryawanID] || {};
      out.push({ id: c.id + '-stop', KaryawanID: c.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', BerlakuMulai: besok, jenis: 'Tunjangan', label: c.Nama, Basis: c.Basis || 'Bulanan', dari: CC.angka(c.Nominal), ke: 0, terkunci: CC.periodeTerkunci(besok.slice(0, 7)) });
    });
    out.sort(function (a, b) { return String(b.BerlakuMulai).localeCompare(String(a.BerlakuMulai)) || String(a.Nama).localeCompare(String(b.Nama)); });
    return { rows: out, saranBerlaku: CC.saranBerlaku(), terkunciSampai: CC.periodeTerkunciTerakhir() };
  }
});

CC.A['gaji.sesuaikan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'BerlakuMulai']);
    var paket = {};
    if (p.GajiProyek !== undefined && p.GajiProyek !== '') paket.GajiProyek = p.GajiProyek;
    if (p.GajiStandby !== undefined && p.GajiStandby !== '') paket.GajiStandby = p.GajiStandby;
    if (Array.isArray(p.Tunjangan)) paket.tunjangan = p.Tunjangan.slice(0, 20);
    var ubah = CC.terapkanPaket(ctx, p.KaryawanID, p.BerlakuMulai, paket, { alasan: p.Alasan, noSK: p.NoSK, catatan: p.Catatan });
    if (!ubah.length) throw CC.galat('VALIDATION', 'Tidak ada perubahan dibanding gaji & tunjangan yang berlaku pada tanggal itu.');
    CC.audit(ctx, 'penyesuaian_gaji', 'Riwayat_Gaji', p.KaryawanID, { berlaku: p.BerlakuMulai, alasan: p.Alasan, ubah: ubah });
    var ym = p.BerlakuMulai.slice(0, 7), dihitung = !!CC.env.db.get('Payroll_Periode', ym);
    return { ubah: ubah, pesan: 'Penyesuaian berlaku mulai ' + CC.tglPanjang(p.BerlakuMulai) + '.' + (dihitung ? ' Tekan Hitung Ulang di Payroll ' + CC.namaPeriode(ym) + '.' : '') };
  }
});

/* Batalkan semua perubahan seorang karyawan yang berlaku mulai tanggal tertentu (hanya periode yang belum dikunci) */
CC.A['gaji.batal'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'BerlakuMulai']);
    var db = CC.env.db, kid = p.KaryawanID, t = p.BerlakuMulai, kemarin = CC.tambahHari(t, -1), n = 0;
    if (CC.periodeTerkunci(t.slice(0, 7))) throw CC.galat('CONFLICT', 'Penyesuaian ini sudah dipakai payroll yang dikunci dan tidak bisa dibatalkan. Buat penyesuaian baru.');
    var rs = CC.riwayatGaji(kid);
    rs.forEach(function (r, i) { if ((r.BerlakuMulai || '') === t && i > 0) { db.remove('Riwayat_Gaji', r.id); n++; } });
    var baru = db.all('Komponen_Gaji').filter(function (c) { return c.KaryawanID === kid && CC.jenisTunjangan(c) && c.Berulang === true && c.BerlakuMulai === t; });
    var namaBaru = {}; baru.forEach(function (c) { namaBaru[c.Nama] = c.BerlakuSampai || ''; db.remove('Komponen_Gaji', c.id); n++; });
    db.all('Komponen_Gaji').forEach(function (c) {
      if (c.KaryawanID !== kid || !CC.jenisTunjangan(c) || c.Berulang !== true || c.BerlakuSampai !== kemarin) return;
      db.update('Komponen_Gaji', c.id, { BerlakuSampai: namaBaru[c.Nama] !== undefined ? namaBaru[c.Nama] : '' }); n++;
    });
    if (!n) throw CC.galat('NOT_FOUND', 'Tidak ada penyesuaian yang berlaku mulai ' + CC.tglPanjang(t) + '.');
    var kini = CC.gajiMentah(kid, CC.tgl());
    db.update('Karyawan', kid, { GajiProyek: kini.GajiProyek, GajiStandby: kini.GajiStandby, GajiPokok: kini.GajiStandby || kini.GajiProyek });
    CC.audit(ctx, 'batal_penyesuaian_gaji', 'Riwayat_Gaji', kid, { berlaku: t, baris: n });
    return { pesan: 'Penyesuaian ' + CC.tglPanjang(t) + ' dibatalkan.' };
  }
});

/* ---------- Migrasi data v1.3 → v1.4 (murni; dipanggil setupAppEnvironment & mode demo). Aman diulang. ----------
 * 1) Gaji awal setiap karyawan dicatat di Riwayat_Gaji (berlaku sejak tanggal masuk).
 * 2) Kolom lama Karyawan.TunjanganTetap dipindah menjadi komponen "Tunjangan Tetap Lain" (Bulanan, berulang).
 * 3) Kontrak lama dibekukan isi paket gajinya (Kontrak.Komponen) agar PDF yang dibuat ulang tidak berubah.
 * 4) Menu BPJS dicentang untuk akun yang sudah boleh membuka Karyawan. */
CC.migrasiV14 = function () {
  var db = CC.env.db, n = { riwayat: 0, tunjangan: 0, kontrak: 0, akun: 0 };
  db.all('Karyawan').forEach(function (k) {
    if (CC.pastikanRiwayat(k.id, 'migrasi v1.4')) n.riwayat++;
    if (CC.angka(k.TunjanganTetap)) {
      db.insert('Komponen_Gaji', [{ id: CC.id('KMP'), KaryawanID: k.id, Jenis: 'Tunjangan', Nama: 'Tunjangan Tetap Lain', Basis: 'Bulanan', Nominal: CC.angka(k.TunjanganTetap), Periode: '', Berulang: true, BerlakuMulai: '', BerlakuSampai: '' }]);
      db.update('Karyawan', k.id, { TunjanganTetap: 0 }); n.tunjangan++;
    }
  });
  db.all('Kontrak').forEach(function (kt) {
    if (kt.Komponen) return;
    db.update('Kontrak', kt.id, { Komponen: JSON.stringify(CC.snapshotKontrak(kt)) }); n.kontrak++;
  });
  db.all('Pengguna').forEach(function (a) {
    var oto = CC.parseOtorisasi ? CC.parseOtorisasi(a.Otorisasi) : [];
    if (!oto.length || oto.indexOf('karyawan') < 0 || oto.indexOf('bpjs') > -1) return;
    oto.push('bpjs'); db.update('Pengguna', a.id, { Otorisasi: oto.join(',') }); n.akun++;
  });
  return n;
};
