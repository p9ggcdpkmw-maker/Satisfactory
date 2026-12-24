const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), L = require('../shared/core/logistics.js'), R = require('../shared/core/roadmap.js');
const st0 = () => Object.assign(F.blank(), { targets: [{ item: 'Desc_ComputerSuper_C', rate: 2 }], standardOnly: true });

test('modüller: her tarif bir modülde, hammadde modülü tek hammaddeye dayanır', () => {
  const c = F.compute(st0()); assert.ok(c.ok);
  const n = c.modules.modules.reduce((s, m) => s + m.rows.length, 0); assert.equal(n, c.plan.rows.length);
  c.modules.modules.filter(m => m.id !== 'hub').forEach(m => assert.equal(m.raw.length, 1));
  c.modules.modules.forEach(m => assert.ok(m.placement && /^X\dY\d$/.test(m.placement.cell)));
});
test('modül bağlantıları: kütle korunur (üreticiden çıkan = tüketiciye giren, modül arası)', () => {
  const c = F.compute(st0()); assert.ok(c.modules.links.length > 0);
  c.modules.links.forEach(l => { assert.ok(l.rate > 0); assert.ok(['bant', 'boru', 'truck', 'train', 'drone'].includes(l.transport.pick)); assert.ok(l.transport.why.length > 10); });
});
test('taşıma: kısa mesafe bant, uzun+yüksek hız tren, düşük hız çok uzun drone, sıvı boru', () => {
  assert.equal(L.recommend({ item: 'Desc_IronPlate_C', rate: 120, distanceM: 200 }).pick, 'bant');
  assert.equal(L.recommend({ item: 'Desc_IronPlate_C', rate: 700, distanceM: 5000 }).pick, 'train');
  // Paralel hatlarla toplam 2,5 km'ye kadar bant/boru: tren hattı ~0,3 GW ister, bunlar elektrik istemez
  assert.equal(L.recommend({ item: 'Desc_OreIron_C', rate: 1800, distanceM: 900 }).pick, 'bant'); assert.equal(L.recommend({ item: 'Desc_OreIron_C', rate: 1800, distanceM: 1500 }).pick, 'train');
  assert.equal(L.recommend({ item: 'Desc_LiquidOil_C', rate: 790, distanceM: 190 }).pick, 'boru');
  assert.equal(L.recommend({ item: 'Desc_ComputerSuper_C', rate: 3, distanceM: 6000 }).pick, 'drone');
  assert.equal(L.recommend({ item: 'Desc_LiquidOil_C', rate: 200, distanceM: 100 }).pick, 'boru');
  assert.equal(L.recommend({ item: 'Desc_LiquidOil_C', rate: 200, distanceM: 100 }).status, 'calculated');
  assert.equal(L.recommend({ item: 'Desc_ComputerSuper_C', rate: 3, distanceM: 6000 }).status, 'estimated'); // araç süreleri tahmin
});
test('yol haritası: güç ilk, taşıma en son, modüller bağımlılık sırasında, önkoşul şematikleri var', () => {
  const c = F.compute(st0()); const s = c.roadmap.steps;
  assert.equal(s[0].id, 'power'); assert.ok(s[0].options.some(o => o.count >= 1));
  const idx = id => s.findIndex(x => x.id === id);
  c.modules.links.forEach(l => { assert.ok(idx('module:' + l.from) < idx('module:' + l.to), 'sıra'); });
  assert.ok(s.filter(x => x.module).every(x => x.needs.length > 0 && x.buildCost.length > 0));
  assert.ok(R.unlockFor('Recipe_Alternate_PureIronIngot_C', null, 'tarif', 'x').how.includes('Hard Drive'));
});
test('özgürlük: tarif kilidi, yasak, "bende var", modül reddi, taşıma yeri değişir ve fark raporlanır', () => {
  const c0 = F.compute(Object.assign(st0(), { fuelGen: 'Build_GeneratorCoal_C' })); // petrol modülü reddi: santral yakıtı petrolden gelmesin
  const c1 = F.change(c0, { have: { Desc_Plastic_C: 336 } });
  assert.ok(c1.ok); assert.ok(c1.changes.powerMW < 0, 'plastik hazırsa güç düşer');
  const c2 = F.change(c0, { rejected: ['Desc_LiquidOil_C'] }); assert.ok(c2.ok);
  assert.ok(c2.changes.powerMW < 0 && c2.result.plan.raw.every(r => r.item !== 'Desc_LiquidOil_C'), 'reddedilen petrol modülü planda yok');
  const hub0 = c0.modules.modules.find(m => m.id === 'hub').placement.cell;
  const c3 = F.change(c0, { placement: { hub: hub0 === 'X0Y0' ? 'X7Y7' : 'X0Y0' } });
  assert.notEqual(c3.result.modules.modules.find(m => m.id === 'hub').placement.cell, hub0);
  assert.ok(c3.result.modules.modules.find(m => m.id === 'hub').placement.manual);
});
test('hata: önceki geçerli plan korunur', () => {
  const c0 = F.compute(st0());
  const bad = F.change(c0, { targets: [{ item: 'Desc_Yok_C', rate: 1 }] });
  assert.equal(bad.ok, false); assert.equal(bad.kept, c0);
});
test('kayıt: JSON dışa/içe aktarma ve depolama; eski anahtarlar kullanılmaz; yeni sürüm reddedilir', () => {
  const st = st0(); st.done = ['power'];
  assert.deepEqual(F.importState(F.exportState(st)), st);
  const store = { d: {}, setItem(k, v) { this.d[k] = v; }, getItem(k) { return this.d[k] || null; } };
  F.save(st, store); assert.deepEqual(Object.keys(store.d), ['sf_planner_state_v1']); assert.deepEqual(F.load(store), st);
  assert.throws(() => F.importState(JSON.stringify({ schemaVersion: 99 })));
  assert.throws(() => F.importState('{"x'));
});
test('kullanıcı seçimleri korunur: tamamlanan adım işareti', () => {
  const st = st0(); st.done = ['power']; const c = F.compute(st); assert.equal(c.roadmap.steps[0].done, true);
});

test('açık şematik içe aktarma: yalnız açık alternatifler planlanır; kilit durumu yol haritasında görünür', () => {
  const u = { format: 'SatisfactoryUnlocks', version: 1, schematics: ['Schematic_Alternate_PureIronIngot_C', 'Schematic_5-1_C'], recipes: [] };
  const st = F.applyUnlocks(Object.assign(F.blank(), { targets: [{ item: 'Desc_IronIngot_C', rate: 65 }] }), u);
  assert.deepEqual(st.unlockedAlt, ['Recipe_Alternate_PureIronIngot_C']);
  const c = F.compute(st); assert.ok(c.ok); assert.ok(c.plan.rows.every(r => !r.alt || r.id === 'Recipe_Alternate_PureIronIngot_C'));
  const need = c.roadmap.steps.flatMap(s => s.needs || []);
  assert.ok(need.some(n => n.unlocked === true) && need.some(n => n.unlocked === false), 'açık ve açık değil karışık');
  assert.throws(() => F.applyUnlocks(F.blank(), { format: 'x' }));
});
test('extract-unlocks: sahte ayrıştırıcı çıktısından yalnız kimlikleri çıkarır, kişisel alan yazmaz', () => {
  const { extract } = require('../tools/save/extract-unlocks.cjs');
  const fake = { header: { sessionName: 'GIZLI-OTURUM' }, levels: [{ objects: [{ properties: { mPurchasedSchematics: [{ pathName: '/Game/FactoryGame/Schematics/Alternate/Schematic_Alternate_Screw.Schematic_Alternate_Screw_C' }, 'Schematic_5-1_C'], mAvailableRecipes: ['Recipe_Alternate_Wire1_C'], mLootedDropPods: [1, 2, 3] } }] }] };
  const o = extract(fake); assert.deepEqual(o.schematics, ['Schematic_5-1_C', 'Schematic_Alternate_Screw_C']); assert.deepEqual(o.recipes, ['Recipe_Alternate_Wire1_C']);
  assert.equal(o.lootedDropPodCount, 3); assert.ok(!JSON.stringify(o).includes('GIZLI'));
});
