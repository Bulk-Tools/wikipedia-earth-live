'use strict';
/* Wikipedia Multiverse — Phase 0+1 mode manager.
   Pulse / Watch / Play / Sleep: only one mode runs heavy graphics + sound.
   Also: recent-edit preload (no zero counters), surge radar, clickable
   globe ripples, deep links. Original code. */
(function () {
  var mode = 'pulse';
  var surges = new Map(); // titleLower -> {title, langs:Set, wiki, count, last}
  var PRELOAD_LANGS = ['en', 'de', 'fr', 'es', 'ja', 'ar'];

  function setMode(next, push) {
    mode = next;
    document.body.dataset.mode = next;
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mode === next);
    });
    var veil = document.getElementById('sleepVeil');
    if (next === 'sleep') {
      veil.classList.add('open');
      tickClock();
      if (typeof globeVisible !== 'undefined') globeVisible = false; // stop RAF burn
    } else {
      veil.classList.remove('open');
      if (typeof globeVisible !== 'undefined') globeVisible = true;
      if (typeof startGlobe === 'function') startGlobe();
    }
    if (next === 'pulse') nav('home', push);
    else if (next === 'watch') nav('live', push);
    else if (next === 'play') {
      nav('home', push);
      setTimeout(function () {
        var d = document.getElementById('dailyJourney');
        if (d) d.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('🎮 Play: finish today\u2019s Daily 3 journey');
      }, 350);
    }
    try { localStorage.setItem('wm:mode', next); } catch (e) {}
  }
  function tickClock() {
    var el = document.getElementById('sleepClock');
    if (el) el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  /* Surge radar: same title edited in 3+ editions within 10 minutes. */
  function onEdit(e) {
    if (e.bot || e.ns !== 0 || (e.type !== 'edit' && e.type !== 'new')) return;
    var key = e.title.toLowerCase();
    var now = Date.now();
    var s = surges.get(key);
    if (!s) { s = { title: e.title, langs: new Set(), wiki: e.wiki, count: 0, last: now }; surges.set(key, s); }
    s.langs.add(e.wiki); s.count++; s.last = now; s.wiki = e.wiki;
    if (surges.size > 400) { // prune old
      surges.forEach(function (v, k) { if (now - v.last > 600000) surges.delete(k); });
    }
    if (s.langs.size >= 3) renderSurges();
  }
  function renderSurges() {
    var box = document.getElementById('surgeList');
    if (!box) return;
    var now = Date.now();
    var hot = [...surges.values()]
      .filter(function (s) { return s.langs.size >= 3 && now - s.last < 600000; })
      .sort(function (a, b) { return b.langs.size - a.langs.size || b.count - a.count; })
      .slice(0, 6);
    if (!hot.length) return;
    box.innerHTML = hot.map(function (s) {
      var names = [...s.langs].map(function (w) { return language(w).name; }).join(' · ');
      return '<button class="surgeItem" data-surge="' + esc(s.wiki) + '|' + esc(s.title) + '">' +
        '<span class="surgeBadge">⚡ ' + s.langs.size + ' languages</span>' +
        '<span style="min-width:0"><b>' + esc(s.title) + '</b>' +
        '<span class="meta" style="display:block">' + esc(names) + ' · ' + s.count + ' edits</span></span></button>';
    }).join('');
  }

  /* Clickable ripples: nearest live ring to the tap opens its article. */
  function globeTap(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var cx = w / 2, cy = h / 2, r = Math.min(w, h) * .46 * S.zoom;
    var px = clientX - rect.left, py = clientY - rect.top;
    var now = performance.now(), best = null, bestD = 56;
    for (var i = 0; i < S.ripples.length; i++) {
      var p = S.ripples[i];
      if (!p || !p.at || now - p.at > RING_LIFE_MS) continue;
      var d = Math.hypot(cx + p.x * r - px, cy + p.y * r - py);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best && best.title) {
      toast('⚡ ' + best.title);
      openArticle(best.wiki, best.title);
    }
  }

  /* Preload: replay the last minutes of real edits so counters and the
     globe are alive in the first second, then the live stream takes over. */
  function preload() {
    PRELOAD_LANGS.forEach(function (lang) {
      var url = 'https://' + lang + '.wikipedia.org/w/api.php?origin=*&format=json' +
        '&action=query&list=recentchanges&rcnamespace=0&rclimit=25' +
        '&rcprop=title|timestamp|user|comment|sizes|ids|flags&rctype=edit|new';
      fetch(url).then(function (r) { return r.json(); }).then(function (d) {
        var rows = (d.query && d.query.recentchanges) || [];
        rows.reverse().forEach(function (rc) {
          enqueue({
            wiki: lang + 'wiki', title: rc.title, user: rc.user,
            comment: rc.comment || '', type: rc.type || 'edit',
            timestamp: Math.floor(Date.parse(rc.timestamp) / 1000),
            bot: 'bot' in rc, minor: 'minor' in rc, namespace: 0,
            length: { old: rc.oldlen, new: rc.newlen },
            revision: { new: rc.revid }, id: rc.revid
          });
        });
      }).catch(function () { /* live stream still covers us */ });
    });
  }

  var inited=false;
  function init() {
    if(inited)return; inited=true;
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });
    document.getElementById('sleepExit').addEventListener('click', function () { setMode('pulse'); });
    document.getElementById('sleepSound').addEventListener('click', function () {
      S.ambient = 'rain';
      var sel = document.getElementById('ambientSel'); if (sel) sel.value = 'rain';
      setSound(true); ambient(); savePrefs();
      toast('🌧 Rain + soft piano on');
    });
    document.addEventListener('click', function (e) {
      var s = e.target.closest('[data-surge]');
      if (s) { var p = s.dataset.surge.split('|'); openArticle(p[0], p.slice(1).join('|')); }
    });
    setInterval(tickClock, 30000);
    setInterval(renderSurges, 20000);
    preload();
    // Deep link: ?article=Earth&lang=enwiki
    var q = new URLSearchParams(location.search);
    if (q.get('article')) openArticle(q.get('lang') || 'enwiki', q.get('article'));
    else if (!location.hash) nav('home', false); // globe-first first screen
  }

  window.WMModes = { init: init, setMode: setMode, onEdit: onEdit, globeTap: globeTap,
                     get mode() { return mode; } };
  init(); // scripts load at body end: DOM + app globals are ready
})();
