const test = require('node:test'), assert = require('node:assert');
const P = require('../shared/core/planner.js'), S = require('../shared/core/sites.js'), E = require('../shared/core/endgame.js');
const plan = P.plan({ targets: E.remaining({ fromPhase: 1, horizonMin: 600 }).targets, explain: false });

test('haritadan yerleşim: en çok K fabrika, her makine bir kez, merkez ve bağlantılar var', () => {
  const r = S.layout(plan, { maxFactories: 4 });
  assert.ok(r.modules.filter(m => m.id.startsWith('site:') && m.rows.length).length <= 4);
  assert.ok(r.modules.reduce((a, m) => a + m.machines, 0) >= plan.totals.machines); // su çıkarıcıları modül başına yukarı yuvarlanır
  const wm = r.modules.filter(m => m.water); assert.ok(wm.length && Math.abs(wm.reduce((a, m) => a + m.water.perMin, 0) - plan.raw.find(x => x.item === "Desc_Water_C").rate) < 1e-6 && wm.every(m => m.water.distKm >= 0));
  assert.ok(r.modules.some(m => m.id === 'hub') && r.links.length > 0);
  const ids = r.modules.flatMap(m => m.rows.map(x => x.id));
  assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, plan.rows.length);
});

test('fazla üretim: modül başına Depot yükleyici ve Sink sayısı, toplam fazla korunur', () => {
  const O = require('../shared/core/overflow.js'), I = require('../shared/core/integer.js');
  const r = S.layout(plan, { maxFactories: 4 }), o = O.assign(plan, r.modules, { uploadPerMin: 240, stacks: 5 });
  assert.ok(o.ok);
  const sum = r.modules.reduce((a, m) => a + (m.surplus ? m.surplus.solidPerMin : 0), 0), want = I.layout(plan).surplus.filter(s => s.sinkable).reduce((a, s) => a + s.rate, 0);
  assert.ok(Math.abs(sum - want) < 1e-6);
  r.modules.forEach(m => { if (m.surplus) assert.ok(m.surplus.sinks * 1200 >= m.surplus.solidPerMin - 1e-9); });
});

test('bant verimi: %98 bantta 1200/dk akış tek hatta sığmaz', () => {
  const L = require('../shared/core/logistics.js');
  L.setDerate(1); const a = L.pathCost('Desc_IronPlate_C', 1200, 1000).lines;
  L.setDerate(0.98); const b = L.pathCost('Desc_IronPlate_C', 1200, 1000).lines; L.setDerate(1);
  assert.equal(a, 1); assert.equal(b, 2);
});

test('alternatif konumlar ve genişleme payı her fabrikada var', () => {
  const r = S.layout(plan, { maxFactories: 4 }), f = r.modules.filter(m => m.id.startsWith('site:'));
  assert.ok(f.length && f.every(m => m.alternatives.length <= 3 && Array.isArray(m.headroom)));
  assert.ok(f.some(m => m.alternatives.length));
});
