const test = require('node:test'), assert = require('node:assert');
const F = require('../shared/core/freedom.js'), Dg = require('../shared/core/diagram.js');
test('akış şeması: oklar dengeli, hedefe ulaşır', () => {
  const s = F.blank(); s.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }]; const c = F.compute(s), g = Dg.build(c.plan, s.targets);
  assert.ok(g.nodes.some(n => n.kind === 'raw') && g.nodes.some(n => n.kind === 'out'));
  const out = g.edges.filter(e => e.to === 'out:Desc_ComputerSuper_C').reduce((a, e) => a + e.rate, 0); assert.ok(Math.abs(out - 2) < 1e-6);
  c.plan.rows.forEach(r => r.inputs.forEach(i => { const got = g.edges.filter(e => e.to === 'r:' + r.id && e.item === i.item).reduce((a, e) => a + e.rate, 0); assert.ok(Math.abs(got - i.rate) < 1e-6 * Math.max(1, i.rate), r.id + ' ' + i.item); }));
  g.edges.filter(e => !e.back).forEach(e => assert.ok(g.nodes.find(n => n.id === e.from).col < g.nodes.find(n => n.id === e.to).col, 'soldan sağa'));
});
test('akış şeması odağı: ortak fabrika hedefler arasında paylanır', () => {
  const s = F.blank(); s.fuelInPlan = false; s.targets = [{ item: 'Desc_IronPlate_C', rate: 60 }, { item: 'Desc_IronRod_C', rate: 30 }]; const c = F.compute(s), g = Dg.build(c.plan, s.targets);
  const a = Dg.focus(g, 'Desc_IronPlate_C'), b = Dg.focus(g, 'Desc_IronRod_C');
  assert.ok(a && b); assert.ok(Math.abs(a.edges.filter(e => e.to === 'out:Desc_IronPlate_C').reduce((x, e) => x + e.rate, 0) - 60) < 1e-6);
  const ing = n => n.id === 'raw:Desc_OreIron_C';
  const ia = a.nodes.find(ing), ib = b.nodes.find(ing);
  assert.ok(ia && ib && ia.share < 1 && ib.share < 1, 'ortak demir madeni iki hedefe bölünür');
  assert.ok(Math.abs(ia.share + ib.share - 1) < 1e-6, 'paylar toplamı 1');
  assert.equal(Dg.focus(g, 'yok'), null);
});
