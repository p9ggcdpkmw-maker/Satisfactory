const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js');
const id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
const mk = o => Object.assign(F.blank(), { targets: [{ item: id('Reinforced Iron Plate'), rate: 60 }] }, o);

const oil = c => (c.plan.raw.find(r => r.item === 'Desc_LiquidOil_C') || { rate: 0 }).rate;

test('varsayılan amaç kıtlığa göre; petrol ağırlığını düşürmek planı değiştirir ve petrol kullanımını artırır', () => {
  assert.equal(F.blank().objective, 'scarce');
  const a = F.compute(mk({})), b = F.compute(mk({ weights: { Desc_LiquidOil_C: 0.1 } }));
  assert.ok(a.ok && b.ok);
  assert.ok(oil(b) > oil(a) * 1.2, 'ucuz petrol: daha çok petrol kullanılır');
});

test('alternatif tarifler standarda göre demiri çok azaltır (720 → 100 altı), kıtlık amacıyla da', () => {
  const std = F.compute(mk({ standardOnly: true })), alt = F.compute(mk({}));
  const iron = c => c.plan.raw.find(r => r.item === 'Desc_OreIron_C').rate;
  assert.ok(iron(alt) < iron(std) / 5);
});
