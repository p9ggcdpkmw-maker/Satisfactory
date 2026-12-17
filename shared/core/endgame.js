// Oyun sonu hedefleri: Uzay Asansörü kalan faz maliyeti -> planlayıcı hedef listesi.
// Faz maliyetleri SFSpaceElevator (wiki, manual; yalnız faz 4 oyunda doğrulandı). Teslim edilenler save'den (varsa) düşer.
// Hedef hızı = kalan adet / horizonMin (kullanıcının seçtiği süre); hesap değil, kullanıcı tercihi.
(function (g) {
  const SE = g.SFSpaceElevator || require('../data/space-elevator.js');
  const EPS = 1e-9;
  // fromPhase: üzerinde çalışılan faz (save'de mTargetGamePhase). Dönüş: {phases, remaining:{eşya:adet}, targets:[{item,rate}], status}
  function remaining(opts) {
    const o = Object.assign({ fromPhase: 1, toPhase: 5, mult: 1, delivered: {}, horizonMin: 120 }, opts);
    if (!(o.horizonMin > 0)) throw new Error('süre > 0 olmalı');
    const from = Math.max(1, Math.min(o.fromPhase, 5)), to = Math.min(5, Math.max(from, o.toPhase)), total = {};
    for (let p = from; p <= to; p++) for (const [i, n] of Object.entries(SE.cost(p, o.mult))) total[i] = (total[i] || 0) + n;
    // Teslim edilenler yalnız çalışılan faza aittir (asansör envanteri); sonraki fazlar için sayılmaz.
    const left = Object.assign({}, total), cur = SE.cost(from, o.mult);
    for (const [i, have] of Object.entries(o.delivered || {})) if (cur[i] != null) left[i] = Math.max(0, left[i] - Math.min(have, cur[i]));
    const remaining = Object.fromEntries(Object.entries(left).filter(([, n]) => n > EPS));
    return { fromPhase: from, toPhase: to, mult: o.mult, horizonMin: o.horizonMin, total, remaining, targets: Object.entries(remaining).map(([item, n]) => ({ item, rate: n / o.horizonMin })), status: SE.status === 'manual' ? 'manual' : 'calculated' };
  }
  const api = { remaining };
  g.SFCore = g.SFCore || {}; g.SFCore.endgame = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
