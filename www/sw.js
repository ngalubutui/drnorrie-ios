/* Dr. Norrie's Geologist App — service worker

   An installed phone MUST pick up a new version without being reinstalled.
   The previous version parked new workers in the waiting state forever because
   install never called skipWaiting(), so the only cure was uninstalling. Fixed.

     · install   → cache everything, then TAKE OVER IMMEDIATELY
     · activate  → delete old caches, claim every open page, announce the version
     · documents → network first with a 3.5 s timeout, then cache   (weak signal
                   must never leave a geologist staring at a blank screen)
     · assets    → cache first, refreshed in the background
   Bump VERSION on every deploy.                                              */

const VERSION = '2026.11.23.1307';
const CACHE   = 'norrie-' + VERSION;
const DOC_TIMEOUT = 3500;

const PAGES = ['/','/common.js','/mark.js','/share.js','/sense.js','/comment.js','/vision.js',
  '/grain.js','/keep.js','/guard.js',
  '/drainage/',
  '/heat/',
  '/terrain/',
  '/pumping/',
  '/slope/',
  '/exploration/',
  '/karst/',
  '/geophys/',
  '/processing/',
  '/survey/',
  '/ground/',
  '/land/',
  '/fossils/',
  '/glacial/',
  '/coast/',
  '/resource/',
  '/rockchem/',
  '/correlate/',
  '/cave/',
  '/gravity/',
  '/dating/',
  '/tephra/',
  '/hydro/',
  '/assay/',
  '/optics/',
  '/strength/',
  '/hole/',
  '/seismic/',
  '/switcher.js',
  '/find.json','/spectra.js','/i18n.js','/version.json',
  '/journal/','/today/','/field/','/identify/','/meteorite/','/spectro/','/species.json',
  '/minerals.json',
  '/loupe/','/map/','/compass/','/navigate/','/safety/','/structure/','/core/',
  '/section/','/crosssection/','/lab/','/professor/','/wellsite/','/water/','/geotech/','/soil/','/radiation/','/mercury/','/palynology/',
  '/samples/','/team/','/feedback/',
  '/manifest.json','/icon-180.png','/icon-192.png','/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(PAGES.map(u =>
      c.add(new Request(u, {cache: 'reload'})).catch(() => {})));
    await self.skipWaiting();          /* <-- the fix: never sit in waiting */
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const cs = await self.clients.matchAll({type: 'window'});
    cs.forEach(c => c.postMessage({type: 'activated', version: VERSION}));
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  if (e.data === 'version' && e.source) e.source.postMessage({type: 'version', version: VERSION});
});

function timedFetch(req, ms){
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('slow')), ms);
    fetch(req).then(r => { clearTimeout(t); resolve(r); },
                    e => { clearTimeout(t); reject(e); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== location.origin) return;      // never touch Macrostrat, tiles, xDD

  const isDoc = req.mode === 'navigate' ||
                (req.headers.get('accept') || '').includes('text/html');

  if (isDoc) {
    e.respondWith((async () => {
      try {
        const r = await timedFetch(req, DOC_TIMEOUT);
        if (r && r.status === 200) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return r;
      } catch (_) {
        /* ignoreSearch so an installed shortcut carrying ?source=pwa still hits */
        const hit = await caches.match(req, {ignoreSearch: true});
        return hit || await caches.match('/') ||
               new Response('<h1>Offline</h1><p>This page has not been saved yet.</p>',
                            {headers: {'Content-Type': 'text/html'}});
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await caches.match(req, {ignoreSearch: true});
    const net = fetch(req).then(r => {
      if (r && r.status === 200 && r.type === 'basic') {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return r;
    }).catch(() => hit);
    return hit || net;
  })());
});

/* ---------- notices ----------
   A notice carries only a title, a line of text and a page to open. Nothing is
   read off the phone to display one.                                         */
self.addEventListener('push', e => {
  let d = {title: "Dr. Norrie's Geologist App", body: '', url: '/'};
  try { d = Object.assign(d, e.data ? e.data.json() : {}); }
  catch (_) { if (e.data) d.body = e.data.text(); }
  e.waitUntil(self.registration.showNotification(d.title, {
    body: d.body, icon: '/icon-192.png', badge: '/icon-192.png',
    tag: d.tag || 'norrie', renotify: false,
    data: {url: d.url || '/'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const cs = await clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const c of cs) {
      if ('focus' in c) { try { await c.navigate(url); } catch (_) {} return c.focus(); }
    }
    return clients.openWindow(url);
  })());
});
