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

test('alternatifler standarda göre demiri yarıdan fazla azaltır; eşik verilirse az kazandıranlar elenir', () => {
  const std = F.compute(mk({ standardOnly: true })), alt = F.compute(mk({}));
  const iron = c => c.plan.raw.find(r => r.item === 'Desc_OreIron_C').rate;
  assert.ok(iron(alt) < iron(std) / 2); assert.equal(alt.plan.pruned.length, 0); assert.ok(F.compute(mk({ altMinGain: 0.1 })).plan.pruned.length > 0, 'eşik altı alternatifler elendi');
});

test('bölge: bakırın olmadığı dairede plan bakır kullanımını azaltır (ağırlık 1000)', () => {
  const W = require('../shared/core/world.js'), cu = 'Desc_OreCopper_C', reg = { x: 0, y: 0, km: 0.5 };
  assert.ok(W.scarcity(reg).find(o => o.res === cu).missing);
  const mkC = r => F.compute(Object.assign(F.blank(), { targets: [{ item: id('Computer'), rate: 20 }], region: r }));
  const rate = c => (c.plan.raw.find(r => r.item === cu) || { rate: 0 }).rate;
  const free = mkC(null), loc = mkC(reg);
  assert.ok(free.ok && loc.ok && rate(free) > 100 && rate(loc) < rate(free) / 5);
});
