'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
globalThis.SFData = require('../shared/data/gamedata.js'); globalThis.SFNames = require('../shared/data/names-tr.js'); require('../shared/core/world.js');
const E = require('../planner/en.js');
const src = fs.readFileSync(path.join(__dirname, '../planner/en.js'), 'utf8'), lines = src.slice(src.indexOf('const DICT = `') + 14, src.indexOf('`;', src.indexOf('const DICT = `'))).split('\n').filter(Boolean);

test('sözlük: her satır tek karşılık verir, aynı kalıp iki kez yazılmaz', () => {
  const seen = new Set();
  lines.forEach(l => { const p = l.split(' ⇒ '); assert.strictEqual(p.length, 2, l); assert.ok(!seen.has(p[0]), 'iki kez: ' + p[0]); seen.add(p[0]); });
});

test('sözlük: çeviri, kalıpta olmayan sayı ya da ad istemez ve Türkçe harf taşımaz', () => {
  lines.forEach(l => { const [a, b] = l.split(' ⇒ '), n = (s, c) => (s.match(new RegExp(c, 'g')) || []).length;
    '§@¤'.split('').forEach(c => { const idx = (b.match(new RegExp(c + '\\d', 'g')) || []).map(x => +x[1]); assert.ok(n(b, c) - idx.length <= n(a, c) && Math.max(0, ...idx) <= n(a, c), l); });
    assert.ok(!/[ğışçöüĞİŞÇÖÜ]/.test(b), l); });
});

test('sayı biçimi, yüzde, çoğul, eksi ve Türkçe ad', () => {
  assert.strictEqual(E.tr('1.787,4 MW'), '1,787.4 MW');
  assert.strictEqual(E.tr('hız %250'), 'clock speed 250%');
  assert.strictEqual(E.tr('1 düğüm'), '1 node'); assert.strictEqual(E.tr('12 düğüm'), '12 nodes');
  assert.strictEqual(E.tr('Su yüzeyi z -12 m (FModel, tahmin)'), 'Water surface z -12 m (FModel, estimate)');
  assert.strictEqual(E.tr('Iron Plate (' + SFNames.TR['Iron Plate'] + ')'), 'Iron Plate');
  assert.strictEqual(E.tr('  EN  '), ' EN '); // kenar boşluğu durur
});

test('liste ve parçalı çeviri; karşılığı olmayan yazı kaybolmaz, miss\'e yazılır', () => {
  assert.match(E.tr('Tıkanırsa Silica (#31), Water (#2) ve Fuel (#4) durur, ardından enerji santralleri de.'), /Silica \(#31\), Water \(#2\) and Fuel \(#4\)/);
  assert.strictEqual(E.miss.size, 0);
  assert.strictEqual(E.tr('Plan yüklenemedi: Unexpected token x. Mevcut plan değişmedi.'), 'Could not load the plan: Unexpected token x. The current plan has not changed.');
  assert.strictEqual(E.miss.size, 1);
  assert.strictEqual(E.tr('Save okunamadı: exceeds the end at 32. Plan değişmedi.'), 'Could not read the save: exceeds the end at 32. The plan has not changed.');
});

test('birim ve fabrika harfi: tek kalıp MW ile GW\'ı ve her fabrikayı karşılar, metindeki birim kalır', () => {
  assert.strictEqual(E.tr('⚡ 384 MW gerekir'), '⚡ 384 MW needed'); assert.strictEqual(E.tr('⚡ 28,6 GW gerekir'), '⚡ 28.6 GW needed');
  assert.match(E.tr('. 17 santrali besler (+10,6 GW); o an gereken 2.300 MW, eldeki 2.438 MW.'), /17 generators \(\+10\.6 GW\).*2,300 MW.*2,438 MW/);
  ['A', 'B', 'D', 'K'].forEach(x => assert.strictEqual(E.tr(`Yeri: Fab ${x} (yakıtın çıktığı fabrika)`), `Place: Fab ${x} (the factory that makes the fuel)`));
});
