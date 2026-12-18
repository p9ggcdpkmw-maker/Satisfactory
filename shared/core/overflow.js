// Fabrika başına fazla üretim: önce Depot'a (hız ve kapasite sınırlı), dolunca AWESOME Sink'e; hat tıkanmasın diye Sink hızı yeter.
// Fazla = tam sayı yerleşimin (hepsi %100) artığı; üreticilerin çıktı payına göre modüllere dağıtılır.
// Sink: 30 MW, 1200 eşya/dk (manual). Sıvı/gaz ve puansız eşya Sink'e gidemez: uyarı. Taşan akışı ayıran bina adı (Overflow Splitter) veride yok, doğrulanmadı.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const I = (g.SFCore && g.SFCore.integer) || require('./integer.js'), DM = (g.SFCore && g.SFCore.depotmode) || require('./depotmode.js');
  const SINK = { mw: 30, itemsPerMin: 1200 };

  // modules: modules.split/sites.layout çıktısındaki dizi; m.surplus eklenir. dp: {uploadPerMin, stacks}; stock: Depot içeriği (opsiyonel).
  function assign(plan, modules, dp, stock) {
    const Lx = I.layout(plan); if (!Lx.ok) return { ok: false, error: Lx.error };
    const modOf = {}; modules.forEach(m => m.rows.forEach(r => { modOf[r.id] = m; }));
    modules.forEach(m => { m.surplus = null; });
    const by = new Map();
    Lx.surplus.forEach(s => {
      const prod = plan.rows.map(r => [r, r.outputs.filter(o => o.item === s.item).reduce((a, o) => a + o.rate, 0)]).filter(([, q]) => q > 0), tot = prod.reduce((a, [, q]) => a + q, 0) || 1;
      prod.forEach(([r, q]) => { const m = modOf[r.id]; if (!m) return; const o = by.get(m) || by.set(m, {}).get(m); o[s.item] = (o[s.item] || 0) + s.rate * q / tot; });
    });
    by.forEach((flows, m) => {
      const solid = Object.fromEntries(Object.entries(flows).filter(([i]) => { const it = D.items[i]; return it && it.f === 'Solid' && it.s > 0; })), dm = DM.plan(solid, dp, stock);
      const rate = Object.values(solid).reduce((a, b) => a + b, 0), sinks = rate > 1e-9 ? Math.ceil(rate / SINK.itemsPerMin - 1e-9) : 0;
      m.surplus = { items: dm.rows, sinks, sinkMW: sinks * SINK.mw, solidPerMin: rate, blocked: Object.entries(flows).filter(([i]) => !solid[i]).map(([i, r]) => ({ item: i, name: D.items[i] ? D.items[i].n : i, rate: r })) };
    });
    return { ok: true, sinkMW: [...by.keys()].reduce((a, m) => a + m.surplus.sinkMW, 0) };
  }
  const api = { assign, SINK };
  g.SFCore = g.SFCore || {}; g.SFCore.overflow = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
