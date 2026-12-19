'use strict';
/* Pulsekeeper lite (Play mode): tap live-edit blooms, sparks, combo,
   Daily 5, streak, relics, share card. Split from play-sleep.js. */
(function () {
  var $ = window.WMShared.$, store = window.WMShared.store,
      today = window.WMShared.today, noteForEdit = window.WMShared.noteForEdit;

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

  window.WMPlay = { build: buildPlay, render: renderPk, nextBloom: nextBloom,
    queueEdit: function (e, titleLangs) { queue.push(e); if (queue.length > 30) queue.shift();
      window.__wmTitleLangs = titleLangs; nextBloom(); },
    setTitleLangs: function (t) { titleLangs = t; } };
})();
