const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), G = require('../shared/core/guide.js');
const plan = () => { const st = F.blank(); st.targets = [{ item: 'Desc_ModularFrame_C', rate: 5 }]; st.maxFactories = 3; return F.compute(st); };
test('kurulum listesi: her makine satırı adet, saat ve konum içerir; ad verilince etiket değişir', () => {
  const c = plan(), g = G.build(c.modules, x => x, null, 0, 0.2, 1), mod = g.modules.find(x => x.kind === 'Fabrika'), m = c.modules.modules.find(x => x.id === mod.id);
  const il = G.installList(m, mod);
  assert.equal(il.lines.filter(x => x.kind === 'makine').length, m.rows.length); assert.ok(il.lines.every(x => /×/.test(x.text)) && il.lines.some(x => /saat %\d+/.test(x.text)));
  assert.ok(il.pos && Number.isFinite(il.pos.x) && /^X\d+Y\d+$/.test(il.pos.cell)); const mm = c.modules.modules.find(x => (x.extractors || []).some(e => e.nodeList && e.nodeList.length)), gm = g.modules.find(x => x.id === mm.id);
  assert.ok(G.installList(mm, gm).lines.some(x => x.kind === 'madenci' && /x -?\d+ m, y -?\d+ m/.test(x.text)));
  const before = mod.label; G.setNames({ [mod.id]: 'Demir Bakır Fabrikası' });
  try { const g2 = G.build(c.modules, x => x, null, 0, 0.2, 1), m2 = g2.modules.find(x => x.id === mod.id); assert.ok(m2.label.startsWith(before) && m2.label.includes('Demir Bakır')); assert.ok(g2.modules.flatMap(x => x.outs || []).concat(g2.modules.flatMap(x => x.ins || [])).some(s => (s.toLabel || s.fromLabel || '').includes('Demir Bakır')) || g2.modules.length < 2); } finally { G.setNames({}); }
});
