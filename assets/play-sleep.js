'use strict';
/* Play/Sleep coordinator: routes live edits to Pulsekeeper blooms and
   Nocturne piano, watches mode changes so sound never leaks between
   modes. Play and Sleep themselves live in play.js / sleep.js. */
(function () {
  var titleLangs = {};
  function onEdit(e) {
    if (e.bot || e.ns !== 0 || (e.type !== 'edit' && e.type !== 'new')) return;
    var key = e.title.toLowerCase();
    if (!titleLangs[key]) titleLangs[key] = new Set();
    titleLangs[key].add(e.wiki);
    if (Object.keys(titleLangs).length > 500) titleLangs = {};
    window.WMPlay.setTitleLangs(titleLangs);
    if (document.body.dataset.mode === 'play') window.WMPlay.queueEdit(e, titleLangs);
    window.WMSleep.onEdit(e);
  }
  var lastMode = '';
  function watchMode() {
    var m = document.body.dataset.mode || 'pulse';
    if (m === lastMode) return; lastMode = m;
    if (m === 'play') { window.WMPlay.build(); window.WMPlay.render(); window.WMPlay.nextBloom(); }
    if (m === 'sleep') window.WMSleep.build();
    if (m !== 'sleep' && window.WMSleep.isOn()) window.WMSleep.stop();
  }
  function init() {
    window.WMPlay.build(); window.WMSleep.build();
    if (window.WMModes) {
      var orig = WMModes.onEdit;
      WMModes.onEdit = function (e) { orig(e); onEdit(e); };
    }
    setInterval(watchMode, 400); watchMode();
    setInterval(function () { if (document.body.dataset.mode === 'play') window.WMPlay.nextBloom(); }, 2600);
  }
  window.WMPlaySleep = { init: init, onEdit: onEdit, mixes: window.WMSleep.mixes };
  init();
})();
