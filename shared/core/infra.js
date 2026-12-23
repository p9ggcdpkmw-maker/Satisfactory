// Altyapı: planın ray, durak, tren, direk, asansör, ayırıcı, fabrika içi bant/boru ve temel ihtiyacı; trenlerin elektriği.
// Birim maliyet ve MW oyun dosyasından (shared/data/infra.js). Adetler tahmin: ağ geometrisi `chain`den, fabrika içi parçalar örnek kaydın makine başına oranından. Durum: estimated.
(function (g) {
  const I = g.SFInfra || require('../data/infra.js'), D = g.SFData || require('../data/gamedata.js');
  const LG = () => (g.SFCore && g.SFCore.logistics) || require('./logistics.js');
  const beltOf = k => D.machines['Build_ConveyorBeltMk' + k + '_C'], pipeOf = k => D.machines[k === '2' ? 'Build_PipelineMK2_C' : 'Build_Pipeline_C'];
  const PIECE_M = 2; // bant/boru parça boyu, logistics.pathCost ile aynı
  // ch: chain.build çıktısının { rail, links, factories } alanları. Dönüş: { rows: [{id, name, tr, count, unit, group}], items, mw (ortalama), peakMW }.
  function build(ch) {
    const rows = [], items = {}, V = LG().VEH.train, add = (id, count, group) => { const p = I.parts[id]; count = Math.ceil(count - 1e-9); if (!(count > 0)) return 0; rows.push({ id, name: p.n, tr: p.tr, count, group }); p.cost.forEach(([i, a]) => { items[i] = (items[i] || 0) + a * count; }); return count; };
    const r = ch.rail || { lines: [], edges: [] }; let mw = 0, peakMW = 0; const pw = (id, n) => { mw += I.parts[id].mw * n; peakMW += I.parts[id].mw * n; };
    // Ray: gidiş ve dönüş ayrı hat. Sinyal: her yönde, tren aralığında alınan yolun yarısına bir blok (en az tren boyu kadar değil, sayı tahmini).
    add('rail', r.edges.reduce((s, e) => s + 2 * Math.ceil(e.m / I.parts.rail.perM), 0), 'ray');
    add('signal', r.edges.reduce((s, e) => s + (e.everySec ? 2 * Math.ceil(e.m / (e.everySec * V.kmh / 3.6 / 2)) : 0), 0), 'ray');
    // Durak: her akış yönü için iki uçta ayrı istasyon + platform (platform ya yükler ya boşaltır). Yanaşma süresi tren aralığını aşarsa ek durak.
    let st = 0, solid = 0, fluid = 0;
    r.lines.forEach(l => [l.a, l.b].forEach(from => {
      const it = l.items.filter(i => i.from === from); if (!it.length) return; const cars = it.reduce((s, i) => s + i.cars, 0), wet = it.filter(i => D.items[i.item] && D.items[i.item].f !== 'Solid').reduce((s, i) => s + i.cars, 0);
      const per = Math.min(V.cars, cars), belts = it.reduce((s, i) => { const f = D.items[i.item] && D.items[i.item].f !== 'Solid', cap = (f ? LG().pipes() : LG().belts()).slice(-1)[0].perMin; return s + Math.ceil(i.rate / (2 * cap) - 1e-9); }, 0);
      const n = Math.max(Math.ceil(2 * V.loadSec / l.everySec - 1e-9), Math.ceil(belts / per)), p = n * per, w = Math.round(p * wet / cars); st += 2 * n; fluid += 2 * w; solid += 2 * (p - w);
    }));
    pw('station', add('station', st, 'ray')); pw('platform', add('platform', solid, 'ray')); pw('platformFluid', add('platformFluid', fluid, 'ray'));
    const tr = add('loco', r.trains || 0, 'ray'); add('wagon', r.lines.reduce((s, l) => s + l.cars, 0), 'ray'); const [lo, hi] = I.parts.loco.mwRange; mw += tr * (lo + hi) / 2; peakMW += tr * hi;
    // Kamyon ve drone seçilen bağlantılar: araç başına iki uçta birer durak.
    const picks = (ch.links || []).map(l => l.transport).filter(Boolean).map(t => ({ pick: t.pick, n: ((t.options || []).find(o => o.mode === t.pick) || {}).count })).concat((ch.factories || []).flatMap(f => (f.rawIn || []).flatMap(x => x.stations.map(s => ({ pick: s.pick, n: s.count })))));
    const veh = m => picks.filter(p => p.pick === m).reduce((s, p) => s + Math.max(1, p.n || 1), 0), tk = veh('truck'), dr = veh('drone');
    pw('truckStation', add('truckStation', picks.filter(p => p.pick === 'truck').length * 2, 'yol')); add('truck', tk, 'yol'); pw('dronePort', add('dronePort', 2 * dr, 'yol')); add('drone', dr, 'yol');
    // Fabrika içi: örnek kaydın makine başına oranı x üretim makinesi.
    const mach = (ch.factories || []).reduce((s, f) => s + f.steps.reduce((a, x) => a + x.count, 0), 0);
    Object.entries(I.ratio).forEach(([k, per]) => {
      const m = /^(belt|pipe)M(\d)$/.exec(k); if (!m) return add(k, per * mach, 'ic');
      const b = m[1] === 'belt' ? beltOf(m[2]) : pipeOf(m[2]), n = Math.ceil(per * mach / PIECE_M); if (!b || !n) return; rows.push({ id: k, name: b.n, tr: b.n, count: n, unit: PIECE_M + ' m parça', group: 'ic' }); (b.cost || []).forEach(([i, a]) => { items[i] = (items[i] || 0) + a * n; });
    });
    add('foundation', (ch.factories || []).reduce((s, f) => s + Math.ceil((f.area ? f.area.grossM2 : 0) / 64), 0), 'ic'); // 8 x 8 m
    return { rows, items, mw, peakMW, status: 'estimated' };
  }
  const api = { build };
  g.SFCore = g.SFCore || {}; g.SFCore.infra = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
