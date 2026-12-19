'use strict';
/* Shared soft piano + helpers for Play (Pulsekeeper) and Sleep (Nocturne).
   Split out of play-sleep.js (Gemini audit quick win) so each mode loads
   and lints separately. Original code. */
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

  window.WMShared = { $: $, store: store, today: today, ctx: ctx,
    pianoNote: pianoNote, noteForEdit: noteForEdit,
    get AC() { return AC; }, get master() { return master; } };
})();
