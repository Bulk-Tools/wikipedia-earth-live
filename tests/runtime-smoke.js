'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scriptStart = html.indexOf('<script>') + '<script>'.length;
const scriptEnd = html.indexOf('</script>', scriptStart);
assert.ok(scriptStart >= 8 && scriptEnd > scriptStart, 'inline application script exists');
const script = html.slice(scriptStart, scriptEnd);
new Function(script);
assert.ok(script.includes("function reducedMotion()"), 'reduced-motion helper is defined');
assert.ok(script.includes("function animateGlobe()") && script.includes("reducedMotion()"), 'globe animation uses reduced-motion helper');
assert.ok(script.includes('id="v-articles"') && script.includes('id="articles"'), 'articles workspace has a render target');
assert.ok(script.includes('id="v-editors"') && script.includes('id="editors"'), 'editors workspace has a render target');
assert.ok(script.includes('Private preview'), 'private preview status is visible in the header');
console.log('PASS: complete inline application JavaScript parses and key runtime references exist');

const storageStart = script.indexOf('const PREFS_VERSION=2;');
const storageEnd = script.indexOf('function savePrefs()', storageStart);
assert.ok(storageStart >= 0 && storageEnd > storageStart, 'storage migration functions found');
const storageCode = script.slice(storageStart, storageEnd) + "\nglobalThis.storageApi={prefs,loadHistory};";

function storageCase(seed) {
  const values = new Map(Object.entries(seed || {}));
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
  const state = { selected:['enwiki'], muted:new Set(), hideBots:false, hideMinor:false, hideLogs:true, collapseBursts:true, projects:false, rankWindow:'session', showPerf:false, volume:.18, motion:.6, limit:100 };
  const context = { KEY:'wiki-earth', s:state, localStorage, console, Number, Object, Array, Set, JSON, Math };
  vm.runInNewContext(storageCode, context);
  return { api:context.storageApi, state, values };
}

{
  const {api,state,values}=storageCase({});
  api.prefs();
  assert.deepEqual(Array.from(state.selected), ['enwiki']);
  assert.equal(JSON.parse(values.get('wiki-earth:prefs')).version, 2);
  console.log('PASS: fresh profile receives safe defaults and schema v2');
}
{
  const {api,state,values}=storageCase({'wiki-earth:prefs':JSON.stringify({selected:['en'],hideBots:true,showPerf:true,volume:2,limit:999})});
  api.prefs();
  assert.deepEqual(Array.from(state.selected), ['enwiki']);
  assert.equal(state.volume,1);
  assert.equal(state.limit,300);
  assert.equal(state.hideBots,true);
  assert.equal(state.showPerf,true);
  assert.equal(JSON.parse(values.get('wiki-earth:prefs')).version,2);
  console.log('PASS: legacy preferences migrate and invalid ranges are clamped');
}
{
  const {api,state}=storageCase({'wiki-earth:prefs':'{broken json','wiki-earth:history':'not-json'});
  api.prefs();
  assert.deepEqual(Array.from(state.selected), ['enwiki']);
  assert.deepEqual(api.loadHistory(), {});
  console.log('PASS: corrupted preferences/history fall back without throwing');
}
{
  const {api}=storageCase({'wiki-earth:history':JSON.stringify({'1790000000':{enwiki:4,bad:'x'},'d1789990000':{dewiki:2},'oops':{enwiki:99}})});
  const history=api.loadHistory();
  assert.equal(history['1790000000'].enwiki,4);
  assert.equal(history['1790000000'].bad,undefined);
  assert.equal(history.oops,undefined);
  console.log('PASS: valid legacy history survives while malformed buckets are discarded');
}
{
  const start=script.indexOf('function draw(){');
  const end=script.indexOf('function animateGlobe()',start);
  assert.ok(start>=0&&end>start,'globe draw wrapper exists');
  const drawCode=script.slice(start,end)+'\nglobalThis.draw=draw;';
  const fallback={hidden:true}, canvas={style:{visibility:'visible'}};
  let message='';
  const context={$:id=>id==='globeFallback'?fallback:canvas,drawUnsafe(){throw new Error('Canvas 2D context unavailable')},reportRuntimeError:(label,error)=>{message=label+': '+error.message},console};
  vm.runInNewContext(drawCode,context);
  assert.equal(context.draw(),false);
  assert.equal(fallback.hidden,false);
  assert.equal(canvas.style.visibility,'hidden');
  assert.match(message,/Canvas 2D context unavailable/);
  console.log('PASS: canvas failure reveals static Earth fallback and preserves exact error');
}
{
  assert.ok(script.indexOf("setInterval(()=>safeRun('metrics timer',stats),1000)") < script.indexOf("safeRun('stream connection',connect)"));
  assert.ok(script.indexOf("setInterval(()=>safeRun('metrics timer',stats),1000)") < script.indexOf("safeRun('globe initialization',animateGlobe)"));
  console.log('PASS: independent metrics timer is armed before stream/globe/view work');
}
console.log('ALL RUNTIME SMOKE TESTS PASSED');
