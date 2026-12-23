// Alien Power Augmenter: şebeke toplamı = (santraller + 500·n) · (1 + 0,1·n), her biri 10 Somersloop, araştırması 1 (Docs + wiki)
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), SH = require('../shared/core/shards.js'), CH = require('../shared/core/chain.js'), D = require('../shared/data/gamedata.js');
const st = Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, targets: [{ item: 'Desc_SpaceElevatorPart_11_C', rate: 1 }] });
const run = o => F.compute(Object.assign({}, st, o)), mw = c => c.fuels.reduce((a, f) => a + f.count * D.machines[f.gen].gen.mw * f.clock, 0), plants = c => c.fuels.reduce((a, f) => a + f.count, 0);

test('güç artırıcı santralleri azaltır; kalan santraller ihtiyacı tam karşılar, fazladan santral yok', () => {
  const a = run({}), b = run({ aug: 2 }), need = F.peakMW(b.plan) * 1.2, grid = g => (g + 1000) * 1.2;
  assert.equal(a.aug, 0); assert.equal(b.aug, 2); assert.ok(plants(b) < plants(a) - 2);
  assert.ok(grid(mw(b)) >= need - 1e-6); assert.ok(grid(mw(b) - 625) < need, 'bir yakıt santrali fazla');
});
test('güç artırıcı plana girmez: elektrik hesaba katılmıyorsa ya da Tier yetmiyorsa', () => {
  assert.equal(run({ aug: 2, fuelInPlan: false }).aug, 0);
  assert.equal(F.compute(Object.assign({}, st, { aug: 2, targets: [{ item: 'Desc_IronPlate_C', rate: 60 }], tierProfile: 4 })).aug, 0);
});
test('Somersloop sınırı: artırıcının 10 adedi ve araştırmanın 1 adedi makinelerden düşer', () => {
  assert.equal(SH.sloopBudget(104, 2), 83); assert.equal(SH.sloopBudget(104, 0), 104);
  assert.equal(SH.augFit(2, 104), 2); assert.equal(SH.augFit(2, 15), 1); assert.equal(SH.augFit(2, 0), 0); assert.equal(SH.augFit(50, 104), 10);
  const row = { id: 'x', machine: 'Build_AssemblerMk1_C', stack: { exact: 200, machines: 200 } };
  assert.equal(SH.sloopFit({ rows: [row] }, row, 1, {}, 2).n, 83);
});
test('güç artırıcı merkez fabrikaya konur ve malzemesi eklenir', () => {
  const c = run({ aug: 2 }), ch = CH.build(c.plan, { fuel: c.fuel, fuels: c.fuels, aug: c.aug, hub: true, minerClock: 2.5 }), p = ch.grid.plants.find(x => x.gen === SH.AUG);
  assert.equal(p.count, 2); assert.equal(p.factory, ch.factories[0].letter); assert.equal(ch.factories[0].materials.Desc_WAT1_C, 20);
});
