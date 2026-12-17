// Güç dengesi (modül başına), küresel kaynak bütçesi (çok fabrika) ve öncelik kuralları. Saf hesap; gerekçe metni her kararla birlikte döner.
(function (g) {
  const C = g.SFCore || {};
  const D = g.SFData || require('../data/gamedata.js');
  const W = C.world || require('./world.js');
  const EPS = 1e-9;
  const nm = id => (D.items[id] ? D.items[id].n : id);

  // Modül başına güç: talep (MW) → seçilen santralden gereken adet, üretim, fazla/açık, yakıt tüketimi. reserve: yedek oranı (0,2 = %20 fazla kapasite).
  // choice {modülId: {gen, fuel}}; yoksa kömür santrali. Santral gücü %100 saatte sabit varsayılır (jeotermal düğüm saflığına bağlı, burada tahmin).
  function powerBalance(res, choice, reserve) {
    choice = choice || {}; reserve = reserve || 0;
    const rows = res.modules.map(m => {
      const c = choice[m.id] || {}, genId = c.gen || 'Build_GeneratorCoal_C', gen = D.machines[genId];
      if (!gen || gen.kind !== 'generator') throw new Error('bilinmeyen santral: ' + genId);
      const fuels = D.genFuel.filter(f => f.gen === genId), fuel = fuels.find(f => f.fuel === c.fuel) || fuels[0];
      const need = m.powerMW * (1 + reserve), count = Math.ceil(need / gen.gen.mw - EPS), supply = count * gen.gen.mw;
      return { module: m.id, name: m.name, demandMW: m.powerMW, gen: genId, genName: gen.n, count, supplyMW: supply, surplusMW: supply - m.powerMW,
        fuel: fuel ? fuel.fuel : null, fuelName: fuel ? nm(fuel.fuel) : null, fuelPerMin: fuel ? count * fuel.perMin : 0, waterPerMin: fuel ? count * (fuel.water || 0) : 0, status: 'calculated' };
    });
    const sum = k => rows.reduce((s, r) => s + r[k], 0);
    return { rows, totalDemandMW: sum('demandMW'), totalSupplyMW: sum('supplyMW'), reserve, note: 'Santral gücü %100 saat hızında sabit; yakıt tüketimi Docs oranlarından. Batarya ve şebeke kaybı modellenmedi.' };
  }

  // Küresel bütçe: factories [{name, raw:{item:/dk}}] toplam çekim ↔ dünya kapasitesi (düğüm çarpanı × Mk.3 hızı × saat). Düğümü olmayan kaynak (su, petrol kuyusu) için kapasite bilinmiyor.
  function budget(factories, clock) {
    const used = {};
    factories.forEach(f => Object.entries(f.raw).forEach(([i, r]) => (used[i] = (used[i] || 0) + r)));
    return Object.keys(used).map(item => {
      const cap = W.nodes.some(n => n.res === item && n.type === 'node') ? W.worldMax(item, clock || 1) : null;
      return { item, name: nm(item), used: used[item], cap, pct: cap ? used[item] / cap * 100 : null, over: cap != null && used[item] > cap + EPS, status: cap ? 'estimated' : 'unknown' };
    }).sort((a, b) => (b.pct || 0) - (a.pct || 0));
  }

  // Öncelik: kapasite aşılan kaynakta pay dağıtımı. rules {mode: 'priority'|'proportional', order: [fabrika adı]}; kuralsız kalan fabrika sona gider.
  // Her karar gerekçesiyle döner; gizli karar yok. Fabrikanın memnuniyeti = en kötü kaynak oranı.
  function allocate(factories, clock, rules) {
    rules = rules || {}; const mode = rules.mode || 'proportional', order = rules.order || [];
    const rank = f => { const i = order.indexOf(f.name); return i < 0 ? 1e6 : i; };
    const list = factories.slice().sort((a, b) => rank(a) - rank(b));
    const bud = budget(factories, clock), grant = {}, why = [];
    list.forEach(f => (grant[f.name] = { name: f.name, ratio: 1, short: [] }));
    bud.filter(b => b.over).forEach(b => {
      let left = b.cap;
      if (mode === 'priority') {
        list.forEach(f => { const want = f.raw[b.item] || 0; if (!want) return; const got = Math.min(want, Math.max(0, left)); left -= got; const r = got / want;
          if (r < 1 - EPS) { grant[f.name].short.push({ item: b.item, ratio: r }); grant[f.name].ratio = Math.min(grant[f.name].ratio, r); }
          why.push(`${b.name}: ${f.name} istenen ${want.toFixed(1)}/dk, verilen ${got.toFixed(1)}/dk (öncelik sırası ${order.indexOf(f.name) < 0 ? 'belirtilmedi, sona' : order.indexOf(f.name) + 1}).`); });
      } else {
        const r = b.cap / b.used;
        list.forEach(f => { const want = f.raw[b.item] || 0; if (!want) return; grant[f.name].short.push({ item: b.item, ratio: r }); grant[f.name].ratio = Math.min(grant[f.name].ratio, r);
          why.push(`${b.name}: kapasite ${b.cap.toFixed(1)}/dk, toplam istek ${b.used.toFixed(1)}/dk; ${f.name} isteğinin %${(r * 100).toFixed(1)}'ini alır (orantılı).`); });
      }
    });
    return { mode, budget: bud, grants: list.map(f => grant[f.name]), why, status: 'estimated' };
  }

  const api = { powerBalance, budget, allocate };
  g.SFCore = g.SFCore || {}; g.SFCore.budget = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
