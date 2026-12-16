// Planı modüllere böler: tek hammaddeye dayanan zincir = o hammaddenin modülü; birden çok hammaddeye dayanan = montaj merkezi (hub).
// Su her yerde bulunduğu için bağımlılık sayımında yok sayılır (suya bağlı zincir kendi madeninin modülünde kalır).
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const W = g.SFCore && g.SFCore.world || require('./world.js');
  const L = g.SFCore && g.SFCore.logistics || require('./logistics.js');
  const FAM = { Desc_OreIron_C: 'Demir', Desc_OreCopper_C: 'Bakır', Desc_Stone_C: 'Kireçtaşı', Desc_Coal_C: 'Kömür', Desc_OreGold_C: 'Kateryum', Desc_RawQuartz_C: 'Kuvars', Desc_Sulfur_C: 'Kükürt', Desc_OreBauxite_C: 'Alüminyum (boksit)', Desc_OreUranium_C: 'Uranyum', Desc_SAM_C: 'SAM', Desc_LiquidOil_C: 'Petrol', Desc_NitrogenGas_C: 'Azot' };

  function split(plan, opts) {
    opts = opts || {};
    const producerOf = {}; plan.rows.forEach(r => r.outputs.forEach(o => { (producerOf[o.item] = producerOf[o.item] || []).push(r); }));
    const rawSet = new Set(plan.raw.map(r => r.item));
    const memo = new Map();
    const deps = row => { // satırın (suyu saymayan) hammadde kümesi
      if (memo.has(row.id)) return memo.get(row.id);
      memo.set(row.id, new Set()); // döngü koruması
      const s = new Set();
      row.inputs.forEach(i => {
        if (rawSet.has(i.item)) { if (i.item !== 'Desc_Water_C') s.add(i.item); }
        else (producerOf[i.item] || []).forEach(p => p !== row && deps(p).forEach(x => s.add(x)));
      });
      memo.set(row.id, s); return s;
    };
    const mods = {}; const modOf = {};
    plan.rows.forEach(r => {
      const d = [...deps(r)].sort();
      const key = opts.combined ? 'hub' : d.length === 1 ? d[0] : 'hub';
      const m = mods[key] || (mods[key] = { id: key, name: key === 'hub' ? 'Montaj merkezi' : (FAM[key] || key) + ' modülü', raw: key === 'hub' ? [] : [key], rows: [], machines: 0, powerMW: 0 });
      m.rows.push(r); m.machines += r.stack.machines; m.powerMW += r.powerMW; modOf[r.id] = m.id;
    });
    plan.raw.forEach(r => { // çıkarıcılar kendi hammaddesinin modülüne yazılır (yoksa hub)
      const m = mods[r.item] || mods.hub || (mods.hub = { id: 'hub', name: 'Montaj merkezi', raw: [], rows: [], machines: 0, powerMW: 0 });
      (m.extractors = m.extractors || []).push(r); m.machines += r.stack.machines; m.powerMW += r.powerMW;
    });
    // modül arası akış: bir modülün ürettiği, başka modülün tükettiği eşya
    const links = {};
    const rowMod = Object.fromEntries(plan.rows.map(r => [r.id, modOf[r.id]]));
    plan.rows.forEach(c => c.inputs.forEach(i => {
      if (rawSet.has(i.item)) return;
      const ps = producerOf[i.item] || []; const tot = ps.reduce((s, p) => s + p.outputs.find(o => o.item === i.item).rate, 0) || 1;
      ps.forEach(p => { const a = rowMod[p.id], b = rowMod[c.id]; if (a === b) return; const share = i.rate * p.outputs.find(o => o.item === i.item).rate / tot; const k = a + '>' + b + '>' + i.item; links[k] = links[k] || { from: a, to: b, item: i.item, name: i.name, rate: 0 }; links[k].rate += share; });
    }));
    const modules = Object.values(mods);
    modules.forEach(m => {
      m.site = m.raw.length ? W.sites(m.raw[0], { clock: 1 }).slice(0, 3) : [];
      m.placement = m.site[0] ? { cell: m.site[0].label, biomes: m.site[0].biomes, x: m.site[0].x, y: m.site[0].y, why: `${FAM[m.raw[0]]}: en yüksek kapasiteli bölge (${m.site[0].count} düğüm, %100 Mk.3 ile ${Math.round(m.site[0].capacityPerMin)}/dk).` } : null;
    });
    // hub konumu: modüllerin ağırlıklı (akış) merkezi
    const hub = mods.hub; const pts = modules.filter(m => m.placement && m !== hub);
    if (hub) {
      if (pts.length) { const w = pts.map(m => Math.max(1e-6, m.powerMW)); const sw = w.reduce((a, b) => a + b, 0); const x = pts.reduce((s, m, i) => s + m.placement.x * w[i], 0) / sw, y = pts.reduce((s, m, i) => s + m.placement.y * w[i], 0) / sw; const c = W.cellOf(x, y); hub.placement = { cell: c.label, biomes: W.biomesOf(c.gx, c.gy), x, y, why: 'Modüllerin güce göre ağırlıklı merkezi (taşıma mesafesini azaltır).' }; }
      else hub.placement = { cell: 'X2Y0', biomes: ['Grass Fields'], ...W.centerOf(2, 0), why: 'Varsayılan başlangıç bölgesi.' };
    }
    const lk = Object.values(links).map(l => {
      const a = mods[l.from], b = mods[l.to];
      const distanceM = a.placement && b.placement ? W.dist(a.placement, b.placement) : 0;
      return { ...l, distanceM, transport: L.recommend({ item: l.item, rate: l.rate, distanceM }) };
    });
    return { modules, links: lk, modOf };
  }
  // Kullanıcı yerleşimi değiştirince bağlantıları yeniden hesapla (özgürlük): placementOverride {modülId: hücre etiketi 'X2Y0'}
  function relocate(res, override) {
    const mods = Object.fromEntries(res.modules.map(m => [m.id, m]));
    Object.entries(override || {}).forEach(([id, label]) => { const m = mods[id]; const mm = /^X(\d)Y(\d)$/.exec(label); if (!m || !mm) return; const c = W.centerOf(+mm[1], +mm[2]); m.placement = { cell: label, biomes: W.biomesOf(+mm[1], +mm[2]), x: c.x, y: c.y, why: 'Kullanıcı seçimi.', manual: true }; });
    res.links.forEach(l => { const a = mods[l.from], b = mods[l.to]; l.distanceM = a.placement && b.placement ? W.dist(a.placement, b.placement) : 0; l.transport = L.recommend({ item: l.item, rate: l.rate, distanceM: l.distanceM }); });
    return res;
  }
  const api = { split, relocate, FAM };
  g.SFCore = g.SFCore || {}; g.SFCore.modules = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
