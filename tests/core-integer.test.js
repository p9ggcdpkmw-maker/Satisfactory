const test = require('node:test'), assert = require('node:assert/strict'), P = require('../shared/core/planner.js'), I = require('../shared/core/integer.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const plan = (rate, extra) => P.plan(Object.assign({ targets: [{ item: 'Desc_IronPlate_C', rate }], standardOnly: true, explain: false }, extra));
test('tam sayıya denk gelen plan: fazla yok, Sink yok', () => {
  const L = I.layout(plan(20)); assert.ok(L.ok);
  assert.deepEqual(L.rows.map(r => r.machines), [1, 1]); assert.equal(L.surplus.length, 0); assert.equal(L.sink.count, 0);
});
test('Iron Plate 25/dk: 2 Constructor (40/dk), 2 Smelter, 15/dk fazla plaka Sink\'e, Sink 30 MW', () => {
  const L = I.layout(plan(25)); assert.ok(L.ok);
  const by = Object.fromEntries(L.rows.map(r => [r.machine, r])); assert.equal(by.Build_ConstructorMk1_C.machines, 2); assert.equal(by.Build_SmelterMk1_C.machines, 2);
  const s = L.surplus.find(x => x.item === 'Desc_IronPlate_C'); near(s.rate, 15); near(s.pointsPerMin, 15 * 6); // Iron Plate 6 puan
  assert.equal(L.sink.count, 1); near(L.sink.mw, 30);
  near(L.raw[0].rate, 60); // 2 Smelter x 30 cevher/dk
  near(L.totals.powerMW, 2 * 4 + 2 * 4 + 30 + L.raw[0].powerMW);
});
test('makine sayısı hiçbir zaman gerçek ihtiyaçtan az değil; her eşyada üretim >= tüketim + hedef', () => {
  for (const rate of [7, 13, 33.3]) { const L = I.layout(plan(rate)); assert.ok(L.ok); L.rows.forEach(r => assert.ok(r.machines >= r.exact - 1e-9)); L.surplus.forEach(s => assert.ok(s.rate >= 0)); }
});
