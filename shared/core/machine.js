// Saat hızı, makine adedi ve güç. Kesirli değerler korunur; yuvarlama yalnızca gösterimde.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const EXP_PROD = Math.log2(2.5); // 1.3219280949; Docs 1.321929 (6 hane) ile fark ~1e-7
  // Tarifin %100 saat hızındaki makine gücü (MW). Değişken güçlü tarif: ortalama = sabit + çarpan/2.
  function recipePower(r) {
    const m = D.machines[r.m];
    // Değişken güç yalnızca değişken güçlü binalarda (Converter, Particle Accelerator, Quantum Encoder) geçerli; Docs'ta diğer binalarda tarif alanı yok sayılır
    // (örn. Manufacturer'daki Ballistic Warp Drive tarifinde 500/1000 alanı var ama bina sabit 55 MW). Kullanıcı Docs raporu: yalnız 3 bina sınıfı değişken.
    if (m.pmin != null && m.pmax != null) return { avg: r.pf + r.px / 2, min: r.pf, max: r.pf + r.px, variable: true };
    return { avg: m.mw, min: m.mw, max: m.mw, variable: false };
  }
  // Toplam makine gücü: tam makineler %100, kalan tek makine kesirli saat hızında (güç ∝ saat^üs).
  function stackPower(count, p100, exp) {
    const full = Math.floor(count + 1e-9), frac = count - full;
    const e = exp == null ? EXP_PROD : exp;
    return full * p100 + (frac > 1e-9 ? p100 * Math.pow(frac, e) : 0);
  }
  // Tüm makineler `clock` (0,01..2,5) saat hızında; gereken adet = exact/clock, son makine kısmi. Güç ∝ saat^üs.
  function stackPowerClock(exact, clock, p100, exp) {
    const e = exp == null ? EXP_PROD : exp, n = exact / clock, full = Math.floor(n + 1e-9), frac = n - full;
    return full * p100 * Math.pow(clock, e) + (frac > 1e-9 ? p100 * Math.pow(frac * clock, e) : 0);
  }
  // Makine dağılımı: {exact, full, frac, machines (kaç yapı), clockLast}
  function stack(exact) {
    const full = Math.floor(exact + 1e-9), frac = exact - full;
    return { exact, full, frac: frac > 1e-9 ? frac : 0, machines: full + (frac > 1e-9 ? 1 : 0), clockLast: frac > 1e-9 ? frac : 1 };
  }
  // Somersloop: dolu yuva oranı f → çıktı ×(1+f), güç ×(1+f)^sexp (Docs mProductionBoostPowerConsumptionExponent). Power Shard: 1/2/3 adet → saat hızı üst sınırı %150/%200/%250.
  function boost(machineId, sloops, clock) {
    const m = D.machines[machineId], slots = m.sloops || 0, n = sloops || 0;
    if (n < 0 || n > slots) throw new Error(`${m.n}: Somersloop yuvası 0..${slots}`);
    const out = slots ? 1 + n / slots : 1, c = clock == null ? 1 : clock;
    if (!(c >= 0.01 && c <= 2.5)) throw new Error('saat hızı 0,01..2,5');
    return { outMult: out, powerMult: Math.pow(out, m.sexp), shards: Math.max(0, Math.ceil(c * 2 - 2 - 1e-9)) };
  }
  // Dengeli dağılım: ceil(exact/clock) makinenin hepsi aynı hızda (exact/n). Güç ∝ saat^üs dışbükey olduğundan "tam + 1 kısmi" dağılımdan az güç harcar.
  function stackEven(exact, clock, p100, exp) {
    const ck = clock || 1, e = exp == null ? EXP_PROD : exp, n = Math.max(1, Math.ceil(exact / ck - 1e-9)), each = exact / n;
    return { stack: { exact, full: n, frac: 0, machines: n, clockLast: 1 }, each, powerMW: n * p100 * Math.pow(each, e) };
  }
  const api = { stackEven, boost, EXP_PROD, recipePower, stackPower, stackPowerClock, stack };
  g.SFCore = g.SFCore || {}; g.SFCore.machine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
