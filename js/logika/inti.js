/* =====================================================================
 * KaryawanHub — LOGIKA INTI (dipakai bersama: backend GAS & mode demo peramban)
 * Berkas ini MURNI: tidak memanggil API GAS secara langsung. Semua akses
 * database, waktu, kriptografi, berkas, dan antrean lewat CC.env (adaptor).
 * ===================================================================== */
var CC = CC || {};
CC.A = CC.A || {};
CC.VERSI = '1.5.13';

CC.PERAN = { admin: 'Admin HRD / Payroll', atasan: 'Atasan / Supervisor', karyawan: 'Karyawan', manajemen: 'Manajemen' };
CC.SEMUA = ['admin', 'atasan', 'karyawan', 'manajemen'];

/* ---------- Skema tabel Airtable (dipakai setup + mode demo) ----------
 * Tipe: t=teks, l=teks panjang, n=angka, d=tanggal (yyyy-MM-dd), b=centang, e=email, a=lampiran Airtable (tidak dimuat ke cache)
 * Kolom pertama selalu `id` (field utama). Relasi disimpan sebagai ID teks. */
CC.SKEMA = {
  Karyawan: 'id NIK Nama Email:e NoHP Jabatan Divisi AtasanID StatusKerja TanggalMasuk:d TanggalKeluar:d GajiPokok:n GajiProyek:n GajiStandby:n DapatUMProyek:b DapatUMStandby:b TunjanganTetap:n KuotaCuti:n Bank NoRekening Alamat:l Aktif:b NoKTP TempatLahir TanggalLahir:d JenisKelamin Agama BebasAbsen:b',
  Kontrak: 'id KaryawanID Nomor Jenis TanggalMulai:d TanggalAkhir:d GajiPokok:n GajiProyek:n GajiStandby:n Status FileID Dibuat Berkas:a TanggalSurat:d Jabatan POH FileTTD Komponen:l',
  Lokasi_Proyek: 'id Nama Jenis Alamat:l Lat:n Lng:n Radius:n JamMasuk JamPulang Aktif:b JamMasuk2 JamPulang2 Zona HariKerja MasukMerah:b TidakAbsenLibur OffDayTiap:n',
  Hari_Libur: 'id Nama Tanggal:d Selesai:d Cakupan LokasiID:l DibayarGaji DibayarUM Dibuat',
  Tarif_Uang_Makan: 'id LokasiID Status Nominal:n BerlakuMulai:d BerlakuSampai:d KaryawanID',
  Penempatan_Karyawan: 'id KaryawanID LokasiID Status TanggalMulai:d TanggalSelesai:d WajibSelfie:b Shift',
  Absensi: 'id KaryawanID Tanggal:d Periode JamMasuk JamPulang LatMasuk:n LngMasuk:n JarakMasuk:n AkurasiMasuk:n LatPulang:n LngPulang:n JarakPulang:n FotoMasuk FotoPulang Status MenitTerlambat:n MenitPulangCepat:n LokasiID StatusPenempatan Anomali Ditinjau:b Catatan:l Berkas:a Shift',
  Pengajuan: 'id KaryawanID Jenis LokasiID TanggalMulai:d TanggalSelesai:d Durasi:n Alasan:l LampiranID Prioritas Status ApproverAtasan ApproverHRD Catatan:l Periode Dibuat Berkas:a',
  Komponen_Gaji: 'id KaryawanID Jenis Nama Basis Nominal:n Periode Berulang:b BerlakuMulai:d BerlakuSampai:d',
  Riwayat_Gaji: 'id KaryawanID BerlakuMulai:d GajiProyek:n GajiStandby:n Alasan NoSK Catatan:l KontrakID Dibuat Oleh',
  Kasbon: 'id KaryawanID Tanggal:d Keperluan Pokok:n JumlahCicilan:n CicilanPerBulan:n MulaiPeriode Status HentiPeriode Catatan:l Dibuat',
  Payroll_Periode: 'id Status TotalBiaya:n TotalUangMakan:n UangMakanProyek:n UangMakanStandby:n JumlahKaryawan:n Anomali:l Revisi:n DikunciOleh DikunciPada',
  Slip_Gaji: 'id PeriodeID KaryawanID Nama Jabatan Divisi Pembagi:n HariDibayar:n GajiProyek:n GajiStandby:n HariProyek:n HariStandby:n UangMakanProyek:n UangMakanStandby:n RincianLokasi:l GajiPokok:n Tunjangan:n JamLembur:n Lembur:n MenitTerlambat:n PotTerlambat:n HariAlfa:n PotAlfa:n Kasbon:n PotLain:n Pajak:n Iuran:n Total:n FileID Terkirim:b Revisi:n Berkas:a',
  Resign: 'id KaryawanID TanggalPengajuan:d TanggalEfektif:d Alasan:l Status ApproverAtasan ApproverHRD Checklist:l SuratID',
  Surat_Pengalaman_Kerja: 'id KaryawanID Nomor TanggalTerbit:d Nama Jabatan PeriodeKerja FileID RiwayatUnduh:l Berkas:a Departemen MasaMulai:d MasaAkhir:d AlasanBerhenti FileTTD',
  Offering_Letter: 'id KaryawanID Nomor Tanggal:d Nama Email:e NoHP Alamat:l Posisi Rincian:l Catatan:l Status FileID FileTTD Berkas:a Dibuat',
  Surat_Keterangan_Kerja: 'id KaryawanID Nomor Tanggal:d Nama NIK Jabatan Keperluan:l FileID FileTTD Berkas:a Dibuat',
  Surat_Pemberhentian: 'id KaryawanID KontrakID Nomor Tanggal:d Nama Jabatan NomorPKWT MasaMulai:d MasaAkhir:d TanggalBerakhir:d Judul Perihal Isi:l Tembusan:l FileID FileTTD Berkas:a Dibuat',
  Penomoran: 'id Label Format Digit:n Reset Hitungan:l Diubah',
  Dokumen_Karyawan: 'id KaryawanID Jenis Nama FileID Mime Ukuran:n Catatan:l Diunggah Oleh Berkas:a',
  BPJS: 'id KaryawanID NoBPJSKes NoBPJSTK KartuKesID KartuTKID Catatan:l Diubah',
  Catatan: 'id KaryawanID Judul Isi:l Warna Penulis Tanggal',
  Target: 'id Nama Kategori PemilikJenis PemilikID NilaiTarget:n NilaiRealisasi:n Satuan Periode Status',
  Jadwal: 'id Judul Jenis Tanggal:d JamMulai JamSelesai LokasiID KaryawanID Catatan:l',
  Pengguna: 'id Email:e Nama Peran KaryawanID Hash Salt Aktif:b TerakhirMasuk Otorisasi:l',
  Log_Audit: 'id Waktu Periode Pengguna Aksi Tabel RefID Data:l',
  Pengaturan: 'id Nilai:l Keterangan',
  AntrianNotif: 'id Kanal Tujuan NamaPenerima Subjek Pesan:l Event RefID BlastID LampiranID Status Percobaan:n Respon:l Dibuat Dikirim',
  Antrian_Tugas: 'id Jenis RefID Payload:l Status Percobaan:n Respon:l Dibuat',
  CRM_Kontak: 'id Nama NoWA Email:e Segmen Sumber RefID Tag StatusWA OptOut:b JumlahPesan:n TerakhirDihubungi Catatan:l',
  BlastWA: 'id Judul Pesan:l Sasaran Total:n Terkirim:n Gagal:n UkuranBatch:n JedaDetik:n Status DibuatOleh Tanggal'
};
/* Tabel transaksi besar: tidak dimuat utuh, dibaca per Periode lewat db.where */
CC.TABEL_PERIODE = { Absensi: 1, Log_Audit: 1, Slip_Gaji: 1 };

/* ---------- Komponen gaji v1.1 ----------
 * Basis: Bulanan (nominal tetap), Per hari hadir (absen hadir + FPD), Per hari proyek, Per hari standby, Sekali (hanya periode tertentu) */
CC.BASIS = ['Bulanan', 'Per hari hadir', 'Per hari proyek', 'Per hari standby', 'Sekali'];
CC.TUNJANGAN = [
  ['Tunjangan Hari Raya (THR)', 'Sekali'], ['Tunjangan Kehadiran', 'Per hari hadir'], ['Tunjangan Transport', 'Per hari hadir'],
  ['Tunjangan Jabatan', 'Bulanan'], ['Tunjangan Akselerasi', 'Bulanan'], ['Tunjangan Komunikasi', 'Bulanan'], ['Tunjangan Lembur', 'Bulanan'], ['Kompensasi', 'Sekali']
];
CC.JENIS_KOMPONEN = ['Tunjangan', 'Potongan'];   // kasbon & cicilan dikelola di tabel Kasbon (v1.2)
/* v1.3: gaji per hari = gaji bulanan ÷ jumlah hari kalender bulan itu (28/29/30/31) */
CC.pembagi = function (ym) { return CC.keTanggal(CC.akhirBulan(ym)).getDate(); };
/* v1.4: tunjangan yang dicantumkan di kontrak & form karyawan (urutan tampil) */
CC.TUNJANGAN_KONTRAK = ['Tunjangan Kehadiran', 'Tunjangan Transport', 'Tunjangan Jabatan', 'Tunjangan Akselerasi', 'Tunjangan Komunikasi', 'Tunjangan Lembur'];
/* Gaji bulanan per status pada tanggal tertentu (v1.4: dari Riwayat_Gaji; cadangan: kolom Karyawan / GajiPokok lama) */
CC.gajiStatus = function (k, status, tgl) {
  k = k || {};
  var r = k.id && CC.riwayatGajiPada ? CC.riwayatGajiPada(k.id, tgl || CC.tgl()) : null, src = r || k;
  var p = CC.angka(src.GajiProyek), s = CC.angka(src.GajiStandby), v = status === 'Proyek' ? p : s;
  return r ? v : (v || CC.angka(k.GajiPokok));   // v1.5.7: riwayat gaji tanpa cadangan antar-status (standby 0 = memang 0)
};

CC.kolom = function (tabel) {
  return CC.SKEMA[tabel].split(' ').map(function (s) { var p = s.split(':'); return { nama: p[0], tipe: p[1] || 't' }; });
};

/* ---------- Pengaturan bawaan (Kelas C, bisa diubah admin) ---------- */
CC.SET_DEFAULT = {
  NAMA_PERUSAHAAN: 'PT Contoh Karya Mandiri',
  ALAMAT_PERUSAHAAN: 'Jl. Merdeka No. 1, Jakarta',
  KOTA_PERUSAHAAN: 'Jakarta',
  PENANDATANGAN: 'HRD',                // penanda tangan surat HRD (keterangan, pengalaman, pemberhentian)
  NAMA_PENANDATANGAN: 'Rina Kusuma',
  KODE_PERUSAHAAN: 'CKM',              // dipakai {kode} di format nomor surat
  NAMA_DIREKTUR: 'Direktur Utama',     // PIHAK PERTAMA kontrak & penanda tangan offering letter
  JABATAN_DIREKTUR: 'Direktur Utama',
  ALAMAT_DIREKTUR: '',
  TTD_DIGITAL: 'ya',                   // ya = cap & tanda tangan gambar dicetak di PDF
  JAM_KERJA_MINGGU: 40, HARI_KERJA_BULAN: 30, MASA_PEMBERITAHUAN: 30, KOMPENSASI_RESIGN: '1 (satu) bulan gaji',
  PENYELESAIAN_DI: 'Dinas Tenaga Kerja dan Transmigrasi', TEMBUSAN_DEFAULT: 'Arsip HRD\nManager Operation & Maintenance',
  KONTRAK_CADANGAN_MM: 6,              // v1.4.1: ruang kosong cadangan di bawah isi tiap halaman surat (mm)
  LOGO_ID: '', KOP_ATAS_ID: '', KOP_BAWAH_ID: '', CAP_ID: '', TTD_DIREKTUR_ID: '', TTD_HRD_ID: '',   // v1.5: LOGO_ID tidak dipakai lagi (kertas kop)
  ZONA_LABEL: 'WIB',
  HARI_KERJA: '1,2,3,4,5,6',          // 0=Minggu … 6=Sabtu
  LIBUR: '',                           // daftar yyyy-MM-dd dipisah koma
  TOLERANSI_TERLAMBAT: 10,             // menit
  SHIFT_OTOMATIS: 'ya',                // v1.5.13: ya = di lokasi 2 shift, shift ditentukan dari jam absen masuk; tidak = mengikuti Penempatan
  OFF_DAY_UM: 'ya',                    // v1.5.13: ya = uang makan tetap dibayar saat Off Day (bagi yang berhak)
  OFF_DAY_LANGSUNG: 'ya',              // v1.5.13: ya = pengajuan Off Day langsung berlaku tanpa persetujuan; tidak = menunggu HRD
  UM_LIBUR: 'ya',                     // v1.5.12: ya = uang makan dibayar di hari libur (Sabtu/Minggu & tanggal libur) tanpa absen, selama tidak ada pengajuan / alfa
  STANDBY_BEBAS_ABSEN: 'ya',           // v1.5.8: ya = hari berstatus Standby (penempatan) tidak wajib absen, gaji standby penuh
  POT_PER_MENIT: 1000,                 // rupiah per menit terlambat (lewat toleransi)
  LEMBUR_FAKTOR: 1.5,                  // pengali upah sejam (gaji/173)
  PAJAK_PERSEN: 0,                     // kebijakan perusahaan
  IURAN_PERSEN: 0,                     // BPJS dll, kebijakan perusahaan
  AKURASI_MAKS: 100,                   // meter; di atas ini = anomali
  KECEPATAN_MAKS: 150,                 // km/jam antar absen = lonjakan lokasi
  KUOTA_CUTI_DEFAULT: 12,
  NOTIF_WA_AKTIF: 'off',
  NOTIF_EMAIL_AKTIF: 'on',
  NOTIF_MATRIKS: '',
  APP_URL: ''
};
CC.SETTING_PUBLIK = ['NAMA_PERUSAHAAN', 'ALAMAT_PERUSAHAAN', 'ZONA_LABEL', 'HARI_KERJA', 'TOLERANSI_TERLAMBAT', 'NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF'];

/* ---------- Galat & validasi ---------- */
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
CC.wajib = function (p, daftar) {
  var f = {};
  daftar.forEach(function (k) { if (p[k] === undefined || p[k] === null || String(p[k]).trim() === '') f[k] = 'Wajib diisi'; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Lengkapi isian yang ditandai.', f);
};
CC.teks = function (v, maks) { v = v == null ? '' : String(v).trim(); return maks ? v.slice(0, maks) : v; };
CC.angka = function (v) { var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
CC.emailValid = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); };
CC.hp08 = function (h) { h = String(h || '').replace(/\D/g, ''); if (h.indexOf('62') === 0) h = '0' + h.slice(2); else if (h.indexOf('8') === 0) h = '0' + h; return h; };
CC.hp62 = function (h) { h = CC.hp08(h); return h ? '62' + h.slice(1) : ''; };
CC.hpValid = function (h) { return /^08\d{8,12}$/.test(CC.hp08(h)); };

/* ---------- Waktu (Date di GAS memakai zona waktu skrip) ---------- */
function pad2_(n) { return (n < 10 ? '0' : '') + n; }
CC.tgl = function (d) { d = d || CC.env.now(); return d.getFullYear() + '-' + pad2_(d.getMonth() + 1) + '-' + pad2_(d.getDate()); };
CC.jam = function (d) { d = d || CC.env.now(); return pad2_(d.getHours()) + ':' + pad2_(d.getMinutes()); };
CC.waktu = function (d) { d = d || CC.env.now(); return CC.tgl(d) + ' ' + CC.jam(d) + ':' + pad2_(d.getSeconds()); };
CC.periode = function (d) { return CC.tgl(d).slice(0, 7); };
CC.keTanggal = function (s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); };
CC.tambahHari = function (s, n) { var d = CC.keTanggal(s); d.setDate(d.getDate() + n); return CC.tgl(d); };
CC.selisihHari = function (a, b) { return Math.round((CC.keTanggal(b) - CC.keTanggal(a)) / 864e5); };
CC.menit = function (hhmm) { var p = String(hhmm || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
CC.akhirBulan = function (ym) { var p = ym.split('-'); return CC.tgl(new Date(+p[0], +p[1], 0)); };
CC.periodeSebelum = function (ym, n) { var p = ym.split('-'); var d = new Date(+p[0], +p[1] - 1 - (n == null ? 1 : n), 1); return CC.periode(d); };
CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.namaPeriode = function (ym) { var p = ym.split('-'); return CC.BULAN[+p[1] - 1] + ' ' + p[0]; };
CC.tglPanjang = function (s) { if (!s) return '-'; var p = String(s).slice(0, 10).split('-'); return (+p[2]) + ' ' + CC.BULAN[+p[1] - 1] + ' ' + p[0]; };
CC.rupiah = function (n) { n = Math.round(CC.angka(n)); var s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-Rp ' : 'Rp ') + s; };
CC.dalamRentang = function (t, mulai, selesai) { return (!mulai || t >= mulai) && (!selesai || t <= selesai); };
/* v1.5.12: zona waktu per lokasi. Jam dasar server = WIB (zona skrip); jam absen dicatat dalam jam setempat lokasi penempatan. */
CC.ZONA = { WIB: 0, WITA: 60, WIT: 120 };
CC.zonaLok = function (l) { return l && CC.ZONA[l.Zona] ? l.Zona : 'WIB'; };
CC.kiniLok = function (d, l) { d = d || CC.env.now(); var g = CC.ZONA[CC.zonaLok(l)]; return g ? new Date(d.getTime() + g * 6e4) : d; };
CC.kiniKar = function (kid, d) {
  d = d || CC.env.now(); var pen = CC.penempatanPada(kid, CC.tgl(d));
  return CC.kiniLok(d, pen && CC.env.db.get('Lokasi_Proyek', pen.LokasiID));
};
/* v1.5.12: hari libur & hari kerja per lokasi.
 * Cakupan Hari_Libur: 'Merah' (tanggal merah; lokasi bercentang MasukMerah tetap masuk) | 'Semua' (tanpa kecuali) | 'Lokasi' (LokasiID dipisah koma). */
CC.hariLiburSemua = function () { if (CC._tanpaLibur) return []; try { return CC.env.db.all('Hari_Libur'); } catch (e) { CC._tanpaLibur = true; return []; } };   // tabel belum dibuat = belum ada hari libur
CC.infoHari = function (tgl, lokasiId) {
  var l = lokasiId ? CC.env.db.get('Lokasi_Proyek', lokasiId) : null, hari = CC.keTanggal(tgl).getDay();
  var ada = function (s) { return String(s).split(',').map(Number).indexOf(hari) > -1; };
  var kantor = ada(CC.set('HARI_KERJA')), sini = l && l.HariKerja ? ada(l.HariKerja) : kantor, merahMasuk = !!(l && l.MasukMerah === true);
  var bobot = { Lokasi: 3, Semua: 2, Merah: 1 }, pas = null, merah = String(CC.set('LIBUR') || '').indexOf(tgl) > -1;
  CC.hariLiburSemua().forEach(function (x) {
    if (!x.Tanggal || !CC.dalamRentang(tgl, x.Tanggal, x.Selesai || x.Tanggal)) return;
    if (x.Cakupan === 'Lokasi' && (!lokasiId || String(x.LokasiID || '').split(',').indexOf(lokasiId) < 0)) return;
    if (x.Cakupan !== 'Lokasi' && x.Cakupan !== 'Semua') { merah = true; if (merahMasuk) return; }
    if (!pas || (bobot[x.Cakupan] || 1) > (bobot[pas.Cakupan] || 1)) pas = x;
  });
  if (pas) return { kerja: false, libur: true, nama: pas.Nama || 'Hari libur', gaji: pas.DibayarGaji !== 'tidak', um: pas.DibayarUM !== 'tidak' };
  if (merah && !merahMasuk) return { kerja: false, nama: 'Tanggal merah', gaji: true, um: null };
  if (!sini) return { kerja: false, nama: 'Libur', gaji: true, um: null };
  /* lokasi tetap masuk padahal kantor libur: yang tidak absen tetap dibayar, kecuali lokasi bersetelan TidakAbsenLibur = alfa */
  if ((merah || !kantor) && !(l && l.TidakAbsenLibur === 'alfa')) return { kerja: false, tetapMasuk: true, nama: merah ? 'Tanggal merah, lokasi tetap masuk' : 'Akhir pekan, lokasi tetap masuk', gaji: true, um: null };
  return { kerja: true, nama: '' };
};
/* hari wajib absen (tidak absen = Alfa) */
CC.hariKerja = function (tgl, lokasiId) { return CC.infoHari(tgl, lokasiId).kerja; };
CC.lokasiPada = function (kid, tgl) { var p = CC.penempatanPada(kid, tgl); return p ? p.LokasiID : ''; };

/* ---------- ID ---------- */
CC.id = function (awalan) { return awalan + '-' + CC.env.uuid().replace(/-/g, '').slice(0, 10).toUpperCase(); };

/* ---------- Pengaturan (tabel Pengaturan: id=kunci) ---------- */
CC.set = function (k) {
  var r = CC.env.db.get('Pengaturan', k);
  if (r && r.Nilai !== '' && r.Nilai != null) return r.Nilai;
  return CC.SET_DEFAULT[k] !== undefined ? CC.SET_DEFAULT[k] : '';
};
CC.setAngka = function (k) { return CC.angka(CC.set(k)); };

/* ---------- Token sesi (HMAC, tanpa penyimpanan) ---------- */
CC.SESI_JAM = 12;
CC.buatToken = function (u) {
  var now = CC.env.now().getTime();
  return CC.env.sign({ u: u.id, r: u.peran, n: u.nama, k: u.kid || '', e: u.email || '', i: now, x: now + CC.SESI_JAM * 36e5 });
};
CC.verifikasiToken = function (token, sesi) {
  var p = CC.env.verify(token); if (!p) return null;
  var now = CC.env.now().getTime();
  if (!p.x || p.x < now) return null;
  if (p.i < CC.env.dicabut(p.u)) return null;
  var u = { id: p.u, peran: p.r, nama: p.n, kid: p.k, email: p.e };
  if (p.u !== 'darurat') {
    var akun = CC.env.db.get('Pengguna', p.u);
    if (!akun || akun.Aktif === false) return null;
    u.peran = akun.Peran || u.peran;
  }
  if (sesi && now - p.i > CC.SESI_JAM * 18e5) sesi.tokenBaru = CC.buatToken(u);   // perpanjang diam-diam
  return u;
};

/* ---------- v1.5: huruf kapital di awal setiap kata ----------
 * Dipakai form di browser (saat mengetik) dan server (saat menyimpan) agar data di Airtable seragam:
 * "andi wijaya" → "Andi Wijaya". Hanya huruf PERTAMA tiap kata yang dibesarkan; huruf lain tidak diubah
 * (singkatan seperti PT., HRD, BPJS tetap). kalimat = true → hanya awal kalimat (untuk isi/catatan/alasan panjang). */
CC.KATA_KECIL = /^[dD](an|i)$|^[kK]e$|^[yY]ang$/;   // kata sambung dan/di/ke/yang tetap kecil (kecuali di awal baris); "DI", "DKI" (huruf besar semua) tidak disentuh
/* singkatan umum yang ditulis huruf kecil → huruf besar semua ("hrd" → "HRD"). Hanya saat isian selesai (keluar dari kolom
 * & disimpan), tidak saat mengetik, agar kata seperti "itu" atau "gaji" tidak terganggu di tengah pengetikan. */
CC.SINGKATAN = /^(hr|hrd|ga|it|qa|qc|k3|hse|mep|pt|cv|rt|rw|pkwt|pkwtt|bpjs|npwp|ktp|dki|umr|umk)$/i;
CC.hurufKapital = function (s, kalimat, singkatan) {
  s = String(s == null ? '' : s);
  if (singkatan && !kalimat) s = s.replace(/[A-Za-z0-9]+/g, function (w, i) { var a = s.charAt(i - 1), b = s.charAt(i + w.length); return CC.SINGKATAN.test(w) && !/[A-Za-z0-9]/.test(a) && !/[A-Za-z0-9]/.test(b) ? w.toUpperCase() : w; });
  var besar = function (m, a, c) { var u = c.toUpperCase(); return a + (u.length === 1 ? u : c); };
  if (kalimat) return s.replace(/(^\s*|[.!?]\s+|\n\s*)([a-z\u00df-\u00ff])/g, besar);
  return s.replace(/(^|\s)(\S+)/g, function (m, a, w, i) {
    var awal = /^[ \t]*$/.test(s.slice(0, i + a.length).split('\n').pop());
    if (!awal && CC.KATA_KECIL.test(w)) return a + w.charAt(0).toLowerCase() + w.slice(1);
    var c = w.charAt(0), u = c.toUpperCase();
    return /[a-z\u00df-\u00ff]/.test(c) && u.length === 1 ? a + u + w.slice(1) : m;
  });
};
/* kolom yang dirapikan server per aksi tulis; 'A.*.b' = kolom b di setiap baris daftar A; awalan '~' = mode kalimat */
CC.KAPITAL_AKSI = {
  'karyawan.simpan': ['Nama', 'Jabatan', 'Divisi', 'Bank', 'Alamat', 'TempatLahir', 'Agama', 'Tunjangan.*.Nama', 'Komponen.*.Nama'],
  'kontrak.simpan': ['Jabatan', 'POH', 'Tunjangan.*.Nama'],
  'gaji.sesuaikan': ['~Alasan', 'Tunjangan.*.Nama'],
  'lokasi.simpan': ['Nama', 'Alamat'],
  'offering.simpan': ['Nama', 'Posisi', 'Alamat', 'Rincian.*.label', '~Catatan'],
  'skk.simpan': ['Jabatan', '~Keperluan'],
  'pengalaman.simpan': ['Jabatan', 'Departemen', 'AlasanBerhenti'],
  'phk.simpan': ['Jabatan', 'Judul', 'Perihal', 'Tembusan', '~Isi'],
  'pengguna.simpan': ['Nama'], 'crm.simpan': ['Nama'], 'kasbon.simpan': ['Keperluan'], 'jadwal.simpan': ['Judul'], 'target.simpan': ['Nama'], 'catatan.simpan': ['Judul'],
  'surat.setelan': ['nilai.NAMA_DIREKTUR', 'nilai.JABATAN_DIREKTUR', 'nilai.ALAMAT_DIREKTUR', 'nilai.NAMA_PENANDATANGAN', 'nilai.PENANDATANGAN', 'nilai.KOTA_PERUSAHAAN', 'nilai.PENYELESAIAN_DI', 'nilai.TEMBUSAN_DEFAULT']
};
CC.rapikanKapital = function (aksi, p) {
  (CC.KAPITAL_AKSI[aksi] || []).forEach(function (jalur) {
    var kal = jalur.charAt(0) === '~', bag = (kal ? jalur.slice(1) : jalur).split('.');
    (function telusur(o, i) {
      if (!o || typeof o !== 'object') return;
      var k = bag[i];
      if (k === '*') { if (Array.isArray(o)) o.forEach(function (x) { telusur(x, i + 1); }); return; }
      if (i === bag.length - 1) { if (typeof o[k] === 'string') o[k] = CC.hurufKapital(o[k], kal, true); return; }
      telusur(o[k], i + 1);
    })(p, 0);
  });
  return p;
};

/* ---------- Penanganan aksi + RBAC ---------- */
CC.handle = function (req) {
  var a = CC.A[req.action], p = req.payload || {}, sesi = {};
  if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi tidak dikenal: ' + req.action } };
  var u = null;
  if (!a.publik) {
    u = CC.verifikasiToken(req.token, sesi);
    if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };
    if (a.roles && a.roles.indexOf(u.peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke fitur ini.' } };
    var modul = CC.modulAksi(req.action);
    if (modul && CC.otorisasiAkun(u) && CC.otorisasiAkun(u).indexOf(modul) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Akun Anda tidak diberi otorisasi untuk modul ini. Hubungi Admin HRD.' } };
  }
  var ctx = { u: u, db: CC.env.db, req: req };
  try {
    if (a.tulis && CC.KAPITAL_AKSI[req.action]) CC.rapikanKapital(req.action, p);
    var data = a.tulis ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
    var res = { ok: true, data: data === undefined ? null : data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) CC.env.log('GALAT ' + req.action + ': ' + (e.stack || e.message));
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + e.message, fields: e.fields || null } };
  }
};
CC.daftar = function (nama, def) { CC.A[nama] = def; };

/* ---------- Cakupan data per peran ---------- */
CC.karyawanAktif = function () { return CC.env.db.all('Karyawan').filter(function (k) { return k.Aktif !== false; }); };
CC.timSaya = function (u) { return CC.env.db.all('Karyawan').filter(function (k) { return k.AtasanID === u.kid; }); };
/* Daftar ID karyawan yang boleh dilihat user (null = semua) */
CC.cakupan = function (u) {
  if (u.peran === 'admin' || u.peran === 'manajemen') return null;
  if (u.peran === 'atasan') { var m = {}; CC.timSaya(u).forEach(function (k) { m[k.id] = 1; }); if (u.kid) m[u.kid] = 1; return m; }
  var s = {}; if (u.kid) s[u.kid] = 1; return s;
};
CC.bolehLihat = function (u, kid) { var c = CC.cakupan(u); return !c || !!c[kid]; };
CC.pastikanLihat = function (u, kid) { if (!CC.bolehLihat(u, kid)) throw CC.galat('FORBIDDEN', 'Data karyawan ini di luar cakupan Anda.'); };

/* ---------- Audit (data sensitif diredaksi) ---------- */
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin|rekening|nobpjs|noktp)/i;
CC.redaksi = function (o, d) {
  d = d || 0;
  if (o === null || typeof o !== 'object' || d > 3) return o;
  if (Array.isArray(o)) return o.map(function (x) { return CC.redaksi(x, d + 1); });
  var out = {}; Object.keys(o).forEach(function (k) { out[k] = CC.POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : CC.redaksi(o[k], d + 1); }); return out;
};
CC.audit = function (ctx, aksi, tabel, refId, data) {
  var now = CC.env.now();
  CC.env.db.insert('Log_Audit', [{
    id: CC.id('LOG'), Waktu: CC.waktu(now), Periode: CC.periode(now), Pengguna: ctx.u ? (ctx.u.nama + ' <' + ctx.u.id + '>') : 'sistem',
    Aksi: aksi, Tabel: tabel || '', RefID: refId || '', Data: data ? JSON.stringify(CC.redaksi(data)).slice(0, 4000) : ''
  }]);
};

/* ---------- Pembersih HTML sederhana (editor catatan) ---------- */
CC.bersihkanHTML = function (h) {
  h = String(h || '').slice(0, 20000);
  h = h.replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '');
  return h.replace(/<\/?([a-z0-9]+)[^>]*>/gi, function (m, tag) {
    tag = tag.toLowerCase();
    if (['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li', 'br', 'p', 'div'].indexOf(tag) < 0) return '';
    return m.charAt(1) === '/' ? '</' + tag + '>' : '<' + tag + '>';
  });
};
CC.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

/* ---------- Notifikasi (hanya menulis antrean; pengiriman oleh adaptor) ---------- */
CC.NOTIF_EVENTS = {
  PENGAJUAN_BARU: { label: 'Pengajuan baru untuk disetujui', wa: true, email: true, subjek: 'Pengajuan {jenis} dari {pemohon}', pesan: 'Halo {nama},\n{pemohon} mengajukan *{jenis}* ({tanggal}). Prioritas: {prioritas}.\nBuka KaryawanHub untuk menyetujui: {link}\n— {institusi}' },
  PENGAJUAN_DIPUTUSKAN: { label: 'Pengajuan disetujui / ditolak', wa: true, email: true, subjek: 'Pengajuan {jenis}: {status}', pesan: 'Halo {nama},\nPengajuan *{jenis}* ({tanggal}) Anda: *{status}*.\n{catatan}\n— {institusi}' },
  SLIP_TERBIT: { label: 'Slip gaji terbit', wa: true, email: true, subjek: 'Slip Gaji {periode}', pesan: 'Halo {nama},\nSlip gaji periode *{periode}* sudah terbit. Total diterima: *{total}*.\nUnduh di KaryawanHub: {link}\n— {institusi}' },
  KONTRAK_TERBIT: { label: 'Kontrak kerja terbit', wa: false, email: true, subjek: 'Kontrak Kerja {nomor}', pesan: 'Halo {nama},\nKontrak kerja Anda nomor {nomor} ({mulai} s.d. {akhir}) telah terbit. Dokumen terlampir.\n— {institusi}' },
  KONTRAK_HABIS: { label: 'Kontrak akan berakhir (H-30)', wa: true, email: true, subjek: 'Kontrak {pegawai} berakhir {akhir}', pesan: 'Halo {nama},\nKontrak *{pegawai}* akan berakhir pada {akhir}. Mohon ditindaklanjuti.\n— {institusi}' },
  RESIGN_DIAJUKAN: { label: 'Pengajuan resign', wa: true, email: true, subjek: 'Pengajuan resign {pemohon}', pesan: 'Halo {nama},\n{pemohon} mengajukan resign efektif {efektif}. Mohon ditinjau di KaryawanHub.\n— {institusi}' },
  RESIGN_DISETUJUI: { label: 'Resign disetujui & surat terbit', wa: true, email: true, subjek: 'Surat Pengalaman Kerja', pesan: 'Halo {nama},\nResign Anda disetujui (efektif {efektif}). Surat Pengalaman Kerja dapat diunduh di KaryawanHub.\nTerima kasih atas kontribusinya.\n— {institusi}' },
  ABSEN_ANOMALI: { label: 'Absensi ditandai anomali', wa: false, email: true, subjek: 'Anomali absensi {pegawai}', pesan: 'Absensi {pegawai} pada {tanggal} ditandai: {alasan}. Mohon ditinjau.\n— {institusi}' }
};
CC.matriksNotif = function () {
  var m = {}; try { m = JSON.parse(CC.set('NOTIF_MATRIKS') || '{}'); } catch (e) { m = {}; }
  var out = {}; Object.keys(CC.NOTIF_EVENTS).forEach(function (k) { var d = CC.NOTIF_EVENTS[k], x = m[k] || {}; out[k] = { label: d.label, wa: x.wa !== undefined ? !!x.wa : d.wa, email: x.email !== undefined ? !!x.email : d.email }; });
  return out;
};
CC.isiTemplate = function (t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : ''; }); };
/* penerima: [{nama, hp, email}], lampiranId: FileID Drive untuk email */
CC.notif = function (event, penerima, vars, refId, lampiranId) {
  var waOn = CC.set('NOTIF_WA_AKTIF') === 'on', emOn = CC.set('NOTIF_EMAIL_AKTIF') === 'on';
  var m = CC.matriksNotif()[event], d = CC.NOTIF_EVENTS[event];
  if (!m || !d || (!waOn && !emOn)) return 0;
  var dasar = { institusi: CC.set('NAMA_PERUSAHAAN'), link: CC.set('APP_URL') }, rows = [], now = CC.waktu();
  (penerima || []).forEach(function (p) {
    if (!p) return;
    var v = Object.assign({}, dasar, { nama: p.nama || 'Bapak/Ibu' }, vars || {});
    if (waOn && m.wa && CC.hpValid(p.hp)) rows.push({ id: CC.id('ANT'), Kanal: 'WA', Tujuan: CC.hp62(p.hp), NamaPenerima: p.nama || '', Subjek: '', Pesan: CC.isiTemplate(d.pesan, v), Event: event, RefID: refId || '', Status: 'Antri', Percobaan: 0, Dibuat: now });
    if (emOn && m.email && CC.emailValid(p.email)) rows.push({ id: CC.id('ANT'), Kanal: 'EMAIL', Tujuan: String(p.email).trim(), NamaPenerima: p.nama || '', Subjek: CC.isiTemplate(d.subjek, v), Pesan: CC.isiTemplate(d.pesan, v), Event: event, RefID: refId || '', LampiranID: lampiranId || '', Status: 'Antri', Percobaan: 0, Dibuat: now });
  });
  if (rows.length) { CC.env.db.insert('AntrianNotif', rows); CC.env.antreanBaru(); }
  return rows.length;
};
CC.penerimaKaryawan = function (k) { return k ? { nama: k.Nama, hp: k.NoHP, email: k.Email } : null; };
CC.penerimaAdmin = function () {
  return CC.env.db.all('Pengguna').filter(function (p) { return p.Peran === 'admin' && p.Aktif !== false; }).map(function (p) {
    var k = p.KaryawanID ? CC.env.db.get('Karyawan', p.KaryawanID) : null; return { nama: p.Nama, email: p.Email, hp: k ? k.NoHP : '' };
  });
};
/* Tugas latar (PDF, unggah lampiran) */
CC.tugas = function (jenis, refId, payload) {
  CC.env.db.insert('Antrian_Tugas', [{ id: CC.id('TGS'), Jenis: jenis, RefID: refId || '', Payload: JSON.stringify(payload || {}), Status: 'Antri', Percobaan: 0, Dibuat: CC.waktu() }]);
  CC.env.antreanBaru();
};

/* ---------- Ping ---------- */
CC.A['sistem.ping'] = ({ publik: true, fn: function () { return { versi: CC.VERSI, waktu: CC.waktu() }; } });
