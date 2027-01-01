/* Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
   Permintaan ke Google Apps Script (API) TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'kh-1.5.13';
var CACHE = VERSI;   // perbaikan tanpa ganti versi aplikasi: tambahkan + '-r1', '-r2', ... agar berkas lama di HP diganti
var ASET = ['./', './index.html', './css/style.css?v=1.5.13', './js/config.js?v=1.5.13', './js/ikon.js?v=1.5.13', './js/inti.js?v=1.5.13', './js/app.js?v=1.5.13', './js/halaman1.js?v=1.5.13', './js/halaman2.js?v=1.5.13', './js/halaman3.js?v=1.5.13', './js/halaman4.js?v=1.5.13', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/logo-mca-ikon.png', './icons/logo-mca-putih.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASET.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== CACHE; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname)) return;   // API: selalu jaringan
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(function () { return caches.match('./index.html'); })); return; }
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request).then(function (hit) {
      var jaringan = fetch(e.request).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || jaringan;
    });
  }));
});
