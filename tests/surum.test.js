// planner/index.html'deki sürüm damgası dosyaların şimdiki içeriğiyle aynı olmalı (düşerse: node tools/surum.cjs)
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), { write, HTML } = require('../tools/surum.cjs');
test('sürüm damgası güncel ve bütün dosyalarda aynı', () => {
  const html = fs.readFileSync(HTML, 'utf8'), all = [...html.matchAll(/(?:src|href)="[^"]+\.(?:js|css)(\?v=\w+)?"/g)].map(m => m[1]);
  assert.ok(all.length > 40 && new Set(all).size === 1 && all[0], 'her dosyada tek damga');
  assert.strictEqual(html, write(html));
});
