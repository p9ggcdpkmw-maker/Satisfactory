// Saat hızı, makine adedi ve güç. Kesirli değerler korunur; yuvarlama yalnızca gösterimde.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const EXP_PROD = Math.log2(2.5); // 1.3219280949; Docs 1.321929 (6 hane) ile fark ~1e-7
  // Tarifin %100 saat hızındaki makine gücü (MW). Değişken güçlü tarif: ortalama = sabit + çarpan/2.
  function recipePower(r) {
    const m = D.machines[r.m];
    if (r.px !== 1 || r.pf > 0) return { avg: r.pf + r.px / 2, min: r.pf, max: r.pf + r.px, variable: true };
    return { avg: m.mw, min: m.mw, max: m.mw, variable: false };
  }
  // Toplam makine gücü: tam makineler %100, kalan tek makine kesirli saat hızında (güç ∝ saat^üs).
  function stackPower(count, p100, exp) {
    const full = Math.floor(count + 1e-9), frac = count - full;
    const e = exp == null ? EXP_PROD : exp;
    return full * p100 + (frac > 1e-9 ? p100 * Math.pow(frac, e) : 0);
  }
  // Makine dağılımı: {exact, full, frac, machines (kaç yapı), clockLast}
  function stack(exact) {
    const full = Math.floor(exact + 1e-9), frac = exact - full;
    return { exact, full, frac: frac > 1e-9 ? frac : 0, machines: full + (frac > 1e-9 ? 1 : 0), clockLast: frac > 1e-9 ? frac : 1 };
  }
  const api = { EXP_PROD, recipePower, stackPower, stack };
  g.SFCore = g.SFCore || {}; g.SFCore.machine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
