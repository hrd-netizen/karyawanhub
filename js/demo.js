/* =====================================================================
 * KaryawanHub — demo.js : ADAPTOR MODE DEMO (dimuat hanya bila GAS_API_URL kosong)
 * Menjalankan logika bisnis yang SAMA dengan server (js/logika/*.js) di peramban,
 * dengan database di memori + localStorage dan latensi buatan 80–140 ms.
 * ===================================================================== */
var Demo = (function () {
  var KUNCI = 'kh_demo_v14', S = null, cache = {}, nq = 0, simpan = null;
  var AKUN = [
    { email: 'rina@contoh.co.id', nama: 'Rina Kusuma', label: 'Admin HRD / Payroll', peran: 'admin', kid: 'KRY-RINA' },
    { email: 'budi@contoh.co.id', nama: 'Budi Santoso', label: 'Atasan / Supervisor', peran: 'atasan', kid: 'KRY-BUDI' },
    { email: 'ahmad@contoh.co.id', nama: 'Ahmad Fauzi', label: 'Karyawan', peran: 'karyawan', kid: 'KRY-AHMAD' },
    { email: 'direktur@contoh.co.id', nama: 'Direktur Utama', label: 'Manajemen (view-only)', peran: 'manajemen', kid: '' }
  ];
  var LOGIKA = ['inti', 'auth', 'karyawan', 'absensi', 'pengajuan', 'payroll', 'resign', 'dokumen', 'surat', 'gaji', 'berkas', 'fitur', 'notif', 'contoh'];
  function muatSkrip(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
  function hashSederhana(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/=+$/, ''); }
  function unb64(s) { return decodeURIComponent(escape(atob(s))); }
  function avatar(nama) { var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#E7E7FD"/><circle cx="120" cy="96" r="44" fill="#A5B4FC"/><rect x="50" y="150" width="140" height="90" rx="60" fill="#A5B4FC"/><text x="120" y="226" font-family="sans-serif" font-size="18" text-anchor="middle" fill="#4338CA">foto contoh</text></svg>'; return 'data:image/svg+xml;base64,' + btoa(svg); }

  var DB = {
    all: function (t) { return S.t[t] = S.t[t] || []; },
    where: function (t, k, v) { return DB.all(t).filter(function (r) { return String(r[k]) === String(v); }); },
    get: function (t, id) { var a = DB.all(t); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; },
    insert: function (t, rows) { var a = DB.all(t); rows.forEach(function (r) { CC.kolom(t).forEach(function (c) { if (r[c.nama] === undefined) r[c.nama] = c.tipe === 'b' ? false : ''; }); a.push(r); }); },
    update: function (t, id, patch) { var r = DB.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); },
    remove: function (t, id) { S.t[t] = DB.all(t).filter(function (r) { return r.id !== id; }); }
  };
  function env() {
    CC.env = {
      db: DB, now: function () { return new Date(); },
      uuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); },
      sign: function (p) { var b = b64(JSON.stringify(p)); return b + '.' + hashSederhana(b + S.rahasia); },
      verify: function (t) { try { var x = String(t || '').split('.'); if (x.length !== 2 || hashSederhana(x[0] + S.rahasia) !== x[1]) return null; return JSON.parse(unb64(x[0])); } catch (e) { return null; } },
      dicabut: function (uid) { return S.rev[uid] || 0; }, cabutSesi: function (uid) { S.rev[uid] = Date.now(); },
      hashPass: function (p, s) { return hashSederhana(p + '|' + s + '|demo'); }, samaAman: function (a, b) { return a === b; },
      sandiAcak: function (n) { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', s = ''; while (s.length < (n || 10)) s += c[Math.floor(Math.random() * c.length)]; return s.replace(/^(.)/, '$1') + '7'; },
      cekDarurat: function () { return false; },
      cacheGet: function (k) { var e = cache[k]; return e && e.x > Date.now() ? e.v : null; }, cachePut: function (k, v, ttl) { cache[k] = { v: String(v), x: Date.now() + (ttl || 600) * 1000 }; },
      lock: function (fn) { var cadangan = JSON.stringify(S.t); try { return fn(); } catch (e) { S.t = JSON.parse(cadangan); throw e; } },
      log: function (s) { console.log('[demo]', s); }, antreanBaru: function () { nq++; }, sisaWaktu: function () { return 1e9; },
      simpanFoto: function (data) { var id = 'FOTO-' + (++S.n); S.f[id] = data; return id; },
      bacaFoto: function (id) { return S.f[id] || avatar(); },
      bacaFile: function (id) { if (!S.f[id]) throw CC.galat('NOT_FOUND', 'Berkas demo tidak ditemukan.'); var v = S.f[id]; return /^data:/.test(v) ? { data: v.split(',')[1] } : { html: v }; },
      simpanBerkas: function (data) { var id = 'BRK-' + (++S.n); S.f[id] = data; return id; },
      gambar: function (id) { return /^data:image/.test(S.f[id] || '') ? S.f[id] : ''; },
      pdfLangsung: function (html, nama) { return { nama: nama, html: html }; },
      rahasiaStatus: function () { return { FONNTE_TOKEN: { ada: false, samaran: '' }, AIRTABLE_TOKEN: { ada: false, samaran: '' }, AIRTABLE_BASE_ID: { ada: false, samaran: '' }, KUOTA_EMAIL: 100 }; },
      simpanRahasia: function (o) { Object.keys(o || {}).forEach(function (k) { if (k !== 'FONNTE_TOKEN') throw CC.galat('FORBIDDEN', 'Kunci ' + k + ' tidak boleh diubah dari aplikasi.'); }); },
      kuras: kuras
    };
  }
  function kuras() {
    var n = 0, m = 0;
    DB.all('Antrian_Tugas').filter(function (t) { return t.Status === 'Antri'; }).forEach(function (t) {
      var job = CC.JOB[t.Jenis];
      if (!job) { t.Status = 'Selesai'; return; }
      var siap = job.siapkan(t); if (!siap) { t.Status = 'Gagal'; return; }
      var id = siap.pakaiFile; if (!id) { id = 'PDF-' + (++S.n); S.f[id] = siap.html; }
      job.selesai(t, id); t.Status = 'Selesai'; n++;
    });
    DB.all('AntrianNotif').filter(function (a) { return a.Status === 'Antri'; }).forEach(function (a) { a.Status = 'Terkirim'; a.Dikirim = CC.waktu(); a.Respon = 'Mode demo: pesan tidak benar-benar dikirim'; m++; });
    return { tugas: n, notif: m, gagal: 0 };
  }
  function seed() {
    S = { t: {}, f: {}, rev: {}, n: 0, rahasia: String(Math.random()).slice(2), dibuat: new Date().toISOString().slice(0, 10) };
    env();
    var d = CC.dataContoh(); Object.keys(d).forEach(function (t) { DB.insert(t, d[t]); });
    CC.migrasiV14();   // v1.4: riwayat gaji awal & snapshot kontrak contoh
    AKUN.forEach(function (a, i) { var salt = 'demo' + i; DB.insert('Pengguna', [{ id: 'USR-' + (a.kid ? a.kid.slice(4) : 'DIR'), Email: a.email, Nama: a.nama, Peran: a.peran, KaryawanID: a.kid, Salt: salt, Hash: CC.env.hashPass('demo1234', salt), Aktif: true }]); });
    /* payroll bulan lalu sudah dikunci, agar slip & laporan langsung terisi */
    var admin = { u: { id: 'USR-RINA', nama: 'Rina Kusuma', peran: 'admin', kid: 'KRY-RINA' } }, lalu = CC.periodeSebelum(CC.periode());
    CC.A['payroll.hitung'].fn(admin, { periode: lalu }); CC.A['payroll.validasi'].fn(admin, { periode: lalu });
    try { CC.A['payroll.kunci'].fn(admin, { periode: lalu }); } catch (e) { DB.update('Payroll_Periode', lalu, { Anomali: '[]', Status: 'Validasi' }); CC.A['payroll.kunci'].fn(admin, { periode: lalu }); }
    CC.A['payroll.hitung'].fn(admin, { periode: CC.periode() });
    CC.A['crm.sync'].fn(admin, {});
    kuras(); DB.all('AntrianNotif').length = 0; S.t.AntrianNotif = []; S.t.Log_Audit = [];
  }
  function simpanNanti() { clearTimeout(simpan); simpan = setTimeout(function () { try { var f = {}; Object.keys(S.f).slice(-25).forEach(function (k) { f[k] = S.f[k]; }); localStorage.setItem(KUNCI, JSON.stringify({ t: S.t, f: f, rev: S.rev, n: S.n, rahasia: S.rahasia, dibuat: S.dibuat })); } catch (e) { console.warn('Demo: penyimpanan penuh', e); } }, 400); }
  function proses(req) {
    nq = 0;
    var res;
    if (req.action === 'batch') res = { ok: true, data: (req.payload.calls || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return CC.handle({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
    else {
      var p = req.payload || {}, sesudah = p._sesudah; delete p._sesudah; delete p._fresh;
      res = CC.handle(req);
      if (res.ok && sesudah) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return CC.handle({ action: c[0], token: tok, payload: c[1] || {} }); }); }
      var a = CC.A[req.action]; if (a && (a.tulis || req.action === 'auth.login' || req.action === 'notif.kuras' || req.action === 'dok.unduh')) simpanNanti();
    }
    res.ms = Math.round(2 + Math.random() * 6); res.v = CC.VERSI; if (nq) res.nq = nq;
    return JSON.parse(JSON.stringify(res));
  }
  return {
    AKUN: AKUN,
    siapkan: function () {
      var chain = Promise.resolve();
      if (!window.CC || !CC.dataContoh) LOGIKA.forEach(function (n) { chain = chain.then(function () { return muatSkrip('./js/logika/' + n + '.js?v=' + VERSI_APP); }); });
      return chain.then(function () {
        var raw = null; try { raw = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { }
        var hari = new Date().toISOString().slice(0, 10);
        if (raw && raw.t && raw.dibuat && raw.dibuat.slice(0, 7) === hari.slice(0, 7)) { S = raw; env(); } else { seed(); simpanNanti(); }
      });
    },
    kirim: function (req) { return jeda(80 + Math.random() * 60).then(function () { return proses(JSON.parse(JSON.stringify(req))); }); },
    reset: function () { try { localStorage.removeItem(KUNCI); } catch (e) { } seed(); simpanNanti(); }
  };
})();
