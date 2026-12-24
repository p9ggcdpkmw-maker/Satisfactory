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

test('Depot yeri: fabrikada seçilince yükleme üreten fabrikaya gider, merkez kurulmaz', () => {
  const O = require('../shared/core/overflow.js'), F = require('../shared/core/freedom.js');
  const base = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets, extra = Object.fromEntries(base.map(t => [t.item, t.rate * 0.25]));
  const mk = where => { const st = F.blank(); st.targets = base.map(t => ({ item: t.item, rate: t.rate * 1.25 })); st.maxFactories = 4; st.depotExtra = extra; st.depotWhere = where; return F.compute(st); };
  const h = mk('hub'), f = mk('factory');
  assert.ok(h.ok && f.ok, 'hesap');
  const tot = r => Object.values(r.modules.modules.reduce((a, m) => { Object.entries(m.depotExtra || {}).forEach(([i, v]) => (a[i] = (a[i] || 0) + v)); return a; }, {})).reduce((a, b) => a + b, 0);
  assert.ok(tot(f) > tot(h), 'fabrikada: ekstra + hedef ürünlerin kendisi Depot\'a yüklenir');
  assert.ok(h.modules.modules.find(m => m.id === 'hub').depotExtra);
  assert.ok(!f.modules.modules.some(m => m.id === 'hub') && !f.modules.links.some(l => l.to === 'hub'), 'merkez ve merkeze bağlantı yok');
});

test('K 1..6 hiç hata vermez; maden noktası modülleri de yerleşir', () => {
  for (const K of [1, 2, 3, 6]) { const r = S.layout(plan, { maxFactories: K }); assert.ok(r.modules.every(m => m.placement)); }
});

test('madenciler gerçek düğüm saflığıyla: hız yükselince madenci azalır, shard artar', () => {
  const F = require('../shared/core/freedom.js'), mk = mc => { const st = F.blank(); st.targets = [{ item: 'Desc_SpaceElevatorPart_11_C', rate: 2 }]; st.maxFactories = 4; st.minerClock = mc; const c = F.compute(st); assert.ok(c.ok);
    const ex = c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.item !== 'Desc_Water_C'); return { n: ex.reduce((a, e) => a + e.stack.machines, 0), sh: ex.reduce((a, e) => a + (e.shards || 0), 0), real: ex.some(e => e.nodes) }; };
  const a = mk(1), b = mk(2.5);
  assert.ok(a.real && b.real, 'düğüm dağılımı kullanılır'); assert.ok(b.n <= a.n && b.sh >= a.sh);
});

test('autoK: fabrika başına makine sınırını aşmayan en ucuz fabrika sayısı', () => {
  const F2 = require('../shared/core/freedom.js'), S2 = require('../shared/core/sites.js');
  const c = F2.compute(Object.assign(F2.blank(), { targets: [{ item: 'Desc_ComputerSuper_C', rate: 10 }], maxFactories: 0 }));
  const a = S2.autoK(c.plan, { capFactor: 1.5 }, 60);
  assert.ok(a.K >= 2 && a.tried.length === 4);
  const ok = a.tried.filter(t => t.maxMachines <= 60);
  if (ok.length) assert.equal(a.tried.find(t => t.K === a.K).km, Math.min(...ok.map(t => t.km)));
});
test('Depot fabrikada: merkez kurulmaz, hedef ürünler üretildiği fabrikadan Depot\'a yüklenir', () => {
  const F = require('../shared/core/freedom.js'), s = F.blank(); s.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }, { item: 'Desc_Motor_C', rate: 10 }]; s.maxFactories = 4;
  const a = F.compute(Object.assign({}, s, { depotWhere: 'factory' })), b = F.compute(Object.assign({}, s, { depotWhere: 'hub' }));
  assert.ok(a.ok && !a.modules.modules.some(m => m.id === 'hub'), 'merkez yok');
  assert.ok(b.modules.modules.some(m => m.id === 'hub'), 'hub modunda merkez var');
  const up = a.modules.modules.flatMap(m => Object.keys(m.depotExtra || {})); assert.ok(up.includes('Desc_Motor_C') && up.includes('Desc_ComputerSuper_C'));
});
test('düğüm listesi: gerçek koordinat+saflık, kurulu düğüm hariç; uzak su işaretlenir', () => {
  const W = require('../shared/core/world.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }];
  const r = F.compute(Object.assign(st, { maxFactories: 3 })), ex = r.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList);
  assert.ok(ex.length > 0 && ex.every(e => e.nodeList.length === e.stack.machines - Math.ceil(e.short / (e.perExtractor || 1) - 1e-9) && e.nodeList.every(n => n.x != null && n.purity)));
  const used = new Set(ex.flatMap(e => e.nodeList.map(n => n.i))); W.setBlocked([...used]);
  const r2 = F.compute(st); W.setBlocked([]);
  assert.ok(r2.modules.modules.flatMap(m => m.extractors || []).flatMap(e => e.nodeList || []).every(n => !used.has(n.i)));
  assert.ok(r.modules.modules.filter(m => m.water).every(m => typeof m.water.farFromWater === 'boolean'));
});
test("save'in haritasında hiç düğümü olmayan ham madde: yerleşim adını söyleyerek durur, uydurma yer vermez", () => {
  const W = require('../shared/core/world.js'), iron = W.nodes.filter(n => n.res === 'Desc_OreIron_C').map(n => n.i);
  try { W.setNodes(Object.fromEntries(iron.map(i => [i, ['Desc_Stone_C', 'pure']])), null); assert.throws(() => S.layout(plan, { maxFactories: 4 }), /Iron Ore düğümü yok/); } finally { W.setNodes(null, null); }
});
test('dolu hat: bir düğüm en hızlı bandın en çok %95\'ini doldurur, aynı saflıktakiler eşit hızda çalışır; düğüm yetmezse sonuna kadar dolar', () => {
  const W = require('../shared/core/world.js'), D = require('../shared/data/gamedata.js'), CU = 'Desc_OreCopper_C', of = p => W.nodes.filter(n => n.res === CU && n.type === 'node' && n.purity === p), [p1, p2] = of('pure'), [i1, i2] = of('impure');
  const run = (rate, list) => { const a = S.nodeAlloc({ item: CU, extractor: 'Build_MinerMk3_C', rate }, { purity: null }, 2.5, list); return Object.assign(a, { out: a.list.map(n => D.machines.Build_MinerMk3_C.ex.perMin * W.MULT[n.purity] * n.clock) }); }, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' / ' + b);
  const a = run(1500, [p1, i1, i2]); near(a.out[0], 1140); near(a.out[1], 180); near(a.out[2], 180); assert.equal(a.short, 0);
  const b = run(1400, [p1, p2]); near(b.out[0], 700); near(b.out[1], 700); // biri 1140, öteki 260 değil
  const c = run(1200, [p1]); near(c.out[0], 1200); assert.equal(c.short, 0); near(run(1300, [p1]).short, 100);
});
