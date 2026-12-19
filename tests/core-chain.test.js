const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../shared/core/planner.js'), Ch = require('../shared/core/chain.js');
const plan = () => P.plan({ targets: [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }] });

test('zincir: akış yalnız önceki fabrikadan sonrakine gider (döngü yok)', () => {
  const c = Ch.build(plan());
  assert.ok(c.factories.length >= 2 && c.links.length > 0);
  assert.equal(c.links.filter(l => l.from >= l.to).length, 0);
});
test('zincir: her tarif tam bir fabrikada, makine sayısı korunur; hedefler Depot\'a', () => {
  const p = plan(), c = Ch.build(p, { depotItems: ['Desc_ModularFrameHeavy_C', 'Desc_Motor_C'] });
  const steps = c.factories.reduce((a, f) => a + f.steps.length, 0);
  assert.equal(steps, p.rows.length);
  const depot = {}; c.factories.forEach(f => f.sends.forEach(s => { depot[s.item] = (depot[s.item] || 0) + s.depot; }));
  assert.ok(Math.abs(depot.Desc_Motor_C - 50) < 1e-6 && Math.abs(depot.Desc_ModularFrameHeavy_C - 10) < 1e-6);
});
test('zincir: fabrika sayısı sınırı ve madenci seçenekleri', () => {
  const c = Ch.build(plan(), { maxFactories: 2 });
  assert.ok(c.factories.length <= 2 && c.links.filter(l => l.from >= l.to).length === 0);
  const m = c.factories.flatMap(f => f.miners).find(x => x.options.length);
  assert.ok(m.options[0].count <= m.options[2].count);
});
