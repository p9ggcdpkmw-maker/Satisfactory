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
test('tier: düğüm çıkışı seçili Tier\'ın en yüksek açık bantını aşmaz; eksik kalan "short" olarak görünür', () => {
  const W = require('../shared/core/world.js'), D = require('../shared/data/gamedata.js');
  for (const tier of [2, 5]) {
    const st = F.blank(); st.targets = [{ item: 'Desc_IronIngot_C', rate: 1500 }]; st.maxFactories = 2; st.minerClock = 2.5; st.tierProfile = tier;
    const c = F.compute(st), lim = T.limits(tier), ex = c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList && e.item === 'Desc_OreIron_C'); assert.ok(ex.length);
    for (const e of ex) for (const n of e.nodeList) assert.ok(W.MULT[n.purity] * D.machines[e.extractor].ex.perMin * n.clock <= lim.beltPerMin + 1e-6, `Tier ${tier}: ${n.purity} ${n.clock}`);
  }
  const st = F.blank(); st.targets = [{ item: 'Desc_IronIngot_C', rate: 40000 }]; st.maxFactories = 1; st.minerClock = 2.5; st.tierProfile = 2;
  const e = F.compute(st).modules.modules.flatMap(m => m.extractors || []).find(x => x.nodeList && x.item === 'Desc_OreIron_C'); assert.ok(e.short > 0 && e.lateCap > e.rate - e.short);
});
test('bölge yetmezse komşu bölgelerin düğümleriyle tamamlanır (far işaretli), eksik kalmaz', () => {
  const st = F.blank(); st.targets = [{ item: 'Desc_IronIngot_C', rate: 6000 }]; st.maxFactories = 1; st.minerClock = 2.5; st.tierProfile = 2;
  const e = F.compute(st).modules.modules.flatMap(m => m.extractors || []).find(x => x.nodeList && x.item === 'Desc_OreIron_C');
  assert.ok(e.nodeList.some(n => n.far > 0) && e.short < 1e-6, 'komşu bölge düğümü kullanılmalı ve eksik kalmamalı');
});
