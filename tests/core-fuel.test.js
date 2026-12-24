const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js');
const mk = on => { const st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }]; st.fuelInPlan = on; return F.compute(st); };

test('santral yakıtı plana girer: güç ve makine artar, yakıt ve su üretilir', () => {
  const off = mk(false), on = mk(true);
  assert.equal(off.fuel, null);
  assert.ok(on.fuel && on.fuel.count > 0 && on.fuel.rate > 0, 'santral ve yakıt hesaplandı');
  assert.ok(on.plan.totals.powerMW > off.plan.totals.powerMW, 'yakıt makineleri de güç ister');
  const made = on.plan.raw.find(r => r.item === on.fuel.fuel) || on.plan.rows.some(r => r.outputs.some(o => o.item === on.fuel.fuel));
  assert.ok(made, 'yakıt planda üretiliyor');
});
test('yakınsama: santral gücü, yakıtın kendi makinelerini de karşılar', () => {
  const on = mk(true), D = require('../shared/data/gamedata.js'), mw = on.fuels.reduce((a, f) => a + f.count * D.machines[f.gen].gen.mw, 0);
  assert.ok(mw >= on.plan.totals.powerMW * 1.15 - 250, 'santral kapasitesi toplam gücü (yedek payla) karşılar');
});
test('kurulu fabrika sayılırsa (have) plandan düşer', () => {
  const st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }]; st.fuelInPlan = false;
  const a = F.compute(st); st.have = { Desc_ComputerSuper_C: 2 }; const b = F.compute(st);
  assert.ok(b.plan.totals.machines < a.plan.totals.machines);
});
test('save açık alternatif listesi allOpen varsayımını ezer (2b)', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 60 }]; st.allOpen = true; st.unlockedAlt = [];
  assert.ok(F.compute(st).plan.rows.every(r => !r.alt));
});
test('Rocket Fuel açık tariflerle yapılamıyorsa güç düz Yakıtla karşılanır; hiç yakıt yapılamıyorsa açık bildirilir', () => {
  const D = require('../shared/data/gamedata.js'), st = Object.assign(F.blank(), { objective: 'best', targets: [{ item: 'Desc_ComputerSuper_C', rate: 2 }] }), run = o => { const c = F.compute(Object.assign({}, st, o)); assert.ok(c.ok, c.error); return c; }, fuel = c => c.fuels.map(f => f.fuel);
  assert.ok(fuel(run({})).includes('Desc_RocketFuel_C')); const std = run({ unlockedAlt: [] }), need = F.peakMW(std.plan) * 1.2, got = std.fuels.reduce((a, f) => a + f.count * f.clock * D.machines[f.gen].gen.mw, 0);
  assert.ok(fuel(std).includes('Desc_LiquidFuel_C') && !fuel(std).includes('Desc_RocketFuel_C')); assert.ok(got >= need - 1 && std.fuelGapMW === 0, got + ' < ' + need);
  const none = run({ unlockedAlt: [], fuelGen: 'Build_GeneratorFuel_C', forbid: D.recipes.filter(r => r.o.some(([i]) => i === 'Desc_LiquidFuel_C')).map(r => r.id) }); assert.equal(none.fuels.length, 0); assert.ok(none.fuelGapMW > 100);
});
