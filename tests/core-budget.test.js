const test = require('node:test'), assert = require('node:assert/strict');
const B = require('../shared/core/budget.js'), P = require('../shared/core/planner.js'), M = require('../shared/core/modules.js'), W = require('../shared/core/world.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const cap = W.worldMax('Desc_OreIron_C', 1);

test('güç dengesi: modül gücünü karşılayan santral adedi, fazla ve yakıt hesabı elle uyuşur', () => {
  const plan = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 400 }], standardOnly: true, explain: false });
  const res = M.split(plan, {}), r = B.powerBalance(res, {}, 0);
  r.rows.forEach(x => { assert.equal(x.count, Math.ceil(x.demandMW / 75 - 1e-9)); near(x.surplusMW, x.count * 75 - x.demandMW); near(x.fuelPerMin, x.count * 15); assert.ok(x.supplyMW >= x.demandMW); });
  const r2 = B.powerBalance(res, {}, 0.5); assert.ok(r2.totalSupplyMW >= r.totalSupplyMW * 1.2);
  assert.throws(() => B.powerBalance(res, { [res.modules[0].id]: { gen: 'Build_Foo_C' } }));
});
test('bütçe: toplam çekim kapasiteyi aşarsa over, kapasitesi bilinmeyen kaynak null', () => {
  const b = B.budget([{ name: 'A', raw: { Desc_OreIron_C: cap * 0.6, Desc_Water_C: 100 } }, { name: 'B', raw: { Desc_OreIron_C: cap * 0.6 } }], 1);
  const fe = b.find(x => x.item === 'Desc_OreIron_C'); assert.ok(fe.over); near(fe.pct, 120, 1e-6);
  assert.equal(b.find(x => x.item === 'Desc_Water_C').cap, null); assert.equal(b.find(x => x.item === 'Desc_Water_C').over, false);
});
test('öncelik: orantılı herkese aynı oran; öncelik sırası ilkine tam, sonrakine kalanı verir; gerekçe yazılır', () => {
  const fs = [{ name: 'A', raw: { Desc_OreIron_C: cap * 0.6 } }, { name: 'B', raw: { Desc_OreIron_C: cap * 0.6 } }];
  const p = B.allocate(fs, 1, { mode: 'proportional' }); near(p.grants[0].ratio, 1 / 1.2); near(p.grants[1].ratio, 1 / 1.2);
  const q = B.allocate(fs, 1, { mode: 'priority', order: ['B', 'A'] });
  assert.equal(q.grants[0].name, 'B'); near(q.grants[0].ratio, 1); near(q.grants[1].ratio, 0.4 / 0.6); assert.ok(q.why.length === 2 && /öncelik sırası 1/.test(q.why[0]));
  const ok = B.allocate([{ name: 'A', raw: { Desc_OreIron_C: 1 } }], 1, {}); assert.equal(ok.why.length, 0); assert.equal(ok.grants[0].ratio, 1);
});
