/* =====================================================================
 * KaryawanHub — NOTIFIKASI WA/EMAIL (antrean), CRM KONTAK, BLAST WA
 * Pengiriman nyata (Fonnte / MailApp) dikerjakan adaptor lewat pemicu & notif.kuras.
 * ===================================================================== */
var CC = CC || {}; CC.A = CC.A || {}; CC.SEMUA = CC.SEMUA || ['admin', 'atasan', 'karyawan', 'manajemen'];

CC.A['notif.kuras'] = ({   // dipanggil diam-diam oleh klien saat respons membawa nq > 0
  roles: CC.SEMUA,
  fn: function () { return CC.env.kuras(); }
});

CC.A['notif.antrean'] = ({
  roles: ['admin'],
  fn: function (ctx, p) {
    var rows = CC.env.db.all('AntrianNotif').slice(-300).reverse().map(function (a) { return { id: a.id, Kanal: a.Kanal, Tujuan: a.Kanal === 'WA' ? String(a.Tujuan).replace(/(\d{4})\d+(\d{3})/, '$1•••$2') : a.Tujuan, NamaPenerima: a.NamaPenerima, Subjek: a.Subjek, Event: a.Event, Status: a.Status, Percobaan: CC.angka(a.Percobaan), Respon: String(a.Respon || '').slice(0, 160), Dibuat: a.Dibuat, Dikirim: a.Dikirim || '' }; });
    var hit = { Antri: 0, Terkirim: 0, Gagal: 0 }; rows.forEach(function (r) { if (hit[r.Status] !== undefined) hit[r.Status]++; });
    return { rows: rows, hitung: hit, tugas: CC.env.db.all('Antrian_Tugas').filter(function (t) { return t.Status !== 'Selesai'; }).length };
  }
});
CC.A['notif.uji'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var rows = [], now = CC.waktu(), pesan = 'Tes notifikasi KaryawanHub — ' + now + '. Jika pesan ini sampai, pengaturan sudah benar.';
    if (p.hp) { if (!CC.hpValid(p.hp)) throw CC.galat('VALIDATION', 'Nomor WA tidak valid.', { hp: 'Contoh 0812…' }); rows.push({ id: CC.id('ANT'), Kanal: 'WA', Tujuan: CC.hp62(p.hp), NamaPenerima: ctx.u.nama, Pesan: pesan, Event: 'UJI', Status: 'Antri', Percobaan: 0, Dibuat: now }); }
    if (p.email) { if (!CC.emailValid(p.email)) throw CC.galat('VALIDATION', 'Email tidak valid.', { email: 'Periksa email' }); rows.push({ id: CC.id('ANT'), Kanal: 'EMAIL', Tujuan: p.email, NamaPenerima: ctx.u.nama, Subjek: 'Tes notifikasi KaryawanHub', Pesan: pesan, Event: 'UJI', Status: 'Antri', Percobaan: 0, Dibuat: now }); }
    if (!rows.length) throw CC.galat('VALIDATION', 'Isi nomor WA atau email tujuan.');
    CC.env.db.insert('AntrianNotif', rows); CC.env.antreanBaru();
    return { pesan: rows.length + ' pesan uji masuk antrean.' };
  }
});
CC.A['notif.ulangGagal'] = ({
  roles: ['admin'], tulis: true,
  fn: function () { var n = 0; CC.env.db.all('AntrianNotif').forEach(function (a) { if (a.Status === 'Gagal') { CC.env.db.update('AntrianNotif', a.id, { Status: 'Antri', Percobaan: 0 }); n++; } }); if (n) CC.env.antreanBaru(); return { pesan: n + ' pesan dijadwalkan ulang.' }; }
});

/* ---------- CRM Kontak ---------- */
CC.A['crm.list'] = ({
  roles: ['admin'],
  fn: function () {
    var rows = CC.env.db.all('CRM_Kontak').map(function (k) { return { id: k.id, Nama: k.Nama, NoWA: k.NoWA, Email: k.Email, Segmen: k.Segmen, Sumber: k.Sumber, Tag: k.Tag || '', StatusWA: k.StatusWA || 'Belum dicek', OptOut: k.OptOut === true, JumlahPesan: CC.angka(k.JumlahPesan), TerakhirDihubungi: k.TerakhirDihubungi || '', Catatan: k.Catatan || '' }; });
    var segmen = Array.from(new Set(rows.map(function (r) { return r.Segmen; }).filter(Boolean))).sort();
    var tag = Array.from(new Set([].concat.apply([], rows.map(function (r) { return String(r.Tag).split(',').map(function (t) { return t.trim(); }); })).filter(Boolean))).sort();
    return { rows: rows, segmen: segmen, tag: tag, blast: CC.env.db.all('BlastWA').slice(-20).reverse().map(function (b) { var o = {}; Object.keys(b).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = b[k]; }); return o; }) };
  }
});
CC.A['crm.sync'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx) {
    var db = CC.env.db, ada = {}, baru = 0, ubah = 0;
    db.all('CRM_Kontak').forEach(function (k) { if (k.Sumber === 'Karyawan' && k.RefID) ada[k.RefID] = k; });
    db.all('Karyawan').forEach(function (k) {
      var seg = k.Aktif === false ? 'Alumni' : (k.Divisi || 'Karyawan'), d = { Nama: k.Nama, NoWA: CC.hp08(k.NoHP), Email: k.Email || '', Segmen: seg, Sumber: 'Karyawan', RefID: k.id };
      var lama = ada[k.id];
      if (lama) { if (lama.Nama !== d.Nama || lama.NoWA !== d.NoWA || lama.Email !== d.Email || lama.Segmen !== d.Segmen) { if (lama.NoWA !== d.NoWA) d.StatusWA = 'Belum dicek'; db.update('CRM_Kontak', lama.id, d); ubah++; } }
      else { d.id = CC.id('KTK'); d.StatusWA = 'Belum dicek'; d.OptOut = false; d.JumlahPesan = 0; db.insert('CRM_Kontak', [d]); baru++; }
    });
    CC.audit(ctx, 'crm_sync', 'CRM_Kontak', '', { baru: baru, ubah: ubah });
    return { pesan: baru + ' kontak baru, ' + ubah + ' diperbarui.' };
  }
});
CC.A['crm.simpan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Nama']);
    if (p.NoWA && !CC.hpValid(p.NoWA)) throw CC.galat('VALIDATION', 'Nomor WA tidak valid.', { NoWA: 'Contoh 0812…' });
    var db = CC.env.db, d = { Nama: CC.teks(p.Nama, 100), NoWA: CC.hp08(p.NoWA), Email: CC.teks(p.Email), Segmen: CC.teks(p.Segmen, 40) || 'Umum', Tag: CC.teks(p.Tag, 200), OptOut: p.OptOut === true || p.OptOut === 'true', Catatan: CC.teks(p.Catatan, 1000) };
    if (p.id) { var lama = db.get('CRM_Kontak', p.id); if (lama && lama.NoWA !== d.NoWA) d.StatusWA = 'Belum dicek'; db.update('CRM_Kontak', p.id, d); }
    else { d.id = CC.id('KTK'); d.Sumber = 'Manual'; d.StatusWA = 'Belum dicek'; d.JumlahPesan = 0; db.insert('CRM_Kontak', [d]); p.id = d.id; }
    return { id: p.id };
  }
});
CC.A['crm.cekWA'] = ({
  roles: ['admin'], tulis: true,
  fn: function () { CC.tugas('CEK_WA', '', {}); return { pesan: 'Pemeriksaan nomor WA dijadwalkan (maks. 50 nomor per putaran).' }; }
});

/* ---------- Blast WA ber-batch ---------- */
CC.A['blast.buat'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(p, ['Judul', 'Pesan']);
    if (CC.set('NOTIF_WA_AKTIF') !== 'on') throw CC.galat('VALIDATION', 'Aktifkan notifikasi WhatsApp di Pengaturan dulu.');
    var db = CC.env.db, seg = p.segmen || '', tag = String(p.tag || '').trim();
    var sasaran = db.all('CRM_Kontak').filter(function (k) {
      if (k.OptOut === true || !CC.hpValid(k.NoWA) || k.StatusWA === 'Tidak Terdaftar') return false;
      if (seg && k.Segmen !== seg) return false;
      if (tag && String(k.Tag || '').split(',').map(function (t) { return t.trim(); }).indexOf(tag) < 0) return false;
      return true;
    });
    if (!sasaran.length) throw CC.galat('VALIDATION', 'Tidak ada kontak yang cocok (sudah dikurangi opt-out & nomor tidak valid).');
    var id = CC.id('BLW'), now = CC.waktu(), ukuran = [10, 20, 50].indexOf(+p.ukuranBatch) > -1 ? +p.ukuranBatch : 20, jeda = Math.min(8, Math.max(3, CC.angka(p.jeda) || 5));
    db.insert('BlastWA', [{ id: id, Judul: CC.teks(p.Judul, 100), Pesan: CC.teks(p.Pesan, 2000), Sasaran: (seg || 'Semua') + (tag ? ' #' + tag : ''), Total: sasaran.length, Terkirim: 0, Gagal: 0, UkuranBatch: ukuran, JedaDetik: jeda, Status: 'Berjalan', DibuatOleh: ctx.u.nama, Tanggal: now }]);
    db.insert('AntrianNotif', sasaran.map(function (k) { return { id: CC.id('ANT'), Kanal: 'WA', Tujuan: CC.hp62(k.NoWA), NamaPenerima: k.Nama, Pesan: CC.isiTemplate(p.Pesan, { nama: k.Nama, institusi: CC.set('NAMA_PERUSAHAAN') }), Event: 'BLAST', RefID: k.id, BlastID: id, Status: 'Antri', Percobaan: 0, Dibuat: now }; }));
    CC.env.antreanBaru();
    CC.audit(ctx, 'blast_wa', 'BlastWA', id, { total: sasaran.length });
    return { id: id, total: sasaran.length, pesan: sasaran.length + ' pesan dijadwalkan, ' + ukuran + ' per putaran dengan jeda ' + jeda + ' detik.' };
  }
});
CC.A['blast.hentikan'] = ({
  roles: ['admin'], tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, n = 0;
    db.update('BlastWA', p.id, { Status: 'Dihentikan' });
    db.all('AntrianNotif').forEach(function (a) { if (a.BlastID === p.id && a.Status === 'Antri') { db.update('AntrianNotif', a.id, { Status: 'Batal' }); n++; } });
    return { pesan: n + ' pesan dibatalkan.' };
  }
});
