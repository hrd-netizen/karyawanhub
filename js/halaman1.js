/* =====================================================================
 * KaryawanHub — halaman1.js : Beranda, Absensi Selfie, Tugas & Pengajuan, Kalender, Profil, Slip, Resign, Target, Catatan
 * Setiap halaman: muat(q) = data yang dibutuhkan (kunci sama dengan render) → prefetch & batch otomatis.
 * ===================================================================== */
function hdrM(judul, opsi) {
  opsi = opsi || {};
  return '<div class="hdr hdr-m">' + (opsi.back ? '<button class="back" onclick="history.length > 1 ? history.back() : Router.ke(\'beranda\')" aria-label="Kembali">' + ik('back') + '</button>' : '') + '<h1>' + esc(judul) + '</h1>' + (opsi.kanan || '') + '</div>';
}
function hdrD(judul, sub, kanan, atas) { return '<div class="hdr-d hanya-d"><div>' + (atas || '') + '<h1>' + esc(judul) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="row">' + (kanan || '') + '</div></div>'; }
function statKartu(ikon, warna, n, label) { return '<div class="card stat"><span class="tile ' + warna + '">' + ik(ikon) + '</span><div><div class="n">' + n + '</div><div class="l">' + esc(label) + '</div></div></div>'; }
function statD(label, n, ikon, warna, kecil) { return '<div class="card stat-d"><div class="row nw between"><span class="l">' + esc(label) + '</span><span class="tile s ' + warna + '">' + ik(ikon, 's') + '</span></div><div class="n">' + n + '</div>' + (kecil ? '<small>' + kecil + '</small>' : '') + '</div>'; }
function pilihPeriode(ym, id) { return '<div class="row nw" style="gap:6px"><button class="btn ik sm o" data-per="-1" aria-label="Bulan sebelumnya">' + ik('kiri', 's') + '</button><span class="tag ungu" style="padding:8px 14px;font-size:13px">' + ik('calendar', 'xs') + ' ' + namaPeriode(ym) + '</span><button class="btn ik sm o" data-per="1" aria-label="Bulan berikutnya">' + ik('kanan', 's') + '</button></div>'; }
function pasangPeriode(ctx, st) { ctx.on('click', '[data-per]', function (e, b) { st.ym = geserPeriode(st.ym, +b.getAttribute('data-per')); Router.tampilkan(); }); }

/* ============================ BERANDA ============================ */
Router.daftar('beranda', {
  judul: 'Beranda', menu: false,
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, me = b.me, p = d.pribadi, karyawan = me.peran === 'karyawan', h = '';
      h += '<div class="salam"><div><small>' + salam() + '</small><h1>' + esc(me.nama.split(' ').slice(0, 2).join(' ')) + '</h1></div><a class="ib hanya-m" href="#/' + (Sesi.punya('tugas') ? 'tugas' : 'kalender') + '" aria-label="Notifikasi">' + ik('bell') + (b.badge.tugas ? '<span class="dot"></span>' : '') + '</a><a class="av hanya-m" href="#/profil">' + esc(inisial(me.nama)) + '</a></div>';
      if (b.karyawan && b.karyawan.terblokir) h += '<div class="card" style="background:var(--med-bg);color:var(--med)">' + ik('awas', 's') + ' Masa kerja Anda telah berakhir. Anda masih dapat mengunduh slip gaji dan surat pengalaman kerja.</div>';
      var kiri = '', kanan = '';
      if (!karyawan && d.hadir) {
        var x = d.hadir;
        kiri += '<a class="card prog" href="#/monitor">' + ring(x.persen, 112, 12, null, 'Kehadiran hari ini ' + x.persen + '%') + '<div class="tx"><b>Hadir ' + x.hadir + ' dari ' + x.wajib + ' karyawan</b><span>' + (x.persen >= 90 ? 'Pertahankan kedisiplinan tim hari ini!' : x.belum ? x.belum + ' orang belum absen.' : 'Pantau keterlambatan di monitoring.') + '</span></div>' + ik('kanan') + '</a>';
        kiri += '<div class="g2 mt">' + statKartu('users', 't-blue', x.total, 'Total Karyawan') + statKartu('check', 't-green', x.hadir, 'Hadir') + statKartu('clock', 't-orange', x.terlambat, 'Terlambat') + statKartu('xc', 't-pink', x.alfa, 'Alfa') + '</div>';
      }
      if (p) {
        var persen = p.hariKerjaBulanIni ? Math.round(p.hadirBulanIni / p.hariKerjaBulanIni * 100) : 0, ab = p.absenHariIni;
        var teksAbsen = p.pengajuanMenunggu && !ab ? 'Pengajuan Anda sedang diproses.' : ab ? 'Masuk ' + (ab.JamMasuk || 'belum tercatat') + (ab.JamPulang ? ' · Pulang ' + ab.JamPulang : ' · belum absen pulang') : 'Anda belum absen hari ini.';
        if (karyawan && p.bebasAbsen) {   // v1.5.7: karyawan bebas absen tanpa kartu kehadiran
          kiri += '<div class="g2 mt">' + statKartu('koper', 't-green', p.sisaCuti, 'Sisa Cuti') + statKartu('clock', 't-pink', p.pengajuanMenunggu, 'Menunggu') + '</div>';
        } else if (karyawan) {
          kiri += '<a class="card prog" href="#/absen">' + ring(persen, 112, 12, null, 'Kehadiran bulan ini') + '<div class="tx"><b>Hadir ' + p.hadirBulanIni + ' dari ' + p.hariKerjaBulanIni + ' hari kerja</b><span>' + esc(teksAbsen) + '</span></div>' + ik('kanan') + '</a>';
          kiri += '<div class="g2 mt">' + statKartu('calendar', 't-blue', p.hadirBulanIni, 'Hari Kerja') + statKartu('koper', 't-green', p.sisaCuti, 'Sisa Cuti') + statKartu('naik', 't-orange', p.streak, 'Streak Absen') + statKartu('clock', 't-pink', p.pengajuanMenunggu, 'Menunggu') + '</div>';
        } else if (Sesi.punya('absen')) {
          kiri += '<a class="card mt row nw" href="#/absen" style="gap:14px"><span class="tile s ' + (ab ? 't-green' : 't-orange') + '">' + ik(ab ? 'check' : 'camera', 's') + '</span><div class="grow"><b>Absensi saya</b><div class="muted kecil">' + esc(teksAbsen) + '</div></div>' + ik('kanan', 's') + '</a>';
        }
      }
      var qa = karyawan || me.peran !== 'manajemen' ? [['absen', 'camera', 't-blue', 'Absen Selfie'], ['tugas', 'calendar', 't-orange', 'Ajukan Cuti', 'cuti'], ['kalender', 'calendar', 't-sky', 'Jadwal'], ['slip', 'receipt', 't-pink', 'Slip Gaji']] : [['monitor', 'radar', 't-blue', 'Monitoring'], ['analitik', 'chart', 't-orange', 'Analitik'], ['laporan', 'table', 't-sky', 'Laporan'], ['kalender', 'calendar', 't-pink', 'Kalender']];
      if (p && p.offDay && Sesi.punya('tugas')) qa.splice(2, 0, ['tugas', 'bulan', 't-ungu', 'Off Day', 'off']);
      qa = qa.filter(function (q) { return Sesi.punya(q[0]); });
      if (qa.length) kiri += '<div class="sec-h"><h2>Aksi Cepat</h2></div><div class="qa">' + qa.map(function (q) { return '<a href="#/' + q[0] + '"' + (q[4] ? ' data-qa="' + q[4] + '"' : '') + '><span class="tile ' + q[2] + '">' + ik(q[1], 'l') + '</span>' + esc(q[3]) + '</a>'; }).join('') + '</div>';
      kanan += '<div class="sec-h"><h2>' + (karyawan ? 'Pengajuan Saya' : 'Tugas Hari Ini') + '</h2>' + (Sesi.punya('tugas') ? '<a href="#/tugas">Lihat Semua</a>' : '') + '</div>';
      kanan += d.tugas.length ? d.tugas.map(function (t) { return '<a class="ti" href="#/' + t.ke + '"><span class="ck' + (t.selesai ? ' on' : '') + '">' + (t.selesai ? ik('ok', 'xs') : '') + '</span><span class="tx"><b>' + esc(t.judul) + '</b><small>' + esc(t.waktu) + '</small></span>' + tag(t.prioritas) + '</a>'; }).join('') : '<div class="card">' + kosong('Tidak ada tugas', 'Semua beres untuk hari ini.', 'check') + '</div>';
      if (d.kontrakHabis && d.kontrakHabis.length) kanan += '<div class="card mt2"><div class="card-h"><h2>Kontrak berakhir ≤ 30 hari</h2>' + tag(d.kontrakHabis.length + ' orang', 'med') + '</div>' + d.kontrakHabis.slice(0, 5).map(function (k) { return '<div class="kv"><span class="k">' + esc(k.Nama) + '<small>' + tglP(k.TanggalAkhir) + '</small></span><span class="v ' + (k.sisaHari <= 7 ? 'merah' : '') + '">' + k.sisaHari + ' hari</span></div>'; }).join('') + '<a class="btn o sm mt" href="#/karyawan">Kelola kontrak</a></div>';
      if (d.payroll) kanan += '<a class="card mt row nw" href="#/payroll" style="gap:14px"><span class="tile s t-ungu">' + ik('wallet', 's') + '</span><div class="grow"><b>Payroll ' + namaPeriode(periodeIni()) + '</b><div class="muted kecil">' + rp(d.payroll.total) + '</div></div>' + tag(d.payroll.status) + '</a>';
      h += '<div class="gk"><div>' + kiri + '</div><div>' + kanan + '</div></div>';
      /* menu lainnya (HP): semua menu yang tidak ada di navigasi bawah */
      var bawah = Shell.NAV_BAWAH[me.peran] || [], lain = b.menu.filter(function (m) { return bawah.indexOf(m.id) < 0 && qa.every(function (q) { return q[0] !== m.id; }); });
      if (lain.length) h += '<div class="hanya-m"><div class="sec-h"><h2>Menu Lainnya</h2></div><div class="qa">' + lain.map(function (m, i) { var w = ['t-blue', 't-green', 't-orange', 't-pink', 't-sky', 't-ungu'][i % 6]; return '<a href="#/' + m.id + '"><span class="tile ' + w + '">' + ik(m.ikon, 'l') + '</span>' + esc(m.label.replace(' & ', ' & ')) + '</a>'; }).join('') + '</div></div>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-qa=off]', function (e) { e.preventDefault(); formOffDay(p.offDay); });
      ctx.on('click', '[data-qa=cuti]', function (e) { e.preventDefault(); formPengajuan('Cuti Tahunan'); });
    });
  }
});

/* ============================ ABSENSI SELFIE ============================ */
/* v1.5.12: jam setempat lokasi, tidak bergantung zona waktu di HP (menit = selisih dari UTC) */
function jamZona(menit) { var d = new Date(Date.now() + (menit || 420) * 6e4); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
/* status absen harus terbaru (bukan sisa kemarin). Sinyal lambat / tanpa sinyal: pakai data terakhir setelah 6 detik agar absen offline tetap bisa */
function statusAbsen() {
  var e = Data.c[Data.kunci('absen.status', {})];
  if (!e || (!e.basi && Date.now() - e.t < 60000) || navigator.onLine === false) return Q('absen.status', {});
  return new Promise(function (ok, gagalkan) {
    var t = setTimeout(function () { ok(e.d); }, 6000);
    Q('absen.status', {}, { paksa: true }).then(function (d) { clearTimeout(t); ok(d); }, function (er) { clearTimeout(t); if (er && er.code === 'JARINGAN') ok(e.d); else gagalkan(er); });
  });
}
Router.daftar('absen', {
  judul: 'Absensi Selfie', tanpaSegarDiam: true,
  muat: function () { return [['absen.status', {}]]; },
  render: function (ctx) {
    return statusAbsen().then(function (s) {
      if (ctx.basi()) return;
      var jamKini = jamZona(s.zonaMenit), mk = +jamKini.slice(0, 2) * 60 + +jamKini.slice(3), lupa = s.aturanLupa && mk >= s.aturanLupa.mulai && mk <= s.aturanLupa.akhir ? s.aturanLupa : null;
      var pen = s.penempatan, hi = s.hariIni, jenis = hi && hi.JamPulang ? null : !hi || !hi.JamMasuk ? 'masuk' : 'pulang';
      /* v1.5.13: lokasi 2 shift → shift mengikuti jam absen masuk (CC.pilihShift = aturan yang sama dengan server) */
      var at = s.aturanShift, ps = at && pen && (jenis === 'masuk' || (!jenis && hi.kemarin)) ? CC.pilihShift(at, jamKini) : null, lanjut = ps && !jenis && hst('absen').lanjut === at.hari;
      if (lanjut) { jenis = 'masuk'; hi = null; }
      if (ps && jenis === 'masuk') pen = Object.assign({}, pen, at['s' + ps.shift]);
      var antre = Offline.daftar(), wajib = pen && pen.WajibSelfie;
      var h = hdrM('Absensi Selfie', { back: true, kanan: '<button class="back" data-bantu aria-label="Bantuan">' + ik('tanya') + '</button>' }) + hdrD('Absensi Selfie', 'Selfie langsung dari kamera + validasi lokasi GPS penempatan hari ini.');
      h += '<div class="gk"><div>';
      var tunda = s.bebasAbsen && jenis && !s.terblokir && !(s.pengajuan && !hi) && !hst('absen', { opsional: false }).opsional, cuti = !!s.pengajuan && !hi;   // bebas absen: kamera & GPS hanya bila diminta
      if (!pen) h += '<div class="card">' + kosong('Belum ada penempatan', 'Hubungi HRD agar Anda ditempatkan di proyek atau standby.', 'pin') + '</div>';
      else {
        h += '<div class="card lok"><span class="tile t-blue">' + ik('pin') + '</span><div class="tx" style="min-width:0"><div class="row between nw"><b>' + esc(pen.Lokasi) + '</b><span id="radTag">' + (tunda || cuti ? '' : tag('Mencari GPS…', 'abu')) + '</span></div><div class="row" style="margin-top:6px">' + tag(pen.Status, pen.Status === 'Proyek' ? 'ungu' : 'abu') + '<span class="tag abu" id="shiftTx" style="white-space:normal;text-align:left">' + ik('clock', 'xs') + ' ' + (pen.NamaShift ? pen.NamaShift + ' · ' : '') + pen.JamMasuk + '–' + pen.JamPulang + ' ' + esc(pen.Zona || '') + (pen.LintasHari ? ' (pulang esok hari)' : '') + '</span></div><div class="muted kecil" id="jarakTx" style="margin-top:6px">Radius ' + pen.Radius + ' m dari titik lokasi</div></div></div>';
        if (!tunda && !cuti) h += '<div class="gps mt" id="gpsBar">' + ik('gps', 's') + '<span class="grow">Mengaktifkan GPS…</span></div>';
        h += '<div class="card mt" style="text-align:center">';
        if (jenis && !s.terblokir) h += '<p class="kecil muted" style="margin:0 0 12px">' + (s.libur ? '<b style="color:var(--primary-ink)">' + esc(s.libur) + '</b> · tidak wajib absen<br>' : '') + 'Jam setempat ' + jamKini + ' ' + esc(pen.Zona || '') + '</p>';
        if (hi && hi.kemarin && jenis === 'pulang') h += '<p class="kecil" style="margin:0 0 12px;color:var(--primary-ink)">' + ik('clock', 'xs') + ' Absen pulang untuk shift ' + tglP(hi.Tanggal, 1) + ' (masuk ' + esc(hi.JamMasuk) + ')</p>';
        if (s.terblokir) h += kosong('Akses absensi nonaktif', 'Masa kerja Anda telah berakhir.', 'lock');
        else if (s.pengajuan === 'Off Day' && !hi) h += kosong('Hari ini Off Day', 'Selamat beristirahat. Tidak perlu absen.', 'bulan') + (s.offDay && s.offDay.hariIni ? '<button class="btn o" data-batal-off="' + esc(s.offDay.hariIni.id) + '">Batal off, saya masuk kerja</button>' : '');
        else if (s.pengajuan && !hi) h += kosong('Hari ini: ' + s.pengajuan, 'Pengajuan Anda disetujui. Tidak perlu absen.', 'calendar');
        else if (!jenis) h += '<div class="kosong"><div class="tile t-green">' + ik('check', 'l') + '</div><b>' + (hi.kemarin ? 'Absensi shift ' + tglP(hi.Tanggal, 1) + ' lengkap' : 'Absensi hari ini lengkap') + '</b><span class="kecil">Masuk ' + (hi.JamMasuk || 'belum tercatat') + ' · Pulang ' + hi.JamPulang + '</span></div>' + (ps && hi.kemarin ? '<button class="btn o sm" data-lanjut>Langsung lanjut shift berikutnya</button>' : '');
        else if (tunda) h += '<div class="kam"><div class="lens">' + ik('camera', 'l') + '</div></div><button class="btn o besar" data-absen-opsional>' + ik('camera') + ' Tetap catat absen</button>';
        else if (wajib) h += '<div class="kam"><div class="lens" id="lens">' + ik('camera', 'l') + '</div><button class="flip" id="flip" aria-label="Ganti kamera">' + ik('refresh') + '</button></div><p class="muted" style="margin:0 0 16px">Posisikan wajah Anda di dalam lingkaran dengan pencahayaan yang cukup</p><button class="btn p besar" id="btnAbsen" disabled>' + ik('camera') + ' Absen ' + (jenis === 'masuk' ? 'Masuk' : 'Pulang') + '</button>';
        else h += '<div class="kosong"><div class="tile t-ungu">' + ik('check', 'l') + '</div><b>Penempatan ini tanpa selfie</b><span class="kecil">Kehadiran dicatat langsung (lokasi tetap dicatat bila tersedia).</span></div><button class="btn p besar" id="btnAbsen">' + ik('check') + ' Catat Kehadiran ' + (jenis === 'masuk' ? 'Masuk' : 'Pulang') + '</button>';
        if (ps && jenis === 'masuk' && !tunda && !cuti && !s.terblokir) h += '<button class="lnk" data-ganti-shift style="display:block;margin:14px auto 0;background:none;border:0;color:var(--primary-ink);font-weight:600;min-height:44px;cursor:pointer">Bukan shift ini? Ganti</button>';
        h += '</div>';
      }
      if (pen && s.offDay && !s.offDay.hariIni && !s.terblokir) h += '<div class="card mt row nw" style="gap:12px' + (s.offDay.perlu ? ';background:var(--med-bg)' : '') + '"><span class="tile s t-ungu">' + ik('bulan', 's') + '</span><div class="grow"><b>' + (s.offDay.perlu ? 'Waktunya Off Day' : 'Off Day') + '</b><div class="kecil' + (s.offDay.perlu ? '' : ' muted') + '">' + (s.offDay.perlu ? 'Anda sudah masuk ' + s.offDay.berturut + ' hari berturut-turut. ' : '') + esc(teksOff(s.offDay)) + '</div></div>' + (s.offDay.berikut ? '' : '<button class="btn sm ' + (s.offDay.perlu ? 'p' : 'o') + '" data-off>Ajukan</button>') + '</div>';
      if (antre.length) h += '<div class="card mt row nw" style="gap:12px;background:var(--med-bg);color:var(--med)">' + ik('tak') + '<div class="grow"><b>' + antre.length + ' absen offline menunggu dikirim</b><div class="kecil">Akan dikirim otomatis saat online dan ditinjau HRD.</div></div><button class="btn sm o" data-kirim-offline>Kirim</button></div>';
      h += '</div><div><div class="sec-h"><h2>Riwayat</h2><span class="muted kecil">' + tglHari(s.tanggal) + '</span></div>';
      h += s.riwayat.length ? s.riwayat.map(function (r) { return '<div class="ti" style="cursor:default"><span class="tile s ' + (r.Status === 'Terlambat' ? 't-orange' : 't-green') + '">' + ik('masuk', 's') + '</span><span class="tx"><b>' + (r.Tanggal === s.tanggal ? 'Hari ini' : tglHari(r.Tanggal)) + ' · ' + esc(r.JamMasuk || '--:--') + (r.JamPulang ? '–' + esc(r.JamPulang) : '') + ' ' + esc(r.Zona || 'WIB') + '</b><small>' + esc(r.Lokasi) + (r.Anomali ? ' · ⚠ ' + esc(r.Anomali) : '') + '</small></span>' + tag(r.Status) + '</div>'; }).join('') : '<div class="card">' + kosong('Belum ada riwayat', 'Absen pertama Anda akan muncul di sini.', 'clock') + '</div>';
      h += '</div></div>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-bantu]', function () { Lembar.buka({ judul: 'Cara absen', isi: '<ol style="padding-left:18px;margin:0;display:grid;gap:8px"><li>Izinkan akses <b>kamera</b> dan <b>lokasi</b> saat diminta browser.</li><li>Tunggu sampai badge menunjukkan <b>Dalam radius</b>.</li><li>Posisikan wajah di lingkaran, lalu tekan <b>Absen Masuk</b> / <b>Absen Pulang</b>.</li><li>Di luar radius atau GPS lemah tetap bisa absen, tetapi ditandai untuk ditinjau HRD.</li><li>Tanpa sinyal? Absen disimpan di HP dan dikirim otomatis saat online.</li></ol>' }); });
      ctx.on('click', '[data-lanjut]', function () { hst('absen').lanjut = at.hari; Router.tampilkan(true); });
      ctx.on('click', '[data-off]', function () { formOffDay(s.offDay); });
      ctx.on('click', '[data-batal-off]', function (e, b) { batalOff(b.getAttribute('data-batal-off')); });
      ctx.on('click', '[data-kirim-offline]', function () { Offline.kirimSemua(); });
      ctx.on('click', '[data-absen-opsional]', function () { hst('absen').opsional = true; Router.tampilkan(true); });
      if (!pen || !jenis || s.terblokir || (s.pengajuan && !hi) || tunda) return;
      /* ---------- GPS & kamera hidup ---------- */
      var gps = null, watch = null, stream = null, depan = true;
      var perbarui = function () {
        var bar = ctx.el.querySelector('#gpsBar'), rt = ctx.el.querySelector('#radTag'), jt = ctx.el.querySelector('#jarakTx');
        if (!gps) return;
        var d = jarakM(gps.lat, gps.lng, pen.Lat, pen.Lng), dalam = d <= pen.Radius, baik = gps.akurasi <= s.akurasiMaks;
        rt.innerHTML = dalam ? tag('Dalam radius', 'low') : tag('Di luar radius', 'high');
        jt.textContent = angka(d) + ' meter dari titik lokasi (radius ' + pen.Radius + ' m)';
        bar.className = 'gps mt ' + (baik ? 'ok' : 'bad'); bar.innerHTML = ik('gps', 's') + '<span class="grow">Akurasi GPS ' + (baik ? 'baik' : 'rendah') + ': ±' + Math.round(gps.akurasi) + 'm</span><span class="kecil">' + (baik && dalam ? 'Terverifikasi' : 'Akan ditinjau HRD') + '</span>';
        var b = ctx.el.querySelector('#btnAbsen'); if (b && (!wajib || stream)) b.disabled = false;
      };
      if (navigator.geolocation) watch = navigator.geolocation.watchPosition(function (p) { gps = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy }; perbarui(); }, function (e) {
        var bar = ctx.el.querySelector('#gpsBar'); if (bar) { bar.className = 'gps mt bad'; bar.innerHTML = ik('awas', 's') + '<span class="grow">' + (e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi di pengaturan browser.' : 'GPS tidak tersedia. Pindah ke area terbuka.') + '</span>'; }
        var b = ctx.el.querySelector('#btnAbsen'); if (b && !wajib) b.disabled = false;
      }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
      var bukaKamera = function () {
        if (!wajib) return;
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { ctx.el.querySelector('#lens').innerHTML = '<span class="kecil" style="padding:20px">Browser tidak mendukung kamera. Gunakan Chrome/Safari terbaru (HTTPS).</span>'; return; }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: depan ? 'user' : 'environment', width: { ideal: 720 }, height: { ideal: 720 } }, audio: false }).then(function (st) {
          if (ctx.basi()) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
          stream = st; var v = document.createElement('video'); v.autoplay = true; v.playsInline = true; v.muted = true; v.srcObject = st; if (!depan) v.style.transform = 'none';
          var lens = ctx.el.querySelector('#lens'); lens.innerHTML = ''; lens.appendChild(v); perbarui();
          var b = ctx.el.querySelector('#btnAbsen'); if (b) b.disabled = false;
        }, function () { var lens = ctx.el.querySelector('#lens'); if (lens) lens.innerHTML = '<span class="kecil" style="padding:22px">Izin kamera ditolak. Izinkan kamera untuk situs ini lalu muat ulang.</span>'; });
      };
      ctx.nanti(bukaKamera);
      /* v1.5.12: absen pertama menjelang jam pulang → pastikan dulu masuk atau pulang */
      var pilihan = '';
      var tulisTombol = function () { var t = ctx.el.querySelector('#btnAbsen'); if (t) t.innerHTML = ik(wajib ? 'camera' : 'check') + (wajib ? ' Absen ' : ' Catat Kehadiran ') + (jenis === 'pulang' ? 'Pulang' : 'Masuk') + (at ? ' ' + pen.NamaShift : ''); };
      var tanyaShift = function () {
        var j = function (x) { return x.NamaShift + ' (' + x.JamMasuk + '–' + x.JamPulang + ')'; }, sel = ps.selesai, o = [];
        o.push(['shift' + ps.shift, 'Mulai ' + j(at['s' + ps.shift]), 'p']);
        if (sel) o.push(['lupaMasuk', 'Selesai ' + j(at['s' + sel.shift]) + ', lupa absen masuk', 'o']);
        if (!ps.tanya) o.push(['shift' + (ps.shift === '1' ? '2' : '1'), 'Mulai ' + j(at['s' + (ps.shift === '1' ? '2' : '1')]), 'o']);
        var lb = Lembar.buka({ judul: ps.tanya ? 'Anda mulai atau selesai kerja?' : 'Pilih shift', isi: '<p style="margin:0 0 14px">Sekarang pukul <b>' + jamKini + ' ' + esc(pen.Zona) + '</b>.' + (ps.tanya ? ' Shift terakhir Anda ' + esc(at['s' + at.biasa].NamaShift) + ', dan belum ada absen masuk.' : '') + '</p><div style="display:grid;gap:10px">' +
          o.map(function (x) { return '<button class="btn ' + x[2] + ' besar" style="white-space:normal" data-sh="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div><p class="muted kecil" style="margin:12px 0 0">Lupa absen masuk akan ditinjau HRD.</p>' });
        lb.el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-sh]'); if (!b) return;
          pilihan = b.getAttribute('data-sh'); jenis = pilihan === 'lupaMasuk' ? 'pulang' : 'masuk';
          pen = Object.assign({}, pen, at['s' + (pilihan === 'lupaMasuk' ? sel.shift : pilihan.slice(5))]);
          var sx = ctx.el.querySelector('#shiftTx'); if (sx) sx.innerHTML = ik('clock', 'xs') + ' ' + pen.NamaShift + ' · ' + pen.JamMasuk + '–' + pen.JamPulang + ' ' + esc(pen.Zona || '') + (pen.LintasHari ? ' (pulang esok hari)' : '');
          tulisTombol(); lb.tutup();
        });
      };
      if (ps && jenis === 'masuk') { tulisTombol(); ctx.on('click', '[data-ganti-shift]', tanyaShift); if (ps.tanya) ctx.nanti(tanyaShift); }
      if (lupa && jenis === 'masuk') ctx.nanti(function () {
        var lb = Lembar.buka({ judul: 'Lupa absen masuk?', isi: '<p style="margin:0 0 14px">Sekarang pukul <b>' + jamKini + ' ' + esc(pen.Zona) + '</b>, sudah mendekati atau melewati jam pulang (' + esc(lupa.pulang) + '), tetapi absen masuk Anda belum ada.</p><div style="display:grid;gap:10px">' +
          '<button class="btn p besar" data-lp="lupaMasuk">Ya, saya lupa. Catat absen pulang</button>' + (lupa.shift2 ? '<button class="btn o besar" data-lp="shift2">Saya masuk Shift 2 (' + esc(lupa.shift2) + ')</button>' : '') +
          '<button class="btn o besar" data-lp="masuk">Saya baru mulai bekerja</button></div><p class="muted kecil" style="margin:12px 0 0">Absen yang lupa atau berbeda shift akan ditinjau HRD.</p>' });
        lb.el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-lp]'); if (!b) return;
          pilihan = b.getAttribute('data-lp'); if (pilihan === 'masuk') pilihan = '';
          if (pilihan === 'lupaMasuk') jenis = 'pulang';
          var t = ctx.el.querySelector('#btnAbsen'); if (t) t.innerHTML = ik(wajib ? 'camera' : 'check') + (wajib ? ' Absen ' : ' Catat Kehadiran ') + (jenis === 'pulang' ? 'Pulang' : 'Masuk' + (pilihan === 'shift2' ? ' Shift 2' : ''));
          lb.tutup();
        });
      });
      ctx.bersih(function () { if (watch != null) navigator.geolocation.clearWatch(watch); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); });
      ctx.on('click', '#flip', function () { depan = !depan; bukaKamera(); });
      ctx.on('click', '#btnAbsen', function (e, b) {
        var foto = '';
        if (wajib) {
          var v = ctx.el.querySelector('#lens video'); if (!v || !v.videoWidth) return toast('Kamera belum siap.', 'err');
          var c = document.createElement('canvas'), sisi = Math.min(v.videoWidth, v.videoHeight), uk = 480; c.width = uk; c.height = uk;
          var g = c.getContext('2d'); if (depan) { g.translate(uk, 0); g.scale(-1, 1); }
          g.drawImage(v, (v.videoWidth - sisi) / 2, (v.videoHeight - sisi) / 2, sisi, sisi, 0, 0, uk, uk); foto = c.toDataURL('image/jpeg', 0.72);
          var img = document.createElement('img'); img.src = foto; img.className = 'foto'; ctx.el.querySelector('#lens').innerHTML = ''; ctx.el.querySelector('#lens').appendChild(img);
          if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null;
        }
        var data = { jenis: jenis, pilihan: pilihan, lat: gps ? gps.lat : '', lng: gps ? gps.lng : '', akurasi: gps ? gps.akurasi : '', foto: foto, waktuPerangkat: Date.now() };
        b.classList.add('sibuk');
        T('absen.kirim', data, { sesudah: [['absen.status', {}], ['dash.data', {}]] }).then(function (r) {
          hst('absen').lanjut = ''; toast((jenis === 'masuk' ? 'Absen masuk ' : 'Absen pulang ') + r.jam + ' ' + (r.zona || '') + ' tercatat' + (r.anomali ? ' — ditandai untuk ditinjau' : ''), r.anomali ? '' : 'ok');
          Router.tampilkan(true);
        }, function (er) {
          b.classList.remove('sibuk');
          if (er.code === 'JARINGAN') {
            konfirmasi('Tidak ada koneksi', 'Simpan absen ini di perangkat dan kirim otomatis saat online? Jam perangkat dipakai dan absen akan ditinjau HRD.', 'Simpan offline').then(function (ya) {
              if (ya && Offline.simpan(Object.assign(data, { offline: true }))) { toast('Absen disimpan offline', 'ok'); Router.tampilkan(true); } else bukaKamera();
            });
          } else { gagal(er); bukaKamera(); }
        });
      });
    });
  }
});

/* ============================ TUGAS & PENGAJUAN ============================ */
var INFO_JENIS = {
  'Cuti Standby': 'Dibayar gaji sesuai status penempatan dan tetap mendapat uang makan sesuai lokasi.',
  'Cuti Pulang': 'Dibayar gaji sesuai status penempatan, tanpa uang makan.',
  'Cuti Tahunan': 'Memotong kuota cuti tahunan. Dibayar gaji sesuai status penempatan, tanpa uang makan.',
  Sakit: 'Lebih dari 1 hari wajib melampirkan surat dokter. Tanpa uang makan.',
  Izin: 'Dibayar gaji sesuai status penempatan, tanpa uang makan.',
  FPD: 'Formulir Perjalanan Dinas: dibayar gaji proyek + uang makan proyek di lokasi tujuan.',
  Lembur: 'Jam lembur dibayar per jam (gaji bulanan ÷ 173 × faktor lembur).'
};
/* ---------- v1.5.13: Off Day (1 hari dalam setiap N hari, diajukan sendiri) ---------- */
function teksOff(o) {
  if (o.hariIni) return 'Hari ini Anda off. Berikutnya ' + (o.berikut ? tglHari(o.berikut.tanggal) : 'bisa mulai ' + tglHari(o.bolehMulai)) + '.';
  if (o.berikut) return 'Off Day berikutnya ' + tglHari(o.berikut.tanggal) + (o.berikut.status === 'Disetujui' ? '.' : ' (' + o.berikut.status + ').');
  return (o.terakhir ? 'Terakhir off ' + tglP(o.terakhir, 1) + '. ' : '') + 'Bisa diambil mulai ' + tglHari(o.bolehMulai) + '.';
}
function formOffDay(o) {
  if (!o) return Q('pengajuan.list', {}).then(function (d) { if (d.offDay) formOffDay(d.offDay); else toast('Lokasi Anda tidak memakai Off Day', 'err'); }, gagal);
  Form.buka({ judul: 'Ajukan Off Day', nilai: { Tanggal: o.bolehMulai }, label: 'Ajukan Off Day', fields: [
    { k: 'Tanggal', label: 'Tanggal off (1 hari)', type: 'date', wajib: true, penuh: true }, { k: 'Catatan', label: 'Catatan (boleh kosong)', type: 'textarea' }
  ], catatan: '<div class="card" style="margin-top:12px;background:var(--bg);box-shadow:none"><div class="kv"><span class="k">Jatah</span><span class="v">1 hari tiap ' + o.tiap + ' hari</span></div><div class="kv"><span class="k">Terakhir off</span><span class="v">' + (o.terakhir ? tglP(o.terakhir, 1) : 'Belum ada') + '</span></div><div class="kv"><span class="k">Paling cepat</span><span class="v">' + tglP(o.bolehMulai, 1) + '</span></div><div class="kv"><span class="k">Gaji</span><span class="v">Tetap dibayar</span></div><div class="kv"><span class="k">Uang makan</span><span class="v">' + (o.um ? 'Tetap dibayar bila berhak' : 'Tidak dibayar') + '</span></div></div><p class="muted kecil" style="margin:10px 0 0">' + (o.langsung ? 'Langsung berlaku tanpa persetujuan; HRD mendapat pemberitahuan. Pengajuan susulan (maks. 3 hari ke belakang) menunggu HRD.' : 'Berlaku setelah disetujui HRD.') + '</p>',
    simpan: function (d) { return T('pengajuan.offday', d); },
    setelah: function (r) { toast('Off Day ' + tglP(r.TanggalMulai, 1) + ' · ' + r.Status, 'ok'); Router.muatUlang(); } });
}
function batalOff(id) { return konfirmasi('Batalkan Off Day?', 'Hari itu kembali menjadi hari kerja dan Anda wajib absen.', 'Batalkan', 'bahaya').then(function (y) { if (y) return T('pengajuan.batal', { id: id }).then(function () { toast('Off Day dibatalkan'); Router.muatUlang(); }, gagal); }); }
function formPengajuan(jenis) {
  var lembur = jenis === 'Lembur', hari = tglISO();
  if (jenis === 'Cuti') jenis = 'Cuti Tahunan';
  var buka = function (lokasi) {
    var fields = [
      { k: 'Jenis', label: 'Jenis pengajuan', type: 'select', wajib: true, kosong: false, opsi: lembur ? ['Lembur'] : ['Cuti Standby', 'Cuti Pulang', 'Cuti Tahunan', 'Sakit', 'Izin', 'FPD'], def: jenis },
      { k: 'Prioritas', label: 'Prioritas', type: 'select', kosong: false, opsi: ['Sedang', 'Mendesak', 'Rendah'] },
      { k: 'TanggalMulai', label: lembur ? 'Tanggal lembur' : 'Tanggal mulai', type: 'date', wajib: true, def: hari },
      lembur ? { k: 'Durasi', label: 'Durasi (jam)', type: 'number', min: 0.5, max: 12, step: 0.5, wajib: true } : { k: 'TanggalSelesai', label: 'Tanggal selesai', type: 'date', def: hari }
    ];
    if (!lembur) fields.push({ k: 'LokasiID', label: 'Lokasi tujuan (FPD)', type: 'select', penuh: true, opsi: (lokasi || []).filter(function (l) { return l.Aktif; }).map(function (l) { return { v: l.id, l: l.Nama }; }), kosong: '— Lokasi penempatan saat ini —' });
    fields.push({ k: 'Alasan', label: lembur ? 'Pekerjaan yang dilemburkan' : 'Alasan / keperluan', type: 'textarea', wajib: true });
    if (!lembur) fields.push({ k: 'lampiran', label: 'Lampiran (surat dokter / surat tugas)', type: 'file', accept: 'image/*,application/pdf', penuh: true, bantuan: 'Foto atau PDF, maks. 2 MB. Wajib untuk sakit lebih dari 1 hari.' });
    Form.buka({
      judul: lembur ? 'Ajukan Lembur' : 'Ajukan Cuti / Sakit / Izin / FPD', fields: fields, nilai: { Jenis: jenis }, label: 'Kirim Pengajuan',
      catatan: '<p class="muted kecil" id="infoJenis" style="margin:10px 0 0"></p><p class="muted kecil" id="infoCuti" style="margin:4px 0 0"></p>',
      simpan: function (d) { if (d.Jenis !== 'FPD') delete d.LokasiID; return T('pengajuan.ajukan', d); },
      setelah: function (r) { toast('Pengajuan ' + r.Jenis + ' terkirim · ' + r.Status, 'ok'); Router.ke('tugas'); Router.muatUlang(); },
      tambahan: function (el) {
        var sel = el.querySelector('[name=Jenis]'), fl = el.querySelector('.fld[data-k=LokasiID]');
        var ubah = function () { el.querySelector('#infoJenis').textContent = INFO_JENIS[sel.value] || ''; if (fl) fl.style.display = sel.value === 'FPD' ? '' : 'none'; };
        sel.addEventListener('change', ubah); ubah();
        Q('pengajuan.list', {}).then(function (x) { if (x.sisaCuti && !lembur) el.querySelector('#infoCuti').textContent = 'Sisa cuti tahunan: ' + x.sisaCuti.sisa + ' dari ' + x.sisaCuti.kuota + ' hari.'; }).catch(function () { });
      }
    });
  };
  if (lembur) buka([]); else Q('lokasi.list', {}).then(function (x) { buka(x.lokasi); }, function () { buka([]); });
}
function detailPengajuan(r) {
  var h = '<div class="row" style="margin-bottom:10px">' + tag(r.Status) + tag(r.Prioritas) + '</div>' +
    '<div class="kv"><span class="k">Pemohon</span><span class="v">' + esc(r.Nama) + '</span></div><div class="kv"><span class="k">Jenis</span><span class="v">' + esc(r.Jenis) + '</span></div>' +
    '<div class="kv"><span class="k">Tanggal</span><span class="v">' + tglP(r.TanggalMulai) + (r.TanggalSelesai !== r.TanggalMulai ? ' – ' + tglP(r.TanggalSelesai) : '') + '</span></div>' +
    (r.LokasiTujuan ? '<div class="kv"><span class="k">Lokasi tujuan</span><span class="v">' + esc(r.LokasiTujuan) + '</span></div>' : '') +
    '<div class="kv"><span class="k">Durasi</span><span class="v">' + r.Durasi + ' ' + r.satuan + '</span></div>' +
    '<div class="kv"><span class="k">Alasan</span><span class="v" style="white-space:normal;text-align:right;font-weight:500">' + esc(r.Alasan) + '</span></div>' +
    (r.ApproverAtasan ? '<div class="kv"><span class="k">Atasan</span><span class="v kecil">' + esc(r.ApproverAtasan) + '</span></div>' : '') + (r.ApproverHRD ? '<div class="kv"><span class="k">HRD</span><span class="v kecil">' + esc(r.ApproverHRD) + '</span></div>' : '') +
    (r.Catatan ? '<div class="kv"><span class="k">Catatan</span><span class="v kecil" style="white-space:normal">' + esc(r.Catatan) + '</span></div>' : '') +
    (r.punyaLampiran ? '<button class="btn o sm mt" data-lamp>' + ik('file', 's') + ' Lihat lampiran</button><div id="lampIsi" class="mt"></div>' : '');
  var tombol = [];
  if (r.bolehPutuskan) { tombol.push({ label: ik('x', 's') + ' Tolak', kelas: 'bahaya', aksi: function () { return mintaTeks('Alasan penolakan', 'Catatan untuk pemohon', true).then(function (c) { if (c === null) return false; return T('pengajuan.putuskan', { id: r.id, keputusan: 'tolak', catatan: c }).then(function () { toast('Pengajuan ditolak'); Router.muatUlang(); }); }); } }); tombol.push({ label: ik('ok', 's') + ' Setujui', kelas: 'p', aksi: function () { return T('pengajuan.putuskan', { id: r.id, keputusan: 'setuju' }).then(function (x) { toast('Disetujui · ' + x.Status, 'ok'); Router.muatUlang(); }); } }); }
  else if (r.bolehBatal) tombol.push({ label: 'Batalkan pengajuan', kelas: 'bahaya', aksi: function () { return T('pengajuan.batal', { id: r.id }).then(function () { toast('Pengajuan dibatalkan'); Router.muatUlang(); }); } });
  var l = Lembar.buka({ judul: r.Jenis + (r.milikSendiri ? '' : ' — ' + r.Nama), isi: h, tombol: tombol });
  l.el.addEventListener('click', function (e) { if (!e.target.closest('[data-lamp]')) return; T('pengajuan.lampiran', { id: r.id }, { diam: true }).then(function (x) { $('#lampIsi', l.el).innerHTML = /^data:application\/pdf/.test(x.data) ? '<a class="btn o sm" download="lampiran.pdf" href="' + x.data + '">Unduh PDF</a>' : '<img src="' + x.data + '" alt="Lampiran" style="max-width:100%;border-radius:14px">'; }, gagal); });
}
Router.daftar('tugas', {
  judul: 'Tugas & Pengajuan', kerangka: 'tabel',
  muat: function () { return [['pengajuan.list', {}]]; },
  render: function (ctx) {
    var st = hst('tugas', { f: '', q: '' });
    return Q('pengajuan.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var hari = d.hariIni, rows = d.rows;
      if (!st.f) st.f = d.jumlahPersetujuan ? 'persetujuan' : 'semua';
      var filter = { semua: function () { return true; }, persetujuan: function (r) { return r.bolehPutuskan; }, hari: function (r) { return r.TanggalMulai <= hari && r.TanggalSelesai >= hari; }, mendatang: function (r) { return r.TanggalMulai > hari; }, selesai: function (r) { return !/^Menunggu/.test(r.Status); } };
      var chip = [['semua', 'Semua'], ['persetujuan', 'Perlu Persetujuan'], ['hari', 'Hari Ini'], ['mendatang', 'Mendatang'], ['selesai', 'Selesai']].filter(function (c) { return c[0] !== 'persetujuan' || d.jumlahPersetujuan || Sesi.peran() !== 'karyawan'; });
      var tombol = '<button class="btn p" data-aj="Cuti">' + ik('plus', 's') + ' Ajukan Cuti/Izin</button><button class="btn o" data-aj="Lembur">' + ik('clock', 's') + ' Lembur</button>';
      var h = hdrM('Tugas & Pengajuan', { kanan: '<button class="btn ik o" data-aj="Cuti" aria-label="Ajukan">' + ik('plus') + '</button>' }) + hdrD('Tugas & Pengajuan', 'Cuti, izin, sakit, dinas luar, lembur, dan persetujuan berjenjang.', tombol);
      h += '<label class="search">' + ik('search', 's') + '<input type="search" id="qT" placeholder="Cari pengajuan atau nama…" value="' + esc(st.q) + '"><button aria-label="Filter">' + ik('filter', 's') + '</button></label>';
      h += '<div class="chips mt">' + chip.map(function (c) { var n = rows.filter(filter[c[0]]).length; return '<button class="chip' + (st.f === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + c[1] + (n ? '<span class="n">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>';
      if (d.sisaCuti) h += '<div class="card mt row nw" style="gap:12px"><span class="tile s t-green">' + ik('koper', 's') + '</span><div class="grow"><b>Sisa cuti ' + d.sisaCuti.sisa + ' hari</b><div class="muted kecil">Terpakai/diajukan ' + d.sisaCuti.terpakai + ' dari ' + d.sisaCuti.kuota + ' hari tahun ini</div></div><div style="width:90px" class="bar-p"><i style="width:' + Math.round(d.sisaCuti.sisa / Math.max(1, d.sisaCuti.kuota) * 100) + '%;background:var(--c2)"></i></div></div>';
      if (d.offDay) h += '<div class="card mt row nw" style="gap:12px' + (d.offDay.perlu ? ';background:var(--med-bg)' : '') + '"><span class="tile s t-ungu">' + ik('bulan', 's') + '</span><div class="grow"><b>Off Day: 1 hari tiap ' + d.offDay.tiap + ' hari</b><div class="muted kecil">' + (d.offDay.perlu ? 'Sudah masuk ' + d.offDay.berturut + ' hari berturut-turut. ' : '') + esc(teksOff(d.offDay)) + '</div></div><button class="btn sm p" data-off>Ajukan</button></div>';
      h += '<div id="daftarT" class="mt"></div>';
      ctx.el.innerHTML = h;
      var gambar = function () {
        var q = st.q.toLowerCase(), r = rows.filter(filter[st.f] || filter.semua).filter(function (x) { return !q || (x.Nama + ' ' + x.Jenis + ' ' + x.Alasan).toLowerCase().indexOf(q) > -1; });
        ctx.el.querySelector('#daftarT').innerHTML = r.length ? r.map(function (x, i) {
          var rentang = tglP(x.TanggalMulai, 1) + (x.TanggalSelesai !== x.TanggalMulai ? ' – ' + tglP(x.TanggalSelesai, 1) : '') + ' · ' + x.Durasi + ' ' + x.satuan;
          return '<div class="ti" data-i="' + rows.indexOf(x) + '"><span class="ck' + (x.Status === 'Disetujui' ? ' on' : '') + '">' + (x.Status === 'Disetujui' ? ik('ok', 'xs') : '') + '</span><span class="tx"><b>' + (x.bolehPutuskan ? 'Persetujuan ' : '') + esc(x.Jenis) + (x.milikSendiri ? '' : ' — ' + esc(x.Nama)) + '</b><small>' + esc(rentang) + ' · ' + esc(x.Status) + '</small></span>' + tag(x.Prioritas) + '</div>';
        }).join('') : '<div class="card">' + kosong('Tidak ada pengajuan', st.f === 'persetujuan' ? 'Tidak ada yang menunggu persetujuan Anda.' : 'Ajukan cuti, izin, atau lembur dengan tombol +.', 'check') + '</div>';
      };
      gambar();
      ctx.on('click', '[data-f]', function (e, b) { st.f = b.getAttribute('data-f'); $$('[data-f]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); }); gambar(); });
      ctx.on('input', '#qT', debounce(function (e, i) { st.q = ctx.el.querySelector('#qT').value; gambar(); }, 120));
      ctx.on('click', '[data-i]', function (e, b) { detailPengajuan(rows[+b.getAttribute('data-i')]); });
      ctx.on('click', '[data-off]', function () { formOffDay(d.offDay); });
      ctx.on('click', '[data-aj]', function (e, b) { formPengajuan(b.getAttribute('data-aj')); });
    });
  }
});

/* ============================ KALENDER ============================ */
function formJadwal(tgl) {
  Q('lokasi.list', {}).then(function (lk) {
    Form.buka({
      judul: 'Tambah Jadwal', fields: [
        { k: 'Judul', label: 'Judul', wajib: true, penuh: true, ph: 'mis. Safety briefing' },
        { k: 'Jenis', label: 'Jenis', type: 'select', kosong: false, opsi: ['Agenda', 'Proyek', 'Standby', 'Lembur', 'Cuti'] },
        { k: 'Tanggal', label: 'Tanggal', type: 'date', wajib: true, def: tgl || tglISO() },
        { k: 'JamMulai', label: 'Jam mulai', type: 'time', def: '09:00' }, { k: 'JamSelesai', label: 'Jam selesai', type: 'time' },
        { k: 'LokasiID', label: 'Lokasi', type: 'select', opsi: lk.lokasi.map(function (l) { return { v: l.id, l: l.Nama }; }), kosong: '— Tanpa lokasi —' },
        { k: 'Catatan', label: 'Catatan', type: 'textarea' }
      ], simpan: function (d) { return T('jadwal.simpan', d); }, setelah: function () { toast('Jadwal ditambahkan', 'ok'); if (Router.urai().id === 'kalender') Router.muatUlang(); else Router.ke('kalender'); }
    });
  }, gagal);
}
Router.daftar('kalender', {
  judul: 'Kalender Kerja',
  muat: function () { var s = hst('kalender', { ym: periodeIni(), tgl: tglISO(), mode: 'minggu', saya: Sesi.peran() === 'karyawan' }); return [['kalender.bulan', { periode: s.ym, saya: s.saya }]]; },
  render: function (ctx) {
    var st = hst('kalender', { ym: periodeIni(), tgl: tglISO(), mode: 'minggu', saya: Sesi.peran() === 'karyawan' });
    return Q('kalender.bulan', { periode: st.ym, saya: st.saya }).then(function (d) {
      if (ctx.basi()) return;
      if (st.tgl.slice(0, 7) !== st.ym) st.tgl = st.ym + '-01';
      var evPada = function (t) { return d.events.filter(function (e) { return e.mulai <= t && e.selesai >= t; }); };
      var hk = d.hariKerja.split(',').map(Number), libur = d.libur;
      var bisaTambah = Sesi.peran() === 'admin' || Sesi.peran() === 'atasan';
      var h = hdrM('Kalender Kerja', { kanan: bisaTambah ? '<button class="btn ik o" data-tambah aria-label="Tambah jadwal">' + ik('plus') + '</button>' : '' }) + hdrD('Kalender Kerja', 'Jadwal proyek, standby, cuti, dan lembur dalam satu tampilan.', bisaTambah ? '<button class="btn p" data-tambah>' + ik('plus', 's') + ' Tambah Jadwal</button>' : '');
      h += '<div class="kal-h"><button class="btn ik sm o" data-per="-1" aria-label="Bulan sebelumnya">' + ik('kiri', 's') + '</button><b>' + namaPeriode(st.ym) + '</b><button class="btn ik sm o" data-per="1" aria-label="Bulan berikutnya">' + ik('kanan', 's') + '</button></div>';
      h += '<div class="row between" style="margin-bottom:12px"><div class="seg" style="flex:0 0 auto"><button data-m="minggu" class="' + (st.mode === 'minggu' ? 'on' : '') + '">Minggu</button><button data-m="bulan" class="' + (st.mode === 'bulan' ? 'on' : '') + '">Bulan</button></div>' +
        (Sesi.peran() !== 'karyawan' ? '<div class="chips"><button class="chip' + (!st.saya ? ' on' : '') + '" data-s="0">Tim</button><button class="chip' + (st.saya ? ' on' : '') + '" data-s="1">Saya</button></div>' : '') + '</div>';
      var hari = tglISO();
      if (st.mode === 'minggu') {
        var t0 = keTgl(st.tgl), senin = new Date(t0); senin.setDate(t0.getDate() - ((t0.getDay() + 6) % 7));
        h += '<div class="strip">'; for (var i = 0; i < 7; i++) { var dd = new Date(senin); dd.setDate(senin.getDate() + i); var t = tglISO(dd); h += '<button data-t="' + t + '" class="' + (t === st.tgl ? 'on ' : '') + (hk.indexOf(dd.getDay()) < 0 || libur.indexOf(t) > -1 ? 'libur' : '') + '"><small>' + HARI[dd.getDay()].slice(0, 3) + '</small><b>' + dd.getDate() + '</b>' + (evPada(t).length ? '<i class="titik"></i>' : '<i></i>') + '</button>'; } h += '</div>';
      } else {
        var awal = keTgl(st.ym + '-01'), mulai = new Date(awal); mulai.setDate(1 - ((awal.getDay() + 6) % 7));
        h += '<div class="card" style="padding:12px"><div class="bulan">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="hd">' + x + '</div>'; }).join('');
        for (var j = 0; j < 42; j++) { var d2 = new Date(mulai); d2.setDate(mulai.getDate() + j); var t2 = tglISO(d2), ev = evPada(t2).sort(function (a, b) { return (b.jenis === 'libur') - (a.jenis === 'libur'); }), jenis = {}; ev.forEach(function (e) { jenis[e.jenis] = 1; }); h += '<button data-t="' + t2 + '" class="' + (t2.slice(0, 7) !== st.ym ? 'luar ' : '') + (t2 === st.tgl ? 'on' : '') + '"><b' + (t2 === hari ? ' class="ungu-t"' : '') + '>' + d2.getDate() + '</b>' + Object.keys(jenis).slice(0, 3).map(function (k) { return '<i class="bar ev-' + k + '"></i>'; }).join('') + '</button>'; }
        h += '</div></div>';
      }
      var ev = evPada(st.tgl).sort(function (a, b) { return (b.jenis === 'libur') - (a.jenis === 'libur') || String(a.jam).localeCompare(String(b.jam)); });
      h += '<div class="sec-h"><h2>' + tglHari(st.tgl) + '</h2><span class="muted kecil">' + ev.length + ' jadwal</span></div>';
      h += ev.length ? ev.map(function (e) { return '<div class="ev"><div class="jam">' + esc(String(e.jam).slice(0, 5) || '—') + '</div><div class="blk ev-' + esc(e.jenis) + '"><div class="row between nw"><b>' + esc(e.judul) + '</b>' + (e.bisaHapus ? '<button class="btn ik sm" style="background:transparent" data-hapus="' + e.id + '" aria-label="Hapus">' + ik('hapus', 's') + '</button>' : '') + '</div><small>' + esc(e.jam) + (e.lokasi ? ' · ' + esc(e.lokasi) : '') + (e.orang ? ' · ' + esc(e.orang) : '') + '</small></div></div>'; }).join('') : '<div class="card">' + kosong('Tidak ada jadwal', 'Hari ' + (hk.indexOf(keTgl(st.tgl).getDay()) < 0 ? 'libur.' : 'ini kosong.'), 'calendar') + '</div>';
      if (bisaTambah) h += '<button class="btn p besar mt2 hanya-m" data-tambah>' + ik('plus') + ' Tambah Jadwal</button>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-t]', function (e, b) { st.tgl = b.getAttribute('data-t'); if (st.tgl.slice(0, 7) !== st.ym) st.ym = st.tgl.slice(0, 7); Router.tampilkan(true); });
      ctx.on('click', '[data-per]', function (e, b) { st.ym = geserPeriode(st.ym, +b.getAttribute('data-per')); st.tgl = st.ym + '-01'; Router.tampilkan(); });
      ctx.on('click', '[data-m]', function (e, b) { st.mode = b.getAttribute('data-m'); Router.tampilkan(true); });
      ctx.on('click', '[data-s]', function (e, b) { st.saya = b.getAttribute('data-s') === '1'; Router.tampilkan(); });
      ctx.on('click', '[data-tambah]', function () { formJadwal(st.tgl); });
      ctx.on('click', '[data-hapus]', function (e, b) { konfirmasi('Hapus jadwal?', 'Jadwal ini akan dihapus dari kalender.', 'Hapus', 'bahaya').then(function (y) { if (y) T('jadwal.hapus', { id: b.getAttribute('data-hapus') }).then(function () { toast('Jadwal dihapus'); Router.muatUlang(); }, gagal); }); });
    });
  }
});

/* ============================ PROFIL ============================ */
Router.daftar('profil', {
  judul: 'Profil',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var me = Sesi.boot.me, k = Sesi.boot.karyawan, p = d.pribadi || {}, tema = document.documentElement.getAttribute('data-tema');
      var h = hdrM('Profil') + hdrD('Profil & Pengaturan', '');
      h += '<div class="gk"><div><div class="prof"><div class="row nw"><span class="av">' + esc(inisial(me.nama)) + '</span><div class="grow"><b>' + esc(me.nama) + '</b><small>' + esc(me.email || me.peranLabel) + '</small><div style="margin-top:6px">' + tag(me.peranLabel, 'ungu') + '</div></div></div>' +
        '<div class="st3"><div><b>' + (p.hadirBulanIni != null ? p.hadirBulanIni : '-') + '</b><br><small>Hari Kerja</small></div><div><b>' + (p.sisaCuti != null ? p.sisaCuti : '-') + '</b><br><small>Cuti Sisa</small></div><div><b>' + (p.streak != null ? p.streak : '-') + '</b><br><small>Streak Absen</small></div></div></div>';
      h += '<div class="menu mt">' + (k ? '<button data-a="data">' + ik('user') + 'Data Saya<span class="v">' + ik('kanan', 's') + '</span></button>' : '') +
        (Sesi.punya('tugas') ? '<a href="#/tugas">' + ik('bell') + 'Notifikasi' + (Sesi.boot.badge.tugas ? '<span class="v"><span class="bdg">' + Sesi.boot.badge.tugas + '</span></span>' : '<span class="v">' + ik('kanan', 's') + '</span>') + '</a>' : '') +
        '<button data-a="tema">' + ik('bulan') + 'Tampilan<span class="v">' + (tema === 'gelap' ? 'Dark' : 'Light') + ik('kanan', 's') + '</span></button>' +
        '<button data-a="sandi">' + ik('lock') + 'Ganti Kata Sandi<span class="v">' + ik('kanan', 's') + '</span></button>' +
        '<button data-a="pasang">' + ik('install') + 'Pasang di HP<span class="v">' + ik('kanan', 's') + '</span></button>' +
        '<button data-a="bantuan">' + ik('tanya') + 'Bantuan<span class="v">' + ik('kanan', 's') + '</span></button>' +
        (Sesi.punya('pengaturan') ? '<a href="#/pengaturan">' + ik('gear') + 'Pengaturan<span class="v">' + ik('kanan', 's') + '</span></a>' : '') +
        (DEMO ? '<button data-a="reset">' + ik('refresh') + 'Reset data demo<span class="v">' + ik('kanan', 's') + '</span></button>' : '') +
        '<button data-a="keluar" class="merah">' + ik('keluar') + 'Logout</button></div></div>';
      h += '<div class="hanya-m"><div class="sec-h"><h2>Semua Menu</h2></div><div class="menu">' + Sesi.boot.menu.filter(function (m) { return m.id !== 'profil'; }).map(function (m) { return '<a href="#/' + m.id + '">' + ik(m.ikon) + esc(m.label) + '<span class="v">' + ik('kanan', 's') + '</span></a>'; }).join('') + '</div></div>';
      h += '<div class="hanya-d"><div class="card"><div class="card-h"><h2>Tentang</h2></div><div class="kv"><span class="k">Versi aplikasi</span><span class="v">' + VERSI_APP + '</span></div><div class="kv"><span class="k">Server</span><span class="v">' + (DEMO ? 'Mode demo' : 'v' + esc(API.versiServer || '-') + ' · ' + API.lastMs + ' ms') + '</span></div><div class="kv"><span class="k">Perusahaan</span><span class="v">' + esc(Sesi.boot.setelan.NAMA_PERUSAHAAN) + '</span></div></div></div>';
      h += '</div><p class="muted kecil" style="text-align:center;margin-top:20px">PT. Mega Corindo Asia · HRIS v' + VERSI_APP + (DEMO ? ' · mode demo' : '') + '</p>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-a]', function (e, b) {
        var a = b.getAttribute('data-a');
        if (a === 'tema') { Shell.tema(tema === 'gelap' ? 'terang' : 'gelap'); Router.tampilkan(true); }
        else if (a === 'keluar') konfirmasi('Keluar?', 'Anda perlu masuk kembali untuk memakai aplikasi.', 'Keluar', 'bahaya').then(function (y) { if (y) Sesi.keluar(); });
        else if (a === 'pasang') pasangAplikasi();
        else if (a === 'reset') konfirmasi('Reset data demo?', 'Semua perubahan di mode demo dihapus dan data contoh dibuat ulang.', 'Reset', 'bahaya').then(function (y) { if (y) { Demo.reset(); Sesi.keluar(); } });
        else if (a === 'bantuan') Lembar.buka({ judul: 'Bantuan', isi: '<p><b>Absen gagal?</b> Pastikan izin kamera & lokasi aktif, dan buka lewat HTTPS.</p><p><b>Slip gaji belum muncul?</b> Slip tampil setelah HRD mengunci payroll periode tersebut.</p><p><b>Lupa kata sandi?</b> Minta Admin HRD melakukan reset dari menu Pengaturan → Akun Pengguna.</p><p><b>Data tidak berubah?</b> Tarik ulang halaman atau tekan Ctrl+Shift+R.</p>' });
        else if (a === 'sandi') Form.buka({ judul: 'Ganti Kata Sandi', fields: [{ k: 'lama', label: 'Sandi lama', type: 'password', wajib: true, penuh: true }, { k: 'baru', label: 'Sandi baru', type: 'password', wajib: true, penuh: true, bantuan: 'Minimal 8 karakter, huruf dan angka.' }], simpan: function (d) { return T('auth.gantiSandi', d); }, setelah: function () { toast('Kata sandi diperbarui', 'ok'); } });
        else if (a === 'data') Q('karyawan.detail', {}).then(function (x) { Lembar.buka({ judul: 'Data Saya', isi: [['NIK', x.NIK], ['Jabatan', x.Jabatan], ['Divisi', x.Divisi], ['Atasan', x.Atasan || '-'], ['Status kerja', x.StatusKerja], ['Tanggal masuk', tglP(x.TanggalMasuk)], ['Penempatan', x.penempatan ? x.penempatan.Lokasi + ' (' + x.penempatan.Status + ')' : '-'], ['Kontrak berakhir', x.kontrak ? (x.kontrak.TanggalAkhir ? tglP(x.kontrak.TanggalAkhir) : 'Tetap') : '-'], ['Email', x.Email], ['No. HP', x.NoHP]].map(function (r) { return '<div class="kv"><span class="k">' + r[0] + '</span><span class="v">' + esc(r[1] || '-') + '</span></div>'; }).join('') + (x.kontrak && x.kontrak.FileID ? '<button class="btn o sm mt" data-kt="' + x.kontrak.id + '">' + ik('pdf', 's') + ' Unduh kontrak</button>' : '') }).el.addEventListener('click', function (ev) { var bt = ev.target.closest('[data-kt]'); if (bt) unduhDok('kontrak', bt.getAttribute('data-kt'), bt); }); }, gagal);
      });
    });
  }
});

/* ============================ SLIP GAJI ============================ */
function kartuSlip(s, admin) {
  var r = s.rincian || {}, lok = r.lokasi || [], tg = r.tarifGaji || {}, pb = s.Pembagi || 30;
  var h = '<div class="row nw" style="gap:14px"><span class="av s" style="width:56px;height:56px;font-size:18px">' + esc(inisial(s.Nama)) + '</span><div class="grow"><b style="font-size:17px">' + esc(s.Nama) + ' - ' + esc(s.Jabatan) + '</b><div class="muted kecil">Periode ' + namaPeriode(s.PeriodeID) + (s.Revisi ? ' · Revisi ' + s.Revisi : '')+ '</div></div>' + tag(s.status || (s.FileID ? 'Terkunci' : 'Validasi')) + '</div><div style="border-top:1px solid var(--border);margin:14px 0 4px"></div>';
  var kv = function (k, sub, v, kelas, tg2) { return '<div class="kv"><span class="k">' + k + (tg2 ? ' ' + tg2 : '') + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="v ' + (kelas || '') + '">' + v + '</span></div>'; };
  var sg = r.segmen || {}, ketG = function (seg, hari, tarif) { return seg && seg.length > 1 ? seg.map(function (x) { return x[1] + ' hari × ' + rp(x[0]) + ' ÷ ' + pb; }).join(' + ') : hari + ' hari × ' + rp(tarif) + ' ÷ ' + pb; };
  if (s.HariProyek && s.GajiProyek) h += kv('Gaji Proyek', ketG(sg.proyek, s.HariProyek, tg.proyek), rp(s.GajiProyek), '', tag('Proyek', 'ungu'));
  if (s.HariStandby && s.GajiStandby) h += kv('Gaji Standby', ketG(sg.standby, s.HariStandby, tg.standby), rp(s.GajiStandby), '', tag('Standby', 'abu'));
  if (!s.HariProyek && !s.HariStandby && s.GajiPokok) h += kv('Gaji', '', rp(s.GajiPokok));
  (r.tunjangan || []).forEach(function (t) { if (!t.total) return; h += kv(esc(t.nama), t.prorata ? t.prorata.hari + ' dari ' + t.prorata.pembagi + ' hari × ' + rp(t.nominal) : t.basis === 'Bulanan' || t.basis === 'Sekali' ? t.basis : t.qty + ' hari × ' + rp(t.nominal), rp(t.total)); });
  lok.forEach(function (l) { if (!l.total) return; h += kv('Uang Makan ' + l.status, esc(l.lokasi) + ' · ' + l.hari + ' hari × ' + (l.tarif === 'campuran' ? 'tarif campuran' : rp(l.tarif)) + (l.khusus ? ' (tarif khusus)' : ''), rp(l.total)); });
  if (s.Lembur) h += kv('Upah Lembur', s.JamLembur + ' jam', rp(s.Lembur));
  /* potongan: tiap baris punya keterangan; baris bernilai 0 tidak tampil */
  var pot = r.potongan;
  if (!pot) { pot = []; if (s.PotTerlambat) pot.push({ nama: 'Terlambat', ket: s.MenitTerlambat + ' menit', nominal: s.PotTerlambat }); if (s.Kasbon) pot.push({ nama: 'Kasbon', ket: '', nominal: s.Kasbon }); if (s.PotLain) pot.push({ nama: 'Potongan lain', ket: '', nominal: s.PotLain }); if (s.Pajak) pot.push({ nama: 'Pajak', ket: '', nominal: s.Pajak }); if (s.Iuran) pot.push({ nama: 'Iuran (BPJS)', ket: '', nominal: s.Iuran }); }
  pot = pot.filter(function (x) { return x.nominal; });
  if (pot.length) { h += '<div class="muted kecil tebal mt">Potongan</div>'; pot.forEach(function (x) { h += kv(esc(x.nama), esc(x.ket || ''), '-' + rp(x.nominal), 'merah'); }); }
  if (s.HariAlfa) h += kv('Alfa', s.HariAlfa + ' hari tidak dibayar', '-', 'merah');
  var kbs = (r.kasbon || []).filter(function (x) { return x.jumlah > 1 || x.sisa > 0; });
  kbs.forEach(function (x) { h += '<div class="mt kecil" style="background:var(--surface-2,#f3f3fb);border-radius:12px;padding:10px 12px"><b>' + esc(x.keperluan) + '</b><br>Cicilan ke-' + x.ke + ' dari ' + x.jumlah + ' · potong ' + rp(x.potong) + '<br>Sisa kasbon <b>' + rp(x.sisa) + '</b></div>'; });
  h += '<div class="kv tot"><span class="k">Total Diterima</span><span class="v">' + rp(s.Total) + '</span></div>';
  if (r.harian && r.harian.length) h += '<details class="mt"><summary class="tebal" style="cursor:pointer">Rincian per hari (' + r.harian.length + ' hari)</summary><div style="overflow-x:auto;margin-top:8px"><table class="tbl harian"><thead><tr><th>Tgl</th><th>Status</th><th>Lokasi</th><th class="r">Gaji</th><th class="r">U. makan</th><th>Ket.</th></tr></thead><tbody>' +
    r.harian.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + tag(x[1]) + '</td><td>' + esc(x[2]) + '</td><td class="r nowrap">' + (x[3] ? rp(x[3]) : '-') + '</td><td class="r nowrap">' + (x[4] ? rp(x[4]) : '-') + '</td><td class="kecil muted">' + esc(x[5]) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  if (admin && r.catatan && r.catatan.length) h += '<div class="mt kecil" style="background:var(--med-bg);color:var(--med);border-radius:12px;padding:10px 12px">' + r.catatan.map(esc).join('<br>') + '</div>';
  return h;
}
/* Kartu kasbon karyawan: tampil hanya bila punya kasbon berjalan */
function kartuKasbonSaya(list) {
  if (!list || !list.length) return '';
  return '<div class="card" style="margin-bottom:12px"><div class="card-h"><h2>Kasbon saya</h2></div>' + list.map(function (x) {
    var pct = x.pokok ? Math.round(x.terbayar / x.pokok * 100) : 0;
    return '<div class="kv"><span class="k">' + esc(x.keperluan) + '<small>Cicilan ke-' + Math.max(1, x.ke) + ' dari ' + x.jumlah + ' · ' + rp(x.perBulan) + '/bulan</small></span><span class="v">Sisa ' + rp(x.sisa) + '</span></div>' +
      '<div style="height:8px;border-radius:99px;background:var(--line,#e5e5ef);overflow:hidden;margin:2px 0 10px"><i style="display:block;height:100%;width:' + pct + '%;background:var(--primary,#5B5BF2)"></i></div>';
  }).join('') + '</div>';
}
Router.daftar('slip', {
  judul: 'Slip Gaji',
  muat: function () { return [['slip.saya', {}]]; },
  render: function (ctx) {
    var st = hst('slip', { i: 0 });
    return Q('slip.saya', {}).then(function (d) {
      if (ctx.basi()) return;
      var rows = d.rows, s = rows[st.i] || rows[0];
      var h = hdrM('Payroll & Slip Gaji', { back: true, kanan: rows.length ? '<select class="inp" id="pilSlip" style="width:auto;min-height:44px;border-radius:99px;font-weight:600;color:var(--primary)">' + rows.map(function (r, i) { return '<option value="' + i + '"' + (r === s ? ' selected' : '') + '>' + esc(r.namaPeriode) + '</option>'; }).join('') + '</select>' : '' }) + hdrD('Slip Gaji Saya', 'Slip terbit setelah payroll periode dikunci HRD.', rows.length ? '<select class="inp" id="pilSlip2" style="width:auto">' + rows.map(function (r, i) { return '<option value="' + i + '"' + (r === s ? ' selected' : '') + '>' + esc(r.namaPeriode) + '</option>'; }).join('') + '</select>' : '');
      if (!s) { ctx.el.innerHTML = h + '<div class="card">' + kosong('Belum ada slip gaji', 'Slip akan muncul setelah HRD mengunci payroll.', 'receipt') + '</div>'; return; }
      var um = s.UangMakanProyek + s.UangMakanStandby;
      h += '<div class="gk"><div><div class="g2"><div class="card stat-d"><div class="row nw between"><span class="tile t-ungu">' + ik('wallet') + '</span>' + tag('Terbit', 'low') + '</div><div class="l mt">Total Diterima</div><div class="n" style="margin-top:4px">' + rp(s.Total) + '</div></div>' +
        '<div class="card stat-d"><div class="row nw between"><span class="tile t-orange">' + ik('makan') + '</span>' + tag((s.HariProyek + s.HariStandby) + ' Hari', 'ungu') + '</div><div class="l mt">Total Uang Makan</div><div class="n" style="margin-top:4px">' + rp(um) + '</div></div></div>';
      h += '<button class="btn p besar mt2 hanya-d" data-unduh>' + ik('download') + ' Unduh Slip PDF</button></div><div>' + kartuKasbonSaya(d.kasbon) + '<div class="card">' + kartuSlip(Object.assign({ status: 'Terkunci' }, s)) + '</div><button class="btn p besar mt hanya-m" data-unduh>' + ik('download') + ' Unduh Slip PDF</button></div></div>';
      ctx.el.innerHTML = h;
      ctx.on('change', 'select', function (e, sel) { st.i = +sel.value; Router.tampilkan(true); });
      ctx.on('click', '[data-unduh]', function (e, b) { unduhDok('slip', s.id, b); });
    });
  }
});

/* ============================ RESIGN & SURAT ============================ */
function detailResign(r, checklistBawaan) {
  var admin = Sesi.peran() === 'admin', h = '<div class="row" style="margin-bottom:10px">' + tag(r.Status) + '</div>';
  h += [['Karyawan', r.Nama + ' · ' + r.Jabatan], ['Diajukan', tglP(r.TanggalPengajuan)], ['Efektif', tglP(r.TanggalEfektif)], ['Alasan', r.Alasan], ['Atasan', r.ApproverAtasan || '-'], ['HRD', r.ApproverHRD || '-']].map(function (x) { return '<div class="kv"><span class="k">' + x[0] + '</span><span class="v" style="white-space:normal;text-align:right">' + esc(x[1]) + '</span></div>'; }).join('');
  h += '<div class="tebal mt">Checklist serah terima</div><div id="cl" class="mt">' + r.checklist.map(function (c, i) { return '<label class="cek"><input type="checkbox" data-c="' + i + '"' + (c.selesai ? ' checked' : '') + (admin && r.bolehHRD ? '' : ' disabled') + '> ' + esc(c.item) + '</label>'; }).join('') + '</div>';
  if (r.surat) h += '<div class="card flat mt row nw" style="gap:12px"><span class="tile s t-green">' + ik('pdf', 's') + '</span><div class="grow"><b>Surat Pengalaman Kerja</b><div class="muted kecil">' + esc(r.surat.Nomor) + ' · ' + tglP(r.surat.TanggalTerbit) + '</div></div><button class="btn sm p" data-surat>' + ik('download', 's') + (r.surat.siap ? ' Unduh' : ' Sedang dibuat') + '</button></div>';
  var tombol = [];
  if (r.bolehHRD || r.bolehAtasan) {
    tombol.push({ label: 'Tolak', kelas: 'bahaya', aksi: function () { return T('resign.putuskan', { id: r.id, keputusan: 'tolak' }).then(function () { toast('Resign ditolak'); Router.muatUlang(); }); } });
    tombol.push({ label: r.bolehHRD ? 'Setujui & Terbitkan Surat' : 'Setujui', kelas: 'p', aksi: function (api) {
      var cl = $$('[data-c]', api.el).map(function (x, i) { return { item: r.checklist[i].item, selesai: x.checked }; });
      var simpanCl = r.bolehHRD ? T('resign.checklist', { id: r.id, checklist: cl }, { diam: true }) : Promise.resolve();
      return simpanCl.then(function () { return T('resign.putuskan', { id: r.id, keputusan: 'setuju' }); }).then(function (x) { toast(x.status === 'Disetujui' ? 'Disetujui · surat ' + x.surat + ' sedang dibuat' : 'Diteruskan ke HRD', 'ok'); Router.muatUlang(); });
    } });
  } else if (r.milikSendiri && r.Status !== 'Disetujui' && r.Status !== 'Ditolak') tombol.push({ label: 'Batalkan pengajuan', kelas: 'bahaya', aksi: function () { return T('resign.batal', { id: r.id }).then(function () { toast('Pengajuan resign dibatalkan'); Router.muatUlang(); }); } });
  var l = Lembar.buka({ judul: 'Resign — ' + r.Nama, isi: h, tombol: tombol });
  l.el.addEventListener('click', function (e) { var b = e.target.closest('[data-surat]'); if (b) unduhDok('surat', r.surat.id, b); });
  if (admin && r.bolehHRD) l.el.addEventListener('change', debounce(function () { T('resign.checklist', { id: r.id, checklist: $$('[data-c]', l.el).map(function (x, i) { return { item: r.checklist[i].item, selesai: x.checked }; }) }, { diam: true }).catch(gagal); }, 500));
}
Router.daftar('resign', {
  judul: 'Resign & Surat',
  muat: function () { return [['resign.list', {}]]; },
  render: function (ctx) {
    return Q('resign.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var peran = Sesi.peran(), punyaK = !!Sesi.boot.karyawan;
      var h = hdrM('Resign & Surat', { back: true }) + hdrD('Resign & Surat Pengalaman Kerja', 'Pengajuan resign, persetujuan atasan, checklist serah terima, dan surat otomatis.');
      h += '<div class="g4">' + statD('Menunggu proses', d.ringkas.menunggu, 'clock', 't-orange') + statD('Disetujui tahun ini', d.ringkas.tahunIni, 'door', 't-pink') + statD('Total disetujui', d.ringkas.disetujui, 'perisai', 't-green') + statD('Surat terbit', d.rows.filter(function (r) { return r.surat; }).length, 'pdf', 't-blue') + '</div>';
      if (peran === 'manajemen') { ctx.el.innerHTML = h + '<div class="card mt">' + kosong('Ringkasan saja', 'Manajemen melihat jumlah resign tanpa detail pribadi.', 'chart') + '</div>'; return; }
      var saya = d.rows.filter(function (r) { return r.milikSendiri; })[0];
      if (punyaK && !d.punyaAktif && peran !== 'admin') h += '<div class="card mt2"><div class="card-h"><h2>Ajukan resign</h2><p>Pengajuan diteruskan ke atasan lalu diverifikasi HRD. Surat pengalaman kerja terbit otomatis setelah disetujui.</p></div><button class="btn p" data-ajukan>' + ik('door', 's') + ' Ajukan Resign</button></div>';
      if (saya) h += '<div class="card mt2"><div class="card-h"><h2>Pengajuan saya</h2>' + tag(saya.Status) + '</div><div class="langkah">' + ['Diajukan', 'Atasan', 'Verifikasi HRD', 'Surat terbit'].map(function (x, i) { var idx = { 'Menunggu Atasan': 1, 'Verifikasi HRD': 2, 'Disetujui': 4, 'Ditolak': -1, 'Dibatalkan': -1 }[saya.Status]; var cls = idx < 0 ? '' : i < idx ? 'selesai' : i === idx ? 'aktif' : ''; return (i ? '<span class="ln' + (cls === 'selesai' || cls === 'aktif' ? ' on' : '') + '"></span>' : '') + '<div class="lk ' + cls + '"><span class="bul">' + (cls === 'selesai' ? ik('ok', 's') : i + 1) + '</span><div><b>' + x + '</b></div></div>'; }).join('') + '</div><button class="btn o sm mt" data-id="' + saya.id + '">Lihat detail</button></div>';
      var lain = d.rows.filter(function (r) { return !r.milikSendiri; });
      if (lain.length || peran === 'admin') h += '<div class="card mt2"><div class="card-h"><h2>Daftar pengajuan resign</h2></div><div id="tblR"></div></div>';
      ctx.el.innerHTML = h;
      if (lain.length || peran === 'admin') Tabel(ctx.el.querySelector('#tblR'), {
        baris: lain, cari: ['Nama', 'Jabatan', 'Status'], phCari: 'Cari nama atau status…', chips: { k: 'Status', opsi: ['Menunggu Atasan', 'Verifikasi HRD', 'Disetujui', 'Ditolak'] },
        kolom: [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small>'; } }, { k: 'TanggalPengajuan', label: 'Diajukan', render: function (r) { return tglP(r.TanggalPengajuan, 1); } }, { k: 'TanggalEfektif', label: 'Efektif', render: function (r) { return tglP(r.TanggalEfektif, 1); } },
          { k: 'checklist', label: 'Serah terima', sort: false, render: function (r) { var n = r.checklist.filter(function (c) { return c.selesai; }).length; return n + '/' + r.checklist.length; } }, { k: 'Status', label: 'Status', render: function (r) { return tag(r.Status); } }, { k: 'surat', label: 'Surat', sort: false, render: function (r) { return r.surat ? '<button class="btn sm soft" data-surat="' + r.surat.id + '">' + ik('pdf', 'xs') + ' PDF</button>' : '-'; } }],
        kartu: function (r) { return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>Efektif ' + tglP(r.TanggalEfektif, 1) + '</small></div>' + tag(r.Status) + '</div>'; },
        klik: function (r) { detailResign(r, d.checklistBawaan); }, kosong: '<b>Belum ada pengajuan resign</b>'
      });
      ctx.on('click', '[data-id]', function (e, b) { detailResign(d.rows.filter(function (r) { return r.id === b.getAttribute('data-id'); })[0], d.checklistBawaan); });
      ctx.on('click', '[data-surat]', function (e, b) { unduhDok('surat', b.getAttribute('data-surat'), b); });
      ctx.on('click', '[data-ajukan]', function () { var t = new Date(); t.setDate(t.getDate() + 30); Form.buka({ judul: 'Ajukan Resign', fields: [{ k: 'TanggalEfektif', label: 'Tanggal efektif', type: 'date', wajib: true, def: tglISO(t), bantuan: 'Umumnya 30 hari setelah pengajuan (one month notice).' }, { k: 'Alasan', label: 'Alasan', type: 'textarea', wajib: true }], label: 'Kirim', simpan: function (x) { return T('resign.ajukan', x); }, setelah: function () { toast('Pengajuan resign terkirim', 'ok'); Router.muatUlang(); } }); });
    });
  }
});

/* ============================ TARGET & KPI ============================ */
var IKON_KAT = { Kehadiran: ['check', 't-green', '#22C55E'], Proyek: ['koper', 't-blue', '#5B5BF2'], Produktivitas: ['naik', 't-orange', '#F59E0B'], Lainnya: ['target', 't-pink', '#EC4899'] };
function formTarget(t) {
  Q('karyawan.list', {}).then(function (k) {
    var divisi = k.divisi || [];
    Form.buka({ judul: t ? 'Ubah Target' : 'Target Baru', nilai: t || { Periode: periodeIni(), PemilikJenis: 'Karyawan', Kategori: 'Kehadiran' }, fields: [
      { k: 'Nama', label: 'Nama target', wajib: true, penuh: true },
      { k: 'Kategori', label: 'Kategori', type: 'select', kosong: false, opsi: ['Kehadiran', 'Proyek', 'Produktivitas', 'Lainnya'], bantuan: 'Kehadiran: realisasi dihitung otomatis dari absensi.' },
      { k: 'PemilikJenis', label: 'Pemilik', type: 'select', kosong: false, opsi: ['Karyawan', 'Tim'] },
      { k: 'PemilikID', label: 'Karyawan / Divisi', type: 'select', wajib: true, opsi: k.rows.filter(function (r) { return r.Aktif; }).map(function (r) { return { v: r.id, l: r.Nama }; }).concat(divisi.map(function (x) { return { v: x, l: 'Tim ' + x }; })) },
      { k: 'Periode', label: 'Periode', type: 'month' },
      { k: 'NilaiTarget', label: 'Nilai target', type: 'number', wajib: true }, { k: 'NilaiRealisasi', label: 'Realisasi', type: 'number' },
      { k: 'Satuan', label: 'Satuan', ph: 'hari, %, unit' }
    ], simpan: function (d) { return T('target.simpan', d); }, setelah: function () { toast('Target disimpan', 'ok'); Router.muatUlang(); },
      tombolHapus: !!t });
  }, function () { toast('Data karyawan tidak tersedia untuk peran Anda.', 'err'); });
}
function kartuTarget(t) { var k = IKON_KAT[t.Kategori] || IKON_KAT.Lainnya; return '<div class="card" data-t="' + t.id + '" style="cursor:pointer"><div class="row nw" style="gap:14px"><span class="tile ' + k[1] + '">' + ik(k[0]) + '</span><div class="grow"><b>' + esc(t.Nama) + '</b><div class="muted kecil">' + esc(t.Pemilik) + ' · ' + esc(t.Kategori) + '</div></div>' + tag(t.Status) + '</div><div class="row between mt kecil"><span class="muted">' + angka(t.NilaiRealisasi) + '/' + angka(t.NilaiTarget) + ' ' + esc(t.Satuan || 'selesai') + '</span><b>' + t.persen + '%</b></div><div class="bar-p" style="margin-top:6px"><i style="width:' + t.persen + '%;background:' + k[2] + '"></i></div></div>'; }
Router.daftar('target', {
  judul: 'Target & KPI',
  muat: function () { return [['target.list', { periode: hst('target', { ym: periodeIni() }).ym }]]; },
  render: function (ctx) {
    var st = hst('target', { ym: periodeIni() });
    return Q('target.list', { periode: st.ym }).then(function (d) {
      if (ctx.basi()) return;
      var h = hdrM('Target & KPI', { back: true, kanan: d.bolehUbah ? '<button class="btn ik o" data-baru aria-label="Target baru">' + ik('plus') + '</button>' : '' }) + hdrD('Target & KPI', 'Pantau pencapaian per karyawan atau tim.', pilihPeriode(st.ym) + (d.bolehUbah ? '<button class="btn p" data-baru>' + ik('plus', 's') + ' Target Baru</button>' : ''));
      h += '<div class="banner"><div><b>Bangun Target Kerja</b><span>' + d.rows.filter(function (t) { return t.Status === 'Tercapai'; }).length + ' dari ' + d.rows.length + ' target tercapai · ' + namaPeriode(st.ym) + '</span></div><span class="ilus">' + ik('target', 'l').replace('class="i l"', 'class="i" style="width:64px;height:64px;stroke-width:1.5"') + '</span></div>';
      h += '<div class="hanya-m mt">' + pilihPeriode(st.ym) + '</div>';
      h += d.rows.length ? '<div class="gk mt">' + d.rows.map(kartuTarget).join('') + '</div>' : '<div class="card mt">' + kosong('Belum ada target', d.bolehUbah ? 'Tekan + untuk membuat target pertama.' : 'Target dari atasan akan muncul di sini.', 'target') + '</div>';
      ctx.el.innerHTML = h;
      pasangPeriode(ctx, st);
      ctx.on('click', '[data-baru]', function () { formTarget(); });
      ctx.on('click', '[data-t]', function (e, b) { if (!d.bolehUbah) return; formTarget(d.rows.filter(function (t) { return t.id === b.getAttribute('data-t'); })[0]); });
    });
  }
});

/* ============================ CATATAN CEPAT ============================ */
Router.daftar('catatan', {
  judul: 'Catatan Cepat', tanpaSegarDiam: true,
  muat: function () { return [['catatan.list', {}], ['karyawan.list', {}]]; },
  render: function (ctx) {
    var st = hst('catatan', { edit: null });
    return Promise.all([Q('catatan.list', {}), Q('karyawan.list', {})]).then(function (x) {
      if (ctx.basi()) return;
      var rows = x[0], kar = x[1].rows.filter(function (r) { return r.Aktif; }), ed = st.edit ? rows.filter(function (r) { return r.id === st.edit; })[0] : null, warna = ed ? ed.Warna : 'ungu';
      var h = hdrM('Catatan Cepat', { back: true, kanan: '<button class="btn ik p" data-simpan aria-label="Simpan">' + ik('ok') + '</button>' }) + hdrD('Catatan Cepat', 'Catatan internal per karyawan untuk HRD dan atasan.', '<button class="btn p" data-simpan>' + ik('ok', 's') + ' Simpan Catatan</button>');
      h += '<div class="gk"><div><div class="card editor"><div class="row" style="margin-bottom:10px"><select class="inp grow" id="ctK" aria-label="Karyawan"><option value="">Catatan umum (tanpa karyawan)</option>' + kar.map(function (k) { return '<option value="' + k.id + '"' + (ed && ed.KaryawanID === k.id ? ' selected' : '') + '>' + esc(k.Nama) + '</option>'; }).join('') + '</select></div>' +
        '<div class="tool">' + [['bold', 'bold'], ['italic', 'italic'], ['strikeThrough', 'strike'], ['insertUnorderedList', 'list']].map(function (t) { return '<button type="button" data-cmd="' + t[0] + '" aria-label="' + t[1] + '">' + ik(t[1], 's') + '</button>'; }).join('') + (ed ? '<span class="grow"></span><button type="button" data-batal aria-label="Batal edit">' + ik('x', 's') + '</button>' : '') + '</div>' +
        '<div class="area nt-isi" contenteditable="true" id="ctIsi" data-ph="Tulis sesuatu..." role="textbox" aria-multiline="true">' + (ed ? ed.Isi : '') + '</div>' +
        '<div class="row between mt"><div class="warna">' + ['ungu', 'hijau', 'oranye', 'pink', 'biru'].map(function (w) { return '<button type="button" class="w-' + w + (w === warna ? ' on' : '') + '" data-w="' + w + '" aria-label="Label ' + w + '"></button>'; }).join('') + '</div>' + (ed && ed.bolehUbah ? '<button class="btn sm bahaya" data-hapus>' + ik('hapus', 's') + ' Hapus</button>' : '') + '</div></div>' +
        '<button class="btn p besar mt hanya-m" data-simpan>' + ik('ok') + ' Simpan</button></div>';
      h += '<div><div class="sec-h"><h2>Catatan Terbaru</h2><span class="muted kecil">' + rows.length + '</span></div>' + (rows.length ? rows.slice(0, 40).map(function (n) { var w = { ungu: 't-ungu', hijau: 't-green', oranye: 't-orange', pink: 't-pink', biru: 't-sky' }[n.Warna] || 't-ungu'; return '<div class="ti" data-n="' + n.id + '"><span class="tile s ' + w + '">' + ik('note', 's') + '</span><span class="tx"><b>' + esc(n.Judul || 'Catatan') + '</b><small>' + esc(n.Nama) + ' · ' + esc(n.Tanggal) + '</small></span>' + ik('kanan', 's') + '</div>'; }).join('') : '<div class="card">' + kosong('Belum ada catatan', 'Tulis catatan pertama di editor.', 'note') + '</div>') + '</div></div>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-cmd]', function (e, b) { e.preventDefault(); ctx.el.querySelector('#ctIsi').focus(); document.execCommand(b.getAttribute('data-cmd'), false, null); });
      ctx.on('click', '[data-w]', function (e, b) { warna = b.getAttribute('data-w'); $$('[data-w]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); }); });
      ctx.on('click', '[data-n]', function (e, b) { st.edit = b.getAttribute('data-n'); Router.tampilkan(true); window.scrollTo(0, 0); });
      ctx.on('click', '[data-batal]', function () { st.edit = null; Router.tampilkan(true); });
      ctx.on('click', '[data-hapus]', function () { konfirmasi('Hapus catatan?', 'Catatan ini akan dihapus permanen.', 'Hapus', 'bahaya').then(function (y) { if (y) T('catatan.hapus', { id: ed.id }).then(function () { st.edit = null; toast('Catatan dihapus'); Router.tampilkan(true); }, gagal); }); });
      ctx.on('click', '[data-simpan]', function (e, b) {
        var isi = ctx.el.querySelector('#ctIsi').innerHTML; b.classList.add('sibuk');
        T('catatan.simpan', { id: ed ? ed.id : '', Isi: isi, Warna: warna, KaryawanID: ctx.el.querySelector('#ctK').value }, { sesudah: [['catatan.list', {}]] }).then(function () { st.edit = null; toast('Catatan disimpan', 'ok'); Router.tampilkan(true); }, function (er) { b.classList.remove('sibuk'); gagal(er); });
      });
    });
  }
});
