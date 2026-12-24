const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), W = require('../shared/core/world.js'), D = require('../shared/data/gamedata.js');
const id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
const mk = o => Object.assign(F.blank(), { targets: [{ item: id('Computer'), rate: 20 }, { item: id('Heavy Modular Frame'), rate: 10 }] }, o);

test('yer seçimi: taşıma yükü (akış × km) en yüksek kapasiteli bölgeye koymaktan fazla olamaz ve düşer', () => {
  const r = F.compute(mk({})).modules;
  assert.ok(r.load.kmPerMin <= r.load.kmPerMinNaive + 1e-6);
  assert.ok(r.load.kmPerMin < r.load.kmPerMinNaive * 0.9, 'bu planda belirgin kazanç beklenir');
});

test('yer seçimi: bölge modunda her hammadde modülü daire içinde', () => {
  const c = W.centerOf(3, 3), region = { x: c.x, y: c.y, km: 2.5 };
  const r = F.compute(mk({ region })).modules;
  r.modules.filter(m => m.raw.length).forEach(m => assert.ok(m.outsideRegion || W.dist(m.placement, region) <= region.km * 1000 + 1, m.id + ' bölge dışında ve işaretsiz'));
});

test('yer seçimi: kapasite yetmeyen modül uyarılır, yeten bölge varsa o seçilir', () => {
  const r = F.compute(mk({})).modules;
  r.modules.filter(m => m.raw.length).forEach(m => { const cap = W.sites(m.raw[0], { clock: 2.5 }).find(s => s.label === m.placement.cell).capacityPerMin; const need = m.extractors.reduce((s, e) => s + e.rate, 0); assert.equal(!m.shortfall, cap >= need); });
});

test('yer seçimi: bölgede kaynağı olmayan modül yine yerleşir ama bölge dışı uyarısı alır', () => {
  const region = { x: 0, y: 0, km: 0.3 }, r = F.compute(mk({ region })).modules;
  r.modules.forEach(m => assert.ok(m.placement, m.id + ' yerleşimsiz'));
  const out = r.modules.filter(m => m.outsideRegion); assert.ok(out.length > 0);
  out.forEach(m => assert.match(m.placement.why, /bölgede bu kaynak yok/));
});
test('pathCost: bant kademesi hıza göre, 2 m parça, paralel hat', () => {
  const L = require('../shared/core/logistics.js');
  const c = L.pathCost('Desc_IronPlate_C', 100, 1000); // 100/dk -> Mk2 (120/dk), 1 km = 500 parça x 1 Reinforced Iron Plate
  assert.equal(c.lines, 1); assert.equal(c.pieces, 500); assert.equal(c.items.Desc_IronPlateReinforced_C, 500);
  const p = L.pathCost('Desc_IronPlate_C', 2500, 1000); assert.equal(p.lines, 3); // Mk6 1200/dk -> 3 hat
});
test('tek hücre yetmeyen modül için ek hücreler önerilir', () => {
  const P = require('../shared/core/planner.js'), M = require('../shared/core/modules.js');
  const p = P.plan({ targets: [{ item: id('Heavy Modular Frame'), rate: 600 }], explain: false }), r = M.split(p, {});
  const sh = r.modules.filter(m => m.shortfall);
  sh.forEach(m => { assert.ok(Array.isArray(m.extraCells)); assert.ok(m.extraCells.length > 0 || m.cands.length <= 1); });
  r.modules.filter(m => !m.shortfall && m.cands && m.cands.length).forEach(m => assert.deepEqual(m.extraCells, []));
});
test('madenci hızı üst sınırdır: seçilen düğümler ne genel ne eşyaya özel hızı aşar', () => {
  const CH = require('../shared/core/chain.js'), c = F.compute(mk({ targets: [{ item: id('Heavy Modular Frame'), rate: 20 }] })), top = o => Object.fromEntries(Object.entries(CH.build(c.plan, Object.assign({ hub: true, place: true, quick: true }, o)).placement.nodes).map(([i, a]) => [i, Math.max(...a.map(n => n.clock))]));
  assert.ok(Object.values(top({ minerClock: 1 })).every(v => v <= 1 + 1e-9)); const t = top({ minerClock: 2.5, minerClocks: { Desc_OreIron_C: 1 } }); assert.ok(t.Desc_OreIron_C <= 1 + 1e-9 && top({ minerClock: 2.5 }).Desc_OreIron_C > 1);
});
