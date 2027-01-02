/* =====================================================================
 * KaryawanHub — halaman2.js : Karyawan & Kontrak, Lokasi & Penempatan, Monitoring, Payroll, Analitik, Laporan, Notifikasi & CRM, Pengaturan
 * ===================================================================== */

/* ============================ KARYAWAN & KONTRAK ============================ */
function tampilSandi(judul, email, sandi) {
  Lembar.buka({ judul: judul, isi: '<p class="muted">Berikan kata sandi sementara ini kepada pemilik akun. Sandi <b>hanya tampil sekali</b>; minta pengguna menggantinya setelah masuk.</p><div class="card flat"><div class="kv"><span class="k">Email</span><span class="v">' + esc(email) + '</span></div><div class="kv"><span class="k">Kata sandi</span><span class="v" style="font-family:monospace;font-size:17px">' + esc(sandi) + '</span></div></div>', tombol: [{ label: ik('file', 's') + ' Salin', kelas: 'o', aksi: function () { try { navigator.clipboard.writeText('Email: ' + email + '\nKata sandi: ' + sandi); toast('Disalin', 'ok'); } catch (e) { } return false; } }, { label: 'Selesai', kelas: 'p' }] });
}
function formKaryawan(k) {
  Promise.all([Q('karyawan.list', {}), Q('lokasi.list', {})]).then(function (x) {
    var semua = x[0].rows, lok = x[1].lokasi, baru = !k;
    var fields = [
      { judul: 'Identitas' }, { k: 'NIK', label: 'NIK karyawan', ph: baru ? 'Otomatis' : '', bantuan: baru ? 'Kosongkan agar dibuat otomatis (tanggal masuk + urutan, atur di menu Penomoran).' : '' }, { k: 'Nama', label: 'Nama lengkap', wajib: true },
      { k: 'NoKTP', label: 'No. KTP / SIM', ph: '3172…', inputmode: 'numeric' }, { k: 'JenisKelamin', label: 'Jenis kelamin', type: 'select', opsi: ['Laki-Laki', 'Perempuan'] },
      { k: 'TempatLahir', label: 'Tempat lahir' }, { k: 'TanggalLahir', label: 'Tanggal lahir', type: 'date' }, { k: 'Agama', label: 'Agama', type: 'select', opsi: ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'] },
      { k: 'Email', label: 'Email', type: 'email' }, { k: 'NoHP', label: 'No. HP / WhatsApp', type: 'tel', ph: '0812…' },
      { judul: 'Pekerjaan' }, { k: 'Jabatan', label: 'Jabatan', wajib: true }, { k: 'Divisi', label: 'Divisi', wajib: true },
      { k: 'AtasanID', label: 'Atasan langsung', type: 'select', opsi: semua.filter(function (r) { return r.Aktif && (!k || r.id !== k.id); }).map(function (r) { return { v: r.id, l: r.Nama + ' — ' + r.Jabatan }; }), kosong: '— Tidak ada —' },
      { k: 'StatusKerja', label: 'Status kerja', type: 'select', kosong: false, opsi: ['PKWT', 'PKWTT', 'Harian', 'Magang'] },
      { k: 'TanggalMasuk', label: 'Tanggal masuk', type: 'date', wajib: true, def: tglISO() }, { k: 'KuotaCuti', label: 'Kuota cuti / tahun', type: 'number', def: 12 },
      { judul: 'Gaji & uang makan' }, { k: 'GajiProyek', label: 'Gaji pokok proyek / bulan', type: 'rupiah', wajib: baru, ro: !baru, bantuan: baru ? 'Per hari = gaji proyek ÷ jumlah hari bulan itu (28–31), saat berstatus proyek.' : 'Ubah lewat tombol <b>Penyesuaian gaji</b> agar riwayat tercatat.' }, { k: 'GajiStandby', label: 'Gaji standby / bulan', type: 'rupiah', wajib: baru, ro: !baru, bantuan: baru ? 'Per hari = gaji standby ÷ jumlah hari bulan itu (28–31), saat berstatus standby.' : 'Ubah lewat tombol <b>Penyesuaian gaji</b> agar riwayat tercatat.' }, { k: 'DapatUMProyek', label: 'Berhak uang makan saat proyek', type: 'checkbox', def: true }, { k: 'DapatUMStandby', label: 'Berhak uang makan saat standby', type: 'checkbox', def: true },
      { judul: 'Absensi' }, { k: 'BebasAbsen', label: 'Aturan absensi', type: 'select', kosong: false, penuh: true, opsi: [{ v: '', l: 'Wajib absen selfie (gaji & uang makan dari absensi)' }, { v: 'true', l: 'Bebas absen (gaji dibayar penuh tanpa absen)' }],
        bantuan: '<b>Bebas absen:</b> gaji proyek/standby dibayar penuh sebulan. Bila dicentang berhak uang makan, uang makan dibayar setiap hari (Senin–Minggu) dan hanya dipotong pada hari yang dicatat tidak masuk (Monitoring → Koreksi → Alfa, atau izin/sakit/cuti).' },
      { judul: 'Rekening & alamat' }, { k: 'Bank', label: 'Bank' }, { k: 'NoRekening', label: 'No. rekening' }, { k: 'Alamat', label: 'Alamat', type: 'textarea' }
    ];
    if (baru) fields = fields.concat([{ judul: 'Penempatan awal' }, { k: 'LokasiID', label: 'Lokasi', type: 'select', opsi: lok.filter(function (l) { return l.Aktif; }).map(function (l) { return { v: l.id, l: l.Nama + ' (' + l.Jenis + ')' }; }) }, { k: 'StatusPenempatan', label: 'Status', type: 'select', kosong: false, opsi: ['Proyek', 'Standby'] }, { k: 'Shift', label: 'Shift', type: 'select', kosong: false, penuh: true, opsi: [{ v: '1', l: 'Shift 1' }, { v: '2', l: 'Shift 2' }] }, { k: 'WajibSelfie', label: 'Wajib selfie saat absen', type: 'checkbox', def: true },
      { judul: 'Akun aplikasi' }, { k: 'buatAkun', label: 'Buatkan akun login (perlu email)', type: 'checkbox', def: true }, { k: 'Peran', label: 'Peran', type: 'select', kosong: false, opsi: [{ v: 'karyawan', l: 'Karyawan' }, { v: 'atasan', l: 'Atasan / Supervisor' }, { v: 'admin', l: 'Admin HRD' }, { v: 'manajemen', l: 'Manajemen' }] }]);
    var elK = null;
    Form.buka({ judul: baru ? 'Tambah Karyawan' : 'Ubah Data ' + k.Nama, fields: fields, nilai: k, lebar: true,
      tambahan: function (el) { elK = el; pasangKomponenAwal(el, baru, k); if (baru) pasangShift(el, lok.filter(function (l) { return l.Aktif; })); },
      simpan: function (d) { if (d.LokasiID === '') delete d.LokasiID; if (baru) { d.Tunjangan = bacaPaket(elK).Tunjangan.filter(function (t) { return t.Nominal; }); d.Komponen = bacaKomponenAwal(elK); } return T('karyawan.simpan', d); },
      setelah: function (r, d) { toast(baru ? 'Karyawan ditambahkan' + (r.NIK ? ' · NIK ' + r.NIK : '') + (r.komponen ? ' · ' + r.komponen + ' komponen gaji' : '') : 'Data diperbarui', 'ok'); Router.muatUlang(); if (r.sandiSementara) tampilSandi('Akun dibuat', r.akunEmail, r.sandiSementara); } });
  }, gagal);
}
/* v1.3: komponen gaji diisi sekaligus saat tambah karyawan; ubah berikutnya di Payroll → Komponen Gaji */
function barisKomponen(c) {
  c = c || { Jenis: 'Tunjangan', Basis: 'Bulanan' };
  return '<div class="kmp-r"><select class="inp" data-kj><option' + (c.Jenis === 'Tunjangan' ? ' selected' : '') + '>Tunjangan</option><option' + (c.Jenis === 'Potongan' ? ' selected' : '') + '>Potongan</option></select>' +
    '<input class="inp kmp-n" data-kn list="dlTunj" placeholder="Nama komponen" value="' + esc(c.Nama || '') + '">' +
    '<select class="inp" data-kb>' + ['Bulanan', 'Per hari hadir', 'Per hari proyek', 'Per hari standby', 'Sekali'].map(function (b) { return '<option' + (b === c.Basis ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>' +
    '<input class="inp" data-kv inputmode="numeric" placeholder="Nominal" value="' + (c.Nominal ? angka(c.Nominal) : '') + '"><button type="button" class="btn ik sm o" data-kh aria-label="Hapus komponen">' + ik('x', 's') + '</button></div>';
}
function pasangKomponenAwal(el, baru, k) {
  var form = $('form', el), sisip = $$('.tebal', form).filter(function (h) { return /Rekening & alamat/.test(h.textContent); })[0];
  var box = document.createElement('div');
  if (!baru) {   // v1.4: tunjangan karyawan lama ditampilkan saja; perubahan lewat Penyesuaian Gaji (bertanggal berlaku)
    var tj = (k && k.tunjangan) || [];
    box.innerHTML = '<div class="tebal" style="margin-top:6px">Tunjangan tetap</div>' + (tj.length ? tj.map(function (t) { return '<div class="kv"><span class="k">' + esc(t.Nama) + '</span><span class="v">' + teksPaket(t) + '</span></div>'; }).join('') : '<p class="muted kecil" style="margin:4px 0">Belum ada tunjangan tetap.</p>') +
      '<button type="button" class="btn sm o mt" data-pjg>' + ik('naik', 's') + ' Penyesuaian gaji & tunjangan</button><p class="muted kecil" style="margin:6px 0 0">Kenaikan gaji/tunjangan dicatat dengan tanggal berlaku sehingga payroll bulan lalu tidak berubah.</p>';
    form.insertBefore(box, sisip || form.lastElementChild);
    $('[data-pjg]', box).addEventListener('click', function () { var l = el.querySelector('[data-tutup]'); if (l) l.click(); formPenyesuaian(k.id); });
    return;
  }
  box.innerHTML = htmlPaket({ tunjangan: [] }, { gaji: false, judul: 'Tunjangan tetap (dicantumkan di kontrak)', bantuan: 'Isi tunjangan yang diterima karyawan ini. Nominal kosong = tidak diberikan dan tidak dicetak di kontrak.' }) +
    '<div class="tebal" style="margin-top:12px">Komponen lain (opsional)</div><p class="muted kecil" style="margin:2px 0 8px">Potongan tetap atau tunjangan lain di luar daftar di atas. Bisa diubah nanti di Payroll → Komponen Gaji.</p>' +
    '<datalist id="dlTunj">' + TUNJANGAN.map(function (t) { return '<option value="' + esc(t[0]) + '">'; }).join('') + '</datalist><div id="kmpR"></div><button type="button" class="btn sm o" id="kmpT">' + ik('plus', 's') + ' Tambah komponen</button>';
  form.insertBefore(box, sisip || form.lastElementChild);
  pasangPaket(box);
  var rows = $('#kmpR', box);
  $('#kmpT', box).addEventListener('click', function () { rows.insertAdjacentHTML('beforeend', barisKomponen({ Jenis: 'Potongan', Basis: 'Bulanan' })); });
  rows.addEventListener('click', function (e) { var b = e.target.closest('[data-kh]'); if (b) b.closest('.kmp-r').remove(); });
  rows.addEventListener('input', function (e) {
    var t = e.target, r = t.closest('.kmp-r');
    if (t.hasAttribute('data-kv')) { var n = t.value.replace(/\D/g, ''); t.value = n ? angka(n) : ''; }
    if (t.hasAttribute('data-kn')) { var m = TUNJANGAN.filter(function (x) { return x[0] === t.value; })[0]; if (m) $('[data-kb]', r).value = m[1]; }
  });
  rows.addEventListener('change', function (e) { if (e.target.hasAttribute('data-kj')) { var r = e.target.closest('.kmp-r'); $('[data-kb]', r).style.visibility = e.target.value === 'Potongan' ? 'hidden' : ''; } });
}
function bacaKomponenAwal(el) {
  return $$('#kmpR .kmp-r', el).map(function (r) { return { Jenis: $('[data-kj]', r).value, Nama: $('[data-kn]', r).value.trim(), Basis: $('[data-kb]', r).value, Nominal: Number($('[data-kv]', r).value.replace(/\D/g, '')) || 0 }; }).filter(function (c) { return c.Nama && c.Nominal; });
}
/* formKontrak dipindah ke halaman4.js (v1.4: kontrak berpaket gaji) */
/* v1.5.5: pilihan shift mengikuti jam kerja lokasi yang dipilih */
function teksJamShift(m, p) { return m + '–' + p + (p <= m ? ' (pulang esok hari)' : ''); }
function opsiShift(l) {
  var o = [{ v: '1', l: 'Shift 1 · ' + (l ? teksJamShift(l.JamMasuk, l.JamPulang) : 'jam lokasi') }];
  if (l && l.JamMasuk2 && l.JamPulang2) o.push({ v: '2', l: 'Shift 2 · ' + teksJamShift(l.JamMasuk2, l.JamPulang2) });
  return o;
}
function pasangShift(el, lokasi, nmLokasi) {
  var sl = el.querySelector('[name=' + (nmLokasi || 'LokasiID') + ']'), ss = el.querySelector('[name=Shift]'); if (!sl || !ss) return;
  var isi = function () {
    var l = lokasi.filter(function (x) { return x.id === sl.value; })[0], pilih = ss.value || '1', o = opsiShift(l);
    ss.innerHTML = o.map(function (x) { return '<option value="' + x.v + '"' + (x.v === pilih ? ' selected' : '') + '>' + esc(x.l) + '</option>'; }).join('');
    if (!o.some(function (x) { return x.v === pilih; })) ss.value = '1';
    ss.disabled = o.length < 2; ss.title = o.length < 2 ? 'Lokasi ini hanya punya 1 shift' : '';
  };
  sl.addEventListener('change', isi); isi();
}
/* v1.5.8: pindah / tempatkan banyak karyawan sekaligus (mis. satu kru selesai proyek → Standby) */
function formPindahMassal(lokasiSemua, daftar) {
  var aktif = lokasiSemua.filter(function (l) { return l.Aktif; }), pilih = {};
  var divisi = daftar.map(function (r) { return r.Divisi || ''; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
  var sel = function (id, opsi) { return '<select class="inp" id="' + id + '" style="width:auto">' + opsi.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
  var catatan = '<div class="fm" style="margin-top:14px"><div class="fld penuh"><span>Karyawan yang dipindah · <b id="pmJml">0 dipilih</b></span>'
    + '<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0 8px"><input class="inp" id="pmCari" placeholder="Cari nama atau jabatan…" aria-label="Cari karyawan" style="flex:1;min-width:150px">'
    + sel('pmDiv', [['', 'Semua divisi']].concat(divisi.map(function (x) { return [x, x]; }))) + sel('pmSaat', [['', 'Semua penempatan'], ['Proyek', 'Sedang Proyek'], ['Standby', 'Sedang Standby'], ['-', 'Belum ditempatkan']]) + '</div>'
    + '<label class="row nw" style="gap:8px;padding:8px 2px;cursor:pointer"><input type="checkbox" id="pmSemua"> <b>Pilih semua yang tampil</b></label>'
    + '<div id="pmList" style="max-height:290px;overflow:auto;border:1px solid var(--border);border-radius:12px"></div></div></div>'
    + '<p class="muted kecil" style="margin:10px 0 0">Setiap karyawan mendapat penempatan baru mulai tanggal di atas; penempatan lamanya ditutup sehari sebelumnya, sehingga dalam satu bulan gaji proyek dan gaji standby terbagi otomatis per hari. Yang sudah di lokasi & status yang sama dilewati.</p>';
  Form.buka({ judul: 'Pindah Penempatan Sekaligus', lebar: true, nilai: { Status: 'Standby', Shift: '1', TanggalMulai: tglISO(), WajibSelfie: true }, catatan: catatan, label: 'Pindahkan', fields: [
      { k: 'LokasiID', label: 'Lokasi baru', type: 'select', wajib: true, penuh: true, opsi: aktif.map(function (l) { return { v: l.id, l: l.Nama + ' (' + l.Jenis + ')' }; }) },
      { k: 'Status', label: 'Status', type: 'select', kosong: false, opsi: ['Proyek', 'Standby'] }, { k: 'Shift', label: 'Shift', type: 'select', kosong: false, opsi: [{ v: '1', l: 'Shift 1' }, { v: '2', l: 'Shift 2' }] },
      { k: 'TanggalMulai', label: 'Berlaku mulai', type: 'date', wajib: true, def: tglISO() }, { k: 'WajibSelfie', label: 'Wajib selfie & GPS saat absen', type: 'checkbox', def: true }
    ],
    tambahan: function (el) {
      pasangShift(el, aktif);
      var list = el.querySelector('#pmList'), cari = el.querySelector('#pmCari'), dv = el.querySelector('#pmDiv'), saat = el.querySelector('#pmSaat'), semua = el.querySelector('#pmSemua'), jml = el.querySelector('#pmJml');
      var tampil = function () {
        var q = cari.value.trim().toLowerCase();
        return daftar.filter(function (r) {
          if (dv.value && r.Divisi !== dv.value) return false;
          if (saat.value === '-' ? !!r.Status : (saat.value && r.Status !== saat.value)) return false;
          return !q || (r.Nama + ' ' + (r.Jabatan || '')).toLowerCase().indexOf(q) >= 0;
        });
      };
      var hitung = function () { var n = Object.keys(pilih).filter(function (k) { return pilih[k]; }).length; jml.textContent = n + ' dipilih'; };
      var isi = function () {
        var rows = tampil();
        list.innerHTML = rows.length ? rows.map(function (r) {
          return '<label class="row nw" style="gap:10px;padding:9px 12px;border-bottom:1px solid var(--border);cursor:pointer"><input type="checkbox" value="' + esc(r.KaryawanID) + '"' + (pilih[r.KaryawanID] ? ' checked' : '') + '>'
            + '<span class="grow"><b>' + esc(r.Nama) + '</b><small class="muted" style="display:block">' + esc(r.Jabatan || '-') + (r.Divisi ? ' · ' + esc(r.Divisi) : '') + '</small></span>'
            + '<span style="text-align:right">' + (r.Status ? tag(r.Status, r.Status === 'Proyek' ? 'ungu' : 'abu') + '<small class="muted" style="display:block">' + esc(r.Lokasi) + '</small>' : tag('Belum ditempatkan', 'high')) + '</span></label>';
        }).join('') : '<div class="muted kecil" style="padding:14px">Tidak ada karyawan yang cocok.</div>';
        semua.checked = rows.length > 0 && rows.every(function (r) { return pilih[r.KaryawanID]; });
        hitung();
      };
      list.addEventListener('change', function (e) { if (e.target.type === 'checkbox') { pilih[e.target.value] = e.target.checked; isi(); } });
      semua.addEventListener('change', function () { tampil().forEach(function (r) { pilih[r.KaryawanID] = semua.checked; }); isi(); });
      [cari, dv, saat].forEach(function (x) { x.addEventListener('input', isi); x.addEventListener('change', isi); });
      isi();
    },
    simpan: function (d) {
      var ids = Object.keys(pilih).filter(function (k) { return pilih[k]; });
      if (!ids.length) return Promise.reject({ message: 'Pilih minimal satu karyawan.' });
      d.KaryawanIDs = ids; if (!d.Shift) d.Shift = '1';
      return T('penempatan.massal', d);
    },
    setelah: function (h) {
      toast(h.dipindah.length + ' karyawan dipindah' + (h.sama.length ? ' · ' + h.sama.length + ' sudah sama' : ''), h.gagal.length ? 'err' : 'ok');
      if (h.gagal.length) Lembar.buka({ judul: h.gagal.length + ' karyawan tidak dipindah', isi: '<div class="kecil">' + h.gagal.map(function (g) { return '<div class="kv"><span class="k">' + esc(g.Nama) + '</span><span class="v">' + esc(g.pesan) + '</span></div>'; }).join('') + '</div>', tombol: [{ label: 'Tutup', kelas: 'p' }] });
      Router.muatUlang();
    } });
}
function formPenempatan(kid, nama, kini) {
  Q('lokasi.list', {}).then(function (x) {
    var aktif = x.lokasi.filter(function (l) { return l.Aktif; });
    Form.buka({ judul: 'Penempatan ' + (nama || ''), nilai: kini ? { LokasiID: kini.LokasiID, Status: kini.Status || 'Proyek', Shift: kini.Shift || '1', TanggalMulai: tglISO(), WajibSelfie: kini.WajibSelfie !== false } : null, fields: [
      { k: 'LokasiID', label: 'Lokasi baru', type: 'select', wajib: true, penuh: true, opsi: aktif.map(function (l) { return { v: l.id, l: l.Nama + ' (' + l.Jenis + ')' }; }) },
      { k: 'Shift', label: 'Shift', type: 'select', kosong: false, penuh: true, opsi: [{ v: '1', l: 'Shift 1' }, { v: '2', l: 'Shift 2' }] },
      { k: 'Status', label: 'Status', type: 'select', kosong: false, opsi: ['Proyek', 'Standby'] }, { k: 'TanggalMulai', label: 'Berlaku mulai', type: 'date', wajib: true, def: tglISO() },
      { k: 'WajibSelfie', label: 'Wajib selfie & GPS saat absen', type: 'checkbox', def: true }
    ], catatan: '<p class="muted kecil" style="margin:10px 0 0">Penempatan lama ditutup sehari sebelum tanggal mulai. Riwayat lama tidak diubah sehingga payroll periode lalu tetap akurat. Pindah shift = buat penempatan baru dengan shift baru.</p>',
      label: 'Tempatkan', tambahan: function (el) { pasangShift(el, aktif); },
      simpan: function (d) { d.KaryawanID = kid; if (!d.Shift) d.Shift = '1'; return T('penempatan.simpan', d); }, setelah: function () { toast('Penempatan disimpan', 'ok'); Router.muatUlang(); } });
  }, gagal);
}
function detailKaryawan(id) {
  Q('karyawan.detail', { id: id }).then(function (k) {
    var h = '<div class="row nw" style="gap:14px;margin-bottom:12px"><span class="av" style="width:60px;height:60px">' + esc(inisial(k.Nama)) + '</span><div class="grow"><b style="font-size:18px">' + esc(k.Nama) + '</b><div class="muted kecil">' + esc(k.NIK) + ' · ' + esc(k.Jabatan) + ' · ' + esc(k.Divisi) + '</div><div class="row" style="margin-top:6px">' + tag(k.Aktif ? 'Aktif' : 'Nonaktif', k.Aktif ? 'low' : 'abu') + (k.penempatan ? tag(k.penempatan.Status, k.penempatan.Status === 'Proyek' ? 'ungu' : 'abu') + '<span class="tag abu">' + esc(k.penempatan.Lokasi) + '</span>' : '') + '</div></div></div>';
    h += '<div class="gk"><div class="card flat">' + [['Email', k.Email], ['No. HP', k.NoHP], ['No. KTP / SIM', k.NoKTP || '-'], ['Tempat, tgl lahir', (k.TempatLahir || '-') + (k.TanggalLahir ? ', ' + tglP(k.TanggalLahir) : '')], ['Jenis kelamin · Agama', (k.JenisKelamin || '-') + ' · ' + (k.Agama || '-')], ['Atasan', k.Atasan], ['Status kerja', k.StatusKerja], ['Tanggal masuk', tglP(k.TanggalMasuk)], ['Gaji pokok proyek', rp(k.GajiProyek)], ['Gaji standby', rp(k.GajiStandby)]].concat((k.tunjangan || []).map(function (t) { return [t.Nama, teksPaket(t)]; })).concat((k.gajiTerjadwal || []).map(function (g) { return ['Terjadwal mulai ' + tglP(g.BerlakuMulai, 1), 'Proyek ' + rp(g.GajiProyek) + ' · Standby ' + rp(g.GajiStandby)]; })).concat([['Uang makan', (k.DapatUMProyek ? 'Proyek ✓' : 'Proyek ✗') + ' · ' + (k.DapatUMStandby ? 'Standby ✓' : 'Standby ✗')], ['Absensi', k.BebasAbsen ? 'Bebas absen · gaji dibayar penuh' : 'Wajib absen selfie']], (k.tarifKhusus || []).map(function (t) { return ['Uang makan khusus', t.Lokasi + ' · ' + t.Status + ' · ' + rp(t.Nominal) + '/hari' + (t.BerlakuMulai > tglISO() ? ' (mulai ' + tglP(t.BerlakuMulai, 1) + ')' : '')]; }), [['Sisa cuti', k.sisaCuti.sisa + ' / ' + k.sisaCuti.kuota + ' hari'], ['Rekening', (k.Bank || '-') + ' ' + (k.NoRekening || '')],
      ['BPJS Kesehatan', k.bpjs && k.bpjs.NoBPJSKes ? k.bpjs.NoBPJSKes + (k.bpjs.KartuKesID ? ' · kartu ✓' : ' · kartu belum') : 'Belum diisi'], ['BPJS Ketenagakerjaan', k.bpjs && k.bpjs.NoBPJSTK ? k.bpjs.NoBPJSTK + (k.bpjs.KartuTKID ? ' · kartu ✓' : ' · kartu belum') : 'Belum diisi'], ['Akun', k.akun ? k.akun.Email + ' (' + k.akun.Peran + ')' : 'Belum ada']]).map(function (r) { return '<div class="kv"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1] || '-') + '</span></div>'; }).join('') + '</div>';
    h += '<div><div class="tebal">Riwayat kontrak</div>' + (k.riwayatKontrak.length ? k.riwayatKontrak.map(function (c) { return '<div class="kv"><span class="k">' + esc(c.Nomor) + '<small>' + esc(c.Jenis) + ' · ' + tglP(c.TanggalMulai, 1) + ' – ' + (c.TanggalAkhir ? tglP(c.TanggalAkhir, 1) : 'tetap') + '</small></span><span class="row nw">' + tag(c.status) + '<button class="btn ik sm o" data-kt="' + c.id + '" aria-label="Unduh kontrak" title="Unduh PDF">' + ik('pdf', 's') + '</button><button class="btn ik sm o" data-up="' + c.id + '" data-j="kontrak" aria-label="Unggah kontrak bertanda tangan" title="Unggah PDF bertanda tangan">' + ik('upload', 's') + '</button>' + (c.ttd ? '<button class="btn ik sm soft" data-ttd="' + c.id + '" data-j="kontrak" aria-label="Unduh kontrak bertanda tangan" title="Unduh versi TTD">' + ik('download', 's') + '</button>' : '<button class="btn ik sm o" data-ktu="' + c.id + '" aria-label="Lihat & ubah kontrak" title="Lihat & ubah">' + ik('edit', 's') + '</button>') + '</span></div>'; }).join('') : '<p class="muted kecil">Belum ada kontrak.</p>') +
      '<div class="tebal mt">Riwayat penempatan</div>' + (k.riwayatPenempatan.length ? k.riwayatPenempatan.map(function (p) { return '<div class="kv"><span class="k">' + esc(p.Lokasi) + '<small>' + tglP(p.TanggalMulai, 1) + ' – ' + (p.TanggalSelesai ? tglP(p.TanggalSelesai, 1) : 'sekarang') + ' · ' + esc(p.NamaShift || 'Shift 1') + ' ' + esc(p.JamShift || '') + (p.WajibSelfie ? '' : ' · tanpa selfie') + '</small></span>' + tag(p.Status, p.Status === 'Proyek' ? 'ungu' : 'abu') + '</div>'; }).join('') : '<p class="muted kecil">Belum ditempatkan.</p>') +
      '<div class="row between mt"><span class="tebal">Dokumen karyawan</span><button class="btn sm o" data-unggahdok>' + ik('upload', 's') + ' Unggah</button></div><div id="dkL">' + htmlDaftarDok(k.dokumen || [], true) + '</div></div></div>';
    var tombol = [{ label: ik('edit', 's') + ' Ubah', aksi: function () { formKaryawan(k); } }, { label: ik('naik', 's') + ' Penyesuaian gaji', aksi: function () { formPenyesuaian(k.id); } }, { label: ik('pin', 's') + ' Pindah penempatan', aksi: function () { formPenempatan(k.id, k.Nama, k.penempatan); } }, { label: ik('pdf', 's') + ' Kontrak', kelas: 'p', aksi: function () { formKontrak(k.id); } }];
    var l = Lembar.buka({ judul: 'Detail Karyawan', isi: h + '<div class="row mt2">' + (k.akun ? '<button class="btn sm o" data-reset="' + k.akun.id + '">' + ik('lock', 's') + ' Reset sandi</button>' : (k.Email ? '<button class="btn sm o" data-akun>' + ik('user', 's') + ' Buat akun</button>' : '')) + '<button class="btn sm ' + (k.Aktif ? 'bahaya' : 'hijau') + '" data-aktif>' + (k.Aktif ? 'Nonaktifkan' : 'Aktifkan kembali') + '</button></div>', tombol: tombol, lebar: true });
    pasangDok($('#dkL', l.el), function () { l.tutup(); detailKaryawan(k.id); });
    l.el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-unggahdok')) { l.tutup(); formDokumen(k.id, k.Nama); }
      if (b.hasAttribute('data-ktu')) Q('kontrak.list', {}, { paksa: true }).then(function (ks) { var kt = ks.filter(function (x) { return x.id === b.getAttribute('data-ktu'); })[0]; if (kt) { l.tutup(); detailKontrak(kt); } }, gagal);
      if (b.hasAttribute('data-kt')) unduhDok('kontrak', b.getAttribute('data-kt'), b);
      if (b.hasAttribute('data-up')) unggahTTD('kontrak', b.getAttribute('data-up'), b).then(function () { l.tutup(); });
      if (b.hasAttribute('data-ttd')) unduhTTD('kontrak', b.getAttribute('data-ttd'), b);
      if (b.hasAttribute('data-reset')) konfirmasi('Reset kata sandi?', 'Sandi lama tidak berlaku dan semua sesi akun ini berakhir.', 'Reset').then(function (y) { if (y) T('pengguna.resetSandi', { id: b.getAttribute('data-reset') }).then(function (r) { l.tutup(); tampilSandi('Sandi baru', k.akun.Email, r.sandiSementara); }, gagal); });
      if (b.hasAttribute('data-akun')) T('pengguna.simpan', { Email: k.Email, Nama: k.Nama, Peran: 'karyawan', KaryawanID: k.id }).then(function (r) { l.tutup(); tampilSandi('Akun dibuat', k.Email, r.sandiSementara); Router.muatUlang(); }, gagal);
      if (b.hasAttribute('data-aktif')) konfirmasi(k.Aktif ? 'Nonaktifkan karyawan?' : 'Aktifkan kembali?', k.Aktif ? 'Akun login ikut dinonaktifkan. Data tetap tersimpan.' : 'Karyawan dan akunnya aktif kembali.', 'Lanjutkan', k.Aktif ? 'bahaya' : 'p').then(function (y) { if (y) T('karyawan.nonaktif', { id: k.id, aktif: !k.Aktif }).then(function () { l.tutup(); toast('Status diperbarui', 'ok'); Router.muatUlang(); }, gagal); });
    });
  }, gagal);
}
/* v1.5.3: status kontrak per karyawan untuk tabel & kartu */
function tagKontrak(r) {
  if (!r.kontrak) return tag('Tanpa kontrak', 'abu');
  var s = r.kontrak.status; return tag(s === 'Diakhiri' ? 'Diakhiri' : s === 'Habis' ? 'Habis' : s === 'Akan Habis' ? 'Akan Habis' : 'Aktif');
}
function sisaKontrak(k) {
  if (!k || !k.TanggalAkhir) return '';
  var n = Math.round((new Date(k.TanggalAkhir + 'T00:00:00') - new Date(tglISO() + 'T00:00:00')) / 864e5);
  return n < 0 ? '<small class="merah">lewat ' + (-n) + ' hari</small>' : n <= 30 ? '<small class="oranye">' + (n ? n + ' hari lagi' : 'berakhir hari ini') + '</small>' : '';
}
function perluKontrak(r) { return r.Aktif && Sesi.peran() === 'admin' && (!r.kontrak || r.kontrak.status === 'Habis' || r.kontrak.status === 'Diakhiri'); }
Router.daftar('karyawan', {
  judul: 'Karyawan & Kontrak', kerangka: 'tabel',
  muat: function () { return [['karyawan.list', {}]]; },
  render: function (ctx) {
    var st = hst('karyawan', { q: '', tab: 'karyawan' }), stK = hst('karyawan_kontrak', { q: '', chip: '' });
    return Promise.all([Q('karyawan.list', {}), st.tab === 'kontrak' ? Q('kontrak.list', {}) : null]).then(function (x) {
      var d = x[0];
      if (ctx.basi()) return;
      var s = d.stat, tombol = '<button class="btn o" data-kontrak>' + ik('pdf', 's') + ' Buat Kontrak PDF</button><button class="btn p" data-tambah>' + ik('plus', 's') + ' Tambah Karyawan</button>';
      var h = hdrM('Karyawan & Kontrak', { back: true, kanan: TOMBOL_SEGAR('btn ik o') + '<button class="btn ik p" data-tambah aria-label="Tambah">' + ik('plus') + '</button>' }) + hdrD('Data Karyawan & Kontrak', 'Kelola database karyawan, penempatan proyek, serta status masa berlaku kontrak kerja.', tombol);
      /* v1.5.3: ringkasan status kontrak (dihitung dari daftar yang sama dengan tabel); kartu bisa diklik untuk menyaring */
      var aktifK = d.rows.filter(function (r) { return r.Aktif; }), stK = function (r) { return r.kontrak ? r.kontrak.status : 'Tanpa'; };
      var nHabis = aktifK.filter(function (r) { return stK(r) === 'Habis' || stK(r) === 'Diakhiri'; }).length, nTanpa = aktifK.filter(function (r) { return !r.kontrak; }).length;
      var f = st.f = st.f || {}, kartuOn = function (fk) { return !!fk && f.kon === fk && !f.div && !f.pen && !f.sts; };   // kartu menyala bila daftar hanya disaring oleh kartu itu
      var kartuK = function (fk, label, n, ikon, warna, catatan) { return '<button type="button" class="card stat-d stat-k' + (kartuOn(fk) ? ' on' : '') + '" data-fk="' + fk + '" aria-pressed="' + kartuOn(fk) + '" aria-label="' + (fk ? 'Saring daftar: ' : 'Tampilkan semua: ') + label.replace(/&le;/g, '≤') + ' ' + n + '"><div class="row nw between"><span class="l">' + label + '</span><span class="tile s ' + warna + '">' + ik(ikon, 's') + '</span></div><div class="row" style="margin-top:14px;align-items:center"><span class="n" style="margin:0">' + n + '</span>' + (n && catatan ? catatan : '') + '</div></button>'; };
      h += '<div class="g6k">' + kartuK('', 'Total Karyawan', s.total, 'users', 't-blue') + kartuK('Kontrak Aktif', 'Kontrak Aktif', s.kontrakAktif, 'perisai', 't-green') + kartuK('Kontrak Akan Habis', 'Habis &le; 30 Hari', s.habis30, 'clock', 't-orange', tag('Perlu Perhatian', 'med')) +
        kartuK('Kontrak Habis', 'Kontrak Habis', nHabis, 'awas', 't-pink', tag('Perlu Diperpanjang', 'high')) + kartuK('Tanpa Kontrak', 'Tidak Ada Kontrak', nTanpa, 'file', 't-ungu', tag('Perlu Dibuat', 'abu')) +
        '<a class="card stat-d stat-k" href="#/resign" aria-label="Buka menu Resign: ' + s.resign + ' pengajuan"><div class="row nw between"><span class="l">Pengajuan Resign</span><span class="tile s t-pink">' + ik('door', 's') + '</span></div><div class="row" style="margin-top:14px;align-items:center"><span class="n" style="margin:0">' + s.resign + '</span><span class="ke">Lihat' + ik('kanan', 'xs') + '</span></div></a></div>';
      h += '<div class="seg mt2" style="max-width:420px"><button data-tabk="karyawan" class="' + (st.tab !== 'kontrak' ? 'on' : '') + '">Data Karyawan</button><button data-tabk="kontrak" class="' + (st.tab === 'kontrak' ? 'on' : '') + '">Kontrak & Komponen Gaji</button></div>';
      h += '<div class="card mt"><div id="tblK"></div></div><button class="btn o besar mt hanya-m" data-kontrak>' + ik('pdf', 's') + ' Buat Kontrak PDF</button>';
      ctx.el.innerHTML = h;
      ctx.on('click', '[data-tabk]', function (e, b) { st.tab = b.getAttribute('data-tabk'); Router.tampilkan(true); });
      ctx.on('click', '[data-fk]', function (e, b) { var fk = b.getAttribute('data-fk'); f.kon = kartuOn(fk) ? '' : fk; f.div = f.pen = f.sts = ''; st.tab = 'karyawan'; st.hal = 1; st.gulir = !!f.kon; Router.tampilkan(true); });
      ctx.on('click', '[data-bk]', function (e, b) { e.stopPropagation(); formKontrak(b.getAttribute('data-bk')); });
      ctx.on('click', '[data-tambah]', function () { formKaryawan(); });
      ctx.on('click', '[data-kontrak]', function () { formKontrak(); });
      if (st.tab === 'kontrak') {   // v1.4: daftar kontrak beserta paket gajinya
        Tabel(ctx.el.querySelector('#tblK'), { baris: x[1], state: stK, cari: ['Nomor', 'Nama', 'NIK', 'Jabatan'], phCari: 'Cari nomor kontrak atau nama…', urut: 'TanggalMulai',
          chips: { k: 'status', opsi: ['Aktif', 'Akan Habis', 'Habis', 'Diakhiri'] },
          kolom: [{ k: 'Nomor', label: 'Kontrak', render: function (r) { return '<b>' + esc(r.Nomor) + '</b><small>' + esc(r.Jenis) + (r.StatusDasar === 'Diperpanjang' ? ' · diperpanjang' : '') + '</small>'; } },
            { k: 'Nama', label: 'Karyawan', render: function (r) { return esc(r.Nama) + '<small>' + esc(r.Jabatan) + '</small>'; } },
            { k: 'TanggalMulai', label: 'Masa berlaku', render: function (r) { return tglP(r.TanggalMulai, 1) + '<small>s.d. ' + (r.TanggalAkhir ? tglP(r.TanggalAkhir, 1) : 'tidak tertentu') + '</small>'; } },
            { k: 'GajiProyek', label: 'Gaji proyek / standby', r: true, render: function (r) { return (r.GajiProyek ? rp(r.GajiProyek) : '-') + '<small>' + (r.GajiStandby ? rp(r.GajiStandby) : '-') + '</small>'; } },
            { k: 'tj', label: 'Tunjangan', sort: false, render: function (r) { var t = (r.tunjangan || []).filter(function (x) { return x.Nominal; }); return t.length ? '<span class="kecil">' + t.map(function (x) { return esc(x.Nama.replace(/^Tunjangan /, '')) + ' ' + rpSingkat(x.Nominal); }).join(', ') + '</span>' : '<span class="muted">-</span>'; } },
            { k: 'status', label: 'Status', render: function (r) { return tag(r.status) + (r.ttd ? '<small>bertanda tangan</small>' : ''); } },
            { k: 'ak', label: 'Aksi', sort: false, r: true, render: function (r) { return '<div class="row nw" style="justify-content:flex-end"><button class="btn sm soft" data-ktd="' + r.id + '">Detail</button><button class="btn ik sm o" data-kt="' + r.id + '" aria-label="Unduh kontrak">' + ik('download', 's') + '</button></div>'; } }],
          kartu: function (r) { var t = (r.tunjangan || []).filter(function (x) { return x.Nominal; }); return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.Nomor) + '</small></div>' + tag(r.status) + '</div><div class="kv"><span>Gaji proyek</span><span>' + (r.GajiProyek ? rp(r.GajiProyek) : '-') + '</span></div><div class="kv"><span>Gaji standby</span><span>' + (r.GajiStandby ? rp(r.GajiStandby) : '-') + '</span></div>' + (t.length ? '<div class="kv"><span>Tunjangan</span><span>' + t.length + ' komponen</span></div>' : ''); },
          klik: function (r) { detailKontrak(r); }, kosong: '<b>Belum ada kontrak</b><br><span class="kecil">Tekan Buat Kontrak PDF.</span>' });
        ctx.on('click', '[data-ktd]', function (e, b) { var r = x[1].filter(function (k) { return k.id === b.getAttribute('data-ktd'); })[0]; if (r) detailKontrak(r); });
        ctx.on('click', '[data-kt]', function (e, b) { unduhDok('kontrak', b.getAttribute('data-kt'), b); });
        return;
      }
      d.rows.forEach(function (r) { r.lokasiNama = r.penempatan ? r.penempatan.Lokasi : ''; r.kontrakAkhir = r.kontrak ? r.kontrak.TanggalAkhir || '9999' : ''; r.kontrakStatus = r.kontrak ? r.kontrak.status : ''; });
      Tabel(ctx.el.querySelector('#tblK'), {
        baris: d.rows, state: st, cari: ['Nama', 'NIK', 'Jabatan', 'Divisi', 'lokasiNama'], phCari: 'Cari nama, NIK, atau lokasi…',
        saring: {   // v1.5.11: 4 dropdown yang bisa digabung (menggantikan baris chip yang terpotong)
          kelompok: [{ k: 'div', label: 'Divisi', awal: 'Semua divisi', opsi: d.divisi.map(function (v) { return [v, v]; }) },
            { k: 'pen', label: 'Penempatan', awal: 'Semua', opsi: [['Proyek', 'Proyek'], ['Standby', 'Standby'], ['Bebas Absen', 'Bebas absen']] },
            { k: 'kon', label: 'Kontrak', awal: 'Semua kontrak', opsi: [['Kontrak Aktif', 'Aktif'], ['Kontrak Akan Habis', 'Akan habis'], ['Kontrak Habis', 'Habis'], ['Tanpa Kontrak', 'Belum ada']] },
            { k: 'sts', label: 'Status', awal: 'Aktif', hitungAwal: true, opsi: [['Nonaktif', 'Nonaktif']] }],
          cocok: function (r, k, v) {
            if (k === 'sts') return v === 'Nonaktif' ? !r.Aktif : !!r.Aktif;
            if (!v) return true;
            if (k === 'div') return r.Divisi === v;
            if (k === 'pen') return v === 'Bebas Absen' ? !!r.BebasAbsen : !!r.penempatan && r.penempatan.Status === v;
            var ks = r.kontrak ? r.kontrak.status : '';
            if (v === 'Kontrak Aktif') return ks === 'Aktif' || ks === 'Akan Habis';
            if (v === 'Kontrak Akan Habis') return ks === 'Akan Habis';
            if (v === 'Kontrak Habis') return ks === 'Habis' || ks === 'Diakhiri';
            return !r.kontrak; },
          tersembunyi: { k: 'sts', nilai: 'Nonaktif', label: 'karyawan nonaktif' },
          ubah: function () { ctx.el.querySelectorAll('[data-fk]').forEach(function (b) { var on = kartuOn(b.getAttribute('data-fk')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); } },
        kolom: [
          { k: 'Nama', label: 'Karyawan', render: function (r) { return '<div class="row nw"><span class="av xs">' + inisial(r.Nama) + '</span><div><b>' + esc(r.Nama) + '</b><small>NIK: ' + esc(r.NIK) + '</small></div></div>'; } },
          { k: 'Jabatan', label: 'Jabatan & Divisi', render: function (r) { return esc(r.Jabatan) + '<small>' + esc(r.Divisi) + '</small>'; } },
          { k: 'lokasiNama', label: 'Penempatan', render: function (r) { return r.penempatan ? '<div class="row nw">' + tag(r.penempatan.Status, r.penempatan.Status === 'Proyek' ? 'ungu' : 'abu') + '<span>' + esc(r.penempatan.Lokasi) + '</span></div>' + (r.BebasAbsen ? '<small>Bebas absen</small>' : '') : '<span class="muted">Belum ditempatkan</span>' + (r.BebasAbsen ? '<small>Bebas absen</small>' : ''); } },
          { k: 'kontrakAkhir', label: 'Kontrak Berakhir', render: function (r) { return r.kontrak ? (r.kontrak.TanggalAkhir ? tglP(r.kontrak.TanggalAkhir, 1) + sisaKontrak(r.kontrak) : 'Tetap') : '<span class="muted">-</span>'; } },
          { k: 'kontrakStatus', label: 'Status', render: function (r) { return tagKontrak(r); } },
          { k: 'aksi', label: 'Aksi', sort: false, r: true, render: function (r) { return '<div class="row nw" style="justify-content:flex-end">' + (perluKontrak(r) ? '<button class="btn sm p" data-bk="' + r.id + '">' + ik('pdf', 's') + ' Buat Kontrak</button>' : '') + '<button class="btn sm soft" data-det="' + r.id + '">Lihat Detail</button>' + (r.kontrak && r.kontrak.id ? '<button class="btn ik sm o" data-kt="' + r.kontrak.id + '" aria-label="Unduh kontrak">' + ik('download', 's') + '</button>' : '') + '</div>'; } }
        ],
        kartu: function (r) { return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + ' · ' + esc(r.Divisi) + '</small></div>' + tagKontrak(r) + '</div><div class="kv"><span>Penempatan</span><span>' + (r.penempatan ? esc(r.penempatan.Lokasi) + ' · ' + r.penempatan.Status : '-') + (r.BebasAbsen ? ' · Bebas absen' : '') + '</span></div><div class="kv"><span>Kontrak berakhir</span><span>' + (r.kontrak ? (r.kontrak.TanggalAkhir ? tglP(r.kontrak.TanggalAkhir, 1) + sisaKontrak(r.kontrak) : 'Tetap') : '-') + '</span></div>' +
          (perluKontrak(r) ? '<button class="btn sm p blok" data-bk="' + r.id + '" style="margin-top:10px">' + ik('pdf', 's') + ' Buat Kontrak</button>' : ''); },
        klik: function (r) { detailKaryawan(r.id); }
      });
      ctx.on('click', '[data-det]', function (e, b) { detailKaryawan(b.getAttribute('data-det')); });
      ctx.on('click', '[data-kt]', function (e, b) { unduhDok('kontrak', b.getAttribute('data-kt'), b); });
      setTimeout(function () {   // setelah kartu ditekan, gulir ke daftar
        if (st.gulir) { st.gulir = false; var t = ctx.el.querySelector('#tblK'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }, 80);
    });
  }
});

/* ============================ LOKASI & PENEMPATAN ============================ */
var HARI_KERJA_OPSI = [{ v: '1,2,3,4,5', l: 'Senin–Jumat' }, { v: '1,2,3,4,5,6', l: 'Senin–Sabtu' }, { v: '0,1,2,3,4,5,6', l: 'Senin–Minggu (setiap hari)' }];
function teksHariKerja(v) { var k = String(v || '').split(',').sort().join(','), o = HARI_KERJA_OPSI.filter(function (x) { return x.v === k; })[0]; return o ? o.l.replace(' (setiap hari)', '') : v ? k.split(',').map(function (n) { return HARI[+n].slice(0, 3); }).join(', ') : ''; }
/* v1.5.12: hari libur untuk semua lokasi atau lokasi tertentu */
function formLibur(x, lokasi) {
  var pilih = {}; if (x) String(x.LokasiID).split(',').forEach(function (i) { if (i) pilih[i] = true; });
  Form.buka({ judul: x ? 'Ubah Hari Libur' : 'Tambah Hari Libur', nilai: x || { Cakupan: 'Lokasi', DibayarGaji: 'ya', DibayarUM: 'ya' }, fields: [
    { k: 'Nama', label: 'Keterangan', wajib: true, penuh: true, ph: 'mis. Libur adat setempat' }, { k: 'Tanggal', label: 'Mulai', type: 'date', wajib: true }, { k: 'Selesai', label: 'Sampai (kosong = 1 hari)', type: 'date' },
    { k: 'Cakupan', label: 'Berlaku di', type: 'select', kosong: false, penuh: true, opsi: [{ v: 'Lokasi', l: 'Lokasi tertentu' }, { v: 'Merah', l: 'Tanggal merah (proyek yang tetap masuk tidak libur)' }, { v: 'Semua', l: 'Semua lokasi tanpa kecuali' }] },
    { k: 'DibayarGaji', label: 'Gaji', type: 'select', kosong: false, opsi: [{ v: 'ya', l: 'Dibayar' }, { v: 'tidak', l: 'Tidak dibayar' }] }, { k: 'DibayarUM', label: 'Uang makan', type: 'select', kosong: false, opsi: [{ v: 'ya', l: 'Dibayar' }, { v: 'tidak', l: 'Tidak dibayar' }] }
  ], catatan: '<div id="lokLibur" style="margin-top:12px"><b class="kecil">Pilih lokasi</b><div style="display:grid;gap:2px;margin-top:6px">' + lokasi.filter(function (l) { return l.Aktif || pilih[l.id]; }).map(function (l) { return '<label class="cek"><input type="checkbox" data-ll="' + esc(l.id) + '"' + (pilih[l.id] ? ' checked' : '') + '> ' + esc(l.Nama) + ' <span class="muted kecil">' + l.jumlah + ' orang</span></label>'; }).join('') + '</div></div><p class="muted kecil" style="margin:10px 0 0">Karyawan di lokasi yang libur tidak wajib absen dan tidak dihitung Alfa. Yang tetap masuk bisa absen dan tercatat Hadir.</p>' + (x ? '<button type="button" class="btn sm o mt" id="hapusLibur">' + ik('hapus', 's') + ' Hapus hari libur ini</button>' : ''),
    simpan: function (d) { d.LokasiID = Object.keys(pilih).filter(function (i) { return pilih[i]; }).join(','); return T('libur.simpan', d); }, setelah: function () { toast('Hari libur disimpan', 'ok'); Router.muatUlang(); },
    tambahan: function (el) {
      var c = el.querySelector('[name=Cakupan]'), w = el.querySelector('#lokLibur'), u = function () { w.style.display = c.value === 'Lokasi' ? '' : 'none'; }; c.addEventListener('change', u); u();
      w.addEventListener('change', function (e) { var i = e.target.getAttribute('data-ll'); if (i) pilih[i] = e.target.checked; });
      var hp = el.querySelector('#hapusLibur'); if (hp) hp.onclick = function () { konfirmasi('Hapus hari libur?', x.Nama + ' akan dihapus. Hari itu kembali menjadi hari biasa.', 'Hapus', 'bahaya').then(function (y) { if (y) T('libur.hapus', { id: x.id }).then(function () { toast('Hari libur dihapus'); var t = el.closest('.ovl') || document.querySelector('.ovl'); var b = t && t.querySelector('[data-tutup]'); if (b) b.click(); Router.muatUlang(); }, gagal); }); };
    } });
}
function formLokasi(l) {
  Form.buka({ judul: l ? 'Ubah Lokasi' : 'Tambah Lokasi', nilai: l || { Jenis: 'Proyek', Radius: 100, JamMasuk: '08:00', JamPulang: '17:00', JamMasuk2: '', JamPulang2: '', Aktif: true }, fields: [
    { k: 'Nama', label: 'Nama proyek / standby', wajib: true, penuh: true }, { k: 'Jenis', label: 'Jenis', type: 'select', kosong: false, opsi: ['Proyek', 'Standby'] }, { k: 'Radius', label: 'Radius absensi (meter)', type: 'number', min: 20 },
    { k: 'Lat', label: 'Latitude', type: 'number', step: 'any', wajib: true }, { k: 'Lng', label: 'Longitude', type: 'number', step: 'any', wajib: true },
    { judul: 'Jam kerja', ket: 'Kosongkan jam Shift 2 bila lokasi ini hanya 1 shift. Jam pulang lebih awal dari jam masuk = pulang esok hari.' }, { k: 'JamMasuk', label: 'Shift 1 · jam masuk', type: 'time', wajib: true }, { k: 'JamPulang', label: 'Shift 1 · jam pulang', type: 'time', wajib: true },
    { k: 'JamMasuk2', label: 'Shift 2 · jam masuk', type: 'time' }, { k: 'JamPulang2', label: 'Shift 2 · jam pulang', type: 'time' },
    { judul: 'Zona waktu & hari kerja', ket: 'Jam kerja di atas dibaca menurut zona waktu lokasi ini.' }, { k: 'Zona', label: 'Zona waktu', type: 'select', kosong: false, opsi: [{ v: 'WIB', l: 'WIB (Jawa, Sumatera, Kalbar, Kalteng)' }, { v: 'WITA', l: 'WITA (Sulawesi, Bali, Kaltim, Kalsel)' }, { v: 'WIT', l: 'WIT (Maluku, Papua)' }] },
    { k: 'HariKerja', label: 'Hari kerja', type: 'select', kosong: 'Mengikuti hari kerja kantor', opsi: HARI_KERJA_OPSI }, { k: 'MasukMerah', label: 'Tetap masuk saat tanggal merah', type: 'checkbox' },
    { k: 'TidakAbsenLibur', label: 'Bila tidak absen di Sabtu, Minggu, atau tanggal merah', type: 'select', kosong: false, penuh: true, opsi: [{ v: 'dibayar', l: 'Tetap dibayar (gaji & uang makan)' }, { v: 'alfa', l: 'Dihitung Alfa, tidak dibayar' }], bantuan: 'Berlaku pada hari lokasi ini tetap masuk sedangkan kantor libur. Cuti, sakit, dan izin yang disetujui tetap mengikuti aturannya sendiri.' },
    { k: 'OffDayTiap', label: 'Off Day wajib: 1 hari tiap … hari', type: 'number', min: 2, max: 60, penuh: true, ph: 'mis. 14 · kosong = tanpa Off Day', bantuan: 'Karyawan di lokasi ini mengajukan Off Day sendiri lewat aplikasi.' },
    { k: 'Alamat', label: 'Alamat', type: 'textarea' }, { k: 'Aktif', label: 'Lokasi aktif', type: 'checkbox', def: true }
  ], catatan: '<div class="row mt"><button type="button" class="btn sm o" id="pakaiGps">' + ik('gps', 's') + ' Pakai lokasi saya sekarang</button><a class="btn sm o" id="lihatPeta" target="_blank" rel="noopener" href="#">' + ik('pin', 's') + ' Lihat di peta</a></div>',
    simpan: function (d) { return T('lokasi.simpan', d); }, setelah: function () { toast('Lokasi disimpan', 'ok'); Router.muatUlang(); },
    tambahan: function (el) {
      var lat = el.querySelector('[name=Lat]'), lng = el.querySelector('[name=Lng]'), peta = el.querySelector('#lihatPeta');
      var upd = function () { peta.href = 'https://www.google.com/maps?q=' + lat.value + ',' + lng.value; }; upd(); lat.oninput = lng.oninput = upd;
      el.querySelector('#pakaiGps').onclick = function (e) { var b = e.currentTarget; b.classList.add('sibuk'); navigator.geolocation.getCurrentPosition(function (p) { lat.value = p.coords.latitude.toFixed(7); lng.value = p.coords.longitude.toFixed(7); upd(); b.classList.remove('sibuk'); toast('Akurasi ±' + Math.round(p.coords.accuracy) + ' m'); }, function () { b.classList.remove('sibuk'); toast('Tidak bisa membaca GPS', 'err'); }, { enableHighAccuracy: true, timeout: 15000 }); };
    } });
}
function formTarif(t, lokasi, karyawan) {
  Form.buka({ judul: t ? 'Ubah Tarif' : 'Tambah Tarif Uang Makan', nilai: t || { BerlakuMulai: tglISO(), Status: 'Proyek' }, fields: [
    { k: 'LokasiID', label: 'Lokasi', type: 'select', opsi: lokasi.map(function (l) { return { v: l.id, l: l.Nama }; }), kosong: 'Semua lokasi (tarif umum)', penuh: true },
    { k: 'KaryawanID', label: 'Berlaku untuk', type: 'select', opsi: (karyawan || []).map(function (k) { return { v: k.KaryawanID, l: k.Nama + (k.Jabatan ? ' · ' + k.Jabatan : '') }; }), kosong: 'Semua karyawan di lokasi ini', penuh: true,
      bantuan: 'Pilih karyawan bila ia dibayar uang makan berbeda dari tarif lokasi (mis. karyawan harian). Karyawan lain tetap memakai tarif lokasi.' },
    { k: 'Status', label: 'Status penempatan', type: 'select', kosong: false, opsi: ['Proyek', 'Standby'] }, { k: 'Nominal', label: 'Nominal per hari', type: 'rupiah', wajib: true },
    { k: 'BerlakuMulai', label: 'Berlaku mulai', type: 'date', wajib: true }, { k: 'BerlakuSampai', label: 'Berlaku sampai (opsional)', type: 'date' }
  ], catatan: '<p class="muted kecil" style="margin:10px 0 0">Urutan pemakaian: tarif khusus karyawan di lokasi itu → tarif khusus karyawan semua lokasi → tarif lokasi → tarif umum. Tarif khusus hanya dibayar bila karyawan dicentang <i>Berhak uang makan</i> untuk status itu. Untuk mengganti tarif, isi "Berlaku sampai" pada tarif lama lalu buat tarif baru, agar periode yang sudah dikunci tetap memakai tarif lama.</p>',
    simpan: function (d) { return T('tarif.simpan', d); }, setelah: function (r) { if (r && r.peringatan) Lembar.buka({ judul: 'Tarif disimpan, perlu dicek', isi: '<p>' + esc(r.peringatan) + '</p>' }); else toast('Tarif disimpan', 'ok'); Router.muatUlang(); } });
}
Router.daftar('lokasi', {
  judul: 'Lokasi & Penempatan', kerangka: 'tabel',
  muat: function () { return [['lokasi.list', {}]]; },
  render: function (ctx) {
    var st = hst('lokasi', { tab: 'lokasi', q: '', chip: '' });
    return Q('lokasi.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var aksi = { lokasi: '<button class="btn p" data-baru>' + ik('plus', 's') + ' Tambah Lokasi</button>', tarif: '<button class="btn p" data-baru>' + ik('plus', 's') + ' Tambah Tarif</button>', penempatan: '<button class="btn p" data-massal>' + ik('users', 's') + ' Pindah Sekaligus</button>', libur: '<button class="btn p" data-baru>' + ik('plus', 's') + ' Tambah Hari Libur</button>' }[st.tab];
      var h = hdrM('Lokasi & Penempatan', { back: true }) + hdrD('Lokasi, Tarif & Penempatan', 'Titik GPS proyek/standby, radius absensi, tarif uang makan, dan aturan wajib selfie.', aksi);
      h += '<div class="seg rapat" style="margin-bottom:16px">' + [['lokasi', 'Lokasi'], ['tarif', 'Uang Makan'], ['penempatan', 'Penempatan'], ['libur', 'Hari Libur']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
      if (st.tab === 'lokasi') {
        h += '<div class="gk">' + d.lokasi.map(function (l) { return '<div class="card" data-l="' + l.id + '" style="cursor:pointer"><div class="row nw" style="gap:14px"><span class="tile ' + (l.Jenis === 'Proyek' ? 't-blue' : 't-green') + '">' + ik('pin') + '</span><div class="grow"><b>' + esc(l.Nama) + '</b><div class="muted kecil">' + esc(l.Alamat || '-') + '</div></div>' + tag(l.Jenis, l.Jenis === 'Proyek' ? 'ungu' : 'abu') + (l.Aktif ? '' : tag('Nonaktif', 'abu')) + '</div><div class="g2 mt kecil"><div><span class="muted">Radius</span><br><b>' + l.Radius + ' m</b></div><div><span class="muted">Jam kerja</span><br><b>' + (l.JamMasuk2 ? 'S1 ' : '') + esc(l.JamMasuk) + '–' + esc(l.JamPulang) + (l.JamMasuk2 ? '<br>S2 ' + esc(l.JamMasuk2) + '–' + esc(l.JamPulang2) : '') + ' ' + esc(l.Zona) + '</b></div><div><span class="muted">Hari kerja</span><br><b>' + esc(teksHariKerja(l.HariKerja) || (d.hariKerjaKantor ? teksHariKerja(d.hariKerjaKantor) : 'Ikut kantor')) + '</b></div><div><span class="muted">Tanggal merah</span><br><b>' + (l.MasukMerah ? 'Tetap masuk' : 'Libur') + '</b></div>' + (l.HariKerja || l.MasukMerah ? '<div style="grid-column:1/-1"><span class="muted">Tidak absen di hari libur</span><br><b>' + (l.TidakAbsenLibur === 'alfa' ? 'Dihitung Alfa' : 'Tetap dibayar') + '</b></div>' : '') + (l.OffDayTiap ? '<div style="grid-column:1/-1"><span class="muted">Off Day</span><br><b>1 hari tiap ' + l.OffDayTiap + ' hari</b></div>' : '') + '<div><span class="muted">Karyawan</span><br><b>' + l.jumlah + ' orang</b></div><div><span class="muted">Uang makan</span><br><b>' + (l.Jenis === 'Proyek' ? (l.tarifProyek != null ? rp(l.tarifProyek) : '-') : (l.tarifStandby != null ? rp(l.tarifStandby) : '-')) + '</b></div></div></div>'; }).join('') + '</div>';
        h += '<button class="btn p besar mt hanya-m" data-baru>' + ik('plus') + ' Tambah Lokasi</button>';
      } else h += '<div class="card"><div id="tblL"></div></div>' + (st.tab === 'tarif' ? '<button class="btn p besar mt hanya-m" data-baru>' + ik('plus') + ' Tambah Tarif</button>' : st.tab === 'libur' ? '<button class="btn p besar mt hanya-m" data-baru>' + ik('plus') + ' Tambah Hari Libur</button>' : st.tab === 'penempatan' ? '<button class="btn p besar mt hanya-m" data-massal>' + ik('users') + ' Pindah Sekaligus</button>' : '');
      ctx.el.innerHTML = h;
      if (st.tab === 'tarif') Tabel(ctx.el.querySelector('#tblL'), { baris: d.tarif, cari: ['Lokasi', 'Status', 'Karyawan'], phCari: 'Cari lokasi atau karyawan…', chips: { opsi: ['Proyek', 'Standby', 'Tarif khusus'], cocok: function (r, c) { return c === 'Tarif khusus' ? !!r.KaryawanID : r.Status === c; } },
        kolom: [{ k: 'Lokasi', label: 'Lokasi' }, { k: 'Karyawan', label: 'Berlaku untuk', render: function (r) { return r.KaryawanID ? '<b>' + esc(r.Karyawan) + '</b> ' + tag('Khusus', 'med') : '<span class="muted">Semua karyawan</span>'; } }, { k: 'Status', label: 'Status', render: function (r) { return tag(r.Status, r.Status === 'Proyek' ? 'ungu' : 'abu'); } }, { k: 'Nominal', label: 'Nominal / hari', r: true, render: function (r) { return '<b>' + rp(r.Nominal) + '</b>'; } }, { k: 'BerlakuMulai', label: 'Berlaku', render: function (r) { return tglP(r.BerlakuMulai, 1) + ' – ' + (r.BerlakuSampai ? tglP(r.BerlakuSampai, 1) : 'sekarang'); } }],
        klik: function (r) { formTarif(r, d.lokasi, d.penempatan); } });
      if (st.tab === 'libur') Tabel(ctx.el.querySelector('#tblL'), { baris: d.libur || [], cari: ['Nama', 'berlaku'], phCari: 'Cari hari libur atau lokasi…',
        kolom: [{ k: 'Tanggal', label: 'Tanggal', render: function (r) { return '<b>' + tglP(r.Tanggal, 1) + (r.Selesai !== r.Tanggal ? ' – ' + tglP(r.Selesai, 1) : '') + '</b>'; } }, { k: 'Nama', label: 'Keterangan' }, { k: 'berlaku', label: 'Berlaku di', render: function (r) { return r.Cakupan === 'Lokasi' ? esc(r.berlaku) : tag(r.berlaku, r.Cakupan === 'Merah' ? 'high' : 'ungu'); } }, { k: 'DibayarGaji', label: 'Gaji', render: function (r) { return r.DibayarGaji === 'ya' ? 'Dibayar' : 'Tidak'; } }, { k: 'DibayarUM', label: 'Uang makan', render: function (r) { return r.DibayarUM === 'ya' ? 'Dibayar' : 'Tidak'; } }],
        kartu: function (r) { return '<div class="top"><span class="tile s t-pink">' + ik('calendar', 's') + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + tglP(r.Tanggal, 1) + (r.Selesai !== r.Tanggal ? ' – ' + tglP(r.Selesai, 1) : '') + '</small></div></div><small>' + esc(r.berlaku) + ' · Gaji ' + (r.DibayarGaji === 'ya' ? 'dibayar' : 'tidak dibayar') + ' · Uang makan ' + (r.DibayarUM === 'ya' ? 'dibayar' : 'tidak dibayar') + '</small>'; },
        klik: function (r) { formLibur(r, d.lokasi); } });
      if (st.tab === 'penempatan') Tabel(ctx.el.querySelector('#tblL'), { baris: d.penempatan, state: st, cari: ['Nama', 'Lokasi', 'Jabatan'], phCari: 'Cari karyawan atau lokasi…', chips: { k: 'Status', opsi: ['Proyek', 'Standby', ''] },
        kolom: [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small>'; } }, { k: 'Lokasi', label: 'Lokasi' }, { k: 'Status', label: 'Status', render: function (r) { return r.Status ? tag(r.Status, r.Status === 'Proyek' ? 'ungu' : 'abu') : tag('Belum', 'high'); } }, { k: 'Shift', label: 'Shift', render: function (r) { return r.Shift ? tag('Shift ' + r.Shift, r.Shift === '2' ? 'ungu' : 'abu') + '<small>' + esc(r.JamShift) + '</small>' : '-'; } }, { k: 'TanggalMulai', label: 'Sejak', render: function (r) { return r.TanggalMulai ? tglP(r.TanggalMulai, 1) : '-'; } }, { k: 'WajibSelfie', label: 'Wajib selfie', render: function (r) { return r.WajibSelfie ? 'Ya' : 'Tidak'; } }, { k: 'x', label: '', sort: false, r: true, render: function () { return '<span class="btn sm soft">Pindahkan</span>'; } }],
        klik: function (r) { formPenempatan(r.KaryawanID, r.Nama, r.LokasiID ? r : null); } });
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(true); });
      ctx.on('click', '[data-l]', function (e, b) { formLokasi(d.lokasi.filter(function (l) { return l.id === b.getAttribute('data-l'); })[0]); });
      ctx.on('click', '[data-baru]', function () { if (st.tab === 'tarif') formTarif(null, d.lokasi, d.penempatan); else if (st.tab === 'libur') formLibur(null, d.lokasi); else formLokasi(); });
      ctx.on('click', '[data-massal]', function () { formPindahMassal(d.lokasi, d.penempatan); });
    });
  }
});

/* ============================ MONITORING ============================ */
function detailAbsensi(r, tgl) {
  var admin = Sesi.peran() === 'admin', h = '<div class="row" style="margin-bottom:10px">' + tag(r.status) + (r.StatusPenempatan ? tag(r.StatusPenempatan, 'ungu') : '') + '</div>' +
    [['Karyawan', r.Nama], ['Lokasi', r.Lokasi], ['Shift', r.Shift ? r.Shift + ' (' + r.JamShift + ' ' + (r.Zona || '') + ')' : '-'], ['Masuk', r.JamMasuk || '-'], ['Pulang', r.JamPulang || '-'], ['Anomali', r.Anomali || 'Tidak ada']].map(function (x) { return '<div class="kv"><span class="k">' + x[0] + '</span><span class="v ' + (x[0] === 'Anomali' && r.Anomali ? 'merah' : '') + '" style="white-space:normal;text-align:right">' + esc(x[1]) + '</span></div>'; }).join('') +
    (r.punyaFoto ? '<div class="g2 mt" id="fotoAbs"><div class="skel" style="aspect-ratio:1"></div><div class="skel" style="aspect-ratio:1"></div></div>' : '');
  var tombol = admin && r.absensiId && r.Anomali && !r.Ditinjau ? [{ label: 'Tolak (jadi alfa)', kelas: 'bahaya', aksi: function () { return mintaTeks('Tolak absensi', 'Alasan', true).then(function (c) { if (c === null) return false; return T('absensi.tinjau', { id: r.absensiId, periode: tgl.slice(0, 7), keputusan: 'tolak', catatan: c }).then(function () { toast('Absensi ditolak'); Router.muatUlang(); }); }); } }, { label: 'Sahkan', kelas: 'p', aksi: function () { return T('absensi.tinjau', { id: r.absensiId, periode: tgl.slice(0, 7), keputusan: 'sah' }).then(function () { toast('Absensi disahkan', 'ok'); Router.muatUlang(); }); } }] : admin ? [{ label: ik('edit', 's') + ' Koreksi manual', aksi: function () { formKoreksi(r.id, tgl); } }] : [];
  var l = Lembar.buka({ judul: 'Absensi ' + tglP(tgl, 1), isi: h, tombol: tombol });
  if (r.punyaFoto) T('absensi.foto', { id: r.absensiId, periode: tgl.slice(0, 7) }, { diam: true }).then(function (f) { var el = $('#fotoAbs', l.el); if (el) el.innerHTML = [['Masuk', f.masuk], ['Pulang', f.pulang]].map(function (x) { return '<div><div class="muted kecil">' + x[0] + '</div>' + (x[1] ? '<img src="' + x[1] + '" alt="Selfie ' + x[0] + '" style="width:100%;border-radius:14px;aspect-ratio:1;object-fit:cover">' : '<div class="kosong kecil">Tidak ada</div>') + '</div>'; }).join(''); }, function () { var el = $('#fotoAbs', l.el); if (el) el.innerHTML = '<p class="muted kecil">Foto tidak dapat dimuat.</p>'; });
}
function formKoreksi(kid, tgl) {
  Q('karyawan.list', {}).then(function (x) {
    Form.buka({ judul: 'Koreksi Absensi', nilai: { KaryawanID: kid || '', Tanggal: tgl || tglISO(), Status: 'Hadir' }, fields: [
      { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: x.rows.filter(function (r) { return r.Aktif; }).map(function (r) { return { v: r.id, l: r.Nama }; }) },
      { k: 'Tanggal', label: 'Tanggal', type: 'date', wajib: true }, { k: 'Status', label: 'Status', type: 'select', kosong: false, opsi: ['Hadir', 'Terlambat', 'Alfa', 'Ditolak'], bantuan: 'Karyawan bebas absen: pilih <b>Alfa</b> untuk mencatat hari tidak masuk (gaji tetap, uang makan hari itu tidak dibayar).' },
      { k: 'Shift', label: 'Shift (lokasi 2 shift)', type: 'select', kosong: '— Tidak diubah —', opsi: [{ v: '1', l: 'Shift 1' }, { v: '2', l: 'Shift 2' }] },
      { k: 'JamMasuk', label: 'Jam masuk', type: 'time' }, { k: 'JamPulang', label: 'Jam pulang', type: 'time' }, { k: 'MenitTerlambat', label: 'Menit terlambat', type: 'number' }, { k: 'Catatan', label: 'Alasan koreksi', type: 'textarea', wajib: true }
    ], simpan: function (d) { return T('absensi.manual', d); }, setelah: function () { toast('Absensi dikoreksi', 'ok'); Router.muatUlang(); } });
  }, gagal);
}
/* v1.5.14: kotak ringkas per proyek, 4 per baris; ditekan → daftar karyawannya muncul tepat di bawah barisnya */
var URUT_STATUS = { Alfa: 0, 'Belum Absen': 1, Terlambat: 2, 'Pulang Cepat': 3, Hadir: 4 };
function kotakProyek(p, rows, buka) {
  var w = rows.filter(function (r) { return r.Lokasi === p.lokasi; }), n = function (s) { return w.filter(function (r) { return r.status === s; }).length; };
  /* yang libur, off, atau bebas absen tidak ikut dihitung wajib (sama dengan ringkasan di atas); Manajemen tidak menerima nama → angka server */
  if (w.length) p = Object.assign({}, p, { total: w.filter(function (r) { return !/^(Libur|Bebas Absen|Off Day|Ganti Shift)$/.test(r.status); }).length });
  var lain = Math.max(0, p.total - p.hadir - n('Belum Absen') - n('Alfa')), bebas = w.length && w.every(function (r) { return r.status === 'Libur'; }) ? 'Libur' : 'Tidak wajib absen';
  var pr = p.total ? Math.min(100, Math.round(p.hadir / p.total * 100)) : 0, ket = [[n('Belum Absen'), 'belum absen', 'med'], [p.terlambat, 'terlambat', 'med'], [n('Alfa'), 'alfa', 'high']].filter(function (x) { return x[0]; });
  var jml = ket.reduce(function (t, x) { return t + x[0]; }, 0), warna = !p.total ? 'var(--c6)' : n('Alfa') ? 'var(--c7)' : pr === 100 ? 'var(--c2)' : 'var(--primary)';
  var cincin = '<span class="kp-c' + (p.total ? '' : ' nol') + '">' + ring(p.total ? pr : 0, 56, 6, warna, 'Hadir ' + p.hadir + ' dari ' + p.total).replace(/<span class="lbl".*<\/span>/, '<span class="lbl">' + (p.total ? p.hadir + '<i>/' + p.total + '</i>' : w.length || '–') + '</span>') + (jml ? '<em class="' + (n('Alfa') ? 'high' : 'med') + '">' + jml + '</em>' : '') + '</span>';
  var isi = cincin + '<span class="kp-n"><b>' + esc(p.lokasi).replace(/ (\(.*\))$/, ' <span>$1</span>') + '</b>' + (w.length ? ik('kanan', 'xs') : '') + '</span>' +
    (p.total ? '<span class="kp-a"><b>' + p.hadir + '/' + p.total + '</b><small>hadir</small><i>' + pr + '%</i></span><span class="bar-p"><i style="width:' + pr + '%"></i></span>' : '<span class="kp-a"><b>' + (w.length || '–') + '</b>' + (w.length ? '<small>karyawan</small>' : '') + '</span><span class="bar-p"></span>') +
    '<span class="kp-k">' + (!p.total ? bebas : lain ? ket.concat([[lain, w.length ? 'izin/cuti' : 'belum hadir', w.length ? 'abu' : 'med']]).map(function (x) { return '<em class="' + x[2] + '">' + x[0] + ' ' + x[1] + '</em>'; }).join(' · ') : ket.length ? ket.map(function (x) { return '<em class="' + x[2] + '">' + x[0] + ' ' + x[1] + '</em>'; }).join(' · ') : 'Semua hadir') + '</span>';
  return w.length ? '<button type="button" class="kp' + (ket.length ? ' perlu' : '') + (buka ? ' on' : '') + '" data-kp="' + esc(p.lokasi) + '" aria-expanded="' + !!buka + '"' + (buka ? ' aria-controls="kpIsi"' : '') + '>' + isi + '</button>' : '<div class="kp">' + isi + '</div>';
}
function isiProyek(p, rows, kolom) {
  var w = rows.filter(function (r) { return r.Lokasi === p.lokasi; }), hit = {}; w.forEach(function (r) { hit[r.status] = (hit[r.status] || 0) + 1; });
  return '<section class="card kp-isi" id="kpIsi" style="--k:' + (kolom || 0) + '" aria-label="Karyawan ' + esc(p.lokasi) + '"><div class="card-h"><h2>' + esc(p.lokasi) + ' <span class="muted">· ' + w.length + ' karyawan</span></h2><button type="button" class="btn ik sm o" data-kp-tutup aria-label="Tutup">' + ik('x', 's') + '</button></div><div class="row" style="gap:6px;margin-bottom:12px">' + Object.keys(hit).sort(function (a, b) { return urutStatus(a) - urutStatus(b); }).map(function (s) { return tag(hit[s] + ' ' + s, KELAS_STATUS[s]); }).join('') + '</div><div id="tblP" class="rata"></div></section>';
}
function urutStatus(s) { return URUT_STATUS[s] == null ? 9 : URUT_STATUS[s]; }
Router.daftar('monitor', {
  judul: 'Monitoring Absensi', kerangka: 'tabel',
  muat: function () { return [['monitor.hari', { tanggal: hst('monitor', { tgl: tglISO() }).tgl }]]; },
  render: function (ctx) {
    var st = hst('monitor', { tgl: tglISO(), q: '', chip: '' });
    return Q('monitor.hari', { tanggal: st.tgl }, { ttl: 15000 }).then(function (d) {
      if (ctx.basi()) return;
      var hc = d.hitung, nav = '<div class="row nw" style="gap:6px"><button class="btn ik sm o" data-hari="-1" aria-label="Hari sebelumnya">' + ik('kiri', 's') + '</button><input class="inp" type="date" id="tglM" value="' + st.tgl + '" style="width:auto;min-height:38px;padding:6px 12px;border-radius:99px"><button class="btn ik sm o" data-hari="1" aria-label="Hari berikutnya">' + ik('kanan', 's') + '</button><button class="btn ik sm o" data-seg aria-label="Segarkan">' + ik('refresh', 's') + '</button></div>';
      var h = hdrM('Monitoring', { back: true }) + hdrD('Monitoring Absensi', 'Status kehadiran live per proyek dan rekap keterlambatan.', nav + (Sesi.peran() === 'admin' ? '<button class="btn o" data-koreksi>' + ik('edit', 's') + ' Koreksi</button>' : '')) + '<div class="hanya-m" style="margin-bottom:12px">' + nav + '</div>';
      var stHp = [[(hc.Hadir || 0) + (hc['Pulang Cepat'] || 0), 'Hadir', 'check'], [hc.Terlambat || 0, 'Terlambat', 'clock'], [Object.keys(hc).filter(function (x) { return /^Cuti|^Izin|^Sakit|^FPD|^Off|Dinas/.test(x); }).reduce(function (n, x) { return n + hc[x]; }, 0), 'Cuti/Off', 'calendar'], [hc.Alfa || 0, 'Alfa', 'xc']];
      h += '<div class="mh hanya-m"><div class="mh-a">' + ring(d.persen, 84, 9, '#fff') + '<div><small>' + tglHari(d.tanggal) + '</small><b>' + d.hadir + ' dari ' + d.wajib + ' hadir</b><span>' + ([hc['Belum Absen'] && hc['Belum Absen'] + ' belum absen', hc.Alfa && hc.Alfa + ' alfa'].filter(Boolean).join(' · ') || (d.wajib ? 'Semua sudah absen' : 'Tidak ada yang wajib absen')) + '</span></div></div><div class="mh-s">' + stHp.map(function (x) { return '<div>' + ik(x[2], 's') + '<b>' + x[0] + '</b><small>' + x[1] + '</small></div>'; }).join('') + '</div></div>';
      h += '<div class="gk hanya-d"><div class="card prog" style="cursor:default">' + ring(d.persen, 112, 12) + '<div class="tx"><b>Hadir ' + d.hadir + ' dari ' + d.wajib + ' karyawan</b><span>' + tglHari(d.tanggal) + (hc['Belum Absen'] ? ' · ' + hc['Belum Absen'] + ' belum absen' : '') + '</span></div></div>';
      h += '<div class="g2">' + statKartu('check', 't-green', (hc.Hadir || 0) + (hc['Pulang Cepat'] || 0), 'Hadir') + statKartu('clock', 't-orange', hc.Terlambat || 0, 'Terlambat') + statKartu('calendar', 't-sky', Object.keys(hc).filter(function (x) { return /^Cuti|^Izin|^Sakit|^FPD|^Off|Dinas/.test(x); }).reduce(function (n, x) { return n + hc[x]; }, 0), 'Cuti/Izin/Off') + statKartu('xc', 't-pink', hc.Alfa || 0, 'Alfa') + '</div></div>';
      h += '<div class="sec-h"><h2>Per proyek</h2>' + (d.rows.length ? '<span class="muted kecil">Tekan untuk melihat karyawan</span>' : '') + '</div><div class="kp-g" id="kpG"></div>';
      if (d.rows.length) h += '<div class="card mt2"><div class="card-h"><h2>Live status board</h2></div><div id="tblM" class="rata"></div></div>';
      if (d.rekap.length) h += '<div class="card mt2"><div class="card-h"><h2>Rekap keterlambatan & pulang cepat</h2><p>Bulan berjalan sampai ' + tglP(d.tanggal, 1) + '</p></div><div id="tblRk"></div></div>';
      ctx.el.innerHTML = h;
      var kolomHari = function (lokasi) { return [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small>' + (r.perluOff ? '<small class="merah">' + r.berturut + ' hari tanpa off</small>' : ''); } }].concat(lokasi ? [{ k: 'Shift', label: 'Shift', render: function (r) { return r.Shift ? esc(r.Shift) + '<small>' + esc(r.JamShift) + ' ' + esc(r.Zona || '') + '</small>' : '-'; } }] : []); };
      var gambarProyek = function (geser) {
        var g = ctx.el.querySelector('#kpG'); g.innerHTML = d.proyek.map(function (p, i) { var b = st.proyek === p.lokasi && d.rows.length; return kotakProyek(p, d.rows, b) + (b ? isiProyek(p, d.rows, i % 4) : ''); }).join('');
        var t = g.querySelector('#tblP'); if (!t) return;
        Tabel(t, { baris: d.rows.filter(function (r) { return r.Lokasi === st.proyek; }).sort(function (a, b) { return urutStatus(a.status) - urutStatus(b.status) || a.Nama.localeCompare(b.Nama); }), perHal: 50,
          kolom: kolomHari(true).concat([{ k: 'JamMasuk', label: 'Masuk', render: function (r) { return r.JamMasuk || '-'; } }, { k: 'JamPulang', label: 'Pulang', render: function (r) { return r.JamPulang || '-'; } }, { k: 'status', label: 'Status', render: function (r) { return tag(r.status) + (r.ketLibur && r.ketLibur !== 'Libur' ? '<small>' + esc(r.ketLibur) + '</small>' : ''); } }, { k: 'Anomali', label: 'Anomali', render: function (r) { return r.Anomali ? tag(r.Ditinjau ? 'Ditinjau' : 'Perlu tinjau', r.Ditinjau ? 'abu' : 'high') + '<small>' + esc(r.Anomali) + '</small>' : ''; } }]),
          kartu: function (r) { return '<div class="top"><span class="av xs st-' + (KELAS_STATUS[r.status] || 'abu') + '">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + (r.Shift ? r.Shift + ' · ' : '') + (r.JamMasuk || r.JamPulang ? (r.JamMasuk || '--:--') + (r.JamPulang ? '–' + r.JamPulang : '') + ' ' + (r.Zona || '') : 'Belum ada jam') + '</small></div>' + tag(r.status) + '</div>' + (r.Anomali ? '<small class="merah">⚠ ' + esc(r.Anomali) + '</small>' : ''); },
          klik: function (r) { detailAbsensi(r, d.tanggal); } });
        if (geser) g.querySelector('#kpIsi').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      };
      gambarProyek();
      ctx.on('click', '[data-kp]', function (e, b) { var k = b.getAttribute('data-kp'); st.proyek = st.proyek === k ? '' : k; gambarProyek(!!st.proyek); var f = [].filter.call(ctx.el.querySelectorAll('[data-kp]'), function (x) { return x.getAttribute('data-kp') === k; })[0]; if (f) f.focus({ preventScroll: true }); });
      ctx.on('click', '[data-kp-tutup]', function () { st.proyek = ''; gambarProyek(); });
      if (d.rows.length) Tabel(ctx.el.querySelector('#tblM'), { baris: d.rows, state: st, cari: ['Nama', 'Lokasi', 'Divisi'], phCari: 'Cari karyawan atau proyek…',
        chips: { opsi: ['Hadir', 'Terlambat', 'Belum Absen', 'Bebas Absen', 'Alfa', 'Cuti Standby', 'Cuti Pulang', 'Cuti Tahunan', 'Izin', 'Sakit', 'FPD', 'Off Day', 'Ganti Shift', 'Shift 1', 'Shift 2', 'Perlu off', 'Anomali'], cocok: function (r, c) { return c === 'Shift 1' || c === 'Shift 2' ? r.Shift === c && !!(r.JamMasuk || r.JamPulang) : c === 'Anomali' ? !!r.Anomali : c === 'Perlu off' ? !!r.perluOff : r.status === c || (c === 'Hadir' && r.status === 'Pulang Cepat'); } },
        kolom: [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + '</small>' + (r.perluOff ? '<small class="merah">' + r.berturut + ' hari tanpa off</small>' : ''); } }, { k: 'Lokasi', label: 'Penempatan', render: function (r) { return esc(r.Lokasi) + (r.StatusPenempatan ? '<small>' + r.StatusPenempatan + (r.Shift ? ' · ' + r.Shift + ' ' + esc(r.JamShift) + ' ' + esc(r.Zona || '') : '') + '</small>' : ''); } }, { k: 'JamMasuk', label: 'Masuk' }, { k: 'JamPulang', label: 'Pulang' }, { k: 'status', label: 'Status', render: function (r) { return tag(r.status) + (r.ketLibur && r.ketLibur !== 'Libur' ? '<small>' + esc(r.ketLibur) + '</small>' : ''); } }, { k: 'Anomali', label: 'Anomali', render: function (r) { return r.Anomali ? tag(r.Ditinjau ? 'Ditinjau' : 'Perlu tinjau', r.Ditinjau ? 'abu' : 'high') + '<small>' + esc(r.Anomali) + '</small>' : ''; } }],
        kartu: function (r) { return '<div class="top"><span class="av xs st-' + (KELAS_STATUS[r.status] || 'abu') + '">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + esc(r.Lokasi) + (r.Shift ? ' · ' + r.Shift : '') + (r.JamMasuk || r.JamPulang ? ' · ' + (r.JamMasuk || '--:--') + (r.JamPulang ? '–' + r.JamPulang : '') + ' ' + (r.Zona || '') : '') + '</small></div>' + tag(r.status) + '</div>' + (r.perluOff ? '<small class="merah">' + r.berturut + ' hari tanpa off</small>' : '') + (r.Anomali ? '<small class="merah">⚠ ' + esc(r.Anomali) + '</small>' : ''); },
        klik: function (r) { detailAbsensi(r, d.tanggal); } });
      if (d.rekap.length) Tabel(ctx.el.querySelector('#tblRk'), { baris: d.rekap, perHal: 10, urut: 'menitTelat', kolom: [{ k: 'Nama', label: 'Karyawan' }, { k: 'Lokasi', label: 'Proyek' }, { k: 'telat', label: 'Terlambat', r: true, render: function (r) { return r.telat + '× <small>' + r.menitTelat + ' mnt</small>'; } }, { k: 'cepat', label: 'Pulang cepat', r: true, render: function (r) { return r.cepat + '× <small>' + r.menitCepat + ' mnt</small>'; } }] });
      ctx.on('click', '[data-hari]', function (e, b) { var t = keTgl(st.tgl); t.setDate(t.getDate() + +b.getAttribute('data-hari')); st.tgl = tglISO(t); Router.tampilkan(); });
      ctx.on('change', '#tglM', function (e, i) { st.tgl = i.value || tglISO(); Router.tampilkan(); });
      ctx.on('click', '[data-seg]', function () { Q('monitor.hari', { tanggal: st.tgl }, { paksa: true }).then(function () { Router.tampilkan(true); }); });
      ctx.on('click', '[data-koreksi]', function () { formKoreksi('', st.tgl); });
    });
  }
});

/* ============================ PAYROLL ============================ */
function jalankanHitung(ym, btn) {
  if (btn) btn.classList.add('sibuk');
  var langkah = function (mulai) {
    return T('payroll.hitung', { periode: ym, mulai: mulai }, mulai ? { diam: true } : {}).then(function (r) {
      if (!r.selesai) { toast('Menghitung ' + r.lanjut + '/' + r.total + ' karyawan…'); return langkah(r.lanjut); }
      return r;
    });
  };
  return langkah(0).then(function (r) { if (btn) btn.classList.remove('sibuk'); toast('Payroll ' + r.total + ' karyawan dihitung', 'ok'); Router.muatUlang(); }, function (e) { if (btn) btn.classList.remove('sibuk'); gagal(e); });
}
var TUNJANGAN = [['Tunjangan Hari Raya (THR)', 'Sekali'], ['Tunjangan Kehadiran', 'Per hari hadir'], ['Tunjangan Transport', 'Per hari hadir'], ['Tunjangan Jabatan', 'Bulanan'], ['Tunjangan Akselerasi', 'Bulanan'], ['Tunjangan Komunikasi', 'Bulanan'], ['Tunjangan Lembur', 'Bulanan'], ['Kompensasi', 'Sekali']];
function formKomponen(ym, k) {
  Q('karyawan.list', {}).then(function (x) {
    var awalYm = ym + '-01', nilai = k ? Object.assign({}, k, { Periode: k.Periode || ym, BerlakuMulai: k.dipakaiTerkunci ? (k.BerlakuMulai > awalYm ? k.BerlakuMulai : awalYm) : k.BerlakuMulai }) : { Periode: ym, Jenis: 'Tunjangan', Keterangan: 'Tunjangan Kehadiran', Basis: 'Per hari hadir', Berulang: true, BerlakuMulai: awalYm };
    Form.buka({ judul: k ? 'Ubah Komponen' : 'Tambah Komponen Gaji', nilai: nilai, fields: [
      { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: x.rows.filter(function (r) { return r.Aktif; }).map(function (r) { return { v: r.id, l: r.Nama }; }) },
      { k: 'Jenis', label: 'Jenis', type: 'select', kosong: false, opsi: ['Tunjangan', 'Potongan'] },
      { k: 'Keterangan', label: 'Nama tunjangan / keterangan', type: 'select', kosong: false, opsi: TUNJANGAN.map(function (t) { return t[0]; }).concat(k && k.Keterangan && !TUNJANGAN.some(function (t) { return t[0] === k.Keterangan; }) ? [k.Keterangan] : []) },
      { k: 'Basis', label: 'Cara hitung', type: 'select', kosong: false, opsi: ['Bulanan', 'Per hari hadir', 'Per hari proyek', 'Per hari standby', 'Sekali'] },
      { k: 'Nominal', label: 'Nominal (per bulan / per hari / sekali)', type: 'rupiah', wajib: true },
      { k: 'Periode', label: 'Periode (untuk Sekali)', type: 'month' }, { k: 'Berulang', label: 'Berlaku setiap bulan (selain Sekali)', type: 'checkbox' },
      { k: 'BerlakuMulai', label: 'Berlaku mulai', type: 'date', bantuan: k && k.dipakaiTerkunci ? 'Komponen ini sudah dipakai payroll terkunci: nilai baru berlaku mulai tanggal ini, nilai lama tetap tercatat sampai sehari sebelumnya.' : 'Bila diisi di tengah bulan, tunjangan bulanan dibayar proporsional.' },
      { k: 'BerlakuSampai', label: 'Berlaku sampai (kosong = seterusnya)', type: 'date' }
    ], catatan: '<p class="muted kecil" style="margin:10px 0 0"><b>Per hari hadir</b> = hari absen hadir + FPD. <b>Sekali</b> = hanya di periode yang dipilih (mis. THR, kompensasi, rapel kenaikan gaji). Untuk kenaikan gaji pokok sekaligus tunjangan, pakai <b>Penyesuaian Gaji</b> di tab Riwayat Gaji.</p>',
      simpan: function (d) { return T('komponen.simpan', d); }, setelah: function (r) { toast('Komponen disimpan' + (r && r.pesan ? '. ' + r.pesan : ''), 'ok'); Router.muatUlang(); },
      tambahan: function (el) {
        var jenis = el.querySelector('[name=Jenis]'), ket = el.querySelector('[name=Keterangan]'), basis = el.querySelector('[name=Basis]'), fb = el.querySelector('.fld[data-k=Basis]');
        var gantiKet = function () {
          if (jenis.value === 'Tunjangan') { if (ket.tagName !== 'SELECT') { var s2 = document.createElement('select'); s2.className = 'inp'; s2.name = 'Keterangan'; s2.innerHTML = TUNJANGAN.map(function (t) { return '<option>' + esc(t[0]) + '</option>'; }).join(''); ket.replaceWith(s2); ket = s2; ket.addEventListener('change', defBasis); defBasis(); } fb.style.display = ''; }
          else { if (ket.tagName === 'SELECT') { var i2 = document.createElement('input'); i2.className = 'inp'; i2.name = 'Keterangan'; i2.placeholder = 'mis. Potongan seragam'; i2.value = k && k.Jenis === jenis.value ? k.Keterangan : ''; ket.replaceWith(i2); ket = i2; } fb.style.display = 'none'; }
        };
        var defBasis = function () { var t = TUNJANGAN.filter(function (x) { return x[0] === ket.value; })[0]; if (t && !k) basis.value = t[1]; };
        jenis.addEventListener('change', gantiKet); ket.addEventListener('change', defBasis); gantiKet();
        var ber = el.querySelector('[name=Berulang]'), tgl = function () { var on = ber.checked && basis.value !== 'Sekali'; ['BerlakuMulai', 'BerlakuSampai'].forEach(function (n) { var f = el.querySelector('.fld[data-k=' + n + ']'); if (f) f.style.display = on ? '' : 'none'; }); var fp = el.querySelector('.fld[data-k=Periode]'); if (fp) fp.style.display = on ? 'none' : ''; };
        ber.addEventListener('change', tgl); basis.addEventListener('change', tgl); tgl();
      } });
  }, gagal);
}
function formKasbon(ym, k) {
  Q('karyawan.list', {}).then(function (x) {
    var nilai = k ? { id: k.id, KaryawanID: k.KaryawanID, Keperluan: k.Keperluan, Pokok: k.Pokok, JumlahCicilan: k.JumlahCicilan, CicilanPerBulan: k.CicilanPerBulan, MulaiPeriode: k.MulaiPeriode, Catatan: k.Catatan } : { MulaiPeriode: ym, JumlahCicilan: 3 };
    Form.buka({ judul: k ? 'Ubah Kasbon' : 'Tambah Kasbon', nilai: nilai, fields: [
      { k: 'KaryawanID', label: 'Karyawan', type: 'select', wajib: true, penuh: true, opsi: x.rows.filter(function (r) { return r.Aktif; }).map(function (r) { return { v: r.id, l: r.Nama }; }) },
      { k: 'Keperluan', label: 'Keperluan', placeholder: 'mis. Kasbon motor', penuh: true },
      { k: 'Pokok', label: 'Jumlah kasbon', type: 'rupiah', wajib: true }, { k: 'JumlahCicilan', label: 'Jumlah cicilan (bulan)', type: 'number', wajib: true },
      { k: 'CicilanPerBulan', label: 'Cicilan per bulan (kosong = otomatis)', type: 'rupiah' }, { k: 'MulaiPeriode', label: 'Cicilan pertama dipotong di periode', type: 'month', wajib: true },
      { k: 'Catatan', label: 'Catatan', type: 'textarea', penuh: true }
    ], catatan: '<p class="muted kecil" style="margin:10px 0 0">Setiap hitung payroll memotong satu cicilan. Cicilan terakhir menyesuaikan sisa agar total pas dengan jumlah kasbon.</p>',
      simpan: function (d) { return T('kasbon.simpan', d); }, setelah: function () { toast('Kasbon disimpan', 'ok'); Router.muatUlang(); } });
  }, gagal);
}
Router.daftar('payroll', {
  judul: 'Payroll', kerangka: 'tabel',
  muat: function () { return [['payroll.periode', { periode: hst('payroll', { ym: periodeIni() }).ym }]]; },
  render: function (ctx) {
    var st = hst('payroll', { ym: periodeIni(), tab: 'rincian', chip: '' });
    var butuh = [Q('payroll.periode', { periode: st.ym })]; if (st.tab === 'komponen') butuh.push(Q('komponen.list', { periode: st.ym })); if (st.tab === 'kasbon') butuh.push(Q('kasbon.list', { periode: st.ym })); if (st.tab === 'riwayat') butuh.push(Q('gaji.riwayat', {}));
    return Promise.all(butuh).then(function (x) {
      if (ctx.basi()) return;
      var d = x[0], status = d.status, kunci = status === 'Terkunci';
      var aksiUtama = status === 'Belum dihitung' ? '<button class="btn p" data-a="hitung">' + ik('refresh', 's') + ' Hitung Payroll</button>' : status === 'Draf' ? '<button class="btn o" data-a="hitung">' + ik('refresh', 's') + ' Hitung Ulang</button><button class="btn p" data-a="validasi">' + ik('perisai', 's') + ' Validasi</button>' : status === 'Validasi' ? '<button class="btn o" data-a="hitung">' + ik('refresh', 's') + ' Hitung Ulang</button><button class="btn p" data-a="kunci">' + ik('lock', 's') + ' Kunci Payroll</button>' : '<button class="btn o" data-a="revisi">' + ik('edit', 's') + ' Revisi</button>';
      var unduh = '<button class="btn o" data-a="xls">' + ik('xls', 's') + ' Unduh Excel</button><button class="btn o" data-a="pdf">' + ik('pdf', 's') + ' Unduh PDF</button>';
      var p = st.ym.split('-'), atas = '<div class="row" style="gap:10px">' + tag('Periode ' + (st.ym === periodeIni() ? 'Aktif' : namaPeriode(st.ym)), 'ungu') + '<span class="muted kecil">1 – ' + new Date(+p[0], +p[1], 0).getDate() + ' ' + namaPeriode(st.ym) + '</span></div>';
      var h = hdrM('Payroll', { back: true, kanan: pilihPeriode(st.ym) }) + hdrD('Payroll & Laporan Periode ' + d.nama, '', '<div class="row" style="justify-content:flex-end">' + pilihPeriode(st.ym) + unduh + aksiUtama + '</div>', atas);
      var idx = { 'Belum dihitung': -1, Draf: 0, Validasi: 1, Terkunci: 2 }[status];
      h += '<div class="card"><div class="langkah">' + [['Draf', 'Hitung otomatis'], ['Validasi', 'Cek anomali & selisih'], ['Terkunci', 'Slip PDF terbit']].map(function (s, i) { var c = i < idx || (kunci && i === 2) ? 'selesai' : i === idx ? 'aktif' : ''; return (i ? '<span class="ln' + (i <= idx ? ' on' : '') + '"></span>' : '') + '<div class="lk ' + c + '"><span class="bul">' + (c === 'selesai' ? ik('ok', 's') : i === 2 ? ik('lock', 's') : i + 1) + '</span><div><b>' + s[0] + '</b><small>' + (i === 2 && kunci ? esc(d.dikunci || 'Terkunci') : s[1]) + '</small></div></div>'; }).join('') + '</div></div>';
      h += '<div class="hanya-m row mt">' + aksiUtama.replace(/class="btn /g, 'class="btn grow ') + '</div>';
      var naik = d.totalLalu ? Math.round((d.total - d.totalLalu) / d.totalLalu * 1000) / 10 : null;
      h += '<div class="g4 mt">' + statD('Total Gaji', rp(d.total), 'wallet', 't-blue', naik != null ? '<span class="' + (naik >= 0 ? 'hijau-t' : 'merah') + '">' + (naik >= 0 ? '+' : '') + String(naik).replace('.', ',') + '% dari bulan lalu</span>' : '') + statD('Uang Makan Proyek', rp(d.umProyek), 'makan', 't-orange', d.tarifProyek ? 'Tarif umum ' + rp(d.tarifProyek) + ' / hari' : '') + statD('Uang Makan Standby', rp(d.umStandby), 'makan', 't-sky', d.tarifStandby ? 'Tarif umum ' + rp(d.tarifStandby) + ' / hari' : '') + statD('Total Karyawan', d.jumlah + (d.karyawanPeriode !== d.jumlah ? '/' + d.karyawanPeriode : ''), 'users', 't-green', kunci ? d.pdfSiap + '/' + d.jumlah + ' slip PDF siap' : status === 'Validasi' && !d.anomali.length ? 'Semua data tervalidasi' : '') + '</div>';
      if (d.anomali.length && !kunci) h += '<div class="card mt2"><div class="card-h"><h2>Hasil validasi</h2>' + tag(d.anomali.filter(function (a) { return a.level === 'blok'; }).length ? 'Perlu diselesaikan' : 'Peringatan saja', d.anomali.some(function (a) { return a.level === 'blok'; }) ? 'high' : 'med') + '</div>' + d.anomali.slice(0, 12).map(function (a) { return '<div class="kv"><span class="k">' + esc(a.pesan) + '</span>' + (a.aksi === 'monitor' ? '<a class="btn sm o" href="#/monitor">Tinjau</a>' : tag(a.level === 'blok' ? 'Wajib' : 'Info', a.level === 'blok' ? 'high' : 'abu')) + '</div>'; }).join('') + (d.anomali.length > 12 ? '<p class="muted kecil">+' + (d.anomali.length - 12) + ' lainnya</p>' : '') + '</div>';
      h += '<div class="seg mt2" style="max-width:720px"><button data-tab="rincian" class="' + (st.tab === 'rincian' ? 'on' : '') + '">Rincian Karyawan</button><button data-tab="komponen" class="' + (st.tab === 'komponen' ? 'on' : '') + '">Komponen Gaji</button><button data-tab="riwayat" class="' + (st.tab === 'riwayat' ? 'on' : '') + '">Riwayat Gaji</button><button data-tab="kasbon" class="' + (st.tab === 'kasbon' ? 'on' : '') + '">Kasbon</button></div>';
      if (st.tab === 'rincian') h += '<div class="card mt"><div class="card-h"><div><h2>Rincian Payroll per Karyawan</h2><p class="muted kecil" style="margin:2px 0 0">Kalkulasi otomatis berdasarkan absensi proyek, standby, lembur, dan potongan.</p></div></div>' + (d.rows.length ? '<div id="tblP" class="rata"></div>' : kosong('Payroll belum dihitung', 'Tekan Hitung Payroll untuk membuat draf.', 'wallet')) + '</div>';
      else if (st.tab === 'riwayat') h += '<div class="card mt"><div class="card-h"><div><h2>Riwayat kenaikan gaji & tunjangan</h2><p class="muted kecil" style="margin:2px 0 0">Setiap perubahan punya tanggal berlaku; nilai lama tidak ditimpa.' + (x[1].terkunciSampai ? ' Payroll terkunci sampai ' + namaPeriode(x[1].terkunciSampai) + '.' : '') + '</p></div><button class="btn sm p" data-a="penyesuaian">' + ik('naik', 's') + ' Penyesuaian Gaji</button></div><div id="tblRg"></div></div>';
      else if (st.tab === 'kasbon') { var kb = x[1]; h += '<div class="card mt"><div class="card-h"><div><h2>Kasbon & cicilan</h2><p class="muted kecil" style="margin:2px 0 0">' + kb.ringkas.aktif + ' kasbon berjalan · sisa total ' + rp(kb.ringkas.sisa) + ' · dipotong bulan ini ' + rp(kb.ringkas.potongBulanIni) + '</p></div><button class="btn sm p" data-a="kasbon">' + ik('plus', 's') + ' Tambah</button></div><div id="tblKsb"></div></div>'; }
      else h += '<div class="card mt"><div class="card-h"><h2>Komponen gaji ' + d.nama + '</h2>' + (kunci ? '' : '<button class="btn sm p" data-a="komponen">' + ik('plus', 's') + ' Tambah</button>') + '</div><div id="tblKmp"></div></div>';
      h += '<div class="hanya-m row mt">' + unduh.replace(/class="btn /g, 'class="btn grow ') + '</div>';
      ctx.el.innerHTML = h;
      var kolomEkspor = [{ k: 'NIK', label: 'NIK' }, { k: 'Nama', label: 'Nama' }, { k: 'Jabatan', label: 'Jabatan' }, { k: 'statusPenempatan', label: 'Status' }, { k: 'lokasi', label: 'Lokasi' }, { k: 'HariProyek', label: 'Hari Proyek', angka: 1 }, { k: 'GajiProyek', label: 'Gaji Proyek', uang: 1 }, { k: 'UangMakanProyek', label: 'UM Proyek', uang: 1 }, { k: 'HariStandby', label: 'Hari Standby', angka: 1 }, { k: 'GajiStandby', label: 'Gaji Standby', uang: 1 }, { k: 'UangMakanStandby', label: 'UM Standby', uang: 1 }, { k: 'HariAlfa', label: 'Alfa', angka: 1 }, { k: 'Tunjangan', label: 'Tunjangan', uang: 1 }, { k: 'Lembur', label: 'Lembur', uang: 1 }, { k: 'potongan', label: 'Potongan', uang: 1 }, { k: 'Total', label: 'Total Diterima', uang: 1 }];
      var tbl = null;
      if (st.tab === 'rincian' && d.rows.length) tbl = Tabel(ctx.el.querySelector('#tblP'), { baris: d.rows, state: st, cari: ['Nama', 'Jabatan', 'lokasi'], phCari: 'Cari karyawan…', chips: { k: 'statusPenempatan', opsi: ['Proyek', 'Standby'] },
        kolom: [{ k: 'Nama', label: 'Nama Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Jabatan) + ' • ' + esc(r.lokasi) + '</small>'; } },
          { k: 'GajiProyek', label: 'Proyek', render: function (r) { return r.HariProyek + ' hr · ' + rp(r.GajiProyek) + '<small>UM ' + rp(r.UangMakanProyek) + '</small>'; } },
          { k: 'GajiStandby', label: 'Standby', render: function (r) { return r.HariStandby + ' hr · ' + rp(r.GajiStandby) + '<small>UM ' + rp(r.UangMakanStandby) + '</small>'; } },
          { k: 'Tunjangan', label: 'Tunjangan & Lembur', render: function (r) { return rp(r.Tunjangan + r.Lembur); } },
          { k: 'potongan', label: 'Potongan', render: function (r) { return r.potongan ? '<span class="merah">-' + rp(r.potongan) + '</span>' : '-'; } },
          { k: 'Total', label: 'Total Diterima', render: function (r) { return '<b class="ungu-t">' + rp(r.Total) + '</b>'; } },
          { k: 'st', label: 'Status', sort: false, render: function (r) { return tag(kunci ? (r.Terkirim ? 'Terkirim' : 'Terkunci') : status); } },
          { k: 'ak', label: 'Aksi', sort: false, r: true, render: function (r) { return '<button class="btn sm o" data-slip="' + r.id + '">' + ik('file', 'xs') + ' Slip PDF</button>'; } }],
        kartu: function (r) { return '<div class="top"><span class="av xs">' + inisial(r.Nama) + '</span><div class="tx"><b>' + esc(r.Nama) + '</b><small>' + r.HariProyek + ' hr proyek · ' + r.HariStandby + ' hr standby' + (r.HariAlfa ? ' · ' + r.HariAlfa + ' alfa' : '') + '</small></div><b class="ungu-t">' + rp(r.Total) + '</b></div>'; },
        klik: function (r) { var l = Lembar.buka({ judul: 'Slip ' + d.nama, isi: kartuSlip(Object.assign({ status: kunci ? 'Terkunci' : status }, r), true), tombol: (kunci ? [{ label: ik('kirim', 's') + ' Kirim ulang', aksi: function () { return T('payroll.kirimUlang', { id: r.id }).then(function (x) { toast(x.pesan, 'ok'); }); } }] : []).concat([{ label: ik('download', 's') + ' Slip PDF', kelas: 'p', aksi: function (a, b) { unduhDok('slip', r.id, b); return false; } }]) }); } });
      if (st.tab === 'komponen') Tabel(ctx.el.querySelector('#tblKmp'), { baris: x[1], cari: ['Nama', 'Keterangan', 'Jenis'], chips: { k: 'Jenis', opsi: ['Tunjangan', 'Potongan'] },
        kolom: [{ k: 'Nama', label: 'Karyawan' }, { k: 'Jenis', label: 'Jenis', render: function (r) { return tag(r.Jenis, /Tunjangan/.test(r.Jenis) ? 'low' : 'high'); } }, { k: 'Keterangan', label: 'Keterangan' }, { k: 'Basis', label: 'Cara hitung', render: function (r) { return esc(r.Basis || '-'); } }, { k: 'Nominal', label: 'Nominal', r: true, render: function (r) { return rp(r.Nominal) + (/^Per hari/.test(r.Basis) ? '<small>/hari</small>' : ''); } }, { k: 'Periode', label: 'Berlaku', render: function (r) { return r.Berulang ? (r.BerlakuMulai ? 'Mulai ' + tglP(r.BerlakuMulai, 1) : 'Setiap bulan') + (r.BerlakuSampai ? '<small>s.d. ' + tglP(r.BerlakuSampai, 1) + '</small>' : '') : namaPeriode(r.Periode); } }, { k: 'h', label: '', sort: false, r: true, render: function (r) { return kunci ? '' : '<button class="btn ik sm o" data-hapusk="' + r.id + '" data-pakai="' + (r.dipakaiTerkunci ? 1 : 0) + '" aria-label="Hapus">' + ik('hapus', 's') + '</button>'; } }],
        klik: function (r) { if (!kunci) formKomponen(st.ym, r); }, kosong: '<b>Belum ada komponen</b><br><span class="kecil">Tambahkan tunjangan atau potongan. Kasbon ada di tab Kasbon.</span>' });
      if (st.tab === 'kasbon') Tabel(ctx.el.querySelector('#tblKsb'), { baris: x[1].rows, cari: ['Nama', 'Keperluan'], chips: { k: 'status', opsi: ['Berjalan', 'Belum mulai', 'Lunas', 'Dihentikan'] },
        kolom: [{ k: 'Nama', label: 'Karyawan', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Keperluan) + '</small>'; } },
          { k: 'Pokok', label: 'Kasbon', r: true, render: function (r) { return rp(r.Pokok) + '<small>' + r.JumlahCicilan + ' × ' + rp(r.CicilanPerBulan) + '</small>'; } },
          { k: 'ke', label: 'Cicilan ke', render: function (r) { return r.ke + ' dari ' + r.JumlahCicilan + '<small>mulai ' + namaPeriode(r.MulaiPeriode) + '</small>'; } },
          { k: 'sisa', label: 'Sisa kasbon', r: true, render: function (r) { return '<b>' + rp(r.sisa) + '</b>' + (r.potongBulanIni ? '<small>bulan ini -' + rp(r.potongBulanIni) + '</small>' : ''); } },
          { k: 'status', label: 'Status', render: function (r) { return tag(r.status, r.status === 'Lunas' ? 'low' : r.status === 'Berjalan' ? 'ungu' : 'abu'); } },
          { k: 'ak', label: 'Aksi', sort: false, r: true, render: function (r) { return r.status === 'Berjalan' || r.status === 'Belum mulai' ? '<button class="btn sm o" data-hentikan="' + r.id + '">Hentikan</button>' : ''; } }],
        klik: function (r) { if (!kunci) formKasbon(st.ym, r); else toast('Periode terkunci — kasbon tidak dapat diubah'); }, kosong: '<b>Belum ada kasbon</b><br><span class="kecil">Tekan Tambah untuk mencatat kasbon dan cicilannya.</span>' });
      pasangPeriode(ctx, st);
      ctx.on('click', '[data-hentikan]', function (e, b) { e.stopPropagation(); konfirmasi('Hentikan cicilan kasbon?', 'Cicilan berhenti setelah periode ' + d.nama + '. Sisa kasbon tidak dipotong lagi.', 'Hentikan', 'bahaya').then(function (y) { if (y) T('kasbon.hentikan', { id: b.getAttribute('data-hentikan'), periode: st.ym }).then(function () { toast('Cicilan dihentikan'); Router.muatUlang(); }, gagal); }); });
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(true); });
      ctx.on('click', '[data-slip]', function (e, b) { unduhDok('slip', b.getAttribute('data-slip'), b); });
      if (st.tab === 'riwayat') { tabelRiwayatGaji(ctx.el.querySelector('#tblRg'), x[1]); ctx.on('click', '[data-batalg]', function (e, b) { batalPenyesuaian(b.getAttribute('data-batalg')); }); }
      ctx.on('click', '[data-hapusk]', function (e, b) { var pakai = b.getAttribute('data-pakai') === '1'; konfirmasi(pakai ? 'Hentikan komponen?' : 'Hapus komponen?', pakai ? 'Komponen ini sudah dipakai payroll yang dikunci, jadi tidak dihapus melainkan <b>dihentikan mulai ' + d.nama + '</b>. Nilainya di bulan-bulan lalu tetap tercatat. Hitung ulang payroll setelahnya.' : 'Hitung ulang payroll setelah menghapus.', pakai ? 'Hentikan' : 'Hapus', 'bahaya').then(function (y) { if (y) T('komponen.hapus', { id: b.getAttribute('data-hapusk'), periode: st.ym }).then(function (r) { toast(r.pesan || 'Dihapus'); Router.muatUlang(); }, gagal); }); });
      ctx.on('click', '[data-a]', function (e, b) {
        var a = b.getAttribute('data-a');
        if (a === 'hitung') jalankanHitung(st.ym, b);
        else if (a === 'komponen') formKomponen(st.ym);
        else if (a === 'kasbon') formKasbon(st.ym);
        else if (a === 'penyesuaian') formPenyesuaian();
        else if (a === 'validasi') { b.classList.add('sibuk'); T('payroll.validasi', { periode: st.ym }).then(function (r) { toast(r.blok ? r.blok + ' anomali wajib diselesaikan' : 'Validasi lulus — siap dikunci', r.blok ? 'err' : 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); }
        else if (a === 'kunci') konfirmasi('Kunci payroll ' + d.nama + '?', 'Setelah dikunci, data tidak dapat diubah kecuali lewat revisi yang tercatat. Slip PDF dibuat dan dikirim ke email/WA karyawan.', 'Kunci & terbitkan slip').then(function (y) { if (!y) return; b.classList.add('sibuk'); T('payroll.kunci', { periode: st.ym }).then(function (r) { toast(r.pesan, 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); });
        else if (a === 'revisi') mintaTeks('Revisi payroll ' + d.nama, 'Alasan revisi (tercatat di log audit)', true).then(function (c) { if (c) T('payroll.revisi', { periode: st.ym, alasan: c }).then(function (r) { toast('Revisi ' + r.revisi + ' dibuka — hitung ulang lalu kunci kembali'); Router.muatUlang(); }, gagal); });
        else if (a === 'xls') { if (!d.rows.length) return toast('Belum ada data'); XLSX.unduh('Payroll_' + st.ym, kolomEkspor, tbl ? tbl.tersaringSemua() : d.rows); }
        else if (a === 'pdf') { if (!d.rows.length) return toast('Belum ada data'); eksporPDF('Payroll Periode ' + d.nama, 'Status: ' + status + (d.revisi ? ' · Revisi ' + d.revisi : ''), kolomEkspor.filter(function (k) { return ['NIK', 'Tunjangan'].indexOf(k.k) < 0; }), tbl ? tbl.tersaringSemua() : d.rows, b); }
      });
    });
  }
});

/* ============================ ANALITIK HR ============================ */
Router.daftar('analitik', {
  judul: 'Analitik HR',
  muat: function () { var s = hst('analitik', { tab: 'overview', rentang: 'minggu', ym: periodeIni() }); return [['analitik.data', { periode: s.ym, rentang: s.rentang }]]; },
  render: function (ctx) {
    var st = hst('analitik', { tab: 'overview', rentang: 'minggu', ym: periodeIni() });
    var butuh = [Q('analitik.data', { periode: st.ym, rentang: st.rentang })]; if (st.tab === 'target') butuh.push(Q('target.list', { periode: st.ym }));
    return Promise.all(butuh).then(function (x) {
      if (ctx.basi()) return;
      var d = x[0], s = d.skor;
      var filter = '<div class="chips"><button class="chip' + (st.rentang === 'minggu' ? ' on' : '') + '" data-r="minggu">Minggu ini</button><button class="chip' + (st.rentang === 'bulan' ? ' on' : '') + '" data-r="bulan">Bulan ini</button></div>';
      var h = hdrM('Analytics', { back: true }) + hdrD('Analitik HR', 'Skor kehadiran, keterlambatan, biaya tenaga kerja, dan target.', pilihPeriode(st.ym));
      h += '<div class="seg">' + [['overview', 'Overview'], ['produktivitas', 'Produktivitas'], ['target', 'Target']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="row between mt"><span class="hanya-m">' + pilihPeriode(st.ym) + '</span>' + (st.tab !== 'target' ? filter : '') + '</div>';
      var lbl = function (g) { var t = keTgl(g.tanggal); return st.rentang === 'minggu' ? HARI[t.getDay()].slice(0, 3) : String(t.getDate()); };
      if (st.tab === 'overview') {
        h += '<div class="gk mt"><div class="card" style="text-align:center"><div class="muted">Skor kehadiran ' + namaPeriode(st.ym) + '</div><div style="display:flex;justify-content:center;margin:14px 0">' + ring(s.persen, 168, 16, null, 'Skor kehadiran ' + s.persen + '%') + '</div><div class="' + (d.selisih >= 0 ? 'hijau-t' : 'merah') + ' tebal">' + (d.selisih >= 0 ? '↑ ' : '↓ ') + String(Math.abs(d.selisih)).replace('.', ',') + '% vs bulan lalu</div><div class="muted kecil">' + s.hadir + ' hadir dari ' + s.wajib + ' hari-orang wajib</div></div>';
        h += '<div class="card"><div class="card-h"><h2>Kehadiran harian</h2></div>' + grafikGaris(d.garis.map(function (g) { return { label: lbl(g), v: g.persen }; }), { maks: 100, satuan: '%', label: 'Persentase kehadiran harian' }) + '</div>';
        h += '<div class="card"><div class="card-h"><h2>Breakdown Status</h2></div>' + donat(Object.keys(d.donat).filter(function (k) { return d.donat[k]; }).map(function (k, i) { return { label: k, v: d.donat[k], warna: { Proyek: '#5B5BF2', Standby: '#22C55E', Cuti: '#F59E0B', Izin: '#EC4899', Sakit: '#38BDF8', FPD: '#94A3B8', Alfa: '#EF4444' }[k] }; }), { label: 'Breakdown status kehadiran' }) + '</div>';
        if (d.biaya) h += '<div class="card"><div class="card-h"><h2>Biaya tenaga kerja per proyek</h2><p>Alokasi slip ' + namaPeriode(st.ym) + ' sesuai hari kerja per lokasi</p></div>' + (d.biaya.length ? batangH(d.biaya.map(function (b) { return { label: b.lokasi, v: b.biaya }; }), { uang: 1 }) : kosong('Belum ada slip', 'Hitung payroll periode ini.', 'wallet')) + '</div>';
        if (d.tren) h += '<div class="card lebar"><div class="card-h"><h2>Tren uang makan 6 bulan</h2></div>' + grafikGaris(d.tren.map(function (t) { return { label: t.label, v: Math.round((t.proyek + t.standby) / 1e5) / 10 }; }), { satuan: ' jt', label: 'Tren uang makan (juta rupiah)' }) + '<div class="row mt kecil muted">' + d.tren.slice(-2).map(function (t) { return t.label + ': proyek ' + rpSingkat(t.proyek) + ' · standby ' + rpSingkat(t.standby); }).join(' &nbsp;|&nbsp; ') + '</div></div>';
        h += '</div>';
      } else if (st.tab === 'produktivitas') {
        h += '<div class="gk mt"><div class="card"><div class="card-h"><h2>Keterlambatan harian</h2></div>' + grafikGaris(d.garis.map(function (g) { return { label: lbl(g), v: g.terlambat }; }), { label: 'Jumlah karyawan terlambat per hari' }) + '</div>';
        h += '<div class="card"><div class="card-h"><h2>Terlambat per lokasi</h2></div>' + (d.telat.length ? batangH(d.telat.map(function (t) { return { label: t.lokasi, v: t.kali }; }), { satuan: '×' }) : kosong('Tidak ada keterlambatan', '', 'check')) + '</div>';
        if (d.resign) h += '<div class="card"><div class="card-h"><h2>Resign</h2></div><div class="g2">' + statKartu('door', 't-pink', d.resign.tahunIni, 'Tahun ini') + statKartu('clock', 't-orange', d.resign.menunggu, 'Menunggu') + '</div></div>';
        h += '</div>';
      } else {
        var tg = x[1];
        h += '<div class="gk mt">' + (tg.rows.length ? tg.rows.map(kartuTarget).join('') : '<div class="card">' + kosong('Belum ada target', '', 'target') + '</div>') + '</div><a class="btn o mt" href="#/target">Kelola target</a>';
      }
      ctx.el.innerHTML = h;
      pasangPeriode(ctx, st);
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(true); });
      ctx.on('click', '[data-r]', function (e, b) { st.rentang = b.getAttribute('data-r'); Router.tampilkan(true); });
    });
  }
});

/* ============================ LAPORAN ============================ */
Router.daftar('laporan', {
  judul: 'Laporan', kerangka: 'tabel',
  muat: function () { var s = hst('laporan', { jenis: 'absensi', ym: periodeIni(), f: {} }); return [['laporan.data', { jenis: s.jenis, periode: s.ym }]]; },
  render: function (ctx) {
    var st = hst('laporan', { jenis: 'absensi', ym: periodeIni(), f: {}, q: '' });
    return Q('laporan.data', { jenis: st.jenis, periode: st.ym }).then(function (d) {
      if (ctx.basi()) return;
      var jenis = [['absensi', 'Absensi'], ['payroll', 'Payroll'], ['karyawan', 'Karyawan'], ['pengajuan', 'Pengajuan']].filter(function (j) { return j[0] !== 'payroll' || Sesi.peran() !== 'atasan'; });
      var unduh = '<button class="btn p" data-x="xls">' + ik('xls', 's') + ' Excel</button><button class="btn p" data-x="pdf">' + ik('pdf', 's') + ' PDF</button>';
      var h = hdrM('Laporan', { back: true }) + hdrD('Laporan', 'Tabel data dengan filter, pencarian, dan ekspor Excel/PDF mengikuti filter aktif.', (st.jenis !== 'karyawan' ? pilihPeriode(st.ym) : '') + unduh);
      h += '<div class="seg">' + jenis.map(function (j) { return '<button data-j="' + j[0] + '" class="' + (st.jenis === j[0] ? 'on' : '') + '">' + j[1] + '</button>'; }).join('') + '</div>';
      h += '<div class="hanya-m row between mt">' + (st.jenis !== 'karyawan' ? pilihPeriode(st.ym) : '<span></span>') + '<div class="row">' + unduh.replace(/btn p/g, 'btn ik p').replace(/ Excel| PDF/g, '') + '</div></div>';
      var opsi = {}; d.filter.forEach(function (k) { opsi[k] = Array.from(new Set(d.baris.map(function (b) { return b[k]; }).filter(function (v) { return v !== '' && v != null; }))).sort(); });
      h += '<div class="row mt">' + d.filter.map(function (k) { var lab = (d.kolom.filter(function (c) { return c.k === k; })[0] || { label: k }).label; return '<select class="inp" data-f="' + k + '" style="width:auto;min-height:40px;border-radius:99px;padding:6px 14px"><option value="">' + esc(lab) + ': semua</option>' + opsi[k].map(function (v) { return '<option' + (st.f[k] === String(v) ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select>'; }).join('') + '</div>';
      h += '<div class="card mt"><div id="tblLap"></div></div>';
      ctx.el.innerHTML = h;
      var saring = function () { return d.baris.filter(function (b) { return Object.keys(st.f).every(function (k) { return !st.f[k] || String(b[k]) === st.f[k]; }); }); };
      var kol = d.kolom.map(function (c) { return { k: c.k, label: c.label, r: c.uang || c.angka, render: c.uang ? function (r) { return rp(r[c.k]); } : c.k === 'Status' ? function (r) { return tag(r.Status); } : /Tanggal/.test(c.k) ? function (r) { return tglP(r[c.k], 1); } : null }; });
      var tbl = Tabel(ctx.el.querySelector('#tblLap'), { baris: saring(), state: st, kolom: kol, cari: d.kolom.map(function (c) { return c.k; }), phCari: 'Cari di laporan…' });
      ctx.on('change', '[data-f]', function (e, s) { st.f[s.getAttribute('data-f')] = s.value; tbl.set(saring()); });
      ctx.on('click', '[data-j]', function (e, b) { st.jenis = b.getAttribute('data-j'); st.f = {}; st.q = ''; Router.tampilkan(); });
      pasangPeriode(ctx, st);
      ctx.on('click', '[data-x]', function (e, b) {
        var rows = tbl.tersaringSemua(), judul = 'Laporan ' + st.jenis.charAt(0).toUpperCase() + st.jenis.slice(1) + (st.jenis !== 'karyawan' ? ' ' + namaPeriode(st.ym) : '');
        if (!rows.length) return toast('Tidak ada data untuk diekspor');
        if (b.getAttribute('data-x') === 'xls') XLSX.unduh(judul.replace(/ /g, '_'), d.kolom, rows); else eksporPDF(judul, Object.keys(st.f).filter(function (k) { return st.f[k]; }).map(function (k) { return k + ': ' + st.f[k]; }).join(', ') || 'Semua data', d.kolom, rows, b);
      });
    });
  }
});

/* ============================ NOTIFIKASI & CRM ============================ */
Router.daftar('notifikasi', {
  judul: 'Notifikasi & CRM', kerangka: 'tabel',
  muat: function () { return [['notif.antrean', {}], ['pengaturan.get', {}]]; },
  render: function (ctx) {
    var st = hst('notifikasi', { tab: 'antrean' });
    var butuh = [Q('notif.antrean', {}), Q('pengaturan.get', {})]; if (st.tab === 'crm' || st.tab === 'blast') butuh.push(Q('crm.list', {}));
    return Promise.all(butuh).then(function (x) {
      if (ctx.basi()) return;
      var an = x[0], set = x[1], v = set.nilai, rh = set.rahasia;
      var h = hdrM('Notifikasi & CRM', { back: true }) + hdrD('Notifikasi WhatsApp, Email & CRM', 'Antrean non-blocking, matriks per kejadian, kontak, dan blast WA ber-batch.');
      h += '<div class="seg" style="margin-bottom:16px">' + [['antrean', 'Antrean'], ['setelan', 'Pengaturan'], ['crm', 'CRM Kontak'], ['blast', 'Blast WA']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
      if (st.tab === 'antrean') {
        h += '<div class="g4">' + statD('Antri', an.hitung.Antri, 'clock', 't-orange') + statD('Terkirim', an.hitung.Terkirim, 'check', 't-green') + statD('Gagal', an.hitung.Gagal, 'xc', 't-pink') + statD('Tugas PDF', an.tugas, 'pdf', 't-blue') + '</div>';
        h += '<div class="row mt"><button class="btn p" data-a="kuras">' + ik('kirim', 's') + ' Proses sekarang</button><button class="btn o" data-a="ulang">' + ik('refresh', 's') + ' Ulang yang gagal</button></div><div class="card mt"><div id="tblA"></div></div>';
      } else if (st.tab === 'setelan') {
        h += '<div class="gk"><div class="card"><div class="card-h"><h2>Kanal</h2></div><label class="cek"><input type="checkbox" id="waOn"' + (v.NOTIF_WA_AKTIF === 'on' ? ' checked' : '') + '> ' + ik('wa', 's') + ' WhatsApp (Fonnte)</label><label class="cek"><input type="checkbox" id="emOn"' + (v.NOTIF_EMAIL_AKTIF === 'on' ? ' checked' : '') + '> ' + ik('mail', 's') + ' Email (kuota hari ini: ' + rh.KUOTA_EMAIL + ')</label>' +
          '<label class="fld mt"><span>Token Fonnte</span><input class="inp" id="tokF" type="password" autocomplete="off" placeholder="' + (rh.FONNTE_TOKEN.ada ? esc(rh.FONNTE_TOKEN.samaran) + ' (kosongkan = tidak berubah)' : 'Tempel token dari fonnte.com') + '"><small>Disimpan di Script Properties, tidak pernah dikirim balik ke browser. Isi <code>__HAPUS__</code> untuk menghapus.</small></label>' +
          '<div class="kv mt"><span class="k">Airtable token</span><span class="v kecil">' + (rh.AIRTABLE_TOKEN.ada ? esc(rh.AIRTABLE_TOKEN.samaran) : 'belum diisi') + '</span></div></div>';
        h += '<div class="card"><div class="card-h"><h2>Matriks per kejadian</h2></div><table class="tbl" style="font-size:13.5px"><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th></tr></thead><tbody>' + Object.keys(set.matriks).map(function (k) { var m = set.matriks[k]; return '<tr><td>' + esc(m.label) + '</td><td><input type="checkbox" data-m="' + k + '|wa"' + (m.wa ? ' checked' : '') + '></td><td><input type="checkbox" data-m="' + k + '|email"' + (m.email ? ' checked' : '') + '></td></tr>'; }).join('') + '</tbody></table></div>';
        h += '<div class="card"><div class="card-h"><h2>Kirim pesan uji</h2></div><div class="fm"><div class="g2"><label class="fld"><span>No. WA</span><input class="inp" id="ujiHp" placeholder="0812…"></label><label class="fld"><span>Email</span><input class="inp" id="ujiEm" type="email"></label></div><button class="btn o" data-a="uji">' + ik('kirim', 's') + ' Kirim uji</button></div></div></div>';
        h += '<button class="btn p besar mt2" data-a="simpanSet">' + ik('ok') + ' Simpan pengaturan notifikasi</button>';
      } else if (st.tab === 'crm') {
        h += '<div class="row"><button class="btn p" data-a="sync">' + ik('refresh', 's') + ' Sinkron dari data karyawan</button><button class="btn o" data-a="cekwa">' + ik('wa', 's') + ' Cek nomor WA</button><button class="btn o" data-a="kontak">' + ik('plus', 's') + ' Kontak manual</button></div><div class="card mt"><div id="tblC"></div></div>';
      } else {
        var crm = x[2];
        h += '<div class="gk"><div class="card"><div class="card-h"><h2>Blast WA baru</h2><p>Kontak opt-out dan nomor tidak terdaftar otomatis dikecualikan. Pengiriman per batch dengan jeda acak (anti-banned).</p></div><div class="fm" id="fBlast">' + Form.html([{ k: 'Judul', label: 'Judul', wajib: true, penuh: true }, { k: 'Pesan', label: 'Pesan (pakai {nama})', type: 'textarea', wajib: true }, { k: 'segmen', label: 'Segmen', type: 'select', opsi: crm.segmen, kosong: 'Semua segmen' }, { k: 'tag', label: 'Tag', type: 'select', opsi: crm.tag, kosong: 'Semua tag' }, { k: 'ukuranBatch', label: 'Ukuran batch / menit', type: 'select', kosong: false, opsi: ['10', '20', '50'], def: '20' }, { k: 'jeda', label: 'Jeda (detik)', type: 'number', min: 3, max: 8, def: 5 }]) + '<button class="btn p" data-a="blast">' + ik('kirim', 's') + ' Jadwalkan blast</button></div></div>';
        h += '<div class="card"><div class="card-h"><h2>Riwayat blast</h2></div>' + (crm.blast.length ? crm.blast.map(function (b) { var pr = b.Total ? Math.round((Number(b.Terkirim) + Number(b.Gagal)) / b.Total * 100) : 0; return '<div class="kv"><span class="k">' + esc(b.Judul) + '<small>' + esc(b.Sasaran) + ' · ' + b.Terkirim + '/' + b.Total + ' terkirim · ' + esc(String(b.Tanggal).slice(0, 16)) + '</small><span class="bar-p" style="display:block;margin-top:6px;width:160px"><i style="width:' + pr + '%"></i></span></span><span class="row nw">' + tag(b.Status) + (b.Status === 'Berjalan' ? '<button class="btn sm bahaya" data-stop="' + b.id + '">Hentikan</button>' : '') + '</span></div>'; }).join('') : kosong('Belum ada blast', '', 'wa')) + '</div></div>';
      }
      ctx.el.innerHTML = h;
      if (st.tab === 'antrean') Tabel(ctx.el.querySelector('#tblA'), { baris: an.rows, cari: ['NamaPenerima', 'Tujuan', 'Event', 'Subjek'], chips: { k: 'Status', opsi: ['Antri', 'Terkirim', 'Gagal', 'Batal'] }, kolom: [{ k: 'Dibuat', label: 'Waktu', render: function (r) { return esc(String(r.Dibuat).slice(5, 16)); } }, { k: 'Kanal', label: 'Kanal', render: function (r) { return ik(r.Kanal === 'WA' ? 'wa' : 'mail', 's'); } }, { k: 'NamaPenerima', label: 'Penerima', render: function (r) { return '<b>' + esc(r.NamaPenerima) + '</b><small>' + esc(r.Tujuan) + '</small>'; } }, { k: 'Event', label: 'Kejadian' }, { k: 'Status', label: 'Status', render: function (r) { return tag(r.Status) + (r.Respon && r.Status !== 'Terkirim' ? '<small>' + esc(r.Respon) + '</small>' : ''); } }] });
      if (st.tab === 'crm') Tabel(ctx.el.querySelector('#tblC'), { baris: x[2].rows, cari: ['Nama', 'NoWA', 'Email', 'Tag', 'Segmen'], chips: { k: 'Segmen', opsi: x[2].segmen }, kolom: [{ k: 'Nama', label: 'Nama', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Email) + '</small>'; } }, { k: 'NoWA', label: 'WhatsApp' }, { k: 'Segmen', label: 'Segmen' }, { k: 'Tag', label: 'Tag' }, { k: 'StatusWA', label: 'Status WA', render: function (r) { return tag(r.StatusWA); } }, { k: 'OptOut', label: 'Opt-out', render: function (r) { return r.OptOut ? tag('Opt-out', 'high') : '-'; } }, { k: 'JumlahPesan', label: 'Pesan', r: true }],
        klik: function (r) { Form.buka({ judul: 'Kontak ' + r.Nama, nilai: r, fields: [{ k: 'Nama', label: 'Nama', wajib: true }, { k: 'NoWA', label: 'No. WA' }, { k: 'Email', label: 'Email' }, { k: 'Segmen', label: 'Segmen' }, { k: 'Tag', label: 'Tag (pisahkan koma)', penuh: true }, { k: 'OptOut', label: 'Opt-out dari blast', type: 'checkbox' }, { k: 'Catatan', label: 'Catatan', type: 'textarea' }], simpan: function (d) { return T('crm.simpan', d); }, setelah: function () { toast('Kontak disimpan', 'ok'); Router.muatUlang(); } }); } });
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(); });
      ctx.on('click', '[data-stop]', function (e, b) { T('blast.hentikan', { id: b.getAttribute('data-stop') }).then(function (r) { toast(r.pesan); Router.muatUlang(); }, gagal); });
      ctx.on('click', '[data-a]', function (e, b) {
        var a = b.getAttribute('data-a'), selesai = function (r) { b.classList.remove('sibuk'); if (r && r.pesan) toast(r.pesan, 'ok'); Router.muatUlang(); }, err = function (er) { b.classList.remove('sibuk'); gagal(er); };
        b.classList.add('sibuk');
        if (a === 'kuras') T('notif.kuras', {}).then(function (r) { selesai({ pesan: r.status === 'sibuk' ? 'Antrean sedang diproses pemicu' : (r.notif || 0) + ' pesan terkirim, ' + (r.tugas || 0) + ' tugas selesai' }); }, err);
        else if (a === 'ulang') T('notif.ulangGagal', {}).then(selesai, err);
        else if (a === 'sync') T('crm.sync', {}).then(selesai, err);
        else if (a === 'cekwa') T('crm.cekWA', {}).then(selesai, err);
        else if (a === 'kontak') { b.classList.remove('sibuk'); Form.buka({ judul: 'Kontak baru', fields: [{ k: 'Nama', label: 'Nama', wajib: true }, { k: 'NoWA', label: 'No. WA' }, { k: 'Email', label: 'Email' }, { k: 'Segmen', label: 'Segmen' }, { k: 'Tag', label: 'Tag', penuh: true }], simpan: function (d) { return T('crm.simpan', d); }, setelah: function () { toast('Kontak ditambahkan', 'ok'); Router.muatUlang(); } }); }
        else if (a === 'uji') T('notif.uji', { hp: $('#ujiHp', ctx.el).value, email: $('#ujiEm', ctx.el).value }).then(selesai, err);
        else if (a === 'blast') { var f = $('#fBlast', ctx.el); Form.baca(f, [{ k: 'Judul' }, { k: 'Pesan' }, { k: 'segmen' }, { k: 'tag' }, { k: 'ukuranBatch' }, { k: 'jeda', type: 'number' }]).then(function (dd) { return T('blast.buat', dd); }).then(selesai, err); }
        else if (a === 'simpanSet') {
          var mat = {}; $$('[data-m]', ctx.el).forEach(function (c) { var p = c.getAttribute('data-m').split('|'); mat[p[0]] = mat[p[0]] || {}; mat[p[0]][p[1]] = c.checked; });
          var tok = $('#tokF', ctx.el).value.trim();
          T('pengaturan.simpan', { nilai: { NOTIF_WA_AKTIF: $('#waOn', ctx.el).checked ? 'on' : 'off', NOTIF_EMAIL_AKTIF: $('#emOn', ctx.el).checked ? 'on' : 'off' }, matriks: mat, rahasia: tok ? { FONNTE_TOKEN: tok } : null }).then(function () { selesai({ pesan: 'Pengaturan notifikasi disimpan' }); }, err);
        }
      });
    });
  }
});

/* ============================ PENGATURAN ============================ */
/* Matriks otorisasi: baris = akun, kolom = menu/modul. Kosong sama sekali = "Belum diatur" (memakai akses bawaan peran). */
function matriksOto(users, belum) {
  var menu = CC.MENU.filter(function (m) { return m.id !== 'beranda' && m.id !== 'profil'; });
  var h = '<div class="card mb"' + (belum.length ? ' style="background:var(--med-bg);color:var(--med)"' : '') + '><b>' + (belum.length ? belum.length + ' akun belum diatur otorisasinya' : 'Semua akun aktif sudah diatur otorisasinya') + '</b><div class="kecil" style="margin:4px 0 ' + (belum.length ? '8' : '0') + 'px">Centang menu/modul yang boleh dibuka tiap akun, lalu tekan Simpan pada barisnya. Baris tanpa centang = <b>belum diatur</b> dan memakai akses bawaan peran. Kolom abu-abu tidak tersedia untuk peran itu.</div>' + (belum.length ? '<button class="btn sm p" data-a="otoBawaan">Terapkan akses bawaan peran ke semua yang belum diatur</button>' : '') + '</div>';
  h += '<div class="card"><div style="overflow-x:auto"><table class="tbl" style="min-width:' + (260 + menu.length * 78) + 'px"><thead><tr><th style="text-align:left;position:sticky;left:0;background:var(--surface,#fff)">Akun</th>' +
    menu.map(function (m) { return '<th style="text-align:center;font-size:11px;white-space:normal;line-height:1.2">' + esc(m.label) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>';
  users.forEach(function (u) {
    h += '<tr data-uid="' + esc(u.id) + '"' + (u.Aktif ? '' : ' style="opacity:.5"') + '><td style="position:sticky;left:0;background:var(--surface,#fff)"><b>' + esc(u.Nama) + '</b><small style="display:block">' + esc(u.Peran) + ' · ' + (u.BelumDiatur ? '<span style="color:var(--high,#c0392b)">Belum diatur</span>' : u.Otorisasi.length + ' menu') + '</small></td>';
    menu.forEach(function (m) {
      var boleh = m.roles.indexOf(u.Peran) > -1;
      h += '<td style="text-align:center"><input type="checkbox" class="oto" value="' + m.id + '"' + (boleh ? '' : ' disabled') + (u.Otorisasi.indexOf(m.id) > -1 ? ' checked' : '') + ' aria-label="' + esc(m.label) + ' untuk ' + esc(u.Nama) + '"></td>';
    });
    h += '<td style="white-space:nowrap"><button class="btn sm o" data-a="otoSemua">Semua</button> <button class="btn sm o" data-a="otoNol">Kosong</button> <button class="btn sm p" data-a="otoSimpan">Simpan</button></td></tr>';
  });
  return h + '</tbody></table></div></div>';
}
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: 'tabel',
  muat: function () { return [['pengaturan.get', {}], ['pengguna.list', {}]]; },
  render: function (ctx) {
    var st = hst('pengaturan', { tab: 'umum', ym: periodeIni() });
    var butuh = [Q('pengaturan.get', {}), Q('pengguna.list', {})]; if (st.tab === 'audit') butuh.push(Q('audit.list', { periode: st.ym }));
    return Promise.all(butuh).then(function (x) {
      if (ctx.basi()) return;
      var v = x[0].nilai, users = x[1], belumOto = users.filter(function (u2) { return u2.Aktif && u2.BelumDiatur; });
      var h = hdrM('Pengaturan', { back: true }) + hdrD('Pengaturan', 'Perusahaan, aturan absensi & payroll, akun pengguna, migrasi data, dan log audit.');
      h += '<div class="seg" style="margin-bottom:16px">' + [['umum', 'Umum'], ['akun', 'Akun'], ['oto', 'Otorisasi Menu' + (belumOto.length ? ' (' + belumOto.length + ')' : '')], ['migrasi', 'Migrasi Data'], ['audit', 'Log Audit']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
      var FS = [{ judul: 'Perusahaan' }, { k: 'NAMA_PERUSAHAAN', label: 'Nama perusahaan' }, { k: 'KOTA_PERUSAHAAN', label: 'Kota (tanda tangan surat)' }, { k: 'ALAMAT_PERUSAHAAN', label: 'Alamat (kop surat)', type: 'textarea' }, { k: 'PENANDATANGAN', label: 'Jabatan penanda tangan' }, { k: 'NAMA_PENANDATANGAN', label: 'Nama penanda tangan' }, { k: 'APP_URL', label: 'Alamat aplikasi (untuk tautan di pesan)', ph: 'https://…' }, { k: 'ZONA_LABEL', label: 'Label zona waktu', type: 'select', kosong: false, opsi: ['WIB', 'WITA', 'WIT'] },
        { judul: 'Absensi' }, { k: 'HARI_KERJA', label: 'Hari kerja kantor', type: 'select', kosong: false, opsi: HARI_KERJA_OPSI, bantuan: 'Berlaku untuk lokasi yang tidak punya hari kerja sendiri.' }, { k: 'TOLERANSI_TERLAMBAT', label: 'Toleransi terlambat (menit)', type: 'number' }, { k: 'STANDBY_BEBAS_ABSEN', label: 'Saat standby', type: 'select', kosong: false, penuh: true, opsi: [{ v: 'ya', l: 'Tidak wajib absen (gaji standby penuh)' }, { v: 'tidak', l: 'Wajib absen seperti saat proyek' }], bantuan: 'Berlaku untuk semua karyawan pada hari berstatus Standby di penempatan. Hari tidak masuk dicatat lewat Monitoring → Koreksi → Alfa (hanya uang makan yang tidak dibayar).' }, { k: 'SHIFT_OTOMATIS', label: 'Penentuan shift di lokasi 2 shift', type: 'select', kosong: false, penuh: true, opsi: [{ v: 'ya', l: 'Otomatis dari jam absen masuk' }, { v: 'tidak', l: 'Mengikuti shift di Penempatan' }], bantuan: 'Otomatis: absen masuk mulai 3 jam sebelum jam masuk suatu shift = masuk shift itu. Bila meragukan, karyawan ditanya mulai atau selesai kerja.' }, { k: 'OFF_DAY_LANGSUNG', label: 'Pengajuan Off Day', type: 'select', kosong: false, opsi: [{ v: 'ya', l: 'Langsung berlaku' }, { v: 'tidak', l: 'Menunggu persetujuan HRD' }] }, { k: 'OFF_DAY_UM', label: 'Uang makan saat Off Day', type: 'select', kosong: false, opsi: [{ v: 'ya', l: 'Dibayar (bagi yang berhak)' }, { v: 'tidak', l: 'Tidak dibayar' }] }, { k: 'UM_LIBUR', label: 'Uang makan hari libur tanpa absen', type: 'select', kosong: false, penuh: true, opsi: [{ v: 'ya', l: 'Dibayar (bagi yang berhak uang makan)' }, { v: 'tidak', l: 'Tidak dibayar' }], bantuan: 'Hari libur = hari di luar Hari kerja (mis. Sabtu & Minggu) dan Tanggal libur. Tidak dibayar bila hari itu ada pengajuan cuti pulang/tahunan, sakit, atau izin, atau dicatat Alfa lewat Monitoring → Koreksi.' }, { k: 'AKURASI_MAKS', label: 'Akurasi GPS maks. (meter)', type: 'number' }, { k: 'KECEPATAN_MAKS', label: 'Lonjakan lokasi (km/jam)', type: 'number' }, 
        { judul: 'Payroll' }, { k: 'POT_PER_MENIT', label: 'Potongan per menit terlambat', type: 'rupiah' }, { k: 'LEMBUR_FAKTOR', label: 'Faktor lembur (× gaji/173 per jam)', type: 'number', step: 0.1 }, { k: 'PAJAK_PERSEN', label: 'Pajak (% bruto)', type: 'number', step: 0.1 }, { k: 'IURAN_PERSEN', label: 'Iuran BPJS (% gaji pokok)', type: 'number', step: 0.1 }, { k: 'KUOTA_CUTI_DEFAULT', label: 'Kuota cuti bawaan (hari)', type: 'number' }];
      if (st.tab === 'umum') h += '<div class="card"><div id="fUmum">' + Form.html(FS, v) + '</div><button class="btn p besar mt" data-a="simpan">' + ik('ok') + ' Simpan pengaturan</button></div><div class="card mt"><div class="card-h"><h2>Status server</h2></div><div class="kv"><span class="k">Mode</span><span class="v">' + (DEMO ? 'Demo (browser)' : 'Google Apps Script v' + esc(API.versiServer)) + '</span></div><div class="kv"><span class="k">Waktu respons terakhir</span><span class="v">' + API.lastMs + ' ms</span></div><div class="kv"><span class="k">Database</span><span class="v">Airtable ' + (x[0].rahasia.AIRTABLE_BASE_ID.ada ? esc(x[0].rahasia.AIRTABLE_BASE_ID.samaran) : '') + '</span></div><div class="segar-box"><div><b>Data diubah langsung di Airtable?</b><p class="muted kecil" style="margin:2px 0 0">Tekan <b>Segarkan data</b> agar aplikasi langsung membaca data terbaru (tanpa menunggu ±1 jam). Baris karyawan tanpa kolom <b>id</b> akan dilaporkan.</p></div>' + (DEMO ? '<span class="muted kecil">Mode demo: data sudah di browser.</span>' : '<button class="btn p" type="button" data-segar>' + ik('refresh', 's') + ' Segarkan data</button>') + '</div></div>';
      else if (st.tab === 'akun') h += (belumOto.length ? '<div class="card mb" style="background:var(--med-bg);color:var(--med)"><b>' + belumOto.length + ' akun belum diatur otorisasinya</b><div class="kecil" style="margin:4px 0 8px">Akun ini sementara memakai akses bawaan perannya. Buka akunnya lalu centang menu yang diizinkan, atau terapkan akses bawaan peran sekaligus.</div><button class="btn sm p" data-a="otoBawaan">Terapkan akses bawaan peran</button></div>' : '') + '<div class="row"><button class="btn p" data-a="akunBaru">' + ik('plus', 's') + ' Tambah akun</button></div><div class="card mt"><div id="tblU"></div></div>';
      else if (st.tab === 'oto') h += matriksOto(users, belumOto);
      else if (st.tab === 'migrasi') h += '<div class="card"><div class="card-h"><h2>Impor data lama dari Google Sheets</h2><p>Spreadsheet lama hanya dibaca. Nama tab = nama tabel (Karyawan, Lokasi_Proyek, Absensi, …) dengan header sesuai kolom. Jalankan <b>Pindai</b> dulu, lalu <b>Impor</b>. Aman diulang (upsert berdasarkan NIK/Nomor/kunci alami).</p></div>' + (DEMO ? kosong('Tidak tersedia di mode demo', 'Migrasi berjalan di server Apps Script.', 'upload') : '<div class="fm"><label class="fld"><span>ID atau URL spreadsheet lama</span><input class="inp" id="srcId" placeholder="https://docs.google.com/spreadsheets/d/…"></label><label class="fld"><span>Tabel</span><select class="inp" id="srcTbl"><option value="semua">Semua tabel</option>' + ['Karyawan', 'Lokasi_Proyek', 'Tarif_Uang_Makan', 'Penempatan_Karyawan', 'Kontrak', 'Komponen_Gaji', 'Pengajuan', 'Absensi', 'Target', 'Catatan'].map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label><div class="row"><button class="btn o" data-a="pindai">' + ik('search', 's') + ' Pindai (dry-run)</button><button class="btn p" data-a="impor">' + ik('upload', 's') + ' Impor</button></div><div id="hasilMig"></div><p class="muted kecil">Template header: jalankan <code>buatTemplateMigrasi</code> di editor Apps Script.</p></div>') + '</div>';
      else h += '<div class="row" style="margin-bottom:12px">' + pilihPeriode(st.ym) + '</div><div class="card"><div id="tblAu"></div></div>';
      ctx.el.innerHTML = h;
      if (st.tab === 'akun') Tabel(ctx.el.querySelector('#tblU'), { baris: users, cari: ['Email', 'Nama', 'Peran'], chips: { k: 'Peran', opsi: ['admin', 'atasan', 'karyawan', 'manajemen'] }, kolom: [{ k: 'Nama', label: 'Nama', render: function (r) { return '<b>' + esc(r.Nama) + '</b><small>' + esc(r.Email) + '</small>'; } }, { k: 'Peran', label: 'Peran', render: function (r) { return tag(r.Peran, 'ungu'); } }, { k: 'Otorisasi', label: 'Otorisasi', sort: false, render: function (r) { return r.BelumDiatur ? tag('Belum diatur', 'high') : tag(r.Otorisasi.length + ' menu', 'low'); } }, { k: 'Aktif', label: 'Status', render: function (r) { return tag(r.Aktif ? 'Aktif' : 'Nonaktif', r.Aktif ? 'low' : 'abu'); } }, { k: 'TerakhirMasuk', label: 'Terakhir masuk', render: function (r) { return esc(String(r.TerakhirMasuk).slice(0, 16) || '-'); } }],
        klik: function (r) { formAkun(r); } });
      if (st.tab === 'audit') Tabel(ctx.el.querySelector('#tblAu'), { baris: x[2], cari: ['Pengguna', 'Aksi', 'Tabel', 'RefID'], kolom: [{ k: 'Waktu', label: 'Waktu' }, { k: 'Pengguna', label: 'Pengguna' }, { k: 'Aksi', label: 'Aksi', render: function (r) { return tag(r.Aksi, 'ungu'); } }, { k: 'Tabel', label: 'Tabel' }, { k: 'RefID', label: 'Ref' }], klik: function (r) { Lembar.buka({ judul: r.Aksi, isi: '<pre style="white-space:pre-wrap;font-size:12.5px;background:var(--surface-2);padding:12px;border-radius:12px">' + esc((function () { try { return JSON.stringify(JSON.parse(r.Data), null, 2); } catch (e) { return r.Data || '-'; } })()) + '</pre>' }); } });
      pasangPeriode(ctx, st);
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.getAttribute('data-tab'); Router.tampilkan(); });
      ctx.on('click', '[data-a]', function (e, b) {
        var a = b.getAttribute('data-a');
        if (a === 'simpan') { b.classList.add('sibuk'); Form.baca($('#fUmum', ctx.el), FS).then(function (d) { return T('pengaturan.simpan', { nilai: d }); }).then(function () { b.classList.remove('sibuk'); toast('Pengaturan disimpan', 'ok'); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); }
        else if (a === 'akunBaru') formAkun();
        else if (a === 'otoSimpan') {
          var tr = b.closest('tr'), u2 = users.filter(function (z) { return z.id === tr.getAttribute('data-uid'); })[0];
          var pilih = Array.prototype.map.call(tr.querySelectorAll('input.oto:checked'), function (c) { return c.value; }).join(',');
          b.classList.add('sibuk'); T('pengguna.simpan', { id: u2.id, Email: u2.Email, Nama: u2.Nama, Peran: u2.Peran, KaryawanID: u2.KaryawanID, Aktif: u2.Aktif, Otorisasi: pilih })
            .then(function () { toast(pilih ? 'Otorisasi ' + u2.Nama + ' disimpan' : u2.Nama + ' kembali ke akses bawaan', 'ok'); Router.muatUlang(); }, function (er) { b.classList.remove('sibuk'); gagal(er); });
        }
        else if (a === 'otoSemua' || a === 'otoNol') { var tr2 = b.closest('tr'); tr2.querySelectorAll('input.oto:not(:disabled)').forEach(function (c) { c.checked = a === 'otoSemua'; }); }
        else if (a === 'otoBawaan') konfirmasi('Terapkan akses bawaan?', 'Semua akun aktif yang belum diatur diberi seluruh menu sesuai perannya. Anda bisa menyempitkannya per akun kapan saja.', 'Terapkan').then(function (y) { if (y) T('pengguna.terapkanBawaan', {}).then(function (r) { toast(r.jumlah + ' akun diatur', 'ok'); Router.muatUlang(); }, gagal); });
        else if (a === 'pindai' || a === 'impor') {
          var src = $('#srcId', ctx.el).value.trim(); if (!src) return toast('Isi ID spreadsheet', 'err');
          var jalan = function () { b.classList.add('sibuk'); T('migrasi.jalankan', { sumber: src, tabel: $('#srcTbl', ctx.el).value, impor: a === 'impor' }, { batasMs: 360000 }).then(function (r) { b.classList.remove('sibuk'); $('#hasilMig', ctx.el).innerHTML = '<div class="card flat"><b>' + (r.mode === 'impor' ? 'Hasil impor' : 'Hasil pindai') + ' — ' + esc(r.sumber) + '</b>' + r.hasil.map(function (h) { return '<div class="kv"><span class="k">' + esc(h.tabel) + '</span><span class="v kecil">' + (h.tertunda ? 'tertunda (waktu habis, ulangi)' : !h.ada ? 'tab tidak ada' : h.sumber + ' baris · +' + h.tambah + ' baru · ' + h.ubah + ' diperbarui · ' + h.lewat + ' dilewati') + '</span></div>'; }).join('') + '</div>'; if (r.mode === 'impor') toast('Impor selesai', 'ok'); }, function (er) { b.classList.remove('sibuk'); gagal(er); }); };
          if (a === 'impor') konfirmasi('Impor data?', 'Data baru ditambahkan dan data yang berbeda diperbarui. Spreadsheet lama tidak diubah.', 'Impor').then(function (y) { if (y) jalan(); }); else jalan();
        }
      });
    });
  }
});
function formAkun(u) {
  Q('karyawan.list', {}).then(function (k) {
    var elForm = null, dipilih = (u && u.Otorisasi) ? u.Otorisasi.slice() : [];
    var menuPeran = function (peran) { return CC.MENU.filter(function (m) { return m.roles.indexOf(peran) > -1 && m.id !== 'beranda' && m.id !== 'profil'; }); };
    var gambarOto = function (peran) {
      var box = elForm && elForm.querySelector('#otoBox'); if (!box) return;
      var cur = Array.prototype.map.call(box.querySelectorAll('input:checked'), function (c) { return c.value; }); if (cur.length) dipilih = cur;
      box.innerHTML = menuPeran(peran).map(function (m) { return '<label class="tick" style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" class="oto" value="' + m.id + '"' + (dipilih.indexOf(m.id) > -1 ? ' checked' : '') + '> ' + esc(m.label) + '</label>'; }).join('');
    };
    Form.buka({ judul: u ? 'Ubah Akun' : 'Akun Baru', nilai: u || { Peran: 'karyawan', Aktif: true }, fields: [
      { k: 'Email', label: 'Email login', type: 'email', wajib: true }, { k: 'Nama', label: 'Nama', wajib: true },
      { k: 'Peran', label: 'Peran', type: 'select', kosong: false, opsi: [{ v: 'admin', l: 'Admin HRD / Payroll' }, { v: 'atasan', l: 'Atasan / Supervisor' }, { v: 'karyawan', l: 'Karyawan' }, { v: 'manajemen', l: 'Manajemen (view-only)' }] },
      { k: 'KaryawanID', label: 'Data karyawan', type: 'select', opsi: k.rows.map(function (r) { return { v: r.id, l: r.Nama }; }), kosong: '— Tidak terhubung —' }, { k: 'Aktif', label: 'Akun aktif', type: 'checkbox', def: true }
    ], catatan: '<div class="mt"><b>Otorisasi menu / modul</b><p class="muted kecil" style="margin:2px 0 6px">Centang menu yang boleh dibuka akun ini. Kosong = <b>belum diatur</b> (akun memakai akses bawaan perannya dan ditandai di Pengaturan).</p><div id="otoBox"></div><div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn sm o" data-oto="semua">Pilih semua</button><button type="button" class="btn sm o" data-oto="kosong">Kosongkan</button></div></div>',
      simpan: function (d) { d.Otorisasi = Array.prototype.map.call(elForm.querySelectorAll('#otoBox input:checked'), function (c) { return c.value; }).join(','); return T('pengguna.simpan', d); },
      setelah: function (r, d) { toast('Akun disimpan', 'ok'); Router.muatUlang(); if (r.sandiSementara) tampilSandi('Akun dibuat', d.Email, r.sandiSementara); },
      tambahan: function (el) {
        elForm = el; var peran = el.querySelector('[name=Peran]'); gambarOto(peran.value);
        peran.addEventListener('change', function () { dipilih = []; gambarOto(peran.value); });
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-oto]'); if (!b) return; var semua = b.getAttribute('data-oto') === 'semua'; el.querySelectorAll('#otoBox input').forEach(function (c) { c.checked = semua; }); });
      } });
  }, gagal);
}
