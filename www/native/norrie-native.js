/* Dr. Norrie's Geologist App - iOS native layer.

   Loaded first in every bundled page, before any page script. In a browser it
   does nothing. Inside the iOS app it hands the web APIs the pages already use
   to the native plugins:

     navigator.geolocation      -> Capacitor Geolocation (Core Location)
     <input type=file image>    -> Capacitor Camera (camera / photo library)
     navigator.vibrate          -> Capacitor Haptics (Taptic Engine)
     navigator.share            -> Capacitor Share (iOS share sheet)
     <a download> / blob saves  -> Capacitor Filesystem (Files app) + share sheet
     DeviceOrientation/Motion   -> WebKit sensors; permission handled natively
     fetch('/api/...')          -> https://drnorrie.org/api/... via native HTTP

   Every instrument page and its data are bundled in the app, so it opens and
   works with no signal. Only the optional server features (AI answers,
   feedback notes, usage count) need the network.                             */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;
  if (window.__norrieNative) return;
  window.__norrieNative = true;

  var API_ORIGIN = 'https://drnorrie.org';
  var P = {};
  function plugin(name) {
    if (!P[name]) P[name] = C.registerPlugin(name);
    return P[name];
  }
  function def(obj, key, val) {
    try { Object.defineProperty(obj, key, { value: val, configurable: true, writable: true }); }
    catch (e) { try { obj[key] = val; } catch (_) {} }
  }

  document.documentElement.classList.add('native-ios');

  /* ---------- 1. it IS an installed app ----------
     The pages show "add to home screen" help and storage warnings when they
     think they are in a browser tab. In the App Store app they are installed,
     and app storage is kept by iOS, so say so.                              */
  def(navigator, 'standalone', true);
  var mm = window.matchMedia ? window.matchMedia.bind(window) : null;
  if (mm) {
    window.matchMedia = function (q) {
      if (/display-mode\s*:\s*(standalone|fullscreen)/.test(String(q))) {
        return { matches: true, media: String(q), onchange: null,
          addListener: function () {}, removeListener: function () {},
          addEventListener: function () {}, removeEventListener: function () {},
          dispatchEvent: function () { return false; } };
      }
      return mm(q);
    };
  }
  if (navigator.storage) {
    def(navigator.storage, 'persisted', function () { return Promise.resolve(true); });
    def(navigator.storage, 'persist', function () { return Promise.resolve(true); });
  }
  /* the bundle is the offline copy; the web service worker is not used here */
  if (navigator.serviceWorker && navigator.serviceWorker.register) {
    def(navigator.serviceWorker, 'register', function () {
      return Promise.reject(new Error('bundled app'));
    });
  }
  var css = document.createElement('style');
  css.textContent =
    '.native-ios #howInstall,.native-ios #ntBtn,.native-ios #ntTxt,' +
    '.native-ios .note:has([data-i="inst"]){display:none!important}';
  (document.head || document.documentElement).appendChild(css);
  document.addEventListener('DOMContentLoaded', function () {
    var k = document.querySelector('[data-i="inst"]');
    if (k && k.parentNode && k.parentNode.classList.contains('note')) k.parentNode.style.display = 'none';
    var n = document.getElementById('ntBtn'); if (n && n.parentNode) n.parentNode.style.display = 'none';
  });

  /* ---------- 2. server calls go to drnorrie.org ----------
     Pages call fetch('/api/...'). Here the page origin is the app itself, so
     those calls are sent natively to the real server (no browser CORS).      */
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  function apiPath(input) {
    try {
      var u = new URL(typeof input === 'string' ? input : (input && input.url) || '', location.href);
      if (u.origin === location.origin && u.pathname.indexOf('/api/') === 0) return u.pathname + u.search;
      if (u.origin === API_ORIGIN && u.pathname.indexOf('/api/') === 0) return u.pathname + u.search;
    } catch (e) {}
    return null;
  }
  function headersToObject(h) {
    var o = {};
    if (!h) return o;
    if (typeof Headers !== 'undefined' && h instanceof Headers) { h.forEach(function (v, k) { o[k] = v; }); return o; }
    if (Array.isArray(h)) { h.forEach(function (p) { o[p[0]] = p[1]; }); return o; }
    for (var k in h) if (Object.prototype.hasOwnProperty.call(h, k)) o[k] = h[k];
    return o;
  }
  if (realFetch) {
    window.fetch = function (input, init) {
      var p = apiPath(input);
      if (!p) return realFetch(input, init);
      init = init || {};
      var method = (init.method || (input && input.method) || 'GET').toUpperCase();
      var headers = headersToObject(init.headers || (input && input.headers));
      var body = init.body;
      if (body != null && typeof body !== 'string') {
        try { body = JSON.stringify(body); } catch (e) { body = String(body); }
      }
      if (body != null && !Object.keys(headers).some(function (k) { return k.toLowerCase() === 'content-type'; }))
        headers['Content-Type'] = 'text/plain;charset=UTF-8';
      var opts = { url: API_ORIGIN + p, method: method, headers: headers, responseType: 'text',
                   connectTimeout: 20000, readTimeout: 60000 };
      if (body != null && method !== 'GET' && method !== 'HEAD') opts.data = body;
      return plugin('CapacitorHttp').request(opts).then(function (r) {
        var data = r.data;
        if (data != null && typeof data !== 'string') data = JSON.stringify(data);
        var status = r.status || 200;
        if (method === 'POST' && p.indexOf('/api/vision') === 0) {
          try { visionAnswered(body, status, data); } catch (e) {}
        }
        var nullBody = status === 204 || status === 205 || status === 304;
        return new Response(nullBody ? null : (data == null ? '' : data),
                            { status: status, headers: r.headers || {} });
      }, function (e) {
        throw new TypeError('Network request failed' + (e && e.message ? ': ' + e.message : ''));
      });
    };
  }
  if (navigator.sendBeacon) {
    var realBeacon = navigator.sendBeacon.bind(navigator);
    def(navigator, 'sendBeacon', function (url, data) {
      if (!apiPath(url)) return realBeacon(url, data);
      window.fetch(url, { method: 'POST', body: data, headers: { 'Content-Type': 'application/json' } })
        .catch(function () {});
      return true;
    });
  }

  /* ---------- 3. position: Core Location ---------- */
  function posError(e) {
    var msg = (e && e.message) || 'Position unavailable';
    var code = /denied|permission|not authori[sz]ed|disabled/i.test(msg) ? 1 : (/time/i.test(msg) ? 3 : 2);
    return { code: code, message: msg, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
  }
  function posOpts(o) {
    o = o || {};
    return { enableHighAccuracy: o.enableHighAccuracy !== false, timeout: o.timeout || 30000,
             maximumAge: o.maximumAge || 0 };
  }
  function webPos(p) {
    var c = p.coords || {};
    return { timestamp: p.timestamp || Date.now(), coords: {
      latitude: c.latitude, longitude: c.longitude, accuracy: c.accuracy,
      altitude: c.altitude == null ? null : c.altitude,
      altitudeAccuracy: c.altitudeAccuracy == null ? null : c.altitudeAccuracy,
      heading: c.heading == null || c.heading < 0 ? null : c.heading,
      speed: c.speed == null || c.speed < 0 ? null : c.speed } };
  }
  var watches = {}, nextWatch = 1;
  var geo = {
    getCurrentPosition: function (ok, fail, o) {
      plugin('Geolocation').getCurrentPosition(posOpts(o))
        .then(function (p) { ok && ok(webPos(p)); }, function (e) { fail && fail(posError(e)); });
    },
    watchPosition: function (ok, fail, o) {
      var id = nextWatch++;
      watches[id] = { native: null, dead: false };
      plugin('Geolocation').watchPosition(posOpts(o), function (p, err) {
        if (watches[id] && watches[id].dead) return;
        if (err) { fail && fail(posError(err)); return; }
        if (p) ok && ok(webPos(p));
      }).then(function (nid) {
        if (!watches[id]) return;
        if (watches[id].dead) { plugin('Geolocation').clearWatch({ id: nid }); delete watches[id]; return; }
        watches[id].native = nid;
      }, function (e) { fail && fail(posError(e)); });
      return id;
    },
    clearWatch: function (id) {
      var w = watches[id]; if (!w) return;
      w.dead = true;
      if (w.native != null) { plugin('Geolocation').clearWatch({ id: w.native }); delete watches[id]; }
    }
  };
  def(navigator, 'geolocation', geo);

  /* ---------- 4. haptics ---------- */
  def(navigator, 'vibrate', function (pattern) {
    var ms = Array.isArray(pattern) ? pattern.reduce(function (a, b, i) { return i % 2 ? a : a + b; }, 0) : Number(pattern) || 0;
    if (ms <= 0) return true;
    var H = plugin('Haptics');
    if (ms < 60) H.impact({ style: 'LIGHT' }).catch(function () {});
    else if (ms < 250) H.impact({ style: 'HEAVY' }).catch(function () {});
    else H.vibrate({ duration: Math.min(ms, 1000) }).catch(function () {});
    return true;
  });

  /* ---------- 5. files: saved to the Files app, offered in the share sheet ---------- */
  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function safeName(n, fallback) {
    n = String(n || fallback || 'export').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').slice(0, 120);
    return n || 'export';
  }
  function saveBlob(blob, name) {
    var path = 'Dr Norrie exports/' + safeName(name);
    return blobToBase64(blob).then(function (b64) {
      return plugin('Filesystem').writeFile({ path: path, data: b64, directory: 'DOCUMENTS', recursive: true });
    }).then(function (w) { return w.uri; });
  }
  function exportBlob(blob, name) {
    return saveBlob(blob, name).then(function (uri) {
      return plugin('Share').share({ title: name, files: [uri] }).catch(function () {});
    });
  }
  function handleDownload(a) {
    var href = a.href, name = a.getAttribute('download') || (href.split('/').pop() || 'export');
    if (!href) return false;
    if (/^(blob:|data:)/.test(href) || (href.indexOf(location.origin) === 0)) {
      realFetch(href).then(function (r) { return r.blob(); })
        .then(function (b) { return exportBlob(b, name); })
        .catch(function (e) { console.warn('export failed', e); });
      return true;
    }
    return false;
  }
  var aClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && handleDownload(this)) return;
    return aClick.apply(this, arguments);
  };
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[download]') : null;
    if (a && handleDownload(a)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);

  /* ---------- 6. share sheet ---------- */
  def(navigator, 'canShare', function (d) { return !!d; });
  def(navigator, 'share', function (d) {
    d = d || {};
    var files = d.files && d.files.length ? Array.prototype.slice.call(d.files) : [];
    return Promise.all(files.map(function (f, i) { return saveBlob(f, f.name || ('file-' + (i + 1))); }))
      .then(function (uris) {
        var o = {};
        if (d.title) o.title = d.title;
        if (d.text) o.text = d.text;
        if (d.url) o.url = d.url;
        if (uris.length) o.files = uris;
        o.dialogTitle = d.title || "Dr. Norrie's";
        return plugin('Share').share(o);
      }).then(function () {}, function (e) {
        var m = (e && e.message) || '';
        var err = new Error(m || 'Share canceled');
        err.name = /cancel/i.test(m) ? 'AbortError' : 'NotAllowedError';
        throw err;
      });
  });

  /* ---------- 7. camera and photo library ---------- */
  function photoToFile(webPath, format, i) {
    return realFetch(webPath).then(function (r) { return r.blob(); }).then(function (b) {
      var ext = (format || 'jpeg').toLowerCase();
      var type = b.type && b.type !== 'application/octet-stream' ? b.type : 'image/' + (ext === 'jpg' ? 'jpeg' : ext);
      return new File([b], 'photo-' + Date.now() + (i ? '-' + i : '') + '.' + (ext === 'jpeg' ? 'jpg' : ext), { type: type, lastModified: Date.now() });
    });
  }
  function deliver(input, files) {
    if (!files.length) return;
    try {
      var dt = new DataTransfer();
      files.forEach(function (f) { dt.items.add(f); });
      input.files = dt.files;
    } catch (e) { console.warn('could not attach photo', e); return; }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  var busy = false;
  document.addEventListener('click', function (ev) {
    var el = ev.target;
    if (!el || el.tagName !== 'INPUT' || el.type !== 'file') return;
    var accept = (el.getAttribute('accept') || '').toLowerCase();
    if (accept.indexOf('image') < 0) return;           /* .json backups etc: native document picker */
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (busy) return; busy = true;
    var Cam = plugin('Camera');
    var job;
    if (el.hasAttribute('capture')) {
      job = Cam.getPhoto({ source: 'CAMERA', resultType: 'uri', quality: 90, correctOrientation: true,
                           saveToGallery: false })
        .then(function (p) { return photoToFile(p.webPath, p.format, 0).then(function (f) { return [f]; }); });
    } else if (el.multiple) {
      job = Cam.pickImages({ quality: 90, correctOrientation: true, limit: 0 })
        .then(function (r) { return Promise.all((r.photos || []).map(function (p, i) { return photoToFile(p.webPath, p.format, i); })); });
    } else {
      job = Cam.getPhoto({ source: 'PROMPT', resultType: 'uri', quality: 90, correctOrientation: true,
                           saveToGallery: false, promptLabelHeader: 'Photo',
                           promptLabelPhoto: 'Choose from library', promptLabelPicture: 'Take a photo' })
        .then(function (p) { return photoToFile(p.webPath, p.format, 0).then(function (f) { return [f]; }); });
    }
    job.then(function (files) { deliver(el, files); }, function (e) {
      var m = (e && e.message) || '';
      if (!/cancel/i.test(m)) console.warn('camera', m);
    }).then(function () { busy = false; });
  }, true);

  /* ---------- 8. compass / clinometer sensors ----------
     WebKit delivers deviceorientation (with webkitCompassHeading) and
     devicemotion inside the app; the app grants the web permission natively.
     Make sure requestPermission always exists and resolves for the pages.   */
  ['DeviceOrientationEvent', 'DeviceMotionEvent'].forEach(function (n) {
    var E = window[n];
    if (E && typeof E.requestPermission !== 'function') {
      def(E, 'requestPermission', function () { return Promise.resolve('granted'); });
    }
  });

  /* ---------- 9. identifications: Firebase Analytics + App Store rating (v1.1) ----------
     Counted here, at the network layer, when /api/vision answers with a usable
     reading, so it works with any bundled version of the pages. The web pages
     (vision.js) see window.__norrieNative and leave the counting to this layer.
       first_identification  once per install (ad conversion)
       identification        every new photo set (re-asks with test answers on
                             the same photographs are not counted again)
     After the 2nd identification, at most once every 120 days, iOS is asked to
     show its rating sheet (iOS itself also caps it at 3 times a year).
     Without GoogleService-Info.plist the Firebase plugin does not configure
     itself and every call below is caught: nothing breaks.                  */
  var RATE_GAP = 120 * 864e5, lastSig = null;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function logEvent(name, params) {
    try {
      var clean = {};
      if (params) for (var k in params) {
        var v = params[k];
        if (typeof v === 'number' || typeof v === 'string') clean[k] = typeof v === 'string' ? v.slice(0, 100) : v;
      }
      clean.platform = 'ios';
      return plugin('FirebaseAnalytics').logEvent({ name: name, params: clean }).catch(function () {});
    } catch (e) {}
  }
  function photoSig(body) {
    var j = typeof body === 'string' ? JSON.parse(body) : body;
    var d = (j && j.images && j.images[0] && j.images[0].data) || (j && j.image) || '';
    var n = (j && j.images && j.images.length) || 1;
    return d ? n + ':' + d.length + ':' + d.slice(d.length >> 1, (d.length >> 1) + 48) : null;
  }
  function visionAnswered(body, status, data) {
    if (status !== 200 || !data) return;
    var j = JSON.parse(data), d = j && j.result;
    if (!d || d.usable === false) return;
    if (!(d.plain_name || (d.candidates && d.candidates.length))) return;
    var sig = photoSig(body);
    if (sig && sig === lastSig) return;          /* same photographs, answers added: same identification */
    lastSig = sig;
    var n = (parseInt(lsGet('norrie.ev.ids'), 10) || 0) + 1;
    lsSet('norrie.ev.ids', n);
    if (!lsGet('norrie.ev.first')) {
      lsSet('norrie.ev.first', Date.now());
      logEvent('first_identification', { confidence: d.confidence_word || '' });
    }
    logEvent('identification', { count: n, confidence: d.confidence_word || '' });
    maybeAskRating(n);
  }
  function maybeAskRating(n) {
    if (n < 2) return;
    var last = parseInt(lsGet('norrie.rate.last'), 10) || 0;
    if (Date.now() - last < RATE_GAP) return;
    lsSet('norrie.rate.last', Date.now());
    /* let the answer appear first, then the system sheet */
    setTimeout(function () {
      try { plugin('InAppReview').requestReview().catch(function () {}); } catch (e) {}
    }, 4000);
  }
  /* the page-side hook: any page may log its own event; on iOS it goes to Firebase */
  window.drnorrieEvent = function (name, params) {
    if (!name || !/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(name)) return;
    if (name === 'identification' || name === 'first_identification') return; /* counted above */
    logEvent(name, params);
  };
})();
