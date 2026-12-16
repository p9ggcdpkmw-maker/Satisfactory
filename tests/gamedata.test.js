// Oyun verisi: kullanıcının Docs.json raporundaki (docs/faz1/DOCS-JSON-RAPOR.md) kesin değerlerle çapraz denetim.
const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../shared/data/gamedata.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

test('veri kümesi sayıları Docs raporuyla aynı', () => {
  assert.equal(D.recipes.length, 291);
  assert.equal(D.schematics.filter(s => s.t === 'Alternate').length, 109);
  assert.equal(D.schematics.filter(s => s.t === 'Milestone').length, 42);
  assert.equal(D.recipes.filter(r => r.n.includes('FICSMAS') || r.n === 'Snowball').length >= 8, true);
});
test('her tarifin eşyası ve makinesi tanımlı', () => {
  for (const r of D.recipes) {
    assert.ok(D.machines[r.m], r.id + ' makine yok');
    for (const [id] of [...r.i, ...r.o]) assert.ok(D.items[id], r.id + ' eşya yok: ' + id);
  }
});
test('Miner Docs değerleri (240/dk normal %100 Mk.3, güç 5/15/45)', () => {
  const m = id => D.machines[id];
  assert.equal(m('Build_MinerMk1_C').ex.perMin, 60); assert.equal(m('Build_MinerMk2_C').ex.perMin, 120); assert.equal(m('Build_MinerMk3_C').ex.perMin, 240);
  assert.deepEqual([5, 15, 45], ['Build_MinerMk1_C', 'Build_MinerMk2_C', 'Build_MinerMk3_C'].map(k => m(k).mw));
  assert.equal(m('Build_MinerMk3_C').ex.cycle, 0.25);
});
test('jeneratör Docs değerleri', () => {
  const g = id => D.machines[id].gen.mw;
  assert.equal(g('Build_GeneratorCoal_C'), 75); assert.equal(g('Build_GeneratorFuel_C'), 250); assert.equal(g('Build_GeneratorNuclear_C'), 2500);
  const f = (gen, fuel) => D.genFuel.find(x => x.gen === gen && x.fuel === fuel);
  near(f('Build_GeneratorCoal_C', 'Desc_Coal_C').perMin, 15);
  near(f('Build_GeneratorFuel_C', 'Desc_LiquidFuel_C').perMin, 20);
  near(f('Build_GeneratorNuclear_C', 'Desc_NuclearFuelRod_C').perMin, 0.2);
});
test('güç üssü: üretim 1.321929, jeneratör 1.6', () => {
  assert.equal(D.machines.Build_ConstructorMk1_C.exp, 1.321929);
  assert.equal(D.machines.Build_GeneratorNuclear_C.exp, 1.6);
});
test('KB-03: Diluted Packaged Fuel ürünü Packaged Fuel', () => {
  const r = D.recipes.find(x => x.id === 'Recipe_Alternate_DilutedPackagedFuel_C');
  assert.equal(D.items[r.o[0][0]].n, 'Packaged Fuel');
});
test('bant ve boru kapasiteleri', () => {
  assert.equal(D.machines.Build_ConveyorBeltMk1_C.perMin, 60); assert.equal(D.machines.Build_ConveyorBeltMk5_C.perMin, 780);
  assert.equal(D.machines.Build_Pipeline_C.perMin, 300);
});

test('eski motor verisi (shared/recipes.js) oyun verisiyle: sayı farkı yok', () => {
  const out = require('child_process').execFileSync('node', ['tools/gamedata/compare-shared.cjs'], { cwd: require('path').join(__dirname, '..') }).toString();
  const r = JSON.parse(out);
  assert.deepEqual(r.sayiFarki, []);
  assert.equal(r.uygulamadaOlupOyundaEsiYok.length, 2); // yalnız reaktör atığı kayıtları
});

test('yığın boyutları (wiki.gg): bilinen örnekler', () => {
  const S = require('../shared/data/stacks.js');
  assert.equal(S.stacks.Desc_IronPlate_C, 200); assert.equal(S.stacks.Desc_Cement_C, 500); assert.equal(S.stacks.Desc_Wire_C, 500); assert.equal(S.stacks.Desc_ModularFrame_C, 50);
  assert.ok(Object.keys(S.stacks).length > 120);
});
