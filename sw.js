/* Offline cache.

   v1 used stale-while-revalidate, which meant a deploy could hand the learner
   the old app on the next load. This precaches a versioned set and takes the
   network first for the shell, so an update lands on the next visit. The
   dictionary files are large, so they are cached on first use and refreshed in
   the background. */
var VERSION = 'lexis-fr-v5-20261210d';
var SHELL = [
  './',
  './index.html',
  './styles.css?v=20261210d',
  './manifest.webmanifest?v=20261210d',
  './icon.svg',
  './data/books.js?v=20261210d',
  './data/credits.js?v=20261210d',
  './data/grammar.js?v=20261210d',
  './data/pairs.js?v=20261210d',
  './js/core.js?v=20261210d',
  './js/store.js?v=20261210d',
  './js/scheduler.js?v=20261210d',
  './js/conjugate.js?v=20261210d',
  './js/drills.js?v=20261210d',
  './js/audio.js?v=20261210d',
  './js/session.js?v=20261210d',
  './js/ui-study.js?v=20261210d',
  './js/ui-main.js?v=20261210d',
  './js/ui-aux.js?v=20261210d',
  './js/lookup.js?v=20261210d',
  './js/dictionary.js?v=20261210d',
  './js/main.js?v=20261210d'
];
var DATA = ['./data/words.js?v=20261210d', './data/forms.js?v=20261210d'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () {
      /* Take over on the next load instead of waiting for every tab to close,
         otherwise a learner keeps the old build for days. */
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          return k === VERSION ? null : caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var isData = DATA.indexOf(url.pathname.replace(/^.*\/output\/app\//, './')) >= 0 ||
    /\/data\/(words|forms)\.js$/.test(url.pathname);

  /* Network first, cache as fallback: an update is never served stale. */
  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) {
            c.put(req, copy);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('offline', { status: 503, statusText: 'offline' });
        });
      })
  );

  if (isData) {
    /* Warm the big dictionary files in the background after the shell loads. */
    event.waitUntil(
      caches.open(VERSION).then(function (c) {
        return c.match(req).then(function (hit) {
          return hit ? null : fetch(req).then(function (res) {
            return res && res.status === 200 ? c.put(req, res) : null;
          });
        });
      }).catch(function () {})
    );
  }
});
