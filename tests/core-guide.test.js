const test = require('node:test'), assert = require('node:assert');
const G = require('../shared/core/guide.js'), F = require('../shared/core/freedom.js'), E = require('../shared/core/endgame.js');
test('yön: ızgara hücresinden', () => {
  assert.equal(G.direction('X6Y5'), 'sağ üst'); assert.equal(G.direction('X6Y0'), 'sağ alt'); assert.equal(G.direction('X0Y3'), 'sol'); assert.equal(G.direction('X3Y2'), 'harita ortası');
});
test('rehber: her modül harf alır, her bağlantı iki uçta cümle olarak görünür', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 4;
  const r = F.compute(st), g = G.build(r.modules);
  assert.equal(new Set(g.modules.map(m => m.letter)).size, g.modules.length);
  assert.equal(g.modules.reduce((a, m) => a + m.outs.length, 0), r.modules.links.length);
  assert.equal(g.modules.reduce((a, m) => a + m.ins.length, 0), r.modules.links.length);
  assert.ok(g.modules.every(m => m.where.startsWith('harita üzerinde')));
});

test('sıra: erken başlanabilen önce, harfler başlangıç Tier\'ına göre artar, merkez sonda', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const g = G.build(F.compute(st).modules), f = g.modules.filter(m => m.kind !== 'Merkez');
  for (let i = 1; i < f.length; i++) assert.ok(f[i - 1].start <= f[i].start);
  assert.equal(g.modules[g.modules.length - 1].letter, 'M');
  assert.ok(f.every(m => m.stages.length && m.start <= m.need));
});

test('enerji takvimi: toplam MW artar, son satır planın MW toplamına eşit, her satırda santral önerisi var', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const r = F.compute(st), g = G.build(r.modules), tot = r.modules.modules.reduce((a, m) => a + m.powerMW, 0);
  for (let i = 1; i < g.power.length; i++) assert.ok(g.power[i].cumMW >= g.power[i - 1].cumMW);
  assert.ok(Math.abs(g.power[g.power.length - 1].cumMW - tot) < 1e-6);
  assert.ok(g.power.every(p => p.pick && p.pick.count >= 1));
});

test('program: oyuncunun Tier\'ı arttıkça hazır adım sayısı azalmaz, kapalı adımlar Milestone maliyeti taşır', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const r = F.compute(st), ready = t => G.build(r.modules, undefined, null, t).program.filter(p => p.ready).length;
  assert.ok(ready(0) <= ready(3) && ready(3) <= ready(9)); assert.equal(G.build(r.modules, undefined, null, 9).program.every(p => p.ready), true);
  const p = G.build(r.modules, undefined, null, 0).program.find(x => !x.ready);
  assert.ok(p.toUnlock.length && p.toUnlock.every(x => x.cost.length));
  const sv = G.build(r.modules, undefined, ['Schematic_3-1_C'], 0).program; assert.ok(sv.find(x => x.tier === 3).milestones.some(m => m.open));
});

test('milestone hedefleri: yüksek Tier\'dan başlayan oyuncuda daha az malzeme, hepsi üretilebilir eşya', () => {
  const m0 = E.milestones({ playerTier: 0, horizonMin: 600 }), m5 = E.milestones({ playerTier: 5, horizonMin: 600 });
  assert.ok(Object.keys(m0.total).length >= Object.keys(m5.total).length && Object.keys(m5.total).length > 0);
  assert.ok(Object.values(m0.total).reduce((a, b) => a + b, 0) > Object.values(m5.total).reduce((a, b) => a + b, 0));
  assert.equal(E.milestones({ playerTier: 9, horizonMin: 600 }).targets.length, 0);
  const sv = E.milestones({ unlocked: ['Schematic_3-1_C'], playerTier: 0, horizonMin: 600 }); assert.ok(sv.total.Desc_IronPlateReinforced_C <= m0.total.Desc_IronPlateReinforced_C - 150);
});
