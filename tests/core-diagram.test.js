const test = require('node:test'), assert = require('node:assert');
const F = require('../shared/core/freedom.js'), Dg = require('../shared/core/diagram.js');
test('akış şeması: oklar dengeli, hedefe ulaşır', () => {
  const s = F.blank(); s.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }]; const c = F.compute(s), g = Dg.build(c.plan, s.targets);
  assert.ok(g.nodes.some(n => n.kind === 'raw') && g.nodes.some(n => n.kind === 'out'));
  const out = g.edges.filter(e => e.to === 'out:Desc_ComputerSuper_C').reduce((a, e) => a + e.rate, 0); assert.ok(Math.abs(out - 2) < 1e-6);
  c.plan.rows.forEach(r => r.inputs.forEach(i => { const got = g.edges.filter(e => e.to === 'r:' + r.id && e.item === i.item).reduce((a, e) => a + e.rate, 0); assert.ok(Math.abs(got - i.rate) < 1e-6 * Math.max(1, i.rate), r.id + ' ' + i.item); }));
  g.edges.filter(e => !e.back).forEach(e => assert.ok(g.nodes.find(n => n.id === e.from).col < g.nodes.find(n => n.id === e.to).col, 'soldan sağa'));
});
