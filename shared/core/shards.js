// Power Shard: planın gerektirdiği adet ve save'deki stoktan karşılanması.
// Saat hızı üst sınırı: %150/%200/%250 = 1/2/3 shard (machine.js boost ile aynı). Slug -> shard Docs'ta Constructor tarifleri (1/2/5);
// Constructor'ın 1 Somersloop yuvası çıktıyı x2 yapar.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js'), CO = g.SFCollect || require('../data/collectibles.js');
  const SHARD = 'Desc_CrystalShard_C', SLUG = { blue: ['Desc_Crystal_C', 1], yellow: ['Desc_Crystal_mk2_C', 2], purple: ['Desc_Crystal_mk3_C', 5] };
  const per = c => Math.max(0, Math.ceil(c * 2 - 2 - 1e-9));
  const mach = (st, ck) => st.full * per(ck) + (st.frac ? per(st.frac * ck) : 0); // tam makineler ck'de, kalan makine frac*ck'de
  function need(plan) {
    const parts = [];
    plan.rows.forEach(r => { const n = mach(r.stack, r.clock); if (n) parts.push({ label: r.machineName + ' · ' + r.name, shards: n }); });
    plan.raw.forEach(r => { // Resource Well'de saat baskılayıcıda; hesaba katılmaz
      if (r.extractor === 'Build_FrackingExtractor_C') return;
      const nc = r.clock || 1, rate100 = r.perExtractor / nc, n = plan.opts.evenClock ? r.stack.machines * per(r.rate / (r.stack.machines * rate100)) : mach(r.stack, nc);
      if (n) parts.push({ label: r.extractorName + ' · ' + r.name, shards: n });
    });
    return { total: parts.reduce((s, p) => s + p.shards, 0), parts };
  }
  // Oyundaki üst sınır: haritadaki toplanabilir sayısı eksi zorunlu MAM araştırmaları. Somersloop: Somersloop Analysis + Production Amplifier birer adet ister.
  // Slug: üç slug araştırması birer slug (1+2+5 shard), Overclock Production 1 shard ister. shardsSloop: hepsi 1 Somersloop'lu Constructor'da çevrilirse (yuvadaki Somersloop sonra geri alınır).
  // İsteğe bağlı araştırmalar (Ionized Fuel 100, Alien Power Matrix 100, Synthetic Power Shard 10 shard) ve yenilenebilir kaynaklar (Lizard Doggo, Synthetic Power Shard tarifi) sayılmaz.
  const cost = (sid, item) => ((D.schematics.find(s => s.id === sid) || { cost: [] }).cost.find(c => c[0] === item) || [0, 0])[1];
  const CAP = (() => { const n = CO.meta.count;
    const sloops = n.sloop - cost('Research_Alien_Somersloop_C', 'Desc_WAT1_C') - cost('Research_Alien_ProductionBooster_C', 'Desc_WAT1_C');
    const R = { blue: 'Research_PowerSlugs_1_C', yellow: 'Research_PowerSlugs_4_C', purple: 'Research_PowerSlugs_5_C' }, sh = Object.entries(SLUG).reduce((a, [k, [id, m]]) => a + (n['slug_' + k] - cost(R[k], id)) * m, 0) - cost('Research_PowerSlugs_2_C', SHARD);
    return { sloopsMap: n.sloop, sloops, shards: sh, shardsSloop: sh * 2 }; })();
  // Alien Power Augmenter: her biri 10 Somersloop, araştırması 1. augFit: v Somersloop'a sığan adet (en çok n). sloopBudget: makinelere kalan Somersloop.
  const AUG = 'Build_AlienPowerBuilding_C', augEach = D.machines[AUG].cost.find(c => c[0] === 'Desc_WAT1_C')[1], augRes = cost('Research_Alien_PowerBooster_C', 'Desc_WAT1_C'), whole = v => Math.max(0, Math.floor(+v || 0));
  const augSloops = n => (n > 0 ? n * augEach + augRes : 0), augFit = (n, v) => Math.min(whole(n), whole((Math.min(CAP.sloops, whole(v)) - augRes) / augEach));
  const sloopBudget = (v, aug) => Math.max(0, Math.min(CAP.sloops, whole(v)) - augSloops(aug));
  const sloopsOf = r => (r.sloops || 0) * (r.sloopN != null ? r.sloopN : r.stack.machines), sloopsUsed = plan => plan.rows.reduce((a, r) => a + sloopsOf(r), 0); // sloopN: Somersloop takılı makine sayısı
  // Tarifin bütün makinelerine k'şer Somersloop takılırsa makine sayısı (çıktı arttığı için azalır)
  const sloopMach = (row, k) => { const slots = D.machines[row.machine].sloops, e = row.stack.exact * (row.outMult || 1 + (row.sloops || 0) / slots); return Math.ceil(e / (1 + k / slots) - 1e-6); };
  // m: hepsi için makine, need: hepsi için Somersloop, n: sınıra sığan makine. user: kullanıcının seçtiği tarifler; otomatik takılanlar yer açar, yalnız kullanıcı seçimleri düşülür.
  function sloopFit(plan, row, k, user, aug) {
    const slots = (D.machines[row.machine] || {}).sloops || 0; if (!slots || !k) return { m: 0, need: 0, n: 0, ok: true };
    const m = sloopMach(row, k), free = sloopBudget(CAP.sloops, aug) - plan.rows.reduce((a, r) => a + (r.id !== row.id && (user || {})[r.id] ? sloopsOf(r) : 0), 0), n = Math.max(0, Math.min(m, Math.floor(free / k)));
    return { m, need: m * k, n, ok: n > 0 };
  }
  // Planın tamamı: makineler + (yerleşimden) madenci ve su çıkarıcılar + santraller + paketleyiciler. Resource Well baskılayıcısı sayılmaz.
  function total(plan, ch, genClock) {
    const machines = plan.rows.reduce((s, r) => s + mach(r.stack, r.clock), 0), miners = ch.factories.reduce((a, f) => a + f.miners.reduce((b, m) => b + (m.shards || 0), 0), 0);
    const plants = ch.grid.plants.reduce((a, p) => a + p.count * per(p.clock || genClock || 1), 0), pack = ch.factories.reduce((a, f) => a + (f.packSteps || []).reduce((b, x) => b + x.count * per(x.clock || 1), 0), 0);
    return { machines, miners, plants, pack, total: machines + miners + plants + pack };
  }
  // items: {sınıf: adet} (envanter + Depot toplamı). Dönüş: eldeki shard, slug'lardan çıkacak shard (Constructor, sloopsuz ve sloop'lu).
  function check(total, s) {
    const slugShards = Object.values(SLUG).reduce((a, [id, k]) => a + ((s.slugs || {})[id] || 0) * k, 0);
    return { need: total, have: s.have || 0, slugShards, slugShardsSloop: slugShards * 2, ok: (s.have || 0) >= total, okSlugs: (s.have || 0) + slugShards >= total, okSloop: (s.have || 0) + slugShards * 2 >= total };
  }
  const api = { SHARD, SLUG, CAP, AUG, augSloops, augFit, per, mach, need, check, sloopBudget, sloopsOf, sloopsUsed, sloopMach, sloopFit, total };
  g.SFCore = g.SFCore || {}; g.SFCore.shards = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
