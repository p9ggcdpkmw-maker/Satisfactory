const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), N = require('../shared/core/nuclear.js'), W = require('../shared/core/world.js');
const heavy = () => { const st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 40 }]; return st; }; // 3 GW üstü plan
const gens = c => (c.fuels || []).map(f => f.gen);
// golden/oyun-guc.json: [makine, saat hızı, üretim çarpanı, MW]. Bir oyuncu kaydında çalışan 762 makineden (95'inin hızı değiştirilmiş, 5'inde Somersloop var) oyunun kendi yazdığı değerler; aynı satırlar birleştirildi.
test('güç formülü: oyunun kayda yazdığı güçle aynı', () => {
  const M = require('../shared/core/machine.js'), D = require('../shared/data/gamedata.js').machines, rows = require('./golden/oyun-guc.json');
  rows.forEach(([id, clock, boost, mw]) => { const m = D[id], calc = M.stackPowerClock(clock, clock, m.mw, m.exp) * (boost > 1 ? M.boost(id, m.sloops * (boost - 1)).powerMult : 1); assert.ok(Math.abs(calc / mw - 1) < 1e-5, `${id} %${clock * 100} ×${boost}: oyun ${mw}, hesap ${calc}`); });
  assert.ok(rows.length > 60 && rows.some(r => r[2] > 1) && rows.some(r => r[1] > 2));
});
test('güç: varsayılan yedek %20 ve pik esaslı boyutlandırma', () => { const st = F.blank(); assert.equal(st.reserve, 0.2); assert.equal(st.powerBasis, 'peak'); });
test('güç: sıra Kömür (yalnız Tier 1-2 payı) -> Yakıt -> Uranyum; kaynak yetmeden sonraki aşamaya geçilmez', () => {
  const c = F.compute(heavy()); assert.equal(gens(c)[0], 'Build_GeneratorCoal_C');
  const D = require('../shared/data/gamedata.js'), mwOf = x => x.count * D.machines[x.gen].gen.mw, need = F.peakMW(c.plan) * 1.2;
  assert.ok(mwOf(c.fuels[0]) < 0.5 * need, 'kömür yalnız Tier 1-2 payı'); assert.ok(c.fuels.reduce((a, x) => a + mwOf(x), 0) >= need - 1e-6);
  assert.ok(gens(c).includes('Build_GeneratorFuel_C'), 'kalan güç Yakıt'); assert.ok(!gens(c).includes('Build_GeneratorNuclear_C'), 'petrol yettiği için Uranyum yok');
});
test('güç: petrol da yetmezse Uranyum son çare ve atık uyarısı', () => {
  const st = heavy(); st.supplyCap = { Desc_Coal_C: 1e9, Desc_LiquidOil_C: 100 }; const c = F.compute(st);
  assert.equal(gens(c)[0], 'Build_GeneratorCoal_C'); assert.equal(gens(c).at(-1), 'Build_GeneratorNuclear_C'); assert.ok(c.fuelNotes.some(x => /Atık/.test(x))); assert.equal(c.fuelGapMW, 0);
});
test('güç: pik esaslı santral sayısı ortalama esaslıdan az değil', () => {
  const a = heavy(); a.powerBasis = 'avg'; const p = heavy(); const ca = F.compute(a), cp = F.compute(p), cnt = c => c.fuels.reduce((s, f) => s + f.count, 0);
  assert.ok(F.peakMW(cp.plan) >= cp.plan.totals.powerMW); assert.ok(cnt(cp) >= cnt(ca));
});
test('save modu: seçim yapılmadıysa santral eklenmez ve soru işaretlenir; Koru yalnız eksik MW\'ı ekler; Bağımsız hepsini sıfırdan kurar', () => {
  const st = heavy(); st.saveInfo = { installedMW: 2000, usedNodes: [] };
  const ask = F.compute(st); assert.equal(ask.needsSaveChoice, true); assert.equal(ask.fuel, null);
  const full = F.compute(Object.assign(heavy(), { saveInfo: { installedMW: 0, usedNodes: [] } }));
  const keep = F.compute(Object.assign(heavy(), { saveInfo: { installedMW: 2000, usedNodes: [] }, saveMode: 'keep' })), ign = F.compute(Object.assign(heavy(), { saveInfo: { installedMW: 2000, usedNodes: [] }, saveMode: 'ignore' }));
  const Dm = require('../shared/data/gamedata.js').machines, mw = c => c.fuels.reduce((s, f) => s + f.count * Dm[f.gen].gen.mw, 0); const needK = F.peakMW(keep.plan) * 1.2; assert.ok(mw(keep) < mw(ign) && mw(keep) + 2000 >= needK - 1e-6 && mw(keep) + 2000 < needK + 250 + 1e-6); // yalnız eksik MW, bir santral hassasiyetiyle assert.ok(Math.abs(mw(ign) - mw(full)) < 200);
  const enough = F.compute(Object.assign(heavy(), { saveInfo: { installedMW: 99999, usedNodes: [] }, saveMode: 'keep' })); assert.equal(enough.fuel, null);
});
test('ortak düğüm havuzu: nükleer kompleks ana planın kilitli düğümlerini kullanmaz ve çakışmayı bildirir', () => {
  const st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 10 }];
  const free = N.build(st, { mode: 'sink', plants: 1 }); const idx = free.res.modules.modules.flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i));
  assert.ok(idx.length > 0); const lock = N.build(st, { mode: 'sink', plants: 1, claimed: idx }); const idx2 = lock.res.modules.modules.flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i));
  assert.ok(idx2.every(i => !idx.includes(i))); assert.equal(W.isBlocked(idx[0]), false); // kilit hesap sonrası bırakılır
});
test('güç: petrol sınırı planın kendi yakıt tarifiyle ölçülür, petrol dururken nükleere geçilmez', () => {
  const st = heavy(); st.allOpen = true; st.objective = 'scarce'; st.extraMW = 100000; const c = F.compute(st), oil = c.plan.raw.find(r => r.item === 'Desc_LiquidOil_C').rate;
  assert.ok(oil < W.scarcity().find(o => o.res === 'Desc_LiquidOil_C').cap); assert.ok(!gens(c).includes('Build_GeneratorNuclear_C')); assert.equal(c.fuelGapMW, 0);
});
