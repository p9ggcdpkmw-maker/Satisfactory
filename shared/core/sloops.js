// Somersloop dağıtımını seçer: hangi tarifin kaç makinesine kaçar tane takılırsa plan en çok küçülür.
// Ölçü: 'best' amacında bina sayısı (makine + gücün santral karşılığı); öteki amaçlarda makine, güç ve ağırlıklı hammaddenin Somersloop'suz plana oranının ortalaması.
// Plandaki tariflerle küçük bir model kurulur (aday başına ~0,1 ms); açgözlü doldurma, geri alıp yeniden doldurma ve sarsma ile on binlerce dağıtım denenir. Kanıtlı en iyi değildir; bound() kuramsal alt sınırı verir.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js'), C = g.SFCore || {}, LP = C.lp || require('./lp.js'), MC = C.machine || require('./machine.js'), PL = C.planner || require('./planner.js');
  const byId = {}; D.recipes.forEach(r => (byId[r.id] = r)); const ALL = 1e6; // ALL: tarifin bütün makineleri

  // extra: planda olmayan ama Somersloop'la kârlı olabilecek tarif id'leri (uzun arama için)
  function model(plan, extra) {
    const o = plan.opts, bal = o.objective === 'best', w = plan.meta.weights, at = {}, want = [], ix = i => (i in at ? at[i] : (at[i] = Object.keys(at).length)), K = v => (v && v.k) || 0;
    // Satır başına, takılan Somersloop sayısına göre: c = makine hızı, mw = bir makine eşdeğerinin gücü ('best' amacında tepe güç; Somersloop çarpanı hariç), up = Somersloop güç çarpanı, cost = planın kendi amacındaki maliyet
    const rows = plan.rows.concat((extra || []).filter(i => !plan.rows.some(r => r.id === i)).map(i => ({ id: i, machine: byId[i].m }))).map(r => { const q = byId[r.id], m = D.machines[r.machine], u = 60 / q.t, e = m.exp == null ? MC.EXP_PROD : m.exp, pw = MC.recipePower(q)[bal ? 'max' : 'avg'] * (o.powerMult || 1), ks = Array.from({ length: (m.sloops || 0) + 1 }, (_, k) => k), c = ks.map(k => PL.clockAt(o, q, k));
      return { id: r.id, slots: m.sloops || 0, wt: bal ? MC.WEIGHT[q.m] || 1 : 1, c, mw: c.map(v => pw * Math.pow(v, e - 1)), up: ks.map(k => MC.boost(q.m, k).powerMult), cost: (k, on) => (bal ? PL.bestCost(o, q, k, on) : 1e-7), in: q.i.map(([i, a]) => [ix(i), a * u]), out: q.o.map(([i, a]) => [ix(i), a * u]) }; });
    const raw = plan.raw.map(e => ({ i: ix(e.item), w: w[e.item] != null ? w[e.item] : 1, mach: e.stack.exact / e.rate, mw: e.powerMW / e.rate })), stock = (plan.fromStock || []).map(e => ({ i: ix(e.item), rate: e.rate }));
    o.targets.forEach(t => { const i = ix(t.item); want[i] = (want[i] || 0) + t.rate; }); stock.forEach(e => { want[e.i] = (want[e.i] || 0) - e.rate; });
    const m = Object.keys(at).length, nR = rows.length, n0 = nR + raw.length, mix = PL.mixOf(o), cE = e => (bal ? mix.q * e.w + mix.m * e.mach + mix.p * e.mw : e.w);
    const put = (A, j, r, f) => { r.in.forEach(([i, a]) => { A[i][j] -= a; }); r.out.forEach(([i, a]) => { A[i][j] += a * f; }); }, mach = n => 0.7 * Math.ceil(n - 1e-6) + 0.3 * n; // yapı sayısı tam sayıdır; küçük kesirli pay aramaya yön verir
    // sl: {tarifId: {k: yuva, n: en çok makine}}. Dönüş: {M, P, Q, used, use, s}; use = gerçekten kullanılan.
    function run(sl) {
      const on = rows.filter(r => K(sl[r.id])), n = n0 + on.length, A = Array.from({ length: m + on.length }, () => new Array(n).fill(0)), b = new Array(m + on.length).fill(0); want.forEach((v, i) => { b[i] = v; });
      rows.forEach((r, j) => put(A, j, r, 1)); raw.forEach((e, j) => { A[e.i][nR + j] = 1; });
      on.forEach((r, q) => { const k = K(sl[r.id]); put(A, n0 + q, r, 1 + k / r.slots); A[m + q][n0 + q] = -1; b[m + q] = -sl[r.id].n * r.c[k]; });
      const s = LP.solve(rows.map(r => r.cost(K(sl[r.id]), false)).concat(raw.map(cE), on.map(r => r.cost(K(sl[r.id]), true))), A, b); if (s.status !== 'optimal') return null;
      const v = { M: 0, P: 0, Q: 0, used: 0, use: {} }, tot = rows.map((r, j) => s.x[j]);
      on.forEach((r, q) => { tot[rows.indexOf(r)] += s.x[n0 + q]; }); rows.forEach((r, j) => { const k = K(sl[r.id]); v.M += r.wt * mach(tot[j] / r.c[k]); v.P += s.x[j] * r.mw[k]; }); raw.forEach((e, j) => { const x = s.x[nR + j]; v.M += mach(x * e.mach); v.P += x * e.mw; v.Q += x * e.w; });
      on.forEach((r, q) => { const x = s.x[n0 + q], k = K(sl[r.id]), c = Math.ceil(x / r.c[k] - 1e-6); v.P += x * r.mw[k] * r.up[k]; if (c > 0) { v.used += c * k; v.use[r.id] = { k, n: c }; } });
      // Tabanı "toplam makine" değişkenlerine çevir (Somersloop'lu sütun kendi satırına, bolluklar yerinde; makine sınırı satırlarının bolluğu düşer)
      const mm = m + on.length, bs = new Set(), has = new Set(s.basis); s.basis.forEach(j => { if (j < n0) bs.add(j); else if (j >= n) { const z = (j - n) % mm; if (z < m) bs.add(n0 + z + (j - n >= mm ? m : 0)); } });
      // sp: "önce Somersloop'lu makineler çalışır" kuralına uymayan tarifler. mix: sınır dolmadan düz ve Somersloop'lu makine birlikte (yan ürün dengesi); full: sınır dolu, düz makine yok (kalanını başka tarif yapar); off: takılsa da kullanılmaz.
      v.sp = []; on.forEach((r, q) => { const j = rows.indexOf(r), k = K(sl[r.id]), room = has.has(n + m + q) || has.has(n + mm + m + q), t = !has.has(n0 + q) ? 'off' : has.has(j) === room ? (room ? 'mix' : 'full') : ''; if (t) v.sp.push({ j, k, t }); else bs.add(j); });
      v.basis = [...bs]; return v;
    }
    const v0 = run({}), pool = [], learn = v => { const f = v && v.basis.length + v.sp.filter(q => q.t === 'mix').length === m && fastRun(v.basis, v.sp); if (f) { pool.unshift(f); if (pool.length > 12) pool.pop(); } }; learn(v0);
    const U = !v0 || bal ? mix : { m: 1 / 3 / v0.M, p: 1 / 3 / v0.P, q: v0.Q > 0 ? 1 / 3 / v0.Q : 0 }, unit = v => U.m * v.M + U.p * v.P + U.q * v.Q, s0 = v0 ? unit(v0) : 1, rel = v => unit(v) / s0; // birim ölçü; skor = Somersloop'suz plana oran
    // Hızlı hesap: çözümün tabanı değişmedikçe akış x = x0 - Σ s·f·V doğrusaldır (s: Somersloop'lu makine, f: ek çıktı, V: birim ek çıktının akışa etkisi). Taban bozulursa null: tam çözüm gerekir.
    function fastRun(basis, sp) {
      const nB = basis.length, own = sp.filter(q => q.t !== 'off').map(q => { const r = rows[q.j], col = new Float64Array(m); r.in.forEach(([i, a]) => { col[i] -= a; }); r.out.forEach(([i, a]) => { col[i] += a * (1 + q.k / r.slots); }); return { r, j: q.j, k: q.k, col, full: q.t === 'full' }; }), mix = own.filter(q => !q.full), full = own.filter(q => q.full), skip = new Set(sp.map(q => q.j));
      const nC = 1 + nR + full.length, T = Array.from({ length: m }, () => new Float64Array(m)), A = Array.from({ length: m }, () => new Array(n0).fill(0)); rows.forEach((r, j) => put(A, j, r, 1)); raw.forEach((e, j) => { A[e.i][nR + j] = 1; });
      for (let i = 0; i < m; i++) { for (let c = 0; c < m; c++) { const j = basis[c]; T[i][c] = c >= nB ? mix[c - nB].col[i] : j < n0 ? A[i][j] : j < n0 + m ? (j - n0 === i ? -1 : 0) : (j - n0 - m === i ? 1 : 0); } }
      const R = Array.from({ length: m }, () => new Float64Array(nC)); want.forEach((v, i) => { R[i][0] = v; }); rows.forEach((r, j) => r.out.forEach(([i, a]) => { R[i][1 + j] += a; })); full.forEach((q, z) => q.col.forEach((a, i) => { R[i][1 + nR + z] = a; }));
      for (let c = 0; c < m; c++) { let p = c; for (let i = c + 1; i < m; i++) if (Math.abs(T[i][c]) > Math.abs(T[p][c])) p = i; if (Math.abs(T[p][c]) < 1e-11) return null; [T[c], T[p]] = [T[p], T[c]]; [R[c], R[p]] = [R[p], R[c]];
        const d = T[c][c]; for (let k = c; k < m; k++) T[c][k] /= d; for (let k = 0; k < nC; k++) R[c][k] /= d;
        for (let i = 0; i < m; i++) { const f = T[i][c]; if (i !== c && f !== 0) { for (let k = c; k < m; k++) T[i][k] -= f * T[c][k]; for (let k = 0; k < nC; k++) R[i][k] -= f * R[c][k]; } } }
      const pos = new Int32Array(n0).fill(-1); for (let c = 0; c < nB; c++) if (basis[c] < n0) pos[basis[c]] = c; const num = {}; rows.forEach((r, j) => { num[r.id] = j; });
      const lin = R.map(row => { const ix = []; for (let j = 0; j < nR; j++) if (Math.abs(row[1 + j]) > 1e-12) ix.push(j); return { ix: Int32Array.from(ix), v: Float64Array.from(ix, j => row[1 + j]) }; }), lim = (sl, q) => sl[q.r.id].n * q.r.c[q.k];
      return sl => {
        if (own.some(q => K(sl[q.r.id]) !== q.k)) return null; // bu taban o tariflerde aynı yuva sayısı için geçerli
        const x0 = Float64Array.from(R, row => row[0]), g = new Float64Array(nR); full.forEach((q, z) => { const s = lim(sl, q); for (let c = 0; c < m; c++) x0[c] -= s * R[c][1 + nR + z]; }); // g: tarif başına ek çıktı (s·f)
        const flow = c => { const l = lin[c], ix = l.ix, w = l.v; let x = x0[c]; for (let z = 0; z < ix.length; z++) x -= g[ix[z]] * w[z]; return x; };
        // Az tarife bağlı olan (son ürüne yakın) önce hesaplanır: çoğu dağıtım 2-3 turda oturur
        const on = Object.keys(sl).filter(i => num[i] != null && K(sl[i]) && pos[num[i]] >= 0 && !skip.has(num[i])).map(i => { const j = num[i], r = rows[j], k = sl[i].k; return { j, r, k, f: k / r.slots, cap: sl[i].n * r.c[k], c: pos[j], v: R[pos[j]][1 + j], s: 0 }; }).sort((p, q) => lin[p.c].ix.length - lin[q.c].ix.length);
        let d = 1; for (let it = 0; it < 200 && d > 1e-10; it++) { d = 0; for (const a of on) { const s = Math.min(a.cap, Math.max(0, (flow(a.c) + g[a.j] * a.v) / (1 + a.f * a.v))); d = Math.max(d, Math.abs(s - a.s)); a.s = s; g[a.j] = s * a.f; } } if (d > 1e-7) return null;
        const v = { M: 0, P: 0, Q: 0, used: 0, use: {} }, add = {}, take = (r, k, s) => { const c = Math.ceil(s / r.c[k] - 1e-6); if (c > 0) { v.used += c * k; v.use[r.id] = { k, n: c }; } }; // add: ayrı izlenen tariflerin Somersloop'lu makine hızı
        for (let z = 0; z < mix.length; z++) { const x = flow(nB + z), q = mix[z]; if (x < -1e-6 || x > lim(sl, q) + 1e-6) return null; add[q.j] = x; }
        for (let c = 0; c < nB; c++) { const x = flow(c); if (x < -1e-6) return null; const j = basis[c]; if (j < nR) { const r = rows[j], k = K(sl[r.id]); v.M += r.wt * mach((x + (add[j] || 0)) / r.c[k]); v.P += x * r.mw[k]; } else if (j < n0) { const e = raw[j - nR]; v.M += mach(x * e.mach); v.P += x * e.mw; v.Q += x * e.w; } }
        full.forEach(q => { add[q.j] = lim(sl, q); v.M += q.r.wt * mach(add[q.j] / q.r.c[q.k]); }); own.forEach(q => { v.P += add[q.j] * q.r.mw[q.k] * q.r.up[q.k]; take(q.r, q.k, add[q.j]); });
        for (const a of on) { v.P += a.s * a.r.mw[a.k] * (a.r.up[a.k] - 1); take(a.r, a.k, a.s); } return v; };
    }
    // Kuramsal alt sınır: makine ve Somersloop kesirli bölünebilse ulaşılacak skor (hiçbir dağıtım bunun altına inemez, aynı tariflerle)
    function bound(budget) {
      const cols = rows.flatMap(r => Array.from({ length: r.slots + 1 }, (_, k) => [r, k])), n = cols.length + raw.length, A = Array.from({ length: m + 1 }, () => new Array(n).fill(0)), b = new Array(m + 1).fill(0); want.forEach((v, i) => { b[i] = v; }); b[m] = -budget;
      cols.forEach(([r, k], j) => { put(A, j, r, k ? 1 + k / r.slots : 1); A[m][j] = -k / r.c[k]; }); raw.forEach((e, j) => { A[e.i][cols.length + j] = 1; });
      return LP.solve(cols.map(([r, k]) => U.m * r.wt / r.c[k] + U.p * r.mw[k] * r.up[k]).concat(raw.map(e => U.m * e.mach + U.p * e.mw + U.q * e.w)), A, b).obj / s0;
    }
    const stat = { fast: 0, full: 0 }, quick = sl => { let v = null; for (const f of pool) { const t = f(sl); if (t && (!v || (bal ? unit(t) < unit(v) - 1e-9 : t.Q < v.Q - 1e-9))) v = t; } if (v) stat.fast++; else { stat.full++; learn(v = v0 && run(sl)); } if (v) v.s = rel(v); return v; };
    return { rows, bound, quick, stat, run: sl => { const v = v0 && run(sl); if (v) v.s = rel(v); return v; } };
  }

  // fixed: kullanıcının seçtikleri {tarifId: {k, n}} (k 0 = takma), değişmez. seeds: aranacak başlangıç dağıtımları. Dönüş: {sloops, score, used, model}
  // local: arama yok, eldeki dağıtım (seeds[0]) korunur; bütçe aşılırsa en az kaybettiren sökülür, boşalan yer doldurulur.
  function best(plan, budget, fixed, seeds, kicks, local, extra) {
    fixed = fixed || {}; seeds = (seeds || [{}]).map(s => Object.fromEntries(Object.entries(s).filter(([, v]) => v).map(([i, v]) => [i, typeof v === 'object' ? v : { k: v, n: ALL }]))); // sayı = tarifin bütün makineleri
    const M = model(plan, extra), free = M.rows.filter(r => r.slots && !fixed[r.id]), keep = Object.fromEntries(Object.entries(fixed).filter(([, v]) => v.k > 0));
    const own = v => Object.assign({}, v.use, keep), base = M.quick(keep); if (!base) return { sloops: keep, score: 1, used: 0, model: M };
    const steps = (r, c) => (c ? [...(c.k < r.slots ? [{ k: c.k + 1, n: c.n }] : []), { k: c.k, n: c.n + 1 }, { k: c.k, n: ALL }] : Array.from({ length: r.slots }, (_, q) => [{ k: q + 1, n: 1 }, { k: q + 1, n: ALL }]).flat());
    // Bütçe dolana dek Somersloop başına en çok kazandıran adım. gain: son ölçülen kazanç; yalnız umut verenler yeniden çözülür.
    const fill = (v, gain) => {
      for (let it = 0; it < 300 && v.used < budget; it++) {
        const sl = own(v), list = []; let top = null;
        free.forEach(r => steps(r, sl[r.id]).forEach(o => { const key = r.id + '|' + o.k + '|' + (o.n === ALL ? 'hepsi' : sl[r.id] ? 'artır' : 1); list.push({ id: r.id, o, key, p: gain[key] == null ? Infinity : gain[key] }); })); list.sort((a, b) => b.p - a.p);
        for (const c of list) { if (top && c.p <= top.g) break; const t = M.quick(Object.assign({}, sl, { [c.id]: c.o })), d = t ? v.s - t.s : 0, gx = d > 1e-9 ? d / Math.max(t.used - v.used, 0.25) : 0; gain[c.key] = gx; if (gx > 0 && t.used <= budget && (!top || gx > top.g)) top = { g: gx, t }; }
        if (!top) break; v = top.t;
      } return v; };
    if (local) {
      const sl = Object.assign({}, seeds[0], keep); Object.keys(fixed).forEach(i => { if (!keep[i]) delete sl[i]; }); let v = M.quick(sl);
      while (v && v.used > budget) { let low = null; for (const { id } of free) { const c = v.use[id]; if (!c) continue;
        for (const n of [c.n - Math.min(c.n, Math.ceil((v.used - budget) / c.k)), 0]) { const s2 = own(v); if (n) s2[id] = Object.assign({}, c, { n }); else delete s2[id]; const t = M.quick(s2); if (!t || t.used >= v.used) continue; const loss = (t.s - v.s) / (Math.min(v.used - budget, v.used - t.used)); if (!low || loss < low.loss) low = { loss, t }; } }
        v = low && low.t; }
      if (v) { v = fill(v, {}); return { sloops: own(v), score: v.s, used: v.used, model: M }; }
    }
    // Dolu başlangıçta kazançlar hiç ölçülmemiş olur ve her geri almada bütün adaylar yeniden çözülürdü: bir kez baştan ölç
    const prime = v => { const gain = {}, sl = own(v); free.forEach(r => { const s0 = steps(r, null); s0.concat(sl[r.id] ? steps(r, sl[r.id]) : []).forEach((o, q) => { const cur = q >= s0.length, rest = Object.assign({}, sl); if (!cur) delete rest[r.id]; const a = cur || !sl[r.id] ? v : (v.no = v.no || {})[r.id] || (v.no[r.id] = M.quick(rest)), t = a && M.quick(Object.assign(rest, { [r.id]: o })), key = r.id + '|' + o.k + '|' + (o.n === ALL ? 'hepsi' : cur ? 'artır' : 1); gain[key] = t ? Math.max(0, a.s - t.s) / Math.max(t.used - a.used, 0.25) : 0; }); }); return gain; };
    const search = v0 => { const gain = v0.used ? prime(v0) : {}; let v = fill(v0, gain);
      for (let round = 0; round < 4; round++) { let better = false;
        for (const { id } of free) { const c = v.use[id]; if (!c) continue;
          for (const alt of [null, c.k > 1 && Object.assign({}, c, { k: c.k - 1 }), c.n > 1 && Object.assign({}, c, { n: c.n - 1 })]) { if (alt === false) continue; const sl = own(v); if (alt) sl[id] = alt; else delete sl[id];
            const t = M.quick(sl), z = t && fill(t, Object.assign({}, gain)); if (z && z.used <= budget && z.s < v.s - 1e-6) { v = z; better = true; break; } } }
        if (!better) break; } return v; };
    let win = null; seeds.forEach(sd => { const sl = Object.assign({}, sd, keep); Object.keys(fixed).forEach(i => { if (!keep[i]) delete sl[i]; }); const v0 = M.quick(sl); if (!v0 || (v0.used > budget && Object.keys(sd).length)) return; const v = search(v0); if (!win || v.s < win.s) win = v; });
    if (!win) win = Object.assign(base, { s: 1 }); // kullanıcı seçimi bütçeyi tek başına dolduruyor
    // Sarsma: 1-4 seçimi (sabit tohumlu sözde rastgele: aynı plan hep aynı sonucu verir) geri al, yeniden doldur; iyileşirse tut.
    let seed = 7; const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; }, gain = win.used ? prime(win) : {};
    for (let k = 0; k < (kicks == null ? 600 : kicks); k++) { const sl = own(win), ids = Object.keys(win.use).filter(i => !fixed[i]); if (!ids.length) break;
      for (let q = 1 + rnd(4); q > 0; q--) { const id = ids[rnd(ids.length)]; if (sl[id] && rnd(2) && sl[id].n * sl[id].k > 1) sl[id] = Object.assign({}, sl[id], sl[id].k > 1 ? { k: 1 + rnd(sl[id].k) } : { n: 1 + rnd(sl[id].n) }); else delete sl[id]; }
      const t = M.quick(sl), z = t && fill(t, Object.assign({}, gain)); if (z && z.used <= budget && z.s < win.s - 1e-6) win = z; }
    return { sloops: own(win), score: win.s, used: win.used, model: M };
  }
  const api = { model, best, ALL };
  g.SFCore = g.SFCore || {}; g.SFCore.sloops = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
