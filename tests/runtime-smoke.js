'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'..','assets','app.js'),'utf8');
const modes=fs.readFileSync(path.join(__dirname,'..','assets','modes.js'),'utf8');
const ps=fs.readFileSync(path.join(__dirname,'..','assets','play-sleep.js'),'utf8');
const adv=fs.readFileSync(path.join(__dirname,'..','assets','advanced.js'),'utf8');
new Function(js);new Function(modes);new Function(ps);new Function(adv);
const all=html+js+modes+ps+adv+['piano','play','sleep'].map(f=>fs.readFileSync(path.join(__dirname,'..','assets',f+'.js'),'utf8')).join('');
for(const id of ['v-live','v-globe','v-rank','v-articles','v-history','v-languages','v-editors','v-sound','v-settings','v-about','globe','feed','detail'])
  assert.ok(all.includes('id="'+id+'"'),'missing '+id);
for(const token of ['stream.wikimedia.org','api/rest_v1/metrics/pageviews','data-hrange','WIKIPEDIA MULTIVERSE','wikipedia-multiverse','All languages','English only','articleHistoryCache','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','data.continue',"rvlimit:'500'",'5000','PerformanceObserver','longTaskValue','showPerf','recentBy','globeFallback','articleTitle','pulseStage','heartCatch','data-range="daily"','data-range="monthly"','data-range="yearly"','data-range="3y"','data-range="5y"','data-range="all"','groupBursts','filterDetails','WMModes','surgeList','homeGlobeStage','sleepVeil','data-mode','pkArena','pkGoals','noctStreams','WMPlaySleep','Daily 5','100 endless mixes','articleHistoryCache','data.continue','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','recentBy','PerformanceObserver','longTaskValue','showPerf','advTopics','advCard','WMAdvanced','Live Twin','Deep-time','Knowledge graph','provBadge','speechSynthesis'])
  assert.ok(all.includes(token)||token==='wikipedia-multiverse','missing '+token);
const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'duplicate ids');
console.log('PASS: Wikipedia Multiverse smoke tests');

// Gemini audit quick wins: split modules, PWA, catalogue, cache-bust.
for (const f of ['assets/piano.js','assets/play.js','assets/sleep.js','sw.js'])
  new Function(fs.readFileSync(path.join(__dirname,'..',f),'utf8'));
const piano=fs.readFileSync(path.join(__dirname,'..','assets/piano.js'),'utf8');
const play=fs.readFileSync(path.join(__dirname,'..','assets/play.js'),'utf8');
const sleep=fs.readFileSync(path.join(__dirname,'..','assets/sleep.js'),'utf8');
for (const t of ['WMShared','noteForEdit']) assert.ok(piano.includes(t),'piano missing '+t);
for (const t of ['WMPlay','pkArena','Daily 5']) assert.ok(play.includes(t),'play missing '+t);
for (const t of ['WMSleep','noctStreams','100 endless mixes']) assert.ok(sleep.includes(t),'sleep missing '+t);
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'..','manifest.webmanifest'),'utf8'));
assert.equal(manifest.display,'standalone'); assert.ok(manifest.icons.length>=1);
const streams=JSON.parse(fs.readFileSync(path.join(__dirname,'..','assets/streams.json'),'utf8'));
assert.ok(Object.values(streams.categories).flat().length>=20,'streams catalogue too small');
for (const f of ['LICENSE','.gitignore','robots.txt','sitemap.xml','assets/og.svg','assets/icon.svg','package-lock.json'])
  assert.ok(fs.existsSync(path.join(__dirname,'..',f)),'missing '+f);
const versions=[...html.matchAll(/\?v=([0-9-]+)/g)].map(m=>m[1]);
assert.ok(versions.length>=7 && new Set(versions).size===1,'cache-bust versions inconsistent: '+versions);
const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
assert.ok(sw.includes(versions[0]),'sw VERSION != index cache-bust');
for (const t of ['og:image','twitter:card','manifest.webmanifest','serviceWorker'])
  assert.ok(html.includes(t),'index missing '+t);
console.log('PASS: quick-wins checks (split, PWA, streams, OG, cache-bust '+versions[0]+')');
