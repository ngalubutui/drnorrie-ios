/* GUARD — the automatic hazard watch.

   Rules this file exists to obey:

     AUTOMATIC. It runs on every page, with no button and nothing to switch on.
     A warning you have to go and ask for is not a warning.

     ACCURATE. It warns only on what the geological map actually says is under
     your feet, and only on lithologies where the hazard is real enough to
     change what a person does outdoors. Ordinary granite is mildly radioactive
     and is under half of Europe; alarming on it would teach everybody to ignore
     the alarm, which is how a safety system kills somebody.

     NO FALSE RESPONSE, IN EITHER DIRECTION.
       - No false ALARM: two consistent position fixes are required before
         anything sounds, one unit is announced once and not again, and a fix
         wandering across a boundary does not chatter.
       - No false REASSURANCE, which is the more dangerous of the two. Silence
         from this file NEVER means safe. If the lookup failed, it says the
         check FAILED - it does not quietly say nothing and let that be read as
         all clear. Every page carries the standing statement that this reads a
         map and cannot see a drum, a spill, a shaft, or anything man put there.

   What it cannot do is not hidden anywhere. It is on the banner. */
(function () {
  'use strict';

  var CELL = 0.01;                      /* ~1 km, the cell the lookup is cached in */
  var MOVE_M = 120;                     /* how far you must move before it re-asks */
  var CONFIRM = 2;                      /* consistent fixes required before warning */
  var SEEN_KEY = 'norrie.guard.seen';   /* units already announced */
  var OFF_KEY = 'norrie.guard.off';

  /* ---- the hazards, and the evidence for each ----------------------------
     Only lithologies where the hazard changes what somebody does OUTDOORS in
     ordinary fieldwork. Anything milder is a note on the radiation page, not
     an alarm here. */
  var HAZARDS = [
    { id: 'uranium', level: 3, kind: 'radioactivity',
      re: /uranium|uranini|pitchblend|roll.?front|carnotit|autunit|torbernit/,
      title: 'URANIUM-BEARING GROUND',
      what: 'The mapped unit is uranium ore or an occurrence of it.',
      do: 'Keep the visit short. Bag and seal every sample rather than pocketing it. Do not breathe dust — that is the route in that matters. Wash before eating or drinking.' },
    { id: 'ultramafic', level: 3, kind: 'asbestos',
      re: /serpentin|peridotit|dunit|harzburgit|ultramafic|ophiolit/,
      title: 'ASBESTOS-BEARING GROUND IS LIKELY',
      what: 'Serpentinite and ultramafic rock commonly carry chrysotile, tremolite or actinolite in asbestiform habit.',
      do: 'Do NOT hammer it dry, and do not drive on dry tracks over it. Damp the rock before breaking. Every fibre you can see is a million you cannot, and there is no safe exposure.' },
    { id: 'tailings', level: 3, kind: 'metals and dust',
      re: /tailing|mine waste|waste rock|spoil|slag|smelter/,
      title: 'MINE WASTE',
      what: 'Tailings and smelter waste concentrate whatever the ore carried — commonly arsenic, lead, and often uranium or thorium.',
      do: 'The dust is the hazard more than the ground is. Stay upwind, keep off it when dry, and wash before eating. Old tailings dams also fail — do not walk the face or the toe.' },
    { id: 'pegmatite', level: 2, kind: 'radioactivity',
      re: /pegmatit/,
      title: 'PEGMATITE',
      what: 'Pegmatites concentrate uranium, thorium and rare earths in accessory minerals, sometimes strongly and very locally.',
      do: 'Individual crystals can be far hotter than the rock around them. Bag samples, and do not carry an interesting one home in a pocket.' },
    { id: 'alkaline', level: 2, kind: 'radioactivity',
      re: /carbonatit|alkaline complex|nephelin|syenit/,
      title: 'ALKALINE OR CARBONATITE COMPLEX',
      what: 'These are enriched in uranium, thorium and rare earths as a matter of course.',
      do: 'Treat as elevated until it is measured. Limit contact time and seal samples.' },
    { id: 'placer', level: 2, kind: 'radioactivity',
      re: /monazit|heavy.?mineral sand|mineral sand|placer/,
      title: 'HEAVY-MINERAL SAND',
      what: 'Monazite in beach and placer sands is thorium-bearing, and the heavy fraction concentrates it further.',
      do: 'Do not pan or concentrate it dry, and do not breathe the fines. Wash hands before eating.' },
    { id: 'phosphorite', level: 2, kind: 'radioactivity',
      re: /phosphorit|phosphate rock/,
      title: 'PHOSPHORITE',
      what: 'Phosphate rock is routinely uranium-enriched.',
      do: 'Elevated but rarely dramatic. Seal samples and wash before eating.' }
  ];

  function classify(lithText, unitName) {
    var t = String((lithText || '') + ' ' + (unitName || '')).toLowerCase();
    if (!t.trim()) return null;
    for (var i = 0; i < HAZARDS.length; i++) {
      if (HAZARDS[i].re.test(t)) return HAZARDS[i];
    }
    return null;                        /* NOT "safe" — only "nothing matched" */
  }

  function cellKey(lat, lon) {
    return Math.round(lat / CELL) + ':' + Math.round(lon / CELL);
  }
  function metresBetween(a, b, c, d) {
    var R = 6371008.8, p1 = a * Math.PI / 180, p2 = c * Math.PI / 180;
    var dp = (c - a) * Math.PI / 180, dl = (d - b) * Math.PI / 180;
    var h = Math.sin(dp / 2) * Math.sin(dp / 2) +
            Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function readSeen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function markSeen(unit) {
    var s = readSeen();
    s[unit] = Date.now();
    /* keep it small; a season of units is fine, a decade is not */
    var keys = Object.keys(s);
    if (keys.length > 200) {
      keys.sort(function (a, b) { return s[a] - s[b]; });
      for (var i = 0; i < keys.length - 200; i++) delete s[keys[i]];
    }
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function alreadyAnnounced(unit) {
    var s = readSeen();
    if (!s[unit]) return false;
    /* re-announce after a week, in case somebody has come back a season later */
    return (Date.now() - s[unit]) < 7 * 86400000;
  }

  /* ---- state ------------------------------------------------------------- */
  var state = {
    lastFix: null,          /* {lat,lon,t} */
    lastCheck: null,        /* {t, ok, unit, lith, hazard, cell} */
    pending: null,          /* the candidate awaiting confirmation */
    confirms: 0,
    failures: 0,
    watching: false,
    lookups: 0
  };
  var cache = {};           /* cell -> {unit,lith} or 'none' or 'fail' */
  var listeners = [];

  function emit(ev) { listeners.forEach(function (f) { try { f(ev); } catch (e) {} }); }

  function lookup(lat, lon) {
    var k = cellKey(lat, lon);
    if (cache[k] && cache[k] !== 'fail') return Promise.resolve(cache[k]);
    state.lookups++;
    return fetch('https://macrostrat.org/api/v2/geologic_units/map?lat=' +
        lat.toFixed(4) + '&lng=' + lon.toFixed(4))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var d = j && j.success && j.success.data && j.success.data[0];
        if (!d) { cache[k] = 'none'; return 'none'; }
        var got = { unit: d.name || d.strat_name || 'unnamed unit',
                    lith: ((d.lith || '') + ' ' + (d.descrip || '')).trim(), cell: k };
        cache[k] = got;
        return got;
      })
      .catch(function () { cache[k] = 'fail'; state.failures++; return 'fail'; });
  }

  /* the whole point: decide, with hysteresis, and never guess */
  function consider(lat, lon) {
    return lookup(lat, lon).then(function (got) {
      var now = Date.now();
      if (got === 'fail') {
        state.lastCheck = { t: now, ok: false, why: 'the map could not be reached' };
        emit({ type: 'failed', at: now });
        return null;
      }
      if (got === 'none') {
        state.lastCheck = { t: now, ok: true, unit: null, hazard: null };
        state.pending = null; state.confirms = 0;
        emit({ type: 'nothing-mapped', at: now });
        return null;
      }
      var hz = classify(got.lith, got.unit);
      state.lastCheck = { t: now, ok: true, unit: got.unit, lith: got.lith,
                          hazard: hz ? hz.id : null, cell: got.cell };
      if (!hz) {
        state.pending = null; state.confirms = 0;
        emit({ type: 'no-hazard-mapped', at: now, unit: got.unit });
        return null;
      }
      /* TWO consistent fixes before anything sounds. A single fix that has
         wandered across a boundary must not raise an alarm. */
      if (state.pending && state.pending.unit === got.unit) state.confirms++;
      else { state.pending = { unit: got.unit, hazard: hz, lith: got.lith }; state.confirms = 1; }
      if (state.confirms < CONFIRM) {
        emit({ type: 'confirming', at: now, unit: got.unit, confirms: state.confirms });
        return null;
      }
      if (alreadyAnnounced(got.unit)) {
        emit({ type: 'already-known', at: now, unit: got.unit, hazard: hz });
        return null;
      }
      markSeen(got.unit);
      var ev = { type: 'hazard', at: now, unit: got.unit, lith: got.lith, hazard: hz };
      emit(ev);
      show(ev);
      return ev;
    });
  }

  /* ---- the watch --------------------------------------------------------- */
  function start() {
    if (state.watching) return false;
    if (localStorage.getItem(OFF_KEY) === '1') return false;
    if (!navigator.geolocation || !navigator.geolocation.watchPosition) return false;
    state.watching = true;
    try {
      navigator.geolocation.watchPosition(function (g) {
        var la = g.coords.latitude, lo = g.coords.longitude;
        var acc = g.coords.accuracy;
        /* a fix worse than a couple of hundred metres cannot tell you which
           mapped unit you are on, so it is not used at all */
        if (acc != null && acc > 250) return;
        if (state.lastFix &&
            metresBetween(state.lastFix.lat, state.lastFix.lon, la, lo) < MOVE_M &&
            state.lastCheck) return;
        state.lastFix = { lat: la, lon: lo, t: Date.now(), acc: acc };
        consider(la, lo);
      }, function () {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 90000 });
    } catch (e) { state.watching = false; return false; }
    return true;
  }

  /* ---- saying it --------------------------------------------------------- */
  function show(ev) {
    var hz = ev.hazard;
    var host = document.createElement('div');
    host.setAttribute('data-nguard', '1');
    host.style.cssText =
      'position:fixed;left:10px;right:10px;bottom:14px;z-index:99999;' +
      'background:#151B1E;border:2px solid ' + (hz.level >= 3 ? '#E4553A' : '#E58B4E') + ';' +
      'border-radius:12px;padding:14px;box-shadow:0 8px 34px rgba(0,0,0,.6);' +
      'font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto';
    host.innerHTML =
      '<div style="font-family:Bahnschrift,sans-serif;font-size:17px;color:' +
      (hz.level >= 3 ? '#E4553A' : '#E58B4E') + '">' + hz.title + '</div>' +
      '<div style="font-size:13.5px;color:#98A29C;margin-top:5px;line-height:1.55">' +
      hz.what + ' Mapped here as <b style="color:#ECE9DE">' + ev.unit + '</b>.</div>' +
      '<div style="font-size:14px;color:#ECE9DE;margin-top:8px;line-height:1.55">' +
      hz.do + '</div>' +
      '<div style="font-size:11.5px;color:#69736E;margin-top:9px;line-height:1.5">' +
      'This reads a geological map, nothing more. <b style="color:#98A29C">It cannot see a drum, a ' +
      'spill, a shaft or anything anybody put there</b>, and no warning from it ever means the ' +
      'ground is clear.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px">' +
      '<button data-act="ok" style="border:0;border-radius:9px;padding:11px;background:#5CAA86;' +
      'color:#08120D;font-family:Bahnschrift,sans-serif;font-size:14px;cursor:pointer">' +
      'Understood</button>' +
      '<a href="/radiation/" style="text-decoration:none;border:1px solid #2A3438;border-radius:9px;' +
      'padding:11px;color:#ECE9DE;font-family:Bahnschrift,sans-serif;font-size:14px;' +
      'text-align:center">What to do about it</a></div>';
    document.body.appendChild(host);
    var btn = host.querySelector('[data-act="ok"]');
    if (btn) btn.onclick = function () { host.remove(); };
    if (navigator.vibrate) {
      try { navigator.vibrate(hz.level >= 3 ? [300, 120, 300, 120, 300] : [160, 90, 160]); }
      catch (e) {}
    }
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        var ctx = new C();
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.value = hz.level >= 3 ? 1500 : 1100;
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.36);
      }
    } catch (e) {}
  }

  /* ---- what it is honestly doing, for any page that wants to show it ------ */
  function status() {
    var c = state.lastCheck;
    return {
      watching: state.watching,
      enabled: localStorage.getItem(OFF_KEY) !== '1',
      lastFix: state.lastFix,
      lastCheck: c,
      lookups: state.lookups,
      failures: state.failures,
      /* the three states that must never be confused with one another */
      verdict: !state.watching ? 'not watching'
             : !c ? 'no position yet'
             : !c.ok ? 'CHECK FAILED — this is not an all-clear'
             : c.hazard ? 'hazard mapped here'
             : c.unit ? 'nothing hazardous in the mapped unit'
             : 'no unit mapped here'
    };
  }

  window.NGUARD = {
    start: start, status: status, classify: classify, consider: consider,
    hazards: HAZARDS, cellKey: cellKey, metresBetween: metresBetween,
    on: function (f) { listeners.push(f); },
    enable: function () { try { localStorage.removeItem(OFF_KEY); } catch (e) {} start(); },
    disable: function () {
      try { localStorage.setItem(OFF_KEY, '1'); } catch (e) {}
      state.watching = false;
    },
    _state: state
  };

  /* AUTOMATIC. No button, no page, no permission beyond the position the app
     already asks for. */
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start);
  else start();
})();
