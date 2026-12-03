/* KEEP — the records, and not losing them.

   There are no accounts in this app, and there never will be. That means the
   field notes live on the device, and a browser is entitled to throw away a
   site's data when it wants the space back. iOS clears data from sites not
   visited for a week unless they have been added to the home screen. Android
   evicts under pressure. Neither asks first.

   A season of stations is not something to leave to that. So:

     1. ASK FOR PERSISTENT STORAGE, on every page, every load. Once granted the
        browser will not evict the data on its own. It costs nothing and it is
        the single most important line in this file.

     2. ONE FILE HOLDS EVERYTHING. Every record the app keeps goes into a single
        readable JSON file that can live in Files, iCloud, Drive, an email to
        yourself, or a memory stick. That file IS the account.

     3. RESTORE MERGES BY DEFAULT. Reading a backup onto a device that already
        has records must not throw the newer ones away. Entries are matched on
        their own identifiers and the union is kept.

   The tile and elevation caches are deliberately NOT backed up. They can be
   downloaded again; a station cannot. */
(function () {
  'use strict';

  /* every key the app writes. Anything beginning "norrie" is ours, but the
     list is explicit so a stray key from somewhere else is never swept in */
  var KEYS = [
    'norrie.journal', 'norrie.lastId', 'norrie.recent', 'norrie.ctx',
    'norrie_planes', 'norrie_struct_in', 'norrie_lines',
    'norrie.labbook', 'norrie.section', 'norrie.spectrum', 'norrie.minerals',
    'norrie.map', 'norrie.mapbase', 'norrie.mapdraw', 'norrie.maplayers',
    'norrie_decl', 'norrie_brg', 'norrie_units', 'norrie_lang',
    'norrie_lang_set', 'norrie_lang_nudge', 'norrie.dismissed',
    'norrie_rad_cal', 'norrie_rad_base', 'norrie.iid'
  ];
  /* things that are records rather than settings — these get merged, not
     replaced, and they are what the counts are about */
  var RECORDS = {
    'norrie.journal': 'id',
    'norrie_planes': 'when',
    'norrie_lines': 'when',
    'norrie.labbook': 'id',
    'norrie.section': 'id'
  };
  var LAST_BACKUP = 'norrie.lastbackup';

  function readJSON(k) {
    try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); }
    catch (e) { return null; }
  }
  function allKeys() {
    /* the explicit list, plus anything else this origin holds that starts with
       "norrie" — so a key added later is never quietly left out of a backup */
    var out = KEYS.slice();
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('norrie') === 0 && out.indexOf(k) < 0 && k !== LAST_BACKUP)
          out.push(k);
      }
    } catch (e) {}
    return out;
  }

  /* ---- 1. do not let the browser throw it away ---------------------------- */
  var persistState = { asked: false, granted: null };
  function persist() {
    if (!navigator.storage || !navigator.storage.persist)
      return Promise.resolve({ supported: false, granted: false });
    return navigator.storage.persisted()
      .then(function (already) {
        if (already) return true;
        return navigator.storage.persist();
      })
      .then(function (ok) {
        persistState.asked = true; persistState.granted = !!ok;
        return { supported: true, granted: !!ok };
      })
      .catch(function () { return { supported: true, granted: false }; });
  }

  function estimate() {
    if (!navigator.storage || !navigator.storage.estimate)
      return Promise.resolve(null);
    return navigator.storage.estimate().then(function (e) {
      return { usage: e.usage || 0, quota: e.quota || 0 };
    }).catch(function () { return null; });
  }

  /* how much of it is actually the records, measured rather than guessed */
  function recordBytes() {
    var n = 0;
    allKeys().forEach(function (k) {
      var v = null;
      try { v = localStorage.getItem(k); } catch (e) {}
      if (v) n += k.length + v.length;
    });
    return n * 2;                       /* UTF-16 code units in storage */
  }

  function counts() {
    var c = { stations: 0, planes: 0, lines: 0, sections: 0, labEntries: 0, anchors: 0, track: 0 };
    var j = readJSON('norrie.journal'); if (Array.isArray(j)) c.stations = j.length;
    var p = readJSON('norrie_planes'); if (Array.isArray(p)) c.planes = p.length;
    var l = readJSON('norrie_lines'); if (Array.isArray(l)) c.lines = l.length;
    var s = readJSON('norrie.section'); if (Array.isArray(s)) c.sections = s.length;
    var b = readJSON('norrie.labbook'); if (Array.isArray(b)) c.labEntries = b.length;
    try {
      if (window.NMARK) {
        var a = NMARK.anchors && NMARK.anchors(); if (a) c.anchors = a.length;
        var t = NMARK.track && NMARK.track(); if (t) c.track = t.length;
      }
    } catch (e) {}
    c.total = c.stations + c.planes + c.lines + c.sections + c.labEntries;
    return c;
  }

  /* ---- 2. one file holds everything -------------------------------------- */
  function build(nowISO) {
    var data = {};
    allKeys().forEach(function (k) {
      var v = null;
      try { v = localStorage.getItem(k); } catch (e) {}
      if (v != null) data[k] = v;
    });
    return {
      app: 'Dr Norrie field records',
      site: 'drnorrie.org',
      format: 1,
      written: nowISO,
      counts: counts(),
      keys: Object.keys(data).length,
      data: data
    };
  }
  function backup(nowISO) {
    var doc = build(nowISO || new Date().toISOString());
    var text = JSON.stringify(doc, null, 1);
    var stamp = doc.written.slice(0, 10);
    return { doc: doc, text: text, filename: 'norrie-records-' + stamp + '.json',
             bytes: text.length };
  }
  function markBackedUp(nowISO) {
    try { localStorage.setItem(LAST_BACKUP, nowISO || new Date().toISOString()); } catch (e) {}
  }
  function lastBackup() {
    try { return localStorage.getItem(LAST_BACKUP); } catch (e) { return null; }
  }

  /* ---- 3. reading one back, without losing what is already here ----------- */
  function inspect(text) {
    var doc;
    try { doc = JSON.parse(text); } catch (e) { return { ok: false, why: 'that file is not readable' }; }
    if (!doc || typeof doc !== 'object' || !doc.data || typeof doc.data !== 'object')
      return { ok: false, why: 'that file is not a records file from this app' };
    if (doc.site && doc.site !== 'drnorrie.org')
      return { ok: false, why: 'that file came from a different app' };
    return { ok: true, doc: doc, written: doc.written || null,
             counts: doc.counts || null, keys: Object.keys(doc.data).length };
  }
  /* merge two arrays of records on a key, keeping every distinct one */
  function mergeArrays(mine, theirs, idField) {
    if (!Array.isArray(mine)) return Array.isArray(theirs) ? theirs : null;
    if (!Array.isArray(theirs)) return mine;
    var seen = {}, out = [];
    var keyOf = function (e) {
      if (e && e[idField] != null) return String(e[idField]);
      return JSON.stringify(e);        /* no identifier: fall back to the whole thing */
    };
    mine.concat(theirs).forEach(function (e) {
      var k = keyOf(e);
      if (seen[k]) return;
      seen[k] = 1; out.push(e);
    });
    return out;
  }
  function restore(text, mode) {
    var got = inspect(text);
    if (!got.ok) return got;
    var doc = got.doc, replace = (mode === 'replace');
    var report = { ok: true, restored: 0, merged: 0, replaced: 0, added: 0, before: counts() };
    Object.keys(doc.data).forEach(function (k) {
      var incoming = doc.data[k];
      if (!replace && RECORDS[k]) {
        var mine = readJSON(k), theirs = null;
        try { theirs = JSON.parse(incoming); } catch (e) { theirs = null; }
        var merged = mergeArrays(mine, theirs, RECORDS[k]);
        if (merged) {
          try { localStorage.setItem(k, JSON.stringify(merged)); report.merged++; } catch (e) {}
          return;
        }
      }
      var had = null;
      try { had = localStorage.getItem(k); } catch (e) {}
      try { localStorage.setItem(k, incoming); } catch (e) { return; }
      if (had == null) report.added++; else report.replaced++;
    });
    report.restored = report.merged + report.replaced + report.added;
    report.after = counts();
    return report;
  }

  /* ---- how safe are the records right now? -------------------------------- */
  function status() {
    return Promise.all([
      (navigator.storage && navigator.storage.persisted)
        ? navigator.storage.persisted().catch(function () { return false; })
        : Promise.resolve(null),
      estimate()
    ]).then(function (r) {
      var persisted = r[0], est = r[1];
      var c = counts(), last = lastBackup();
      var days = null;
      if (last) {
        var t = Date.parse(last);
        if (isFinite(t)) days = (Date.now() - t) / 86400000;
      }
      return {
        persisted: persisted,
        supported: !!(navigator.storage && navigator.storage.persist),
        usage: est ? est.usage : null,
        quota: est ? est.quota : null,
        recordBytes: recordBytes(),
        counts: c,
        lastBackup: last,
        daysSinceBackup: days,
        /* the judgement, so no page has to work it out for itself */
        atRisk: (persisted === false) || (c.total > 0 && last == null) ||
                (days != null && days > 30 && c.total > 0)
      };
    });
  }
  /* The word at the top of the panel is the one people read. It must never
     say SAFE while a line underneath says the browser may delete everything -
     which is what it did when the device was simply empty. */
  var HOMESCREEN = ' Add this app to the home screen and the browser will agree to keep it ' +
    '— on both iPhone and Android that is what actually grants it.';
  function risk(s) {
    if (!s) return null;
    /* nothing recorded is EMPTY, not safe */
    if (s.counts.total === 0)
      return { level: 'empty', head: 'NOTHING RECORDED YET',
        what: 'There is nothing to lose here yet.' +
          (s.persisted === false ? ' When there is,' + HOMESCREEN : '') };
    if (s.persisted === false && !s.lastBackup)
      return { level: 'high', head: 'NOT SAFE',
        what: 'The browser is free to delete these records, and there is no backup anywhere.' +
          HOMESCREEN };
    if (s.persisted === false)
      return { level: 'medium', head: 'AT RISK ON THIS DEVICE',
        what: 'The browser is free to delete the copy on this phone, so the backup file is the ' +
          'only copy that survives.' + HOMESCREEN };
    if (!s.lastBackup)
      return { level: 'medium', head: 'ONE COPY ONLY',
        what: 'The browser has agreed to keep these, but they exist on this device alone. ' +
          'One dropped phone and they are gone.' };
    if (s.daysSinceBackup != null && s.daysSinceBackup > 30)
      return { level: 'low', head: 'BACK IT UP AGAIN',
        what: 'The last backup is ' + Math.round(s.daysSinceBackup) + ' days old, so anything ' +
          'recorded since then exists on this device only.' };
    return { level: 'none', head: 'KEPT, AND BACKED UP',
      what: 'The browser has agreed to keep these, and there is a backup off the device.' };
  }

  function human(bytes) {
    if (bytes == null) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  /* ---- ask for persistence the moment any page loads ---------------------- */
  persist();

  window.NKEEP = {
    persist: persist, status: status, risk: risk, counts: counts,
    backup: backup, inspect: inspect, restore: restore, mergeArrays: mergeArrays,
    markBackedUp: markBackedUp, lastBackup: lastBackup,
    recordBytes: recordBytes, human: human, keys: allKeys,
    RECORDS: RECORDS
  };
})();

/* ---------------------------------------------------------------------------
   THE PANEL
   One implementation, mounted wherever it is wanted, so the journal and the
   hub cannot drift apart on the one subject that must not be got wrong.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';
  var K = window.NKEEP;
  if (!K) return;

  var COL = { high: '#E4553A', medium: '#E58B4E', low: '#D9B65A',
              none: '#5CAA86', empty: '#69736E' };
  var TINT = { high: '228,85,58', medium: '229,139,78', low: '217,182,90',
               none: '92,170,134', empty: '105,115,110' };

  function row(l, v, colour) {
    return '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:9px;' +
      'padding:5px 0;border-bottom:1px solid #2A3438"><span style="font-size:12.5px;color:#69736E">' +
      l + '</span><span style="font-family:ui-monospace,monospace;font-size:13px;text-align:right' +
      (colour ? ';color:' + colour : '') + '">' + v + '</span></div>';
  }

  function paint(el) {
    K.status().then(function (s) {
      var r = K.risk(s), c = s.counts;
      var when = s.lastBackup ? s.lastBackup.slice(0, 16).replace('T', ' ') + ' UTC' : 'never';
      var head = r.head || 'YOUR RECORDS';
      el.innerHTML =
        '<div style="font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.14em;' +
        'text-transform:uppercase;color:#69736E;margin-bottom:8px">Your records</div>' +
        '<div style="padding:11px;border-radius:9px;margin-bottom:11px;border:1px solid ' +
        COL[r.level] + ';background:rgba(' + TINT[r.level] + ',.11)">' +
        '<div style="font-family:Bahnschrift,sans-serif;font-size:15px;color:' + COL[r.level] +
        '">' + head + '</div>' +
        '<div style="font-size:13px;color:#98A29C;margin-top:4px">' + r.what + '</div></div>' +
        row('stations', c.stations) +
        row('planes measured', c.planes) +
        (c.lines ? row('lineations', c.lines) : '') +
        (c.sections ? row('logged sections', c.sections) : '') +
        (c.labEntries ? row('lab entries', c.labEntries) : '') +
        (c.anchors ? row('anchors', c.anchors) : '') +
        (c.track ? row('traverse points', c.track) : '') +
        row('size of the records', K.human(s.recordBytes)) +
        row('kept safe from the browser',
          s.persisted === true ? 'yes' : s.persisted === false ? 'NO' : 'unknown',
          s.persisted === true ? '#5CAA86' : s.persisted === false ? '#E4553A' : '#98A29C') +
        row('last backup', when, s.lastBackup ? '' : '#E58B4E') +
        (s.quota ? row('space this device allows', K.human(s.quota)) : '') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px">' +
        '<button id="nkBack" style="border:0;border-radius:10px;padding:11px;background:#5CAA86;' +
        'color:#08120D;font-family:Bahnschrift,sans-serif;font-size:14px;cursor:pointer">' +
        'Save a backup</button>' +
        '<button id="nkRest" style="border:1px solid #2A3438;border-radius:10px;padding:11px;' +
        'background:transparent;color:#ECE9DE;font-family:Bahnschrift,sans-serif;font-size:14px;' +
        'cursor:pointer">Read one back</button></div>' +
        '<input type="file" id="nkFile" accept=".json,application/json" style="display:none">' +
        '<div id="nkMsg"></div>' +
        '<p style="font-size:12px;color:#69736E;line-height:1.55;margin:9px 0 0">' +
        '<b style="color:#98A29C">There is no account, and there never will be</b> - nothing here is ' +
        'sent anywhere and nobody else can read it. The price of that is that the backup file IS the ' +
        'account. Put it somewhere that is not this phone: email it to yourself, or drop it in Files, ' +
        'iCloud or Drive. Reading it back on a new phone brings everything with it.</p>' +
        '<p style="font-size:12px;color:#69736E;line-height:1.55;margin:7px 0 0">' +
        'Map tiles and elevation are not in the backup. <b style="color:#98A29C">They can be ' +
        'downloaded again; a station cannot.</b></p>';

      el.querySelector('#nkBack').onclick = function () { doBackup(el); };
      el.querySelector('#nkRest').onclick = function () { el.querySelector('#nkFile').click(); };
      el.querySelector('#nkFile').onchange = function (e) {
        var f = e.target.files && e.target.files[0];
        if (f) doRestore(el, f);
        e.target.value = '';
      };
    });
  }

  function msg(el, html, colour) {
    var m = el.querySelector('#nkMsg');
    if (m) m.innerHTML = '<div style="margin-top:9px;padding:10px;border-radius:8px;' +
      'background:#1E272B;border:1px solid ' + (colour || '#2A3438') + ';font-size:13px;' +
      'color:#98A29C;line-height:1.55">' + html + '</div>';
  }

  function doBackup(el) {
    var b = K.backup();
    if (!b.doc.counts.total) {
      msg(el, 'There is nothing recorded yet, so there is nothing to back up.', '#E58B4E');
      return;
    }
    var blob = new Blob([b.text], { type: 'application/json' });
    var file = null;
    try { file = new File([blob], b.filename, { type: 'application/json' }); } catch (e) {}
    var done = function () {
      K.markBackedUp(b.doc.written);
      msg(el, '<b style="color:#ECE9DE">' + b.doc.counts.total + ' records saved</b> as ' +
        b.filename + ' - ' + K.human(b.bytes) + '. <b style="color:#ECE9DE">Now move it off this ' +
        'phone.</b> A backup sitting beside the thing it protects protects nothing.', '#5CAA86');
      setTimeout(function () { paint(el); }, 1800);
    };
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Field records' })
        .then(done).catch(function () { done(); });
      return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = b.filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    done();
  }

  function doRestore(el, f) {
    var rd = new FileReader();
    rd.onload = function () {
      var raw = String(rd.result);
      var got = K.inspect(raw);
      if (!got.ok) { msg(el, got.why + '.', '#E4553A'); return; }
      var mine = K.counts();
      var theirs = got.counts || {};
      msg(el,
        '<b style="color:#ECE9DE">That file holds ' +
        (theirs.total != null ? theirs.total : 'an unknown number of') + ' records</b>, written ' +
        (got.written ? got.written.slice(0, 16).replace('T', ' ') : 'at an unknown time') +
        '. This device has ' + mine.total + '.' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px">' +
        '<button id="nkMerge" style="border:0;border-radius:9px;padding:10px;background:#5CAA86;' +
        'color:#08120D;font-family:Bahnschrift,sans-serif;font-size:13.5px;cursor:pointer">' +
        'Add them to what is here</button>' +
        '<button id="nkRepl" style="border:1px solid #E4553A;border-radius:9px;padding:10px;' +
        'background:transparent;color:#E4553A;font-family:Bahnschrift,sans-serif;font-size:13.5px;' +
        'cursor:pointer">Replace everything</button></div>' +
        '<p style="font-size:12px;color:#69736E;margin:8px 0 0">Adding keeps both sets and drops ' +
        'exact duplicates. Replacing throws away what is on this device - there is no undo.</p>',
        '#E58B4E');
      var run = function (mode) {
        var r = K.restore(raw, mode);
        if (!r.ok) { msg(el, r.why + '.', '#E4553A'); return; }
        msg(el, '<b style="color:#ECE9DE">Done.</b> ' + r.before.total + ' records before, ' +
          r.after.total + ' now. Reload any page you had open so it reads the new records.',
          '#5CAA86');
        setTimeout(function () { paint(el); }, 2200);
      };
      var m = el.querySelector('#nkMerge'), p = el.querySelector('#nkRepl');
      if (m) m.onclick = function () { run('merge'); };
      if (p) p.onclick = function () {
        p.textContent = 'Press again to confirm';
        p.onclick = function () { run('replace'); };
      };
    };
    rd.readAsText(f);
  }

  K.mount = function (sel) {
    var el = (typeof sel === 'string') ? document.querySelector(sel) : sel;
    if (!el) return null;
    paint(el);
    return el;
  };
  K.repaint = paint;
})();
