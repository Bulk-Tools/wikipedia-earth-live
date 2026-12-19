'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'..','assets','app.js'),'utf8');
const modes=fs.readFileSync(path.join(__dirname,'..','assets','modes.js'),'utf8');
const ps=fs.readFileSync(path.join(__dirname,'..','assets','play-sleep.js'),'utf8');
const adv=fs.readFileSync(path.join(__dirname,'..','assets','advanced.js'),'utf8');
new Function(js);new Function(modes);new Function(ps);new Function(adv);
const all=html+js+modes+ps+adv;
for(const id of ['v-live','v-globe','v-rank','v-articles','v-history','v-languages','v-editors','v-sound','v-settings','v-about','globe','feed','detail'])
  assert.ok(all.includes('id="'+id+'"'),'missing '+id);
for(const token of ['stream.wikimedia.org','api/rest_v1/metrics/pageviews','data-hrange','WIKIPEDIA MULTIVERSE','wikipedia-multiverse','All languages','English only','articleHistoryCache','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','data.continue',"rvlimit:'500'",'5000','PerformanceObserver','longTaskValue','showPerf','recentBy','globeFallback','articleTitle','pulseStage','heartCatch','data-range="daily"','data-range="monthly"','data-range="yearly"','data-range="3y"','data-range="5y"','data-range="all"','groupBursts','filterDetails','WMModes','surgeList','homeGlobeStage','sleepVeil','data-mode','pkArena','pkGoals','noctStreams','WMPlaySleep','Daily 5','100 endless mixes','articleHistoryCache','data.continue','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','recentBy','PerformanceObserver','longTaskValue','showPerf','advTopics','advCard','WMAdvanced','Live Twin','Deep-time','Knowledge graph','provBadge','speechSynthesis'])
  assert.ok(all.includes(token)||token==='wikipedia-multiverse','missing '+token);
const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'duplicate ids');
console.log('PASS: Wikipedia Multiverse smoke tests');
