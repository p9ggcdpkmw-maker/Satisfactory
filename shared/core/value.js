// Kaynak izli değer: {value, unit, status, source, version, formula}. status: verified|calculated|estimated|manual|unknown
(function (g) {
  const EPS = 1e-9;
  const rank = { unknown: 0, estimated: 1, manual: 2, calculated: 3, verified: 4 };
  // Girdilerden türeyen değerin durumu en zayıf girdinin durumunu geçemez (verified yalnız doğrulanmış girdilerden gelir).
  const weakest = (...ss) => ss.reduce((a, b) => (rank[b] < rank[a] ? b : a), 'verified');
  function q(value, unit, status, formula, source) {
    return { value, unit, status, source: source || 'hesap', version: '1.2.5.3', formula: formula || '' };
  }
  const api = { EPS, q, weakest, rank };
  g.SFCore = g.SFCore || {}; g.SFCore.value = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
