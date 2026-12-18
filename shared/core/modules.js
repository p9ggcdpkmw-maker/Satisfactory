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
    // Gruplar: [[hammadde, hammadde], ...] birleşik modül (ör. demir+bakır tek bölgede). Planda 2'den az hammaddesi olan grup yok sayılır.
    const gOf = {}, gRaw = {};
    (opts.groups || []).forEach(gr => { const present = [...new Set(gr)].filter(i => rawSet.has(i) && i !== 'Desc_Water_C').sort(); if (present.length < 2) return; const k = 'g:' + present.join('+'); gRaw[k] = present; present.forEach(i => { gOf[i] = k; }); });
    const keyOf = i => gOf[i] || i, nameOf = k => (gRaw[k] ? gRaw[k].map(i => FAM[i] || i).join(' + ') : FAM[k] || k) + ' modülü';
    const mods = {}; const modOf = {};
    plan.rows.forEach(r => {
      const d = [...new Set([...deps(r)].map(keyOf))].sort();
      const key = opts.combined ? 'hub' : d.length === 1 ? d[0] : 'hub';
      const m = mods[key] || (mods[key] = { id: key, name: key === 'hub' ? 'Montaj merkezi' : nameOf(key), raw: key === 'hub' ? [] : (gRaw[key] || [key]), rows: [], machines: 0, powerMW: 0 });
      m.rows.push(r); m.machines += r.stack.machines; m.powerMW += r.powerMW; modOf[r.id] = m.id;
    });
    if (!opts.combined) plan.raw.forEach(r => { // yalnız çok-hammaddeli tariflerde kullanılan hammadde de kendi kaynak modülünü alır (çıkarıcı + ham madde akışı hub'a)
      const k = keyOf(r.item); if (r.item === 'Desc_Water_C' || mods[k]) return;
      mods[k] = { id: k, name: nameOf(k), raw: gRaw[k] || [k], rows: [], machines: 0, powerMW: 0 };
    });
    plan.raw.forEach(r => { // çıkarıcılar kendi hammaddesinin modülüne yazılır (yoksa hub)
      const m = mods[keyOf(r.item)] || mods.hub || (mods.hub = { id: 'hub', name: 'Montaj merkezi', raw: [], rows: [], machines: 0, powerMW: 0 });
      (m.extractors = m.extractors || []).push(r); m.machines += r.stack.machines; m.powerMW += r.powerMW;
    });
    return assemble(plan, mods, Object.fromEntries(plan.rows.map(r => [r.id, modOf[r.id]])), i => (mods[keyOf(i)] || {}).id, modOf, opts, optimize);
  }
  // Modüller kurulduktan sonra: modüller arası akış bağlantıları, yerleşim (place) ve taşıma önerisi. homeOf(hammadde) = o hammaddenin çıkarıldığı modül kimliği.
  function assemble(plan, mods, rowMod, homeOf, modOf, opts, place) {
    const rawSet = new Set(plan.raw.map(r => r.item)), producerOf = {}; plan.rows.forEach(r => r.outputs.forEach(o => { (producerOf[o.item] = producerOf[o.item] || []).push(r); }));
    // modül arası akış: bir modülün ürettiği, başka modülün tükettiği eşya
    const links = {};
    plan.rows.forEach(c => c.inputs.forEach(i => {
      if (rawSet.has(i.item)) { // ham madde başka modülde çıkarılıp bu tarifin modülüne taşınıyorsa akış bağlantısı
        const hid = homeOf(i.item), b = rowMod[c.id]; if (i.item === 'Desc_Water_C' || !hid || hid === b) return;
        const k = hid + '>' + b + '>' + i.item; links[k] = links[k] || { from: hid, to: b, item: i.item, name: i.name, rate: 0 }; links[k].rate += i.rate; return;
      }
      const ps = producerOf[i.item] || []; const tot = ps.reduce((s, p) => s + p.outputs.find(o => o.item === i.item).rate, 0) || 1;
      ps.forEach(p => { const a = rowMod[p.id], b = rowMod[c.id]; if (a === b) return; const share = i.rate * p.outputs.find(o => o.item === i.item).rate / tot; const k = a + '>' + b + '>' + i.item; links[k] = links[k] || { from: a, to: b, item: i.item, name: i.name, rate: 0 }; links[k].rate += share; });
    }));
    const modules = Object.values(mods);
    // Yer seçimi ağırlığı: bant/boru yolunun km başına malzemesi (gerçek taşıma bedeli); hız yerine bunu en aza indirir.
    Object.values(links).forEach(l => { const c = L.pathCost(l.item, l.rate, 1000); l.w = c ? c.perKm : l.rate; });
    place(modules, Object.values(links), opts.region);
    const lk = Object.values(links).map(l => {
      const a = mods[l.from], b = mods[l.to];
      const distanceM = a.placement && b.placement ? W.dist(a.placement, b.placement) : 0;
      return { ...l, distanceM, transport: L.recommend({ item: l.item, rate: l.rate, distanceM }) };
    });
    return { modules, links: lk, modOf, load: { kmPerMin: modules.loadKmPerMin, kmPerMinNaive: modules.loadKmPerMinNaive } };
  }
  // Yer seçimi: her hammadde modülü için aday bölgeler (kapasiteye göre ilk 8; bölge modu varsa yalnız dairedeki), montaj merkezi akış ağırlıklı merkez.
  // Amaç: toplam taşıma yükü = Σ (akış /dk × yatay mesafe km) en az, kapasite yeten bölgeler tercih. Koordinat inişi: sırayla her modülün en iyi adayı.
  // shortcut: arazi/yükseklik ve gerçek taşıma maliyeti (belt/boru/ray bedeli) yok, yalnız yatay mesafe; bu veri gelince maliyet işlevi değişir.
  function optimize(modules, links, region) {
    const by = Object.fromEntries(modules.map(m => [m.id, m])), hub = by.hub;
    const need = m => (m.extractors || []).reduce((s, r) => s + r.rate, 0);
    const needR = (m, r) => (m.extractors || []).filter(e => e.item === r).reduce((s, e) => s + e.rate, 0);
    modules.forEach(m => {
      m.cands = [];
      if (!m.raw.length) return;
      const per = m.raw.map(r => { let cs = W.sites(r, { clock: 2.5 }), outside = false;
        if (region) { const inR = cs.filter(c => W.dist(c, region) <= region.km * 1000); if (inR.length) cs = inR; else outside = true; } // bölgede yoksa: bölge dışından, uyarıyla
        return { r, cs: cs.slice(0, 8), outside }; });
      if (m.raw.length === 1) m.cands = per[0].cs.map(c => ({ ...c, enough: c.capacityPerMin >= need(m), outside: per[0].outside }));
      else { // birleşik modül: aday = her hammaddenin en iyi bölgeleri; bölgede olmayan/yetmeyen hammadde en iyi kaynak bölgesinden taşınır (taşıma yüküne girer)
        const by = {}; per.forEach(p => p.cs.forEach(c => { const o = by[c.label] || (by[c.label] = { ...c, caps: {} }); o.caps[p.r] = c.capacityPerMin; }));
        const cover = c => m.raw.reduce((a, r) => a + Math.min(1, (c.caps[r] || 0) / Math.max(1e-9, needR(m, r))), 0);
        m.cands = Object.values(by).map(c => ({ ...c, enough: m.raw.every(r => (c.caps[r] || 0) >= needR(m, r)), outside: per.some(p => p.outside) })).sort((a, b) => cover(b) - cover(a));
        m.best = Object.fromEntries(per.map(p => [p.r, p.cs[0]]));
      }
      m.site = m.cands.slice(0, 3);
    });
    const haulList = (m, c) => m.raw.length < 2 ? [] : m.raw.map(r => { const sh = Math.max(0, needR(m, r) - ((c.caps || {})[r] || 0)); return sh > 1e-9 && m.best[r] ? { item: r, rate: sh, km: W.dist(c, m.best[r]) / 1000, w: ((L.pathCost(r, sh, 1000) || {}).perKm) || sh } : null; }).filter(Boolean);
    const feas = m => { const f = m.cands.filter(c => c.enough); return f.length ? f : m.cands; };
    const raws = modules.filter(m => m.cands.length), pos = {};
    const wsum = (pts, ws) => { const sw = ws.reduce((a, b) => a + b, 0) || 1; return { x: pts.reduce((s, p, i) => s + p.x * ws[i], 0) / sw, y: pts.reduce((s, p, i) => s + p.y * ws[i], 0) / sw }; };
    const hubPos = () => { const l = links.filter(k => (k.from === 'hub' || k.to === 'hub') && pos[k.from === 'hub' ? k.to : k.from]); if (!hub || !l.length) return null; let h = wsum(l.map(k => pos[k.from === 'hub' ? k.to : k.from]), l.map(k => k.w == null ? k.rate : k.w)); // Weiszfeld: ağırlıklı geometrik medyan
      for (let i = 0; i < 20; i++) { const ws = l.map(k => (k.w == null ? k.rate : k.w) / Math.max(1, W.dist(h, pos[k.from === 'hub' ? k.to : k.from]))); h = wsum(l.map(k => pos[k.from === 'hub' ? k.to : k.from]), ws); } return h; };
    const cost = () => { const h = hubPos(); if (h) pos.hub = h; return links.reduce((s, k) => (pos[k.from] && pos[k.to] ? s + (k.w == null ? k.rate : k.w) * W.dist(pos[k.from], pos[k.to]) / 1000 : s), 0) + raws.reduce((s, m) => s + haulList(m, pos[m.id]).reduce((a, h) => a + h.w * h.km, 0), 0); };
    // başlangıç = eski kural: kapasitesi en yüksek bölge
    const naive = {}; raws.forEach(m => { naive[m.id] = feas(m)[0]; pos[m.id] = naive[m.id]; }); const costNaive = cost();
    const pick = {}; raws.forEach(m => (pick[m.id] = naive[m.id]));
    for (let round = 0; round < 8; round++) {
      let changed = false;
      raws.forEach(m => { let best = pick[m.id], bc = Infinity; feas(m).forEach(c => { pos[m.id] = c; const v = cost(); if (v < bc - 1e-9) { bc = v; best = c; } }); pos[m.id] = best; if (best !== pick[m.id]) { pick[m.id] = best; changed = true; } });
      if (!changed) break;
    }
    const costBest = cost();
    raws.forEach(m => { const c = pick[m.id], f = m.raw.length > 1 ? m.raw.map(i => FAM[i] || i).join(' + ') : FAM[m.raw[0]], moved = c !== naive[m.id];
      if (m.raw.length > 1) { // birleşik modül: eksik hammadde en iyi kaynak bölgesinden taşınır
        const hl = haulList(m, c), r1 = x => Math.round(x * 10) / 10; m.hauls = hl.map(h => ({ item: h.item, rate: h.rate, km: h.km }));
        m.placement = { cell: c.label, biomes: c.biomes, x: c.x, y: c.y, why: `${f} birleşik modül: ${hl.length ? 'taşınan ham madde: ' + hl.map(h => (FAM[h.item] || h.item) + ' ' + Math.round(h.rate) + '/dk, kaynak bölgesi ≈ ' + r1(h.km) + ' km').join('; ') : 'tüm hammaddeler bu bölgede yeterli'}.${c.outside ? ' UYARI: seçili bölgede kaynak yok; bölge dışından.' : ''}` };
        m.shortfall = false; m.outsideRegion = !!c.outside; m.extraCells = []; return;
      }
      m.placement = { cell: c.label, biomes: c.biomes, x: c.x, y: c.y, why: `${f}: ${c.count} düğüm, %250 hızda ${Math.round(c.capacityPerMin)}/dk kapasite${c.enough ? ` (ihtiyaç ${Math.round(need(m))}/dk karşılanır)` : ` (UYARI: ihtiyaç ${Math.round(need(m))}/dk tek bölgeye sığmıyor; birden çok bölge gerekir)`}${moved ? '; kapasitesi en yüksek bölge yerine taşıma yükünü azaltan bölge seçildi.' : '; en yüksek kapasiteli bölge, taşıma için de uygun.'}${c.outside ? ' UYARI: seçili bölgede bu kaynak yok; bölge dışından, taşıma gerekir.' : region ? ' Seçili bölge içinde.' : ''}` };
      m.shortfall = !c.enough; m.outsideRegion = !!c.outside;
      // Çok hücreli dağıtım: tek hücre yetmezse kalan ihtiyaç, kapasitesi en yüksek diğer adaylardan sırayla karşılanır (hücreler arası taşıma bedeli hesaplanmaz).
      m.extraCells = [];
      if (m.shortfall) { let acc = c.capacityPerMin; for (const x of m.cands.filter(y => y !== c).sort((u, v) => v.capacityPerMin - u.capacityPerMin)) { if (acc >= need(m)) break; m.extraCells.push({ cell: x.label, capacityPerMin: Math.round(x.capacityPerMin) }); acc += x.capacityPerMin; }
        m.multiEnough = acc >= need(m); m.placement.why += m.extraCells.length ? ` Ek bölgeler: ${m.extraCells.map(e => e.cell + ' (' + e.capacityPerMin + '/dk)').join(', ')}; ${m.multiEnough ? 'toplam ihtiyacı karşılar.' : 'aday bölgeler toplamı da yetmiyor.'}` : ''; } });
    if (hub) { const h = pos.hub || (raws.length ? wsum(raws.map(m => pick[m.id]), raws.map(m => Math.max(1e-6, m.powerMW))) : null);
      if (h) { const c = W.cellOf(h.x, h.y); hub.placement = { cell: c.label, biomes: W.biomesOf(c.gx, c.gy), x: h.x, y: h.y, why: 'Bağlı modüllere akışa göre ağırlıklı merkez (toplam taşıma yükünü en aza indirir).' }; }
      else hub.placement = { cell: 'X2Y0', biomes: ['Grass Fields'], ...W.centerOf(2, 0), why: 'Varsayılan başlangıç bölgesi.' }; }
    const total = Math.round(costBest * 10) / 10, naiveT = Math.round(costNaive * 10) / 10;
    modules.forEach(m => { delete m.cands; });
    modules.loadKmPerMin = total; modules.loadKmPerMinNaive = naiveT; // Σ akış(/dk) × mesafe(km)
  }
  // Kullanıcı yerleşimi değiştirince bağlantıları yeniden hesapla (özgürlük): placementOverride {modülId: hücre etiketi 'X2Y0'}
  function relocate(res, override) {
    const mods = Object.fromEntries(res.modules.map(m => [m.id, m]));
    Object.entries(override || {}).forEach(([id, label]) => { const m = mods[id]; const mm = /^X(\d)Y(\d)$/.exec(label); if (!m || !mm) return; const c = W.centerOf(+mm[1], +mm[2]); m.placement = { cell: label, biomes: W.biomesOf(+mm[1], +mm[2]), x: c.x, y: c.y, why: 'Kullanıcı seçimi.', manual: true }; });
    res.links.forEach(l => { const a = mods[l.from], b = mods[l.to]; l.distanceM = a.placement && b.placement ? W.dist(a.placement, b.placement) : 0; l.transport = L.recommend({ item: l.item, rate: l.rate, distanceM: l.distanceM }); });
    return res;
  }
  // Otomatik birleştirme: hammadde modülü sayısı maxFactories'i aşıyorsa, toplam taşıma yükünü (akış /dk x km, ham madde taşıması dahil) en az artıran çift birleştirilir.
  // Kullanıcı grupları (opts.groups) korunur; yalnız üstüne birleştirilir. maxFactories 0 = kapalı.
  function autoGroups(plan, opts) {
    let groups = (opts.groups || []).map(x => [...x]); const max = opts.maxFactories || 0; if (!max) return groups;
    const run = gr => split(plan, { groups: gr, region: opts.region, combined: opts.combined });
    for (let guard = 0; guard < 20; guard++) {
      const mods = run(groups).modules.filter(m => m.id !== 'hub' && m.raw.length); if (mods.length <= max) break;
      let best = null;
      for (let i = 0; i < mods.length; i++) for (let j = i + 1; j < mods.length; j++) {
        const u = [...mods[i].raw, ...mods[j].raw], g2 = groups.filter(gr => !gr.some(r => u.includes(r))).concat([u]), v = run(g2).load.kmPerMin;
        if (!best || v < best.v) best = { v, g2 };
      }
      groups = best.g2;
    }
    return groups;
  }
  const api = { split, assemble, relocate, optimize, autoGroups, FAM };
  g.SFCore = g.SFCore || {}; g.SFCore.modules = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
