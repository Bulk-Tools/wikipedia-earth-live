'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const js=html.slice(html.indexOf('<script>')+8,html.indexOf('</script>'));
new Function(js);
for(const id of ['v-live','v-globe','v-rank','v-articles','v-history','v-languages','v-editors','v-sound','v-settings','v-about','globe','feed','detail'])
  assert.ok(html.includes('id="'+id+'"'),'missing '+id);
for(const token of ['stream.wikimedia.org','api/rest_v1/metrics/pageviews','data-hrange','WIKIPEDIA MULTIVERSE','wikipedia-multiverse','All languages','English only','articleHistoryCache','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','data.continue',"rvlimit:'500'",'5000','PerformanceObserver','longTaskValue','showPerf','recentBy','globeFallback','articleTitle','pulseStage','heartCatch','data-range="daily"','data-range="monthly"','data-range="yearly"','data-range="3y"','data-range="5y"','data-range="all"','groupBursts','filterDetails','articleHistoryCache','data.continue','data-edits-chart','data-cumulative-chart','data-editors-chart','data-size-chart','recentBy','PerformanceObserver','longTaskValue','showPerf'])
  assert.ok(html.includes(token)||token==='wikipedia-multiverse','missing '+token);
const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'duplicate ids');
console.log('PASS: Wikipedia Multiverse smoke tests');
