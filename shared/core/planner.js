// Üretim planlayıcı: hedef eşya + hız → tarif seçimi (doğrusal program), makine, güç, hammadde, gerekçe, uyarılar.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const LP = (g.SFCore && g.SFCore.lp) || require('./lp.js');
  const MC = (g.SFCore && g.SFCore.machine) || require('./machine.js');
  const V = (g.SFCore && g.SFCore.value) || require('./value.js');
  const EPS = 1e-7;

  // Hammaddeler (üretilen değil çıkarılan). Kimlik → çıkarıcı.
  const RAW = {
    Desc_OreIron_C: 'miner', Desc_OreCopper_C: 'miner', Desc_Stone_C: 'miner', Desc_Coal_C: 'miner', Desc_OreGold_C: 'miner',
    Desc_RawQuartz_C: 'miner', Desc_Sulfur_C: 'miner', Desc_OreBauxite_C: 'miner', Desc_OreUranium_C: 'miner', Desc_SAM_C: 'miner',
    Desc_LiquidOil_C: 'oil', Desc_Water_C: 'water', Desc_NitrogenGas_C: 'well'
  };
  const PURITY = { impure: 0.5, normal: 1, pure: 2 };
  // Amaç 'raw' ağırlıkları: katı maden 1; bol su ucuz (0.05), gaz/petrol 1. Değiştirilebilir (opts.weights).
  const WEIGHTS = { Desc_Water_C: 0.05 };

  // Somersloop: opts.sloops = {makineId: dolu yuva}. Çıktı ×outMult, güç ×powerMult; girdi aynı kalır.
  // Anahtar tarif id'si (tek tarife) ya da makine id'si (o makinedeki tüm tarifler) olabilir; tarif anahtarı önceliklidir.
  // Değer sayıysa bütün makinelere, {k: dolu yuva, n: makine} ise yalnız n makineye takılır.
  const sloopOf = (opts, r) => { const s = opts.sloops || {}, v = s[r.id] != null ? s[r.id] : s[r.m] || 0; return typeof v === 'object' ? { k: v.n > 0 ? v.k : 0, n: v.n >= 1e6 ? Infinity : v.n } : { k: v, n: Infinity }; };
  // Makine hızı: kullanıcının tarife verdiği (opts.clocks), 'best' amacında bina ve gücü en aza indiren (opts.clock en yüksek sınır), yoksa opts.clock. k: takılı Somersloop.
  const clockAt = (opts, r, k) => (opts.clocks && opts.clocks[r.id] ? MC.maxClock(r, k, opts.clocks[r.id]) : 0) /* elle verilen hız da bir bandın ya da borunun taşıdığını aşamaz */ || (opts.objective === 'best' ? MC.bestClock(r, k, opts.clock || 1, perMW(opts)) : opts.clock || 1);
  const mixOf = opts => opts.mix || { m: 1, p: 0.0022, q: 1e-3 }, perMW = opts => (mixOf(opts).c == null ? mixOf(opts).p : mixOf(opts).c); // 'best': bina, MW (santral ve yakıt binası) ve ağırlıklı hammaddenin bina cinsinden payı; c: hız seçiminde 1 MW'ın payı (verilmezse p)
  const solidOut = r => r.o.every(([i]) => D.items[i].f === 'Solid');
  const slotsOf = (opts, r) => sloopOf(opts, r).k, clockOf = (opts, r) => clockAt(opts, r, slotsOf(opts, r));
  const ampOf = (opts, r) => MC.boost(r.m, slotsOf(opts, r));
  const byId = {}; D.recipes.forEach(r => (byId[r.id] = r));
  const nameOf = id => (D.items[id] ? D.items[id].n : id);

  function extractorFor(item, node) {
    const kind = RAW[item], pm = PURITY[node.purity] || 2, clock = node.clock || 1;
    if (kind === 'miner') { const mk = Math.min(3, Math.max(1, node.mk || 3)), mid = 'Build_MinerMk' + mk + '_C', m = D.machines[mid]; return { id: mid, name: m.n, rate100: m.ex.perMin * pm, mw: m.mw, exp: m.exp, purity: node.purity, basis: `Mk.${mk}, ${node.purity} düğüm, %${Math.round(clock * 100)} saat = ${m.ex.perMin * pm * clock}/dk` , clock }; }
    if (kind === 'oil') { const m = D.machines.Build_OilPump_C; return { id: 'Build_OilPump_C', name: m.n, rate100: m.ex.perMin * pm, mw: m.mw, exp: m.exp, purity: node.purity, clock }; }
    if (kind === 'water') { const m = D.machines.Build_WaterPump_C; return { id: 'Build_WaterPump_C', name: m.n, rate100: m.ex.perMin, mw: m.mw, exp: m.exp, purity: '-', clock }; }
    const m = D.machines.Build_FrackingExtractor_C; // azot: kuyu çıkarıcısı (basınçlandırıcı gücü ayrı, tahmin)
    return { id: 'Build_FrackingExtractor_C', name: m.n, rate100: m.ex.perMin * pm, mw: 150 / 6, exp: m.exp, purity: node.purity, clock, note: 'Resource Well Pressurizer 150 MW/ 6 çıkarıcı varsayımıyla (tahmin)' };
  }

  function buildModel(opts) {
    const allowedAlt = opts.unlockedAlt ? new Set(opts.unlockedAlt) : null;
    const forbid = new Set(opts.forbid || []);
    const locks = opts.locks || {};
    const rec = D.recipes.filter(r => {
      if (D.machines[r.m].kind !== 'production' && !r.burn) return false; // burn: ek planda santralin yaktığı çubuk (data/ek.js)
      if (forbid.has(r.id)) return false;
      if (r.o.some(([i]) => D.items[i].fic) && !opts.includeEvent) return false;
      if (opts.standardOnly && r.alt) return false;
      if (r.alt && allowedAlt && !allowedAlt.has(r.id)) return false;
      const main = r.o[0][0];
      if (locks[main] && locks[main] !== r.id) return false;
      return true;
    });
    // hedeflerden geriye erişilebilir tarifler (çözücüyü küçültür; sonucu değiştirmez)
    const producers = {}; rec.forEach(r => r.o.forEach(([i]) => (producers[i] = producers[i] || []).push(r)));
    const seen = new Set(), need = new Set(), q = (opts.targets || []).map(t => t.item);
    while (q.length) { const i = q.pop(); if (need.has(i)) continue; need.add(i); (producers[i] || []).forEach(r => { if (!seen.has(r)) { seen.add(r); r.i.forEach(([k]) => q.push(k)); } }); }
    rec.length = 0; seen.forEach(r => rec.push(r));
    const items = []; const idx = {};
    const touch = i => { if (!(i in idx)) { idx[i] = items.length; items.push(i); } };
    rec.forEach(r => { r.i.forEach(([i]) => touch(i)); r.o.forEach(([i]) => touch(i)); });
    Object.keys(RAW).filter(i => need.has(i)).forEach(touch);
    (opts.targets || []).forEach(t => touch(t.item));
    return { rec, items, idx };
  }

  // 'best' amacında tarifin bir makine eşdeğerinin maliyeti (bina): makine payı + tepe gücün santral payı. boosted: Somersloop'lu grup. Hazır planda olmayan tarif (opts.prefer) iki kat sayılır: değişiklik, planı baştan kurmaz.
  function bestCost(opts, r, k, boosted) { const x = mixOf(opts), c = clockAt(opts, r, k), e = D.machines[r.m].exp || MC.EXP_PROD; return (x.m * (MC.WEIGHT[r.m] || 1) / c + x.p * MC.recipePower(r).max * (opts.powerMult || 1) * (boosted ? MC.boost(r.m, k).powerMult : 1) * Math.pow(c, e - 1)) * (opts.prefer && !opts.prefer.has(r.id) ? 2 : 1); }
  function costVectors(opts, model) {
    const obj = opts.objective || 'raw', w = Object.assign({}, WEIGHTS, opts.weights || {});
    const node = opts.node || { purity: 'pure', clock: 1 }, mix = mixOf(opts);
    const cRec = model.rec.map(r => {
      if (obj === 'best') return bestCost(opts, r, slotsOf(opts, r), true);
      const p = MC.recipePower(r).avg * (opts.powerMult || 1) * ampOf(opts, r).powerMult;
      if (obj === 'power') return p;
      if (obj === 'machines') return 1;
      return 1e-6 * p + 1e-7; // 'raw': yalnızca eşitlik kırıcı
    });
    const rawIds = Object.keys(RAW).filter(i => i in model.idx);
    const cRaw = rawIds.map(i => {
      const e = extractorFor(i, node);
      if (obj === 'power') return e.mw / (e.rate100 * (node.clock || 1)) + 1e-6;
      if (obj === 'machines') return 1 / (e.rate100 * (node.clock || 1)) + 1e-6;
      const q = w[i] != null ? w[i] : 1; if (obj === 'best') return mix.q * q + (mix.m + mix.p * e.mw) / (e.rate100 * (node.clock || 1));
      return q;
    });
    return { cRec, rawIds, cRaw };
  }

  function solveModel(opts, model) {
    const { cRec, rawIds, cRaw } = costVectors(opts, model);
    const have = opts.have || {}, haveIds = Object.keys(have).filter(i => i in model.idx && have[i] > 0);
    const nR = model.rec.length, m = model.items.length, m0 = m + haveIds.length;
    // Kısmi Somersloop: tarifin ikinci (Somersloop'suz) sütunu; asıl sütun n makineyle sınırlı
    const part = model.rec.map((r, j) => ({ r, j, s: sloopOf(opts, r) })).filter(x => x.s.k && x.s.n !== Infinity), least = model.rec.map((r, j) => ({ j, v: (opts.least || {})[r.id] })).filter(x => x.v > 0), p0 = nR + rawIds.length + haveIds.length, n = p0 + part.length; // least: { tarif: en az çalışacağı makine eşdeğeri }
    const A = Array.from({ length: m0 + part.length + least.length }, () => new Array(n).fill(0));
    model.rec.forEach((r, j) => {
      const k = 60 / r.t;
      r.i.forEach(([i, a]) => (A[model.idx[i]][j] -= a * k));
      const am = ampOf(opts, r).outMult;
      r.o.forEach(([i, a]) => (A[model.idx[i]][j] += a * k * am));
    });
    rawIds.forEach((i, j) => (A[model.idx[i]][nR + j] += 1));
    const b = new Array(A.length).fill(0);
    (opts.targets || []).forEach(t => (b[model.idx[t.item]] += t.rate));
    // eldeki stok: bedava ama üst sınırlı kaynak (-s >= -have)
    haveIds.forEach((i, j) => { const col = nR + rawIds.length + j; A[model.idx[i]][col] += 1; A[m + j][col] = -1; b[m + j] = -have[i]; });
    part.forEach(({ r, j, s }, q) => { const k = 60 / r.t; r.i.forEach(([i, a]) => (A[model.idx[i]][p0 + q] -= a * k)); r.o.forEach(([i, a]) => (A[model.idx[i]][p0 + q] += a * k)); A[m0 + q][j] = -1; b[m0 + q] = -s.n * clockOf(opts, r); }); least.forEach(({ j, v }, q) => { A[m0 + part.length + q][j] = 1; b[m0 + part.length + q] = v; });
    const c = cRec.concat(cRaw, haveIds.map(() => 0), part.map(({ r, j }) => (opts.objective === 'power' ? cRec[j] / ampOf(opts, r).powerMult : opts.objective === 'best' ? bestCost(opts, r, slotsOf(opts, r), false) : cRec[j]))), plain = {};
    // AWESOME Sink sıvı, gaz ve puansız eşya almaz: bunların fazlası hattı tıkar, o yüzden üretilen kadarı harcanır. Eldeki tariflerle olmuyorsa fazlaya izin verilir ve "yan ürün" uyarısı çıkar.
    const tight = model.items.map((_, q) => q).filter(q => { const it = D.items[model.items[q]]; return it.f !== 'Solid' || !(it.s > 0); });
    let r = LP.solve(c, A.concat(tight.map(q => A[q].map(v => -v))), b.concat(tight.map(q => -b[q]))); if (r.status !== 'optimal') r = LP.solve(c, A, b);
    if (r.status === 'optimal') part.forEach(({ j }, q) => { plain[j] = r.x[p0 + q]; r.x[j] += plain[j]; }); // x[j] = toplam makine eşdeğeri, plain[j] = Somersloop'suz kısmı
    return { r, plain, rawIds, haveIds, nR, A, b };
  }

  // Alternatif tarif eşiği: kullanılan her alternatif için, o olmadan çözüm hammadde maliyetini (ağırlıklı) kaç % artırır = kazanç.
  // Kazanç eşiğin (varsayılan %10) altındaysa ya da makine artışını karşılamıyorsa elenir (yasaklanır) ve yeniden çözülür. Kilitli tarife dokunulmaz.
  const machOf = (S, model, opts) => { let m = 0; model.rec.forEach((r, j) => { m += S.r.x[j]; }); S.rawIds.forEach((i, j) => { const e = extractorFor(i, opts.node); m += S.r.x[S.nR + j] / (e.rate100 * (e.clock || 1)); }); return m; };
  const pruneCache = new Map(); // hedef oranları ve ayarlar aynıysa elenenler aynıdır (hız ölçeği LP'yi doğrusal ölçekler)
  function pruneAlts(opts) {
    const thr = opts.altMinGain == null ? (opts.objective === 'best' ? 0 : 0.10) : opts.altMinGain, pruned = []; const bw = opts.burdenW || [1, 2, 3]; // külfet ağırlıkları: tarif, makine türü, hammadde türü (manual tahmin)
    if (!(thr > 0) || opts.standardOnly) return { opts, pruned };
    const key = JSON.stringify([opts.targets.map(t => t.item).sort(), Object.assign({}, opts, { targets: 0, have: 0 })]); // ürün düzeyinde ölçüldüğü için hız ve stok sonucu değiştirmez
    const hit = pruneCache.get(key); if (hit) return { opts: Object.assign({}, opts, { forbid: (opts.forbid || []).concat(hit.map(d => d.id)) }), pruned: hit };
    for (let it = 0; it < 4; it++) {
      const model = buildModel(opts), S = solveModel(opts, model); if (S.r.status !== 'optimal') break;
      // Kazanç ürün düzeyinde: alternatifin ana çıktısı için 1 birimlik tek hedef planı (büyük planda tek tarifin payı hep küçük görünür).
      const unit = (o, item) => { const o1 = Object.assign({}, o, { targets: [{ item, rate: 1 }] }), m1 = buildModel(o1), S1 = solveModel(o1, m1); if (S1.r.status !== 'optimal') return null;
        const rec = m1.rec.filter((r, j) => S1.r.x[j] > EPS); return { c: S1.r.obj, m: machOf(S1, m1, o1), rows: rec.length, mach: new Set(rec.map(r => r.m)), raw: new Set(S1.rawIds.filter((i, j) => S1.r.x[m1.rec.length + j] > EPS)) }; };
      // Külfet: alternatifin ürünün kendi zincirine eklediği (planın geri kalanında zaten olmayan) tarif, makine türü ve hammadde türü. Ağırlıklar manual tahmin: tarif 1, makine türü 2, hammadde türü 3 puan.
      const so = Object.assign({}, opts, { standardOnly: true }), sm = buildModel(so), SS = solveModel(so, sm), baseMach = new Set(), baseRaw = new Set();
      if (SS.r.status === 'optimal') { sm.rec.forEach((r, j) => { if (SS.r.x[j] > EPS) baseMach.add(r.m); }); SS.rawIds.forEach((i, j) => { if (SS.r.x[sm.rec.length + j] > EPS) baseRaw.add(i); }); }
      const drop = [], seenItem = {};
      model.rec.forEach((r, j) => {
        if (!r.alt || S.r.x[j] < EPS || (opts.locks || {})[r.o[0][0]] === r.id) return;
        const item = r.o[0][0], withA = seenItem[item] || (seenItem[item] = unit(opts, item)), noA = unit(Object.assign({}, opts, { forbid: (opts.forbid || []).concat(r.id) }), item);
        if (!withA || !noA) return; // bu tarif olmadan üretilemiyor: gerekli
        let gain = (noA.c - withA.c) / Math.max(noA.c, 1e-9), mInc = (withA.m - noA.m) / Math.max(noA.m, 1e-9);
        const std = unit(Object.assign({}, opts, { standardOnly: true }), item), solo = unit(Object.assign({}, opts, { unlockedAlt: [r.id] }), item);
        if (std && solo) { const g1 = (std.c - solo.c) / Math.max(std.c, 1e-9); if (g1 > gain) { gain = g1; mInc = (solo.m - std.m) / Math.max(std.m, 1e-9); } }
        const nm = [...withA.mach].filter(x => !baseMach.has(x)).length, nr = [...withA.raw].filter(x => !baseRaw.has(x)).length, burden = bw[0] * Math.max(0, withA.rows - noA.rows) + bw[1] * nm + bw[2] * nr, need = Math.max(thr, 0.025 * burden);
        if (gain < need || gain <= mInc) drop.push({ id: r.id, name: r.n, gain: gain * 100, machInc: mInc * 100, burden, need: need * 100 });
      });
      if (!drop.length) break;
      opts = Object.assign({}, opts, { forbid: (opts.forbid || []).concat(drop.map(d => d.id)) }); pruned.push(...drop);
    }
    if (pruneCache.size > 200) pruneCache.clear(); pruneCache.set(key, pruned);
    return { opts, pruned };
  }

  const costLabel = obj => ({ raw: 'ağırlıklı hammadde', scarce: 'ağırlıklı hammadde', power: 'güç (MW)', machines: 'makine sayısı', best: 'bina sayısı (makine + santral)' }[obj || 'raw']);

  function plan(opts) {
    opts = Object.assign({ objective: 'raw', node: { purity: 'pure', clock: 1 }, powerMult: 1, clock: 1 }, opts);
    if (!(opts.clock >= 0.01 && opts.clock <= 2.5)) throw new Error('makine saat hızı 0,01 ile 2,5 arasında olmalı');
    if (!opts.targets || !opts.targets.length) throw new Error('hedef yok');
    opts.targets.forEach(t => { if (!D.items[t.item]) throw new Error('bilinmeyen eşya: ' + t.item); if (!(t.rate > 0)) throw new Error('hız > 0 olmalı'); });
    const pr = pruneAlts(opts); opts = pr.opts;
    let model = buildModel(opts), S = solveModel(opts, model);
    // Hazır planda olmayan tarif 2 binadan az kazandırıyorsa ayrı hat açmaya değmez: önce hepsi birden, olmazsa en az kullanılandan başlayarak tek tek çıkarılır (kilitli tarife dokunulmaz).
    if (opts.prefer && S.r.status === 'optimal') {
      const own = r => opts.prefer.has(r.id) || (opts.locks || {})[r.o[0][0]] === r.id || (opts.least || {})[r.id] > 0, keep = new Set(), extra = () => model.rec.map((r, j) => ({ r, x: S.r.x[j] })).filter(e => e.x > EPS && !own(e.r) && !keep.has(e.r.id)).sort((p, q) => p.x - q.x).map(e => e.r.id);
      const drop = (ids, gain) => { const o2 = Object.assign({}, opts, { forbid: (opts.forbid || []).concat(ids) }), m2 = buildModel(o2), S2 = solveModel(o2, m2), ok = S2.r.status === 'optimal' && S2.r.obj - S.r.obj < gain; if (ok) { opts = o2; model = m2; S = S2; } return ok; };
      const n0 = extra().length; if (n0 && !drop(D.recipes.filter(r => !own(r)).map(r => r.id), 2 * n0)) for (let k = 0, ex; k < 40 && (ex = extra()).length; k++) if (!drop([ex[0]], 2)) keep.add(ex[0]);
    }
    // Çözücü, bir sıvı yan ürünü denk getirmek için Somersloop'lu makineyi yarım, normal makineyi de açık bırakabilir; böyle bir satır tek hızla kurulamaz. Sıvı veren tarifte Somersloop'lu makine bir azaltılıp yeniden çözülür (sınır dolu olur); katı veren tarifte makine doldurulur (rows'ta pl).
    for (let k = 0; k < 4 && S.r.status === 'optimal'; k++) {
      const cut = {}; model.rec.forEach((r, j) => { const pl = S.plain[j] || 0, n = (S.r.x[j] - pl) / clockOf(opts, r); if (pl > EPS && Math.abs(n - Math.round(n)) > 1e-6 && !solidOut(r)) cut[r.id] = { k: slotsOf(opts, r), n: Math.floor(n) }; });
      if (!Object.keys(cut).length) break;
      const o2 = Object.assign({}, opts, { sloops: Object.assign({}, opts.sloops, cut) }), m2 = buildModel(o2), S2 = solveModel(o2, m2); if (S2.r.status !== 'optimal') break; opts = o2; model = m2; S = S2;
    }
    if (S.r.status !== 'optimal') return { ok: false, status: S.r.status, error: 'plan çözülemedi (' + S.r.status + '): hedef seçili tariflerle üretilemiyor' };
    const x = S.r.x, EXTR = {};
    const rows = [];
    model.rec.forEach((r, j) => {
      if (x[j] < EPS) return;
      const ck0 = clockOf(opts, r); let ck = ck0, st = MC.stack(x[j] / ck); // opts.clocks: tarif başına makine hızı (kullanıcı), yoksa global opts.clock
      const slk = slotsOf(opts, r), pl0 = S.plain[j] || 0, sln = !slk ? 0 : pl0 > EPS ? Math.ceil((x[j] - pl0) / ck0 - 1e-6) : null;
      // Somersloop'lu makineler önce dolar: çözücü, bir sıvı yan ürünü tam bitirmek için onları yarım bırakabilir. Girdi aynı kalır, katı ürünün küçük fazlası Depot'a ya da Sink'e gider (sıvı ürünün fazlası hattı tıkar, o kaydırılmaz).
      const pl = pl0 > EPS && solidOut(r) ? Math.max(0, x[j] - sln * ck0) : pl0;
      const am0 = ampOf(opts, r), am = pl > EPS ? { outMult: 1 + (am0.outMult - 1) * (x[j] - pl) / x[j], powerMult: 1 + (am0.powerMult - 1) * (x[j] - pl) / x[j] } : am0; // iki grubun ağırlıklı ortalaması
      const p = MC.recipePower(r), p100 = p.avg * opts.powerMult * am.powerMult;
      const less = opts.objective === 'best' && !(opts.clocks || {})[r.id] && { top: MC.maxClock(r, slk, opts.clock), cost: n => (MC.WEIGHT[r.m] || 1) * n + perMW(opts) * p.max * opts.powerMult * am.powerMult * n * Math.pow(x[j] / n, D.machines[r.m].exp || MC.EXP_PROD) };
      const ev = opts.evenClock && !(pl > EPS) ? MC.stackEven(x[j], ck, p100, D.machines[r.m].exp, less) : null; if (ev) { st = ev.stack; st.exact = x[j] / ck0; ck = ev.each; }
      let pw = null; // lastOver: tam makine + kesirli makine yerine, kesiri son makineye ekle (örn. 7 x %100 + 1 x %26 -> 6 x %100 + 1 x %126); Power Shard ister
      if (opts.lastOver && !ev && !(pl > EPS)) { const n = x[j] / ck, fl = Math.floor(n + 1e-9), f = n - fl, ex = D.machines[r.m].exp; if (f > 1e-9 && fl >= 1 && (1 + f) * ck <= MC.maxClock(r, slk, 2.5) + 1e-9) { st = { exact: n, full: fl - 1, frac: 1 + f, machines: fl, clockLast: 1 + f }; pw = (fl - 1) * p100 * Math.pow(ck, ex == null ? MC.EXP_PROD : ex) + p100 * Math.pow((1 + f) * ck, ex == null ? MC.EXP_PROD : ex); } }
      const k = 60 / r.t;
      rows.push({ id: r.id, name: r.n, alt: !!r.alt, machine: r.m, machineName: D.machines[r.m].n, exact: x[j], stack: st,
        inputs: r.i.map(([i, a]) => ({ item: i, name: nameOf(i), rate: a * k * x[j] })),
        outputs: r.o.map(([i, a]) => ({ item: i, name: nameOf(i), rate: a * k * x[j] * am.outMult })), sloops: slk, sloopN: sln == null ? st.machines : Math.min(sln, st.machines), outMult: am.outMult, shards: MC.boost(r.m, 0, pw != null ? st.frac * ck : ck).shards,
        clock: ck, powerMW: ev ? ev.powerMW : pw != null ? pw : pl > EPS ? MC.stackPowerClock(x[j] - pl, ck, p.avg * opts.powerMult * am0.powerMult, D.machines[r.m].exp) + MC.stackPowerClock(pl, ck, p.avg * opts.powerMult, D.machines[r.m].exp) : MC.stackPowerClock(x[j], ck, p100, D.machines[r.m].exp), powerVariable: p.variable, powerRange: [p.min * opts.powerMult * am.powerMult, p.max * opts.powerMult * am.powerMult] });
    });
    const raw = S.rawIds.map((i, j) => ({ item: i, name: nameOf(i), rate: x[S.nR + j] })).filter(o => o.rate > EPS).map(o => {
      const mck = opts.minerClocks && opts.minerClocks[o.item], e = extractorFor(o.item, mck ? Object.assign({}, opts.node, { clock: mck }) : opts.node), per = e.rate100 * e.clock, ev = opts.evenClock ? MC.stackEven(o.rate / e.rate100, e.clock, e.mw, e.exp) : null, st = ev ? ev.stack : MC.stack(o.rate / per);
      if (ev) st.exact = o.rate / per;
      return Object.assign(o, { extractor: e.id, extractorName: e.name, perExtractor: per, clock: e.clock || 1, stack: st, powerMW: (ev ? ev.powerMW : MC.stackPowerClock(o.rate / e.rate100, e.clock, e.mw, e.exp)) * opts.powerMult, basis: e.basis || '', note: e.note || '' });
    });
    const fromStock = S.haveIds.map((i, j) => ({ item: i, name: nameOf(i), rate: x[S.nR + S.rawIds.length + j] })).filter(o => o.rate > EPS);
    // yan ürün fazlası
    const net = {};
    rows.forEach(r => { r.outputs.forEach(o => (net[o.item] = (net[o.item] || 0) + o.rate)); r.inputs.forEach(o => (net[o.item] = (net[o.item] || 0) - o.rate)); });
    raw.forEach(o => (net[o.item] = (net[o.item] || 0) + o.rate));
    fromStock.forEach(o => (net[o.item] = (net[o.item] || 0) + o.rate));
    const want = {}; opts.targets.forEach(t => (want[t.item] = (want[t.item] || 0) + t.rate));
    const surplus = Object.keys(net).filter(i => net[i] - (want[i] || 0) > EPS * 100).map(i => ({ item: i, name: nameOf(i), rate: net[i] - (want[i] || 0) }));
    const totals = {
      machines: rows.reduce((s, r) => s + r.stack.machines, 0) + raw.reduce((s, r) => s + r.stack.machines, 0),
      powerMW: rows.reduce((s, r) => s + r.powerMW, 0) + raw.reduce((s, r) => s + r.powerMW, 0),
      rawCost: S.r.obj
    };
    const out = { ok: true, opts, rows, raw, fromStock, surplus, totals, objectiveLabel: costLabel(opts.aim || opts.objective), status: V.weakest(D.meta.status, 'calculated'), pruned: pr.pruned,
      meta: { gameVersion: D.meta.claimedGameVersion, dataStatus: D.meta.status, source: D.meta.source, objective: opts.objective, weights: Object.assign({}, WEIGHTS, opts.weights || {}) }, warnings: [] };
    if (opts.explain !== false) explain(out, model, S, opts);
    return out;
  }
  // Gerekçe sonradan hesaplanabilir (arayüz önce hızlı planı çizer).
  function explainPlan(out) { out.warnings = []; const model = buildModel(out.opts); explain(out, model, solveModel(out.opts, model), out.opts); return out; }

  // Gerekçe: her alternatif tarif için "bu tarif olmasa maliyet" farkı; kilitli seçim için optimuma göre fark; yan ürün ve altyapı uyarısı.
  function explain(out, model, S, opts) {
    const obj0 = S.r.obj;
    if (!opts.standardOnly) {
      const os = Object.assign({}, opts, { standardOnly: true }), Ss = solveModel(os, buildModel(os));
      if (Ss.r.status === 'optimal') out.vsStandardPct = (Ss.r.obj - obj0) / Math.max(Ss.r.obj, 1e-9) * 100;
    }
    out.rows.forEach(row => {
      if (row.alt) {
        const o2 = Object.assign({}, opts, { forbid: (opts.forbid || []).concat(row.id) });
        const m2 = buildModel(o2), S2 = solveModel(o2, m2);
        if (S2.r.status === 'optimal') {
          const d = (S2.r.obj - obj0) / Math.max(S2.r.obj, 1e-9);
          row.reason = d > 1e-4 ? `Bu tarif olmasa ${costLabel(opts.objective)} %${(d * 100).toFixed(1)} artar.` : 'Bu tarif olmasa sonuç aynı (eşit değerli seçenek).';
          row.savingPct = d * 100;
        } else row.reason = 'Bu tarif olmadan hedef üretilemiyor.';
      } else row.reason = 'Standart tarif.';
      const needsWater = row.inputs.some(i => i.item === 'Desc_Water_C'), needsOil = row.inputs.some(i => i.item === 'Desc_LiquidOil_C');
      if (row.alt && (needsWater || needsOil || row.machine === 'Build_OilRefinery_C')) out.warnings.push({ type: 'altyapi', recipe: row.id, text: `${row.name}: ${[needsWater && 'su hattı', needsOil && 'petrol hattı', row.machineName].filter(Boolean).join(' ve ')} ister.` });
    });
    const isT = new Set((opts.targets || []).map(t => t.item)); // sink: Sink'e gidebilir, hat tıkanmaz
    out.surplus.forEach(s => { const it = D.items[s.item], sink = it.f === 'Solid' && it.s > 0; out.warnings.push({ type: 'yan-urun', item: s.item, sink, text: `${s.name} yan ürünü ${s.rate.toFixed(2).replace('.', ',')}/dk fazla${!sink ? '. İşlenmez veya depolanmazsa fabrika tıkanır.' : isT.has(s.item) ? ": Depot'a, dolunca AWESOME Sink'e gider." : ": fabrikanın AWESOME Sink'ine gider."}` }); });
    // kilit uyarısı: optimuma göre fark
    const locks = opts.locks || {};
    if (Object.keys(locks).length) {
      const free = Object.assign({}, opts, { locks: {} }), mf = buildModel(free), Sf = solveModel(free, mf);
      if (Sf.r.status === 'optimal' && obj0 > Sf.r.obj * (1 + 1e-6)) {
        const d = (obj0 - Sf.r.obj) / Sf.r.obj * 100;
        out.warnings.push({ type: 'verimsiz-secim', text: `Kilitli tarif seçimi, kilitsiz en iyiye göre ${costLabel(opts.objective)} %${d.toFixed(1).replace('.', ',')} fazla.`, pct: d });
      }
    }
  }

  const api = { plan, bestCost, clockAt, mixOf, explainPlan, RAW, PURITY, WEIGHTS, extractorFor, buildModel, nameOf };
  g.SFCore = g.SFCore || {}; g.SFCore.planner = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
