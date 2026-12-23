/* =====================================================================
 * KaryawanHub — app.js : kerangka (sidebar/nav bawah), masuk, boot tanpa menunggu, aksi cepat, offline, PWA
 * ===================================================================== */
var Shell = {
  NAV_BAWAH: { admin: ['beranda', 'tugas', '+', 'kalender', 'profil'], atasan: ['beranda', 'tugas', '+', 'kalender', 'profil'], karyawan: ['beranda', 'tugas', '+', 'kalender', 'profil'], manajemen: ['beranda', 'analitik', '+', 'kalender', 'profil'] },
  LABEL_PENDEK: { beranda: 'Home', tugas: 'Tugas', kalender: 'Kalender', profil: 'Profil', analitik: 'Analitik' },
  render: function () {
    var b = Sesi.boot, me = b.me, nav = this.NAV_BAWAH[me.peran] || this.NAV_BAWAH.karyawan;
    var ikonMenu = {}; b.menu.forEach(function (m) { ikonMenu[m.id] = m.ikon; });
    document.getElementById('app').innerHTML =
      (me.peran === 'admin' && versiCss() !== VERSI_APP ? '<div class="banner-demo" role="alert" style="background:var(--high-bg,#FEE4E2);color:var(--high,#B42318)">Tampilan belum lengkap: berkas <b>css/style.css</b> di GitHub masih versi lama' + (versiCss() ? ' (v' + esc(versiCss()) + ')' : '') + ', aplikasi v' + VERSI_APP + '. Unggah css/style.css dari paket, git push, lalu tekan Ctrl+Shift+R.</div>' : '') +
      (DEMO ? '<div class="banner-demo">Mode demo — data contoh tersimpan di browser ini. Isi GAS_API_URL di js/config.js untuk memakai server Anda.</div>' : '') +
      '<div class="offline" id="offline" hidden>' + ik('tak', 'xs') + ' Anda sedang offline. Absensi bisa disimpan dan dikirim otomatis saat online.</div>' +
      '<aside class="sb" aria-label="Menu utama"><div class="logo"><span class="lg">' + ik('users') + '</span><div><b>KaryawanHub</b><small>HRIS & Payroll</small></div></div><nav>' +
      b.menu.filter(function (m) { return m.id !== 'profil'; }).map(function (m) { return '<a href="#/' + m.id + '" data-nav="' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + (m.id === 'tugas' ? '<span class="cnt" data-badge hidden></span>' : m.id === 'pengaturan' ? '<span class="cnt" data-badge-oto hidden title="Akun belum diatur otorisasinya"></span>' : '') + '</a>'; }).join('') +
      '</nav><a class="me" href="#/profil"><span class="av s">' + esc(inisial(me.nama)) + '</span><div><b>' + esc(me.nama) + '</b><small>' + esc(me.peranLabel) + '</small></div></a></aside>' +
      '<main class="main"><div class="tb"><label class="search">' + ik('search', 's') + '<input type="search" id="cariGlobal" placeholder="Cari karyawan, NIK, atau menu…" aria-label="Pencarian"></label><span class="sp"></span>' +
      TOMBOL_SEGAR() + '<button class="btn p" data-fab>' + ik('plus', 's') + ' Tambah</button><a class="ib" href="#/tugas" aria-label="Notifikasi">' + ik('bell') + '<span class="dot" data-badge-dot hidden></span></a><a class="av s" href="#/profil" title="Profil">' + esc(inisial(me.nama)) + '</a></div>' +
      '<div id="isi"></div></main>' +
      '<nav class="bn" aria-label="Navigasi bawah">' + nav.map(function (id) {
        if (id === '+') return '<div class="fab-c"><button class="fab" data-fab aria-label="Aksi cepat">' + ik('plus') + '</button></div>';
        if (!b.menu.some(function (m) { return m.id === id; })) id = 'beranda';
        return '<a href="#/' + id + '" data-nav="' + id + '">' + ik(ikonMenu[id] || 'home') + '<span>' + (Shell.LABEL_PENDEK[id] || id) + '</span>' + (id === 'tugas' ? '<span class="dot" data-badge hidden></span>' : id === 'pengaturan' ? '<span class="dot" data-badge-oto hidden></span>' : '') + '</a>';
      }).join('') + '</nav>';
    document.querySelectorAll('[data-fab]').forEach(function (x) { x.onclick = AksiCepat.buka; });
    var cg = document.getElementById('cariGlobal');
    cg.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return; var q = cg.value.trim().toLowerCase(); if (!q) return;
      var m = Sesi.boot.menu.filter(function (x) { return x.label.toLowerCase().indexOf(q) > -1; })[0];
      if (m) Router.ke(m.id); else if (Sesi.punya('karyawan')) { hst('karyawan').q = q; Router.ke('karyawan'); } else toast('Menu tidak ditemukan');
      cg.value = '';
    });
    this.badge(); Status.online(true);
  },
  tandai: function (id) { document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === id); }); },
  badge: function () {
    var n = Sesi.boot && Sesi.boot.badge ? Sesi.boot.badge.tugas : 0;
    document.querySelectorAll('[data-badge]').forEach(function (x) { x.hidden = !n; x.textContent = n > 9 ? '9+' : n; });
    document.querySelectorAll('[data-badge-dot]').forEach(function (x) { x.hidden = !n; });
    var o = Sesi.boot && Sesi.boot.badge ? Sesi.boot.badge.otorisasi || 0 : 0;   // admin: jumlah akun yang belum diatur otorisasinya
    document.querySelectorAll('[data-badge-oto]').forEach(function (x) { x.hidden = !o; x.textContent = x.classList.contains('cnt') ? (o > 9 ? '9+' : o) : ''; });
  },
  kerangka: function (j) {
    var s = function (h, w) { return '<div class="skel" style="height:' + h + 'px;' + (w ? 'width:' + w : '') + '"></div>'; };
    if (j === 'tabel') return '<div style="padding-top:18px">' + s(34, '50%') + '<div class="g4 mt">' + s(110) + s(110) + s(110) + s(110) + '</div><div class="mt">' + s(380) + '</div></div>';
    return '<div style="padding-top:20px">' + s(54, '60%') + '<div class="mt">' + s(150) + '</div><div class="g2 mt">' + s(96) + s(96) + '</div><div class="mt">' + s(220) + '</div></div>';
  },
  tema: function (set) {
    var t = set || (function () { try { return localStorage.getItem('kh_tema'); } catch (e) { return ''; } })() || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang');
    document.documentElement.setAttribute('data-tema', t);
    if (set) try { localStorage.setItem('kh_tema', set); } catch (e) { }
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'gelap' ? '#11131F' : '#F4F5FB';
    return t;
  }
};

/* ---------- Aksi cepat (tombol +) ---------- */
var AksiCepat = {
  buka: function () {
    var p = Sesi.punya.bind(Sesi), item = [];
    if (p('absen')) item.push(['camera', 't-blue', 'Absen Selfie', 'Masuk atau pulang dengan selfie & GPS', function () { Router.ke('absen'); }]);
    if (p('tugas')) { item.push(['calendar', 't-orange', 'Ajukan Cuti / Sakit / Izin / FPD', 'Masuk ke atasan dan HRD', function () { formPengajuan('Cuti Tahunan'); }]); item.push(['clock', 't-sky', 'Ajukan Lembur', 'Jam lembur masuk ke payroll', function () { formPengajuan('Lembur'); }]); }
    if (p('karyawan')) item.push(['badge', 't-green', 'Tambah Karyawan', 'Data, penempatan & akun', function () { formKaryawan(); }]);
    if (Sesi.peran() === 'admin' || Sesi.peran() === 'atasan') item.push(['calendar', 't-pink', 'Tambah Jadwal', 'Agenda di kalender kerja', function () { formJadwal(); }]);
    if (p('catatan')) item.push(['note', 't-ungu', 'Catatan Cepat', 'Catatan internal per karyawan', function () { Router.ke('catatan'); }]);
    if (p('monitor')) item.push(['radar', 't-orange', 'Monitoring Hari Ini', 'Siapa hadir, terlambat, alfa', function () { Router.ke('monitor'); }]);
    var l = Lembar.buka({ judul: 'Aksi cepat', isi: '<div class="aksi-list">' + item.map(function (x, i) { return '<button data-i="' + i + '"><span class="tile s ' + x[1] + '">' + ik(x[0]) + '</span><span>' + esc(x[2]) + '<small>' + esc(x[3]) + '</small></span></button>'; }).join('') + '</div>' });
    l.el.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) { l.tutup(); item[+b.getAttribute('data-i')][4](); } });
  }
};

/* ---------- Antrean absen offline (dikirim saat online, ditinjau HRD) ---------- */
var Offline = {
  kunci: function () { return 'kh_offline_' + Sesi.uid; },
  daftar: function () { try { return JSON.parse(localStorage.getItem(this.kunci()) || '[]'); } catch (e) { return []; } },
  simpan: function (p) { var d = this.daftar(); d.push(p); try { localStorage.setItem(this.kunci(), JSON.stringify(d)); return true; } catch (e) { toast('Penyimpanan perangkat penuh.', 'err'); return false; } },
  kirimSemua: function () {
    var d = this.daftar(), self = this; if (!d.length || !API.token || !navigator.onLine) return Promise.resolve(0);
    var sisa = [], n = 0;
    return d.reduce(function (pr, x) { return pr.then(function () { return T('absen.kirim', x, { diam: true }).then(function () { n++; }, function (e) { if (e.code === 'JARINGAN') sisa.push(x); }); }); }, Promise.resolve())
      .then(function () { try { localStorage.setItem(self.kunci(), JSON.stringify(sisa)); } catch (e) { } if (n) { toast(n + ' absen offline terkirim', 'ok'); Router.muatUlang(); } return n; });
  }
};

/* ---------- PWA ---------- */
var PWA = { prompt: null };
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; });
function pasangAplikasi() {
  if (PWA.prompt) { PWA.prompt.prompt(); PWA.prompt.userChoice.then(function () { PWA.prompt = null; }); return; }
  Lembar.buka({ judul: 'Pasang di HP', isi: '<p><b>Android (Chrome):</b> menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone (Safari):</b> tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</p><p class="muted kecil">Bila sudah terpasang, buka dari ikon KaryawanHub di layar HP.</p>' });
}
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO_IFRAME()) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
}
function DEMO_IFRAME() { try { return window.self !== window.top; } catch (e) { return true; } }

/* ---------- Aplikasi ---------- */
var App = {
  mulai: function () {
    Shell.tema();
    var siap = DEMO ? muatJs('./js/demo.js?v=' + VERSI_APP).then(function () { return Demo.siapkan(); }) : Promise.resolve();
    siap.then(function () {
      if (!Sesi.muat()) return App.tampilMasuk();
      var lama = Sesi.bootTersimpan();
      if (lama) {   // F5 tanpa menunggu: gambar dari boot tersimpan, segarkan diam-diam
        Sesi.terapkanBoot(lama); Data.pulihkanSesi(); App.masukShell();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Shell.render(); Router.tampilkan(true); } }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
      } else {
        document.getElementById('app').innerHTML = '<div class="main">' + Shell.kerangka() + '</div>';
        Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); App.masukShell(); }, function (e) { if (e.code === 'AUTH_REQUIRED') return; App.tampilMasuk(e.message); });
      }
    }, function (e) { document.getElementById('app').innerHTML = '<div class="main"><div class="card mt2">' + kosong('Gagal memulai', esc(e.message)) + '</div></div>'; });
  },
  masukShell: function () {
    Shell.render(); Router.tampilkan(); Poll.mulai(); Offline.kirimSemua();
    /* prefetch menu teratas milik peran saat idle */
    var daftar = []; Sesi.boot.menu.slice(0, 6).forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
    Data.prefetch(daftar);
  },
  tampilMasuk: function (pesan) {
    API.hangatkan('masuk');   // bangunkan server selagi pengguna mengetik
    var app = document.getElementById('app');
    app.innerHTML = '<div class="masuk"><div class="hero"><div class="row"><span class="lg">' + ik('grid', 'l') + '</span><span class="nm">KaryawanHub</span></div>' +
      '<div class="ilus" aria-hidden="true"><div class="mini">' + ring(92, 44, 6) + '<div><b>Hadir 46 dari 50</b><br><span class="muted kecil">Kehadiran hari ini</span></div></div>' +
      '<div class="mini"><span class="tile s t-green">' + ik('pin', 's') + '</span><div><b>Proyek MRT Fase 2</b><br><span class="muted kecil">18 m dari titik · Dalam radius</span></div></div>' +
      '<div class="mini"><span class="tile s t-orange">' + ik('wallet', 's') + '</span><div><b>Payroll Desember</b><br><span class="muted kecil">Uang makan proyek & standby otomatis</span></div></div></div></div>' +
      '<div class="isi"><h1>Absensi, Payroll &amp; SDM dalam <em>Satu Tempat</em></h1><p class="lead">Kelola kehadiran GPS, payroll proyek &amp; standby, serta pengajuan HR dalam satu genggaman.</p>' +
      '<form class="fm" id="fMasuk" novalidate><label class="fld"><span>Email</span><input class="inp" type="email" name="email" autocomplete="username" placeholder="nama@perusahaan.co.id" required></label>' +
      '<label class="fld"><span>Kata sandi</span><input class="inp" type="password" name="sandi" autocomplete="current-password" placeholder="••••••••" required></label>' +
      '<p class="err merah kecil" id="errMasuk" ' + (pesan ? '' : 'hidden') + '>' + esc(pesan || '') + '</p>' +
      '<button class="btn dark besar" type="submit">Masuk ' + ik('back', 's').replace('class="i s"', 'class="i s" style="transform:scaleX(-1)"') + '</button></form>' +
      (DEMO ? '<p class="muted kecil" style="margin:18px 0 0">Mode demo — pilih akun contoh (sandi <b>demo1234</b>):</p><div class="demo-akun">' + Demo.AKUN.map(function (a, i) { return '<button type="button" data-d="' + i + '"><span class="av xs">' + inisial(a.nama) + '</span><span><b>' + esc(a.nama) + '</b><small>' + esc(a.label) + ' · ' + esc(a.email) + '</small></span></button>'; }).join('') + '</div>' :
        '<p class="muted kecil" style="text-align:center;margin-top:18px">Lupa kata sandi? Hubungi Admin HRD untuk reset.</p>') + '</div></div>';
    var f = document.getElementById('fMasuk');
    var kirim = function (email, sandi) {
      var b = f.querySelector('button[type=submit]'), er = document.getElementById('errMasuk');
      b.classList.add('sibuk'); er.hidden = true;
      Sesi.masuk(email, sandi).then(function () { App.masukShell(); }, function (e) { b.classList.remove('sibuk'); er.textContent = e.message; er.hidden = false; });
    };
    f.addEventListener('submit', function (e) { e.preventDefault(); kirim(f.email.value.trim(), f.sandi.value); });
    app.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { var a = Demo.AKUN[+b.getAttribute('data-d')]; f.email.value = a.email; f.sandi.value = 'demo1234'; kirim(a.email, 'demo1234'); }; });
  }
};
document.addEventListener('DOMContentLoaded', function () { App.mulai(); });
