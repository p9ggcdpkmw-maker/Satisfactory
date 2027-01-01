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
test('zincir: hacim artıran tarif (Vida, Tel) tüketicisiyle aynı fabrikada, döngü yok', () => {
  const p = P.plan({ targets: [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }, { item: 'Desc_Computer_C', rate: 5 }], standardOnly: true }), c = Ch.build(p), at = {};
  c.factories.forEach((f, i) => f.steps.forEach(s => { at[s.id] = i; }));
  assert.equal(c.links.filter(l => l.from >= l.to).length, 0);
  const vol = r => r.outputs.reduce((a, x) => a + x.rate, 0) > r.inputs.reduce((a, x) => a + x.rate, 0) * (1 + 1e-6);
  p.rows.filter(vol).forEach(r => { const cs = p.rows.filter(q => q !== r && q.inputs.some(i => r.outputs.some(o => o.item === i.item))); if (cs.length) assert.equal(at[r.id], Math.min(...cs.map(q => at[q.id])), r.id); });
});
test('zincir: tek şebeke, santral yakıtın fabrikasında, Somersloop MW farkı ayrı', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }];
  const c = F.compute(st), ch = Ch.build(c.plan, { fuel: c.fuel, noSloopMW: c.plan.totals.powerMW - 7 });
  assert.equal(ch.grid.consumptionMW, c.plan.totals.powerMW); assert.equal(ch.grid.sloopExtraMW, 7);
  if (c.fuel) { assert.equal(ch.grid.plants.length, 1); assert.ok(/^[A-Z]$/.test(ch.grid.plants[0].factory));
    const D = require('../shared/data/gamedata.js'), pf = ch.factories.find(f => f.letter === ch.grid.plants[0].factory); D.machines[c.fuel.gen].cost.forEach(([i, q]) => assert.ok(pf.materials[i] >= q * c.fuel.count, i)); }
});
test('zincir: madenci satırına gerçek düğüm konumu (where) verilir', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; const c = F.compute(Object.assign(st, { maxFactories: 3 }));
  const nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = Ch.build(c.plan, { nodes });
  const m = ch.factories.flatMap(f => f.miners).find(x => nodes[x.item]); assert.deepEqual(m.where, nodes[m.item]);
});
test('taşıma: zincir bağlantısına konumdan mesafe, araç ve adet; karma bölme tam bant + kalan', () => {
  const LG = require('../shared/core/logistics.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }];
  const c = F.compute(Object.assign(st, { maxFactories: 3 })), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = Ch.build(c.plan, { nodes });
  const t = ch.links.filter(l => l.transport); assert.ok(t.length > 0 && t.every(l => l.transport.distanceM >= 0 && l.transport.options.length > 0 && ['bant', 'boru', 'truck', 'train', 'drone'].includes(l.transport.pick)));
  const s = LG.split({ item: 'Desc_Screw_C', rate: 3600 + 300, distanceM: 4000 }); assert.ok(s.belts >= 2 && s.rest.rate > 0 && s.rest.count >= 1);
  assert.equal(LG.split({ item: 'Desc_Screw_C', rate: 50, distanceM: 100 }), null);
});
test('zincir: adım ve madenci makine kimliği taşır, görsel dosyası var', () => {
  const fs = require('fs'), path = require('path'), ch = Ch.build(plan());
  const ids = [...ch.factories.flatMap(f => f.steps.map(s => s.machineId)), ...ch.factories.flatMap(f => f.miners.map(m => m.extractorId)).filter(Boolean)];
  assert.ok(ids.length > 0); ids.forEach(id => assert.ok(fs.existsSync(path.join(__dirname, '../assets/ikon/makine', id + '.png')), id));
});
test('zincir: fabrika yapım malzemesi makine maliyeti x adet toplamı', () => {
  const D = require('../shared/data/gamedata.js'), ch = Ch.build(plan()), f = ch.factories[0], want = {};
  f.steps.forEach(s => (D.machines[s.machineId].cost || []).forEach(([i, a]) => { want[i] = (want[i] || 0) + a * s.count; })); f.miners.forEach(m => ((D.machines[m.extractorId] || {}).cost || []).forEach(([i, a]) => { want[i] = (want[i] || 0) + a * m.count; }));
  assert.deepEqual(f.materials, want); assert.ok(Object.keys(want).length > 0);
});
test('zincir: her fabrikada neden-yer metni; tek banta sığmayan akış uyarısı', () => {
  const ch = Ch.build(plan()); assert.ok(ch.factories.every(f => typeof f.why === 'string' && f.why.length > 10));
  const big = Ch.build(P.plan({ targets: [{ item: 'Desc_Computer_C', rate: 400 }] })); assert.ok(Array.isArray(big.warnings));
  big.warnings.forEach(w => assert.ok(w.type === 'cok-hat' && /paralel hat/.test(w.text)));
});
test('zincir: Depot ve fabrika akışı ayrı satır; fabrikaya giden her akışta araç ve tampon sandık', () => {
  const c = Ch.build(plan(), { depotItems: ['Desc_Motor_C'] }), to = c.factories.flatMap(f => f.sends.flatMap(s => s.to.map(t => ({ s, t }))));
  assert.ok(to.length > 0 && to.every(({ t }) => t.buffer.items > 0 && t.buffer.minutes > 0 && 'transport' in t));
  const m = c.factories.flatMap(f => f.sends).filter(s => s.item === 'Desc_Motor_C'), depot = m.reduce((a, s) => a + s.depot, 0);
  assert.ok(Math.abs(depot - 50) < 1e-6, 'Depot payı yalnız hedef; tüketim payı to[] içinde');
});
test('ops.placeAware: yasaklanan alternatifler fabrikalar arası akışı azaltır, makine artışı sınırlı', () => {
  const F = require('../shared/core/freedom.js'), O = require('../shared/core/ops.js'), st = F.blank(); st.allOpen = true; st.altMinGain = 0; st.targets = [{ item: 'Desc_ModularFrameHeavy_C', rate: 20 }, { item: 'Desc_Computer_C', rate: 10 }];
  const r = O.placeAware(st, { topK: 4, maxSteps: 1 }); assert.ok(r.ok && r.crossAfter <= r.crossBefore + 1e-6 && r.machinesAfter <= r.machinesBefore * 1.1 + 1e-6);
  assert.equal(r.forbid.length, r.steps.length); assert.ok(!st.forbid.length, 'state değişmez');
});
test('taşıma: kamyon/tren seçeneği istasyonu besleyen bant sayısını yazar (hız / en iyi bant)', () => {
  const LG = require('../shared/core/logistics.js'), o = LG.options({ item: 'Desc_IronScrew_C', rate: 5600, distanceM: 4000 }).filter(x => x.mode === 'truck' || x.mode === 'train');
  assert.ok(o.length === 2 && o.every(x => x.feedLines >= 5 && /bant girer/.test(x.detail)));
});
test('zincir: bant/boru parça adedi yalnız bant/boru seçilen bağlantıları sayar', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; const c = F.compute(Object.assign(st, { maxFactories: 3 }));
  const nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = Ch.build(c.plan, { nodes });
  const want = ch.links.filter(l => l.transport && ['bant', 'boru'].includes(l.transport.pick)).length;
  assert.equal(Object.values(ch.parts).reduce((a, e) => a + e.n, 0), want); Object.values(ch.parts).forEach(e => assert.ok(e.pieces > 0));
});
test('zincir: gelen akış için hat sayısı akışı karşılar, hat başına makine toplamı kapsar', () => {
  const ch = Ch.build(plan()), L = require('../shared/core/logistics.js'); let n = 0;
  ch.factories.forEach(f => f.ins.forEach(x => { if (!x.feed) return; n++; const cap = (x.feed.fluid ? L.pipes() : L.belts()).slice(-1)[0].perMin; assert.ok(x.feed.lines * cap >= x.rate - 1e-6); assert.ok(x.feed.perLine * x.feed.lines >= x.feed.machines); }));
  assert.ok(n > 0);
});
test('zincir: Sink yalnız tıkanınca başka üretimi durduran fabrikada kurulur ve akışı karşılar', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; const c = F.compute(st), dep = ch => ch.factories.flatMap(f => f.sends).filter(x => x.depot > 1e-6), mk = o => Ch.build(c.plan, Object.assign({ fuel: c.fuel, fuels: c.fuels, depotItems: ['Desc_Motor_C'] }, o));
  // Motor'u yapan makinenin tek ürünü var: Depot dolunca yalnız zincir kadar çalışır, Sink istemez
  const a = mk(); assert.equal(dep(a).length, 1); assert.ok(!dep(a)[0].sink && !dep(a)[0].sinkBlocked && a.factories.every(f => !f.sink));
  // Depot hızı elle kısılınca artan akmak zorunda
  const b = mk({ depotRates: { Desc_Motor_C: 5 } }), m = dep(b)[0], fb = b.factories.find(f => f.sink); assert.ok(Math.abs(m.overToSink - 15) < 1e-6 && fb.sends.includes(m)); assert.deepEqual(m.sink, { count: 1, mw: 30 });
  assert.equal(b.factories.reduce((q, f) => q + f.machines, 0), a.factories.reduce((q, f) => q + f.machines, 0) + 1);
  // Plastic yapan makine Heavy Oil Residue da verir: Plastic tıkanırsa Petroleum Coke de durur
  const items = ['Desc_Plastic_C', 'Desc_PetroleumCoke_C'], p = Ch.build(P.plan({ targets: [{ item: items[0], rate: 3000 }, { item: items[1], rate: 4500 }], standardOnly: true }), { depotItems: items }), f = p.factories.find(x => x.sends.some(s => s.item === items[0]));
  assert.ok(f.sends.every(s => s.overToSink < 1e-6)); f.sends.filter(s => s.depot > 1e-6).forEach(s => assert.ok(s.sink.count * 1200 >= s.depot && s.sink.mw === 30 * s.sink.count)); assert.ok(f.sink.count * 1200 >= f.sink.perMin && f.sink.perMin >= 3000);
});
test('zincir: Depot hızı elle belirlenir, fazlası Sink\'e, Uploader başına 240/dk', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; const c = F.compute(st), item = 'Desc_Motor_C';
  const base = Ch.build(c.plan, { depotItems: [item] }).factories.flatMap(f => f.sends).find(x => x.item === item && x.depot > 1e-6);
  const ch = Ch.build(c.plan, { depotItems: [item], depotRates: { [item]: base.depot / 2 } }), x = ch.factories.flatMap(f => f.sends).find(y => y.item === item && y.depotMax > 1e-6);
  assert.ok(Math.abs(x.depot - base.depot / 2) < 1e-6 && Math.abs(x.overToSink - base.depot / 2) < 1e-6); assert.equal(x.uploaders, Math.ceil(x.depot / 240)); assert.ok(x.fillMin > 0);
  const big = Ch.build(c.plan, { depotItems: [item], depotRates: { [item]: 1e9 } }).factories.flatMap(f => f.sends).find(y => y.item === item && y.depotMax > 1e-6); assert.equal(big.overToSink, 0);
});
test('zincir: yüksekteki su paketleme adımı alır', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Plastic_C', rate: 60 }]; st.maxFactories = 3; const c = F.compute(st);
  const ch = Ch.build(c.plan, { maxFactories: 3, waterMaxKm: 0.001 }), w = ch.factories.filter(f => f.waterLift && f.waterLift.ok);
  for (const f of w) { assert.equal(!!f.waterPack, f.waterLift.verdict === 'yuksek' || f.waterLift.distM / 1000 > 0.002); if (f.waterPack) assert.ok(f.waterPack.packagers >= f.waterPack.unpackagers); }
});
test('zincir: su farkı hat üstü tepeden hesaplanır ve yüksekse paketleme alır (uçtan uca)', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Cement_C', rate: 120 }]; st.maxFactories = 3; const c = F.compute(st);
  const nodes = Object.fromEntries(((c.modules && c.modules.modules) || []).flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList]));
  const w = Ch.build(c.plan, { maxFactories: 3, nodes }).factories.filter(f => f.waterLift && f.waterLift.ok); assert.ok(w.length > 0);
  for (const f of w) { const l = f.waterLift; assert.ok(Math.abs(l.dzM - (Math.max(l.groundZM, l.ridgeZM == null ? -Infinity : l.ridgeZM) - l.waterZM)) < 1e-9); assert.equal(!!f.waterPack, l.verdict === 'yuksek' || l.distM / 1000 > 4); }
});
test('paketleme: Packager/Unpackager fabrikanın makine, güç ve malzemesine girer', () => {
  const D = require('../shared/data/gamedata.js'), d = D.SFData || D, F = require('../shared/core/freedom.js'), Ch = require('../shared/core/chain.js');
  const st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; const c = F.compute(st);
  const nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList]));
  const fs = Ch.build(c.plan, { nodes, waterMaxKm: 0.001 }).factories.filter(f => f.waterPack);
  assert.ok(fs.length > 0, 'uzak su eşiğiyle en az bir fabrikada paketleme');
  fs.forEach(f => { const n = f.packSteps.reduce((a, x) => a + x.count, 0), base = f.steps.reduce((a, s) => a + s.count, 0) + f.miners.reduce((a, m) => a + m.count + (m.press || 0), 0) + (f.sink ? f.sink.count : 0); assert.equal(n, f.waterPack.packagers + f.waterPack.unpackagers); assert.equal(f.machines, base + n); assert.ok(f.powerMW >= n * d.machines.Build_Packager_C.mw); assert.ok(f.materials.Desc_Plastic_C >= 10 * n); });
});
test('paketleyici hızı: %200 paketleyici sayısını azaltır', () => {
  const F = require('../shared/core/freedom.js'), Ch = require('../shared/core/chain.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; const c = F.compute(st);
  const nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), n = pc => Ch.build(c.plan, { nodes, waterMaxKm: 0.001, packClock: pc }).factories.filter(f => f.waterPack).reduce((a, f) => a + f.waterPack.packagers + f.waterPack.unpackagers, 0);
  assert.ok(n(1) > 0 && n(2) < n(1), n(1) + ' -> ' + n(2));
});
test('santral hızı: %200 santral sayısını azaltır', () => {
  const F = require('../shared/core/freedom.js'), cnt = g => { const st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 40 }]; st.genClock = g; return F.compute(st).fuels.reduce((a, x) => a + x.count, 0); };
  assert.ok(cnt(2) < cnt(1), cnt(1) + ' -> ' + cnt(2));
});
test('merkez + uydu: akışkan hammaddeden türeyen tarifler kaynağında, geri kalan tek merkezde', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Plastic_C', rate: 60 }, { item: 'Desc_ModularFrame_C', rate: 5 }]; st.maxFactories = 0;
  const c = F.compute(st), ch = require('../shared/core/chain.js').build(c.plan, { hub: true }), off = require('../shared/core/chain.js').build(c.plan, { hub: false });
  assert.ok(c.ok); const hub = ch.factories[0]; assert.ok(hub.hub && /Merkez/.test(hub.name));
  const sat = ch.factories.slice(1); assert.ok(sat.length >= 1 && sat.every(f => f.miners.every(m => ['Liquid', 'Gas'].includes(require('../shared/data/gamedata.js').items[m.item].f) || m.item === 'Desc_Water_C')), 'uydular yalnız akışkan hammadde');
  const count = x => x.factories.reduce((a, f) => a + f.steps.length, 0); assert.equal(count(ch), count(off)); // hiçbir tarif kaybolmaz ya da çoğalmaz
  assert.ok(ch.factories.length <= 3);
});
test('madenden fabrikaya taşıma: düğüm mesafesi ve konum geçersiz kılma (posOverride)', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList]));
  const a = CH.build(c.plan, { hub: true, nodes }), f = a.factories[0]; assert.ok(f.rawIn.length && f.rawIn.every(x => x.nodes >= 1 && x.maxM >= x.avgM && x.pick));
  const b = CH.build(c.plan, { hub: true, nodes, posOverride: { A: { x: f.pos.x + 500000, y: f.pos.y } } }); // 5 km doğuya
  assert.equal(b.factories[0].pos.x, f.pos.x + 500000); assert.ok(b.factories[0].rawIn[0].maxM > f.rawIn[0].maxM || b.factories[0].rawIn[0].avgM !== f.rawIn[0].avgM);
});
test('merkez yeri: arazi karolarından en düz yer seçilir (pürüz, düğüm merkezinden daha az), elle yer verilince korunur', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), W = require('../shared/core/world.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }, { item: 'Desc_Plastic_C', rate: 30 }]; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList]));
  const off = CH.build(c.plan, { hub: true, nodes, noTerrain: true }).factories[0], on = CH.build(c.plan, { hub: true, nodes }).factories[0];
  assert.ok(on.hub && on.site); const q0 = W.roughness(off.pos.x, off.pos.y, on.site.sizeM); if (q0 && on.site.auto) assert.ok(on.site.roughM <= q0.roughM, 'seçilen yer merkezden daha düz olmalı');
  assert.ok(on.site.auto ? Math.hypot(on.pos.x - off.pos.x, on.pos.y - off.pos.y) <= 3000 * 100 + 1 : true);
  const man = CH.build(c.plan, { hub: true, nodes, posOverride: { A: { x: 1000, y: 2000 } } }).factories[0]; assert.deepEqual(man.pos, { x: 1000, y: 2000 });
});
test('merkez + uydu: azot merkeze tek boruyla gelir, malzeme kuyuya gidip gelmez; gaz çok boru isterse tarif kuyunun yanına geçer', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), st = F.blank(); st.fuelInPlan = false; st.targets = [{ item: 'Desc_CoolingSystem_C', rate: 6 }, { item: 'Desc_Plastic_C', rate: 60 }];
  const c = F.compute(st), N = 'Desc_NitrogenGas_C', on = CH.build(c.plan, { hub: true }), one = CH.build(c.plan, { hub: true, maxFactories: 1 }), cnt = x => x.factories.reduce((a, f) => a + f.steps.length, 0);
  const at = x => x.factories.find(f => f.miners.some(m => m.item === N)); assert.ok(at(on).hub, 'az azot: merkezde işlenir'); assert.ok(!on.links.some(l => l.item === N), 'azot fabrikalar arası taşınmamalı');
  const big = F.compute(Object.assign({}, st, { targets: [{ item: 'Desc_CoolingSystem_C', rate: 200 }, { item: 'Desc_Plastic_C', rate: 60 }] })), far = CH.build(big.plan, { hub: true }); assert.ok(!at(far).hub && at(far).steps.length >= 1 && !far.links.some(l => l.item === N), 'çok azot: kuyunun yanında işlenir, gaz taşınmaz');
  assert.equal(one.factories.length, 2); assert.equal(cnt(one), cnt(on));
});
test('alan ihtiyacı: makine tabanı + koridor; tüm üretim makinelerinin ölçüsü var', () => {
  const CH = require('../shared/core/chain.js'), D = require('../shared/data/gamedata.js'), a = CH.areaOf([['Build_ConstructorMk1_C', 10]]); assert.equal(a.netM2, 800); assert.ok(a.grossM2 > a.netM2);
  assert.deepEqual(CH.areaOf([...new Set(D.recipes.map(r => r.m).filter(Boolean))].map(m => [m, 1])).missing, []);
});
test('merkez yeri taşıma hesabından önce seçilir: bağlantı mesafesi son konumlarla aynı', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }, { item: 'Desc_Computer_C', rate: 5 }]; st.maxFactories = 3;
  const c = F.compute(st), ex = c.modules.modules.flatMap(m => m.extractors || []), nodes = Object.fromEntries(ex.filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = CH.build(c.plan, { hub: true, nodes }), P = Object.fromEntries(ch.factories.map(f => [f.letter, f.pos]));
  assert.ok(ch.links.length); ch.links.forEach(l => { const a = P[l.from], b = P[l.to], d = l.transport.distanceM; assert.ok(Math.abs(d - require('../shared/core/world.js').lineM(a, b)) < 1e-6 && d >= Math.hypot(a.x - b.x, a.y - b.y) / 100 - 1e-6); });
  c.plan.raw.filter(r => r.item !== 'Desc_Water_C').forEach(r => assert.ok(nodes[r.item] && nodes[r.item].length, r.item + ' için düğüm listesi yok'));
});
test('santral suyu santralin fabrikasında: çıkarıcı ve su kararı fabrikanın kendi kullanımına göre', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 40 }, { item: 'Desc_Plastic_C', rate: 60 }]; st.fuelGen = 'Build_GeneratorCoal_C'; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = CH.build(c.plan, { hub: true, nodes, fuel: c.fuel, fuels: c.fuels });
  const pw = ch.grid.plants.reduce((a, p) => a + p.water, 0), h = ch.factories.find(f => f.letter === ch.grid.plants[0].factory), own = f => f.steps.reduce((a, s) => a + s.water, 0) + ch.grid.plants.filter(p => p.factory === f.letter).reduce((a, p) => a + p.water, 0);
  assert.ok(pw > 0); assert.ok(Math.abs(h.waterLift.perMin - own(h)) < 1e-6);
  const w = f => (f.miners.find(m => m.item === 'Desc_Water_C') || { rate: 0 }).rate, tot = ch.factories.reduce((a, f) => a + w(f), 0), totOwn = ch.factories.reduce((a, f) => a + own(f), 0); ch.factories.forEach(f => assert.ok(Math.abs(w(f) / tot - own(f) / totOwn) < 1e-9, f.letter));
});
test('ortak tren ağı: ray ayrı hatlardan uzun değil, vagonlar akışı taşır, dönüş aynı treni kullanır', () => {
  const LG = require('../shared/core/logistics.js'), P = { A: { x: 0, y: 0 }, B: { x: 300000, y: 0 }, C: { x: 600000, y: 0 } }, one = [{ from: 'A', to: 'B', item: 'Desc_IronPlate_C', rate: 900 }], fl = [...one, { from: 'A', to: 'C', item: 'Desc_IronPlate_C', rate: 900 }, { from: 'B', to: 'C', item: 'Desc_IronPlate_C', rate: 900 }], n = LG.railNet(P, fl);
  assert.equal(n.edges.length, 2); assert.ok(n.railM < n.separateM);
  n.lines.forEach(l => { l.items.forEach(i => assert.ok(i.cars * 32 * LG.stackOf(i.item) * 60 / l.roundTripSec >= i.rate - 1e-6)); assert.ok(l.trains * 4 >= l.cars); });
  assert.equal(LG.railNet(P, [...one, { from: 'B', to: 'A', item: 'Desc_IronPlate_C', rate: 900 }]).trains, LG.railNet(P, one).trains); assert.equal(LG.railNet(P, []).trains, 0);
  assert.ok(LG.railNet(P, [{ from: 'A', to: 'B', item: 'Desc_LiquidOil_C', rate: 4125 }]).lines[0].cars * 1200 >= 4125, 'sıvı peronu 2 boru x 600');
});
test('su paketleme: kutu döngüsü malzemeye girer; ek güç (extraMW) santral sayısını artırır', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), st = F.blank(); st.targets = [{ item: 'Desc_Plastic_C', rate: 60 }, { item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = CH.build(c.plan, { nodes, fuel: c.fuel, fuels: c.fuels, waterMaxKm: 1e-6 }), f = ch.factories.find(x => x.waterPack);
  assert.ok(f && f.waterPack.transport.pick); if (f.waterPack.canisters) assert.ok(f.materials.Desc_FluidCanister_C >= f.waterPack.canisters);
  const cnt = x => x.fuels.reduce((a, g) => a + g.count, 0); assert.ok(cnt(F.compute(Object.assign({}, st, { extraMW: 2000 }))) > cnt(c));
});
test('madenci adedi gerçek düğüm listesinden: kart, güç ve malzeme aynı sayıyı kullanır', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), D = require('../shared/data/gamedata.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 60 }]; st.maxFactories = 3; st.fuelInPlan = false;
  const c = F.compute(st), ex = c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList && e.short < 1e-6), nodes = Object.fromEntries(ex.map(e => [e.item, e.nodeList])), ms = CH.build(c.plan, { hub: true, nodes }).factories.flatMap(f => f.miners);
  const ore = ms.filter(m => m.where); assert.ok(ore.length >= 2); ore.forEach(m => { assert.equal(m.count, m.where.length, m.item); const e = ex.find(x => x.item === m.item); assert.ok(Math.abs(m.powerMW - e.powerMW) < 1e-6 * e.powerMW + 1e-9, m.item + ' gücü'); assert.equal(m.shards, e.shards); });
  ms.forEach(m => assert.ok(D.machines[m.extractorId], m.item + ' çıkarıcı kimliği yok'));
});
test('kömür santrali sınırı: en çok 32, kalan güç Yakıttan; Yakıt açık değilse sınır uygulanmaz', () => {
  const F = require('../shared/core/freedom.js'), run = x => { const st = Object.assign(F.blank(), x); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 40 }, { item: 'Desc_ModularFrameHeavy_C', rate: 60 }]; return F.compute(st); }, n = (c, g) => c.fuels.filter(f => f.gen === g).reduce((a, f) => a + f.count, 0), K = 'Build_GeneratorCoal_C', Y = 'Build_GeneratorFuel_C';
  assert.equal(F.blank().coalMax, 32); const a = run({ coalMax: null }), b = run({ coalMax: 32 }); assert.ok(n(a, K) > 32, 'örnek plan sınırı aşmalı: ' + n(a, K)); assert.equal(n(b, K), 32); assert.ok(n(b, Y) > n(a, Y)); assert.ok(b.fuelGapMW < 1e-6);
  assert.ok(n(run({ coalMax: 1, fuelGen: K }), K) > 1, 'elle kömür seçiminde sınır yok');
});
test('su: boru hattı miktarı = çıkarıcıların verdiği; yan ürün su iki kez sayılmaz', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), W = 'Desc_Water_C', st = F.blank(); st.targets = [{ item: 'Desc_AluminumIngot_C', rate: 240 }]; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = CH.build(c.plan, { hub: true, nodes, fuel: c.fuel, fuels: c.fuels });
  assert.ok(c.plan.rows.some(r => r.outputs.some(o => o.item === W)), 'örnekte yan ürün su olmalı'); let tot = 0;
  ch.factories.forEach(f => { const m = f.miners.find(x => x.item === W); if (!m) return assert.equal(f.waterLift, null); tot += m.rate; if (f.waterLift) assert.ok(Math.abs(f.waterLift.perMin - m.rate) < 1e-6, f.letter); });
  assert.ok(Math.abs(tot - c.plan.raw.find(r => r.item === W).rate) < 1e-3);
});
test('maden durakları: düğüm payları toplamı korunur, düğüm-durak hattı malzemeye girer, tren payı süreyi uzatır', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), LG = require('../shared/core/logistics.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 60 }, { item: 'Desc_Plastic_C', rate: 200 }]; st.maxFactories = 3;
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), ch = CH.build(c.plan, { hub: true, nodes }), raw = ch.factories.flatMap(f => f.rawIn);
  assert.ok(raw.length >= 3); raw.forEach(x => { assert.ok(Math.abs(x.stations.reduce((a, s) => a + s.rate, 0) - x.rate) < 1e-6, x.item); assert.equal(x.stations.reduce((a, s) => a + s.nodes, 0), x.nodes); });
  assert.ok(Math.abs(ch.feed.m - raw.flatMap(x => x.stations).reduce((a, s) => a + s.feedM, 0)) < 1e-6); assert.ok(ch.feed.m > 0 && Object.values(ch.feed.items).every(n => n > 0));
  const P = { A: { x: 0, y: 0 }, B: { x: 300000, y: 0 } }, fl = [{ from: 'A', to: 'B', item: 'Desc_IronPlate_C', rate: 900 }], a = LG.railNet(P, fl, { margin: 0 }), b = LG.railNet(P, fl); assert.ok(b.lines[0].roundTripSec > a.lines[0].roundTripSec);
  assert.ok(Math.abs(b.edges[0].everySec - b.lines[0].roundTripSec / b.lines[0].trains) < 1e-9);
});
test('altyapı: ray, durak ve tren adedi ağdan türer, malzeme birim maliyet x adet, elektrik istasyon + lokomotiften', () => {
  const LG = require('../shared/core/logistics.js'), IN = require('../shared/core/infra.js'), I = require('../shared/data/infra.js'), P = { A: { x: 0, y: 0 }, B: { x: 300000, y: 0 } };
  const run = fl => { const rail = LG.railNet(P, fl), x = IN.build({ rail, links: [], factories: [] }); return { rail, x, n: id => (x.rows.find(r => r.id === id) || { count: 0 }).count }; };
  const one = run([{ from: 'A', to: 'B', item: 'Desc_IronPlate_C', rate: 900 }]), both = run([{ from: 'A', to: 'B', item: 'Desc_IronPlate_C', rate: 900 }, { from: 'B', to: 'A', item: 'Desc_Water_C', rate: 600 }]);
  assert.equal(one.n('rail'), 2 * Math.ceil(one.rail.railM / 12)); assert.equal(one.n('loco'), one.rail.trains); assert.equal(one.n('platformFluid'), 0);
  assert.ok(both.n('station') > one.n('station') && both.n('platformFluid') > 0, 'dönüş akışı ayrı durak ister');
  const steel = both.x.rows.reduce((s, r) => s + (I.parts[r.id].cost.find(c => c[0] === 'Desc_SteelPipe_C') || [0, 0])[1] * r.count, 0); assert.equal(both.x.items.Desc_SteelPipe_C, steel);
  { const l = one.rail.lines[0], fix = 50 * one.n('station') + one.n('loco') * 67.5, plat = one.x.mw - fix; assert.ok(plat > 0 && plat < 50 * one.n('platform'), 'platform yalnız yüklerken 50 MW'); assert.ok(Math.abs(plat - one.n('platform') * (0.1 + 49.9 * 27.08 * 2 / (l.everySec * one.n('station')))) < 1e-6); } assert.ok(one.x.peakMW > one.x.mw);
  const none = IN.build({ rail: LG.railNet({}, []), links: [], factories: [] }); assert.equal(none.rows.length, 0); assert.equal(none.mw, 0);
});
test('tüm haritada yer seçimi: kurulu düğüm ve bina atlanır, elle yer korunur, seçilen yer daha düşük cezalı, fabrikalar çakışmaz', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), W = require('../shared/core/world.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 60 }, { item: 'Desc_Plastic_C', rate: 200 }];
  const c = F.compute(st), o = { hub: true, place: true }, a = CH.build(c.plan, o), P = a.placement, ids = x => Object.values(x.nodes).flat().map(n => n.i);
  assert.ok(P && a.factories.length >= 2); a.factories.forEach((f, i) => assert.deepEqual(f.pos, P.pos[i])); assert.ok(ids(P).every(i => ['node', 'frackingSatellite'].includes(W.nodes[i].type)), 'kuyu merkezi madenci düğümü sayılmaz');
  const s = a.factories.map(f => f.site.sizeM), d = Math.max(Math.abs(P.pos[0].x - P.pos[1].x), Math.abs(P.pos[0].y - P.pos[1].y)) / 100; assert.ok(d >= Math.min(...s));
  c.plan.raw.filter(r => P.nodes[r.item]).forEach(r => assert.ok(P.short[r.item] < 1e-6, r.item));
  const far = CH.build(c.plan, { ...o, posOverride: { A: { x: P.pos[0].x > 0 ? -200000 : 300000, y: 0 } } }); assert.deepEqual(far.placement.pos[0], far.factories[0].pos); assert.ok(far.placement.cost > P.cost);
  try { W.setBlocked(ids(P)); const b = CH.build(c.plan, o).placement; assert.ok(ids(b).every(i => !ids(P).includes(i)), 'kullanılan düğüm yeniden önerilmez'); } finally { W.setBlocked([]); }
  // Ceza karşılaştırması temel ağırlıklarla (quick): 9 durumluk dayanıklı seçim temel ağırlıkta en ucuzunu seçmek zorunda değil.
  const q = CH.build(c.plan, { ...o, quick: true }).placement; try { W.setBlocked(ids(q)); assert.ok(CH.build(c.plan, { ...o, quick: true }).placement.cost >= q.cost - 1e-6, 'ikinci en iyi seçim'); } finally { W.setBlocked([]); }
  const occ = Array.from({ length: 20 }, () => P.pos[0]), n = CH.build(c.plan, { ...o, occupied: occ }).placement; assert.ok(Math.hypot(n.pos[0].x - P.pos[0].x, n.pos[0].y - P.pos[0].y) > 0, 'kurulu binanın üstüne gelmez');
});
test('köprü: düz zeminde ayak yok, çukurda boşluk kadar; eğim sınırı aşılmaz', () => {
  const { bridge } = require('../shared/core/infra.js'); assert.ok(bridge([5, 5, 5, 5], 100).every(g => g === 0)); assert.deepEqual(bridge([100, 0, 100], 100), [0, 85, 0]);
  const z = [0, 60, 10, 0, 90], g = bridge(z, 100), h = z.map((v, i) => v + g[i]); h.slice(1).forEach((v, i) => assert.ok(Math.abs(v - h[i]) <= 15 + 1e-9)); assert.ok(g.every(x => x >= 0));
});
test('yer seçimi ağırlıklara dayanıklı: 9 durumda en kötü kayıp hızlı seçimden fazla değil; kuyu merkezi hiçbir motorda düğüm değil', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), W = require('../shared/core/world.js'), st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 60 }, { item: 'Desc_Plastic_C', rate: 200 }]; st.maxFactories = 3;
  const c = F.compute(st), q = CH.build(c.plan, { hub: true, place: true, quick: true }).placement, p = CH.build(c.plan, { hub: true, place: true }).placement; assert.equal(p.scenarios, 9); assert.ok(p.worst >= 0 && p.cost >= q.cost - 1e-9);
  const idx = c.modules.modules.flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i)); assert.ok(idx.length && idx.every(i => W.minable(W.nodes[i])));
});
test('üretim hatları: her adım ve madenci tek hatta, hattın dışından gelen girdi tam, küçük fabrika bölünmez', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), LN = require('../shared/core/lines.js'), D = require('../shared/data/gamedata.js'), st = F.blank(); st.allOpen = true; st.targets = [{ item: 'Desc_SpaceElevatorPart_9_C', rate: 1 }, { item: 'Desc_ComputerSuper_C', rate: 2 }, { item: 'Desc_ModularFrameHeavy_C', rate: 5 }];
  Object.keys(LN.OF).forEach(i => assert.ok(D.items[i], 'bilinmeyen eşya ' + i));
  const fs = CH.build(F.compute(st).plan, { hub: true }).factories, hub = fs.find(f => f.steps.length > 10), ls = LN.split(hub); assert.ok(ls.length > 3 && ls.every(l => l.title && l.steps.length < hub.steps.length));
  fs.forEach(f => { const L = LN.split(f); if (f.steps.length <= 10) assert.equal(L.length, 1); assert.deepEqual(L.flatMap(l => l.steps.map(x => x.n)).sort((a, b) => a - b), f.steps.map(x => x.n)); assert.deepEqual(L.flatMap(l => l.miners).sort((a, b) => a - b), f.miners.map((_, k) => k));
    const sum = (k, fab) => L.flatMap(l => l[k]).filter(x => k === 'outs' || !!x.letter === fab).reduce((a, x) => a + x.rate, 0); assert.ok(Math.abs(sum('ins', false) - sum('outs')) < 1e-6 * (1 + sum('outs')), 'hatlar arası gelen = giden'); });
  const iron = ls.find(l => l.id === 'demir'); assert.ok(iron.steps.every(x => /^Desc_Iron|^Desc_ModularFrame_C/.test(x.out[0].item)));
  const S = LN.stages(fs), jobs = S.byFac[hub.letter]; assert.deepEqual(jobs.flatMap(j => j.steps.map(x => x.n)).sort((a, b) => a - b), hub.steps.map(x => x.n)); assert.ok(jobs.every((j, i) => !i || j.tier >= jobs[i - 1].tier), 'işler Tier sırasında');
  // Bir adım, girdisinin en erken üretilebildiği Tier'dan önce gelemez.
  fs.forEach(f => f.steps.forEach(x => x.in.forEach(i => { const p = fs.flatMap(q => q.steps.filter(y => y.out.some(o => o.item === i.item)).map(y => S.tier[q.letter + y.n])); if (p.length) assert.ok(S.tier[f.letter + x.n] >= Math.min(...p)); })));
});
test('azot kuyusu: hız, güç ve Power Shard kuyunun tek Pressurizer\'ında; çıkarıcılar aynı hızda ve güçsüz; bina ve malzeme sayılır', () => {
  const D = require('../shared/data/gamedata.js'), W = require('../shared/core/world.js'), F = require('../shared/core/freedom.js'), N = 'Desc_NitrogenGas_C', PR = D.machines.Build_FrackingSmasher_C;
  const c = F.compute(Object.assign(F.blank(), { clock: 2.5, minerClock: 2.5, targets: [{ item: 'Desc_ModularFrameFused_C', rate: 20 }] })), ch = Ch.build(c.plan, { place: true, quick: true, hub: true, minerClock: 2.5 }), f = ch.factories.find(x => x.miners.some(m => m.item === N)), m = f.miners.find(x => x.item === N);
  const cores = W.nodes.filter(n => n.type === 'frackingCore' && n.res === N), wells = {}; m.where.forEach(n => { const k = cores.slice().sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0].i; (wells[k] = wells[k] || []).push(n); });
  const ws = Object.values(wells); assert.equal(m.press, ws.length); ws.forEach(w => { assert.ok(w.every(n => n.clock === w[0].clock && n.clock <= 2.5)); });
  assert.ok(Math.abs(m.where.reduce((a, n) => a + 60 * W.MULT[n.purity] * n.clock, 0) - m.rate) < 1e-6 * m.rate); // toplam verim ihtiyaca eşit
  assert.ok(Math.abs(m.powerMW - ws.reduce((a, w) => a + PR.mw * Math.pow(w[0].clock, PR.exp), 0)) < 1e-6); assert.equal(m.shards, ws.reduce((a, w) => a + Math.ceil(Math.max(0, w[0].clock - 1) / 0.5 - 1e-9), 0));
  assert.ok(f.materials.Desc_ModularFrameHeavy_C >= 25 * ws.length); assert.equal(f.machines, f.steps.reduce((a, s) => a + s.count, 0) + f.miners.reduce((a, x) => a + x.count + (x.press || 0), 0) + (f.sink ? f.sink.count : 0) + (f.packSteps || []).reduce((a, x) => a + x.count, 0));
});
test('yan ürün: depolanmayan katı fazlası fabrikanın Sink\'ine gider, Sink bina ve güç olarak sayılır', () => {
  const D = require('../shared/data/gamedata.js'), p = P.plan({ targets: [{ item: 'Desc_Plastic_C', rate: 200 }], standardOnly: true }), f = Ch.build(p, {}).factories.find(x => x.sink && x.sink.byProducts.length), left = p.surplus[0];
  assert.ok(f && left); const s = f.sends.find(x => x.item === left.item); assert.ok(Math.abs(s.overToSink - left.rate) < 1e-6 && s.depot === 0 && s.left === 0);
  assert.ok(f.sink.count * 1200 >= f.sink.perMin && f.sink.powerMW === 30 * f.sink.count); D.machines.Build_ResourceSink_C.cost.forEach(([i, q]) => assert.ok(f.materials[i] >= q * f.sink.count));
});
test('santral yakıtı artan sayılmaz; reçineden kumaş gibi suyu olan katı adım petrol uydusuna su istetmez', () => {
  const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js'), W = 'Desc_Water_C', FAB = D.recipes.find(r => r.n === 'Alternate: Polyester Fabric');
  const run = forbid => { const c = F.compute(Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, coalMax: 4, forbid, locks: { Desc_Fabric_C: FAB.id }, targets: [{ item: 'Desc_Fabric_C', rate: 10 }, { item: 'Desc_Plastic_C', rate: 200 }, { item: 'Desc_IronPlate_C', rate: 200 }] })); return { c, ch: Ch.build(c.plan, { hub: true, fuel: c.fuel, fuels: c.fuels }) }; };
  const { c, ch } = run(['Recipe_Alternate_Plastic_1_C', 'Recipe_Alternate_RecycledRubber_C']); // döngüsüz: petrol uydusunda sulu başka iş yok
  assert.ok(c.fuels.length > 0); c.fuels.forEach(x => { const f = ch.factories.find(q => q.letter === ch.grid.plants.find(p => p.fuel === x.fuel).factory), sd = f.sends.find(q => q.item === x.fuel); assert.ok(Math.abs(sd.burn - x.rate) < 1e-6 && sd.left < 1e-3 * x.rate, x.fuel); assert.ok(!f.sink || f.sink.byProducts.every(b => b.item !== x.fuel)); });
  const fab = ch.factories.find(f => f.steps.some(s => s.id === FAB.id)); assert.ok(fab.hub); ch.factories.filter(f => !f.hub && !f.steps.some(s => s.water > 0) && !ch.grid.plants.some(p => p.factory === f.letter && p.water > 0)).forEach(f => assert.ok(!f.miners.some(m => m.item === W)));
  // Recycled Rubber ve Recycled Plastic varsa döngüyü atık reçineden başlatan makine uyduya zaten su ister: döngünün yanında kalır
  const q = run([]).ch.factories, at = id => q.find(f => f.steps.some(s => s.id === id)), aid = at('Recipe_ResidualPlastic_C') || at('Recipe_ResidualRubber_C'); assert.ok(aid && !aid.hub && aid === at('Recipe_Alternate_Plastic_1_C') && aid.miners.some(m => m.item === W));
});
test('su çıkarıcısı fabrika başına kendi hızında; güç çarpanı madenci, su, Sink ve altyapıyı da çarpar', () => {
  const F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), D = require('../shared/data/gamedata.js'), W = 'Desc_Water_C', P = D.machines.Build_WaterPump_C;
  const s = Object.assign(F.blank(), { targets: [{ item: 'Desc_AluminumPlate_C', rate: 90 }, { item: 'Desc_Plastic_C', rate: 200 }, { item: 'Desc_Motor_C', rate: 30 }], clock: 2.5, evenClock: true, minerClocks: { [W]: 2.5 } }), p = F.compute(s).plan;
  const run = powerMult => CH.build(Object.assign({}, p, { opts: Object.assign({}, p.opts, { powerMult }) }), { hub: true, place: true, quick: true, minerClock: 1, minerClocks: { [W]: 2.5 }, depotItems: s.targets.map(t => t.item) }), a = run(1), b = run(2), wat = x => x.factories.flatMap(f => f.miners.filter(m => m.item === W)), n = wat(a); assert.ok(n.length > 1, 'suyu birden çok fabrika kullanır');
  n.forEach(m => { const ck = m.rate / m.count / 120; assert.ok(ck <= 2.5 + 1e-9 && m.count === Math.ceil(m.rate / 300 - 1e-9)); assert.equal(m.shards, m.count * Math.max(0, Math.ceil((ck - 1) / 0.5 - 1e-9))); assert.ok(Math.abs(m.powerMW - m.count * P.mw * Math.pow(ck, P.exp || 1.321929)) < 1e-6); });
  const sum = x => [x.factories.flatMap(f => f.miners).reduce((t, m) => t + m.powerMW, 0), x.factories.reduce((t, f) => t + (f.sink ? f.sink.powerMW : 0), 0), x.infra.mw]; sum(a).forEach((v, i) => assert.ok(Math.abs(sum(b)[i] - 2 * v) < 1e-6 * (1 + v), i + ': ' + v + ' ' + sum(b)[i]));
});
