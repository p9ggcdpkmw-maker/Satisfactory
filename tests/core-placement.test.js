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
test('boru en çok %95 dolar: büyük kademe, paralel hat ve tek makinenin borusu; bantta pay yok', () => {
  const L = require('../shared/core/logistics.js'), M = require('../shared/core/machine.js'), D = require('../shared/data/gamedata.js'), of = (i, v) => { const c = L.pathCost(i, v, 1000); return c.tier.slice(-1) + 'x' + c.lines; };
  assert.deepEqual([285, 286, 570, 571, 1787.5].map(v => of('Desc_Water_C', v)), ['1x1', '2x1', '2x1', '2x2', '2x4']); assert.deepEqual([1200, 1201].map(v => of('Desc_IronPlate_C', v)), ['6x1', '6x2']);
  D.recipes.filter(r => D.machines[r.m]).forEach(r => { for (let k = 0; k <= (D.machines[r.m].sloops || 0); k++) { const c = M.maxClock(r, k, 2.5), f = k ? 1 + k / D.machines[r.m].sloops : 1; [...r.i.map(x => [x, 1]), ...r.o.map(x => [x, f])].forEach(([[i, a], q]) => assert.ok(a * 60 / r.t * c * q <= (D.items[i].f === 'Solid' ? 1200 : 570) + 1e-6, r.n + ' ' + k)); } });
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
test('düğüm seçimi: bütün alt kümelerin en ucuzu; nasılsa gidilen saf düğümler yetiyorsa yakındaki fakirler boşa kurulmaz', () => {
  const PL = require('../shared/core/placement.js'), W = require('../shared/core/world.js'), e = { item: 'Desc_OreCopper_C', extractor: 'Build_MinerMk3_C' }, K = PL.K, node = (i, km, purity) => ({ i, x: km * 1e5, y: 0, purity }), at = { x: 0, y: 0 };
  const cu = [node(0, 0.3, 'impure'), node(1, 0.4, 'impure'), node(2, 0.8, 'pure'), node(3, 1, 'pure')], got = PL.pick({ ...e, rate: 1774 }, cu, at, 2.5, K); // saf düğüm 1.140, fakir 300 verir
  assert.deepEqual(got.order.map(n => n.i), [2, 3]); assert.equal(got.n, 2); assert.equal(got.short, 0);
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, max = n => Math.min(W.MULT[n.purity] * 240 * 2.5, 1140), key = n => n.x / 1e5 + K.purityKm / W.MULT[n.purity];
  for (let t = 0; t < 40; t++) {
    const ns = Array.from({ length: 8 }, (_, i) => node(i, 0.1 + 2 * rnd(), ['impure', 'normal', 'pure'][Math.floor(rnd() * 3)])).sort((a, b) => key(a) - key(b)), rate = 200 + 2300 * rnd(); let low = Infinity; if (ns.reduce((a, n) => a + max(n), 0) < rate) continue;
    for (let m = 1; m < 256; m++) { let rem = rate, c = 0; ns.forEach((n, i) => { if (!(m >> i & 1)) return; const v = Math.min(rem, max(n)); rem -= v; c += key(n) + K.node + K.shard * Math.max(0, Math.ceil((v / (W.MULT[n.purity] * 240) - 1) / 0.5 - 1e-9)); }); if (rem <= 1e-9) low = Math.min(low, c); }
    assert.ok(Math.abs(PL.pick({ ...e, rate }, ns, at, 2.5, K).cost - low) < 1e-9, `${t}: ${rate}`);
  }
});
