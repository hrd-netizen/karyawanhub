/* =====================================================================
 * KaryawanHub — DATA CONTOH (mode demo peramban & fungsi isiDataContoh di server)
 * Data fiktif. Tidak membuat akun login di server.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.dataContoh = function () {
  var seed = 20261212, acak = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  var hari = CC.tgl(), ym = hari.slice(0, 7), lalu = CC.periodeSebelum(ym), awalLalu = lalu + '-01';
  var L = [
    { id: 'LOK-JKT', Nama: 'Proyek MRT Fase 2', Jenis: 'Proyek', Alamat: 'Jl. Sudirman Kav. 52, Jakarta Selatan', Lat: -6.2253, Lng: 106.8090, Radius: 150, JamMasuk: '08:00', JamPulang: '17:00', Aktif: true },
    { id: 'LOK-BKS', Nama: 'Proyek Gudang Bekasi', Jenis: 'Proyek', Alamat: 'Kawasan Industri Jababeka, Bekasi', Lat: -6.2950, Lng: 107.1520, Radius: 200, JamMasuk: '07:30', JamPulang: '16:30', Aktif: true },
    { id: 'LOK-TNG', Nama: 'Proyek Jalan Tangerang', Jenis: 'Proyek', Alamat: 'Jl. MH Thamrin, Tangerang', Lat: -6.1783, Lng: 106.6319, Radius: 250, JamMasuk: '08:00', JamPulang: '17:00', Aktif: true },
    { id: 'LOK-PST', Nama: 'Standby Kantor Pusat', Jenis: 'Standby', Alamat: 'Jl. Merdeka No. 1, Jakarta Pusat', Lat: -6.1754, Lng: 106.8272, Radius: 100, JamMasuk: '08:30', JamPulang: '17:00', Aktif: true }
  ];
  var T = [
    { id: 'TRF-UMP', LokasiID: '', Status: 'Proyek', Nominal: 75000, BerlakuMulai: '2025-01-01', BerlakuSampai: '' },
    { id: 'TRF-UMS', LokasiID: '', Status: 'Standby', Nominal: 45000, BerlakuMulai: '2025-01-01', BerlakuSampai: '' },
    { id: 'TRF-BKS', LokasiID: 'LOK-BKS', Status: 'Proyek', Nominal: 85000, BerlakuMulai: '2025-01-01', BerlakuSampai: '' }
  ];
  var orang = [
    ['KRY-RINA', 'Rina Kusuma', 'HR & Payroll Manager', 'HR & Finance', '', 'LOK-PST', 'Standby', 9500000, 'PKWTT'],
    ['KRY-BUDI', 'Budi Santoso', 'Site Supervisor', 'Divisi Teknik', 'KRY-RINA', 'LOK-JKT', 'Proyek', 8500000, 'PKWT'],
    ['KRY-SITI', 'Siti Rahmawati', 'HR & Payroll Officer', 'HR & Finance', 'KRY-RINA', 'LOK-PST', 'Standby', 7450000, 'PKWT'],
    ['KRY-AHMAD', 'Ahmad Fauzi', 'Site Engineer', 'Divisi Teknik', 'KRY-BUDI', 'LOK-BKS', 'Proyek', 6800000, 'PKWT'],
    ['KRY-DEWI', 'Dewi Lestari', 'QA Inspector', 'Divisi Teknik', 'KRY-BUDI', 'LOK-TNG', 'Proyek', 6100000, 'PKWT'],
    ['KRY-RIZKY', 'Rizky Pratama', 'Operator Alat Berat', 'Divisi Teknik', 'KRY-BUDI', 'LOK-JKT', 'Proyek', 6400000, 'PKWT'],
    ['KRY-ANDI', 'Andi Wijaya', 'MEP Supervisor', 'Divisi Teknik', 'KRY-BUDI', 'LOK-JKT', 'Proyek', 7200000, 'PKWT'],
    ['KRY-FAJAR', 'Fajar Nugroho', 'Teknisi Mekanikal', 'Divisi Teknik', 'KRY-BUDI', 'LOK-PST', 'Standby', 5200000, 'PKWT'],
    ['KRY-PUTRI', 'Putri Ayu', 'Finance & Tax Staff', 'HR & Finance', 'KRY-RINA', 'LOK-PST', 'Standby', 6000000, 'PKWT'],
    ['KRY-HENDRA', 'Hendra Gunawan', 'Surveyor', 'Divisi Teknik', 'KRY-BUDI', 'LOK-TNG', 'Proyek', 5900000, 'PKWT'],
    ['KRY-MAYA', 'Maya Sari', 'Admin Proyek', 'Divisi Teknik', 'KRY-BUDI', 'LOK-BKS', 'Proyek', 5100000, 'PKWT'],
    ['KRY-YOGA', 'Yoga Prasetyo', 'Drafter', 'Divisi Teknik', 'KRY-BUDI', 'LOK-PST', 'Standby', 5600000, 'PKWT'],
    ['KRY-LINA', 'Lina Marlina', 'Logistik', 'Divisi Teknik', 'KRY-BUDI', 'LOK-BKS', 'Proyek', 5000000, 'PKWT'],
    ['KRY-DIMAS', 'Dimas Saputra', 'Helper Lapangan', 'Divisi Teknik', 'KRY-BUDI', 'LOK-TNG', 'Proyek', 4800000, 'PKWT']
  ];
  var K = [], P = [], KT = [], n = 0;
  orang.forEach(function (o) {
    n++;
    var masuk = (2021 + (n % 4)) + '-' + ('0' + (1 + n % 12)).slice(-2) + '-0' + (1 + n % 8);
    var email = o[1].toLowerCase().split(' ')[0] + '@contoh.co.id';
    K.push({ id: o[0], NIK: masuk.slice(2, 4) + masuk.slice(5, 7) + masuk.slice(8, 10) + ('00' + n).slice(-3), Nama: o[1], NoKTP: '3172' + ('000000000000' + (n * 81234567)).slice(-12), TempatLahir: ['Jakarta', 'Bandung', 'Madiun', 'Medan', 'Makassar'][n % 5], TanggalLahir: (1985 + n % 12) + '-0' + (1 + n % 9) + '-1' + (n % 9), JenisKelamin: /Rina|Siti|Dewi|Putri|Lina|Maya|Nadia/.test(o[1]) ? 'Perempuan' : 'Laki-Laki', Agama: 'Islam', Alamat: 'Jl. Contoh Raya No. ' + n + ', Jakarta', Email: email, NoHP: '0812' + ('000000' + (n * 734517)).slice(-8), Jabatan: o[2], Divisi: o[3], AtasanID: o[4], StatusKerja: o[8], TanggalMasuk: masuk, TanggalKeluar: '', GajiPokok: o[7], GajiStandby: o[7], GajiProyek: Math.round(o[7] * (o[3] === 'HR & Finance' ? 1 : 1.25) / 50000) * 50000, DapatUMProyek: true, DapatUMStandby: ['KRY-RINA', 'KRY-PUTRI', 'KRY-YOGA'].indexOf(o[0]) < 0, TunjanganTetap: 0, KuotaCuti: 12, Bank: 'BCA', NoRekening: '', Alamat: 'Jakarta', Aktif: true });
    var mulaiPen = o[0] === 'KRY-AHMAD' ? CC.tambahHari(ym + '-01', 9) : masuk;
    if (o[0] === 'KRY-AHMAD') P.push({ id: 'PNM-' + n + 'A', KaryawanID: o[0], LokasiID: 'LOK-PST', Status: 'Standby', TanggalMulai: masuk, TanggalSelesai: CC.tambahHari(mulaiPen, -1), WajibSelfie: true });
    P.push({ id: 'PNM-' + n, KaryawanID: o[0], LokasiID: o[5], Status: o[6], TanggalMulai: mulaiPen, TanggalSelesai: '', WajibSelfie: o[0] !== 'KRY-YOGA' });
    var akhir = o[8] === 'PKWTT' ? '' : (o[0] === 'KRY-SITI' ? CC.tambahHari(hari, 12) : o[0] === 'KRY-DEWI' ? CC.tambahHari(hari, 26) : CC.tambahHari(hari, 90 + n * 20));
    KT.push({ id: 'KTR-' + n, KaryawanID: o[0], Nomor: ('00' + n).slice(-3) + '/CKM/' + o[8] + '/' + CC.ROMAWI[+masuk.slice(5, 7) - 1] + '/' + masuk.slice(0, 4), Jenis: o[8], TanggalSurat: masuk, Jabatan: o[2], POH: 'Jakarta', TanggalMulai: masuk, TanggalAkhir: akhir, GajiPokok: o[7], Status: 'Aktif', FileID: '', Dibuat: masuk });
  });
  /* resign: Dimas sudah keluar bulan lalu? tidak — Dimas resign efektif akhir bulan ini; Lina menunggu verifikasi */
  var R = [
    { id: 'RSG-1', KaryawanID: 'KRY-LINA', TanggalPengajuan: CC.tambahHari(hari, -5), TanggalEfektif: CC.tambahHari(hari, 25), Alasan: 'Melanjutkan studi S2.', Status: 'Verifikasi HRD', ApproverAtasan: 'Budi Santoso (' + CC.tambahHari(hari, -4) + ')', ApproverHRD: '', Checklist: JSON.stringify(CC.CHECKLIST_RESIGN.map(function (x, i) { return { item: x, selesai: i < 2 }; })), SuratID: '' }
  ];
  /* absensi bulan lalu + bulan ini (sampai hari ini) */
  var A = [], t = awalLalu, ditolak = 0;
  var penPada = function (kid, tg) { var c = P.filter(function (p) { return p.KaryawanID === kid && CC.dalamRentang(tg, p.TanggalMulai, p.TanggalSelesai); }); return c[c.length - 1]; };
  var hk = function (tg) { var d = CC.keTanggal(tg).getDay(); return d >= 1 && d <= 6; };
  while (t <= hari) {
    if (hk(t)) K.forEach(function (k) {
      var r = acak(), pen = penPada(k.id, t); if (!pen) return;
      if (t === hari && r < 0.25) return;                       // sebagian belum absen hari ini
      if (r < 0.04) return;                                     // alfa
      var l = L.filter(function (x) { return x.id === pen.LokasiID; })[0];
      var telat = r > 0.86 ? Math.round(12 + acak() * 40) : 0, jm = CC.menit(l.JamMasuk) - 15 + Math.round(acak() * 20) + telat;
      var jamM = ('0' + Math.floor(jm / 60)).slice(-2) + ':' + ('0' + (jm % 60)).slice(-2);
      var jp = CC.menit(l.JamPulang) + Math.round(acak() * 40) - (r > 0.95 ? 45 : 0), jamP = ('0' + Math.floor(jp / 60)).slice(-2) + ':' + ('0' + (jp % 60)).slice(-2);
      var jauh = r > 0.975 && t >= CC.tambahHari(hari, -6), jarak = jauh ? 420 + Math.round(acak() * 300) : Math.round(acak() * l.Radius * 0.7);
      var status = telat > 10 ? 'Terlambat' : 'Hadir', cepat = Math.max(0, CC.menit(l.JamPulang) - jp);
      if (cepat > 0 && status === 'Hadir') status = 'Pulang Cepat';
      A.push({ id: 'ABS-' + t.replace(/-/g, '') + '-' + k.id.slice(4), KaryawanID: k.id, Tanggal: t, Periode: t.slice(0, 7), JamMasuk: jamM, JamPulang: t === hari ? '' : jamP,
        LatMasuk: l.Lat + (jauh ? 0.004 : 0.0003), LngMasuk: l.Lng, JarakMasuk: jarak, AkurasiMasuk: Math.round(5 + acak() * 20), FotoMasuk: pen.WajibSelfie ? 'contoh' : '', FotoPulang: '', Status: status, MenitTerlambat: telat, MenitPulangCepat: t === hari ? 0 : cepat,
        LokasiID: pen.LokasiID, StatusPenempatan: pen.Status, Anomali: jauh ? 'Di luar radius (' + jarak + ' m)' : '', Ditinjau: !jauh || t.slice(0, 7) === lalu, Catatan: '' });
    });
    t = CC.tambahHari(t, 1);
  }
  var PJ = [
    { id: 'PGJ-1', KaryawanID: 'KRY-SITI', Jenis: 'Cuti Tahunan', TanggalMulai: CC.tambahHari(hari, 3), TanggalSelesai: CC.tambahHari(hari, 5), Durasi: 3, Alasan: 'Acara keluarga di Yogyakarta', Prioritas: 'Mendesak', Status: 'Menunggu HRD', ApproverAtasan: '', Periode: ym, Dibuat: CC.tambahHari(hari, -1) + ' 09:00:00' },
    { id: 'PGJ-2', KaryawanID: 'KRY-RIZKY', Jenis: 'Lembur', TanggalMulai: CC.tambahHari(hari, -2), TanggalSelesai: CC.tambahHari(hari, -2), Durasi: 3, Alasan: 'Pengecoran lantai 5 harus selesai', Prioritas: 'Sedang', Status: 'Menunggu Atasan', Periode: ym, Dibuat: CC.tambahHari(hari, -2) + ' 18:10:00' },
    { id: 'PGJ-3', KaryawanID: 'KRY-DEWI', Jenis: 'Izin', TanggalMulai: CC.tambahHari(hari, 1), TanggalSelesai: CC.tambahHari(hari, 1), Durasi: 1, Alasan: 'Mengurus dokumen kependudukan', Prioritas: 'Rendah', Status: 'Menunggu Atasan', Periode: ym, Dibuat: hari + ' 07:45:00' },
    { id: 'PGJ-4', KaryawanID: 'KRY-AHMAD', Jenis: 'Lembur', TanggalMulai: ym + '-03', TanggalSelesai: ym + '-03', Durasi: 4, Alasan: 'Instalasi panel listrik', Prioritas: 'Sedang', Status: 'Disetujui', ApproverAtasan: 'Budi Santoso', ApproverHRD: 'Rina Kusuma', Periode: ym, Dibuat: ym + '-03 19:00:00' },
    { id: 'PGJ-5', KaryawanID: 'KRY-PUTRI', Jenis: 'Sakit', TanggalMulai: lalu + '-14', TanggalSelesai: lalu + '-15', Durasi: 2, Alasan: 'Demam', Prioritas: 'Sedang', Status: 'Disetujui', ApproverAtasan: 'Rina Kusuma', Periode: lalu, Dibuat: lalu + '-14 06:30:00' },
    { id: 'PGJ-7', KaryawanID: 'KRY-HENDRA', Jenis: 'Cuti Pulang', TanggalMulai: lalu + '-08', TanggalSelesai: lalu + '-12', Durasi: 5, Alasan: 'Cuti rotasi pulang kampung', Prioritas: 'Sedang', Status: 'Disetujui', ApproverAtasan: 'Budi Santoso', ApproverHRD: 'Rina Kusuma', Periode: lalu, Dibuat: lalu + '-01 08:00:00' },
    { id: 'PGJ-8', KaryawanID: 'KRY-FAJAR', Jenis: 'Cuti Standby', TanggalMulai: lalu + '-18', TanggalSelesai: lalu + '-19', Durasi: 2, Alasan: 'Cuti saat standby', Prioritas: 'Rendah', Status: 'Disetujui', ApproverAtasan: 'Budi Santoso', ApproverHRD: 'Rina Kusuma', Periode: lalu, Dibuat: lalu + '-10 08:00:00' },
    { id: 'PGJ-9', KaryawanID: 'KRY-YOGA', Jenis: 'FPD', LokasiID: 'LOK-BKS', TanggalMulai: lalu + '-24', TanggalSelesai: lalu + '-26', Durasi: 3, Alasan: 'Survei gambar kerja gudang Bekasi', Prioritas: 'Sedang', Status: 'Disetujui', ApproverAtasan: 'Budi Santoso', ApproverHRD: 'Rina Kusuma', Periode: lalu, Dibuat: lalu + '-20 08:00:00' },
    { id: 'PGJ-6', KaryawanID: 'KRY-ANDI', Jenis: 'Lembur', TanggalMulai: lalu + '-20', TanggalSelesai: lalu + '-20', Durasi: 5, Alasan: 'Commissioning chiller', Prioritas: 'Mendesak', Status: 'Disetujui', ApproverAtasan: 'Budi Santoso', ApproverHRD: 'Rina Kusuma', Periode: lalu, Dibuat: lalu + '-20 20:00:00' }
  ];
  var KSB = [{ id: 'KSB-1', KaryawanID: 'KRY-AHMAD', Tanggal: lalu + '-25', Keperluan: 'Kasbon motor', Pokok: 1500000, JumlahCicilan: 3, CicilanPerBulan: 500000, MulaiPeriode: lalu, Status: 'Aktif', HentiPeriode: '', Catatan: '', Dibuat: lalu + '-25' }];
  var KM = [
    { id: 'KMP-2', KaryawanID: 'KRY-BUDI', Jenis: 'Tunjangan', Nama: 'Tunjangan Jabatan', Basis: 'Bulanan', Nominal: 1000000, Periode: '', Berulang: true },
    { id: 'KMP-3', KaryawanID: 'KRY-ANDI', Jenis: 'Tunjangan', Nama: 'Tunjangan Akselerasi', Basis: 'Sekali', Nominal: 750000, Periode: ym, Berulang: false },
    { id: 'KMP-4', KaryawanID: 'KRY-RINA', Jenis: 'Tunjangan', Nama: 'Tunjangan Jabatan', Basis: 'Bulanan', Nominal: 1500000, Periode: '', Berulang: true },
    { id: 'KMP-5', KaryawanID: 'KRY-SITI', Jenis: 'Tunjangan', Nama: 'Tunjangan Komunikasi', Basis: 'Bulanan', Nominal: 200000, Periode: '', Berulang: true }
  ];
  /* tunjangan kehadiran & transport per hari hadir untuk tim lapangan */
  orang.forEach(function (o, i) { if (o[3] === 'Divisi Teknik') { KM.push({ id: 'KMP-H' + i, KaryawanID: o[0], Jenis: 'Tunjangan', Nama: 'Tunjangan Kehadiran', Basis: 'Per hari hadir', Nominal: 15000, Periode: '', Berulang: true }); KM.push({ id: 'KMP-T' + i, KaryawanID: o[0], Jenis: 'Tunjangan', Nama: 'Tunjangan Transport', Basis: 'Per hari hadir', Nominal: 20000, Periode: '', Berulang: true }); } });
  var PP = [];
  for (var i = 6; i >= 2; i--) { var per = CC.periodeSebelum(ym, i), f = 1 - i * 0.02; PP.push({ id: per, Status: 'Terkunci', TotalBiaya: Math.round(98500000 * f), TotalUangMakan: Math.round(14600000 * f), UangMakanProyek: Math.round(10800000 * f), UangMakanStandby: Math.round(3800000 * f), JumlahKaryawan: 14, Anomali: '[]', Revisi: 0, DikunciOleh: 'Rina Kusuma', DikunciPada: CC.akhirBulan(per) + ' 16:00' }); }
  var C = [
    { id: 'CTT-1', KaryawanID: 'KRY-AHMAD', Judul: 'Pindah ke Bekasi', Isi: '<b>Ahmad</b> dipindah dari standby ke Proyek Gudang Bekasi mulai tanggal 10.<ul><li>Tarif UM Bekasi Rp 85.000</li><li>Cek absensi minggu pertama</li></ul>', Warna: 'ungu', Penulis: 'Rina Kusuma <USR-RINA>', Tanggal: CC.tambahHari(hari, -3) + ' 10:15' },
    { id: 'CTT-2', KaryawanID: 'KRY-DEWI', Judul: 'Perpanjangan kontrak', Isi: 'Kinerja QA baik, rekomendasi <i>perpanjang 12 bulan</i>.', Warna: 'hijau', Penulis: 'Budi Santoso <USR-BUDI>', Tanggal: CC.tambahHari(hari, -1) + ' 15:40' }
  ];
  var TG = [
    { id: 'TRG-1', Nama: 'Kehadiran bulanan', Kategori: 'Kehadiran', PemilikJenis: 'Karyawan', PemilikID: 'KRY-AHMAD', NilaiTarget: 22, NilaiRealisasi: 0, Satuan: 'hari', Periode: ym, Status: 'Berjalan' },
    { id: 'TRG-2', Nama: 'Progres struktur MRT', Kategori: 'Proyek', PemilikJenis: 'Tim', PemilikID: 'Divisi Teknik', NilaiTarget: 100, NilaiRealisasi: 64, Satuan: '%', Periode: ym, Status: 'Berjalan' },
    { id: 'TRG-3', Nama: 'Inspeksi QA selesai', Kategori: 'Produktivitas', PemilikJenis: 'Karyawan', PemilikID: 'KRY-DEWI', NilaiTarget: 5, NilaiRealisasi: 3, Satuan: 'inspeksi', Periode: ym, Status: 'Berjalan' },
    { id: 'TRG-4', Nama: 'Kehadiran bulanan', Kategori: 'Kehadiran', PemilikJenis: 'Karyawan', PemilikID: 'KRY-SITI', NilaiTarget: 22, NilaiRealisasi: 0, Satuan: 'hari', Periode: ym, Status: 'Berjalan' }
  ];
  var J = [
    { id: 'JDW-1', Judul: 'Safety briefing mingguan', Jenis: 'Agenda', Tanggal: CC.tambahHari(hari, 1), JamMulai: '07:30', JamSelesai: '08:00', LokasiID: 'LOK-JKT', KaryawanID: '', Catatan: '' },
    { id: 'JDW-2', Judul: 'Audit K3 Bekasi', Jenis: 'Proyek', Tanggal: CC.tambahHari(hari, 4), JamMulai: '09:00', JamSelesai: '12:00', LokasiID: 'LOK-BKS', KaryawanID: '', Catatan: '' }
  ];
  /* v1.3: contoh surat HR */
  var th = hari.slice(0, 4), rom = CC.ROMAWI[+hari.slice(5, 7) - 1];
  var OL = [{ id: 'OFF-1', KaryawanID: '', Nomor: '001/OL-CKM/' + rom + '/' + th, Tanggal: CC.tambahHari(hari, -3), Nama: 'Bayu Saputra', Email: 'bayu@contoh.co.id', NoHP: '081277788899', Alamat: '', Posisi: 'Senior Mekanik', Rincian: JSON.stringify([{ label: 'Gaji Pokok', nominal: 7000000, satuan: '/Bulan' }]), Catatan: '', Status: 'Terkirim', FileID: '', FileTTD: '', Dibuat: hari }];
  var SKK = [{ id: 'SKK-1', KaryawanID: 'KRY-DEWI', Nomor: '001/CKM-HRD/SKK/' + rom + '/' + th, Tanggal: CC.tambahHari(hari, -1), Nama: 'Dewi Lestari', NIK: K[4].NIK, Jabatan: 'QA Inspector', Keperluan: 'pengajuan KPR subsidi', FileID: '', FileTTD: '', Dibuat: hari }];
  var NOM = Object.keys(CC.NOMOR || {}).map(function (j) { var d = CC.NOMOR[j], h = {}; if (j === 'OFFERING' || j === 'SKK') h[th] = 1; return { id: j, Label: d.label, Format: d.format, Digit: d.digit, Reset: d.reset, Hitungan: JSON.stringify(h), Diubah: hari }; });
  return { Offering_Letter: OL, Surat_Keterangan_Kerja: SKK, Penomoran: NOM, Lokasi_Proyek: L, Tarif_Uang_Makan: T, Karyawan: K, Penempatan_Karyawan: P, Kontrak: KT, Resign: R, Absensi: A, Pengajuan: PJ, Komponen_Gaji: KM, Kasbon: KSB, Payroll_Periode: PP, Catatan: C, Target: TG, Jadwal: J };
};
