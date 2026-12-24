// Altyapı: planın ray, durak, tren, direk, asansör, ayırıcı, Depot ve Sink, fabrika içi bant/boru ve temel ihtiyacı; trenlerin elektriği.
// Birim maliyet ve MW oyun dosyasından (shared/data/infra.js). Adetler tahmin: ağ geometrisi `chain`den, fabrika içi parçalar örnek kaydın makine başına oranından. Durum: estimated.
(function (g) {
  const I = g.SFInfra || require('../data/infra.js'), D = g.SFData || require('../data/gamedata.js');
  const W = (g.SFCore && g.SFCore.world) || require('./world.js');
  const LG = () => (g.SFCore && g.SFCore.logistics) || require('./logistics.js');
  const beltOf = k => D.machines['Build_ConveyorBeltMk' + k + '_C'], pipeOf = k => D.machines[k === '2' ? 'Build_PipelineMK2_C' : 'Build_Pipeline_C'];
  const PIECE_M = 2; // bant/boru parça boyu, logistics.pathCost ile aynı
  // Köprü: ray profili zemini takip eder ama MAX_GRADE'den dik olamaz; çukurda kalan zemin ile ray arası (m) ayakla doldurulur. Zemin, arazi ızgarasından ayak aralığı kadar adımla okunur.
  // shortcut: %15 eğim sınırı ve 32 m ayak aralığı varsayım.
  const MAX_GRADE = 0.15, PILLAR_STEP = 32, PILLAR_M = 4;
  function bridge(z, stepM) { const h = z.slice(), up = MAX_GRADE * stepM; for (let i = 1; i < h.length; i++) h[i] = Math.max(h[i], h[i - 1] - up); for (let i = h.length - 2; i >= 0; i--) h[i] = Math.max(h[i], h[i + 1] - up); return h.map((v, i) => v - z[i]); }
  function bridges(r) { let pillars = 0, m = 0; r.edges.forEach(e => { const a = r.points && r.points[e.a], b = r.points && r.points[e.b]; if (!a || !b) return; const d = Math.hypot(a.x - b.x, a.y - b.y) / 100, n = Math.max(1, Math.round(d / PILLAR_STEP)), z = Array.from({ length: n + 1 }, (_, i) => W.groundZ(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)).filter(v => v != null);
    if (z.length > 1) bridge(z, d / n).forEach(g => { if (g < PILLAR_M) return; const len = e.m / (n + 1); m += len; pillars += Math.ceil(len / PILLAR_STEP) * Math.ceil(g / PILLAR_M); }); }); return { pillars, m }; }
  // Boru yokuşu: makine sıvıyı 10 m basar; fazlası boru başına her 50 m'ye bir Mk.2 pompa.
  const pumps = (riseM, lines) => (riseM > 10 ? lines * Math.ceil(riseM / I.parts.pump.headM) : 0);
  // ch: chain.build çıktısının { rail, links, factories } alanları. Dönüş: { rows: [{id, name, tr, count, unit, group}], items, mw (ortalama), peakMW }.
  function build(ch) {
    const rows = [], items = {}, V = LG().VEH.train, add = (id, count, group) => { const p = I.parts[id]; count = Math.ceil(count - 1e-9); if (!(count > 0)) return 0; rows.push({ id, name: p.n, tr: p.tr, count, group }); p.cost.forEach(([i, a]) => { items[i] = (items[i] || 0) + a * count; }); return count; };
    const r = ch.rail || { lines: [], edges: [] }; let mw = 0, peakMW = 0; const pw = (id, n) => { mw += I.parts[id].mw * n; peakMW += I.parts[id].mw * n; };
    // Ray: gidiş ve dönüş ayrı hat. Sinyal: her yönde, tren aralığında alınan yolun yarısına bir blok (en az tren boyu kadar değil, sayı tahmini).
    add('rail', r.edges.reduce((s, e) => s + 2 * Math.ceil(e.m / I.parts.rail.perM), 0), 'ray');
    add('signal', r.edges.reduce((s, e) => s + (e.everySec ? 2 * Math.ceil(e.m / (e.everySec * V.kmh / 3.6 / 2)) : 0), 0), 'ray');
    const br = bridges(r); add('pillar', br.pillars, 'ray'); add('foundation', br.m / 8, 'ray'); // köprüde ray temel üstüne döşenir
    // Durak: her akış yönü için iki uçta ayrı istasyon + platform (platform ya yükler ya boşaltır). Yanaşma süresi tren aralığını aşarsa ek durak.
    let st = 0, solid = 0, fluid = 0, platMW = 0, platVar = 0, platMax = 0; const act = I.parts.platform.mw, IDLE = 0.1; // platform yalnız yükleme/boşaltmada 50 MW, boşta 0,1 MW; istasyon hep 50 MW (wiki.gg, oyunda ölçülmedi)
    r.lines.forEach(l => [l.a, l.b].forEach(from => {
      const it = l.items.filter(i => i.from === from); if (!it.length) return; const cars = it.reduce((s, i) => s + i.cars, 0), wet = it.filter(i => D.items[i.item] && D.items[i.item].f !== 'Solid').reduce((s, i) => s + i.cars, 0);
      const per = Math.min(V.cars, cars), belts = it.reduce((s, i) => { const f = D.items[i.item] && D.items[i.item].f !== 'Solid', cap = (f ? LG().pipes() : LG().belts()).slice(-1)[0].perMin; return s + Math.ceil(i.rate / (2 * cap) - 1e-9); }, 0);
      const n = Math.max(Math.ceil(2 * V.loadSec / l.everySec - 1e-9), Math.ceil(belts / per)), p = n * per, w = Math.round(p * wet / cars); st += 2 * n; fluid += 2 * w; solid += 2 * (p - w); const duty = Math.min(1, V.loadSec / (l.everySec * n)); platMW += 2 * p * (IDLE + (act - IDLE) * duty); platVar += 2 * n * Math.pow(per * (act - IDLE), 2) * duty * (1 - duty); platMax += 2 * p * act;
    }));
    pw('station', add('station', st, 'ray')); add('platform', solid, 'ray'); add('platformFluid', fluid, 'ray'); mw += platMW; peakMW += Math.min(platMax, platMW + 3 * Math.sqrt(platVar)); // tepe: rastgele çakışan yanaşmalar, ortalama + 3 sapma
    const tr = add('loco', r.trains || 0, 'ray'); add('wagon', r.lines.reduce((s, l) => s + l.cars, 0), 'ray'); const [lo, hi] = I.parts.loco.mwRange; mw += tr * (lo + hi) / 2; peakMW += tr * hi;
    // Kamyon ve drone seçilen bağlantılar: araç başına iki uçta birer durak.
    const picks = (ch.links || []).map(l => l.transport).filter(Boolean).map(t => ({ pick: t.pick, n: ((t.options || []).find(o => o.mode === t.pick) || {}).count })).concat((ch.factories || []).flatMap(f => (f.rawIn || []).flatMap(x => x.stations.map(s => ({ pick: s.pick, n: s.count })))));
    const veh = m => picks.filter(p => p.pick === m).reduce((s, p) => s + Math.max(1, p.n || 1), 0), tk = veh('truck'), dr = veh('drone');
    pw('truckStation', add('truckStation', picks.filter(p => p.pick === 'truck').length * 2, 'yol')); add('truck', tk, 'yol'); pw('dronePort', add('dronePort', 2 * dr, 'yol')); add('drone', dr, 'yol');
    // Elektrik: fabrikalar arası kule hattı (en kısa ağ, 300 m aralık); madenci hatları düğüm-durak hattı boyunca direkle (100 m). Kablo her 25 m'de 1 adet.
    const P = (ch.factories || []).map(f => f.pos).filter(Boolean), C = I.parts.cable, lineM = P.length > 1 ? 1000 * (g.SFCore && g.SFCore.placement || require('./placement.js')).mst(P) : 0, feedM = (ch.feed || {}).m || 0;
    add('powerTower', lineM ? lineM / C.towerM + P.length - 1 : 0, 'guc'); add('powerPole', feedM / C.poleM, 'guc'); add('cable', (lineM + feedM) / C.perM, 'guc');
    // Pompa: su boruları (paketlenen suda yok) ve öbür sıvı boruları (chain'in hesabı).
    const pumpN = add('pump', (ch.factories || []).reduce((s, f) => { const l = f.waterLift; return s + (l && l.verdict === 'pompa' && !f.waterPack ? pumps(l.dzM, l.pipes) : 0) + (f.rawIn || []).reduce((a, x) => a + x.stations.reduce((b, q) => b + (q.pumps || 0), 0), 0); }, 0) + (ch.links || []).reduce((s, l) => s + ((l.transport || {}).pumps || 0), 0), 'guc'); pw('pump', pumpN);
    // Depot ve Sink: depolanan her eşyaya bir Uploader, bir sandık ve taşanı ayıran Smart Splitter (makine de kullanıyorsa iki: önce makineler, sonra Depot, en son Sink; Sink'i olmayan fabrikada taşan yol yok); hattın üstündeki sandık yalnız sandıktır.
    const S = (ch.factories || []).flatMap(f => f.sends || []), dep = S.filter(s => s.depot > 1e-6);
    add('uploader', dep.length, 'depo'); add('chest', dep.length + S.filter(s => s.line).length, 'depo');
    add('smartSplitter', S.reduce((n, s) => n + (s.depot + s.overToSink > 1e-6 && (s.own + s.burn > 1e-6 || s.to.length) ? 1 : 0) + (s.depot > 1e-6 && s.sink ? 1 : 0), 0), 'depo');
    add('sink', (ch.factories || []).reduce((n, f) => n + (f.sink ? f.sink.count : 0), 0), 'depo');
    // Fabrika içi: örnek kaydın makine başına oranı x üretim makinesi.
    const mach = (ch.factories || []).reduce((s, f) => s + f.steps.reduce((a, x) => a + x.count, 0), 0);
    Object.entries(I.ratio).forEach(([k, per]) => {
      const m = /^(belt|pipe)M(\d)$/.exec(k); if (!m) return add(k, per * mach, 'ic');
      const b = m[1] === 'belt' ? beltOf(m[2]) : pipeOf(m[2]), n = Math.ceil(per * mach / PIECE_M); if (!b || !n) return; rows.push({ id: k, name: b.n, tr: b.n, count: n, unit: PIECE_M + ' m parça', group: 'ic' }); (b.cost || []).forEach(([i, a]) => { items[i] = (items[i] || 0) + a * n; });
    });
    add('foundation', (ch.factories || []).reduce((s, f) => s + Math.ceil((f.area ? f.area.grossM2 : 0) / 64), 0), 'ic'); // 8 x 8 m
    return { rows, items, mw, peakMW, pumpMW: pumpN * I.parts.pump.mw, status: 'estimated' };
  }
  const api = { build, bridge, pumps };
  g.SFCore = g.SFCore || {}; g.SFCore.infra = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
