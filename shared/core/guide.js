// Kurulum rehberi: modülleri A, B, C... harflendirir, harita yönünü söyler ("sağ üst"), her bağlantı için "A'dan B'ye şunu şununla taşı" cümlesi üretir.
// Yön: ızgara hücresinden (X0-X6, Y0-Y5; Y büyüdükçe kuzey/üst). Taşıma önerisi logistics.recommend'den; araç sonuçları tahmindir.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const MODE = { bant: 'bant', boru: 'boru hattı', truck: 'kamyon', train: 'tren', drone: 'drone' };
  const GX = 7, GY = 6; // shortcut: harita ızgarası sabit (wiki ızgarası X0-X6, Y0-Y5)
  const third = (v, n, lo, mid, hi) => { const f = (v + 0.5) / n; return f < 0.37 ? lo : f > 0.63 ? hi : mid; };
  function direction(cell) {
    const m = /^X(\d+)Y(\d+)$/.exec(cell || ''); if (!m) return 'bilinmiyor';
    const h = third(+m[1], GX, 'sol', 'orta', 'sağ'), v = third(+m[2], GY, 'alt', 'orta', 'üst');
    return h === 'orta' && v === 'orta' ? 'harita ortası' : [h, v].filter(x => x !== 'orta').join(' ');
  }
  const nameOf = i => (D.items[i] ? D.items[i].n : i);
  function build(res, nm) {
    nm = nm || nameOf;
    const mods = res.modules, fac = mods.filter(m => m.id !== 'hub'), letters = {};
    fac.forEach((m, i) => { letters[m.id] = String.fromCharCode(65 + i); }); letters.hub = 'M';
    const kind = m => (m.id === 'hub' ? 'Merkez' : m.id.startsWith('mine:') ? 'Maden noktası' : 'Fabrika');
    const label = m => `${kind(m)} ${letters[m.id]}`;
    const sentence = l => {
      const t = l.transport, o = (t.options || []).find(x => x.mode === t.pick) || {}, km = l.distanceM != null ? Math.round(l.distanceM / 100) / 10 : null;
      const cnt = o.count > 1 ? ` (${o.count} ${t.pick === 'bant' ? 'hat' : 'adet'})` : '';
      return { from: l.from, to: l.to, item: l.item, rate: l.rate, km, mode: t.pick, status: t.status, text: `${nm(l.item)} ${Math.round(l.rate * 10) / 10}/dk: ${MODE[t.pick] || t.pick}${cnt} ile${km != null ? ', ' + km + ' km' : ''}. ${t.why || ''}`.trim() };
    };
    const out = mods.map(m => {
      const p = m.placement || {}, cell = p.cell, ins = res.links.filter(l => l.to === m.id).map(sentence), outs = res.links.filter(l => l.from === m.id).map(sentence);
      const raws = (m.extractors || []).map(e => nm(e.item));
      return { id: m.id, letter: letters[m.id], kind: kind(m), label: label(m), cell, direction: direction(cell), biomes: p.biomes || [], raws, machines: m.machines, powerMW: m.powerMW, why: p.why || '', ins, outs, rows: m.rows.length,
        where: `harita üzerinde ${direction(cell)} (${cell || '?'}${p.biomes && p.biomes.length ? ', ' + p.biomes.join('/') : ''})` };
    });
    out.forEach(o => { o.outs.forEach(s => { s.toLabel = label(mods.find(m => m.id === s.to) || { id: s.to }); }); o.ins.forEach(s => { s.fromLabel = label(mods.find(m => m.id === s.from) || { id: s.from }); }); });
    return { letters, modules: out };
  }
  const api = { build, direction };
  g.SFCore = g.SFCore || {}; g.SFCore.guide = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
