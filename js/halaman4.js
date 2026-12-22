/* =====================================================================
 * KaryawanHub — halaman4.js (v1.4): paket gaji (gaji proyek, standby, tunjangan tetap), Penyesuaian Gaji
 * bertanggal berlaku, Riwayat Gaji, Kontrak berpaket gaji, Dokumen Karyawan, dan menu BPJS.
 * ===================================================================== */

/* ---------- Paket gaji: editor yang dipakai bersama (tambah karyawan, kontrak, penyesuaian) ---------- */
var TUNJ_KONTRAK = [['Tunjangan Kehadiran', 'Per hari hadir'], ['Tunjangan Transport', 'Per hari hadir'], ['Tunjangan Jabatan', 'Bulanan'], ['Tunjangan Akselerasi', 'Bulanan'], ['Tunjangan Komunikasi', 'Bulanan'], ['Tunjangan Lembur', 'Bulanan']];
var BASIS_BERULANG = ['Bulanan', 'Per hari hadir', 'Per hari proyek', 'Per hari standby'];
var SATUAN = { 'Bulanan': '/bulan', 'Per hari hadir': '/hari hadir', 'Per hari proyek': '/hari proyek', 'Per hari standby': '/hari standby' };
function angkaInput(v) { return Number(String(v == null ? '' : v).replace(/\D/g, '')) || 0; }
function persenNaik(dari, ke) { if (!dari || dari === ke) return ''; var p = Math.round((ke - dari) / dari * 1000) / 10; return (p > 0 ? '+' : '') + String(p).replace('.', ',') + '%'; }
/* paket: { GajiProyek, GajiStandby, tunjangan:[{Nama,Basis,Nominal}] }; o: { gaji:true|false, banding: paket lama, judul } */
function htmlPaket(paket, o) {
  o = o || {}; paket = paket || {}; var ada = {}, rows = [];
  (paket.tunjangan || []).forEach(function (t) { ada[t.Nama] = t; });
  var lama = {}; ((o.banding || {}).tunjangan || []).forEach(function (t) { lama[t.Nama] = t; });
  var daftar = TUNJ_KONTRAK.map(function (t) { return { Nama: t[0], Basis: (ada[t[0]] || lama[t[0]] || {}).Basis || t[1], Nominal: (ada[t[0]] || {}).Nominal || 0 }; });
  Object.keys(ada).concat(Object.keys(lama)).forEach(function (n) { if (!TUNJ_KONTRAK.some(function (t) { return t[0] === n; }) && !daftar.some(function (d) { return d.Nama === n; })) daftar.push({ Nama: n, Basis: (ada[n] || lama[n]).Basis || 'Bulanan', Nominal: (ada[n] || {}).Nominal || 0 }); });
  var inp = function (nm, v, lamaV) { return '<input class="inp" data-n="' + esc(nm) + '" inputmode="numeric" placeholder="Tidak ada" value="' + (v ? angka(v) : '') + '"' + (o.banding ? ' data-lama="' + (lamaV || 0) + '"' : '') + '>'; };
  if (o.gaji !== false) {
    var bg = o.banding || {};
    rows.push('<div class="pkt-r g"><span class="nm">Gaji pokok proyek<small>per bulan</small></span><span></span>' + inp('__GP', paket.GajiProyek, bg.GajiProyek) + '<span class="df" data-df></span></div>');
    rows.push('<div class="pkt-r g"><span class="nm">Gaji standby<small>per bulan</small></span><span></span>' + inp('__GS', paket.GajiStandby, bg.GajiStandby) + '<span class="df" data-df></span></div>');
  }
  daftar.forEach(function (t) {
    var l = lama[t.Nama];
    rows.push('<div class="pkt-r" data-t="' + esc(t.Nama) + '"><span class="nm">' + esc(t.Nama) + '</span><select class="inp" data-b aria-label="Cara hitung ' + esc(t.Nama) + '">' + BASIS_BERULANG.map(function (b) { return '<option' + (b === t.Basis ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>' + inp(t.Nama, t.Nominal, l ? l.Nominal : 0) + '<span class="df" data-df></span></div>');
  });
  return '<div class="pkt" data-pkt>' + (o.judul ? '<div class="tebal" style="margin:10px 0 2px">' + esc(o.judul) + '</div>' : '') +
    '<p class="muted kecil" style="margin:0 0 8px">' + (o.bantuan || 'Kosongkan nominal tunjangan yang tidak diberikan — tidak ikut dihitung dan tidak dicetak di kontrak.') + '</p>' +
    '<div class="pkt-h"><span>Komponen</span><span>Cara hitung</span><span>Nominal</span><span></span></div>' + rows.join('') + '<div class="pkt-ring" data-ring hidden></div></div>';
}
function pasangPaket(el) {
  var box = $('[data-pkt]', el); if (!box) return;
  var segarkan = function () {
    var ubah = [];
    $$('[data-n]', box).forEach(function (i) {
      var r = i.closest('.pkt-r'), df = $('[data-df]', r), v = angkaInput(i.value);
      if (!i.hasAttribute('data-lama')) { if (df) df.textContent = ''; return; }
      var l = Number(i.getAttribute('data-lama')) || 0, nm = i.getAttribute('data-n'), label = nm === '__GP' ? 'Gaji pokok proyek' : nm === '__GS' ? 'Gaji standby' : nm;
      r.classList.toggle('ubah', v !== l);
      df.textContent = v === l ? '' : !l ? 'baru' : !v ? 'dihentikan' : persenNaik(l, v);
      if (v !== l) ubah.push('<li><b>' + esc(label) + '</b>: ' + (l ? rp(l) : '—') + ' → ' + (v ? rp(v) : 'dihentikan') + (l && v ? ' <span class="' + (v > l ? 'hijau-t' : 'merah') + '">(' + persenNaik(l, v) + ')</span>' : '') + '</li>');
    });
    var ring = $('[data-ring]', box); if (ring) { ring.hidden = !ubah.length; ring.innerHTML = ubah.length ? '<b>Ringkasan perubahan</b><ul>' + ubah.join('') + '</ul>' : ''; }
  };
  box.addEventListener('input', function (e) { var i = e.target; if (i.hasAttribute('data-n')) { var n = i.value.replace(/\D/g, ''); i.value = n ? angka(n) : ''; segarkan(); } });
  box.addEventListener('change', segarkan);
  segarkan();
}
function aturBanding(el, banding) {
  var box = $('[data-pkt]', el); if (!box) return;
  var lama = {}; (banding.tunjangan || []).forEach(function (t) { lama[t.Nama] = t.Nominal; });
  $$('[data-n]', box).forEach(function (i) { var nm = i.getAttribute('data-n'); i.setAttribute('data-lama', nm === '__GP' ? banding.GajiProyek || 0 : nm === '__GS' ? banding.GajiStandby || 0 : lama[nm] || 0); });
  box.dispatchEvent(new Event('change'));
}
/* { GajiProyek, GajiStandby, Tunjangan:[{Nama,Basis,Nominal}] } — semua baris dikirim (0 = tidak ada / dihentikan) */
function bacaPaket(el) {
  var box = $('[data-pkt]', el), o = { Tunjangan: [] }; if (!box) return o;
  $$('.pkt-r', box).forEach(function (r) {
    var i = $('[data-n]', r), nm = i.getAttribute('data-n'), v = angkaInput(i.value);
    if (nm === '__GP') o.GajiProyek = v; else if (nm === '__GS') o.GajiStandby = v; else o.Tunjangan.push({ Nama: nm, Basis: $('[data-b]', r).value, Nominal: v });
  });
  return o;
}
function teksPaket(t) { return rp(t.Nominal) + (SATUAN[t.Basis] || ''); }

/* ---------- Penyesuaian gaji (kenaikan gaji / tunjangan dengan tanggal berlaku) ---------- */
function formPenyesuaian(kid) {
  Q('karyawan.list', {}).then(function (kl) {
    var aktif = kl.rows.filter(function (r) { return r.Aktif; });
    var l = Lembar.buka({ judul: 'Penyesuaian Gaji & Tunjangan', lebar: true, isi: '<form class="fm" id="pjF" novalidate onsubmit="return false">' +
      '<div class="g2"><label class="fld" data-k="KaryawanID"><span>Karyawan *</span><select class="inp" name="KaryawanID"><option value="">— Pilih —</option>' + aktif.map(function (r) { return '<option value="' + r.id + '"' + (r.id === kid ? ' selected' : '') + '>' + esc(r.Nama + ' — ' + r.Jabatan) + '</option>'; }).join('') + '</select><em class="err" hidden></em></label>' +
      '<label class="fld" data-k="BerlakuMulai"><span>Berlaku mulai *</span><input class="inp" type="date" name="BerlakuMulai"><small data-kunci></small><em class="err" hidden></em></label></div>' +
      '<div class="g2"><label class="fld"><span>Alasan</span><select class="inp" name="Alasan"><option>Kenaikan berkala</option><option>Promosi / mutasi jabatan</option><option>Kontrak baru / perpanjangan</option><option>Penyesuaian UMK</option><option>Koreksi data</option><option>Lainnya</option></select></label>' +
      '<label class="fld"><span>No. SK / memo (opsional)</span><input class="inp" name="NoSK" placeholder="mis. 012/SK-HRD/XII/2026"></label></div>' +
      '<label class="fld"><span>Catatan</span><input class="inp" name="Catatan" placeholder="opsional"></label>' +
      '<div id="pjPaket"><p class="muted kecil">Pilih karyawan untuk menampilkan gaji & tunjangan yang berlaku.</p></div>' +
      '<div class="info-b kecil mt">' + ik('perisai', 's') + ' <span>Nilai lama <b>tidak ditimpa</b>: gaji & tunjangan lama tetap berlaku sampai sehari sebelum tanggal berlaku, lalu nilai baru dipakai. Bila berlaku di tengah bulan, payroll membaginya per hari. Tanggal di periode yang sudah dikunci tidak bisa dipilih — bayar selisihnya sebagai rapel (Komponen Gaji → Kompensasi, Sekali).</span></div>' +
      '<div id="pjRiw"></div></form>',
      tombol: [{ label: 'Batal' }, { label: ik('ok', 's') + ' Simpan penyesuaian', kelas: 'p', aksi: function (api) {
        var f = $('#pjF', api.el), d = { KaryawanID: f.KaryawanID.value, BerlakuMulai: f.BerlakuMulai.value, Alasan: f.Alasan.value, NoSK: f.NoSK.value.trim(), Catatan: f.Catatan.value.trim() };
        if (!d.KaryawanID || !d.BerlakuMulai) { Form.galat(f, { fields: Object.assign(d.KaryawanID ? {} : { KaryawanID: 'Wajib' }, d.BerlakuMulai ? {} : { BerlakuMulai: 'Wajib' }) }); toast('Lengkapi isian yang ditandai.', 'err'); return false; }
        Object.assign(d, bacaPaket(api.el));
        return T('gaji.sesuaikan', d).then(function (r) { toast(r.pesan, 'ok'); Router.muatUlang(); return true; }, function (e) { Form.galat(f, e); throw e; });
      } }] });
    var f = $('#pjF', l.el), data = null;
    var muat = function (pertama) {
      var id = f.KaryawanID.value; if (!id) return;
      Q('gaji.data', { KaryawanID: id, tanggal: f.BerlakuMulai.value || '' }, { paksa: true }).then(function (g) {
        if (pertama || !f.BerlakuMulai.value) f.BerlakuMulai.value = g.saranBerlaku;
        $('[data-kunci]', f).textContent = g.terkunciSampai ? 'Payroll terkunci sampai ' + namaPeriode(g.terkunciSampai) + '.' : '';
        if (!data || data.KaryawanID !== id) { $('#pjPaket', f).innerHTML = htmlPaket(g.paket, { banding: g.paket, judul: 'Gaji & tunjangan baru', bantuan: 'Ubah nominal yang naik/turun. Kosongkan untuk menghentikan tunjangan mulai tanggal berlaku.' }); pasangPaket(f); }
        else aturBanding(f, g.paket);
        data = g;
        $('#pjRiw', f).innerHTML = g.riwayat.length ? '<div class="tebal mt">Riwayat gaji</div>' + g.riwayat.slice(0, 6).map(function (r) { return '<div class="kv"><span class="k">' + (r.BerlakuMulai ? tglP(r.BerlakuMulai) : 'Awal') + '<small>' + esc(r.Alasan || '') + (r.NoSK ? ' · ' + esc(r.NoSK) : '') + '</small></span><span class="v kecil">Proyek ' + rp(r.GajiProyek) + '<br>Standby ' + rp(r.GajiStandby) + '</span></div>'; }).join('') : '';
      }, gagal);
    };
    f.KaryawanID.addEventListener('change', function () { data = null; muat(true); });
    f.BerlakuMulai.addEventListener('change', function () { muat(false); });
    if (kid) muat(true);
  }, gagal);
}

/* ---------- Kontrak berpaket gaji (ganti formKontrak v1.3) ---------- */
function formKontrak(kid, kt) {
  Promise.all([Q('karyawan.list', {}), kt ? Promise.resolve(null) : Promise.resolve(null)]).then(function (x) {
    var akhir = new Date(); akhir.setFullYear(akhir.getFullYear() + 1); akhir.setDate(akhir.getDate() - 1);
    var rows = x[0].rows.filter(function (r) { return r.Aktif || (kt && r.id === kt.KaryawanID); });
    var nilai = kt ? { id: kt.id, KaryawanID: kt.KaryawanID, Jenis: kt.Jenis, TanggalMulai: kt.TanggalMulai, TanggalAkhir: kt.TanggalAkhir, TanggalSurat: kt.TanggalSurat, POH: kt.POH, Jabatan: kt.Jabatan, Nomor: kt.Nomor, kirimEmail: false } : { KaryawanID: kid || '' };
    var elF = null;
    Form.buka({ judul: kt ? 'Ubah Kontrak ' + kt.Nomor : 'Buat Kontrak PDF', lebar: true, nilai: nilai, fields: [
      { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: rows.filter(function (r) { return !kt || r.id === kt.KaryawanID; }).map(function (r) { return { v: r.id, l: r.Nama + ' — ' + r.Jabatan }; }), kosong: kt ? false : undefined },
      { k: 'Jenis', label: 'Jenis kontrak', type: 'select', kosong: false, opsi: ['PKWT', 'PKWTT'] }, { k: 'Jabatan', label: 'Jabatan di kontrak (kosong = jabatan saat ini)' },
      { k: 'TanggalMulai', label: 'Mulai', type: 'date', wajib: true, def: tglISO() }, { k: 'TanggalAkhir', label: 'Berakhir (PKWT)', type: 'date', def: tglISO(akhir) },
      { k: 'TanggalSurat', label: 'Tanggal ditandatangani (kosong = tanggal mulai)', type: 'date' }, { k: 'POH', label: 'Point of Hire (POH)', ph: 'Jakarta' },
      { k: 'Nomor', label: 'Nomor kontrak (opsional)', bantuan: 'Kosongkan agar dibuat otomatis, mis. 041/MCA/PKWT-P2/XI/2025.' },
      { k: 'kirimEmail', label: 'Kirim PDF ke email karyawan', type: 'checkbox', def: !kt }
    ], label: kt ? 'Simpan Kontrak' : 'Buat Kontrak',
      tambahan: function (el) {
        elF = el; var form = $('form', el), box = document.createElement('div'); box.id = 'ktPaket';
        box.innerHTML = '<p class="muted kecil">Pilih karyawan untuk mengisi komponen gaji.</p>'; form.insertBefore(box, form.lastElementChild);
        var sel = form.KaryawanID, tgl = form.TanggalMulai, dari = null;
        var gambar = function (paket, banding) { box.innerHTML = htmlPaket(paket, { judul: 'Komponen gaji di kontrak (Pasal 4)', banding: banding, bantuan: 'Diisi dari gaji & tunjangan yang berlaku. Ubah bila kontrak ini membawa nilai baru — perubahan berlaku mulai tanggal mulai kontrak dan tercatat di riwayat gaji. Nominal kosong tidak dicetak di kontrak.' }); pasangPaket(el); };
        var muat = function () {
          if (!sel.value) return;
          Q('gaji.data', { KaryawanID: sel.value, tanggal: tgl.value || '' }, { paksa: true }).then(function (g) {
            if (dari === sel.value) { aturBanding(el, g.paket); return; }
            dari = sel.value; gambar(kt ? { GajiProyek: kt.GajiProyek, GajiStandby: kt.GajiStandby, tunjangan: kt.tunjangan } : g.paket, g.paket);
          }, gagal);
        };
        sel.addEventListener('change', function () { dari = null; muat(); }); tgl.addEventListener('change', muat);
        var jenis = form.Jenis, fa = $('.fld[data-k=TanggalAkhir]', form), j = function () { fa.style.visibility = jenis.value === 'PKWTT' ? 'hidden' : ''; }; jenis.addEventListener('change', j); j();
        muat();
      },
      simpan: function (d) {
        var pk = bacaPaket(elF); if (!$('[data-pkt]', elF)) return Promise.reject(new ApiError('VALIDATION', 'Komponen gaji belum dimuat.'));
        if (!pk.GajiProyek && !pk.GajiStandby) return Promise.reject(new ApiError('VALIDATION', 'Isi gaji pokok proyek atau gaji standby.'));
        return T('kontrak.simpan', Object.assign(d, pk));
      },
      setelah: function (r) { toast(r.pesan, 'ok'); Router.muatUlang(); } });
  }, gagal);
}
function detailKontrak(kt) {
  var tj = (kt.tunjangan || []).filter(function (t) { return t.Nominal; });
  var isi = '<div class="kv"><span class="k">Nomor</span><span class="v"><b>' + esc(kt.Nomor) + '</b></span></div>' +
    [['Karyawan', kt.Nama + (kt.NIK ? ' · ' + kt.NIK : '')], ['Jenis', kt.Jenis], ['Jabatan', kt.Jabatan], ['Masa berlaku', tglP(kt.TanggalMulai) + ' – ' + (kt.TanggalAkhir ? tglP(kt.TanggalAkhir) : 'tidak tertentu')], ['POH', kt.POH || '-']].map(function (r) { return '<div class="kv"><span class="k">' + r[0] + '</span><span class="v">' + esc(r[1] || '-') + '</span></div>'; }).join('') +
    '<div class="tebal mt">Komponen gaji di kontrak</div>' + (kt.GajiProyek ? '<div class="kv"><span class="k">Gaji pokok proyek</span><span class="v">' + rp(kt.GajiProyek) + '/bulan</span></div>' : '') + (kt.GajiStandby ? '<div class="kv"><span class="k">Gaji standby</span><span class="v">' + rp(kt.GajiStandby) + '/bulan</span></div>' : '') +
    tj.map(function (t) { return '<div class="kv"><span class="k">' + esc(t.Nama) + '</span><span class="v">' + teksPaket(t) + '</span></div>'; }).join('') +
    (kt.um && (kt.um.proyek || kt.um.standby) ? '<div class="kv"><span class="k">Uang makan</span><span class="v kecil">Sesuai tarif lokasi' + (kt.um.proyek && kt.um.standby ? '' : kt.um.proyek ? ' (proyek)' : ' (standby)') + '</span></div>' : '') +
    '<div class="row mt">' + tag(kt.status) + (kt.ttd ? tag('Bertanda tangan', 'ungu') : tag('Belum TTD', 'med')) + '</div>' +
    (kt.ttd ? '<p class="muted kecil">Kontrak bertanda tangan dibekukan. Untuk perubahan gaji, gunakan Penyesuaian Gaji atau buat kontrak baru.</p>' : '');
  var l = Lembar.buka({ judul: 'Kontrak ' + kt.Jenis, lebar: true, isi: isi + '<div class="row mt2"><button class="btn sm o" data-x="pra">' + ik('mata', 's') + ' Pratinjau</button><button class="btn sm o" data-x="pdf">' + ik('pdf', 's') + ' Unduh PDF</button><button class="btn sm o" data-x="up">' + ik('upload', 's') + ' Unggah PDF bertanda tangan</button>' + (kt.ttd ? '<button class="btn sm soft" data-x="ttd">' + ik('download', 's') + ' Unduh versi TTD</button>' : '') + '</div>',
    tombol: kt.ttd ? [{ label: 'Tutup' }] : [{ label: 'Tutup' }, { label: ik('edit', 's') + ' Ubah kontrak', kelas: 'p', aksi: function () { formKontrak(kt.KaryawanID, kt); } }] });
  l.el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-x]'); if (!b) return; var x = b.getAttribute('data-x');
    if (x === 'pdf') unduhDok('kontrak', kt.id, b);
    if (x === 'up') unggahTTD('kontrak', kt.id, b).then(function () { l.tutup(); });
    if (x === 'ttd') unduhTTD('kontrak', kt.id, b);
    if (x === 'pra') { b.classList.add('sibuk'); T('surat.pratinjau', { jenis: 'kontrak', id: kt.id }, { diam: true }).then(function (r) { b.classList.remove('sibuk'); cetakHTML(r.html); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); }
  });
}

/* ---------- Dokumen karyawan ---------- */
var JENIS_DOK = ['KTP', 'Kartu Keluarga', 'NPWP', 'Ijazah', 'Transkrip Nilai', 'CV / Daftar Riwayat Hidup', 'Sertifikat / Pelatihan', 'SKCK', 'Surat Keterangan Sehat', 'Pas Foto', 'Buku Rekening', 'Surat Lamaran', 'Kartu BPJS Kesehatan', 'Kartu BPJS Ketenagakerjaan', 'Lainnya'];
function ukuranB(n) { n = Number(n) || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB'; }
/* PDF ≤ 6 MB apa adanya; foto/scan diperkecil (sisi terpanjang 2000 px, JPEG) agar tetap terbaca */
function berkasDok(file) {
  return new Promise(function (ok, no) {
    if (!file) return no(new ApiError('VALIDATION', 'Pilih berkas.'));
    if (file.type === 'application/pdf') { if (file.size > 6e6) return no(new ApiError('VALIDATION', 'PDF maksimal 6 MB.')); var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(new ApiError('VALIDATION', 'Berkas tidak bisa dibaca.')); }; r.readAsDataURL(file); return; }
    if (!/^image\/(png|jpeg|webp|heic|heif)/.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) return no(new ApiError('VALIDATION', 'Hanya PDF, JPG, atau PNG.'));
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () { var s = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85)); };
    img.onerror = function () { no(new ApiError('VALIDATION', 'Gambar tidak bisa dibaca. Simpan sebagai JPG/PNG lalu coba lagi.')); };
    img.src = url;
  });
}
function lihatDok(id, btn) {
  if (btn) btn.classList.add('sibuk');
  return T('dokkar.unduh', { id: id }, { diam: true }).then(function (r) {
    if (btn) btn.classList.remove('sibuk');
    if (r.html) return cetakHTML(r.html);
    if (/^image\//.test(r.mime)) Lembar.buka({ judul: r.nama, lebar: true, isi: '<img src="data:' + r.mime + ';base64,' + r.data + '" alt="' + esc(r.nama) + '" style="max-width:100%;border-radius:12px;display:block;margin:0 auto">', tombol: [{ label: 'Tutup' }, { label: ik('download', 's') + ' Unduh', kelas: 'p', aksi: function () { unduhB64(r.data, r.nama, r.mime); } }] });
    else { unduhB64(r.data, r.nama, r.mime); toast('Dokumen diunduh', 'ok'); }
  }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
}
function htmlDaftarDok(rows, admin) {
  if (!rows.length) return '<p class="muted kecil">Belum ada dokumen.</p>';
  return rows.map(function (d) { return '<div class="kv dok"><span class="k"><span class="row nw" style="gap:8px">' + ik(/pdf/.test(d.Mime) ? 'pdf' : 'file', 's') + '<span><b>' + esc(d.Jenis) + '</b>' + (d.Nama && d.Nama !== d.Jenis ? ' · ' + esc(d.Nama) : '') + '<small>' + ukuranB(d.Ukuran) + ' · ' + esc(String(d.Diunggah).slice(0, 10)) + (d.Catatan ? ' · ' + esc(d.Catatan) : '') + '</small></span></span></span>' +
    '<span class="row nw"><button class="btn ik sm o" data-dok="' + d.id + '" aria-label="Lihat ' + esc(d.Jenis) + '" title="Lihat / unduh">' + ik('mata', 's') + '</button>' + (admin ? '<button class="btn ik sm o" data-dokh="' + d.id + '" aria-label="Hapus ' + esc(d.Jenis) + '" title="Hapus">' + ik('hapus', 's') + '</button>' : '') + '</span></div>'; }).join('');
}
function formDokumen(kid, nama, jenis) {
  var l = Lembar.buka({ judul: 'Unggah dokumen' + (nama ? ' — ' + nama : ''), isi: '<form class="fm" id="dkF" novalidate onsubmit="return false"><div class="g2"><label class="fld" data-k="Jenis"><span>Jenis dokumen *</span><select class="inp" name="Jenis">' + JENIS_DOK.map(function (j) { return '<option' + (j === jenis ? ' selected' : '') + '>' + esc(j) + '</option>'; }).join('') + '</select></label>' +
    '<label class="fld"><span>Nama / keterangan singkat</span><input class="inp" name="Nama" placeholder="mis. Ijazah S1 Teknik"></label></div>' +
    '<label class="fld" data-k="data"><span>Berkas * (PDF, JPG, PNG · bisa pilih beberapa)</span><input class="inp" type="file" name="berkas" multiple accept="application/pdf,image/jpeg,image/png,image/webp"><small>PDF maks. 6 MB. Foto/scan diperkecil otomatis agar tetap terbaca.</small><em class="err" hidden></em></label>' +
    '<label class="fld"><span>Catatan</span><input class="inp" name="Catatan" placeholder="opsional, mis. berlaku s.d. 2030"></label></form>',
    tombol: [{ label: 'Batal' }, { label: ik('upload', 's') + ' Unggah', kelas: 'p', aksi: function (api) {
      var f = $('#dkF', api.el), files = Array.prototype.slice.call(f.berkas.files || []);
      if (!files.length) { Form.galat(f, { fields: { data: 'Pilih berkas' } }); return false; }
      var n = 0;
      return files.reduce(function (pr, file, i) {
        return pr.then(function () { return berkasDok(file); }).then(function (data) {
          return T('dokkar.unggah', { KaryawanID: kid, Jenis: f.Jenis.value, Nama: f.Nama.value.trim() + (files.length > 1 && f.Nama.value.trim() ? ' (' + (i + 1) + ')' : '') || file.name.replace(/\.[^.]+$/, ''), Catatan: f.Catatan.value.trim(), data: data }, { batasMs: 120000 });
        }).then(function () { n++; });
      }, Promise.resolve()).then(function () { toast(n + ' dokumen tersimpan', 'ok'); Router.muatUlang(); return true; });
    } }] });
  return l;
}
/* Pasang tombol lihat/hapus dokumen pada sebuah wadah; setelah() dipanggil bila ada perubahan */
function pasangDok(el, setelah) {
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dok],[data-dokh]'); if (!b) return; e.stopPropagation();
    if (b.hasAttribute('data-dok')) lihatDok(b.getAttribute('data-dok'), b);
    else konfirmasi('Hapus dokumen?', 'Dokumen dihapus dari daftar. Berkas aslinya tetap tersimpan di Google Drive sebagai arsip.', 'Hapus', 'bahaya').then(function (y) { if (y) T('dokkar.hapus', { id: b.getAttribute('data-dokh') }).then(function (r) { toast(r.pesan || 'Dihapus'); if (setelah) setelah(); }, gagal); });
  });
}

/* ---------- Riwayat gaji (tab di Payroll) ---------- */
function tabelRiwayatGaji(wadah, d) {
  var rows = d.rows.filter(function (r) { return r.jenis !== 'Gaji awal'; });
  rows.forEach(function (r) {
    var hari = tglISO();
    r.status = r.terkunci ? 'Terkunci' : r.BerlakuMulai > hari ? 'Terjadwal' : 'Berlaku';
    if (r.jenis === 'Gaji') { var u = []; if (r.dariProyek !== r.GajiProyek) u.push('Proyek ' + rp(r.dariProyek) + ' → ' + rp(r.GajiProyek) + ' (' + persenNaik(r.dariProyek, r.GajiProyek) + ')'); if (r.dariStandby !== r.GajiStandby) u.push('Standby ' + rp(r.dariStandby) + ' → ' + rp(r.GajiStandby) + ' (' + persenNaik(r.dariStandby, r.GajiStandby) + ')'); r.label = 'Gaji pokok'; r.teks = u.join('<br>') || 'Tidak berubah'; }
    else r.teks = (r.dari ? rp(r.dari) : '—') + ' → ' + (r.ke ? rp(r.ke) + (SATUAN[r.Basis] || '') : 'dihentikan') + (r.dari && r.ke ? ' (' + persenNaik(r.dari, r.ke) + ')' : '');
  });
  return Tabel(wadah, { baris: rows, cari: ['Nama', 'label', 'Alasan', 'NoSK'], phCari: 'Cari karyawan atau komponen…', chips: { k: 'status', opsi: ['Terjadwal', 'Berlaku', 'Terkunci'] }, urut: 'BerlakuMulai',
    kolom: [{ k: 'BerlakuMulai', label: 'Berlaku mulai', render: function (r) { return tglP(r.BerlakuMulai, 1); } }, { k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small>'; } },
      { k: 'label', label: 'Komponen', render: function (r) { return esc(r.label); } }, { k: 'teks', label: 'Perubahan', sort: false, render: function (r) { return '<span class="kecil">' + r.teks + '</span>'; } },
      { k: 'Alasan', label: 'Alasan', render: function (r) { return esc(r.Alasan || (r.jenis === 'Tunjangan' ? 'Komponen gaji' : '-')) + (r.NoSK ? '<small>' + esc(r.NoSK) + '</small>' : ''); } },
      { k: 'status', label: 'Status', render: function (r) { return tag(r.status, r.status === 'Terjadwal' ? 'ungu' : r.status === 'Berlaku' ? 'low' : 'abu'); } },
      { k: 'ak', label: '', sort: false, r: true, render: function (r) { return r.terkunci ? '' : '<button class="btn sm o" data-batalg="' + r.KaryawanID + '|' + r.BerlakuMulai + '">Batalkan</button>'; } }],
    kartu: function (r) { return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.label) + ' · mulai ' + tglP(r.BerlakuMulai, 1) + '</small></div>' + tag(r.status, r.status === 'Terjadwal' ? 'ungu' : r.status === 'Berlaku' ? 'low' : 'abu') + '</div><div class="kecil" style="margin-top:6px">' + r.teks + '</div>'; },
    kosong: '<b>Belum ada penyesuaian gaji</b><br><span class="kecil">Tekan "Penyesuaian Gaji" untuk mencatat kenaikan gaji atau tunjangan dengan tanggal berlaku.</span>' });
}
function batalPenyesuaian(nilai) {
  var p = nilai.split('|');
  return konfirmasi('Batalkan penyesuaian?', 'Semua perubahan gaji & tunjangan karyawan ini yang berlaku mulai ' + tglP(p[1]) + ' dibatalkan, nilai sebelumnya berlaku kembali.', 'Batalkan penyesuaian', 'bahaya').then(function (y) { if (y) return T('gaji.batal', { KaryawanID: p[0], BerlakuMulai: p[1] }).then(function (r) { toast(r.pesan, 'ok'); Router.muatUlang(); }, gagal); });
}

/* ============================ BPJS ============================ */
function formBpjs(r, semua) {
  var baru = !r, nilai = r ? { KaryawanID: r.KaryawanID, NoBPJSKes: r.NoBPJSKes, NoBPJSTK: r.NoBPJSTK, Catatan: r.Catatan } : {};
  var opsi = (semua || []).filter(function (x) { return x.Aktif && (!x.NoBPJSKes && !x.NoBPJSTK); }).map(function (x) { return { v: x.KaryawanID, l: x.Nama + (x.NIK ? ' · ' + x.NIK : '') }; });
  if (r) opsi = [{ v: r.KaryawanID, l: r.Nama + (r.NIK ? ' · ' + r.NIK : '') }];
  var kartu = function (sisi, label, id) {
    return '<div class="fld kartu-b" data-k="kartu' + sisi + '"><span>Kartu ' + label + '</span>' + (id ? '<div class="row nw" style="gap:6px;margin-bottom:6px">' + tag('Tersimpan', 'low') + '<button type="button" class="btn sm o" data-dok="' + id + '">' + ik('mata', 's') + ' Lihat</button><label class="cek kecil" style="margin:0"><input type="checkbox" data-lepas="' + sisi + '"> Lepas kartu</label></div>' : '') +
      '<input class="inp" type="file" data-kartu="' + sisi + '" accept="application/pdf,image/jpeg,image/png,image/webp"><small>' + (id ? 'Pilih berkas baru untuk mengganti.' : 'Foto/scan kartu (JPG/PNG) atau PDF.') + '</small><em class="err" hidden></em></div>';
  };
  var elB = null;
  Form.buka({ judul: baru ? 'Tambah Data BPJS' : 'BPJS — ' + r.Nama, nilai: nilai, fields: [
    { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: opsi, kosong: baru ? undefined : false },
    { k: 'NoBPJSKes', label: 'No. BPJS Kesehatan', ph: '13 digit', inputmode: 'numeric', bantuan: 'Nomor kartu JKN-KIS (umumnya 13 digit).' },
    { k: 'NoBPJSTK', label: 'No. BPJS Ketenagakerjaan', ph: '11 digit (KPJ)', bantuan: 'Nomor KPJ (umumnya 11 digit).' },
    { k: 'Catatan', label: 'Catatan', type: 'textarea', penuh: true }
  ], label: 'Simpan',
    tambahan: function (el) {
      elB = el; var form = $('form', el), box = document.createElement('div'); box.className = 'g2';
      box.innerHTML = kartu('Kes', 'BPJS Kesehatan', r && r.KartuKesID) + kartu('TK', 'BPJS Ketenagakerjaan', r && r.KartuTKID);
      form.insertBefore(box, $('.fld[data-k=Catatan]', form)); pasangDok(box);
    },
    simpan: function (d) {
      var ambil = function (sisi) { var i = $('[data-kartu=' + sisi + ']', elB); return i && i.files && i.files[0] ? berkasDok(i.files[0]) : Promise.resolve(''); };
      return Promise.all([ambil('Kes'), ambil('TK')]).then(function (k) {
        if (k[0]) d.kartuKes = k[0]; if (k[1]) d.kartuTK = k[1];
        $$('[data-lepas]', elB).forEach(function (c) { if (c.checked) d['lepasKartu' + c.getAttribute('data-lepas')] = true; });
        return T('bpjs.simpan', d, { batasMs: 120000 });
      });
    },
    setelah: function (x) { toast(x.pesan, 'ok'); Router.muatUlang(); } });
}
Router.daftar('bpjs', {
  judul: 'BPJS', kerangka: 'tabel',
  muat: function () { return [['bpjs.list', {}]]; },
  render: function (ctx) {
    var st = hst('bpjs', { q: '', chip: '' });
    return Q('bpjs.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var s = d.stat, tombol = '<button class="btn o" data-x="xls">' + ik('xls', 's') + ' Unduh Excel</button><button class="btn p" data-tambah>' + ik('plus', 's') + ' Tambah Data BPJS</button>';
      var h = hdrM('BPJS', { back: true, kanan: '<button class="btn ik p" data-tambah aria-label="Tambah data BPJS">' + ik('plus') + '</button>' }) + hdrD('BPJS Kesehatan & Ketenagakerjaan', 'Nomor kepesertaan dan kartu BPJS setiap karyawan. Kartu tersimpan juga di Dokumen Karyawan.', tombol);
      h += '<div class="g4">' + statD('Karyawan Aktif', s.total, 'users', 't-blue') + statD('BPJS Kesehatan', s.kes + '/' + s.total, 'perisai', 't-green') + statD('BPJS Ketenagakerjaan', s.tk + '/' + s.total, 'perisai', 't-sky') + statD('Kartu Belum Diunggah', s.kartuKurang, 'upload', 't-orange', s.lengkap + ' karyawan lengkap') + '</div>';
      h += '<div class="card mt2"><div id="tblB"></div></div><button class="btn o besar mt hanya-m" data-x="xls">' + ik('xls', 's') + ' Unduh Excel</button>';
      ctx.el.innerHTML = h;
      var kartuSel = function (id, label) { return id ? '<button class="btn ik sm soft" data-dok="' + id + '" aria-label="Lihat kartu ' + label + '" title="Lihat kartu">' + ik('mata', 's') + '</button>' : '<span class="tag med" title="Kartu belum diunggah">Kartu belum ada</span>'; };
      var nomor = function (n, id, label) { return n ? '<div class="row nw" style="gap:6px"><span style="font-variant-numeric:tabular-nums">' + esc(n) + '</span>' + kartuSel(id, label) + '</div>' : '<span class="muted">Belum diisi</span>'; };
      var tbl = Tabel(ctx.el.querySelector('#tblB'), { baris: d.rows, state: st, cari: ['Nama', 'NIK', 'NoBPJSKes', 'NoBPJSTK', 'Divisi'], phCari: 'Cari nama, NIK, atau nomor BPJS…',
        chips: { opsi: ['Lengkap', 'Belum lengkap', 'Belum diisi', 'Nonaktif'], cocok: function (r, c) { return c === 'Nonaktif' ? !r.Aktif : r.Aktif && r.status === c; } },
        kolom: [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<div class="row nw"><span class="av xs">' + inisial(r.Nama) + '</span><div><b>' + esc(r.Nama) + '</b><small>' + esc(r.NIK) + ' · ' + esc(r.Jabatan) + '</small></div></div>'; } },
          { k: 'NoBPJSKes', label: 'BPJS Kesehatan', render: function (r) { return nomor(r.NoBPJSKes, r.KartuKesID, 'BPJS Kesehatan'); } },
          { k: 'NoBPJSTK', label: 'BPJS Ketenagakerjaan', render: function (r) { return nomor(r.NoBPJSTK, r.KartuTKID, 'BPJS Ketenagakerjaan'); } },
          { k: 'status', label: 'Status', render: function (r) { return r.Aktif ? tag(r.status, r.status === 'Lengkap' ? 'low' : r.status === 'Belum lengkap' ? 'med' : 'abu') : tag('Nonaktif', 'abu'); } },
          { k: 'ak', label: 'Aksi', sort: false, r: true, render: function (r) { return '<button class="btn sm soft" data-ubah="' + r.KaryawanID + '">' + (r.NoBPJSKes || r.NoBPJSTK ? 'Ubah' : 'Isi data') + '</button>'; } }],
        kartu: function (r) { var m = function (n, id) { return n ? '<span style="text-align:right">' + esc(n) + '<small style="display:block">' + (id ? 'kartu ✓' : 'kartu belum diunggah') + '</small></span>' : '<span class="muted">Belum diisi</span>'; };
          return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small></div>' + tag(r.Aktif ? r.status : 'Nonaktif', r.status === 'Lengkap' ? 'low' : r.status === 'Belum lengkap' ? 'med' : 'abu') + '</div><div class="kv"><span>BPJS Kes</span>' + m(r.NoBPJSKes, r.KartuKesID) + '</div><div class="kv"><span>BPJS TK</span>' + m(r.NoBPJSTK, r.KartuTKID) + '</div>'; },
        klik: function (r) { formBpjs(r); } });
      pasangDok(ctx.el);
      ctx.on('click', '[data-tambah]', function () { formBpjs(null, d.rows); });
      ctx.on('click', '[data-ubah]', function (e, b) { var r = d.rows.filter(function (x) { return x.KaryawanID === b.getAttribute('data-ubah'); })[0]; if (r) formBpjs(r); });
      ctx.on('click', '[data-x]', function () {
        var rows = tbl.tersaringSemua(); if (!rows.length) return toast('Tidak ada data');
        XLSX.unduh('BPJS_Karyawan', [{ k: 'NIK', label: 'NIK' }, { k: 'Nama', label: 'Nama' }, { k: 'Jabatan', label: 'Jabatan' }, { k: 'Divisi', label: 'Divisi' }, { k: 'NoBPJSKes', label: 'No. BPJS Kesehatan' }, { k: 'NoBPJSTK', label: 'No. BPJS Ketenagakerjaan' }, { k: 'kartuK', label: 'Kartu Kesehatan' }, { k: 'kartuT', label: 'Kartu Ketenagakerjaan' }, { k: 'status', label: 'Status' }],
          rows.map(function (r) { return Object.assign({}, r, { kartuK: r.KartuKesID ? 'Ada' : 'Belum', kartuT: r.KartuTKID ? 'Ada' : 'Belum' }); }));
      });
    });
  }
});
