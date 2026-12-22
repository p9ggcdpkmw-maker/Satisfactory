const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), N = require('../shared/core/nuclear.js'), W = require('../shared/core/world.js');
const heavy = () => { const st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 40 }]; return st; }; // 3 GW üstü plan
const gens = c => (c.fuels || []).map(f => f.gen);
test('güç: varsayılan yedek %20 ve pik esaslı boyutlandırma', () => { const st = F.blank(); assert.equal(st.reserve, 0.2); assert.equal(st.powerBasis, 'peak'); });
test('güç: 3 GW üstünde gizli nükleer yok, kömür önce gelir', () => {
  const c = F.compute(heavy()); assert.ok(c.ok && c.plan.totals.powerMW > 3000);
  assert.ok(!gens(c).includes('Build_GeneratorNuclear_C') && c.fuel.gen !== 'Build_GeneratorNuclear_C'); assert.equal(gens(c)[0], 'Build_GeneratorCoal_C');
});
test('güç: kömür kapasitesi bitince yakıt, o da bitince açık MW raporlanır, nükleer kendiliğinden eklenmez', () => {
  const st = heavy(); st.supplyCap = { Desc_Coal_C: 3000 }; const c = F.compute(st); assert.deepEqual(gens(c).slice(0, 2), ['Build_GeneratorCoal_C', 'Build_GeneratorFuel_C']);
  const st2 = heavy(); st2.supplyCap = { Desc_Coal_C: 3000, Desc_LiquidOil_C: 100 }; const c2 = F.compute(st2); assert.ok(c2.fuelGapMW > 0); assert.ok(!gens(c2).includes('Build_GeneratorNuclear_C'));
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
  const mw = c => c.fuels.reduce((s, f) => s + f.count * 75, 0); const needK = F.peakMW(keep.plan) * 1.2; assert.ok(mw(keep) < mw(ign) && mw(keep) + 2000 >= needK - 1e-6 && mw(keep) + 2000 < needK + 75 + 1e-6); // yalnız eksik MW, bir santral hassasiyetiyle assert.ok(Math.abs(mw(ign) - mw(full)) < 200);
  const enough = F.compute(Object.assign(heavy(), { saveInfo: { installedMW: 99999, usedNodes: [] }, saveMode: 'keep' })); assert.equal(enough.fuel, null);
});
test('ortak düğüm havuzu: nükleer kompleks ana planın kilitli düğümlerini kullanmaz ve çakışmayı bildirir', () => {
  const st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 10 }];
  const free = N.build(st, { mode: 'sink', plants: 1 }); const idx = free.res.modules.modules.flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i));
  assert.ok(idx.length > 0); const lock = N.build(st, { mode: 'sink', plants: 1, claimed: idx }); const idx2 = lock.res.modules.modules.flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i));
  assert.ok(idx2.every(i => !idx.includes(i))); assert.equal(W.isBlocked(idx[0]), false); // kilit hesap sonrası bırakılır
});
