/* =====================================================================
 * KaryawanHub — inti.js : klien API, lapisan data (SWR + batch + prefetch), sesi, router, komponen UI
 * Pola gas-scale-turbo2: 1 klik ≤ 1 perjalanan, kembali ke menu = 0, simpan = 1 panggilan.
 * ===================================================================== */
var CFG = window.CONFIG || {};
var DEMO = !CFG.GAS_API_URL || /TEMPEL|XXXX|^\s*$/.test(CFG.GAS_API_URL);
var VERSI_APP = '1.5.14';
/* v1.5.4: versi css/style.css yang benar-benar termuat ('' = CSS lama sebelum v1.5.4) */
function versiCss() { try { return getComputedStyle(document.documentElement).getPropertyValue('--versi-css').replace(/["'\s]/g, ''); } catch (e) { return VERSI_APP; } }

/* ---------- utilitas ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function muatJs(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function rp(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-Rp ' : 'Rp ') + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rpSingkat(n) { n = Number(n) || 0; var a = Math.abs(n); return (a >= 1e9 ? (n / 1e9).toFixed(1).replace('.0', '') + ' M' : a >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' jt' : a >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n)).replace('.', ','); }
function angka(n) { return (Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function tglISO(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function keTgl(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); }
function tglP(s, pendek) { if (!s) return '-'; var p = String(s).slice(0, 10).split('-'); if (p.length < 3) return s; var b = BULAN[+p[1] - 1]; return (+p[2]) + ' ' + (pendek ? b.slice(0, 3) : b) + ' ' + p[0]; }
function tglHari(s) { var d = keTgl(s); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3); }
function namaPeriode(ym) { var p = ym.split('-'); return BULAN[+p[1] - 1] + ' ' + p[0]; }
function periodeIni() { return tglISO().slice(0, 7); }
function geserPeriode(ym, n) { var p = ym.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
function inisial(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
function salam() { var j = new Date().getHours(); return j < 11 ? 'Selamat Pagi,' : j < 15 ? 'Selamat Siang,' : j < 18 ? 'Selamat Sore,' : 'Selamat Malam,'; }
function jarakM(a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return Math.round(2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y))); }
var KELAS_STATUS = {
  Hadir: 'low', Disetujui: 'low', Aktif: 'low', Terkirim: 'low', Selesai: 'low', Tercapai: 'low', Terdaftar: 'low', Rendah: 'low', 'Dinas Luar': 'low', FPD: 'low', 'Cuti Standby': 'ungu', 'Cuti Pulang': 'ungu', 'Cuti Tahunan': 'ungu', 'Off Day': 'ungu', 'Ganti Shift': 'ungu', 'Belum berjalan': 'abu', 'Tanpa penempatan': 'high',
  Terlambat: 'med', 'Pulang Cepat': 'med', 'Menunggu Atasan': 'med', 'Menunggu HRD': 'med', 'Verifikasi HRD': 'med', 'Akan Habis': 'med', Sedang: 'med', Antri: 'med', Validasi: 'ungu', Draf: 'abu', Berjalan: 'ungu',
  Alfa: 'high', Ditolak: 'high', Habis: 'high', Gagal: 'high', Mendesak: 'high', 'Tidak Terdaftar': 'high', Diakhiri: 'abu', Dibatalkan: 'abu',
  Cuti: 'ungu', Izin: 'ungu', Sakit: 'ungu', Proyek: 'ungu', Standby: 'abu', Libur: 'abu', 'Belum Absen': 'abu', 'Bebas Absen': 'low', 'Tidak masuk': 'med', Terkunci: 'low'
};
function tag(s, kelas) { return '<span class="tag ' + (kelas || KELAS_STATUS[s] || 'abu') + '">' + esc(s) + '</span>'; }

/* ---------- klien API ---------- */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot dash.data karyawan.list karyawan.detail kontrak.list lokasi.list absen.status monitor.hari absensi.list absensi.foto pengajuan.list pengajuan.lampiran kalender.bulan payroll.periode komponen.list kasbon.list slip.saya slip.detail resign.list catatan.list target.list analitik.data laporan.data audit.list pengguna.list pengaturan.get notif.antrean crm.list notif.inapp dok.unduh laporan.pdf sistem.ping');
aksiBaca('gaji.data gaji.riwayat bpjs.list dokkar.list dokkar.unduh surat.pratinjau');   // v1.4
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var Muat = { n: 0, el: null, mulai: function () { this.n++; this.el = this.el || document.getElementById('muat'); if (this.el) { this.el.style.opacity = 1; this.el.style.width = '70%'; } }, selesai: function () { var s = this; s.n = Math.max(0, s.n - 1); if (!s.n && s.el) { s.el.style.width = '100%'; setTimeout(function () { if (!s.n) { s.el.style.opacity = 0; s.el.style.width = 0; } }, 250); } } };

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && action !== 'notif.kuras') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this;
    if (DEMO) return Demo.kirim(req);
    var ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; Status.online(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Status.online(navigator.onLine && false);   // TULIS tidak pernah diulang otomatis
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
      });
  },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () {
  API.panggil('notif.kuras', {}, { diam: true }).then(function (r) { if (r && r.tugas) Data.tandaiBasi(); }).catch(function () { });
}, 600);

/* ---------- lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan: function (a, p, k, latar, fresh) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pp = fresh ? Object.assign({ _fresh: true }, p || {}) : p;
    var pr = this._antre(a, pp, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  tandaiBasi: function () { var c = this.c; Object.keys(c).forEach(function (k) { c[k].basi = true; }); },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('dok.unduh') !== 0 && k.indexOf('dokkar.unduh') !== 0 && k.indexOf('absensi.foto') !== 0 && k.indexOf('pengajuan.lampiran') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- sesi ---------- */
var Sesi = {
  uid: '', me: null, boot: null,
  muat: function () { try { API.token = localStorage.getItem('kh_token') || ''; this.uid = localStorage.getItem('kh_uid') || ''; } catch (e) { } return !!API.token; },
  simpanToken: function (t) { try { localStorage.setItem('kh_token', t); } catch (e) { } },
  simpan: function (token, me) { API.token = token; this.uid = me.id; this.me = me; try { localStorage.setItem('kh_token', token); localStorage.setItem('kh_uid', me.id); } catch (e) { } },
  terapkanBoot: function (b) { this.boot = b; this.me = b.me; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  peran: function () { return this.me ? this.me.peran : ''; },
  punya: function (menu) { return !!(this.boot && this.boot.menu.some(function (m) { return m.id === menu; })); },
  hapus: function () { Data.hapusSemua(); try { sessionStorage.removeItem('boot_' + this.uid); localStorage.removeItem('kh_token'); localStorage.removeItem('kh_uid'); } catch (e) { } API.token = ''; this.boot = null; this.me = null; this.uid = ''; Object.keys(HST).forEach(function (k) { delete HST[k]; }); },
  berakhir: function (pesan) { if (!API.token) return; this.hapus(); toast(pesan || 'Sesi berakhir.', 'err'); App.tampilMasuk(); },
  masuk: function (email, sandi) {
    Data.hapusSemua();
    return T('auth.login', { email: email, sandi: sandi }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; });
      Data.c[Data.kunci('auth.boot', {})] = { d: boot.data, t: Date.now(), h: hashData(boot.data) };
      if (res.sesudah[1] && res.sesudah[1].ok) Data.c[Data.kunci('dash.data', {})] = { d: res.sesudah[1].data, t: Date.now(), h: hashData(res.sesudah[1].data) };
      Sesi.terapkanBoot(boot.data);
      return boot.data;
    });
  },
  keluar: function () { this.hapus(); App.tampilMasuk(); }
};
var HST = {};   // state filter per halaman (bertahan saat pindah menu)
function hst(id, def) { if (!HST[id]) HST[id] = Object.assign({}, def || {}); return HST[id]; }

/* ---------- status koneksi ---------- */
var Status = {
  el: null,
  online: function (ya) { if (!this.el) this.el = document.getElementById('offline'); if (this.el) this.el.hidden = ya !== false && navigator.onLine; }
};
window.addEventListener('online', function () { Status.online(true); if (window.Offline) Offline.kirimSemua(); });
window.addEventListener('offline', function () { Status.online(false); });

/* ---------- komponen UI ---------- */
var _tt;
function toast(msg, jenis) {
  var t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.className = 'toast' + (jenis ? ' ' + jenis : ''); t.innerHTML = (jenis === 'ok' ? ik('ok', 's') : jenis === 'err' ? ik('awas', 's') : '') + '<span>' + esc(msg) + '</span>'; t.hidden = false;
  clearTimeout(_tt); _tt = setTimeout(function () { t.hidden = true; }, jenis === 'err' ? 4200 : 2600);
}
function gagal(e) { toast(e && e.message ? e.message : 'Terjadi kesalahan.', 'err'); }

var Lembar = {
  buka: function (o) {
    var ovl = document.createElement('div'); ovl.className = 'ovl';
    ovl.innerHTML = '<div class="sheet' + (o.lebar ? ' lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="grab"></div><div class="sh"><h3>' + esc(o.judul) + '</h3><button class="btn ik sm o" data-tutup aria-label="Tutup">' + ik('x', 's') + '</button></div><div class="sb2"></div>' + (o.tombol && o.tombol.length ? '<div class="sf"></div>' : '') + '</div>';
    var badan = $('.sb2', ovl);
    if (typeof o.isi === 'string') badan.innerHTML = o.isi; else if (o.isi) badan.appendChild(o.isi);
    var api = { el: ovl, badan: badan, tutup: function () { ovl.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); } };
    (o.tombol || []).forEach(function (b) {
      var bt = document.createElement('button'); bt.className = 'btn ' + (b.kelas || 'o'); bt.type = 'button'; bt.innerHTML = b.label;
      bt.onclick = function () { if (!b.aksi) return api.tutup(); var r = b.aksi(api, bt); if (r && r.then) { bt.classList.add('sibuk'); r.then(function (x) { bt.classList.remove('sibuk'); if (x !== false) api.tutup(); }, function (e) { bt.classList.remove('sibuk'); gagal(e); }); } else if (r !== false) api.tutup(); };
      $('.sf', ovl).appendChild(bt);
    });
    var esc_ = function (e) { if (e.key === 'Escape') api.tutup(); };
    ovl.addEventListener('click', function (e) { if (e.target === ovl || e.target.closest('[data-tutup]')) api.tutup(); });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(ovl);
    var f = $('input,select,textarea', badan); if (f && window.innerWidth > 720) setTimeout(function () { f.focus(); }, 60);
    return api;
  }
};
function konfirmasi(judul, pesan, label, kelas) {
  return new Promise(function (ok) {
    Lembar.buka({ judul: judul, isi: '<p class="muted" style="margin:0">' + pesan + '</p>', tombol: [{ label: 'Batal', aksi: function () { ok(false); } }, { label: label || 'Ya, lanjutkan', kelas: kelas || 'p', aksi: function () { ok(true); } }], saatTutup: function () { ok(false); } });
  });
}
function mintaTeks(judul, label, wajib) {
  return new Promise(function (ok) {
    var l = Lembar.buka({ judul: judul, isi: '<div class="fm"><label class="fld"><span>' + esc(label) + '</span><textarea class="inp" id="mtTeks"></textarea></label></div>', tombol: [{ label: 'Batal', aksi: function () { ok(null); } }, { label: 'Kirim', kelas: 'p', aksi: function (a) { var v = $('#mtTeks', a.el).value.trim(); if (wajib && !v) { toast('Wajib diisi', 'err'); return false; } ok(v); } }], saatTutup: function () { ok(null); } });
  });
}

/* Formulir generik: fields [{k,label,type,opsi,wajib,bantuan,penuh,min,max,step,ph}] */
var Form = {
  html: function (fields, nilai) {
    nilai = nilai || {};
    var baris = [], buf = [];
    var f1 = function (f) {
      var v = nilai[f.k] !== undefined && nilai[f.k] !== null ? nilai[f.k] : (f.def !== undefined ? f.def : ''), id = 'f_' + f.k, wajib = f.wajib ? ' *' : '';
      if (f.type === 'checkbox') return '<label class="cek" data-k="' + f.k + '"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (v === true || v === 'true' || (v === '' && f.def) ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
      var inp;
      if (f.type === 'select') inp = '<select class="inp" id="' + id + '" name="' + f.k + '">' + (f.kosong !== false ? '<option value="">' + esc(f.kosong || '— Pilih —') + '</option>' : '') + (f.opsi || []).map(function (o) { var ov = typeof o === 'object' ? o.v : o, ol = typeof o === 'object' ? o.l : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
      else if (f.type === 'textarea') inp = '<textarea class="inp" id="' + id + '" name="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
      else if (f.type === 'file') inp = '<input class="inp" type="file" id="' + id + '" name="' + f.k + '" accept="' + (f.accept || 'image/*') + '"' + (f.capture ? ' capture="environment"' : '') + '>';
      else inp = '<input class="inp" id="' + id + '" name="' + f.k + '" type="' + (f.type === 'rupiah' ? 'text' : f.type || 'text') + '"' + (f.type === 'rupiah' ? ' inputmode="numeric" data-rupiah' : '') + ' value="' + esc(f.type === 'rupiah' && v !== '' ? angka(v) : v) + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + ' placeholder="' + esc(f.ph || '') + '"' + (f.ro ? ' readonly' : '') + ' autocomplete="off">';
      return '<label class="fld" data-k="' + f.k + '"><span>' + esc(f.label) + wajib + '</span>' + inp + (f.bantuan ? '<small>' + f.bantuan + '</small>' : '') + '<em class="err" hidden></em></label>';
    };
    fields.forEach(function (f) {
      if (f.judul) { if (buf.length) { baris.push('<div class="g2">' + buf.join('') + '</div>'); buf = []; } baris.push('<div class="tebal" style="margin-top:6px">' + esc(f.judul) + '</div>' + (f.ket ? '<p class="muted kecil" style="margin:2px 0 4px">' + esc(f.ket) + '</p>' : '')); return; }
      if (f.penuh || f.type === 'textarea' || f.type === 'checkbox') { if (buf.length) { baris.push('<div class="g2">' + buf.join('') + (buf.length === 1 ? '<span></span>' : '') + '</div>'); buf = []; } baris.push(f1(f)); }
      else { buf.push(f1(f)); if (buf.length === 2) { baris.push('<div class="g2">' + buf.join('') + '</div>'); buf = []; } }
    });
    if (buf.length) baris.push('<div class="g2">' + buf.join('') + '<span></span></div>');
    return '<form class="fm" novalidate>' + baris.join('') + '<button type="submit" hidden></button></form>';
  },
  baca: function (el, fields) {
    var d = {};
    var tunggu = [];
    fields.forEach(function (f) {
      if (f.judul) return;
      var i = el.querySelector('[name="' + f.k + '"]'); if (!i) return;
      if (f.type === 'checkbox') d[f.k] = i.checked;
      else if (f.type === 'rupiah') d[f.k] = Number(String(i.value).replace(/\D/g, '')) || 0;
      else if (f.type === 'number') d[f.k] = i.value === '' ? '' : Number(i.value);
      else if (f.type === 'file') { if (i.files && i.files[0]) tunggu.push(berkasKeDataUrl(i.files[0], f.k === 'lampiran' ? 1400 : 900).then(function (u) { d[f.k] = u; })); }
      else d[f.k] = i.value.trim();
    });
    return Promise.all(tunggu).then(function () { return d; });
  },
  galat: function (el, e) {
    $$('.fld', el).forEach(function (f) { f.classList.remove('salah'); var m = $('.err', f); if (m) m.hidden = true; });
    if (e && e.fields) Object.keys(e.fields).forEach(function (k) { var f = el.querySelector('.fld[data-k="' + k + '"]'); if (f) { f.classList.add('salah'); var m = $('.err', f); m.textContent = e.fields[k]; m.hidden = false; } });
  },
  /* o: {judul, fields, nilai, simpan(data) → Promise, label, lebar, setelah(hasil), tambahan(el)} */
  buka: function (o) {
    var l = Lembar.buka({
      judul: o.judul, lebar: o.lebar, isi: Form.html(o.fields, o.nilai) + (o.catatan || ''),
      tombol: [{ label: 'Batal' }, { label: o.label || 'Simpan', kelas: 'p', aksi: function (api) {
        var form = $('form', api.el);
        return Form.baca(form, o.fields).then(function (d) {
          var kurang = o.fields.filter(function (f) { return f.wajib && (d[f.k] === '' || d[f.k] === undefined); });
          if (kurang.length) { var e = { fields: {} }; kurang.forEach(function (f) { e.fields[f.k] = 'Wajib diisi'; }); Form.galat(form, e); toast('Lengkapi isian yang ditandai.', 'err'); return false; }
          if (o.nilai && o.nilai.id) d.id = o.nilai.id;
          return o.simpan(d).then(function (h) { if (o.setelah) o.setelah(h, d); return true; }, function (e) { Form.galat(form, e); gagal(e); return false; });
        });
      } }]
    });
    $$('[data-rupiah]', l.el).forEach(function (i) { i.addEventListener('input', function () { var n = i.value.replace(/\D/g, ''); i.value = n ? angka(n) : ''; }); });
    $('form', l.el).addEventListener('submit', function (e) { e.preventDefault(); $('.sf .btn.p', l.el).click(); });
    if (o.tambahan) o.tambahan(l.el, l);
    return l;
  }
};
function berkasKeDataUrl(file, maks) {
  return new Promise(function (ok, no) {
    if (file.type === 'application/pdf') { if (file.size > 2e6) return no(new ApiError('VALIDATION', 'PDF maksimal 2 MB.')); var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(file); return; }
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () { var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.75)); };
    img.onerror = function () { no(new ApiError('VALIDATION', 'Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}

/* Tabel responsif: tabel di desktop, kartu di HP. o: {kolom, baris, cari:[k], chips:{k, opsi}, perHal, kartu(r), klik(r), kosong, urut} */
function Tabel(el, o) {
  var st = { q: '', chip: '', hal: 1, urut: o.urut || null, naik: false };
  if (o.state) Object.assign(st, o.state);
  var api = { baris: o.baris || [] };
  el.innerHTML = '<div class="row tbl-ctrl" style="margin-bottom:12px">' + (o.cari ? '<label class="search grow" style="min-width:220px">' + ik('search', 's') + '<input type="search" placeholder="' + esc(o.phCari || 'Cari…') + '" aria-label="Cari"></label>' : '') + '<div class="chips"></div></div><div class="tbl-w hanya-d"></div><div class="mc hanya-m"></div><div class="pg"></div>';
  var inp = $('input', el);
  if (inp) { inp.value = st.q; inp.addEventListener('input', debounce(function () { st.q = inp.value.toLowerCase(); st.hal = 1; gambar(); if (o.state) o.state.q = st.q; }, 120)); }
  function cocokChip(x, c) { return o.chips.cocok ? o.chips.cocok(x, c) : String(x[o.chips.k]) === c; }
  function cocokCari(x) { return !st.q || !o.cari || o.cari.some(function (k) { return String(x[k] == null ? '' : x[k]).toLowerCase().indexOf(st.q) > -1; }); }
  /* v1.5.11: saringan dropdown yang bisa digabung. o.saring: {kelompok:[{k, label, awal, opsi:[[nilai, label]], hitungAwal}], cocok(x, k, nilai), tersembunyi:{k, nilai, label}, ubah(f)}
     Tiap angka = jumlah baris bila pilihan itu dipakai bersama saringan lain & pencarian yang sedang aktif. */
  var sg = o.saring;
  if (sg) {
    if (!st.f) st.f = {}; if (o.state) o.state.f = st.f;
    var wd = document.createElement('div'); wd.className = 'srg-w';
    wd.innerHTML = sg.kelompok.map(function (g) { return '<label class="srg"><span>' + esc(g.label) + '</span><select data-sk="' + g.k + '"><option value=""></option>' + g.opsi.map(function (p) { return '<option value="' + esc(p[0]) + '"></option>'; }).join('') + '</select></label>'; }).join('') + '<button type="button" class="lnk srg-x" data-sx hidden>Hapus saringan</button>';
    $('.chips', el).replaceWith(wd);
    wd.addEventListener('change', function (e) { var k = e.target.getAttribute('data-sk'); if (k) setSaring(k, e.target.value); });
  }
  function setSaring(k, v) { if (k) st.f[k] = v; else sg.kelompok.forEach(function (g) { st.f[g.k] = ''; }); st.hal = 1; gambar(); if (sg.ubah) sg.ubah(st.f); }
  function adaSaring() { return sg.kelompok.some(function (g) { return st.f[g.k]; }); }
  function cocokSaring(x, lewat) { return sg.kelompok.every(function (g) { return g.k === lewat || sg.cocok(x, g.k, st.f[g.k] || ''); }); }
  function gambarSaring() {
    sg.kelompok.forEach(function (g) {
      var s = $('[data-sk="' + g.k + '"]', wd), calon = api.baris.filter(function (x) { return cocokSaring(x, g.k) && cocokCari(x); });
      var n = function (v) { return ' (' + calon.filter(function (x) { return sg.cocok(x, g.k, v); }).length + ')'; };
      s.options[0].textContent = g.awal + (g.hitungAwal ? n('') : '');
      g.opsi.forEach(function (p, i) { s.options[i + 1].textContent = p[1] + n(p[0]); });
      s.value = st.f[g.k] || ''; if (s.selectedIndex < 0) { st.f[g.k] = ''; s.value = ''; }
      s.classList.toggle('on', !!st.f[g.k]);
    });
    $('[data-sx]', wd).hidden = !adaSaring();
  }
  function catatanSaring() {   // baris yang disembunyikan pilihan awal (mis. karyawan nonaktif) tetap bisa dibuka
    var t = sg.tersembunyi; if (!t || st.f[t.k]) return '';
    var n = api.baris.filter(function (x) { return sg.cocok(x, t.k, t.nilai) && cocokSaring(x, t.k) && cocokCari(x); }).length; if (!n) return '';
    return '<div class="tbl-sembunyi muted kecil">' + n + ' ' + esc(t.label) + (st.q || adaSaring() ? ' yang cocok' : '') + ' tidak ditampilkan. <button type="button" class="lnk" data-sn>Lihat ' + esc(t.nilai) + '</button></div>';
  }
  var dasar = o.chips && o.chips.semua;   // v1.5.10: baris yang tampil di "Semua" (mis. hanya karyawan aktif)
  function catatanSembunyi() {
    if (sg) return catatanSaring();   // baris yang tidak masuk "Semua" tetap bisa dibuka lewat chip-nya
    var t = o.chips && o.chips.tersembunyi; if (!dasar || !t || st.chip) return '';
    var n = api.baris.filter(function (x) { return !dasar(x) && cocokCari(x); }).length; if (!n) return '';
    return '<div class="tbl-sembunyi muted kecil">' + n + ' ' + esc(t.label) + (st.q ? ' cocok dengan pencarian' : '') + ' tidak ditampilkan. <button type="button" class="lnk" data-c="' + esc(t.chip) + '">Lihat ' + esc(t.chip) + '</button></div>';
  }
  function saring() {
    var r = api.baris;
    if (st.chip && o.chips) r = r.filter(function (x) { return cocokChip(x, st.chip); });
    else if (dasar) r = r.filter(dasar);
    if (sg) r = r.filter(function (x) { return cocokSaring(x); });
    if (st.q && o.cari) r = r.filter(cocokCari);
    if (st.urut) { var k = st.urut, n = st.naik ? 1 : -1; r = r.slice().sort(function (a, b) { var x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * n; }); }
    return r;
  }
  function gambar() {
    var r = saring(), per = o.perHal || 20, hal = Math.max(1, Math.ceil(r.length / per)); if (st.hal > hal) st.hal = hal;
    var tampil = r.slice((st.hal - 1) * per, st.hal * per);
    if (sg) { gambarSaring(); if (!r.length) { api.tampil = []; api.tersaring = r; } }
    if (o.chips) {
      var cnt = {}; o.chips.opsi.forEach(function (c) { cnt[c] = api.baris.filter(function (x) { return cocokChip(x, c); }).length; });
      $('.chips', el).innerHTML = '<button class="chip' + (!st.chip ? ' on' : '') + '" data-c="">Semua<span class="n">' + (dasar ? api.baris.filter(dasar).length : api.baris.length) + '</span></button>' + o.chips.opsi.filter(function (c) { return cnt[c]; }).map(function (c) { return '<button class="chip' + (st.chip === c ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '<span class="n">' + cnt[c] + '</span></button>'; }).join('');
    }
    if (!r.length) { $('.tbl-w', el).innerHTML = ''; $('.mc', el).innerHTML = ''; $('.pg', el).innerHTML = '<div class="kosong" style="width:100%">' + (sg && (st.q || adaSaring()) ? '<b>Tidak ada yang cocok</b><br><span class="kecil">Ubah pencarian atau saringannya.</span>' : o.kosong || '<b>Belum ada data</b>') + catatanSembunyi() + '</div>'; return; }
    $('.tbl-w', el).innerHTML = '<table class="tbl"><thead><tr>' + o.kolom.map(function (c) { return '<th data-k="' + (c.sort === false ? '' : c.k) + '" class="' + (c.r ? 'r ' : '') + (st.urut === c.k ? 'urut' + (st.naik ? ' naik' : '') : '') + '">' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      tampil.map(function (x, i) { return '<tr data-i="' + i + '"' + (o.klik ? ' style="cursor:pointer"' : '') + '>' + o.kolom.map(function (c) { return '<td' + (c.r ? ' class="r"' : '') + '>' + (c.render ? c.render(x) : esc(x[c.k])) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    $('.mc', el).innerHTML = tampil.map(function (x, i) { return '<div class="it" data-i="' + i + '">' + (o.kartu ? o.kartu(x) : o.kolom.map(function (c) { return '<div class="kv"><span>' + esc(c.label) + '</span><span>' + (c.render ? c.render(x) : esc(x[c.k])) + '</span></div>'; }).join('')) + '</div>'; }).join('');
    var nav = '';
    if (hal > 1) { nav = '<div class="row"><button data-h="' + (st.hal - 1) + '"' + (st.hal === 1 ? ' disabled' : '') + '>‹</button>'; for (var h = 1; h <= hal; h++) { if (h === 1 || h === hal || Math.abs(h - st.hal) <= 1) nav += '<button data-h="' + h + '" class="' + (h === st.hal ? 'on' : '') + '">' + h + '</button>'; else if (Math.abs(h - st.hal) === 2) nav += '<span>…</span>'; } nav += '<button data-h="' + (st.hal + 1) + '"' + (st.hal === hal ? ' disabled' : '') + '>›</button></div>'; }
    $('.pg', el).innerHTML = '<span>Menampilkan ' + ((st.hal - 1) * per + 1) + '–' + Math.min(st.hal * per, r.length) + ' dari ' + r.length + '</span>' + nav + catatanSembunyi();
    api.tampil = tampil; api.tersaring = r;
  }
  el.addEventListener('click', function (e) {
    if (sg && e.target.closest('[data-sx]')) { setSaring(''); $('select', wd).focus(); return; }
    if (sg && e.target.closest('[data-sn]')) return setSaring(sg.tersembunyi.k, sg.tersembunyi.nilai);
    var c = e.target.closest('.chip, .lnk'); if (c && c.hasAttribute('data-c')) { st.chip = c.getAttribute('data-c'); st.hal = 1; if (o.state) o.state.chip = st.chip; return gambar(); }
    var h = e.target.closest('[data-h]'); if (h) { st.hal = +h.getAttribute('data-h'); return gambar(); }
    var th = e.target.closest('th[data-k]'); if (th && th.getAttribute('data-k')) { var k = th.getAttribute('data-k'); st.naik = st.urut === k ? !st.naik : true; st.urut = k; return gambar(); }
    if (e.target.closest('button, a, input, label')) return;
    var row = e.target.closest('[data-i]'); if (row && o.klik && api.tampil) o.klik(api.tampil[+row.getAttribute('data-i')]);
  });
  api.set = function (b) { api.baris = b || []; gambar(); };
  api.tersaringSemua = function () { return saring(); };
  gambar();
  return api;
}

/* Grafik SVG buatan sendiri (tanpa pustaka) */
function ring(persen, uk, tebal, warna, label) {
  uk = uk || 124; tebal = tebal || 12; var r = (uk - tebal) / 2, kel = 2 * Math.PI * r, p = Math.max(0, Math.min(100, persen || 0));
  return '<div class="ring" role="img" aria-label="' + esc(label || ('Persentase ' + p + '%')) + '"><svg width="' + uk + '" height="' + uk + '"><circle cx="' + uk / 2 + '" cy="' + uk / 2 + '" r="' + r + '" stroke="var(--primary-soft)" stroke-width="' + tebal + '"/><circle cx="' + uk / 2 + '" cy="' + uk / 2 + '" r="' + r + '" stroke="' + (warna || 'var(--primary)') + '" stroke-width="' + tebal + '" stroke-dasharray="' + kel + '" stroke-dashoffset="' + (kel * (1 - p / 100)) + '"/></svg><span class="lbl" style="font-size:' + Math.round(uk / 6.4) + 'px">' + Math.round(p) + '%</span></div>';
}
function grafikGaris(data, o) {
  o = o || {}; var W = 640, H = o.tinggi || 200, pl = 34, pr = 10, pt = 14, pb = 28, maks = o.maks || Math.max.apply(null, data.map(function (d) { return d.v || 0; }).concat([1]));
  var x = function (i) { return pl + (data.length < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (data.length - 1)); }, y = function (v) { return pt + (H - pt - pb) * (1 - (v || 0) / maks); };
  var titik = data.map(function (d, i) { return d.v == null ? null : [x(i), y(d.v)]; }).filter(Boolean);
  var garis = titik.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
  var area = titik.length ? garis + ' L' + titik[titik.length - 1][0] + ' ' + (H - pb) + ' L' + titik[0][0] + ' ' + (H - pb) + ' Z' : '';
  var grid = [0, .5, 1].map(function (f) { var v = maks * f; return '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--border)" stroke-dasharray="3 5"/><text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + (o.satuan || '') + '</text>'; }).join('');
  var lbl = data.map(function (d, i) { var step = Math.ceil(data.length / 10); return i % step === 0 || i === data.length - 1 ? '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text>' : ''; }).join('');
  var dots = titik.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="var(--surface)" stroke="var(--primary)" stroke-width="2.5"><title>' + esc(data[i].label + ': ' + data[i].v + (o.satuan || '')) + '</title></circle>'; }).join('');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik garis') + '"><defs><linearGradient id="gA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5B5BF2" stop-opacity=".22"/><stop offset="1" stop-color="#5B5BF2" stop-opacity="0"/></linearGradient></defs>' + grid + '<path d="' + area + '" fill="url(#gA)"/><path d="' + garis + '" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + dots + lbl + '</svg>';
}
var WARNA = ['#5B5BF2', '#22C55E', '#F59E0B', '#EC4899', '#38BDF8', '#94A3B8', '#EF4444'];
function donat(data, o) {
  o = o || {}; var tot = data.reduce(function (s, d) { return s + (d.v || 0); }, 0) || 1, uk = 168, r = 62, t = 22, kel = 2 * Math.PI * r, off = 0;
  var seg = data.map(function (d, i) { var p = (d.v || 0) / tot, s = '<circle cx="84" cy="84" r="' + r + '" fill="none" stroke="' + (d.warna || WARNA[i % WARNA.length]) + '" stroke-width="' + t + '" stroke-dasharray="' + (p * kel) + ' ' + kel + '" stroke-dashoffset="' + (-off * kel) + '"><title>' + esc(d.label + ': ' + Math.round(p * 100) + '%') + '</title></circle>'; off += p; return s; }).join('');
  var leg = data.map(function (d, i) { return '<div><i style="background:' + (d.warna || WARNA[i % WARNA.length]) + '"></i>' + esc(d.label) + '<b>' + Math.round((d.v || 0) / tot * 100) + '%</b></div>'; }).join('');
  return '<div class="row nw" style="gap:18px;align-items:center"><svg width="' + uk + '" height="' + uk + '" viewBox="0 0 168 168" role="img" aria-label="' + esc(o.label || 'Grafik donat') + '" style="transform:rotate(-90deg);flex-shrink:0;max-width:44%">' + seg + '</svg><div class="leg grow">' + leg + '</div></div>';
}
function batangH(data, o) {
  o = o || {}; var maks = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([1]));
  return '<div class="hbar">' + data.map(function (d, i) { return '<div class="r"><div class="row"><span>' + esc(d.label) + '</span><b>' + (o.uang ? rp(d.v) : angka(d.v) + (o.satuan || '')) + '</b></div><div class="bar-p"><i style="width:' + Math.max(2, d.v / maks * 100) + '%;background:' + (d.warna || WARNA[i % WARNA.length]) + '"></i></div></div>'; }).join('') + '</div>';
}
function kosong(judul, sub, ikon) { return '<div class="kosong"><div class="tile t-ungu">' + ik(ikon || 'note', 'l') + '</div><b>' + esc(judul) + '</b>' + (sub ? '<span class="kecil">' + sub + '</span>' : '') + '</div>'; }

/* ---------- unduhan ---------- */
function unduhBlob(blob, nama) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }
function unduhB64(b64, nama, mime) { var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); unduhBlob(new Blob([arr], { type: mime || 'application/pdf' }), nama); }
/* v1.5: huruf kapital otomatis di awal setiap kata saat mengisi form (semua halaman, termasuk form buatan khusus).
 * Dilewati: email, sandi, angka/rupiah, tanggal/jam, telepon, pencarian, serta nomor & kode (NIK, No. KTP/rekening/BPJS,
 * nomor surat, format penomoran, token). Isian panjang (isi surat, catatan, alasan, keperluan, pesan) → awal kalimat saja.
 * Atribut data-kapital="tidak|kata|kalimat" bisa memaksa perilaku. */
var KAPITAL = {
  tipeLewat: /^(email|password|tel|url|number|date|datetime-local|time|month|week|search|hidden|file|checkbox|radio|color|range)$/,
  namaLewat: /^(NIK|NIP|NPWP|Nomor|Format|Kode|Username|Token|Lat|Lng|Radius)|^No[A-Z]|(Email|Sandi|Password|Token|Kode|URL|Url|_ID|ID)$|^(EMAIL|KODE|FONNTE|GAS|AIRTABLE|SESSION)/,
  namaKalimat: /^(Isi|Catatan|Alasan|Keperluan|Pesan|Keterangan|Deskripsi|Checklist)$/i,
  mode: function (el) {
    if (!el || el.readOnly || el.disabled) return '';
    var tag = el.tagName, n = el.name || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return '';
    var paksa = el.getAttribute('data-kapital'); if (paksa) return paksa === 'tidak' ? '' : paksa;
    if (tag === 'INPUT' && KAPITAL.tipeLewat.test(el.type || 'text')) return '';
    if (/^(numeric|decimal|tel|email|url)$/.test(el.inputMode || '') || el.hasAttribute('data-rupiah') || el.hasAttribute('data-n')) return '';
    if (n && KAPITAL.namaLewat.test(n)) return '';
    if (/sandi|password|pass|pin/i.test(n + ' ' + (el.id || '')) || /password/i.test(el.autocomplete || '') || el.hasAttribute('data-sandi')) return '';   // kolom sandi tidak pernah dibesarkan, juga saat ditampilkan (tombol mata)
    if (/^cari/i.test(el.placeholder || '') || el.closest('.search')) return '';
    return KAPITAL.namaKalimat.test(n) || (tag === 'TEXTAREA' && !n) ? 'kalimat' : 'kata';
  },
  terap: function (el, selesai) {
    var m = KAPITAL.mode(el); if (!m || !window.CC || !CC.hurufKapital) return;
    var v = el.value, nv = CC.hurufKapital(v, m === 'kalimat', selesai); if (nv === v || nv.length !== v.length) return;
    var a = el.selectionStart, b = el.selectionEnd; el.value = nv; try { el.setSelectionRange(a, b); } catch (e) { /* tipe tanpa seleksi */ }
  }
};
document.addEventListener('input', function (e) { if (!e.isComposing) KAPITAL.terap(e.target); }, true);
document.addEventListener('compositionend', function (e) { KAPITAL.terap(e.target); }, true);
document.addEventListener('change', function (e) { KAPITAL.terap(e.target, true); }, true);   // keluar dari kolom: singkatan → huruf besar
/* v1.5.2: Segarkan data dari Airtable (admin): server membuang cache lalu membaca ulang; layar dimuat ulang dari data baru */
function segarkanData(btn) {
  if (btn && btn.classList.contains('sibuk')) return;
  if (btn) btn.classList.add('sibuk');
  return T('sistem.segarkan', {}, { batasMs: 120000 }).then(function (r) {
    if (btn) btn.classList.remove('sibuk');
    Data.hapusSemua(); Router.tampilkan(true);
    var t = (r && r.tabel) || [], kar = t.filter(function (x) { return x.tabel === 'Karyawan'; })[0], masalah = t.filter(function (x) { return x.tanpaId; });
    if (!masalah.length) return toast('Data disegarkan dari Airtable' + (kar ? ' · ' + kar.jumlah + ' karyawan' : ''), 'ok');
    Lembar.buka({ judul: 'Data disegarkan, ada baris tanpa id', isi: '<p class="muted" style="margin:0 0 10px">Baris berikut diisi langsung di Airtable tanpa kolom <b>id</b>, sehingga belum bisa dibuka di aplikasi. Isi kolom <b>id</b> di Airtable (untuk karyawan: <code>KRY-</code> + NIK, mis. <code>KRY-240201003</code>), lalu tekan Segarkan lagi.</p>' +
      masalah.map(function (x) { return '<div class="kv"><span class="k">' + esc(x.label.charAt(0).toUpperCase() + x.label.slice(1)) + '</span><span class="v">' + x.tanpaId + ' baris: ' + esc(x.contoh.join(', ')) + (x.tanpaId > x.contoh.length ? ', …' : '') + '</span></div>'; }).join(''),
      tombol: [{ label: 'Tutup', kelas: 'p' }] });
  }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
}
var TOMBOL_SEGAR = function (kelas) { return Sesi.peran() === 'admin' && Sesi.punya('pengaturan') ? '<button class="' + (kelas || 'ib') + '" type="button" data-segar aria-label="Segarkan data dari Airtable" title="Segarkan data dari Airtable">' + ik('refresh') + '</button>' : ''; };
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-segar]'); if (b) { e.preventDefault(); segarkanData(b); } });
function cetakHTML(html) {
  var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
  setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); }, 250);
}
function unduhDok(jenis, id, btn) {
  if (btn) btn.classList.add('sibuk');
  return T('dok.unduh', { jenis: jenis, id: id }, { diam: true }).then(function (r) {
    if (btn) btn.classList.remove('sibuk');
    if (r.data) { unduhB64(r.data, r.nama); toast('Dokumen diunduh', 'ok'); } else if (r.html) { cetakHTML(r.html); toast(r.pratinjau ? 'Pratinjau draf — pilih "Simpan sebagai PDF"' : 'Pilih "Simpan sebagai PDF" di jendela cetak'); }
  }, function (e) { if (btn) btn.classList.remove('sibuk'); if (e.code === 'NOT_READY') { toast(e.message); kurasNotif(); } else gagal(e); });
}
/* XLSX minimal (ZIP tanpa kompresi + SpreadsheetML) — tanpa pustaka luar */
var XLSX = {
  crcT: null,
  crc: function (b) { if (!this.crcT) { this.crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this.crcT[n] = c >>> 0; } } var x = -1; for (var i = 0; i < b.length; i++) x = (x >>> 8) ^ this.crcT[(x ^ b[i]) & 255]; return (x ^ -1) >>> 0; },
  zip: function (files) {
    var enc = new TextEncoder(), parts = [], cd = [], off = 0;
    var u16 = function (v) { return [v & 255, (v >> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; };
    files.forEach(function (f) {
      var nm = enc.encode(f.n), d = enc.encode(f.d), c = XLSX.crc(d);
      var h = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0), u16(0), u16(0), u16(0), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array(h), nm, d);
      cd.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(c), u32(d.length), u32(d.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + d.length;
    });
    var cdLen = cd.reduce(function (s, x) { return s + x.length; }, 0);
    return new Blob(parts.concat(cd, [new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(files.length), u16(files.length), u32(cdLen), u32(off), u16(0)))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },
  unduh: function (nama, kolom, baris) {
    var x = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
    var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    var sel = function (v, r, c, gaya) { var ref = col(c) + r; return typeof v === 'number' && isFinite(v) ? '<c r="' + ref + '"' + (gaya ? ' s="' + gaya + '"' : '') + '><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + (gaya ? ' s="' + gaya + '"' : '') + '><is><t>' + x(v) + '</t></is></c>'; };
    var rows = '<row r="1">' + kolom.map(function (k, c) { return sel(k.label, 1, c, 1); }).join('') + '</row>' + baris.map(function (b, i) { return '<row r="' + (i + 2) + '">' + kolom.map(function (k, c) { var v = b[k.k]; return sel(k.uang || k.angka ? Number(v) || 0 : v, i + 2, c, k.uang ? 2 : 0); }).join('') + '</row>'; }).join('');
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + kolom.map(function (k, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (k.uang ? 16 : 20) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + rows + '</sheetData></worksheet>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Rp&quot; #,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E7FD"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var blob = this.zip([
      { n: '[Content_Types].xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { n: '_rels/.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { n: 'xl/workbook.xml', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { n: 'xl/_rels/workbook.xml.rels', d: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { n: 'xl/styles.xml', d: styles },
      { n: 'xl/worksheets/sheet1.xml', d: sheet }
    ]);
    unduhBlob(blob, nama.replace(/[^\w\- ]/g, '_') + '.xlsx');
  }
};
function eksporPDF(judul, sub, kolom, baris, btn) {
  if (btn) btn.classList.add('sibuk');
  return T('laporan.pdf', { judul: judul, sub: sub, kolom: kolom, baris: baris.slice(0, 2000) }, { diam: true }).then(function (r) {
    if (btn) btn.classList.remove('sibuk');
    if (r.data) unduhB64(r.data, r.nama); else if (r.html) cetakHTML(r.html);
  }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
}

/* ---------- router instan ---------- */
var Halaman = {};
var Router = {
  seq: 0, saatIni: '', el: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function () { var h = (location.hash || '').replace(/^#\/?/, ''), p = h.split('?'), q = {}; (p[1] || '').split('&').forEach(function (kv) { if (!kv) return; var x = kv.split('='); q[decodeURIComponent(x[0])] = decodeURIComponent(x[1] || ''); }); return { id: p[0] || 'beranda', q: q }; },
  ke: function (id, q) { var s = '#/' + id + (q ? '?' + Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&') : ''); if (location.hash === s) this.tampilkan(); else location.hash = s; },
  tampilkan: function (diam) {
    var r = this.urai(), self = this, def = Halaman[r.id];
    if (!def || (def.menu !== false && !Sesi.punya(r.id) && r.id !== 'beranda')) { if (r.id !== 'beranda') return this.ke('beranda'); def = Halaman.beranda; }
    if (!diam && this._bersih) { try { this._bersih(); } catch (e) { } this._bersih = null; }
    var seq = ++this.seq, wadah = document.getElementById('isi'); if (!wadah) return;
    var ganti = this.saatIni !== r.id + JSON.stringify(r.q); this.saatIni = r.id + JSON.stringify(r.q);
    Shell.tandai(r.id);
    var el = document.createElement('div'); el.className = 'isi-hal';
    var dels = [], ctx = { el: el, q: r.q, id: r.id, basi: function () { return seq !== self.seq; }, nanti: function (fn) { setTimeout(function () { if (seq === self.seq) fn(); }, 0); }, bersih: function (fn) { self._bersih = fn; }, on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); } };
    var skel = !diam && setTimeout(function () { if (seq === self.seq) { wadah.innerHTML = Shell.kerangka(def.kerangka); } }, 90);
    if (diam) wadah.classList.add('memuat-ulang');
    var y = window.scrollY;
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(skel); wadah.classList.remove('memuat-ulang');
      if (seq !== self.seq) return;
      if (diam) el.classList.remove('isi-hal');
      wadah.innerHTML = ''; wadah.appendChild(el);
      document.title = (def.judul ? def.judul + ' · ' : '') + 'PT. Mega Corindo Asia';
      if (diam) window.scrollTo(0, y); else if (ganti) window.scrollTo(0, 0);
      if (ctx._setelah) ctx._setelah.forEach(function (f) { f(); });
    }, function (e) {
      clearTimeout(skel); wadah.classList.remove('memuat-ulang');
      if (seq !== self.seq) return;
      wadah.innerHTML = '<div class="card mt2">' + kosong('Gagal memuat halaman', esc(e.message || ''), 'awas') + '<div class="row" style="justify-content:center"><button class="btn p" onclick="Router.tampilkan()">' + ik('refresh', 's') + ' Coba lagi</button></div></div>';
    });
  },
  segarkanDiam: debounce(function () { var d = Halaman[Router.urai().id]; if (!document.querySelector('.ovl') && !(d && d.tanpaSegarDiam)) Router.tampilkan(true); }, 120),
  muatUlang: function () { Router.tampilkan(true); }
};
window.addEventListener('hashchange', function () { if (API.token && Sesi.boot) Router.tampilkan(); });

/* prefetch berdasarkan niat (kursor/jari mendekati tautan menu) */
var niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
    var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
    if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
    niatTerakhir[id] = Date.now(); Data.prefetch(d.muat({}), true);
  }, { passive: true });
});

/* polling ringan: hanya saat tab terlihat (60 dtk aktif, 180 dtk diam) */
var Poll = {
  aktif: Date.now(), t: null,
  mulai: function () {
    var self = this; ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { self.aktif = Date.now(); }, { passive: true }); });
    var tik = function () { clearTimeout(self.t); var jeda = Date.now() - self.aktif > 120000 ? 180000 : 60000; self.t = setTimeout(function () { if (!document.hidden && API.token && Sesi.boot) Q('notif.inapp', {}, { paksa: true }).then(function (b) { if (b && Sesi.boot && hashData(b) !== hashData(Sesi.boot.badge)) { Sesi.boot.badge = b; Shell.badge(); } }).catch(function () { }); tik(); }, jeda); };
    tik();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tik(); });
  }
};
