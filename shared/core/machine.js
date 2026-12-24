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
  // Tek giriş ya da çıkıştan geçebilen en çok akış: Mk.6 bant 1.200 eşya/dk; Mk.2 boru 600 m³/dk, ama dalgalanan sıvı ucu ucuna dolu boruda eksik gelir (wiki, Pipelines), o yüzden en çok %95'i (FILL). maxClock: bunu ve top'u (Power Shard sınırı) aşmayan en yüksek hız.
  const FILL = 0.95, port = i => ((D.items[i] || {}).f === 'Solid' ? 1200 : 600 * FILL);
  const maxClock = (r, k, top) => { const u = 60 / r.t, f = boost(r.m, k).outMult; return Math.min(top, ...r.i.map(([i, a]) => port(i) / (a * u)), ...r.o.map(([i, a]) => port(i) / (a * u * f))); };
  // Yapım malzemesi pahalı makinelerin bina karşılığı (malzemenin üretim yükünden hesaplandı; ötekiler 1).
  const WEIGHT = { Build_QuantumEncoder_C: 1.3, Build_HadronCollider_C: 1.23, Build_Converter_C: 1.18 };
  // Bina ve gücün toplamını en aza indiren hız: weight/c + perMW x güç x c^(üs-1). perMW: 1 MW'ın santral ve yakıt olarak bina karşılığı. Çoğu makinede sınırdaki hız, çok güç çeken üç makinede daha düşüğü çıkar.
  const bestClock = (r, k, top, perMW) => { const e = D.machines[r.m].exp || EXP_PROD; return Math.min(maxClock(r, k, top), Math.pow((WEIGHT[r.m] || 1) / ((e - 1) * perMW * recipePower(r).max * boost(r.m, k).powerMult), 1 / e)); };
  // Dengeli dağılım: ceil(exact/clock) makinenin hepsi aynı hızda (exact/n, oyunda en az %1). Güç ∝ saat^üs dışbükey olduğundan "tam + 1 kısmi" dağılımdan az güç harcar.
  // less: {top, cost(n)} verilirse bir makine eksiği de denenir (top'u aşmıyor ve daha ucuzsa).
  function stackEven(exact, clock, p100, exp, less) {
    const ck = clock || 1, e = exp == null ? EXP_PROD : exp; let n = Math.max(1, Math.ceil(exact / ck - 1e-9)); if (less && n > 1 && exact / (n - 1) <= less.top + 1e-9 && less.cost(n - 1) < less.cost(n)) n--;
    const avg = exact / n, each = Math.min(less ? less.top : ck, Math.max(0.01, avg)); return { stack: { exact, full: n, frac: 0, machines: n, clockLast: 1 }, each, powerMW: n * p100 * Math.pow(Math.min(each, avg), e) }; // %1'in altında iş: makine %1'de kalır, güç yapılan işe göre
  }
  const api = { stackEven, FILL, maxClock, bestClock, WEIGHT, boost, EXP_PROD, recipePower, stackPower, stackPowerClock, stack };
  g.SFCore = g.SFCore || {}; g.SFCore.machine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
