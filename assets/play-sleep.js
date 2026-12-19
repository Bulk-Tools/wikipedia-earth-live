'use strict';
/* Wikipedia Multiverse — Phase 2 (Pulsekeeper lite) + Phase 3 (Nocturne).
   Play: tap live-edit blooms, sparks, combo, Daily 5, streak, relics, share.
   Sleep: live edits -> soft felt piano, procedural rain/ocean/fire/crickets
   mixer, timer with slow fade, black OLED veil, 100 endless mixes built only
   from licence-verified Commons stems (existing MUSIC library) + procedural
   layers. No invented stream URLs. No ads in Sleep, ever. Original code. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------- shared soft piano (felt, density-capped, limiter gain) ---------- */
  var AC = null, master = null, verb = null;
  function ctx() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C({ latencyHint: 'playback' });
    var comp = AC.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.4;
    master = AC.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(AC.destination);
    // generated hall impulse (no external file)
    var len = Math.floor(AC.sampleRate * 2.4), ir = AC.createBuffer(2, len, AC.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb = AC.createConvolver(); verb.buffer = ir;
    var wet = AC.createGain(); wet.gain.value = 0.35; verb.connect(wet); wet.connect(master);
    return AC;
  }
  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // major pentatonic, clash-safe
  function pianoNote(semi, vel, when) {
    if (!ctx()) return;
    var t = when || AC.currentTime;
    var f = 261.63 * Math.pow(2, semi / 12);
    var g = AC.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1650; // felt
    [[1, 1], [2, 0.32], [3, 0.1]].forEach(function (p) {
      var o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = f * p[0];
      o.detune.value = (Math.random() * 5 - 2.5);
      var og = AC.createGain(); og.gain.value = p[1];
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + 3.4);
    });
    lp.connect(g); g.connect(master); g.connect(verb);
  }
  function noteForEdit(e, vel) {
    var h = 0; for (var i = 0; i < e.title.length; i++) h = (h * 31 + e.title.charCodeAt(i)) >>> 0;
    var idx = h % SCALE.length;
    var big = Math.abs(e.delta || 0) > 2000;
    pianoNote(SCALE[idx] - (big ? 12 : 0), vel || 0.16);
    if (big) pianoNote(SCALE[idx] + 7 - 12, (vel || 0.16) * 0.7, AC.currentTime + 0.28);
  }

  /* ---------- Phase 2: Pulsekeeper lite ---------- */
  var pk = store('wm:pk') || { sparks: 0, relics: [], streak: 0, lastDay: '' };
  var day = store('wm:pkday') || {};
  if (day.date !== today()) day = { date: today(), taps: 0, golden: 0, langs: [], combo: 0, opened: 0 };
  var combo = 0, comboAt = 0, queue = [], titleLangs = {}, thumbCache = {};
  var GOALS = [
    ['taps', 10, '🌸 Tap 10 blooms'], ['golden', 1, '⭐ Catch a golden bloom'],
    ['langs', 3, '🗣 Blooms in 3 languages'], ['combo', 5, '🔥 Combo ×5'],
    ['opened', 1, '📖 Open 1 article']];
  function goalVal(k) { return k === 'langs' ? day.langs.length : (day[k] || 0); }
  function savePk() { store('wm:pk', pk); store('wm:pkday', day); }
  function level() { return 1 + Math.floor(Math.sqrt(pk.sparks / 60)); }

  function buildPlay() {
    var surge = $('surgeCard'); if (!surge || $('pkCard')) return;
    var card = document.createElement('div');
    card.className = 'card pkCard'; card.id = 'pkCard';
    card.innerHTML =
      '<div class="pkTop"><div><div class="eyebrow">🎮 Pulsekeeper</div>' +
      '<h2 class="h2" style="font-size:20px;margin:2px 0">Tap the blooms. Catch the world.</h2>' +
      '<p class="sub" style="margin:0">Every bloom is a real Wikipedia edit, right now. Golden = new page or many languages.</p></div>' +
      '<div class="pkStats"><span>✨ <b id="pkSparks">0</b></span><span>🌱 Lv <b id="pkLevel">1</b></span>' +
      '<span>🔥 <b id="pkCombo">×0</b></span><span>📅 <b id="pkStreak">0</b> day streak</span></div></div>' +
      '<div id="pkArena" aria-label="Pulsekeeper arena: tap glowing blooms from live edits">' +
      '<div id="pkFlash"></div></div>' +
      '<div class="pkGrid"><div><h3 style="margin:0 0 4px">🎯 Daily 5</h3><div id="pkGoals"></div></div>' +
      '<div><h3 style="margin:0 0 4px">🏺 Relic cards</h3><div class="pkRelics" id="pkRelics"></div>' +
      '<p style="margin-top:10px"><button class="btn" id="pkShare">📸 Share my planet</button></p></div></div>' +
      '<div class="adSlot" aria-hidden="true">AD SPACE · LATER · NEVER IN SLEEP</div>';
    surge.parentNode.insertBefore(card, surge.nextSibling);
    $('pkShare').addEventListener('click', shareCard);
    renderPk();
  }
  function renderPk() {
    if (!$('pkSparks')) return;
    $('pkSparks').textContent = pk.sparks; $('pkLevel').textContent = level();
    $('pkCombo').textContent = '×' + combo; $('pkStreak').textContent = pk.streak;
    $('pkGoals').innerHTML = GOALS.map(function (g) {
      var v = Math.min(goalVal(g[0]), g[1]), done = v >= g[1];
      return '<div class="pkGoal' + (done ? ' done' : '') + '">' + (done ? '✅' : '⬜') + ' ' + g[2] + ' <b>' + v + '/' + g[1] + '</b></div>';
    }).join('');
    $('pkRelics').innerHTML = pk.relics.slice(-6).reverse().map(function (r) {
      return '<span class="pkRelic" title="' + esc(r.t) + '">' + (r.g ? '⭐ ' : '🌸 ') + esc(r.t) + '</span>';
    }).join('') || '<span class="sub">Tap blooms to collect relics.</span>';
  }
  function checkDaily() {
    if (GOALS.every(function (g) { return goalVal(g[0]) >= g[1]; }) && pk.lastDay !== today()) {
      var y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      pk.streak = (pk.lastDay === y) ? pk.streak + 1 : 1; pk.lastDay = today();
      toast('🎉 Daily 5 complete! Streak ' + pk.streak);
    }
  }
  function spawnBloom(e) {
    var arena = $('pkArena'); if (!arena || document.body.dataset.mode !== 'play') return;
    if (arena.querySelectorAll('.pkBloom').length >= 9) return;
    var langs = titleLangs[e.title.toLowerCase()];
    var golden = e.type === 'new' || (langs && langs.size >= 2);
    var b = document.createElement('button');
    b.className = 'pkBloom' + (golden ? ' golden' : '');
    var size = golden ? 74 : 54 + Math.min(26, Math.abs(e.delta || 0) / 160);
    b.style.width = b.style.height = size + 'px';
    b.style.left = (10 + Math.random() * 80) + '%';
    b.style.top = (16 + Math.random() * 58) + '%';
    b.style.background = 'radial-gradient(circle at 35% 30%,' + color(e.wiki) + ',#1b3a55 130%)';
    b.textContent = golden ? '⭐' : '🌸';
    b.setAttribute('aria-label', 'Bloom: ' + e.title);
    var die = setTimeout(function () { b.remove(); combo = 0; renderPk(); }, 9000);
    b.addEventListener('click', function () { clearTimeout(die); tapBloom(e, golden, b); });
    arena.appendChild(b);
  }
  function tapBloom(e, golden, b) {
    var now = Date.now();
    combo = (now - comboAt < 4000) ? combo + 1 : 1; comboAt = now;
    var gain = (golden ? 25 : 5) + Math.min(20, combo * 2);
    pk.sparks += gain; day.taps++; if (golden) day.golden++;
    if (day.langs.indexOf(e.wiki) < 0) day.langs.push(e.wiki);
    day.combo = Math.max(day.combo, combo);
    if (!pk.relics.some(function (r) { return r.t === e.title; }))
      pk.relics.push({ t: e.title, g: golden ? 1 : 0 });
    pk.relics = pk.relics.slice(-60);
    noteForEdit(e, 0.2);
    if (navigator.vibrate) navigator.vibrate(golden ? 60 : 18);
    var s = document.createElement('span'); s.className = 'pkSpark';
    s.textContent = '+' + gain + ' ✨'; s.style.left = b.style.left; s.style.top = b.style.top;
    $('pkArena').appendChild(s); setTimeout(function () { s.remove(); }, 1000);
    b.remove(); checkDaily(); savePk(); renderPk(); flash(e);
    setTimeout(nextBloom, 350);
  }
  function flash(e) {
    var f = $('pkFlash'); if (!f) return;
    f.className = 'show';
    f.innerHTML = '<img alt="" id="pkImg"><div style="min-width:0"><b>' + esc(e.title) + '</b>' +
      '<span>' + esc(language(e.wiki).name) + ' · ' + (e.type === 'new' ? 'new page ⭐' : 'edited now') +
      ' · <a href="#" id="pkOpen" style="color:#ffd76e">open article →</a></span></div>';
    $('pkOpen').addEventListener('click', function (ev) {
      ev.preventDefault(); day.opened++; checkDaily(); savePk(); renderPk(); openArticle(e.wiki, e.title);
    });
    var lang = e.wiki.replace(/wiki$/, '');
    var show = function (src) { var i = $('pkImg'); if (i && src) i.src = src; };
    if (thumbCache[e.wiki + e.title] !== undefined) { show(thumbCache[e.wiki + e.title]); return; }
    if (typeof fetch !== 'function') return;
    fetch('https://' + lang + '.wikipedia.org/w/api.php?origin=*&format=json&action=query&prop=pageimages&pithumbsize=160&titles=' + encodeURIComponent(e.title))
      .then(function (r) { return r.json(); }).then(function (d) {
        var pages = (d.query && d.query.pages) || {}, src = '';
        Object.keys(pages).forEach(function (k) { if (pages[k].thumbnail) src = pages[k].thumbnail.source; });
        thumbCache[e.wiki + e.title] = src; show(src);
      }).catch(function () {});
  }
  function nextBloom() { var e = queue.shift(); if (e) spawnBloom(e); }
  function shareCard() {
    var c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    var x = c.getContext('2d');
    var gr = x.createRadialGradient(600, 700, 80, 600, 700, 800);
    gr.addColorStop(0, '#16425e'); gr.addColorStop(1, '#040b16');
    x.fillStyle = gr; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '700 64px system-ui'; x.fillText('🌍 Wikipedia Multiverse', 600, 180);
    x.font = '44px system-ui'; x.fillStyle = '#ffd76e';
    x.fillText('✨ ' + pk.sparks + ' sparks · 🌱 Level ' + level() + ' · 📅 ' + pk.streak + ' day streak', 600, 300);
    x.font = '34px system-ui'; x.fillStyle = '#b9d4de';
    x.fillText('I catch live Wikipedia edits as they happen.', 600, 400);
    x.fillText('wikipedia-multiverse.vercel.app', 600, 500);
    c.toBlob(function (blob) {
      var file = new File([blob], 'my-planet.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }))
        navigator.share({ files: [file], title: 'My planet' }).catch(function () {});
      else { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-planet.png'; a.click(); }
    });
  }

  /* ---------- Phase 3: Nocturne sleep ---------- */
  var noct = { on: false, lastNote: 0, timer: 0, timerEnd: 0, layers: {}, mix: null, wake: null };
  function noiseBuffer() {
    var len = AC.sampleRate * 4, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } // brown-ish
    return buf;
  }
  var sharedNoise = null;
  function layer(name, build) {
    if (noct.layers[name]) return noct.layers[name];
    if (!ctx()) return null;
    if (!sharedNoise) sharedNoise = noiseBuffer();
    var g = AC.createGain(); g.gain.value = 0; g.connect(master);
    var nodes = build(g);
    noct.layers[name] = { gain: g, nodes: nodes };
    return noct.layers[name];
  }
  function noiseSrc(filterType, freq) {
    return function (g) {
      var s = AC.createBufferSource(); s.buffer = sharedNoise; s.loop = true;
      var f = AC.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
      s.connect(f); f.connect(g); s.start(); return [s];
    };
  }
  function buildLayers() {
    layer('rain', noiseSrc('lowpass', 900));
    layer('ocean', function (g) {
      var nodes = noiseSrc('lowpass', 480)(g);
      var lfo = AC.createOscillator(); lfo.frequency.value = 0.08;
      var lg = AC.createGain(); lg.gain.value = 0.5;
      var base = AC.createConstantSource(); base.offset.value = 0.5;
      lfo.connect(lg); lg.connect(g.gain); base.connect(g.gain); lfo.start(); base.start();
      return nodes.concat([lfo, base]);
    });
    layer('fire', function (g) { // soft crackle: short filtered noise bursts
      var nodes = noiseSrc('bandpass', 700)(g);
      var iv = setInterval(function () {
        if (!noct.on || !noct.layers.fire || noct.layers.fire.gain.gain.value < 0.01) return;
        if (Math.random() < 0.55) pianoNote(-24 + Math.floor(Math.random() * 6), 0.012);
      }, 420);
      return nodes.concat([{ stop: function () { clearInterval(iv); } }]);
    });
    layer('crickets', function (g) {
      var o = AC.createOscillator(); o.frequency.value = 4200; o.type = 'sine';
      var am = AC.createGain(); am.gain.value = 0;
      var lfo = AC.createOscillator(); lfo.frequency.value = 13;
      var lg = AC.createGain(); lg.gain.value = 0.5;
      var base = AC.createConstantSource(); base.offset.value = 0.5;
      lfo.connect(lg); lg.connect(am.gain); base.connect(am.gain);
      o.connect(am); am.connect(g); o.start(); lfo.start(); base.start();
      return [o, lfo, base];
    });
  }
  function setLayer(name, v) {
    buildLayers(); var L = noct.layers[name]; if (!L) return;
    var scale = { rain: 0.5, ocean: 0.4, fire: 0.22, crickets: 0.035 }[name] || 0.3;
    if (name === 'ocean') { /* LFO drives gain around value */ }
    L.gain.gain.setTargetAtTime(v * scale, AC.currentTime, 1.2);
  }

  /* 100 endless mixes: verified Commons stems (MUSIC) x procedural layers.
     Each mix loops forever (10-20h) — stems auto-advance/loop via the
     existing player, layers are procedural. Honest label, no fake URLs. */
  function mixes() {
    var stems = [];
    ['rain', 'ocean', 'breeze', 'night', 'piano'].forEach(function (cat) {
      (MUSIC[cat] || []).forEach(function (t) { stems.push({ cat: cat, title: t[0] }); });
    });
    var layerSets = [[], ['rain'], ['ocean'], ['rain', 'crickets'], ['fire'], ['ocean', 'crickets']];
    var icons = { rain: '🌧', ocean: '🌊', breeze: '🍃', night: '🌙', piano: '🎹' };
    var out = [];
    for (var i = 0; out.length < 100; i++) {
      var s = stems[i % stems.length], ls = layerSets[Math.floor(i / stems.length) % layerSets.length];
      out.push({ n: out.length + 1, cat: s.cat, title: s.title, layers: ls,
        label: icons[s.cat] + ' ' + s.title + (ls.length ? ' + ' + ls.join(' + ') : '') + ' · ∞ loop' });
    }
    return out;
  }
  function playMix(m, btn) {
    noct.mix = m;
    document.querySelectorAll('#noctStreams button').forEach(function (b) { b.classList.toggle('on', b === btn); });
    S.ambient = m.cat; var sel = $('ambientSel'); if (sel) sel.value = m.cat;
    if (!S.sound) setSound(true); else ambient();
    startNocturne();
    ['rain', 'ocean', 'fire', 'crickets'].forEach(function (n) {
      var v = m.layers.indexOf(n) >= 0 ? 0.7 : 0;
      var r = $('mix-' + n); if (r) r.value = v * 100;
      setLayer(n, v);
    });
    toast('🌙 Endless mix ' + m.n + ': ' + m.title);
  }

  function buildSleep() {
    var veil = $('sleepVeil'); if (!veil || $('noctBox')) return;
    var box = document.createElement('div'); box.id = 'noctBox'; box.className = 'noct';
    box.innerHTML =
      '<div class="noctRow"><button id="noctToggle">🎹 Nocturne piano: off</button>' +
      '<button data-timer="15">⏲ 15m</button><button data-timer="30">30m</button>' +
      '<button data-timer="60">60m</button><button data-timer="0">∞</button></div>' +
      '<div class="noctMix">' +
      ['rain', 'ocean', 'fire', 'crickets'].map(function (n) {
        return '<label for="mix-' + n + '">' + { rain: '🌧 Rain', ocean: '🌊 Ocean', fire: '🔥 Fire', crickets: '🦗 Crickets' }[n] +
          '</label><input type="range" id="mix-' + n + '" min="0" max="100" value="0">';
      }).join('') + '</div>' +
      '<div class="noctRow"><button id="noctStreamsBtn">♾ 100 endless mixes (10–20h loops)</button></div>' +
      '<div id="noctStreams" aria-label="Endless sleep mixes"></div>' +
      '<p class="sub" style="opacity:.6">Real CC0 / public-domain recordings + procedural nature. ' +
      'Live edits become the piano. Timer fades out slowly. No ads here, ever.</p>';
    veil.firstElementChild.appendChild(box);
    $('noctToggle').addEventListener('click', function () { noct.on ? stopNocturne() : startNocturne(); });
    box.querySelectorAll('[data-timer]').forEach(function (b) {
      b.addEventListener('click', function () { setTimer(+b.dataset.timer, b); });
    });
    ['rain', 'ocean', 'fire', 'crickets'].forEach(function (n) {
      $('mix-' + n).addEventListener('input', function (e) { startNocturne(); setLayer(n, e.target.value / 100); });
    });
    var list = $('noctStreams');
    mixes().forEach(function (m) {
      var b = document.createElement('button');
      b.innerHTML = '<span>' + m.n + '. ' + esc(m.label) + '</span><span>▶</span>';
      b.addEventListener('click', function () { playMix(m, b); });
      list.appendChild(b);
    });
    $('noctStreamsBtn').addEventListener('click', function () { list.classList.toggle('open'); });
  }
  function startNocturne() {
    if (!ctx()) return;
    noct.on = true; buildLayers();
    if (master) { master.gain.cancelScheduledValues(AC.currentTime); master.gain.setTargetAtTime(0.9, AC.currentTime, 0.8); }
    var b = $('noctToggle'); if (b) { b.textContent = '🎹 Nocturne piano: on'; b.classList.add('on'); }
    if (navigator.wakeLock && !noct.wake)
      navigator.wakeLock.request('screen').then(function (w) { noct.wake = w; }).catch(function () {});
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: 'Nocturne — live Wikipedia piano', artist: 'Wikipedia Multiverse' });
      navigator.mediaSession.setActionHandler('pause', stopNocturne);
      navigator.mediaSession.setActionHandler('play', startNocturne);
    }
  }
  function stopNocturne() {
    noct.on = false;
    Object.keys(noct.layers).forEach(function (n) { setLayer(n, 0); });
    var b = $('noctToggle'); if (b) { b.textContent = '🎹 Nocturne piano: off'; b.classList.remove('on'); }
    if (noct.wake) { noct.wake.release().catch(function () {}); noct.wake = null; }
  }
  function setTimer(min, btn) {
    document.querySelectorAll('[data-timer]').forEach(function (b) { b.classList.toggle('on', b === btn); });
    clearTimeout(noct.timer); noct.timerEnd = min ? Date.now() + min * 60000 : 0;
    if (!min) { toast('⏲ Timer off — play all night'); return; }
    startNocturne(); toast('⏲ Sleep timer ' + min + ' min — slow fade at the end');
    noct.timer = setTimeout(function fade() {
      if (!master || !AC) return;
      master.gain.setTargetAtTime(0.0001, AC.currentTime, 45); // ~3 min gentle fade
      setTimeout(function () { stopNocturne(); if (S.sound) setSound(false); toast('🌙 Good night'); }, 180000);
    }, Math.max(0, min * 60000 - 180000));
  }

  /* ---------- wiring: edits feed Play blooms + Sleep piano ---------- */
  function onEdit(e) {
    if (e.bot || e.ns !== 0 || (e.type !== 'edit' && e.type !== 'new')) return;
    var key = e.title.toLowerCase();
    if (!titleLangs[key]) titleLangs[key] = new Set();
    titleLangs[key].add(e.wiki);
    if (Object.keys(titleLangs).length > 500) titleLangs = {};
    if (document.body.dataset.mode === 'play') { queue.push(e); if (queue.length > 30) queue.shift(); nextBloom(); }
    if (noct.on && document.body.dataset.mode === 'sleep') {
      var now = Date.now();
      if (now - noct.lastNote > 1100) { noct.lastNote = now; noteForEdit(e, 0.13); } // density cap
    }
  }
  var lastMode = '';
  function watchMode() {
    var m = document.body.dataset.mode || 'pulse';
    if (m === lastMode) return; lastMode = m;
    if (m === 'play') { buildPlay(); renderPk(); nextBloom(); }
    if (m === 'sleep') buildSleep();
    if (m !== 'sleep' && noct.on) stopNocturne(); // no sound leak between modes
  }
  function init() {
    buildPlay(); buildSleep();
    if (window.WMModes) {
      var orig = WMModes.onEdit;
      WMModes.onEdit = function (e) { orig(e); onEdit(e); };
    }
    setInterval(watchMode, 400); watchMode();
    // keep arena stocked even between edit bursts
    setInterval(function () { if (document.body.dataset.mode === 'play') nextBloom(); }, 2600);
  }
  window.WMPlaySleep = { init: init, onEdit: onEdit, mixes: mixes };
  init();
})();
