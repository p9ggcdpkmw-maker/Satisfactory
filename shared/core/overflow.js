// Fabrika başına fazla üretim: önce Depot'a (hız ve kapasite sınırlı), dolunca AWESOME Sink'e; hat tıkanmasın diye Sink hızı yeter.
// Fazla = tam sayı yerleşimin (hepsi %100) artığı; üreticilerin çıktı payına göre modüllere dağıtılır.
// Sink: 30 MW, 1200 eşya/dk (manual). Sıvı/gaz ve puansız eşya Sink'e gidemez: uyarı. Taşan akışı ayıran bina: Akıllı Ayırıcı'nın taşan (overflow) çıkışı, ayrı bantla Sink'e (kullanıcı açıklaması; "Overflow Splitter" adlı ayrı bir bina YOK).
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
  // Depot'a ayrılan ekstra üretimin yükleneceği yer: where='hub' (merkez) ya da 'factory' (üretildiği fabrika; hedefe giden bağlantıdan düşer).
  // m.depotExtra = {eşya: /dk}. Üretici merkezdeyse yükleme merkezde kalır. Bağlantı taşıma önerisi yeni akışla yeniden hesaplanır.
  function depotWhere(plan, res, extra, where) {
    const L = (g.SFCore && g.SFCore.logistics) || require('./logistics.js');
    res.modules.forEach(m => { m.depotExtra = null; });
    const hub = res.modules.find(m => m.id === 'hub'), modOf = {}; res.modules.forEach(m => m.rows.forEach(r => { modOf[r.id] = m; }));
    // Depot fabrikada: hedef ürünlerin kendisi de (katı olanlar) üretildiği fabrikadan Depot'a yüklenir; merkeze taşınmaz.
    const all = Object.assign({}, extra || {});
    if (where === 'factory') ((plan.opts && plan.opts.targets) || []).forEach(t => { const it = D.items[t.item]; if (it && it.f === 'Solid') all[t.item] = (all[t.item] || 0) + t.rate; });
    Object.entries(all).forEach(([item, ex]) => {
      if (!(ex > 1e-9)) return;
      const prod = plan.rows.map(r => [modOf[r.id], r.outputs.filter(o => o.item === item).reduce((a, o) => a + o.rate, 0)]).filter(([m, q]) => m && q > 0), tot = prod.reduce((a, [, q]) => a + q, 0);
      const put = (m, v) => { const d = m.depotExtra || (m.depotExtra = {}); d[item] = (d[item] || 0) + v; };
      if (where !== 'factory' || !tot) { const t = hub || (prod.sort((a, b) => b[1] - a[1])[0] || [])[0]; if (t) put(t, ex); return; } // merkez yoksa en çok üreten modül
      prod.forEach(([m, q]) => {
        const part = ex * q / tot; put(m, part);
        if (m === hub) return;
        const l = res.links.find(x => x.from === m.id && x.to === 'hub' && x.item === item); if (!l) return;
        l.rate = Math.max(0, l.rate - part); if (l.rate > 1e-9) l.transport = L.recommend({ item, rate: l.rate, distanceM: l.distanceM });
      });
    });
    for (let i = res.links.length - 1; i >= 0; i--) if (!(res.links[i].rate > 1e-9)) res.links.splice(i, 1);
  }
  const api = { assign, depotWhere, SINK };
  g.SFCore = g.SFCore || {}; g.SFCore.overflow = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
