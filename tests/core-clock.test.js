const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js');
const st0 = () => { const s = F.blank(); s.targets = [{ item: 'Desc_ComputerSuper_C', rate: 12 }]; s.maxFactories = 2; return s; };
test('son makineyi hızlandır: makine sayısı azalır, toplam iş aynı, hız <= %250', () => {
  const a = F.compute(st0()), s = st0(); s.lastOver = true; const b = F.compute(s);
  assert.ok(a.ok && b.ok); assert.ok(b.plan.totals.machines <= a.plan.totals.machines);
  const over = b.plan.rows.filter(r => r.stack.frac > 1); assert.ok(over.length > 0, 'en az bir satır birleşti');
  over.forEach(r => { assert.equal(r.stack.machines, r.stack.full + 1); assert.ok(r.stack.frac * r.clock <= 2.5 + 1e-9); assert.ok(Math.abs(r.stack.full + r.stack.frac - r.exact / r.clock) < 1e-6, 'toplam kapasite korunur'); });
});
test('madenci hızı eşya başına: yalnız o eşyanın madenci hızı yükselir', () => {
  const mk = mc => { const st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; st.minerClocks = mc; return F.compute(st).modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList); };
  const a = mk(null), item = a[0].item, b = mk({ [item]: 2.5 }), pick = l => l.find(e => e.item === item), other = l => l.find(e => e.item !== item);
  assert.ok(pick(b).nodeClock >= pick(a).nodeClock && pick(b).nodeClock > 1.2, 'seçilen eşya ' + pick(a).nodeClock + ' -> ' + pick(b).nodeClock);
  if (other(a)) assert.equal(other(b).nodeClock, other(a).nodeClock, 'diğer eşyalar değişmez');
});
test('su çıkarıcı hızı: %250 çıkarıcı sayısını azaltır', () => {
  const cnt = mc => { const st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; st.minerClocks = mc; return F.compute(st).modules.modules.flatMap(m => m.extractors || []).filter(e => e.item === 'Desc_Water_C').reduce((a, e) => a + e.stack.machines, 0); };
  const a = cnt(null), b = cnt({ Desc_Water_C: 2.5 }); assert.ok(a > 0 && b < a, a + ' -> ' + b);
});
test('çıkarıcı gücü saat hızıyla üstel artar (%250 aynı çıktı için %100\'den fazla güç)', () => {
  const pw = k => { const st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 30 }]; st.maxFactories = 0; st.minerClocks = k ? { Desc_Water_C: k } : null; return F.compute(st).plan.raw.filter(r => r.item === 'Desc_OreIron_C').reduce((a, r) => a + r.powerMW, 0); };
  const st = F.blank(); st.targets = [{ item: 'Desc_Plastic_C', rate: 1200 }]; st.maxFactories = 0; const w = k => { st.minerClocks = k ? { Desc_Water_C: k } : null; return F.compute(st).plan.raw.find(r => r.item === 'Desc_Water_C'); };
  const a = w(null), b = w(2.5); assert.ok(a && b); assert.ok(b.stack.exact * 1 < a.stack.exact || b.perExtractor > a.perExtractor); assert.ok(b.powerMW > a.powerMW * 1.2, a.powerMW + ' -> ' + b.powerMW);
});
