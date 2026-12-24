// Haritadan başlayan yerleşim: önce en çok K fabrika yeri (hücre) seçilir, sonra her tarif girdilerine en yakın yere atanır.
// Amaç: toplam taşıma yükü = Σ (akış /dk x bant/boru malzemesi/km x yatay mesafe km) en az (ham madde ve ara ürün dahil).
// Kural: bol hammadde (demir, bakır, kireçtaşı) her yerde bulunduğundan yer belirlemez; nadir olan (kateryum, petrol, boksit...) bölgeleri çeker.
// Yalnız hedef üreten tarifler merkeze (montaj + Depot) gidebilir; diğerleri fabrika yerlerinden birine.
// shortcut: arazi/yükseklik yok (yalnız yatay mesafe); su ayrı ele alınmaz (su çıkarıcıları en çok su kullanan fabrikaya yazılır); aday = hammadde başına en iyi 8 bölge.
(function (g) {
  const C = g.SFCore || {};
  const W = C.world || require('./world.js'), L = C.logistics || require('./logistics.js'), M = C.modules || require('./modules.js');
  const D = g.SFData || require('../data/gamedata.js');
  const WATER = 'Desc_Water_C', FAM = M.FAM, fam = i => (FAM[i] || i).replace(/ \(.*\)$/, '');

  function layout(plan, opts) {
    const K = Math.max(1, opts.maxFactories || 6), region = opts.region;
    const rawSet = new Set(plan.raw.map(r => r.item).filter(i => i !== WATER)), rate = {}; plan.raw.forEach(r => { rate[r.item] = r.rate; });
    const rows = plan.rows, rowBy = Object.fromEntries(rows.map(r => [r.id, r]));
    const producerOf = {}; rows.forEach(r => r.outputs.forEach(o => { (producerOf[o.item] = producerOf[o.item] || []).push(r); }));
    const tgt = (plan.opts && plan.opts.targets) || [], isTarget = new Set(tgt.map(t => t.item));
    const noHub = !!opts.noHub; // Depot fabrikada: merkez kurulmaz, her ürün üretildiği yerden Depot'a yüklenir
    const hubOnly = noHub ? new Set() : new Set(rows.filter(r => r.outputs.some(o => isTarget.has(o.item))).map(r => r.id)); // merkeze gidebilen satırlar
    const wRow = {}; rows.forEach(r => { wRow[r.id] = r.inputs.filter(i => i.item === WATER).reduce((a, i) => a + i.rate, 0); });
    const wKm = p => W.waterNear(p.x, p.y).distM / 1000, wPer = f => ((L.pathCost(WATER, f, 1000) || {}).perKm) || f; // su borusu da taşıma maliyeti
    // ---- graf: uçlar {k:'raw'|'row'|'hub', id}; kenar ağırlığı = akış x malzeme/km
    const edges = [], wOf = (item, f) => ((L.pathCost(item, f, 1000) || {}).perKm) || f;
    const share = (item) => { const ps = producerOf[item] || [], tot = ps.reduce((s, p) => s + p.outputs.filter(o => o.item === item).reduce((a, o) => a + o.rate, 0), 0) || 1; return ps.map(p => [p, p.outputs.filter(o => o.item === item).reduce((a, o) => a + o.rate, 0) / tot]); };
    rows.forEach(c => c.inputs.forEach(i => {
      if (i.item === WATER) return;
      if (rawSet.has(i.item)) edges.push({ a: { k: 'raw', id: i.item }, b: { k: 'row', id: c.id }, f: i.rate, w: wOf(i.item, i.rate), item: i.item });
      else share(i.item).forEach(([p, sh]) => { if (p !== c) edges.push({ a: { k: 'row', id: p.id }, b: { k: 'row', id: c.id }, f: i.rate * sh, w: wOf(i.item, i.rate * sh), item: i.item }); });
    }));
    if (!noHub) tgt.forEach(t => share(t.item).forEach(([p, sh]) => edges.push({ a: { k: 'row', id: p.id }, b: { k: 'hub', id: 'hub' }, f: t.rate * sh, w: wOf(t.item, t.rate * sh), item: t.item })));
    const adj = {}; edges.forEach(e => { [e.a, e.b].forEach(n => (adj[n.k + n.id] = adj[n.k + n.id] || []).push(e)); });
    // ---- aday hücreler (hammadde başına en iyi 8 bölge)
    const cells = {}, best = {};
    rawSet.forEach(r => {
      let cs = W.sites(r, { clock: 2.5 }); if (region) { const inR = cs.filter(c => W.dist(c, region) <= region.km * 1000); if (inR.length) cs = inR; }
      if (!cs.length) throw new Error('Haritada boşta ' + D.items[r].n + ' düğümü yok; bu hedefler onsuz üretilemiyor');
      cs.slice(0, 8).forEach(c => { const o = cells[c.label] || (cells[c.label] = { ...c, caps: {} }); o.caps[r] = c.capacityPerMin; }); best[r] = cells[cs[0].label]; // caps taşıyan hücre nesnesi
    });
    const rawW = {}; edges.forEach(e => { if (e.a.k === 'raw') rawW[e.a.id] = (rawW[e.a.id] || 0) + e.w * e.f; });
    const score = c => [...rawSet].reduce((a, r) => a + (rawW[r] || 0) * Math.min(1, (c.caps[r] || 0) / Math.max(1e-9, rate[r])), 0);
    const cands = Object.values(cells).sort((a, b) => score(b) - score(a)).slice(0, 24);
    // kümeler: kullanıcı grubu (aynı çıkarma noktası) ya da tek hammadde
    const clusters = [], inGroup = new Set();
    (opts.groups || []).forEach(gr => { const p = [...new Set(gr)].filter(i => rawSet.has(i)); if (p.length > 1) { clusters.push(p); p.forEach(i => inGroup.add(i)); } });
    rawSet.forEach(r => { if (!inGroup.has(r)) clusters.push([r]); });
    const d = (a, b) => W.dist(a, b) / 1000;
    // shortcut: fabrika başına makine tavanı sezgisel (3 x ortalama); gerçek tavan oyun içi yerleşim alanına bağlı
    const total = rows.reduce((a, r) => a + r.stack.machines, 0), cap = Math.max(1, (opts.capFactor || 1.5) * total / K), nMin = Math.min(K, Math.max(1, Math.ceil(total / cap)));

    function solve(chosen) {
      const asg = {}, sup = {}; let hub = null;
      const posOfRow = id => (asg[id] === -1 ? hub : chosen[asg[id]]);
      const pos = n => (n.k === 'hub' ? hub : n.k === 'raw' ? sup[n.id] : posOfRow(n.id));
      // başlangıç: ham madde en iyi bölgeden, satır girdilerinin ağırlıklı merkezine en yakın yere
      rawSet.forEach(r => { sup[r] = best[r]; });
      const centroid = pts => { const sw = pts.reduce((a, p) => a + p.w, 0) || 1; return { x: pts.reduce((a, p) => a + p.x * p.w, 0) / sw, y: pts.reduce((a, p) => a + p.y * p.w, 0) / sw }; };
      hub = centroid(chosen.map(c => ({ x: c.x, y: c.y, w: 1 })));
      const load = () => { const l = chosen.map(() => 0); rows.forEach(r => { if (asg[r.id] >= 0) l[asg[r.id]] += r.stack.machines; }); return l; };
      [...rows].sort((a, b) => b.stack.machines - a.stack.machines).forEach(r => { const pts = (adj['row' + r.id] || []).filter(e => e.b.id === r.id && e.a.k === 'raw').map(e => ({ ...sup[e.a.id], w: e.w * e.f })); const ctr = pts.length ? centroid(pts) : hub; let bi = 0, bd = Infinity; const l = load(); chosen.forEach((c, i) => { const v = d(c, ctr) + (l[i] + r.stack.machines > cap && chosen.length >= nMin ? 1e6 : 0); if (v < bd) { bd = v; bi = i; } }); asg[r.id] = bi; });
      const rowCost = (r, a) => { const p = a === -1 ? hub : chosen[a]; return (wRow[r.id] ? wPer(wRow[r.id]) * wKm(p) : 0) + (adj['row' + r.id] || []).reduce((s, e) => { const o = e.a.k === 'row' && e.a.id === r.id ? e.b : e.a; const q = pos(o); return q ? s + e.w * d(p, q) : s; }, 0); };
      const supCost = (r, p) => (adj['raw' + r] || []).reduce((s, e) => s + e.w * d(p, pos(e.b)), 0) + Math.max(0, rate[r] - (p.caps ? p.caps[r] || 0 : 0)) / Math.max(1e-9, rate[r]) * (adj['raw' + r] || []).reduce((s, e) => s + e.w, 0) * d(p, best[r]);
      for (let it = 0; it < 5; it++) {
        let moved = false;
        clusters.forEach(cl => { const opts2 = [...chosen, ...cl.map(r => best[r])]; let bp = null, bc = Infinity; opts2.forEach(p => { const v = cl.reduce((s, r) => s + supCost(r, p), 0); if (v < bc - 1e-9) { bc = v; bp = p; } }); cl.forEach(r => { if (sup[r] !== bp) { sup[r] = bp; moved = true; } }); });
        rows.forEach(r => { let ba = asg[r.id], bc = rowCost(r, ba); const l = load(); (hubOnly.has(r.id) ? [-1] : []).concat(chosen.map((_, i) => i)).forEach(a => { if (a === -1) { const v = rowCost(r, -1); if (v < bc - 1e-9) { bc = v; ba = -1; } return; } if (a !== asg[r.id] && l[a] + r.stack.machines > cap && chosen.length >= nMin) return; const v = rowCost(r, a); if (v < bc - 1e-9) { bc = v; ba = a; } }); if (ba !== asg[r.id]) { asg[r.id] = ba; moved = true; } });
        const hp = []; edges.forEach(e => { if (e.b.k === 'hub') { const q = pos(e.a); if (q) hp.push({ x: q.x, y: q.y, w: e.w * e.f }); } });
        rows.forEach(r => { if (asg[r.id] === -1) (adj['row' + r.id] || []).forEach(e => { const o = e.a.k === 'row' && e.a.id === r.id ? e.b : e.a; const q = o.k === 'hub' ? null : pos(o); if (q) hp.push({ x: q.x, y: q.y, w: e.w * e.f }); }); });
        if (hp.length) { let h = centroid(hp); for (let i = 0; i < 12; i++) h = centroid(hp.map(p => ({ ...p, w: p.w / Math.max(1, d(h, p)) }))); hub = h; }
        if (!moved) break;
      }
      const cost = rows.reduce((s, r) => s + (wRow[r.id] ? wPer(wRow[r.id]) * wKm(asg[r.id] === -1 ? hub : chosen[asg[r.id]]) : 0), 0) + edges.reduce((s, e) => { const a = pos(e.a), b = pos(e.b); return a && b ? s + e.w * d(a, b) : s; }, 0) + [...rawSet].reduce((s, r) => { const q = sup[r], tw = (adj['raw' + r] || []).reduce((a, e) => a + e.w, 0); return s + Math.max(0, rate[r] - (q.caps ? q.caps[r] || 0 : 0)) / Math.max(1e-9, rate[r]) * tw * d(q, best[r]); }, 0);
      return { asg, sup, hub, cost };
    }
    // Önceki planın yerleri (opts.site): tarifler, ham maddeler ve ayarlar aynıysa arama yapılmaz, yalnız miktarlar güncellenir (değişiklikte fabrika yerinden oynamaz).
    const sig = JSON.stringify([rows.map(r => r.id).sort(), [...rawSet].sort(), K, opts.groups || [], opts.waterMaxKm, opts.capFactor, region || null, !!opts.noHub, W.blockKey()]), prev = opts.site && opts.site.sig === sig ? opts.site : null;
    const out = (chosen, S, alts) => Object.assign(build(plan, opts, { alts, wKm, chosen, S, rate, rawSet, best, rows, rowBy, hubOnly, naive: M.split(plan, { region }).load.kmPerMinNaive }), { site: { sig, chosen, S, alts, labels: chosen.map(c => c.label) } });
    if (prev && prev.S) return out(prev.chosen, prev.S, prev.alts);
    if (prev && prev.labels.every(l => cells[l])) { const ch = prev.labels.map(l => cells[l]); return out(ch, solve(ch), prev.alts); } // hazır plan: yalnız bölge adları saklanır
    // ---- fabrika yerlerini seç: açgözlü ekleme + tek tek değiştirme
    let chosen = [], cur = Infinity;
    while (chosen.length < K) {
      let bc = Infinity, bs = null; cands.forEach(c => { if (!chosen.includes(c)) { const v = solve(chosen.concat(c)).cost; if (v < bc) { bc = v; bs = c; } } });
      if (!bs || (chosen.length >= nMin && bc >= cur - 1e-6)) break; chosen.push(bs); cur = bc;
    }
    for (let pass = 0; pass < 2; pass++) { let imp = false; chosen.forEach((c, i) => { cands.forEach(x => { if (chosen.includes(x)) return; const t = chosen.slice(); t[i] = x; const v = solve(t).cost; if (v < cur - 1e-6) { chosen = t; cur = v; imp = true; } }); }); if (!imp) break; }
    const S = solve(chosen);
    // alternatif konumlar: her fabrika yeri için en iyi 3 başka aday ve toplam taşıma yükü farkı (%)
    const alts = {}; chosen.forEach((c, i) => { alts[c.label] = cands.filter(x => !chosen.includes(x)).map(x => { const t = chosen.slice(); t[i] = x; return { cell: x.label, biomes: x.biomes, dPct: (solve(t).cost / Math.max(1e-9, S.cost) - 1) * 100, water: Math.round(wKm(x) * 100) / 100 }; }).sort((a, b) => a.dPct - b.dPct).slice(0, 3); });
    return out(chosen, S, alts);
  }

  // Düğüm saflığına göre çıkarıcılar: hücredeki gerçek düğümler (saf > normal > bozuk) sırayla doldurulur, her düğüme bir çıkarıcı.
  // clockMax: çıkarıcı saat üst sınırı (1 = Power Shard yok; 1,5/2/2,5 = 1/2/3 shard). Hücre %100'de yetmezse hız, yalnız gerektiği kadar (en çok 2,5) artar; ondan fazlası "short" olarak başka yerden varsayılır.
  const MULT = { impure: 0.5, normal: 1, pure: 2 };
  // shortcut: su yüksekliği veride yok, uzaklık eşiği (waterMaxKm, varsayılan 2 km, kullanıcı tercihi) kullanılır; yükseklik verisi gelince fark (<=10 m düz boru) ölçütüne geç.
  // Kaynak kuyusu (azot): hız ve güç, kuyu başına bir Resource Well Pressurizer'dadır ve kuyunun bütün çıkarıcılarına birden uygulanır; çıkarıcı güç istemez (wiki).
  // list'teki uyduları kuyuya göre gruplar, her kuyuya aynı miktarı veren tek hız yazar.
  const PRESS = D.machines.Build_FrackingSmasher_C, wellsOf = list => {
    const cores = W.nodes.filter(n => n.type === 'frackingCore'), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), by = {};
    list.forEach(n => { const c = cores.reduce((a, b) => (far(b, n) < far(a, n) ? b : a)); (by[c.i] = by[c.i] || []).push(n); });
    return Object.values(by).map(ns => { const cap = ns.reduce((a, n) => a + MULT[n.purity], 0), clock = ns.reduce((a, n) => a + MULT[n.purity] * n.clock, 0) / cap; ns.forEach(n => { n.clock = clock; }); return { n: ns.length, clock, powerMW: PRESS.mw * Math.pow(clock, PRESS.exp), shards: Math.max(0, Math.ceil((clock - 1) / 0.5 - 1e-9)) }; });
  };
  // Tam dolu bant ya da boru en küçük aksamada eksik verir: bir düğümün çıkışı en çok %95 doldurur, kalanı başka düğümden gelir. Düğümler öyle yetmiyorsa sonuna kadar dolar.
  // capAt(sınır): düğümlerin o sınırla toplam verimi
  const FILL = (g.SFCore && g.SFCore.machine || require('./machine.js')).FILL, lineTop = (item, need, capAt) => { const full = Math.max(...((D.items[item] || {}).f === 'Solid' ? L.belts() : L.pipes()).map(b => b.perMin)); return capAt(FILL * full) < need - 1e-9 ? full : FILL * full; };
  function nodeAlloc(e, info, clockMax, order) { // order: hazır sıralı düğüm listesi (placement.js); verilirse hücreye bakılmaz
    const m = D.machines[e.extractor], base = m && m.ex && m.ex.perMin;
    if (!info || !base || !e.rate) return null;
    // gerçek düğümler (kurulu çıkarıcıların düğümleri hariç, World.setBlocked): saf > normal > bozuk; koordinat cm
    let real = order || W.nodes.filter(n => n.res === e.item && W.minable(n) && n.cell.label === info.label && !W.isBlocked(n.i)).sort((a, b) => MULT[b.purity] - MULT[a.purity]);
    // Bölge yetmezse en yakın komşu düğümlerden tamamla (bölge dışı: far = mesafe, cm). Taşıma/konum bu planda modellenmez, yalnız işaretlenir.
    const far = new Map(), capTo = top => real.reduce((t, n) => t + Math.min(MULT[n.purity] * base * 2.5, top), 0), safe = lineTop(e.item, 0, capTo);
    if (!order && capTo(safe) < e.rate - 1e-9) for (const { n, d } of W.nodes.filter(n => n.res === e.item && W.minable(n) && n.cell.label !== info.label && !W.isBlocked(n.i)).map(n => ({ n, d: Math.hypot(n.x - info.x, n.y - info.y) })).sort((a, b) => a.d - b.d)) { if (capTo(safe) >= e.rate - 1e-9) break; real.push(n); far.set(n, d); }
    const nodes = real.map(n => MULT[n.purity]);
    const cap100 = nodes.reduce((a, x) => a + x * base, 0); if (!cap100) return null;
    // Bant tavanı: bir düğümün çıkışı tek banta gider (Tier profilinde en yüksek AÇIK bant). Oyun sonu (Mk.3 madenci, Mk.6 bant) kapasitesi ayrıca tutulur: "bu Tier'da yetersiz, oyun sonunda yeter" uyarısı için.
    const bmax = lineTop(e.item, e.rate, capTo), bLate = D.machines.Build_ConveyorBeltMk6_C.perMin, ex3 = D.machines.Build_MinerMk3_C.ex.perMin, nodeCap = (x, clk) => Math.min(x * base * clk, bmax);
    const lateCap = nodes.reduce((a, x) => a + Math.min(x * ex3 * 2.5, bLate), 0), capNow = clk => nodes.reduce((a, x) => a + nodeCap(x, clk), 0);
    const clk = Math.max(clockMax || 1, Math.min(2.5, e.rate / cap100)), served = Math.min(e.rate, capNow(2.5));
    let rem = served, n = 0, power = 0, shards = 0; const list = [];
    for (const x of nodes) { if (rem <= 1e-9) break; const take = Math.min(rem, nodeCap(x, clk)); rem -= take; const nd = real[n]; list.push({ i: nd.i, x: nd.x, y: nd.y, z: nd.z, purity: nd.purity, clock: take / (x * base), far: far.get(nd) || 0 }); n++; }
    // Aynı saflıktaki düğümler yükü eşit paylaşır: biri %250, öteki %97 yerine ikisi de %174. Tek hız yazılır, az güç çeker, bantlar boşalır.
    Object.keys(MULT).forEach(p => { const same = list.filter(x => x.purity === p), c = same.reduce((a, x) => a + x.clock, 0) / same.length; same.forEach(x => { x.clock = c; }); });
    list.forEach(({ clock: c }) => { power += m.mw * Math.pow(c, m.exp || 1.321929); if (c > 1 + 1e-9) shards += Math.ceil((c - 1) / 0.5 - 1e-9); });
    const wells = e.extractor === 'Build_FrackingExtractor_C' ? wellsOf(list) : []; if (wells.length) { power = wells.reduce((a, w) => a + w.powerMW, 0); shards = wells.reduce((a, w) => a + w.shards, 0); }
    return { count: n, press: wells.length, power, shards, short: Math.max(0, e.rate - served), lateCap, clock: clk, nodes: info.purity, list };
  }
  // çözümden modül nesneleri (modules.split ile aynı biçim) ve bağlantılar
  function build(plan, opts, X) {
    const { chosen, S, rate, rawSet, best } = X, region = opts.region, mods = {}, rowMod = {}, homeOf = {};
    const mk = (id, name, cell) => (mods[id] = { id, name, raw: [], rows: [], machines: 0, powerMW: 0, _cell: cell });
    const idOf = c => (chosen.includes(c) ? 'site:' + c.label : 'mine:' + c.label);
    const supply = {}; rawSet.forEach(r => { const c = S.sup[r], id = idOf(c); (supply[id] = supply[id] || { cell: c, raws: [] }).raws.push(r); });
    X.rows.forEach(r => { const a = S.asg[r.id]; if (a === -1) { mods.hub = mods.hub || mk('hub', 'Montaj merkezi', null); rowMod[r.id] = 'hub'; } else { const c = chosen[a], id = 'site:' + c.label; mods[id] = mods[id] || mk(id, '', c); rowMod[r.id] = id; } const m = mods[rowMod[r.id]]; m.rows.push(r); m.machines += r.stack.machines; m.powerMW += r.powerMW; });
    Object.entries(supply).forEach(([id, s]) => { const m = mods[id] || mk(id, '', s.cell); m.raw = s.raws; s.raws.forEach(r => (homeOf[r] = id)); });
    if (!opts.noHub) mods.hub = mods.hub || mk('hub', 'Montaj merkezi', null);
    // çıkarıcılar: ham madde kendi noktasına; su en çok su kullanan modüle
    const waterUse = {}; X.rows.forEach(r => r.inputs.forEach(i => { if (i.item === 'Desc_Water_C') waterUse[rowMod[r.id]] = (waterUse[rowMod[r.id]] || 0) + i.rate; }));
    plan.raw.forEach(e => {
      if (e.item !== 'Desc_Water_C') { // seçilen hücrede bu madenden düğüm yoksa en yakın düğümlü bölge kullanılır
        const m = mods[homeOf[e.item]] || mods.hub, c = S.sup[e.item], ws = c ? W.sites(e.item) : [], info = ws.find(x => x.label === c.label) || ws.slice().sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y))[0], a = nodeAlloc(e, info, (opts.minerClocks && opts.minerClocks[e.item]) || opts.minerClock || 1); // minerClocks: eşya başına madenci hızı (kart kutusu), yoksa genel
        let x = e;
        if (a) { const sc = Math.ceil(a.short / (e.perExtractor || 1) - 1e-9); x = { ...e, stack: { ...e.stack, machines: a.count + sc }, powerMW: a.power + (e.rate ? e.powerMW * a.short / e.rate : 0), shards: a.shards, press: a.press, nodeClock: a.clock, nodes: a.nodes, nodeList: a.list, short: a.short, lateCap: a.lateCap }; }
        (m.extractors = m.extractors || []).push(x); m.machines += x.stack.machines + (x.press || 0); m.powerMW += x.powerMW; return;
      }
      const gross = Object.values(waterUse).reduce((a, b) => a + b, 0) || 1; // shortcut: tarifler suyu geri de üretir; net çıkarma brüt kullanıma orantılı bölünür, modüller arası su ticareti yok
      Object.entries(waterUse).forEach(([id, g0]) => { const u = e.rate * g0 / gross; // su: her modül kendi payını kendi çıkarır
        const m = mods[id], ex = { ...e, rate: u, stack: { ...e.stack, exact: u / e.perExtractor, machines: Math.ceil(u / e.perExtractor - 1e-9) }, powerMW: e.powerMW * u / e.rate };
        (m.extractors = m.extractors || []).push(ex); m.machines += ex.stack.machines; m.powerMW += ex.powerMW;
        // shortcut: 250% saat ve Mk.2 boru 600 m³/dk üst sınırı Docs/oyuncu değeri; göl çıkarıcı sınırı ve 9 m derinlik şartı doğrulanmadı
        m.water = { perMin: u, extractors100: ex.stack.machines, extractors250: Math.ceil(u / (e.perExtractor * 2.5) - 1e-9), pipes: Math.ceil(u / 600 - 1e-9) };
      });
    });
    Object.values(mods).forEach(m => { if (m.id !== 'hub' && !m.rows.length && !(m.extractors || []).length) delete mods[m.id]; });
    const place = modules => {
      const by = Object.fromEntries(modules.map(m => [m.id, m]));
      modules.forEach(m => {
        const c = m._cell; delete m._cell; if (m.water) { m.water.distKm = Math.round(X.wKm(c || S.hub) * 100) / 100; m.water.farFromWater = m.water.distKm > (opts.waterMaxKm || 2); const lp = c || S.hub; m.water.lift = W.waterLift(lp.x, lp.y, { perMin: m.water.perMin }); } m.extraCells = []; m.shortfall = false; m.outsideRegion = false;
        if (m.id === 'hub') { const h = S.hub, cc = W.cellOf(h.x, h.y); m.placement = { cell: cc.label, biomes: W.biomesOf(cc.gx, cc.gy), x: h.x, y: h.y, why: 'Fabrikalardan gelen ürün akışına göre ağırlıklı merkez (toplam taşıma yükünü en aza indirir).' }; return; }
        const own = m.raw.filter(r => (c.caps[r] || 0) > 0), far = m.raw.filter(r => !(c.caps[r] > 0) || c.caps[r] < rate[r]);
        const sh = far.filter(r => (c.caps[r] || 0) < rate[r]);
        m.alternatives = (X.alts[c.label] || []).map(a => ({ ...a, dPct: Math.round(a.dPct * 10) / 10 })); // toplam taşıma yükü farkı; arazi/yükseklik hesaba katılmadı
        m.headroom = own.map(r => ({ item: r, spare: Math.max(0, Math.round((c.caps[r] || 0) - rate[r])) })); // genişleme payı: %250 hızda yerel kapasite - plan ihtiyacı
        m.hauls = sh.map(r => ({ item: r, rate: rate[r] - (c.caps[r] || 0), km: W.dist(c, best[r]) / 1000 })).filter(h => h.km > 0.05);
        const fr = m.raw.filter(r => r !== 'Desc_Water_C').slice(0, 3).map(r => fam(r).replace(/ \(.*\)$/, '')); m.name = (fr.length ? fr.join(' + ') + (m.id.startsWith('mine:') ? ' madeni' : ' fabrikası') : 'Montaj fabrikası') + ' · ' + c.label;
        m.placement = { cell: c.label, biomes: c.biomes, x: c.x, y: c.y, why: `${m.rows.length} tarif${own.length ? '; bu bölgedeki hammadde: ' + own.map(r => fam(r) + ' (%250 hızda ' + Math.round(c.caps[r]) + '/dk)').join(', ') : ''}${m.hauls.length ? '; taşınan hammadde: ' + m.hauls.map(h => fam(h.item) + ' ' + Math.round(h.rate) + '/dk ≈ ' + Math.round(h.km * 10) / 10 + ' km').join(', ') : ''}.${region ? ' Seçili bölge içinde.' : ''}` };
      });
      modules.loadKmPerMin = Math.round(S.cost * 10) / 10; modules.loadKmPerMinNaive = X.naive;
    };
    const modOf = Object.assign({}, rowMod);
    return M.assemble(plan, mods, rowMod, i => homeOf[i], modOf, opts, place);
  }
  // Fabrika sayısını otomatik seç: fabrika başına makine sınırını aşmayan düzenler arasında taşıma yükü (km/dk) en düşüğü.
  // shortcut: yalnız en küçük uygun K'dan 4 adet denenir (hız için); sınırı sağlayan hiç düzen yoksa en az yüklü olan seçilir.
  function autoK(plan, opts, limit) {
    const total = plan.rows.reduce((a, r) => a + r.stack.machines, 0), lim = Math.max(1, limit || 300), k0 = Math.max(2, Math.ceil(total / lim)), tried = [];
    for (let K = k0; K < k0 + 4; K++) {
      const r = layout(plan, Object.assign({}, opts, { maxFactories: K })), ms = r.modules.filter(m => m.id !== 'hub');
      tried.push({ K, factories: ms.length, km: r.modules.loadKmPerMin, maxMachines: Math.max(0, ...ms.map(m => m.machines)) });
    }
    const ok = tried.filter(t => t.maxMachines <= lim), pool = ok.length ? ok : tried;
    const best = pool.reduce((a, t) => (ok.length ? t.km < a.km : t.maxMachines < a.maxMachines) ? t : a);
    return { K: best.K, tried, limit: lim };
  }
  const api = { layout, autoK, nodeAlloc, wellsOf, lineTop };
  g.SFCore = g.SFCore || {}; g.SFCore.sites = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
