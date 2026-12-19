// Üretim akış şeması: plan satırlarından düğüm (kaynak, makine grubu, hedef) ve ok (eşya, /dk) üretir, soldan sağa katmanlar.
// Okun hızı, bir eşyayı üreten düğümlerin payı ile tüketen düğümlerin ihtiyacı çarpılarak bölüştürülür (hesap, ölçüm değil).
(function (g) {
  const EPS = 1e-6;
  // adet dağılımı: tam makineler ve son (kesirli) makinenin saati
  const pc = v => Math.round(v * 1000) / 10 + '';
  const clockTxt = r => { const st = r.stack, c = r.clock || 1; return st.frac > EPS ? (st.full ? st.full + '×%' + pc(c) + ' + ' : '') + '1×%' + pc(Math.max(0.01, st.frac * c)) : st.full + '×%' + pc(c); }; // oyunda saat hızı en az %1
  function build(plan, targets) {
    const nodes = [], byId = {}, add = n => (byId[n.id] || (nodes.push(n), byId[n.id] = n), byId[n.id]);
    const prod = {}, cons = {}, P = (i, n, r) => r > EPS && (prod[i] = prod[i] || []).push({ n, rate: r }), C = (i, n, r) => r > EPS && (cons[i] = cons[i] || []).push({ n, rate: r });
    plan.raw.forEach(o => { const n = add({ id: 'raw:' + o.item, kind: 'raw', title: o.name, sub: o.extractorName + ' ×' + o.stack.machines, rate: o.rate }); P(o.item, n, o.rate); });
    (plan.fromStock || []).forEach(o => { const n = add({ id: 'stock:' + o.item, kind: 'stock', title: o.name, sub: o.sub || 'eldeki stok', rate: o.rate }); P(o.item, n, o.rate); });
    plan.rows.forEach(r => {
      const n = add({ id: 'r:' + r.id, kind: 'rec', title: r.outputs[0].name, sub: r.machineName + ' ×' + r.stack.machines, clockTxt: clockTxt(r), recipe: r.name, alt: r.alt, powerMW: r.powerMW });
      r.outputs.forEach(o => P(o.item, n, o.rate)); r.inputs.forEach(o => C(o.item, n, o.rate));
    });
    (targets || []).forEach(t => C(t.item, add({ id: 'out:' + t.item, kind: 'out', title: t.name || (plan.rows.flatMap(r => r.outputs).find(o => o.item === t.item) || { name: t.item }).name, sub: t.sub || 'hedef ' + t.rate + '/dk' }), t.rate));
    (plan.surplus || []).forEach(s => C(s.item, add({ id: 'sur:' + s.item, kind: 'sur', title: s.name, sub: 'fazla ' + Math.round(s.rate * 100) / 100 + '/dk' }), s.rate));
    const edges = [];
    Object.keys(cons).forEach(i => { const ps = prod[i] || [], tot = ps.reduce((s, p) => s + p.rate, 0); if (!tot) return;
      const name = (plan.rows.flatMap(r => r.outputs.concat(r.inputs)).concat(plan.raw, plan.fromStock || []).find(o => o.item === i) || { name: i }).name;
      cons[i].forEach(c => ps.forEach(p => { if (p.n === c.n) return; const rate = c.rate * p.rate / tot; if (rate > EPS) edges.push({ from: p.n.id, to: c.n.id, item: i, name, rate }); })); });
    // döngü kenarlarını (geri ok) DFS ile bul, katmanı kalan DAG üzerinde en uzun yolla hesapla
    const out = {}; edges.forEach(e => (out[e.from] = out[e.from] || []).push(e)); const st = {};
    const dfs = id => { st[id] = 1; (out[id] || []).forEach(e => { if (st[e.to] === 1) e.back = true; else if (!st[e.to]) dfs(e.to); }); st[id] = 2; };
    nodes.forEach(n => { if (!st[n.id]) dfs(n.id); });
    nodes.forEach(n => (n.col = 0));
    for (let k = 0; k <= nodes.length; k++) { let ch = false; edges.forEach(e => { if (e.back) return; const a = byId[e.from], b = byId[e.to]; if (b.col < a.col + 1) { b.col = a.col + 1; ch = true; } }); if (!ch) break; }
    // hammadde/stok kutusu ilk tüketicisinin hemen soluna taşınır (ihtiyaç duyulan yerin yanında)
    nodes.filter(n => n.kind === 'raw' || n.kind === 'stock').forEach(n => { const c = edges.filter(e => e.from === n.id && !e.back).map(e => byId[e.to].col); if (c.length && Math.min(...c) - 1 > n.col) n.col = Math.min(...c) - 1; });
    // satır sırası: komşu ortalaması (birkaç geçiş)
    const cols = []; nodes.forEach(n => (cols[n.col] = cols[n.col] || []).push(n)); cols.forEach(c => c.forEach((n, i) => (n.row = i)));
    for (let pass = 0; pass < 4; pass++) cols.forEach(c => { c.forEach(n => { const nb = edges.filter(e => e.to === n.id || e.from === n.id).map(e => byId[e.to === n.id ? e.from : e.to].row); n.bary = nb.length ? nb.reduce((a, b) => a + b, 0) / nb.length : n.row; }); c.sort((a, b) => a.bary - b.bary).forEach((n, i) => (n.row = i)); });
    return { nodes, edges, cols: cols.length };
  }
  // Tek hedefe odak: ortak fabrikanın yalnız o hedefe giden payı. Pay = düğümün çıkış akışının hedefe giden oranı (hedeften geriye, geri oklar hariç).
  // Kutu adedi ve ok hızları paylanır; diğer hedeflere giden pay bu görünümde yer almaz. Hesap, ölçüm değil.
  const r1 = v => (Math.round(v * 10) / 10 + '').replace('.', ',');
  function focus(g, item) {
    const t = 'out:' + item; if (!g.nodes.some(n => n.id === t)) return null;
    const up = new Set([t]); for (let ch = true; ch;) { ch = false; g.edges.forEach(e => { if (up.has(e.to) && !up.has(e.from)) { up.add(e.from); ch = true; } }); }
    const share = { [t]: 1 };
    g.nodes.filter(n => up.has(n.id) && n.id !== t).sort((a, b) => b.col - a.col).forEach(n => {
      const oe = g.edges.filter(e => e.from === n.id && !e.back), tot = oe.reduce((s, e) => s + e.rate, 0);
      share[n.id] = tot > EPS ? oe.reduce((s, e) => s + (up.has(e.to) ? e.rate * (share[e.to] || 0) : 0), 0) / tot : 0;
    });
    const keep = n => (share[n.id] || 0) > EPS, nodes = g.nodes.filter(keep).map(n => {
      const s = share[n.id], m = String(n.sub).match(/^(.*) ×(\d+)$/);
      return Object.assign({}, n, { share: s, sub: s < 0.999 && m ? m[1] + ' ×' + m[2] + ' · bu hedefe ' + r1(m[2] * s) : n.sub });
    }), ids = new Set(nodes.map(n => n.id));
    const edges = g.edges.filter(e => ids.has(e.from) && ids.has(e.to)).map(e => Object.assign({}, e, { full: e.rate, rate: e.rate * (share[e.to] || 0) })).filter(e => e.rate > EPS);
    return { nodes, edges, cols: g.cols, share };
  }
  const api = { build, focus };
  g.SFCore = g.SFCore || {}; g.SFCore.diagram = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
