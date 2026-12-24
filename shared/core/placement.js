// Yer seçimi: fabrikaların yeri ve ham madde düğümleri tüm harita taranarak BİRLİKTE seçilir (bölge/hücre sınırı yok).
// Aday: haritada 254 m aralıklı her nokta. Ceza birimi "hat·km": döşenecek bant ve boru sayısı x kuş uçuşu km (bu uzaklıklarda taşıma bant ve borudur, logistics.recommend; boru K.pipe kat sayılır).
//  - ham madde: noktaya en ucuz gerçek düğümler, düğüm başına bir hat (uzaklık + düşük saflık + Power Shard); kurulu düğümler (save, World.setBlocked) hiç aday olmaz
//  - su: gereken boru adedi x km + pompa / çok yüksek ek cezası       - fabrikalar arası: eşya başına en az bir hat
//  - arazi: pürüz, üstüne gelen düğüm, su yüzeyi                       - kayıttaki binaların ve öbür fabrikaların üstüne gelinmez
// Ağırlıklar (K) varsayım olduğundan tek değere güvenilmez: ana dört ağırlık yarıya ve iki katına alınıp 9 durumda da çözülür, en kötü durumda en az kaybettiren yerleşim seçilir (o.quick: yalnız temel durum).
// shortcut: ağırlıklar oyunda ölçülmedi.
(function (g) {
  const C = g.SFCore || {}, D = g.SFData || require('../data/gamedata.js'), W = C.world || require('./world.js'), L = C.logistics || require('./logistics.js'), SI = C.sites || require('./sites.js');
  const K = { roughM: 30, nodeKm: 0.1, seaKm: 5, pump: 0.5, high: 5, purityKm: 0.3, shard: 0.05, node: 0.05, pipe: 2, maxBuildings: 5 }; // roughM: bu kadar m yükseklik farkı = 1 km uzaklık; pump/high: boru başına km karşılığı; node: madenci başına; pipe: bir boru kaç banda bedel
  const SCEN = [K, ...['roughM', 'seaKm', 'pipe', 'high'].flatMap(k => [0.5, 2].map(m => Object.assign({}, K, { [k]: K[k] * m }, k === 'high' ? { pump: K.pump * m } : {})))];
  const STEP = 25400, km = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / 100000;
  const BELT = D.machines.Build_ConveyorBeltMk6_C.perMin, PIPE = D.machines.Build_PipelineMK2_C.perMin, hat = (item, rate, K) => { const it = D.items[item]; return it && it.f !== 'Solid' ? K.pipe * Math.ceil(rate / PIPE - 1e-9) : Math.ceil(rate / BELT - 1e-9); };
  // Çıkarıcının gerçekten kurulabildiği düğümler: madenci/petrol pompası yalnız "node", kuyu çıkarıcısı yalnız uydu. Petrol düğümü yetmezse eksik açıkça kalır.
  const usable = (e, blocked) => W.nodes.filter(n => n.res === e.item && n.type === (e.extractor === 'Build_FrackingExtractor_C' ? 'frackingSatellite' : 'node') && !W.isBlocked(n.i));
  // En kısa bağlantı ağının boyu (km); elektrik kuleleri için (infra.js).
  function mst(pts) { const d = pts.map(p => km(p, pts[0])), on = pts.map((_, i) => i === 0); let t = 0; for (let n = 1; n < pts.length; n++) { let b = -1; for (let i = 0; i < pts.length; i++) if (!on[i] && (b < 0 || d[i] < d[b])) b = i; on[b] = true; t += d[b]; for (let i = 0; i < pts.length; i++) if (!on[i]) d[i] = Math.min(d[i], km(pts[i], pts[b])); } return t; }
  // Madenci hızı kullanıcının seçtiği üst sınırdır (Gelişmiş ayarlar ya da karttaki kutu): plan daha hızlısına geçmez, düğüm yetmezse eksik açıkça kalır.
  // Aynı saflıktakiler eşit verir, o yüzden her saflıktan en yakınları alınır; saf, normal ve fakir adetlerinin bütün bileşimleri denenir, en ucuzu seçilir. Yakındaki fakir düğüm, nasılsa gidilecek saf düğümler yetiyorsa boşa kurulmaz.
  function pick(e, nodes, p, clk, K) {
    const base = D.machines[e.extractor].ex.perMin, all = nodes.map(n => ({ n, m: W.MULT[n.purity], d: km(n, p) })), top = SI.lineTop(e.item, e.rate, t => all.reduce((a, x) => a + Math.min(x.m * base * clk, t), 0)), max = m => Math.min(m * base * clk, top), line = hat(e.item, 1, K);
    all.forEach(x => { x.k = x.d + K.purityKm / x.m; }); all.sort((a, b) => a.k - b.k);
    const [A, B, C3] = [2, 1, 0.5].map(m => all.filter(x => x.m === m)), upTo = (L, rest, m) => Math.min(L.length, Math.max(0, Math.ceil(rest / max(m) - 1e-9))); let best = null;
    const score = on => { let rem = e.rate, cost = 0, haul = 0; for (const x of on) { const t = Math.min(rem, max(x.m)); rem -= t; haul += line * x.d; cost += line * x.k + K.node + K.shard * Math.max(0, Math.ceil((t / (x.m * base) - 1) / 0.5 - 1e-9)); } rem = rem > 1e-6 ? rem : 0; return { cost: cost + hat(e.item, rem, K) * 100, haul, n: on.length, clk, short: rem, order: on.map(x => x.n) }; };
    for (let a = upTo(A, e.rate, 2); a >= 0; a--) for (let r1 = e.rate - a * max(2), b = upTo(B, r1, 1); b >= 0; b--) { const r2 = r1 - b * max(1), c = upTo(C3, r2, 0.5), r = score([...A.slice(0, a), ...B.slice(0, b), ...C3.slice(0, c)].sort((x, y) => x.k - y.k)); if (!best || r.cost < best.cost - 1e-12) best = r; }
    return best;
  }
  // facs: [{ letter, raws: [plan.raw satırı], water (m³/dk), sizeM, fixed: {x,y}|null }], flows: [{ f, t, item, rate }], o: { minerClock, minerClocks, occupied: [{x,y}], areas: [{x,y,sizeM}] } // areas: başka planın fabrikaları, üstlerine hiç gelinmez
  // Dönüş: { pos: [{x,y}], nodes: {eşya: nodeList}, info: [...], cost } ya da aday yoksa null. Durum: estimated.
  function place(facs, flows, o) {
    o = o || {}; const B = W.bounds, pipe = Math.max(...L.pipes().map(b => b.perMin)), occ = (o.occupied || []).filter(b => b.x != null);
    const clkOf = e => (o.minerClocks && o.minerClocks[e.item]) || o.minerClock || 1, nodesOf = {}; facs.forEach(f => f.raws.forEach(e => { nodesOf[e.item] = usable(e); }));
    const grid = []; for (let x = B.xMin + STEP / 2; x < B.xMax; x += STEP) for (let y = B.yMin + STEP / 2; y < B.yMax; y += STEP) grid.push({ x, y });
    const wInOf = K => facs.map((f, i) => f.raws.reduce((s, e) => s + hat(e.item, e.rate, K), 0) + flows.filter(x => x.f !== x.t && (x.f === i || x.t === i)).reduce((s, x) => s + hat(x.item, x.rate, K), 0));
    // Noktanın ağırlıktan bağımsız özellikleri bir kez okunur, 9 durumda ortak kullanılır.
    const site = (f, p) => { const q = W.roughness(p.x, p.y, f.sizeM); if (!q && !f.fixed) return null; const h = f.sizeM * 50, on = occ.filter(b => Math.abs(b.x - p.x) <= h && Math.abs(b.y - p.y) <= h).length; if ((on > K.maxBuildings || (o.areas || []).some(b => Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y)) < (f.sizeM + b.sizeM) * 50)) && !f.fixed) return null;
      return { x: p.x, y: p.y, rough: q ? q.roughM : 0, nIn: W.nodesIn(p.x, p.y, f.sizeM), sea: W.waterShare(p.x, p.y, f.sizeM), lift: f.water > 0 ? W.waterLift(p.x, p.y, {}) : null }; };
    const sites = facs.map(f => (f.fixed ? [f.fixed] : grid).map(p => site(f, p)).filter(Boolean)); if (!facs.length || sites.some(c => !c.length)) return null;
    const own = (f, i, p, K, wIn) => {
      const raw = f.raws.reduce((s, e) => s + pick(e, nodesOf[e.item], p, clkOf(e), K).cost, 0), terrain = wIn[i] * (p.rough / K.roughM + K.nodeKm * p.nIn + K.seaKm * p.sea);
      let water = 0; if (p.lift) { const l = p.lift; water = K.pipe * Math.ceil(f.water / pipe - 1e-9) * (l.distM / 1000 + (l.verdict === 'yuksek' ? K.high : l.verdict === 'pompa' ? K.pump : 0)); }
      return { s: p, x: p.x, y: p.y, raw, terrain, water, c: raw + terrain + water }; };
    const solve = (K, only) => { // only: verilirse yerler sabit, yalnız bu ağırlıklarla puanlanır
    const wIn = wInOf(K), cand = facs.map((f, i) => (only ? [only[i]] : sites[i]).map(p => own(f, i, p, K, wIn)));
    const lk = facs.map(() => facs.map(() => 0)); flows.forEach(x => { if (x.f !== x.t) { const w = hat(x.item, x.rate, K); [[x.f, x.t], [x.t, x.f]].forEach(([a, b]) => { lk[a][b] += w; }); } });
    const clash = (i, p, j, q) => !(facs[i].fixed && facs[j].fixed) && Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < (facs[i].sizeM + facs[j].sizeM) * 50;
    const bestFor = (i, pos) => { let b = null, bc = Infinity; for (const p of cand[i]) { let c = p.c; if (c >= bc) continue; let ok = true; for (let j = 0; j < pos.length; j++) { const q = pos[j]; if (!q || j === i) continue; if (clash(i, p, j, q)) { ok = false; break; } c += lk[i][j] * km(p, q); } if (ok && c < bc) { bc = c; b = p; } } return b && { p: b, c: bc }; };
    // En yüklü fabrikanın HER adayı denenir, öbürleri ona göre yük sırasıyla yerleşir; en iyi sonuç tek tek kaydırılarak iyileştirilir.
    const ord = facs.map((_, i) => i).sort((a, b) => wIn[b] - wIn[a]), total = pos => pos.reduce((s, p, i) => s + p.c + pos.reduce((t, q, j) => (j > i ? t + lk[i][j] * km(p, q) : t), 0), 0); let best = null, bc = Infinity;
    for (const p0 of cand[ord[0]]) { if (p0.c >= bc) continue; const pos = []; pos[ord[0]] = p0; let ok = true; for (const i of ord.slice(1)) { const r = bestFor(i, pos); if (!r) { ok = false; break; } pos[i] = r.p; } if (!ok) continue; const c = total(pos); if (c < bc) { bc = c; best = pos; } }
    if (!best) return null; for (let n = 0, mv = true; mv && n < 10; n++) { mv = false; ord.forEach(i => { const r = bestFor(i, best); if (r && r.p !== best[i] && r.c < bestCost(i) - 1e-9) { best[i] = r.p; mv = true; } }); }
    function bestCost(i) { return best[i].c + best.reduce((s, q, j) => (j !== i ? s + lk[i][j] * km(best[i], q) : s), 0); }
    return { best, cand, lk, bestCost, clash, cost: total(best) }; };
    let sol = solve(K), worst = null;
    if (!sol) return null;
    if (!o.quick && facs.some(f => !f.fixed)) {
      const all = SCEN.map((k, i) => (i ? solve(k) : sol)), uniq = [...new Map(all.map(s => [s.best.map(p => p.x + ',' + p.y).join(), s.best.map(p => p.s)])).values()];
      const rank = uniq.map(u => ({ u, r: Math.max(...SCEN.map((k, i) => solve(k, u).cost / all[i].cost - 1)) })).sort((a, b) => a.r - b.r)[0]; worst = rank.r;
      const at = sol.cand.map((c, i) => c.find(p => p.s === rank.u[i])), lk = sol.lk; sol.best.splice(0, at.length, ...at); sol.cost = at.reduce((s, p, i) => s + p.c + at.reduce((t, q, j) => (j > i ? t + lk[i][j] * km(p, q) : t), 0), 0);
    }
    const { best, cand, lk, bestCost, clash, cost } = sol, nodes = {}, short = {}; facs.forEach((f, i) => f.raws.forEach(e => { const k = pick(e, nodesOf[e.item], best[i], clkOf(e), K), a = SI.nodeAlloc(e, { purity: null }, k.clk, k.order); if (a) { nodes[e.item] = a.list; short[e.item] = a.short; } }));
    const info = facs.map((f, i) => { const now = bestCost(i), far = cand[i].filter(p => km(p, best[i]) >= 1).map(p => { if (best.some((q, j) => j !== i && clash(i, p, j, q))) return null; return { x: p.x, y: p.y, cell: W.cellOf(p.x, p.y).label, c: p.c + best.reduce((s, q, j) => (j !== i ? s + lk[i][j] * km(p, q) : s), 0) }; }).filter(Boolean).sort((a, b) => a.c - b.c)[0];
      return { cell: W.cellOf(best[i].x, best[i].y).label, tried: cand[i].length, raw: best[i].raw, water: best[i].water, terrain: best[i].terrain, link: now - best[i].c, second: far ? { x: far.x, y: far.y, cell: far.cell, dPct: (far.c - now) / Math.max(1e-9, cost) * 100 } : null }; });
    return { pos: best.map(p => ({ x: p.x, y: p.y })), nodes, short, info, cost, worst, scenarios: SCEN.length, status: 'estimated' };
  }
  const api = { place, pick, usable, K, mst };
  g.SFCore = g.SFCore || {}; g.SFCore.placement = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
