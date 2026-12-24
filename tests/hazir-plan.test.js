// Koda gömülü oyun sonu planı güncel motorla aynı sonucu veriyor mu? Motor, veri ya da varsayılanlar değişip bu test düşerse: node tools/hazir-plan.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), R = require('../shared/data/hazir-plan.js'), SL = require('../shared/core/sloops.js'), SH = require('../shared/core/shards.js');
const st = Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, targets: R.check.targets, depotExtra: R.check.depotExtra, sloops: R.sloops, aug: R.aug }); // sayfanın varsayılan ayarı
test('hazır plan: gömülü sayılar motorla aynı, Somersloop sınırı aşılmaz, kömür gücü en çok 32 santralin %100 hızdaki gücü kadar', () => {
  const c = F.compute(st, { least: R.least }); assert.ok(c.ok, c.error); // sayfa da böyle kurar
  assert.equal(c.plan.totals.machines, R.check.machines); assert.equal(Math.round(c.plan.totals.powerMW), R.check.powerMW);
  assert.ok(SH.sloopsUsed(c.plan) + SH.augSloops(c.aug) <= SH.CAP.sloops); assert.equal(c.aug, R.aug); assert.ok(c.fuels.filter(f => f.gen === 'Build_GeneratorCoal_C').every(f => (f.count - 1) * f.clock < 32));
});
test('hatlar düz Splitter\'la eşit bölünse bile her tarif tam hıza çıkar, birbirini besleyen Rubber ve Plastic de', () => {
  const c = F.compute(st, { least: R.least }); assert.ok(require('../tools/somersloop-yerleri.cjs').evenly(c.plan, c.fuels) > 0.999);
});
test('dengeli amaç: makine ve güç, yalnız kıt kaynağa bakan seçimin altında', () => {
  const o = { sloops: {} }, a = F.compute(Object.assign({}, st, o)).plan.totals, b = F.compute(Object.assign({}, st, o, { objective: 'scarce' })).plan.totals;
  assert.ok(a.machines < b.machines && a.powerMW < b.powerMW);
});
test('amaç seçenekleri sözünü tutar: her amaç kendi ölçüsünde öteki dördünden iyi', () => {
  const W = require('../shared/core/world.js').resourceWeights(null), use = w => c => c.plan.raw.reduce((a, r) => a + r.rate * (w[r.item] == null ? 1 : w[r.item]), 0);
  const M = { best: c => c.plan.totals.machines + c.fuels.reduce((a, f) => a + f.count, 0), power: c => c.plan.totals.powerMW, machines: c => c.plan.totals.machines, raw: use({ Desc_Water_C: 0.05 }), scarce: use(W) };
  const R5 = Object.fromEntries(Object.keys(M).map(o => [o, F.compute(Object.assign({}, st, { objective: o }))]));
  const tie = (o, k) => /^(best|machines) (best|machines)$/.test(o + ' ' + k); // en az makine de hazır tarifleri dener: varsayılanla aynı planı verebilir, ondan kötüsünü veremez
  Object.keys(M).forEach(o => Object.keys(M).filter(k => k !== o).forEach(k => assert.ok(tie(o, k) ? M[o](R5[o]) <= M[o](R5[k]) : M[o](R5[o]) < M[o](R5[k]), `${o}: ${M[o](R5[o])}, ${k}: ${M[o](R5[k])}`)));
});
test('kart değişikliği: tek tarif değişince öteki Somersloop seçimlerinin çoğu yerinde kalır, bütçe aşılmaz', () => {
  const p = F.compute(st).plan, D = require('../shared/data/gamedata.js'), r = p.rows.find(x => !x.sloops && D.machines[x.machine].sloops && x.stack.machines > 2), bud = SH.sloopBudget(104, R.aug), b = SL.best(p, bud, { [r.id]: { k: 1, n: 1 } }, [R.sloops], 0, true), ids = Object.keys(R.sloops);
  assert.ok(b.used <= bud && b.sloops[r.id]); assert.ok(ids.filter(i => b.sloops[i]).length > ids.length * 0.8);
  assert.ok(F.compute(Object.assign({}, st, { sloops: b.sloops })).ok);
});
test('santral adedi: planın görmediği güç ne olursa olsun şebeke tepe gücün %20 fazlasını karşılar', () => { // 683 MW'ta hesap 57 ile 58 santral arasında gidip gelip yetmeyen 57'de kalıyordu
  const D = require('../shared/data/gamedata.js'); for (const extraMW of [0, 300, 683, 1000]) { const c = F.compute(Object.assign({}, st, { extraMW })), mw = c.fuels.reduce((a, f) => a + f.count * f.clock * D.machines[f.gen].gen.mw, 0), grid = (mw + 500 * c.aug) * (1 + 0.1 * c.aug), need = (F.peakMW(c.plan) + extraMW) * 1.2; assert.ok(grid >= need && grid < need + 1000, `${extraMW}: ${grid} / ${need}`); }
});
test('fabrika yerleri: verilen yer yeniden aranmaz ve aynı kalır', () => {
  const s = Object.assign({}, st, { maxFactories: 3 }), a = F.compute(s), pin = { sig: a.site.sig, labels: a.site.labels, alts: a.site.alts }, b = F.compute(Object.assign({}, s, { extraMW: 500 }), { site: pin });
  assert.deepEqual(b.site.labels, a.site.labels);
});
