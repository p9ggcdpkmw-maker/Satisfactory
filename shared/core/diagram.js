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
  const api = { build };
  g.SFCore = g.SFCore || {}; g.SFCore.diagram = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
