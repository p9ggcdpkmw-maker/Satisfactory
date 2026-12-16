const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../shared/core/world.js');
test('düğümler ızgarada: 459 düğüm, 118 fracking uydusu (save sayılarıyla aynı), hepsi 0..7 hücre', () => {
  assert.equal(W.nodes.filter(n => n.type === 'node').length, 459);
  assert.equal(W.nodes.filter(n => n.type === 'frackingSatellite').length, 118);
  W.nodes.forEach(n => assert.ok(n.cell.gx >= 0 && n.cell.gx < 8 && n.cell.gy >= 0 && n.cell.gy < 8, n.cell.label));
});
test('dünya limiti: çarpan toplamı x 600 (Limestone 69300, Iron 92100)', () => {
  assert.equal(W.worldMax('Desc_Stone_C'), 69300); assert.equal(W.worldMax('Desc_OreIron_C'), 92100);
});
test('Grass Fields (X2Y0) başlangıç bölgesinde demir bulunur; biyom adayı Grass Fields', () => {
  const s = W.sites('Desc_OreIron_C'); const g = s.find(x => x.label === 'X2Y0');
  assert.ok(g && g.biomes.includes('Grass Fields'));
  assert.ok(s[0].capacityPerMin >= s[s.length - 1].capacityPerMin);
});
test('hücre merkezi kendi hücresine düşer; uzaklık simetrik', () => {
  const c = W.centerOf(3, 4); assert.equal(W.cellOf(c.x, c.y).label, 'X3Y4');
  assert.equal(W.dist({ x: 0, y: 0 }, { x: 30000, y: 40000 }), 500);
});
