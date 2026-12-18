// Power Shard: planın gerektirdiği adet ve save'deki stoktan karşılanması.
// Saat hızı üst sınırı: %150/%200/%250 = 1/2/3 shard (machine.js boost ile aynı). Slug -> shard Docs'ta Constructor tarifleri (1/2/5);
// Constructor'ın 1 Somersloop yuvası çıktıyı x2 yapar.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const SHARD = 'Desc_CrystalShard_C', SLUG = { blue: ['Desc_Crystal_C', 1], yellow: ['Desc_Crystal_mk2_C', 2], purple: ['Desc_Crystal_mk3_C', 5] };
  const per = c => Math.max(0, Math.ceil(c * 2 - 2 - 1e-9));
  const mach = (st, ck) => st.full * per(ck) + (st.frac ? per(st.frac * ck) : 0); // tam makineler ck'de, kalan makine frac*ck'de
  function need(plan) {
    const nc = (plan.opts.node && plan.opts.node.clock) || 1, parts = [];
    plan.rows.forEach(r => { const n = mach(r.stack, r.clock); if (n) parts.push({ label: r.machineName + ' · ' + r.name, shards: n }); });
    plan.raw.forEach(r => { // Resource Well'de saat baskılayıcıda; hesaba katılmaz
      if (r.extractor === 'Build_FrackingExtractor_C') return;
      const rate100 = r.perExtractor / nc, n = plan.opts.evenClock ? r.stack.machines * per(r.rate / (r.stack.machines * rate100)) : mach(r.stack, nc);
      if (n) parts.push({ label: r.extractorName + ' · ' + r.name, shards: n });
    });
    return { total: parts.reduce((s, p) => s + p.shards, 0), parts };
  }
  // items: {sınıf: adet} (envanter + Depot toplamı). Dönüş: eldeki shard, slug'lardan çıkacak shard (Constructor, sloopsuz ve sloop'lu).
  function check(total, s) {
    const slugShards = Object.values(SLUG).reduce((a, [id, k]) => a + ((s.slugs || {})[id] || 0) * k, 0);
    return { need: total, have: s.have || 0, slugShards, slugShardsSloop: slugShards * 2, ok: (s.have || 0) >= total, okSlugs: (s.have || 0) + slugShards >= total, okSloop: (s.have || 0) + slugShards * 2 >= total };
  }
  const api = { SHARD, SLUG, per, need, check };
  g.SFCore = g.SFCore || {}; g.SFCore.shards = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
