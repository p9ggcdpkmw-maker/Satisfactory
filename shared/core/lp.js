// Küçük doğrusal program çözücü (iki aşamalı simpleks, yoğun tablo, bağımlılık yok).
//   minimize c·x   kısıt: A x >= b,  x >= 0
// Döner: {status:'optimal'|'infeasible'|'unbounded', x, obj}
(function (g) {
  // Katsayılar 0,1 ile 10.000 arasında dağılınca yuvarlama hatası büyüyor: çözülebilir model "olursuz" görünebiliyor ya da dönen x bir kısıtı bozabiliyor.
  // Çözüm çıkmazsa ya da kısıtı bozuyorsa model ölçeklenip (her satır ve sütunun geometrik ortası ~1) bir kez daha denenir; gerçekten olursuz model ikinci denemede de olursuzdur.
  const holds = (A, b, x) => A.every((row, i) => { let v = 0, big = Math.abs(b[i]); for (let j = 0; j < row.length; j++) if (row[j]) { const t = row[j] * x[j]; v += t; big = Math.max(big, Math.abs(t)); } return v >= b[i] - 1e-6 * Math.max(1, big); });
  function solve(c, A, b, opts) {
    const r0 = simplex(c, A, b, opts); if (!A.length || (r0.status === 'optimal' && holds(A, b, r0.x))) return r0;
    const m = A.length, n = c.length, R = new Array(m).fill(1), K = new Array(n).fill(1), mid = v => { let lo = Infinity, hi = 0; v.forEach(x => { if (x) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); return hi ? 1 / Math.sqrt(lo * hi) : 1; };
    for (let k = 0; k < 4; k++) { for (let i = 0; i < m; i++) R[i] = mid(A[i].map((a, j) => Math.abs(a) * K[j])); for (let j = 0; j < n; j++) K[j] = mid(A.map((row, i) => Math.abs(row[j]) * R[i])); }
    const s = simplex(c.map((v, j) => v * K[j]), A.map((row, i) => row.map((a, j) => a * R[i] * K[j])), b.map((v, i) => v * R[i]), opts); if (s.status !== 'optimal') return r0;
    s.x = s.x.map((v, j) => v * K[j]); return s;
  }
  function simplex(c, A, b, opts) {
    const n = c.length, m = A.length, EPS = 1e-9;
    // Satır başına: b>0 ise  A x - z + art = b (artificial taban); b<=0 ise  -A x + z = -b (z taban, rhs>=0)
    const ncol = n + m + m; // x | z (surplus/slack) | art
    const W = ncol + 1;
    const T = new Float64Array((m + 1) * W);
    const basis = new Int32Array(m);
    // Bozulma (degenerelik) önlemi: sıfır sağ taraflı satırlar çok sayıda olduğunda simpleks döngüye girer (çok hedefli planlar).
    // Bu satırların sağ tarafı çok küçük, satır başına farklı bir değerle oynatılır; çözümden sonra gerçek sağ taraf ile temel tabandan yeniden hesaplanır.
    const pert = i => 1e-7 * (1 + (((i + 1) * 2654435761) % 1000) / 1000);
    for (let i = 0; i < m; i++) {
      const o = i * W, pos = b[i] > EPS;
      const sgn = pos ? 1 : -1;
      for (let j = 0; j < n; j++) T[o + j] = sgn * A[i][j];
      T[o + n + i] = pos ? -1 : 1;
      T[o + W - 1] = pos ? b[i] : -b[i] + pert(i);
      if (pos) { T[o + n + m + i] = 1; basis[i] = n + m + i; } else basis[i] = n + i;
    }
    const M0 = Float64Array.from(T); // tabanı geri çözmek için, sağ taraf aşağıda gerçeğiyle değiştirilir
    for (let i = 0; i < m; i++) M0[i * W + W - 1] = b[i] > EPS ? b[i] : -b[i];
    const maxIter = (opts && opts.maxIter) || 20000;
    let iters = 0;
    function run(cost, allowed) {
      // son satır: indirgenmiş maliyet
      const o = m * W;
      for (let j = 0; j < W; j++) T[o + j] = 0;
      for (let j = 0; j < ncol; j++) T[o + j] = cost[j] || 0;
      for (let i = 0; i < m; i++) {
        const cb = cost[basis[i]] || 0;
        if (cb !== 0) { const oi = i * W; for (let j = 0; j < W; j++) T[o + j] -= cb * T[oi + j]; }
      }
      let degen = 0;
      while (iters++ < maxIter) {
        let e = -1, best = -EPS;
        const bland = degen > 30;
        for (let j = 0; j < allowed; j++) {
          const rc = T[o + j];
          if (rc < best) { best = rc; e = j; if (bland) break; }
        }
        if (e < 0) return 'optimal';
        let l = -1, ratio = Infinity;
        for (let i = 0; i < m; i++) {
          const a = T[i * W + e];
          if (a > EPS) {
            const r = T[i * W + W - 1] / a;
            if (r < ratio - 1e-12 || (Math.abs(r - ratio) <= 1e-12 && basis[i] < basis[l])) { ratio = r; l = i; }
          }
        }
        if (l < 0) { if (allowed === ncol || best > -1e-7) { T[o + e] = 0; continue; } return 'unbounded'; } // 1. aşama sınırsız olamaz: çok küçük eksi maliyet yuvarlama gürültüsüdür, sütun atlanır
        degen = ratio < EPS ? degen + 1 : 0;
        const ol = l * W, piv = T[ol + e];
        const nz = []; // pivot satırının sıfır olmayan kolonları: tablo seyrek, yalnızca bunlar güncellenir
        for (let j = 0; j < W; j++) { if (T[ol + j] !== 0) { T[ol + j] /= piv; nz.push(j); } }
        const nn = nz.length;
        for (let i = 0; i <= m; i++) {
          if (i === l) continue;
          const oi = i * W, f = T[oi + e];
          if (f !== 0) for (let k = 0; k < nn; k++) { const j = nz[k]; T[oi + j] -= f * T[ol + j]; }
        }
        basis[l] = e;
      }
      return 'iterlimit';
    }
    // Aşama 1
    const c1 = new Float64Array(ncol);
    for (let i = 0; i < m; i++) c1[n + m + i] = 1;
    let st = run(c1, ncol);
    if (st !== 'optimal') return { status: st };
    let infeas = 0;
    for (let i = 0; i < m; i++) if (basis[i] >= n + m) infeas += T[i * W + W - 1];
    if (infeas > 1e-7) return { status: 'infeasible' };
    // artificial tabandaysa (değeri 0) çıkar
    for (let i = 0; i < m; i++) if (basis[i] >= n + m) {
      for (let j = 0; j < n + m; j++) if (Math.abs(T[i * W + j]) > 1e-9) {
        const ol = i * W, piv = T[ol + j];
        for (let k = 0; k < W; k++) T[ol + k] /= piv;
        for (let r = 0; r <= m; r++) if (r !== i) { const f = T[r * W + j]; if (f !== 0) for (let k = 0; k < W; k++) T[r * W + k] -= f * T[ol + k]; }
        basis[i] = j; break;
      }
    }
    // Aşama 2 (artificial kolonlar yasak)
    const c2 = new Float64Array(ncol);
    for (let j = 0; j < n; j++) c2[j] = c[j];
    st = run(c2, n + m);
    if (st !== 'optimal') return { status: st };
    let x = new Float64Array(n);
    for (let i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = T[i * W + W - 1];
    // Gerçek sağ tarafla temel çözümü: B y = rhs (kısmi pivotlu Gauss). Uygunsa onu kullan, değilse oynatılmış çözüm kalır.
    const G = new Float64Array(m * (m + 1));
    for (let i = 0; i < m; i++) { for (let k = 0; k < m; k++) G[i * (m + 1) + k] = M0[i * W + basis[k]]; G[i * (m + 1) + m] = M0[i * W + W - 1]; }
    let okSolve = true;
    for (let c0 = 0; c0 < m && okSolve; c0++) {
      let pr = c0; for (let r = c0 + 1; r < m; r++) if (Math.abs(G[r * (m + 1) + c0]) > Math.abs(G[pr * (m + 1) + c0])) pr = r;
      if (Math.abs(G[pr * (m + 1) + c0]) < 1e-12) { okSolve = false; break; }
      if (pr !== c0) for (let k = 0; k <= m; k++) { const t = G[c0 * (m + 1) + k]; G[c0 * (m + 1) + k] = G[pr * (m + 1) + k]; G[pr * (m + 1) + k] = t; }
      for (let r = 0; r < m; r++) if (r !== c0) { const f = G[r * (m + 1) + c0] / G[c0 * (m + 1) + c0]; if (f !== 0) for (let k = c0; k <= m; k++) G[r * (m + 1) + k] -= f * G[c0 * (m + 1) + k]; }
    }
    if (okSolve) {
      const xs = new Float64Array(n); let good = true;
      for (let i = 0; i < m; i++) { const y = G[i * (m + 1) + m] / G[i * (m + 1) + i]; if (y < -1e-7) { good = false; break; } if (basis[i] < n) xs[basis[i]] = Math.max(0, y); }
      if (good) x = xs;
    }
    let obj = 0; for (let j = 0; j < n; j++) obj += c[j] * x[j];
    return { status: 'optimal', x, obj, iters, basis }; // basis: satır başına temel değişken (x | bolluk | yapay)
  }
  const api = { solve };
  g.SFCore = g.SFCore || {}; g.SFCore.lp = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
