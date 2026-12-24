// Ek fabrika (planner/index.html?plan=ek): gömülü plan güncel motorla aynı mı, her eşya bir yerde üretiliyor mu, atık birikiyor mu, ana planla çakışıyor mu?
// Motor, veri ya da ana plan değişip bu test düşerse: tools/ek-plan.py, ardından node tools/hazir-plan.cjs <sonuç.json> --ek
const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../shared/data/gamedata.js'), F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), W = require('../shared/core/world.js'), P = require('../shared/core/planner.js');
const E = require('../shared/data/ek.js'), A = require('../shared/data/hazir-plan.js'), R = require('../shared/data/ek-plan.js'), n = i => D.items[i].n;
const run = (ready, o) => { globalThis.SFReady = ready; const c = F.compute(Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, targets: ready.check.targets, depotExtra: ready.check.depotExtra, aug: ready.aug, sloops: ready.sloops, maxFactories: ready.autoFac.K }, o), { site: ready.site }); assert.ok(c.ok, c.error); return c; };
const chain = (c, o) => CH.build(c.plan, Object.assign({ place: true, hub: true, maxFactories: c.state.maxFactories, minerClock: 2.5, nm: n, railMargin: 0.25, occupied: [], fuel: c.fuel, fuels: c.fuels, aug: c.aug, depotItems: c.state.targets.map(t => t.item).concat(Object.keys(c.state.depotExtra)), nodes: Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])) }, o));
const nodesOf = ch => Object.values(ch.placement.nodes).flat().map(x => x.i).filter(i => i != null).sort((a, b) => a - b);
// önce ana plan: on() tarif listesini büyütür, ana plan yakma tariflerini görmemeli
assert.ok(!E.active && !D.recipes.some(r => r.burn)); const mainCh = chain(run(A)); E.on(); W.setClaimed(R.main.n);
const c = run(R, E.state()), ch = chain(c, { letter0: 3, oneSite: true, hubTitle: 'Ek fabrika', hand: E.HAND, lineItems: E.LINE, areas: R.main.a }), f = ch.factories[0], net = {};
c.plan.rows.forEach(r => { r.outputs.forEach(o => { net[o.item] = (net[o.item] || 0) + o.rate; }); r.inputs.forEach(o => { net[o.item] = (net[o.item] || 0) - o.rate; }); });

test('gömülü ek plan motorla aynı; kendi elektriği en yüksek çekişinin %20 üstünü karşılar, ek santral ve Somersloop istemez', () => {
  assert.equal(c.plan.totals.machines, R.check.machines); assert.equal(Math.round(c.plan.totals.powerMW), R.check.powerMW); assert.deepEqual(c.plan.warnings.filter(w => !w.sink), []);
  assert.deepEqual([...new Set(c.plan.rows.map(r => r.id))].sort(), R.recipes); assert.ok(F.ownMW(c.plan) >= F.peakMW(c.plan) * 1.2); assert.equal(c.fuels.length, 0); assert.ok(c.plan.rows.every(r => !r.sloops));
});
test('makineyle yapılabilen her katı eşya ana planda ya da ek fabrikada birikir (Portable Miner dahil); yalnız ham madde ve atık dışarıda', () => {
  const made = i => c.plan.rows.some(r => r.outputs.some(o => o.item === i)), main = new Set(A.check.targets.map(t => t.item)), T = E.targets([...main]), ek = new Set(T.map(t => t.item)), need = new Set(D.recipes.filter(r => !r.burn).flatMap(r => r.o.map(o => o[0])));
  const out = [...need].filter(i => D.items[i].f === 'Solid' && !D.items[i].fic && !main.has(i) && !ek.has(i)); assert.ok(out.every(i => i in P.RAW || /Waste/.test(i)), out.map(n).join(', '));
  assert.ok(ek.has('BP_ItemDescriptorPortableMiner_C')); assert.deepEqual(T.filter(t => !t.line).map(t => t.item).sort(), R.check.targets.map(t => t.item).sort());
  R.check.targets.forEach(t => assert.ok(net[t.item] >= t.rate * 0.999, n(t.item))); E.LINE.forEach(i => assert.ok(made(i), n(i)));
  ['Desc_Filter_C', 'Desc_HazmatFilter_C'].forEach(i => assert.ok(main.has(i) && !made(i), n(i) + ' yalnız ana planda yapılır'));
});
test('nükleer atığın tamamı harcanır, sıvı artmaz', () => {
  ['Desc_NuclearWaste_C', 'Desc_PlutoniumWaste_C'].concat(Object.keys(net).filter(i => D.items[i].f !== 'Solid' && !(i in P.RAW))).forEach(i => assert.ok(Math.abs(net[i]) < 1e-6, n(i) + ' ' + net[i]));
  assert.ok(f.sends.every(s => !(s.left > 1e-6)), 'kendi çıkışını yiyen tarif (Encased Uranium Cell) artan yazmaz');
});
test('hiçbir satır oyundaki en düşük hızın (%1) altında değil', () => { c.plan.rows.forEach(r => assert.ok(r.exact >= 0.01 * (1 - 1e-6), r.name + ' ' + r.exact)); });
test('ana planın madenini ve yerini kullanmaz; gömülü ana plan bilgisi güncel', () => {
  assert.equal(R.main.k, A.key); assert.deepEqual(R.main.n, nodesOf(mainCh)); R.main.a.forEach((b, i) => { const x = mainCh.factories[i]; assert.deepEqual([b.letter, b.x, b.y], [x.letter, x.pos.x, x.pos.y]); assert.ok(Math.abs(b.sizeM - x.site.sizeM) <= 5); });
  const own = nodesOf(ch); assert.ok(own.length > 8 && own.every(i => !R.main.n.includes(i))); R.main.a.forEach(b => assert.ok(Math.max(Math.abs(f.pos.x - b.x), Math.abs(f.pos.y - b.y)) >= (f.site.sizeM + b.sizeM) * 50, b.letter));
});
test('zincir: tek fabrika (D); elle toplanan kutular, hattın üstündeki sandıklar ve santral adımları işaretli', () => {
  assert.equal(ch.factories.length, 1); assert.equal(f.letter, 'D'); const hand = f.miners.filter(m => m.hand); assert.ok(hand.length && hand.every(m => E.HAND.includes(m.item) && m.rate > 0 && !m.powerMW));
  assert.deepEqual(f.sends.filter(s => s.line).map(s => s.item).sort(), E.LINE.slice().sort()); const pl = f.steps.filter(s => s.supplyMW); assert.equal(pl.length, 2); assert.ok(pl.every(s => !s.powerMW && s.in.some(x => /FuelRod/.test(x.item))));
  assert.ok(mainCh.factories.every(x => x.miners.every(m => !m.hand) && x.steps.every(s => !s.supplyMW) && x.sends.every(s => !s.line)));
});
test('sıvı borusu yokuş çıkıyorsa pompa sayılır: yolda 10 m\'den çok tırmanan petrol borusu; ana planın düz yolları ve gaz istemez', () => {
  const roads = x => [...x.factories.flatMap(q => q.rawIn.flatMap(r => r.stations.map(s => ({ item: r.item, s, a: s, b: q.pos })))), ...x.links.map(l => ({ item: l.item, s: l.transport, a: x.factories.find(q => q.letter === l.from).pos, b: x.factories.find(q => q.letter === l.to).pos }))];
  [mainCh, ch].forEach(x => roads(x).forEach(({ item, s, a, b }) => { const m = D.items[item].f === 'Liquid' && s.pick === 'boru' ? W.climb(a, b) : 0; assert.equal(s.pumps || 0, m > 10 ? (s.count || 1) * Math.ceil(m / 50) : 0, n(item)); }));
  const oil = roads(ch).find(r => r.item === 'Desc_LiquidOil_C'); assert.ok(oil.s.pumps > 0 && oil.s.riseM > 10); assert.ok(roads(mainCh).some(r => D.items[r.item].f === 'Gas') && roads(mainCh).every(r => !r.s.pumps));
  assert.equal(ch.infra.rows.find(r => r.id === 'pump').count, roads(ch).reduce((a, r) => a + (r.s.pumps || 0), 0) + (f.waterLift.verdict === 'pompa' ? f.waterLift.pipes : 0));
});
test('kurulum sırası: santral, atığını harcayan adımdan önceki bir Tier\'da kurulmaz', () => {
  const LN = require('../shared/core/lines.js'), S = LN.stages(ch.factories), tier = s => S.tier['D' + s.n]; assert.equal(S.byFac.D.reduce((a, j) => a + j.steps.length, 0), f.steps.length);
  f.steps.filter(s => s.supplyMW).forEach(s => s.out.forEach(o => { const eat = f.steps.filter(x => x.in.some(i => i.item === o.item)); assert.ok(eat.length && eat.some(x => tier(x) <= tier(s)), s.recipe + ' Tier ' + tier(s)); }));
});
