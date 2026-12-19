'use strict';
/* Validates assets/streams.json (sleep music catalogue) and that it stays
   in sync with the MUSIC library in assets/app.js. Rules: only CC0 /
   Public domain, only upload.wikimedia.org audio, every track has a
   Commons source page, no duplicates, and the 100 endless mixes must be
   derivable (stems x procedural layer sets, same maths as sleep.js). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'assets/streams.json'), 'utf8'));
const app = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
const seen = new Set(); let stems = 0;
for (const [cat, tracks] of Object.entries(catalog.categories)) {
  assert.ok(Array.isArray(tracks) && tracks.length, 'empty category ' + cat);
  for (const t of tracks) {
    stems++;
    assert.ok(/^(CC0|Public domain)( · .+)?$/.test(t.licence), 'bad licence: ' + t.title + ' / ' + t.licence);
    assert.ok(t.url.startsWith('https://upload.wikimedia.org/wikipedia/commons/'), 'bad url: ' + t.url);
    assert.ok(t.source.startsWith('https://commons.wikimedia.org/wiki/File:'), 'bad source: ' + t.source);
    assert.ok(!seen.has(t.url), 'duplicate track: ' + t.url); seen.add(t.url);
    const file = decodeURIComponent(t.source.split('File:')[1]);
    assert.ok(app.includes("'" + file.replace(/'/g, "\\'") + "'") || app.includes(file),
      'streams.json out of sync with MUSIC in app.js: ' + file);
  }
}
const layerSets = 6; // [], rain, ocean, rain+crickets, fire, ocean+crickets (sleep.js)
assert.ok(stems * layerSets >= 100, 'not enough stems for 100 mixes: ' + stems);
console.log('PASS: streams.json — ' + stems + ' verified stems, ' + (stems * layerSets) + ' possible endless mixes (>=100)');
