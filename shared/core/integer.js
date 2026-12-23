// Tam sayı makine yerleşimi: her makine %100 saat hızında, kesirli son makine yok. Fazla üretim AWESOME Sink'e gider.
// Aşağıdan yukarı sıralı artış: tüketici makineler %100'de çalıştığı için girdi ihtiyacı artar; bir eşyanın üretimi tüketim+hedefi karşılayana dek
// üretici makine sayısı artırılır (tek yönlü, bu yüzden sonlanır). Sonuç: hiçbir makine girdisiz kalmaz, fazlalık = üretim - (hedef + tüketim) >= 0.
// Durum: calculated. Sink sabitleri (30 MW, 1200 eşya/dk) wiki/oyun ekranı, status manual (bkz. HANDOFF). Kendi saat hızı/Somersloop ayarını plandan alır (sloops), saat hızı 1 varsayılır.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const MC = (g.SFCore && g.SFCore.machine) || require('./machine.js');
  const PL = (g.SFCore && g.SFCore.planner) || require('./planner.js');
  const SINK = { mw: 30, itemsPerMin: 1200, status: 'manual' };
  const EPS = 1e-9, byId = {}; D.recipes.forEach(r => (byId[r.id] = r));

  function layout(plan, opts) {
    opts = opts || {};
    if (!plan || !plan.ok) return { ok: false, error: 'geçerli plan yok' };
    const popts = plan.opts || {}, pm = popts.powerMult || 1, warnings = [];
    if ((popts.clock || 1) !== 1 || plan.rows.some(r => r.clock > 1)) warnings.push({ type: 'saat', text: 'Tam sayı yerleşim tüm makineleri %100 saat hızında kurar; planın saat hızı ayarı yok sayıldı.' });
    const R = plan.rows.map(row => {
      const r = byId[row.id], k = 60 / r.t, am = MC.boost(r.m, row.sloops || 0);
      return { row, r, n: Math.max(1, Math.ceil(row.exact / 1 - EPS)), in100: r.i.map(([i, a]) => [i, a * k]), out100: r.o.map(([i, a]) => [i, a * k]), boost: am.outMult, sn: row.sloops ? row.sloopN < row.stack.machines ? row.sloopN * (row.clock || 1) : Infinity : 0, p100: MC.recipePower(r).avg * pm, pb: am.powerMult };
    });
    // sn: Somersloop takılı makine sınırı; eq = çıktı, pq = güç cinsinden düz makine karşılığı
    const eq = x => x.n + Math.min(x.n, x.sn) * (x.boost - 1), pq = x => x.n + Math.min(x.n, x.sn) * (x.pb - 1);
    const want = {}; (popts.targets || []).forEach(t => (want[t.item] = (want[t.item] || 0) + t.rate));
    const produced = new Set(); R.forEach(x => x.out100.forEach(([i]) => produced.add(i)));
    // capped: döngüsel (yan ürün geri dönüşümlü) eşyalar. Bunların tüketimi makine sayısıyla büyütülmez, LP'nin gerçek akışında tutulur
    // (tüketici makineler girdi bekleyerek boşta kalır); aksi halde %100 çalışan döngü sonsuza büyür.
    const capped = new Set(), n0 = R.map(x => x.n);
    const flow = () => {
      const sup = {}, dem = Object.assign({}, want);
      R.forEach(x => { x.out100.forEach(([i, a]) => (sup[i] = (sup[i] || 0) + a * eq(x))); x.in100.forEach(([i, a]) => (dem[i] = (dem[i] || 0) + a * (capped.has(i) ? x.row.exact : x.n))); });
      return { sup, dem };
    };
    let converged = false;
    for (let round = 0; round < 8 && !converged; round++) {
      R.forEach((x, k) => (x.n = n0[k]));
      let guard = 0, changed = true, lastMiss = [];
      while (changed && guard++ < 80) {
        changed = false; lastMiss = []; const { sup, dem } = flow();
        for (const i of produced) {
          const miss = (dem[i] || 0) - (sup[i] || 0); if (miss <= 1e-7) continue;
          lastMiss.push(i);
          const ps = R.filter(x => x.out100.some(([o]) => o === i)).sort((a, b) => (b.r.o[0][0] === i) - (a.r.o[0][0] === i) || b.row.exact - a.row.exact);
          const x = ps[0], a = x.out100.find(([o]) => o === i)[1] * (x.n < x.sn ? x.boost : 1); x.n += Math.ceil(miss / a - 1e-9); changed = true;
        }
      }
      if (!changed) converged = true; else lastMiss.forEach(i => capped.add(i));
    }
    if (!converged) return { ok: false, error: 'yerleşim sonlanmadı', warnings };
    if (capped.size) warnings.push({ type: 'dongu', text: `Geri dönüşümlü akış (${[...capped].map(i => D.items[i].n).join(', ')}): bu eşyaları tüketen makineler girdi bekleyerek boşta kalır (kesirli saat hızı yerine).` });
    const { sup, dem } = flow();
    const surplus = []; let solid = 0, points = 0;
    for (const i of produced) {
      const s = (sup[i] || 0) - (dem[i] || 0); if (s <= 1e-7) continue;
      const it = D.items[i], sinkable = it.f === 'Solid' && it.s > 0;
      surplus.push({ item: i, name: it.n, rate: s, sinkable, pointsPerMin: sinkable ? s * it.s : 0 });
      if (sinkable) { solid += s; points += s * it.s; } else warnings.push({ type: 'tikanma', item: i, text: `${it.n} fazlası ${s.toFixed(2)}/dk Sink'e gidemez (${it.f === 'Solid' ? 'puanı yok' : 'sıvı/gaz'}): depolama veya tüketici gerekir, yoksa hat tıkanır.` });
    }
    const sinks = solid > EPS ? Math.ceil(solid / SINK.itemsPerMin - EPS) : 0;
    const raw = plan.raw.map(o => { const need = dem[o.item] || 0, e = PL.extractorFor(o.item, popts.node || { purity: 'pure', clock: 1 }), per = e.rate100 * (e.clock || 1), n = Math.ceil(need / per - EPS);
      return { item: o.item, name: o.name, rate: need, extractor: o.extractorName, count: n, powerMW: n * e.mw * Math.pow(e.clock || 1, e.exp || MC.EXP_PROD) * pm }; });
    const rows = R.map(x => ({ id: x.row.id, name: x.row.name, machine: x.row.machine, machineName: x.row.machineName, machines: x.n, exact: x.row.exact, extraMachines: x.n - Math.ceil(x.row.exact - EPS), powerMW: pq(x) * x.p100 }));
    const totals = { machines: rows.reduce((a, r) => a + r.machines, 0) + raw.reduce((a, r) => a + r.count, 0) + sinks, powerMW: rows.reduce((a, r) => a + r.powerMW, 0) + raw.reduce((a, r) => a + r.powerMW, 0) + sinks * SINK.mw };
    return { ok: true, status: 'calculated', rows, raw, surplus, sink: { count: sinks, itemsPerMin: solid, mw: sinks * SINK.mw, pointsPerMin: points, status: SINK.status }, totals, warnings };
  }
  const api = { layout, SINK };
  g.SFCore = g.SFCore || {}; g.SFCore.integer = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
