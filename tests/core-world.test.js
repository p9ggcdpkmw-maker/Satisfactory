const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../shared/core/world.js');
test('düğümler ızgarada: 459 düğüm, 118 fracking uydusu (save sayılarıyla aynı), hepsi 0..7 hücre', () => {
  assert.equal(W.nodes.filter(n => n.type === 'node').length, 459);
  assert.equal(W.nodes.filter(n => n.type === 'frackingSatellite').length, 118);
  W.nodes.forEach(n => assert.ok(n.cell.gx >= 0 && n.cell.gx < 8 && n.cell.gy >= 0 && n.cell.gy < 8, n.cell.label));
});
test('dünya limiti: çarpan toplamı x 600 (Limestone 69300, Iron 92100)', () => {
  assert.equal(W.worldMax('Desc_Stone_C'), 69300); assert.equal(W.worldMax('Desc_OreIron_C'), 92100);
});
test('Grass Fields (X2Y0) başlangıç bölgesinde demir bulunur; biyom adayı Grass Fields', () => {
  const s = W.sites('Desc_OreIron_C'); const g = s.find(x => x.label === 'X2Y0');
  assert.ok(g && g.biomes.includes('Grass Fields'));
  assert.ok(s[0].capacityPerMin >= s[s.length - 1].capacityPerMin);
});
test('hücre merkezi kendi hücresine düşer; uzaklık simetrik', () => {
  const c = W.centerOf(3, 4); assert.equal(W.cellOf(c.x, c.y).label, 'X3Y4');
  assert.equal(W.dist({ x: 0, y: 0 }, { x: 30000, y: 40000 }), 500);
});

test('arama: tüm sözcükler eşleşir; hücre ve biyom ile daraltır; boş sorgu aktif değil', () => {
  const W = require('../shared/core/world.js');
  assert.equal(W.search('').active, false);
  const all = W.search('iron'), pure = W.search('iron pure');
  assert.ok(all.nodes.length > 0 && pure.nodes.length > 0 && pure.nodes.length < all.nodes.length);
  pure.nodes.forEach(i => { assert.equal(W.nodes[i].res, 'Desc_OreIron_C'); assert.equal(W.nodes[i].purity, 'pure'); });
  const cell = W.nodes[pure.nodes[0]].cell.label, inCell = W.search('iron ' + cell);
  assert.ok(inCell.nodes.length >= 1 && inCell.nodes.every(i => W.nodes[i].cell.label === cell));
  assert.equal(W.search('yokboyleşey').nodes.length, 0);
});
test('mesafe: 3-4-5 üçgeni 500 m, yükseklik varsa doğrusal mesafe, 8 m = 1 temel', () => {
  const W = require('../shared/core/world.js');
  const m = W.measure({ x: 0, y: 0, z: 0 }, { x: 30000, y: 40000, z: 0 });
  assert.equal(m.horizontalM, 500); assert.equal(m.dzM, 0); assert.equal(m.straightM, 500); assert.equal(m.foundations, 62.5);
  assert.equal(W.measure({ x: 0, y: 0 }, { x: 800, y: 0 }).dzM, null);
  assert.equal(Math.round(W.measure({ x: 0, y: 0, z: 0 }, { x: 30000, y: 0, z: 40000 }).straightM), 500);
});

test('kıtlık tablosu: demir 1, su 0,05; petrol ve uranyum demirden nadir; ağırlık = demir kapasitesi / kaynak kapasitesi', () => {
  const W = require('../shared/core/world.js'), t = Object.fromEntries(W.scarcity().map(o => [o.res, o]));
  assert.equal(t.Desc_OreIron_C.weight, 1); assert.equal(t.Desc_Water_C.weight, 0.05);
  assert.ok(t.Desc_LiquidOil_C.weight > 3 && t.Desc_OreUranium_C.weight > t.Desc_LiquidOil_C.weight);
  for (const o of Object.values(t)) assert.ok(Math.abs(o.mapWeight - t.Desc_OreIron_C.cap / o.cap) < 1e-9);
  assert.equal(Object.values(t).reduce((s, o) => s + o.count, 0), W.nodes.filter(n => ['node', 'frackingSatellite'].includes(n.type)).length);
});

test('bölge kıtlığı: yalnız daire içindeki düğümler sayılır; bölgede olmayan kaynak missing ve çok ağır; bölge büyüdükçe düğümler artar', () => {
  const W = require('../shared/core/world.js'), c = W.centerOf(3, 3);
  const at = km => Object.fromEntries(W.scarcity({ x: c.x, y: c.y, km }).map(o => [o.res, o]));
  const a = at(1), b = at(3);
  assert.ok(Object.values(a).reduce((s, o) => s + o.count, 0) < Object.values(b).reduce((s, o) => s + o.count, 0));
  assert.ok(Object.values(a).some(o => o.missing && o.weight === 1000 && o.count === 0));
  assert.equal(b.Desc_OreIron_C.weight, 1);
  const none = W.scarcity({ x: c.x, y: c.y, km: 0.001 }); assert.ok(none.every(o => o.count === 0)); assert.ok(isFinite(none[0].weight));
  assert.equal(W.scarcity().length, W.scarcity({ x: c.x, y: c.y, km: 99 }).length);
});
test('setBlocked: kurulu düğüm sites() sayımından düşer', () => {
  const W = require('../shared/core/world.js'), res = 'Desc_OreIron_C', n0 = W.sites(res).reduce((a, s) => a + s.count, 0), ids = W.nodes.filter(n => n.res === res && n.type !== 'geyser').slice(0, 3).map(n => n.i);
  W.setBlocked(ids); const n1 = W.sites(res).reduce((a, s) => a + s.count, 0); W.setBlocked([]);
  assert.equal(n0 - n1, 3); assert.equal(W.sites(res).reduce((a, s) => a + s.count, 0), n0);
});

test('su yüksekliği: waterLift zemin-su farkına göre düz boru / pompa / yüksek karar verir', () => {
  const W = require('../shared/core/world.js'), v = new Set(); let ok = 0;
  W.nodes.filter((n, i) => i % 9 === 0).forEach(n => { const l = W.waterLift(n.x, n.y, { perMin: 1300 }); if (!l.ok) return; ok++; v.add(l.verdict);
    assert.ok(l.distM >= 0 && l.source === 'estimated'); assert.equal(l.verdict, l.dzM <= 10 ? 'duz' : l.dzM <= 55 ? 'pompa' : 'yuksek'); assert.equal(l.pumps, l.verdict === 'pompa' ? 3 : 0, 'pompa sayısı akıştan: 1300 m³/dk -> 3'); });
  assert.ok(ok > 30 && v.size === 3, 'üç karar da görülür: ' + [...v]);
});
test('hat uzunluğu: tepeyi aşacak kadar uzun, inip çıkmanın toplamından kısa; zemin bilinmiyorsa yatay uzaklık', () => {
  const W = require('../shared/core/world.js'), N = W.nodes.filter((n, i) => i % 7 === 0); let k = 0, hill = 0;
  N.forEach((a, i) => N.slice(i + 1).forEach(b => { const d = Math.hypot(a.x - b.x, a.y - b.y) / 100, up = W.climb(a, b), dn = W.climb(b, a); if (d < 200 || d > 1500 || up == null || dn == null) return; k++; const L = W.lineM(a, b);
    assert.ok(L >= Math.hypot(d, W.groundZ(a.x, a.y) - W.groundZ(b.x, b.y)) - 1e-6 && L <= d + up + dn + 1e-6, `${d} ${up} ${dn} ${L}`); assert.ok(Math.abs(L - W.lineM(b, a)) < 0.01 * L); if (up > 60 && dn > 60) { hill++; assert.ok(L > d); } }));
  assert.ok(k > 30 && hill > 3, k + ' yol, ' + hill + ' tepe'); const far = { x: 9e6, y: 9e6 }; assert.ok(Math.abs(W.lineM(far, { x: 9e6 + 5e4, y: 9e6 }) - 500) < 1e-6);
});
test('zincir: su kullanan fabrikaya su yüksekliği (waterLift) yazılır', () => {
  const F = require('../shared/core/freedom.js'), Ch = require('../shared/core/chain.js'), st = F.blank(); st.maxFactories = 4; st.targets = [{ item: 'Desc_AluminumPlate_C', rate: 120 }, { item: 'Desc_Motor_C', rate: 20 }];
  const c = F.compute(st), nodes = Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])), w = Ch.build(c.plan, { nodes }).factories.map(f => f.waterLift).filter(Boolean);
  assert.ok(w.length > 0 && w.every(x => x.perMin > 0 && 'verdict' in x));
});
test('arazi karoları: tüm karolar çakışmasız, düğüm z\'lerinin çoğu karo aralığında', () => {
  const L = require('../shared/data/landscape.js'), N = require('../shared/data/nodes.js').nodes; let n = 0, ok = 0;
  for (const q of N) { const t = L.tiles[Math.floor(q[3] / L.cell) + ',' + Math.floor(q[4] / L.cell)]; if (!t) continue; n++; const z = q[5] / 100; if (z >= t[2] - 2 && z <= t[1] + 2) ok++; }
  assert.equal(Object.keys(L.tiles).length, L.meta.count); assert.ok(n > 400 && ok / n > 0.8);
});
test('arazi ızgarası: zemin yüksekliği düğümlerin gerçek z\'sini tutar; düz ve dik yer ayrılır', () => {
  const W = require('../shared/core/world.js'), e = W.nodes.filter(n => n.type === 'node').map(n => Math.abs(W.groundZ(n.x, n.y) - n.z / 100)).sort((a, b) => a - b);
  assert.ok(e[e.length >> 1] < 1, 'medyan fark ' + e[e.length >> 1]);
  const s = W.flatSpot(0, 0, { radiusM: 3000, sizeM: 400 }), q = W.roughness(0, 0, 400); assert.ok(s.roughM < q.roughM / 2); assert.ok(q.slopePct > W.roughness(s.x, s.y, 400).slopePct);
  assert.equal(W.roughness(-320000, 370000, 400), null, 'okyanusta arazi yok');
});
test("save'in haritası: düğüm türü ve saflığı kayıttan gelir; arama, kıtlık ve plan anahtarı ona uyar; geri alınınca varsayılan harita aynen döner", () => {
  const was = JSON.stringify(W.nodes), key = W.blockKey(), iron = W.nodes.filter(n => n.type === 'node' && n.res === 'Desc_OreIron_C'), a = iron.find(n => n.purity !== 'impure').i, bx = W.nodes.filter(n => n.res === 'Desc_OreBauxite_C').map(n => n.i);
  try {
    W.setNodes(null, 'NPS_AllPure'); assert.ok(W.nodes.every(n => n.purity === 'pure' || n.type === 'geyser')); assert.ok(W.nodes.some(n => n.type === 'geyser' && n.purity !== 'pure'), 'geyser saflığı ayardan etkilenmez'); assert.notEqual(W.blockKey(), key);
    W.setNodes({ [a]: ['Desc_OreGold_C', 'impure'] }, 'NPS_AllRandom'); assert.deepEqual([W.nodes[a].res, W.nodes[a].purity], ['Desc_OreGold_C', 'impure']); assert.deepEqual(W.changed(), { res: 1, purity: 1 }); assert.ok(W.search('caterium impure').nodes.includes(a)); assert.notEqual(W.blockKey(), key);
    W.setNodes(Object.fromEntries(bx.map(i => [i, ['Desc_OreIron_C', 'pure']])), null); const o = W.scarcity().find(x => x.res === 'Desc_OreBauxite_C'); assert.ok(o.missing && o.weight === 1000, 'hiç düğümü kalmayan kaynak listede kalır ve çok pahalıdır');
  } finally { W.setNodes(null, null); }
  assert.equal(JSON.stringify(W.nodes), was); assert.equal(W.blockKey(), key); assert.deepEqual(W.changed(), { res: 0, purity: 0 });
});
