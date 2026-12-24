// Taşıma önerisi: bant, boru, kamyon, tren, drone. Bant/boru hızı oyun verisinden (Docs); araç değerleri wiki.gg
// (Truck 48 yuva, Freight Car 32 yuva / 2400 m³, Electric Locomotive 120 km/h, Drone 9 yuva, iniş+kalkış 51 sn).
// Yanaşma/yükleme süreleri wiki.gg'den (kamyon istasyonda 8 sn, tren ~27,08 sn; kullanıcı kararı 22 Aralık: wiki değerleri kullanılsın); gerçek yol/raylar bilinmez: araç sonuçları TAHMİN (status:'estimated') ve yalnızca karşılaştırma içindir.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const FILL = (g.SFCore && g.SFCore.machine || require('./machine.js')).FILL;
  const ST = g.SFStacks || (function () { try { return require('../data/stacks.js'); } catch (e) { return null; } })();
  const VEH = {
    truck: { name: 'Kamyon', slots: 48, kmh: 89, loadSec: 8, fluidM3: 3200, src: 'wiki.gg Truck' },
    train: { name: 'Tren (1 lokomotif, 4 vagon)', slots: 32 * 4, kmh: 120, loadSec: 27.08, fluidM3: 2400 * 4, src: 'wiki.gg Freight Car, Electric Locomotive', cars: 4 },
    drone: { name: 'Drone', slots: 9, kmh: 252, loadSec: 102, fluidM3: 0, src: 'wiki.gg Drone (hız yakıta bağlı, en yüksek değer; iniş+kalkış 51 sn x2)' }
  };
  const stackOf = item => (ST && ST.stacks[item]) || 100; // bilinmiyorsa 100 (tahmin)
  const stackKnown = item => !!(ST && ST.stacks[item]);
  let derate = 1; // bant güvenlik payı (varsayılan 1 = Docs değeri; 0,983 ≈ 1180/dk kullanıcı deneyimi, manual)
  let cap = null; // Tier profili sınırı {beltPerMin, pipePerMin}: yalnız açık Mk'ler kullanılır (null = sınırsız)
  const belts = () => Object.entries(D.machines).filter(([, m]) => m.kind === 'belt' && (!cap || m.perMin <= cap.beltPerMin)).map(([id, m]) => ({ id, name: m.n, perMin: m.perMin * derate })).sort((a, b) => a.perMin - b.perMin);
  const pipes = () => Object.entries(D.machines).filter(([, m]) => m.kind === 'pipe' && /Pipeline/.test(m.n) && (!cap || m.perMin <= cap.pipePerMin)).map(([id, m]) => ({ id, name: m.n, perMin: m.perMin })).sort((a, b) => a.perMin - b.perMin);

  // Boru en çok %95 dolar (machine.js FILL). tierFor: akışa tek başına yeten en küçük bant ya da boru, yoksa undefined; linesFor: en hızlısından kaç paralel hat gerekir.
  const topOf = fluid => (fluid ? pipes() : belts()).slice(-1)[0].perMin * (fluid ? FILL : 1);
  const tierFor = (fluid, rate) => (fluid ? pipes() : belts()).find(x => x.perMin * (fluid ? FILL : 1) >= rate - 1e-6), linesFor = (fluid, rate) => Math.max(1, Math.ceil(rate / topOf(fluid) - 1e-9));

  // Bant/boru yol malzemesi. Parça uzunluğu 2 m (Docs mMeshLength 200 cm; bant Mk1 tarifi 1 Iron Plate = 1 parça). Yeterli en küçük kademe seçilir, hız aşılırsa paralel hat.
  // Dönüş: {tier, lines, pieces, items:{eşya: adet}, perKm: km başına toplam malzeme adedi}. Yükselticiler (asansör), direk ve destekler dahil DEĞİL. Durum: calculated.
  const PIECE_M = 2;
  function pathCost(item, rate, distanceM) {
    const it = D.items[item], fluid = it && (it.f === 'Liquid' || it.f === 'Gas'), tiers = fluid ? pipes() : belts();
    if (!tiers.length) return null;
    const one = tierFor(fluid, rate), t = one || tiers[tiers.length - 1], lines = one ? 1 : linesFor(fluid, rate), pieces = Math.ceil((distanceM || 0) / PIECE_M) * lines, items = {};
    D.machines[t.id].cost.forEach(([i, n]) => (items[i] = n * pieces));
    return { tier: t.name, lines, pieces, items, perKm: D.machines[t.id].cost.reduce((a, [, n]) => a + n, 0) * lines * 1000 / PIECE_M, status: 'calculated' };
  }
  // Bir bağlantı için tüm seçenekler ve öneri. link: {item, rate (/dk), distanceM}
  function options(link) {
    const it = D.items[link.item], fluid = it && (it.f === 'Liquid' || it.f === 'Gas'), d = link.distanceM, out = [];
    if (fluid) {
      const p = tierFor(true, link.rate);
      out.push({ mode: 'boru', feasible: !!p, detail: p ? `${p.name} (${p.perMin} m³/dk)` : `tek boru yetmez, en çok ${Math.round(topOf(true))} m³/dk; paralel boru gerekir`, count: p ? 1 : linesFor(true, link.rate), cost: pathCost(link.item, link.rate, d), status: 'calculated' });
    } else {
      const b = belts().find(x => x.perMin >= link.rate);
      out.push({ mode: 'bant', belt: b ? b.id : null, feasible: !!b, detail: b ? `${b.name} (${b.perMin}/dk)` : `tek bant yetmez, en çok ${belts().slice(-1)[0].perMin}/dk`, count: b ? 1 : Math.ceil(link.rate / belts().slice(-1)[0].perMin), cost: pathCost(link.item, link.rate, d), status: 'calculated' });
    }
    for (const k of fluid ? ['truck', 'train'] : ['truck', 'train', 'drone']) {
      const v = VEH[k]; const payload = fluid ? v.fluidM3 : v.slots * stackOf(link.item);
      if (!payload) continue;
      const travel = 2 * (d / 1000) / v.kmh * 3600 + v.loadSec * 2; // gidiş-dönüş + iki yükleme (sn)
      const perVehicle = payload * 60 / travel; // /dk
      const feed = fluid ? 0 : Math.ceil(link.rate / belts().slice(-1)[0].perMin - 1e-9); // istasyonu besleyen bantlar akışı taşımak zorunda (wiki: istasyon hızı bantlarla sınırlı); kamyon/tren sayısından bağımsız alt sınır
      out.push({ mode: k, feasible: true, count: Math.max(1, Math.ceil(link.rate / perVehicle)), perVehicle, roundTripSec: travel, payload, feedLines: feed,
        detail: `${v.name}: yük ${payload}, gidiş-dönüş ~${Math.round(travel)} sn, araç başı ~${perVehicle.toFixed(1)}/dk${feed > 1 ? `; istasyona en az ${feed} bant girer` : ''}`, status: 'estimated', src: v.src, stackKnown: fluid ? true : stackKnown(link.item) });
    }
    return out;
  }
  // Öneri kuralı (açıklanır): paralel hatlarla birlikte toplam boy FLOW_M'yi aşmıyorsa bant/boru (elektrik istemez; bir tren hattı iki istasyon, peronlar ve lokomotifle ~0,3 GW çeker); uzakta yüksek hız → tren; düşük hız, çok uzun → drone; ortası → kamyon.
  // shortcut: FLOW_M varsayım (bant/boru döşeme emeği oyunda ölçülmedi).
  const FLOW_M = 2500;
  function recommend(link) {
    const opts = options(link), d = link.distanceM, by = Object.fromEntries(opts.map(o => [o.mode, o]));
    const flow = by.bant || by.boru, m = flow.count * d;
    let pick, why;
    if (m <= FLOW_M) { pick = flow.mode; why = `${flow.count > 1 ? flow.count + ' paralel ' + flow.mode : 'Tek ' + flow.mode}, ${Math.round(d)} m: elektrik istemez, istasyon gerekmez.`; }
    else if (!by.drone && !by.train.feasible) { pick = 'boru'; why = 'Sıvı: boru.'; }
    else if (by.drone && by.drone.count <= 2 && link.rate < 60 && d > 1500) { pick = 'drone'; why = `Düşük hız (${link.rate.toFixed(1)}/dk) ve uzun mesafe (${Math.round(d)} m): ${by.drone.count} drone yeter, ray/yol gerekmez.`; }
    else if (link.rate >= 240 || d > FLOW_M) { pick = 'train'; why = `Yüksek hız veya uzun mesafe: ${by.train.count} tren, yüksek taşıma kapasitesi.`; }
    else { pick = 'truck'; why = `Orta hız/mesafe: ${by.truck.count} kamyon, yalnızca yol gerekir.`; }
    return { pick, why, options: opts, status: pick === 'bant' || pick === 'boru' ? 'calculated' : 'estimated' };
  }
  // Karma bölme (katı eşya, tek bant yetmiyor): tam dolu n bant + kalan hız için en uygun araç. Örn. 3 bant + 1 tren. Durum: kalan kısım estimated.
  function split(link) {
    const it = D.items[link.item], bs = belts(); if ((it && it.f !== 'Solid') || !bs.length) return null;
    const max = bs[bs.length - 1].perMin, n = Math.floor(link.rate / max + 1e-9), rest = link.rate - n * max;
    if (n < 1 || rest < 1e-6) return null;
    const rec = recommend({ item: link.item, rate: rest, distanceM: link.distanceM }), o = rec.options.find(x => x.mode === rec.pick);
    return { belts: n, beltTier: bs[bs.length - 1].name, rest: { rate: rest, mode: rec.pick, count: o.count, why: rec.why }, status: 'estimated' };
  }
  // Ortak tren ağı. points: {id: {x,y}} (cm), flows: [{from,to,item,rate}] (/dk). Raylar = kullanılan noktaları birleştiren en kısa ağaç (MST); tren bu ağaç üzerinden gider.
  // Aynı iki durak arasındaki eşyalar aynı 4 vagonlu treni paylaşır, dönüş yönü aynı vagonları kullanır. Vagon = tur başına yük, peronun iki bant (sıvıda iki boru) girişi de alt sınır.
  // shortcut: kuş uçuşu x RAIL_K, 120 km/h, sinyal/eğim için yalnız sabit pay (RAIL_PAY); tek tek sinyal simüle edilmez. Durum: estimated.
  const RAIL_K = 1.25;
  // VARSAYIM: seyir süresine eklenen eğim, sinyal ve kalkış/duruş payı. Oyunda ölçülmedi; `margin` ile değişir. Durum: estimated.
  const RAIL_PAY = 0.25;
  function railNet(points, flows, o) {
    const pay = 1 + Math.max(0, o && o.margin != null ? o.margin : RAIL_PAY);
    const fl = flows.filter(f => points[f.from] && points[f.to] && f.from !== f.to && f.rate > 0), ids = [...new Set(fl.flatMap(f => [f.from, f.to]))], dist = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y) / 100 * RAIL_K;
    if (!ids.length) return { edges: [], lines: [], railM: 0, separateM: 0, trains: 0, status: 'estimated' };
    const inT = new Set([ids[0]]), edges = [], adj = Object.fromEntries(ids.map(i => [i, []]));
    while (inT.size < ids.length) { let b = null; inT.forEach(a => ids.forEach(c => { if (inT.has(c)) return; const m = dist(a, c); if (!b || m < b.m) b = { a, b: c, m }; })); inT.add(b.b); edges.push(b); adj[b.a].push([b.b, b.m]); adj[b.b].push([b.a, b.m]); }
    const path = (a, z) => { const go = (n, prev, l) => { if (n === z) return l; for (const [k, w] of adj[n]) if (k !== prev) { const r = go(k, n, l.concat([[n, k, w]])); if (r) return r; } return null; }; return go(a, null, []); }, pathM = (a, z) => path(a, z).reduce((x, p) => x + p[2], 0);
    const by = {}; fl.forEach(f => { const k = [f.from, f.to].sort().join('|'); (by[k] = by[k] || []).push(f); });
    const beltMax = belts().slice(-1)[0].perMin, pipeMax = pipes().slice(-1)[0].perMin, lines = Object.values(by).map(l => { const a = l[0].from, b = l[0].to, m = pathM(a, b), rt = 2 * m / 1000 / VEH.train.kmh * 3600 * pay + 2 * VEH.train.loadSec;
      const items = l.map(f => { const it = D.items[f.item], fluid = it && it.f !== 'Solid', car = fluid ? 2400 : 32 * stackOf(f.item); return { item: f.item, from: f.from, to: f.to, rate: f.rate, cars: Math.max(1, Math.ceil(f.rate * rt / 60 / car - 1e-9), Math.ceil(f.rate / (2 * (fluid ? pipeMax : beltMax)) - 1e-9)) }; });
      const side = x => items.filter(i => i.from === x).reduce((s, i) => s + i.cars, 0), cars = Math.max(side(a), side(b)), trains = Math.ceil(cars / VEH.train.cars);
      return { a, b, distanceM: m, roundTripSec: rt, items, cars, trains, everySec: rt / trains }; }).sort((p, q) => q.trains - p.trains || q.cars - p.cars);
    // Ray parçası trafiği: o parçadan bir yönde geçen tren aralığı (sn); sinyal bloğu bundan kısa sürede boşalmalı.
    edges.forEach(e => { const n = lines.filter(l => path(l.a, l.b).some(p => (p[0] === e.a && p[1] === e.b) || (p[0] === e.b && p[1] === e.a))).reduce((s, l) => s + l.trains / l.roundTripSec, 0); e.everySec = n ? 1 / n : null; });
    return { edges, lines, margin: pay - 1, railM: edges.reduce((s, e) => s + e.m, 0), separateM: Object.values(by).reduce((s, l) => s + dist(l[0].from, l[0].to), 0), trains: lines.reduce((s, l) => s + l.trains, 0), status: 'estimated' };
  }
  const api = { railNet, split, setCap: c => { cap = c && c.beltPerMin > 0 && c.pipePerMin > 0 ? c : null; }, setDerate: f => { derate = f > 0 && f <= 1 ? f : 1; }, VEH, options, recommend, stackOf, belts, pipes, tierFor, linesFor, pathCost };
  g.SFCore = g.SFCore || {}; g.SFCore.logistics = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
