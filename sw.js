'use strict';
/* Wikipedia Multiverse service worker: versioned cache-first shell,
   network-first page so deploys land fast, offline fallback to shell.
   Live Wikimedia streams/audio are never cached. Bump VERSION with the
   ?v= cache-bust in index.html. */
var VERSION = '20261219-1';
var CACHE = 'wm-shell-' + VERSION;
var SHELL = ['/', '/index.html', '/manifest.webmanifest',
  '/assets/app.css?v=' + VERSION, '/assets/play-sleep.css?v=' + VERSION,
  '/assets/advanced.css?v=' + VERSION, '/assets/app.js?v=' + VERSION,
  '/assets/modes.js?v=' + VERSION, '/assets/piano.js?v=' + VERSION,
  '/assets/play.js?v=' + VERSION, '/assets/sleep.js?v=' + VERSION,
  '/assets/play-sleep.js?v=' + VERSION, '/assets/advanced.js?v=' + VERSION,
  '/assets/icon.svg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(function () { return caches.match('/index.html'); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      if (res.ok && url.pathname.indexOf('/assets/') === 0) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    });
  }));
});
