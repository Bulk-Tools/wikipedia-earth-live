'use strict';
/* Nocturne (Sleep mode): live edits -> soft felt piano, procedural
   rain/ocean/fire/crickets mixer, timer with slow fade, black OLED veil,
   100 endless mixes from licence-verified Commons stems (MUSIC) +
   procedural layers. No invented stream URLs. No ads in Sleep, ever.
   Split from play-sleep.js. */
(function () {
  var $ = window.WMShared.$, ctx = window.WMShared.ctx,
      pianoNote = window.WMShared.pianoNote, noteForEdit = window.WMShared.noteForEdit;
  function AC() { return window.WMShared.AC; }

  var noct = { on: false, lastNote: 0, timer: 0, timerEnd: 0, layers: {}, mix: null, wake: null };
  function noiseBuffer() {
    var len = AC().sampleRate * 4, buf = AC().createBuffer(1, len, AC().sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } // brown-ish
    return buf;
  }
  var sharedNoise = null;
  function layer(name, build) {
    if (noct.layers[name]) return noct.layers[name];
    if (!ctx()) return null;
    if (!sharedNoise) sharedNoise = noiseBuffer();
    var g = AC().createGain(); g.gain.value = 0; g.connect(window.WMShared.master);
    var nodes = build(g);
    noct.layers[name] = { gain: g, nodes: nodes };
    return noct.layers[name];
  }
  function noiseSrc(filterType, freq) {
    return function (g) {
      var s = AC().createBufferSource(); s.buffer = sharedNoise; s.loop = true;
      var f = AC().createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
      s.connect(f); f.connect(g); s.start(); return [s];
    };
  }
  function buildLayers() {
    layer('rain', noiseSrc('lowpass', 900));
    layer('ocean', function (g) {
      var nodes = noiseSrc('lowpass', 480)(g);
      var lfo = AC().createOscillator(); lfo.frequency.value = 0.08;
      var lg = AC().createGain(); lg.gain.value = 0.5;
      var base = AC().createConstantSource(); base.offset.value = 0.5;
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
      var o = AC().createOscillator(); o.frequency.value = 4200; o.type = 'sine';
      var am = AC().createGain(); am.gain.value = 0;
      var lfo = AC().createOscillator(); lfo.frequency.value = 13;
      var lg = AC().createGain(); lg.gain.value = 0.5;
      var base = AC().createConstantSource(); base.offset.value = 0.5;
      lfo.connect(lg); lg.connect(am.gain); base.connect(am.gain);
      o.connect(am); am.connect(g); o.start(); lfo.start(); base.start();
      return [o, lfo, base];
    });
  }
  function setLayer(name, v) {
    buildLayers(); var L = noct.layers[name]; if (!L) return;
    var scale = { rain: 0.5, ocean: 0.4, fire: 0.22, crickets: 0.035 }[name] || 0.3;
    if (name === 'ocean') { /* LFO drives gain around value */ }
    L.gain.gain.setTargetAtTime(v * scale, AC().currentTime, 1.2);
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
    if (window.WMShared.master) { window.WMShared.master.gain.cancelScheduledValues(AC().currentTime); window.WMShared.master.gain.setTargetAtTime(0.9, AC().currentTime, 0.8); }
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
      if (!window.WMShared.master || !AC()) return;
      window.WMShared.master.gain.setTargetAtTime(0.0001, AC().currentTime, 45); // ~3 min gentle fade
      setTimeout(function () { stopNocturne(); if (S.sound) setSound(false); toast('🌙 Good night'); }, 180000);
    }, Math.max(0, min * 60000 - 180000));
  }

  window.WMSleep = { build: buildSleep, stop: stopNocturne, mixes: mixes,
    isOn: function () { return noct.on; },
    onEdit: function (e) { if (noct.on && document.body.dataset.mode === 'sleep') {
      var now = Date.now();
      if (now - noct.lastNote > 1100) { noct.lastNote = now; noteForEdit(e, 0.13); } } } };
})();
