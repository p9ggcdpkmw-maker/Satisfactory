const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../shared/core/tier.js'), F = require('../shared/core/freedom.js'), LG = require('../shared/core/logistics.js');
const plan = (item, tier) => { const st = F.blank(); st.targets = [{ item, rate: 20 }]; if (tier != null) st.tierProfile = tier; return F.compute(st); };
test('tier: lojistik sınırları Tier ile büyür (Docs şematik açılışları)', () => {
  const a = T.limits(2), b = T.limits(5), c = T.limits(9);
  assert.ok(a.beltPerMin < b.beltPerMin && b.beltPerMin < c.beltPerMin); assert.ok(a.minerMk <= b.minerMk && b.minerMk <= c.minerMk); assert.equal(a.pipeMk, 0); assert.equal(c.minerMk, 3);
});
test('tier: profil madenci Mk ve bant tavanını plana uygular, profilsiz hesap sınırsız kalır', () => {
  const lo = plan('Desc_IronPlate_C', 2), free = plan('Desc_IronPlate_C', null);
  assert.ok(lo.ok && free.ok); assert.ok(lo.plan.raw.every(r => !/Mk\.3/.test(r.basis || '')));
  assert.ok(Math.max(...LG.belts().map(b => b.perMin)) > 120); // profilsiz hesap sınırı temizledi (cap sızmaz)
  plan('Desc_IronPlate_C', 2); assert.ok(Math.max(...LG.belts().map(b => b.perMin)) <= 120);
});
test('tier: erken profilde kurulamayan tarif/makine açıkça listelenir, geç profilde liste boş', () => {
  const r = plan('Desc_Computer_C', 2), late = plan('Desc_Computer_C', 9);
  const early = T.audit(r.plan, 2), end = T.audit(late.plan, 9);
  assert.ok(early.length > 0 && early.every(x => /Tier \d+/.test(x))); assert.equal(end.length, 0);
});
