/* =====================================================================
 * KaryawanHub — LOGIKA PAYROLL BULANAN (proyek & standby) + SLIP GAJI
 * Gaji      = Σ hari proyek × (gaji proyek ÷ pembagi) + Σ hari standby × (gaji standby ÷ pembagi); pembagi = jumlah hari bulan itu (28/29/30/31)
 * Uang makan = per hari hadir sesuai tarif lokasi & status, hanya untuk karyawan yang berhak (+ cuti standby, FPD)
 * Total     = gaji + tunjangan + lembur + uang makan − (terlambat + cicilan kasbon + potongan lain + pajak + iuran)
 * v1.4      = tarif gaji diambil dari Riwayat_Gaji yang berlaku PADA HARI ITU; tunjangan berulang hanya dihitung di dalam
 *             masa berlakunya (BerlakuMulai–BerlakuSampai). Tunjangan Bulanan yang berlaku sebagian bulan dibayar proporsional
 *             (hari berlaku ÷ jumlah hari bulan), tunjangan per hari dihitung dari hari yang jatuh di masa berlakunya.
 * Kasbon    = tabel Kasbon (pokok, jumlah cicilan, cicilan/bulan, mulai periode); tiap periode dipotong 1 cicilan, dihitung dari periode sehingga hitung ulang selalu konsisten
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

/* Hitung satu slip (murni; `data` disiapkan sekali untuk seluruh periode) — aturan v1.1:
 * - Setiap HARI KALENDER dalam masa kerja dibayar gaji harian = gaji bulanan status hari itu ÷ pembagi
 *   (pembagi = jumlah hari kalender bulan itu: 28/29/30/31). Penuh sebulan = tepat 1× gaji bulanan. Hari alfa tidak dibayar.
 * - Status hari: Proyek / Standby mengikuti penempatan; cuti, sakit, izin dibayar tarif status penempatan hari itu;
 *   FPD dibayar tarif PROYEK.
 * - Uang makan (hanya bila karyawan berhak untuk status itu): hari hadir (absen) sesuai tarif lokasi;
 *   Cuti Standby = tarif lokasi penempatan; FPD = tarif proyek lokasi tujuan; cuti pulang/tahunan, sakit, izin = 0;
 *   v1.5.12 hari libur tanpa absen = tarif lokasi penempatan bila UM_LIBUR = ya.
 * - v1.5.7 Bebas absen (Karyawan.BebasAbsen): setiap hari (Senin–Minggu) tanpa catatan dianggap hadir → gaji penuh + uang makan (bila berhak);
 *   hari yang dicatat tidak masuk (Koreksi → Alfa / Ditolak) tetap digaji, hanya uang makan yang tidak dibayar; tanpa potongan terlambat.
 * - v1.5.8 Hari berstatus Standby (penempatan) diperlakukan sama seperti bebas absen bila STANDBY_BEBAS_ABSEN = ya;
 *   hari Proyek pada bulan yang sama tetap mengikuti aturan absensi karyawan (wajib absen). */
/* ---------- Kasbon & cicilan (v1.2) ----------
 * Cicilan ke-j dipotong pada periode MulaiPeriode + (j−1) bulan. Cicilan terakhir = sisa pokok.
 * Dihitung murni dari periode (tanpa menyimpan "sudah dibayar"), jadi Hitung Ulang aman diulang. */
CC.selisihBulan = function (a, b) { return (+String(b).slice(0, 4) - +String(a).slice(0, 4)) * 12 + (+String(b).slice(5, 7) - +String(a).slice(5, 7)); };
CC.kasbonPada = function (kb, ym) {
  var n = Math.max(1, CC.angka(kb.JumlahCicilan) || 1), pokok = CC.angka(kb.Pokok), per = CC.angka(kb.CicilanPerBulan) || Math.round(pokok / n);
  var henti = kb.Status === 'Dihentikan' && kb.HentiPeriode ? String(kb.HentiPeriode) : '';
  var efektif = henti && henti < ym ? henti : ym, kePot = CC.selisihBulan(kb.MulaiPeriode, ym) + 1, ke = Math.max(0, Math.min(CC.selisihBulan(kb.MulaiPeriode, efektif) + 1, n));
  var cum = function (j) { return j <= 0 ? 0 : j >= n ? pokok : Math.min(pokok, per * j); };
  var r = { id: kb.id, keperluan: kb.Keperluan || 'Kasbon', pokok: pokok, jumlah: n, perBulan: per, mulai: kb.MulaiPeriode, ke: ke, terbayar: cum(ke), sisa: Math.max(0, pokok - cum(ke)), potong: 0, ket: '' };
  var jalan = kb.Status !== 'Dibatalkan' && kePot >= 1 && kePot <= n && !(henti && ym > henti);
  if (jalan) r.potong = cum(kePot) - cum(kePot - 1);
  r.status = kb.Status === 'Dibatalkan' ? 'Dibatalkan' : henti && ym > henti ? 'Dihentikan' : r.sisa <= 0 ? 'Lunas' : kePot < 1 ? 'Belum mulai' : 'Berjalan';
  r.ket = 'Cicilan ke-' + (jalan ? kePot : ke) + ' dari ' + n + ' · sisa ' + CC.rupiah(r.sisa);
  return r;
};
CC.kasbonKaryawan = function (kid) { return CC.env.db.all('Kasbon').filter(function (x) { return x.KaryawanID === kid && x.Status !== 'Dibatalkan'; }); };

CC.UM_CUTI = { 'Cuti Standby': 1 };
CC.hitungSlip = function (k, ym, data) {
  var db = CC.env.db, awal = ym + '-01', akhir = CC.akhirBulan(ym), hari = CC.tgl();
  var mulai = k.TanggalMasuk && k.TanggalMasuk > awal ? k.TanggalMasuk : awal;
  var selesai = k.TanggalKeluar && k.TanggalKeluar < akhir ? k.TanggalKeluar : akhir;
  var pembagi = CC.pembagi(ym), absen = data.absensi[k.id] || {}, aj = data.pengajuan[k.id] || [];
  var gajiP = CC.gajiStatus(k, 'Proyek', selesai), gajiS = CC.gajiStatus(k, 'Standby', selesai);   // tarif di akhir periode (tampilan)
  var hariH = {}, hariP = {}, hariS = {}, segP = [], segS = [];   // v1.4: tanggal hadir/proyek/standby & segmen tarif
  var hakUM = { Proyek: k.DapatUMProyek === true, Standby: k.DapatUMStandby === true }, bebas = k.BebasAbsen === true, standbyBebas = CC.standbyBebas(), umLibur = String(CC.set('UM_LIBUR')).toLowerCase() !== 'tidak';
  var toleransi = CC.setAngka('TOLERANSI_TERLAMBAT'), lokNama = function (id) { return (db.get('Lokasi_Proyek', id) || {}).Nama || '-'; };
  var izinPada = function (t) { return aj.filter(function (x) { return x.Jenis !== 'Lembur' && CC.dalamRentang(t, x.TanggalMulai, x.TanggalSelesai || x.TanggalMulai); })[0]; };
  var harian = [], rinci = {}, catatan = [], c = { proyek: 0, standby: 0, hadir: 0, alfa: 0, belum: 0, tidakMasuk: 0 }, gajiProyek = 0, gajiStandby = 0, umP = 0, umS = 0, menitTelat = 0, jumlahJenis = {};
  var tambahUM = function (lokasiId, status, t) {
    if (!hakUM[status]) return 0;
    var info = CC.tarifInfo(lokasiId, status, t, k.id);   // v1.5.5: tarif khusus karyawan didahulukan
    if (info === null) { catatan.push(t + ': tarif uang makan ' + status + ' belum diatur'); return 0; }
    var tarif = info.nominal, key = lokasiId + '|' + status, r = rinci[key] = rinci[key] || { lokasi: lokNama(lokasiId), status: status, hari: 0, tarif: tarif, total: 0 };
    r.hari++; r.total += tarif; if (tarif !== r.tarif) r.tarif = 'campuran'; if (info.khusus) r.khusus = true;
    if (status === 'Proyek') umP += tarif; else umS += tarif;
    return tarif;
  };
  var t = mulai, jaga = 0;
  while (t <= selesai && jaga++ < 40) {
    var a = absen[t], iz = izinPada(t), pen = a && a.StatusPenempatan ? { Status: a.StatusPenempatan, LokasiID: a.LokasiID } : CC.penempatanPada(k.id, t);
    var baris = { tgl: t, status: '', lokasi: '', gaji: 0, um: 0, ket: '' }, statusGaji = null, lokasiGaji = pen ? pen.LokasiID : '';
    if (iz && iz.Jenis === 'Off Day' && a && CC.STATUS_HADIR[a.Status]) iz = null;   // v1.5.13: off day tetapi masuk kerja = hadir
    var ih = CC.infoHari(t, pen ? pen.LokasiID : '');   // v1.5.12: hari kerja & libur menurut lokasi
    var bebasT = bebas || (standbyBebas && !!pen && pen.Status === 'Standby');   // v1.5.8: hari Standby bebas absen
    if (!pen && !(iz && iz.Jenis === 'FPD')) { baris.status = 'Tanpa penempatan'; catatan.push(t + ': tidak ada penempatan'); }
    else if (iz) {
      var jenis = CC.JENIS_LAMA[iz.Jenis] || iz.Jenis;
      baris.status = jenis; jumlahJenis[jenis] = (jumlahJenis[jenis] || 0) + 1;
      if (jenis === 'FPD') { statusGaji = 'Proyek'; lokasiGaji = iz.LokasiID || (pen && pen.LokasiID) || ''; baris.um = tambahUM(lokasiGaji, 'Proyek', t); c.hadir++; hariH[t] = 1; baris.ket = 'Perjalanan dinas'; }
      else { statusGaji = pen.Status; if (CC.UM_CUTI[jenis] || (jenis === 'Off Day' && CC.set('OFF_DAY_UM') !== 'tidak')) baris.um = tambahUM(pen.LokasiID, pen.Status, t); }
    } else if (a && CC.STATUS_HADIR[a.Status]) {
      statusGaji = pen.Status; baris.status = pen.Status; c.hadir++; hariH[t] = 1;
      baris.um = tambahUM(pen.LokasiID, pen.Status, t);
      baris.ket = (a.JamMasuk || '') + (a.JamPulang ? '–' + a.JamPulang : '') + (a.Status === 'Terlambat' ? ' · telat ' + a.MenitTerlambat + ' mnt' : '');
      if (a.Status === 'Terlambat' && !bebasT) menitTelat += Math.max(0, CC.angka(a.MenitTerlambat) - toleransi);
    } else if (bebasT && a && (a.Status === 'Alfa' || a.Status === 'Ditolak')) {   // bebas absen, dicatat tidak masuk: gaji tetap, uang makan tidak
      statusGaji = pen.Status; baris.status = 'Tidak masuk'; c.tidakMasuk++; baris.ket = 'Tanpa uang makan';
    } else if (ih.libur && (!ih.gaji || !ih.um) && t < hari && !a) {   // v1.5.12: hari libur yang gaji / uang makannya tidak dibayar
      baris.status = ih.gaji ? pen.Status : 'Libur'; baris.ket = ih.nama + (ih.gaji ? '' : ' (gaji tidak dibayar)'); if (ih.gaji) statusGaji = pen.Status;
      if (ih.um) baris.um = tambahUM(pen.LokasiID, pen.Status, t);
    } else if (bebasT && t < hari) {   // bebas absen: setiap hari (Senin–Minggu) tanpa catatan = hadir
      statusGaji = pen.Status; baris.status = pen.Status; c.hadir++; hariH[t] = 1;
      baris.um = tambahUM(pen.LokasiID, pen.Status, t);
    } else if (!a && pen && t < hari && ih.kerja && CC.gantiShift(k.id, t, hari)) {   // v1.5.13: istirahat ganti shift malam → siang
      statusGaji = pen.Status; baris.status = pen.Status; baris.ket = 'Ganti shift'; baris.um = tambahUM(pen.LokasiID, pen.Status, t);
    } else if ((a && (a.Status === 'Ditolak' || a.Status === 'Alfa')) || (t < hari && ih.kerja)) {   // v1.5.12: Alfa yang dicatat HRD berlaku juga di hari libur
      baris.status = 'Alfa'; c.alfa++; baris.ket = a ? (a.Status === 'Alfa' ? 'Dicatat alfa' : 'Absensi ditolak') : 'Tanpa absen / izin';
    } else if (t >= hari) {
      baris.status = 'Belum berjalan'; c.belum++;
    } else { statusGaji = pen.Status; baris.status = pen.Status; baris.ket = ih.nama || 'Libur'; if (ih.um === true || umLibur) baris.um = tambahUM(pen.LokasiID, pen.Status, t); }   // v1.5.12: Sabtu/Minggu/tanggal merah tanpa absen & tanpa pengajuan
    if (statusGaji) {
      var tarifHari = CC.gajiStatus(k, statusGaji, t), g = tarifHari / pembagi, sg = statusGaji === 'Proyek' ? segP : segS;
      if (sg.length && sg[sg.length - 1][0] === tarifHari) sg[sg.length - 1][1]++; else sg.push([tarifHari, 1]);
      baris.gaji = g; baris.lokasi = lokNama(lokasiGaji);
      if (statusGaji === 'Proyek') { gajiProyek += g; c.proyek++; hariP[t] = 1; } else { gajiStandby += g; c.standby++; hariS[t] = 1; }
    } else if (pen) baris.lokasi = lokNama(pen.LokasiID);
    harian.push(baris);
    t = CC.tambahHari(t, 1);
  }
  /* lembur: jam × (gaji bulanan status hari itu ÷ 173) × faktor */
  var jamLembur = 0, lembur = 0;
  aj.filter(function (x) { return x.Jenis === 'Lembur'; }).forEach(function (x) {
    var pl = CC.penempatanPada(k.id, x.TanggalMulai), gb = CC.gajiStatus(k, pl ? pl.Status : 'Standby', x.TanggalMulai);
    jamLembur += CC.angka(x.Durasi); lembur += gb / 173 * CC.setAngka('LEMBUR_FAKTOR') * CC.angka(x.Durasi);
  });
  lembur = Math.round(lembur);
  /* tunjangan & potongan */
  var komp = (data.komponen[k.id] || []).slice(), tunj = [], kasbon = 0, potLain = 0, kasbonRinci = [], potLainRinci = [];
  (data.kasbon[k.id] || []).forEach(function (kb) { var r = CC.kasbonPada(kb, ym); if (r.potong > 0) { kasbon += r.potong; kasbonRinci.push(r); } });
  if (CC.angka(k.TunjanganTetap)) komp.unshift({ Jenis: 'Tunjangan', Nama: 'Tunjangan tetap', Basis: 'Bulanan', Nominal: k.TunjanganTetap });
  komp.forEach(function (x) {
    var jenis = /^Tunjangan/.test(x.Jenis) ? 'Tunjangan' : x.Jenis, nom = CC.angka(x.Nominal);
    if (jenis === 'Kasbon') { kasbon += nom; kasbonRinci.push({ id: x.id, keperluan: x.Nama || 'Kasbon', pokok: nom, jumlah: 1, perBulan: nom, ke: 1, terbayar: nom, sisa: 0, potong: nom, ket: 'Kasbon sekali potong' }); return; }   // kasbon lama (v1.0/1.1)
    if (jenis === 'Potongan') { potLain += nom; potLainRinci.push({ nama: x.Nama || 'Potongan lain', ket: x.Berulang === true ? 'Potongan tetap tiap bulan' : 'Potongan periode ini', nominal: nom }); return; }
    var basis = x.Basis || (x.Jenis === 'Tunjangan Tidak Tetap' ? 'Sekali' : 'Bulanan'), qty = 1, prorata = null;
    /* v1.4: masa berlaku komponen berulang di dalam periode ini */
    var bm = x.Berulang === true && x.BerlakuMulai && x.BerlakuMulai > awal ? x.BerlakuMulai : awal;
    var bs = x.Berulang === true && x.BerlakuSampai && x.BerlakuSampai < akhir ? x.BerlakuSampai : akhir;
    if (bm > bs) return;
    var dlm = function (set) { return Object.keys(set).filter(function (d) { return d >= bm && d <= bs; }).length; };
    if (basis === 'Per hari hadir') qty = dlm(hariH); else if (basis === 'Per hari proyek') qty = dlm(hariP); else if (basis === 'Per hari standby') qty = dlm(hariS);
    else if (basis === 'Bulanan' && (bm > awal || bs < akhir)) prorata = { hari: CC.selisihHari(bm, bs) + 1, pembagi: pembagi, mulai: bm, sampai: bs };
    if (qty) tunj.push({ nama: x.Nama || 'Tunjangan', basis: basis, qty: qty, nominal: nom, total: prorata ? Math.round(nom * prorata.hari / pembagi) : nom * qty, prorata: prorata });
  });
  var tunjangan = tunj.reduce(function (s2, x) { return s2 + x.total; }, 0);
  gajiProyek = Math.round(gajiProyek); gajiStandby = Math.round(gajiStandby);
  var potTelat = menitTelat * CC.setAngka('POT_PER_MENIT');
  var bruto = gajiProyek + gajiStandby + tunjangan + lembur + umP + umS;
  var pajak = Math.round(bruto * CC.setAngka('PAJAK_PERSEN') / 100), iuran = Math.round((gajiProyek + gajiStandby) * CC.setAngka('IURAN_PERSEN') / 100);
  /* keterangan tiap potongan (tampil di slip) */
  var potongan = [];
  if (potTelat) potongan.push({ nama: 'Terlambat', ket: menitTelat + ' menit di luar toleransi ' + toleransi + ' menit × ' + CC.rupiah(CC.setAngka('POT_PER_MENIT')), nominal: potTelat });
  kasbonRinci.forEach(function (x) { potongan.push({ nama: 'Kasbon — ' + x.keperluan, ket: x.ket, nominal: x.potong }); });
  potLainRinci.forEach(function (x) { potongan.push(x); });
  if (pajak) potongan.push({ nama: 'Pajak', ket: CC.setAngka('PAJAK_PERSEN') + '% dari pendapatan ' + CC.rupiah(bruto), nominal: pajak });
  if (iuran) potongan.push({ nama: 'Iuran (BPJS)', ket: CC.setAngka('IURAN_PERSEN') + '% dari gaji pokok ' + CC.rupiah(gajiProyek + gajiStandby), nominal: iuran });
  return {
    id: CC.slipId(ym, k.id), PeriodeID: ym, KaryawanID: k.id, Nama: k.Nama, Jabatan: k.Jabatan || '', Divisi: k.Divisi || '',
    Pembagi: pembagi, HariDibayar: c.proyek + c.standby, GajiProyek: gajiProyek, GajiStandby: gajiStandby,
    HariProyek: c.proyek, HariStandby: c.standby, UangMakanProyek: umP, UangMakanStandby: umS,
    RincianLokasi: JSON.stringify({ lokasi: Object.keys(rinci).map(function (x) { return rinci[x]; }), tunjangan: tunj, potongan: potongan, kasbon: kasbonRinci, harian: harian.map(function (h) { return [h.tgl.slice(8), h.status, h.lokasi, Math.round(h.gaji), h.um, h.ket]; }),
      catatan: catatan.slice(0, 20), tarifGaji: { proyek: gajiP, standby: gajiS }, segmen: { proyek: segP, standby: segS }, hakUM: hakUM, jenis: jumlahJenis, hadir: c.hadir, belum: c.belum, bebasAbsen: bebas, tidakMasuk: c.tidakMasuk }),
    GajiPokok: gajiProyek + gajiStandby, Tunjangan: tunjangan, JamLembur: jamLembur, Lembur: lembur, MenitTerlambat: menitTelat, PotTerlambat: potTelat, HariAlfa: c.alfa, PotAlfa: 0,
    Kasbon: kasbon, PotLain: potLain, Pajak: pajak, Iuran: iuran,
    Total: bruto - potTelat - kasbon - potLain - pajak - iuran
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
  db.all('Komponen_Gaji').forEach(function (c) { if (c.Berulang === true ? CC.komponenDalamPeriode(c, awal, akhir) : c.Periode === ym) (komponen[c.KaryawanID] = komponen[c.KaryawanID] || []).push(c); });
  var kasbon = {}; db.all('Kasbon').forEach(function (x) { if (x.Status !== 'Dibatalkan') (kasbon[x.KaryawanID] = kasbon[x.KaryawanID] || []).push(x); });
  return { absensi: absensi, pengajuan: pengajuan, komponen: komponen, kasbon: kasbon };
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
  delete r.RincianLokasi; ['Pembagi', 'HariDibayar', 'GajiProyek', 'GajiStandby', 'HariProyek', 'HariStandby', 'UangMakanProyek', 'UangMakanStandby', 'GajiPokok', 'Tunjangan', 'JamLembur', 'Lembur', 'MenitTerlambat', 'PotTerlambat', 'HariAlfa', 'PotAlfa', 'Kasbon', 'PotLain', 'Pajak', 'Iuran', 'Total', 'Revisi'].forEach(function (k) { r[k] = CC.angka(r[k]); });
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
    var tarifP = db.all('Tarif_Uang_Makan').filter(function (t) { return t.Status === 'Proyek' && !t.LokasiID && !t.KaryawanID; })[0], tarifS = db.all('Tarif_Uang_Makan').filter(function (t) { return t.Status === 'Standby' && !t.LokasiID && !t.KaryawanID; })[0];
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
    var db = CC.env.db, ym = p.periode || CC.periode(), awal = ym + '-01', akhir = CC.akhirBulan(ym);
    return db.all('Komponen_Gaji').filter(function (c) { return c.Berulang === true ? CC.komponenDalamPeriode(c, awal, akhir) : c.Periode === ym; }).map(function (c) {
      var k = db.get('Karyawan', c.KaryawanID) || {}; var jenis = /^Tunjangan/.test(c.Jenis) ? 'Tunjangan' : c.Jenis;
      return { id: c.id, KaryawanID: c.KaryawanID, Nama: k.Nama || '-', Jenis: jenis, Keterangan: c.Nama, Basis: jenis === 'Tunjangan' ? (c.Basis || (c.Jenis === 'Tunjangan Tidak Tetap' ? 'Sekali' : 'Bulanan')) : '', Nominal: CC.angka(c.Nominal), Periode: c.Periode || '', Berulang: c.Berulang === true,
        BerlakuMulai: c.BerlakuMulai || '', BerlakuSampai: c.BerlakuSampai || '', dipakaiTerkunci: c.Berulang === true && CC.terkunciAntara(c.BerlakuMulai || '0000-01-01', c.BerlakuSampai || '9999-12-31') };
    });
  }
});
CC.A['komponen.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Jenis', 'Nominal']);
    if (p.Jenis === 'Kasbon') throw CC.galat('VALIDATION', 'Kasbon dikelola di tab Kasbon (lengkap dengan cicilan dan sisa).', { Jenis: 'Pakai tab Kasbon' });
    if (CC.JENIS_KOMPONEN.indexOf(p.Jenis) < 0) throw CC.galat('VALIDATION', 'Jenis komponen tidak dikenal.', { Jenis: 'Pilih jenis' });
    var basis = p.Jenis === 'Tunjangan' ? (CC.BASIS.indexOf(p.Basis) > -1 ? p.Basis : 'Bulanan') : '';
    if (p.Jenis === 'Tunjangan' && !CC.teks(p.Keterangan)) throw CC.galat('VALIDATION', 'Pilih nama tunjangan.', { Keterangan: 'Wajib' });
    /* "Sekali" (THR, kompensasi) selalu terikat periode; lainnya boleh berulang tiap bulan dengan masa berlaku (v1.4) */
    var berulang = basis !== 'Sekali' && (p.Berulang === true || p.Berulang === 'true'), ym = berulang ? '' : (p.Periode || CC.periode());
    if (ym && CC.periodeTerkunci(ym)) throw CC.galat('CONFLICT', 'Periode ' + ym + ' sudah dikunci.');
    var db = CC.env.db, lama = p.id ? db.get('Komponen_Gaji', p.id) : null, pesan = '';
    if (p.id && !lama) throw CC.galat('NOT_FOUND', 'Komponen tidak ditemukan.');
    var d = { KaryawanID: p.KaryawanID, Jenis: p.Jenis, Nama: CC.teks(p.Keterangan, 100) || p.Jenis, Basis: basis, Nominal: Math.abs(CC.angka(p.Nominal)), Periode: ym, Berulang: berulang, BerlakuMulai: '', BerlakuSampai: '' };
    var tglOk = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || ''); };
    var dipakai = lama && lama.Berulang === true && CC.terkunciAntara(lama.BerlakuMulai || '0000-01-01', lama.BerlakuSampai || '9999-12-31');
    if (berulang) {
      var bm = tglOk(p.BerlakuMulai) ? p.BerlakuMulai : lama && lama.Berulang === true ? (lama.BerlakuMulai || '') : CC.awalTerbuka((/^\d{4}-\d{2}$/.test(p.Periode || '') ? p.Periode : CC.periode()) + '-01');
      var bsampai = tglOk(p.BerlakuSampai) ? p.BerlakuSampai : '';
      if (bsampai && bm && bsampai < bm) throw CC.galat('VALIDATION', '"Berlaku sampai" sebelum "Berlaku mulai".', { BerlakuSampai: 'Periksa tanggal' });
      if (bsampai && CC.periodeTerkunci(bsampai.slice(0, 7)) && (!lama || bsampai !== (lama.BerlakuSampai || ''))) throw CC.galat('CONFLICT', '"Berlaku sampai" jatuh di periode yang sudah dikunci.', { BerlakuSampai: 'Periode terkunci' });
      d.BerlakuSampai = bsampai;
      if (lama && lama.Berulang === true) {
        var jenisLama = /^Tunjangan/.test(lama.Jenis) ? 'Tunjangan' : lama.Jenis;
        var berubah = CC.angka(lama.Nominal) !== d.Nominal || (lama.Basis || '') !== d.Basis || lama.Nama !== d.Nama || jenisLama !== d.Jenis || lama.KaryawanID !== d.KaryawanID;
        var bmLama = lama.BerlakuMulai || '';
        if (berubah && bm && bm > bmLama) {   // nilai baru mulai tanggal bm: tutup baris lama, buat baris baru
          if (CC.periodeTerkunci(bm.slice(0, 7))) throw CC.galat('CONFLICT', '"Berlaku mulai" jatuh di periode yang sudah dikunci.', { BerlakuMulai: 'Periode terkunci' });
          var sampaiLama = lama.BerlakuSampai || '';
          db.update('Komponen_Gaji', lama.id, { BerlakuSampai: CC.tambahHari(bm, -1) });
          d.id = CC.id('KMP'); d.BerlakuMulai = bm; d.BerlakuSampai = bsampai || sampaiLama; db.insert('Komponen_Gaji', [d]); p.id = d.id;
          pesan = 'Nilai lama tetap berlaku sampai ' + CC.tglPanjang(CC.tambahHari(bm, -1)) + '.';
        } else {
          if (berubah && dipakai) throw CC.galat('CONFLICT', 'Komponen ini sudah dipakai payroll yang dikunci. Isi "Berlaku mulai" dengan tanggal di periode yang belum dikunci (mis. ' + CC.tglPanjang(CC.saranBerlaku()) + ') agar nilai lama tetap tercatat.', { BerlakuMulai: 'Isi tanggal mulai nilai baru' });
          if (dipakai) d.BerlakuMulai = bmLama;   // tanggal mulai baris yang sudah dipakai tidak diubah
          else { if (bm && CC.periodeTerkunci(bm.slice(0, 7))) throw CC.galat('CONFLICT', '"Berlaku mulai" jatuh di periode yang sudah dikunci.', { BerlakuMulai: 'Periode terkunci' }); d.BerlakuMulai = bm; }
          db.update('Komponen_Gaji', lama.id, d);
        }
      } else {
        if (bm && CC.periodeTerkunci(bm.slice(0, 7))) throw CC.galat('CONFLICT', '"Berlaku mulai" jatuh di periode yang sudah dikunci.', { BerlakuMulai: 'Periode terkunci' });
        d.BerlakuMulai = bm;
        if (lama) db.update('Komponen_Gaji', lama.id, d); else { d.id = CC.id('KMP'); db.insert('Komponen_Gaji', [d]); p.id = d.id; }
      }
    } else if (lama && dipakai) {   // komponen berulang yang sudah dipakai diubah menjadi sekali: hentikan yang lama, buat yang baru
      db.update('Komponen_Gaji', lama.id, { BerlakuSampai: CC.tambahHari(ym + '-01', -1) });
      d.id = CC.id('KMP'); db.insert('Komponen_Gaji', [d]); p.id = d.id;
    } else if (lama) db.update('Komponen_Gaji', lama.id, d);
    else { d.id = CC.id('KMP'); db.insert('Komponen_Gaji', [d]); p.id = d.id; }
    CC.audit(ctx, 'simpan_komponen', 'Komponen_Gaji', p.id, d); return { id: p.id, pesan: pesan };
  }
});
CC.A['komponen.opsi'] = ({ roles: ['admin'], fn: function () { return { tunjangan: CC.TUNJANGAN, basis: CC.BASIS, jenis: CC.JENIS_KOMPONEN }; } });
CC.A['komponen.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var c = CC.env.db.get('Komponen_Gaji', p.id); if (!c) throw CC.galat('NOT_FOUND', 'Komponen tidak ditemukan.');
    if (c.Periode && CC.periodeTerkunci(c.Periode)) throw CC.galat('CONFLICT', 'Periode sudah dikunci.');
    /* v1.4: komponen berulang yang sudah dipakai payroll terkunci tidak dihapus, tetapi dihentikan mulai periode yang dipilih */
    if (c.Berulang === true && CC.terkunciAntara(c.BerlakuMulai || '0000-01-01', c.BerlakuSampai || '9999-12-31')) {
      var ym = CC.awalTerbuka((/^\d{4}-\d{2}$/.test(p.periode || '') ? p.periode : CC.periode()) + '-01').slice(0, 7), sampai = CC.tambahHari(ym + '-01', -1);
      CC.env.db.update('Komponen_Gaji', p.id, { BerlakuSampai: sampai }); CC.audit(ctx, 'hentikan_komponen', 'Komponen_Gaji', p.id, { sampai: sampai });
      return { ok: true, pesan: 'Komponen dihentikan mulai ' + CC.namaPeriode(ym) + '. Nilainya di periode yang sudah dikunci tetap tercatat.' };
    }
    CC.env.db.remove('Komponen_Gaji', p.id); CC.audit(ctx, 'hapus_komponen', 'Komponen_Gaji', p.id, c); return { ok: true, pesan: 'Komponen dihapus.' };
  }
});

/* ---------- Kasbon & cicilan (admin) ---------- */
CC.barisKasbon = function (x, ym) {
  var k = CC.env.db.get('Karyawan', x.KaryawanID) || {}, r = CC.kasbonPada(x, ym);
  return { id: x.id, KaryawanID: x.KaryawanID, Nama: k.Nama || '-', Jabatan: k.Jabatan || '', Tanggal: x.Tanggal, Keperluan: x.Keperluan, Pokok: r.pokok, JumlahCicilan: r.jumlah, CicilanPerBulan: r.perBulan,
    MulaiPeriode: x.MulaiPeriode, StatusDasar: x.Status, Catatan: x.Catatan || '', ke: r.ke, terbayar: r.terbayar, sisa: r.sisa, potongBulanIni: r.potong, status: r.status, ket: r.ket };
};
CC.A['kasbon.list'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var ym = p.periode || CC.periode(), rows = CC.env.db.all('Kasbon').filter(function (x) { return x.Status !== 'Dibatalkan'; }).map(function (x) { return CC.barisKasbon(x, ym); });
    rows.sort(function (a, b) { var u = function (r) { return r.status === 'Lunas' || r.status === 'Dihentikan' ? 1 : 0; }; return u(a) - u(b) || String(a.Nama).localeCompare(String(b.Nama)); });
    var aktif = rows.filter(function (r) { return r.status === 'Berjalan' || r.status === 'Belum mulai'; });
    return { periode: ym, rows: rows, ringkas: { aktif: aktif.length, sisa: aktif.reduce(function (t, r) { return t + r.sisa; }, 0), potongBulanIni: rows.reduce(function (t, r) { return t + r.potongBulanIni; }, 0) } };
  }
});
CC.A['kasbon.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['KaryawanID', 'Pokok', 'JumlahCicilan', 'MulaiPeriode']);
    var db = CC.env.db, pokok = Math.abs(CC.angka(p.Pokok)), n = Math.round(CC.angka(p.JumlahCicilan)), mulai = String(p.MulaiPeriode).slice(0, 7);
    if (!db.get('Karyawan', p.KaryawanID)) throw CC.galat('NOT_FOUND', 'Karyawan tidak ditemukan.', { KaryawanID: 'Pilih karyawan' });
    if (pokok <= 0) throw CC.galat('VALIDATION', 'Jumlah kasbon harus lebih dari 0.', { Pokok: 'Isi jumlah kasbon' });
    if (n < 1 || n > 60) throw CC.galat('VALIDATION', 'Jumlah cicilan 1 sampai 60 bulan.', { JumlahCicilan: '1 – 60' });
    if (!/^\d{4}-\d{2}$/.test(mulai)) throw CC.galat('VALIDATION', 'Periode mulai tidak valid.', { MulaiPeriode: 'Pilih bulan' });
    var per = Math.abs(CC.angka(p.CicilanPerBulan)) || Math.ceil(pokok / n);
    var lama = p.id ? db.get('Kasbon', p.id) : null; if (p.id && !lama) throw CC.galat('NOT_FOUND', 'Kasbon tidak ditemukan.');
    var d = { KaryawanID: p.KaryawanID, Tanggal: CC.teks(p.Tanggal) || CC.tgl(), Keperluan: CC.teks(p.Keperluan, 100) || 'Kasbon', Pokok: pokok, JumlahCicilan: n, CicilanPerBulan: per, MulaiPeriode: mulai, Catatan: CC.teks(p.Catatan, 300) };
    if (lama) {
      if (CC.periodeTerkunci(lama.MulaiPeriode)) { d = { Keperluan: d.Keperluan, Catatan: d.Catatan }; }   // sudah ada cicilan yang terkunci: hanya teks yang boleh diubah
      else if (CC.periodeTerkunci(mulai)) throw CC.galat('CONFLICT', 'Periode mulai sudah dikunci. Pilih periode yang belum dikunci.', { MulaiPeriode: 'Sudah dikunci' });
      db.update('Kasbon', lama.id, d); p.id = lama.id;
    } else {
      if (CC.periodeTerkunci(mulai)) throw CC.galat('CONFLICT', 'Periode mulai sudah dikunci. Pilih periode yang belum dikunci.', { MulaiPeriode: 'Sudah dikunci' });
      d.id = CC.id('KSB'); d.Status = 'Aktif'; d.HentiPeriode = ''; d.Dibuat = CC.waktu(); db.insert('Kasbon', [d]); p.id = d.id;
    }
    CC.audit(ctx, lama ? 'ubah_kasbon' : 'buat_kasbon', 'Kasbon', p.id, d); return { id: p.id };
  }
});
CC.A['kasbon.hentikan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, x = db.get('Kasbon', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Kasbon tidak ditemukan.');
    var ym = p.periode || CC.periode();
    db.update('Kasbon', x.id, { Status: 'Dihentikan', HentiPeriode: ym });
    CC.audit(ctx, 'hentikan_kasbon', 'Kasbon', x.id, { sampaiPeriode: ym }); return { id: x.id };
  }
});
CC.A['kasbon.hapus'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, x = db.get('Kasbon', p.id); if (!x) throw CC.galat('NOT_FOUND', 'Kasbon tidak ditemukan.');
    if (CC.periodeTerkunci(x.MulaiPeriode)) throw CC.galat('CONFLICT', 'Cicilan pertama sudah masuk periode terkunci. Gunakan Hentikan.');
    db.remove('Kasbon', x.id); CC.audit(ctx, 'hapus_kasbon', 'Kasbon', x.id, x); return { ok: true };
  }
});

/* ---------- Slip milik sendiri ---------- */
CC.A['slip.saya'] = ({
  roles: ['admin', 'atasan', 'karyawan'],
  fn: function (ctx, p) {
    var kid = ctx.u.kid; if (!kid) return { rows: [], kasbon: [] };
    var db = CC.env.db, rows = [], ym = CC.periode();
    /* kasbon yang masih berjalan (hanya tampil bila punya kasbon) */
    var kasbon = CC.kasbonKaryawan(kid).map(function (x) { return CC.kasbonPada(x, ym); }).filter(function (r) { return r.status === 'Berjalan' || r.status === 'Belum mulai'; });
    for (var i = 0; i < 12; i++) {
      var per = CC.periodeSebelum(ym, i), pp = db.get('Payroll_Periode', per);
      if (!pp || pp.Status !== 'Terkunci') continue;
      var s = CC.slipBulan(per).filter(function (x) { return x.KaryawanID === kid; })[0];
      if (s) { var r = CC.barisSlip(s); r.namaPeriode = CC.namaPeriode(per); rows.push(r); }
    }
    return { rows: rows, kasbon: kasbon };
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
