'use strict';
/* Phase 4 — informative & advanced. Original code.
   Zero-typing explore, Why-it-matters (3 icons), Live Twin (same topic,
   two languages), knowledge-graph chips, deep-time slider, voice
   narration, provenance badge on every card. All data: public Wikimedia
   APIs. Untrusted text is escaped with esc() from app.js. */
(function () {
  var TOPICS = ['🌍 Earth','🇵🇰 Pakistan','🏏 Cricket','🌙 Moon','🌊 Ocean','🤖 Artificial intelligence','☀️ Sun','🦁 Lion','🚀 Mars','🎵 Music','🏔️ Himalayas','💧 Water'];
  var current = 'Earth', summaryText = '';
  function $(id){return document.getElementById(id)}
  function api(lang, params){
    var q = new URLSearchParams(Object.assign({action:'query',format:'json',origin:'*'}, params));
    return fetch('https://'+lang+'.wikipedia.org/w/api.php?'+q).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()});
  }
  function summary(lang, title){
    return fetch('https://'+lang+'.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title.replace(/ /g,'_')))
      .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()});
  }
  function prov(lang, title){
    return '<span class="provBadge">✓ Source: '+esc(lang)+'.wikipedia.org · '+
      '<a target="_blank" rel="noopener" href="https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_'))+'">open article ↗</a></span>';
  }
  function explore(title){
    current = title; summaryText = '';
    var box = $('advCard'); if(!box) return;
    box.innerHTML = '<p class="sub">Loading '+esc(title)+'…</p>';
    Promise.allSettled([
      summary('en', title),
      api('en', {prop:'langlinks', titles:title, lllimit:'500', llprop:'url'}),
      api('en', {prop:'links', titles:title, pllimit:'40', plnamespace:'0'}),
      api('en', {prop:'revisions', titles:title, rvlimit:'1', rvprop:'timestamp|size|user'})
    ]).then(function(res){
      var s = res[0].status==='fulfilled' ? res[0].value : null;
      var page = function(r){ var p=r&&r.query&&r.query.pages; return p?Object.values(p)[0]:null };
      var ll = page(res[1].status==='fulfilled'?res[1].value:null);
      var links = page(res[2].status==='fulfilled'?res[2].value:null);
      var rev = page(res[3].status==='fulfilled'?res[3].value:null);
      var langs = (ll&&ll.langlinks)||[];
      var ur = langs.find(function(l){return l.lang==='ur'}), de = langs.find(function(l){return l.lang==='de'});
      var twinLang = ur?'ur':(de?'de':null), twinTitle = ur?ur['*']:(de?de['*']:null);
      summaryText = s ? (s.extract||'') : '';
      var first = summaryText.split('. ')[0] + (summaryText?'.':'');
      var lastRev = rev&&rev.revisions&&rev.revisions[0];
      var graph = ((links&&links.links)||[]).slice(0,12).map(function(l){
        return '<button class="chip advChip" data-adv="'+esc(l.title)+'">'+esc(l.title)+'</button>';
      }).join('');
      box.innerHTML =
        '<h3 style="margin:0 0 6px">'+esc(s?s.title:title)+'</h3>'+
        '<div class="whyStrip">'+
          '<span>📖 '+esc(first||'No summary available.')+'</span>'+
          '<span>🗣️ In '+langs.length+' languages</span>'+
          '<span>🕒 '+(lastRev?('Last edit '+esc(lastRev.timestamp.slice(0,10))+' · '+Number(lastRev.size).toLocaleString()+' bytes'):'Edit time unknown')+'</span>'+
        '</div>'+
        (s&&s.thumbnail?'<img class="advThumb" src="'+esc(s.thumbnail.source)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+
        '<p class="sub">'+esc(summaryText.slice(0,420))+(summaryText.length>420?'…':'')+'</p>'+
        '<p><button class="btn" id="advListen">🔊 Listen</button> <button class="btn" id="advStop">⏹ Stop voice</button></p>'+
        prov('en', title)+
        '<h4>🕸️ Knowledge graph — tap to travel</h4><div class="chips">'+(graph||'<span class="sub">No links found.</span>')+'</div>'+
        '<h4>👯 Live Twin — same topic, two languages</h4><div class="twinGrid" id="advTwin"><p class="sub">Loading twin…</p></div>'+
        '<h4>⏳ Deep-time — this article in another year</h4>'+
        '<label class="sub">Year <b id="advYear">2015</b> <input type="range" id="advTime" min="2004" max="2026" value="2015" style="width:60%"></label>'+
        '<div id="advTimeOut" class="sub">Move the slider.</div>';
      $('advListen').onclick = speak;
      $('advStop').onclick = function(){ try{speechSynthesis.cancel()}catch(e){} };
      var slider = $('advTime');
      slider.onchange = function(){ deepTime(Number(slider.value)); };
      slider.oninput = function(){ $('advYear').textContent = slider.value; };
      twin(title, twinLang, twinTitle);
    }).catch(function(){ box.innerHTML = '<p class="sub">Could not load. Check connection and tap again.</p>'; });
  }
  function twin(enTitle, lang, title){
    var box = $('advTwin'); if(!box) return;
    if(!lang){ box.innerHTML = '<p class="sub">No Urdu/German twin found for this topic.</p>'; return; }
    Promise.allSettled([summary('en', enTitle), summary(lang, title)]).then(function(res){
      var a = res[0].status==='fulfilled'?res[0].value:null, b = res[1].status==='fulfilled'?res[1].value:null;
      box.innerHTML =
        '<div class="twinCol"><b>🇬🇧 English</b><p class="sub">'+esc(a?(a.extract||'').slice(0,240):'—')+'…</p>'+prov('en',enTitle)+'</div>'+
        '<div class="twinCol"><b>'+(lang==='ur'?'🇵🇰 اردو':'🇩🇪 Deutsch')+'</b><p class="sub" dir="auto">'+esc(b?(b.extract||'').slice(0,240):'—')+'…</p>'+prov(lang,title)+'</div>';
    });
  }
  function deepTime(year){
    var out = $('advTimeOut'); if(!out) return;
    out.textContent = 'Loading '+year+'…';
    api('en', {prop:'revisions', titles:current, rvlimit:'1', rvprop:'timestamp|size|user',
      rvstart: year+'-01-01T00:00:00Z', rvdir:'older'})
    .then(function(r){
      var p = Object.values(r.query.pages)[0], rev = p.revisions&&p.revisions[0];
      out.innerHTML = rev
        ? 'In <b>'+year+'</b>: '+Number(rev.size).toLocaleString()+' bytes · last editor before '+year+': '+esc(rev.user)+' ('+esc(rev.timestamp.slice(0,10))+') '+prov('en',current)
        : 'No version existed before '+year+'.';
    }).catch(function(){ out.textContent = 'Could not load that year.'; });
  }
  function speak(){
    if(!summaryText || !('speechSynthesis' in window)){ toast('Voice not available here'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(current+'. '+summaryText.slice(0,600));
    u.rate = 0.95; speechSynthesis.speak(u);
  }
  function init(){
    var chips = $('advTopics'); if(!chips) return;
    chips.innerHTML = TOPICS.map(function(t){
      var name = t.replace(/^\S+\s/,'');
      return '<button class="chip advChip" data-adv="'+esc(name)+'">'+esc(t)+'</button>';
    }).join('') + '<button class="chip advChip" id="advRandom">🎲 Surprise me</button>';
    document.addEventListener('click', function(e){
      var b = e.target.closest('[data-adv]'); if(b){ explore(b.dataset.adv); return; }
      if(e.target.id==='advRandom'){
        fetch('https://en.wikipedia.org/api/rest_v1/page/random/summary')
          .then(function(r){return r.json()}).then(function(s){ explore(s.title); })
          .catch(function(){ toast('Random failed — try a topic chip'); });
      }
    });
    explore('Earth');
    // Phase 5 sound-leak guard: voice never continues into Sleep mode.
    new MutationObserver(function(){ if(document.body.dataset.mode==='sleep'){ try{speechSynthesis.cancel()}catch(e){} } })
      .observe(document.body,{attributes:true,attributeFilter:['data-mode']});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.WMAdvanced = { explore: explore };
})();
