/* =====================================================================
 * KaryawanHub — LOGIKA PAYROLL BULANAN (proyek & standby) + SLIP GAJI
 * Uang makan = Σ(hari proyek × tarif lokasi proyek) + Σ(hari standby × tarif standby)
 * Total     = gaji pokok + tunjangan + lembur + uang makan − (terlambat + alfa + kasbon + potongan lain + pajak + iuran)
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.periodeTerkunci = function (ym) { var p = CC.env.db.get('Payroll_Periode', ym); return !!(p && p.Status === 'Terkunci'); };
CC.slipId = function (ym, kid) { return 'SLP-' + ym + '-' + kid; };
CC.slipBulan = function (ym) { return CC.env.db.where('Slip_Gaji', 'PeriodeID', ym); };
CC.cariSlip = function (id) { var ym = String(id).slice(4, 11); return CC.slipBulan(ym).filter(function (s) { return s.id === id; })[0] || null; };

/* Karyawan yang bekerja minimal satu hari di periode */
CC.karyawanPeriode = function (ym) {
  var awal = ym + '-01', akhir = CC.akhirBulan(ym);
  return CC.env.db.all('Karyawan').filter(function (k) {
    if (k.TanggalMasuk && k.TanggalMasuk > akhir) return false;
    if (k.TanggalKeluar && k.TanggalKeluar < awal) return false;
    return k.Aktif !== false || (k.TanggalKeluar && k.TanggalKeluar >= awal);
  });
};

/* Hitung satu slip (murni; `data` disiapkan sekali untuk seluruh periode) */
CC.hitungSlip = function (k, ym, data) {
  var awal = ym + '-01', akhir = CC.akhirBulan(ym), hari = CC.tgl();
  var mulai = k.TanggalMasuk && k.TanggalMasuk > awal ? k.TanggalMasuk : awal;
  var selesai = k.TanggalKeluar && k.TanggalKeluar < akhir ? k.TanggalKeluar : akhir;
  var batasAlfa = selesai < hari ? selesai : CC.tambahHari(hari, -1);   // hari ini belum dihitung alfa
  var gaji = CC.angka(k.GajiPokok), absen = data.absensi[k.id] || {}, aj = data.pengajuan[k.id] || [];
  var hkBulan = CC.hitungHariKerja(awal, akhir) || 1, hkMasa = CC.hitungHariKerja(mulai, selesai);
  var gajiPro = hkMasa >= hkBulan ? gaji : Math.round(gaji * hkMasa / hkBulan);
  var rinci = {}, hariProyek = 0, hariStandby = 0, umProyek = 0, umStandby = 0, menitTelat = 0, alfa = 0, catatan = [];
  var toleransi = CC.setAngka('TOLERANSI_TERLAMBAT');
  var izinPada = function (t) { return aj.filter(function (x) { return x.Jenis !== 'Lembur' && CC.dalamRentang(t, x.TanggalMulai, x.TanggalSelesai || x.TanggalMulai); })[0]; };
  var t = mulai, jaga = 0;
  while (t <= selesai && jaga++ < 40) {
    var a = absen[t], hadir = a && CC.STATUS_HADIR[a.Status], iz = izinPada(t);
    if (!hadir && iz && iz.Jenis === 'Dinas Luar') hadir = true;
    if (hadir) {
      var pen = a && a.StatusPenempatan ? { Status: a.StatusPenempatan, LokasiID: a.LokasiID } : CC.penempatanPada(k.id, t);
      if (!pen) { catatan.push(t + ': hadir tanpa penempatan'); }
      else {
        var tarif = CC.tarifPada(pen.LokasiID, pen.Status, t);
        if (tarif === null) { tarif = 0; catatan.push(t + ': tarif ' + pen.Status + ' belum diatur'); }
        var key = pen.LokasiID + '|' + pen.Status, l = CC.env.db.get('Lokasi_Proyek', pen.LokasiID) || {};
        var r = rinci[key] = rinci[key] || { lokasi: l.Nama || '-', status: pen.Status, hari: 0, tarif: tarif, total: 0 };
        r.hari++; r.total += tarif; if (tarif !== r.tarif) r.tarif = 'campuran';
        if (pen.Status === 'Standby') { hariStandby++; umStandby += tarif; } else { hariProyek++; umProyek += tarif; }
      }
      if (a && a.Status === 'Terlambat') menitTelat += Math.max(0, CC.angka(a.MenitTerlambat) - toleransi);
    } else if (t <= batasAlfa && CC.hariKerja(t) && !iz) alfa++;
    t = CC.tambahHari(t, 1);
  }
  var jamLembur = aj.filter(function (x) { return x.Jenis === 'Lembur'; }).reduce(function (s, x) { return s + CC.angka(x.Durasi); }, 0);
  var lembur = Math.round(gaji / 173 * CC.setAngka('LEMBUR_FAKTOR') * jamLembur);
  var komp = data.komponen[k.id] || [], jumlah = function (jenis) { return komp.filter(function (c) { return jenis.indexOf(c.Jenis) > -1; }).reduce(function (s, c) { return s + CC.angka(c.Nominal); }, 0); };
  var tunjangan = CC.angka(k.TunjanganTetap) + jumlah(['Tunjangan Tetap', 'Tunjangan Tidak Tetap']);
  var kasbon = jumlah(['Kasbon']), potLain = jumlah(['Potongan']);
  var potTelat = menitTelat * CC.setAngka('POT_PER_MENIT'), potAlfa = Math.round(gaji / hkBulan * alfa);
  var bruto = gajiPro + tunjangan + lembur + umProyek + umStandby;
  var pajak = Math.round(bruto * CC.setAngka('PAJAK_PERSEN') / 100), iuran = Math.round(gajiPro * CC.setAngka('IURAN_PERSEN') / 100);
  return {
    id: CC.slipId(ym, k.id), PeriodeID: ym, KaryawanID: k.id, Nama: k.Nama, Jabatan: k.Jabatan || '', Divisi: k.Divisi || '',
    HariProyek: hariProyek, HariStandby: hariStandby, UangMakanProyek: umProyek, UangMakanStandby: umStandby,
    RincianLokasi: JSON.stringify({ lokasi: Object.keys(rinci).map(function (x) { return rinci[x]; }), catatan: catatan.slice(0, 20), komponen: komp.map(function (c) { return { Jenis: c.Jenis, Nama: c.Nama, Nominal: CC.angka(c.Nominal) }; }), hariKerja: hkBulan }),
    GajiPokok: gajiPro, Tunjangan: tunjangan, JamLembur: jamLembur, Lembur: lembur, MenitTerlambat: menitTelat, PotTerlambat: potTelat, HariAlfa: alfa, PotAlfa: potAlfa,
    Kasbon: kasbon, PotLain: potLain, Pajak: pajak, Iuran: iuran,
    Total: bruto - potTelat - potAlfa - kasbon - potLain - pajak - iuran
  };
};

CC.dataPeriode = function (ym) {
  var db = CC.env.db, absensi = {}, pengajuan = {}, komponen = {}, awal = ym + '-01', akhir = CC.akhirBulan(ym);
  CC.absensiBulan(ym).forEach(function (a) { (absensi[a.KaryawanID] = absensi[a.KaryawanID] || {})[a.Tanggal] = a; });
  db.all('Pengajuan').forEach(function (x) {
    if (x.Status !== 'Disetujui') return;
    if ((x.TanggalSelesai || x.TanggalMulai) < awal || x.TanggalMulai > akhir) return;
    if (x.Jenis === 'Lembur' && String(x.TanggalMulai).slice(0, 7) !== ym) return;
    (pengajuan[x.KaryawanID] = pengajuan[x.KaryawanID] || []).push(x);
  });
  db.all('Komponen_Gaji').forEach(function (c) { if (c.Berulang === true || c.Periode === ym) (komponen[c.KaryawanID] = komponen[c.KaryawanID] || []).push(c); });
  return { absensi: absensi, pengajuan: pengajuan, komponen: komponen };
};

CC.A['payroll.hitung'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var ym = p.periode; if (!/^\d{4}-\d{2}$/.test(ym || '')) throw CC.galat('VALIDATION', 'Periode tidak valid.');
    if (CC.periodeTerkunci(ym)) throw CC.galat('CONFLICT', 'Periode ' + CC.namaPeriode(ym) + ' sudah dikunci. Gunakan Revisi untuk koreksi.');
    var db = CC.env.db, daftar = CC.karyawanPeriode(ym).sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
    var data = CC.dataPeriode(ym), lama = {}, mulai = CC.angka(p.mulai), i = mulai, per = db.get('Payroll_Periode', ym), revisi = per ? CC.angka(per.Revisi) : 0;
    CC.slipBulan(ym).forEach(function (s) { lama[s.KaryawanID] = s; });
    for (; i < daftar.length; i++) {
      if (i > mulai && CC.env.sisaWaktu() < 60000) break;   // lanjutkan di panggilan berikutnya (batas 6 menit GAS)
      var s = CC.hitungSlip(daftar[i], ym, data); s.Revisi = revisi; s.FileID = ''; s.Terkirim = false;
      if (lama[s.KaryawanID]) { db.update('Slip_Gaji', lama[s.KaryawanID].id, s); delete lama[s.KaryawanID]; }
      else db.insert('Slip_Gaji', [s]);
    }
    var selesai = i >= daftar.length;
    if (selesai) {
      Object.keys(lama).forEach(function (kid) { if (!daftar.some(function (k) { return k.id === kid; })) db.remove('Slip_Gaji', lama[kid].id); });
      CC.rekapPeriode(ym, per ? (per.Status === 'Validasi' ? 'Draf' : per.Status) : 'Draf');
      CC.audit(ctx, 'hitung_payroll', 'Payroll_Periode', ym, { jumlah: daftar.length, revisi: revisi });
    }
    return { selesai: selesai, lanjut: i, total: daftar.length };
  }
});
CC.rekapPeriode = function (ym, status) {
  var db = CC.env.db, slips = CC.slipBulan(ym);
  var d = { Status: status || 'Draf', TotalBiaya: 0, TotalUangMakan: 0, UangMakanProyek: 0, UangMakanStandby: 0, JumlahKaryawan: slips.length };
  slips.forEach(function (s) { d.TotalBiaya += CC.angka(s.Total); d.UangMakanProyek += CC.angka(s.UangMakanProyek); d.UangMakanStandby += CC.angka(s.UangMakanStandby); });
  d.TotalUangMakan = d.UangMakanProyek + d.UangMakanStandby;
  if (db.get('Payroll_Periode', ym)) db.update('Payroll_Periode', ym, d); else { d.id = ym; d.Revisi = 0; d.Anomali = ''; db.insert('Payroll_Periode', [d]); }
  return d;
};

CC.barisSlip = function (s) {
  var r = {}; Object.keys(s).forEach(function (k) { if (k.charAt(0) !== '_') r[k] = s[k]; });
  try { r.rincian = JSON.parse(s.RincianLokasi || '{}'); } catch (e) { r.rincian = {}; }
  delete r.RincianLokasi; ['HariProyek', 'HariStandby', 'UangMakanProyek', 'UangMakanStandby', 'GajiPokok', 'Tunjangan', 'JamLembur', 'Lembur', 'MenitTerlambat', 'PotTerlambat', 'HariAlfa', 'PotAlfa', 'Kasbon', 'PotLain', 'Pajak', 'Iuran', 'Total', 'Revisi'].forEach(function (k) { r[k] = CC.angka(r[k]); });
  r.potongan = r.PotTerlambat + r.PotAlfa + r.Kasbon + r.PotLain + r.Pajak + r.Iuran;
  var k = CC.env.db.get('Karyawan', s.KaryawanID); var pen = CC.penempatanPada(s.KaryawanID, CC.akhirBulan(s.PeriodeID) < CC.tgl() ? CC.akhirBulan(s.PeriodeID) : CC.tgl());
  r.statusPenempatan = pen ? pen.Status : '-'; var l = pen ? CC.env.db.get('Lokasi_Proyek', pen.LokasiID) : null; r.lokasi = l ? l.Nama : '-';
  r.Bank = k ? k.Bank || '' : ''; r.NIK = k ? k.NIK : '';
  return r;
};

CC.A['payroll.periode'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var ym = p.periode || CC.periode(), db = CC.env.db, per = db.get('Payroll_Periode', ym), lalu = db.get('Payroll_Periode', CC.periodeSebelum(ym));
    var rows = CC.slipBulan(ym).map(CC.barisSlip).sort(function (a, b) { return String(a.Nama).localeCompare(String(b.Nama)); });
    var anomali = []; try { anomali = JSON.parse(per && per.Anomali || '[]'); } catch (e) { }
    var tarifP = db.all('Tarif_Uang_Makan').filter(function (t) { return t.Status === 'Proyek' && !t.LokasiID; })[0], tarifS = db.all('Tarif_Uang_Makan').filter(function (t) { return t.Status === 'Standby' && !t.LokasiID; })[0];
    return {
      periode: ym, nama: CC.namaPeriode(ym), status: per ? per.Status : 'Belum dihitung', revisi: per ? CC.angka(per.Revisi) : 0, dikunci: per ? (per.DikunciOleh ? per.DikunciOleh + ' · ' + per.DikunciPada : '') : '',
      total: per ? CC.angka(per.TotalBiaya) : 0, totalLalu: lalu ? CC.angka(lalu.TotalBiaya) : 0, umProyek: per ? CC.angka(per.UangMakanProyek) : 0, umStandby: per ? CC.angka(per.UangMakanStandby) : 0,
      jumlah: rows.length, karyawanPeriode: CC.karyawanPeriode(ym).length, anomali: anomali, rows: rows,
      tarifProyek: tarifP ? CC.angka(tarifP.Nominal) : null, tarifStandby: tarifS ? CC.angka(tarifS.Nominal) : null,
      pdfSiap: rows.filter(function (r) { return r.FileID; }).length
    };
  }
});

CC.A['payroll.validasi'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var ym = p.periode, db = CC.env.db, per = db.get('Payroll_Periode', ym);
    if (!per) throw CC.galat('VALIDATION', 'Hitung payroll dulu.');
    if (per.Status === 'Terkunci') throw CC.galat('CONFLICT', 'Periode sudah dikunci.');
    var an = [], slips = CC.slipBulan(ym), lalu = {}; CC.slipBulan(CC.periodeSebelum(ym)).forEach(function (s) { lalu[s.KaryawanID] = CC.angka(s.Total); });
    var belum = CC.absensiBulan(ym).filter(function (a) { return a.Anomali && a.Ditinjau === false; });
    if (belum.length) an.push({ level: 'blok', pesan: belum.length + ' absensi beranomali belum ditinjau', aksi: 'monitor' });
    if (slips.length < CC.karyawanPeriode(ym).length) an.push({ level: 'blok', pesan: 'Ada karyawan baru yang belum dihitung. Klik Hitung ulang.', aksi: 'hitung' });
    slips.forEach(function (s) {
      var r = {}; try { r = JSON.parse(s.RincianLokasi || '{}'); } catch (e) { }
      if (CC.angka(s.Total) <= 0) an.push({ level: 'blok', pesan: s.Nama + ': total gaji ≤ 0', ref: s.id });
      (r.catatan || []).slice(0, 3).forEach(function (c) { an.push({ level: 'peringatan', pesan: s.Nama + ' — ' + c, ref: s.id }); });
      if (lalu[s.KaryawanID] && Math.abs(CC.angka(s.Total) - lalu[s.KaryawanID]) / lalu[s.KaryawanID] > 0.3) an.push({ level: 'peringatan', pesan: s.Nama + ': selisih ' + Math.round((CC.angka(s.Total) - lalu[s.KaryawanID]) / lalu[s.KaryawanID] * 100) + '% dari bulan lalu', ref: s.id });
      if (CC.angka(s.HariAlfa) >= 3) an.push({ level: 'peringatan', pesan: s.Nama + ': ' + s.HariAlfa + ' hari alfa', ref: s.id });
    });
    db.update('Payroll_Periode', ym, { Status: 'Validasi', Anomali: JSON.stringify(an.slice(0, 200)) });
    CC.audit(ctx, 'validasi_payroll', 'Payroll_Periode', ym, { anomali: an.length });
    return { anomali: an, blok: an.filter(function (a) { return a.level === 'blok'; }).length };
  }
});

CC.A['payroll.kunci'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var ym = p.periode, db = CC.env.db, per = db.get('Payroll_Periode', ym);
    if (!per || per.Status !== 'Validasi') throw CC.galat('CONFLICT', 'Jalankan validasi sebelum mengunci.');
    var an = []; try { an = JSON.parse(per.Anomali || '[]'); } catch (e) { }
    if (an.some(function (a) { return a.level === 'blok'; })) throw CC.galat('CONFLICT', 'Masih ada anomali yang wajib diselesaikan sebelum mengunci.');
    CC.rekapPeriode(ym, 'Terkunci');
    db.update('Payroll_Periode', ym, { DikunciOleh: ctx.u.nama, DikunciPada: CC.waktu().slice(0, 16) });
    var slips = CC.slipBulan(ym);
    slips.forEach(function (s) { CC.tugas('PDF_SLIP', s.id, { kirim: p.kirim !== false }); });
    CC.audit(ctx, 'kunci_payroll', 'Payroll_Periode', ym, { jumlah: slips.length });
    return { pesan: 'Payroll dikunci. ' + slips.length + ' slip PDF sedang dibuat dan dikirim.' };
  }
});

CC.A['payroll.revisi'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['periode', 'alasan']);
    var db = CC.env.db, per = db.get('Payroll_Periode', p.periode);
    if (!per || per.Status !== 'Terkunci') throw CC.galat('CONFLICT', 'Revisi hanya untuk periode yang terkunci.');
    var rev = CC.angka(per.Revisi) + 1;
    db.update('Payroll_Periode', p.periode, { Status: 'Draf', Revisi: rev, DikunciOleh: '', DikunciPada: '' });
    CC.audit(ctx, 'revisi_payroll', 'Payroll_Periode', p.periode, { revisi: rev, alasan: CC.teks(p.alasan, 500), totalSebelum: per.TotalBiaya });
    return { revisi: rev };
  }
});

CC.A['payroll.kirimUlang'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var s = CC.cariSlip(p.id); if (!s) throw CC.galat('NOT_FOUND', 'Slip tidak ditemukan.');
    if (!CC.periodeTerkunci(s.PeriodeID)) throw CC.galat('CONFLICT', 'Slip hanya dikirim setelah periode dikunci.');
    CC.tugas('PDF_SLIP', s.id, { kirim: true, buatUlang: !s.FileID });
    return { pesan: 'Slip dijadwalkan untuk dikirim.' };
  }
});

/* ---------- Komponen gaji (tunjangan, potongan, kasbon) ---------- */
CC.A['komponen.list'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var db = CC.env.db, ym = p.periode || CC.periode();
    return db.all('Komponen_Gaji').filter(function (c) { return c.Berulang === true || c.Periode === ym; }).map(function (c) {
      var k = db.get('Karyawan', c.KaryawanID) || {}; return { id: c.id, KaryawanID: c.KaryawanID, Nama: k.Nama || '-', Jenis: c.Jenis, Keterangan: c.Nama, Nominal: CC.angka(c.Nominal), Periode: c.Periode || '', Berulang: c.Berulang === true };
    });
  }
});
CC.A['komponen.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Jenis', 'Nominal']);
    if (['Tunjangan Tetap', 'Tunjangan Tidak Tetap', 'Potongan', 'Kasbon'].indexOf(p.Jenis) < 0) throw CC.galat('VALIDATION', 'Jenis komponen tidak dikenal.');
    var berulang = p.Berulang === true || p.Berulang === 'true', ym = berulang ? '' : (p.Periode || CC.periode());
    if (ym && CC.periodeTerkunci(ym)) throw CC.galat('CONFLICT', 'Periode ' + ym + ' sudah dikunci.');
    var d = { KaryawanID: p.KaryawanID, Jenis: p.Jenis, Nama: CC.teks(p.Keterangan, 100) || p.Jenis, Nominal: Math.abs(CC.angka(p.Nominal)), Periode: ym, Berulang: berulang };
    var db = CC.env.db; if (p.id) db.update('Komponen_Gaji', p.id, d); else { d.id = CC.id('KMP'); db.insert('Komponen_Gaji', [d]); p.id = d.id; }
    CC.audit(ctx, 'simpan_komponen', 'Komponen_Gaji', p.id, d); return { id: p.id };
  }
});
CC.A['komponen.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var c = CC.env.db.get('Komponen_Gaji', p.id); if (!c) throw CC.galat('NOT_FOUND', 'Komponen tidak ditemukan.');
    if (c.Periode && CC.periodeTerkunci(c.Periode)) throw CC.galat('CONFLICT', 'Periode sudah dikunci.');
    CC.env.db.remove('Komponen_Gaji', p.id); CC.audit(ctx, 'hapus_komponen', 'Komponen_Gaji', p.id, c); return { ok: true };
  }
});

/* ---------- Slip milik sendiri ---------- */
CC.A['slip.saya'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx, p) {
    var kid = ctx.u.kid; if (!kid) return { rows: [] };
    var db = CC.env.db, rows = [], ym = CC.periode();
    for (var i = 0; i < 12; i++) {
      var per = CC.periodeSebelum(ym, i), pp = db.get('Payroll_Periode', per);
      if (!pp || pp.Status !== 'Terkunci') continue;
      var s = CC.slipBulan(per).filter(function (x) { return x.KaryawanID === kid; })[0];
      if (s) { var r = CC.barisSlip(s); r.namaPeriode = CC.namaPeriode(per); rows.push(r); }
    }
    return { rows: rows };
  }
});
CC.A['slip.detail'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx, p) {
    var s = CC.cariSlip(p.id); if (!s) throw CC.galat('NOT_FOUND', 'Slip tidak ditemukan.');
    if (ctx.u.peran !== 'admin' && s.KaryawanID !== ctx.u.kid) throw CC.galat('FORBIDDEN', 'Slip ini bukan milik Anda.');
    if (ctx.u.peran !== 'admin' && !CC.periodeTerkunci(s.PeriodeID)) throw CC.galat('FORBIDDEN', 'Slip belum terbit.');
    var r = CC.barisSlip(s); r.namaPeriode = CC.namaPeriode(s.PeriodeID); r.status = (CC.env.db.get('Payroll_Periode', s.PeriodeID) || {}).Status || 'Draf'; return r;
  }
});
