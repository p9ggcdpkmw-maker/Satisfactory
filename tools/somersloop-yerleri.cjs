// Bir planı gerçek motorda ve sayfanın kendi sayımıyla tavlayarak iyileştirir: Somersloop yerleri, makine adetleri, tarif değişimi, atıktan Rubber.
// en-iyi-plan.py tarifleri bulur ama gerçek düğümleri, 1 santralden küçük güç kazançlarını ve kurulum sırasındaki gücü görmez.
//   node tools/somersloop-yerleri.cjs <en-iyi-plan.py çıktısı.json | önceki çıktı.json | hazir> <saniye> <tohum> <çıktı.json>
//   NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <çıktı.json> <güç artırıcı adedi>
// Amaç: sayfada yazan bina sayısı; eşitse az güç ve az atık. Yazılmayan sonuç: Rocket Fuel gelene dek kömür santralleri ihtiyacın %20 fazlasını veremiyorsa, bir döngü elle başlatma istiyorsa, bir milestone malzemesi gömülü plandakinden geç geliyorsa ya da hatlar düz Splitter'la eşit bölününce bir döngü dolmuyorsa.
const fs = require('fs'), R0 = '../shared/', MC = require(R0 + 'core/machine.js'), P = require(R0 + 'core/planner.js'), F = require(R0 + 'core/freedom.js'), CH = require(R0 + 'core/chain.js'), LN = require(R0 + 'core/lines.js'), SH = require(R0 + 'core/shards.js'), PL = require(R0 + 'core/placement.js'), SI = require(R0 + 'core/sites.js'), D = require(R0 + 'data/gamedata.js'), HP = require(R0 + 'data/hazir-plan.js');
const byId = Object.fromEntries(D.recipes.map(r => [r.id, r])), RUBBER = 'Recipe_ResidualRubber_C', LOOP = ['Recipe_Alternate_RecycledRubber_C', 'Recipe_Alternate_Plastic_1_C'], WATER = 'Desc_Water_C', sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const peakOf = id => { const p = byId[id] && MC.recipePower(byId[id]); return p && p.avg > 0 ? p.max / p.avg : 1; }, SINK = D.machines.Build_ResourceSink_C;

/** Aramanın ya da bu aracın çıktısı -> { aug, recipes, sloops, clocks, least } */
function layoutOf(src) {
  if (src.recipes) return { aug: src.aug, recipes: src.recipes, sloops: src.sloops, clocks: src.clocks || {}, least: src.least || {} };
  const rows = src.rows.filter(r => byId[r.id]);
  return { aug: src.aug, recipes: [...new Set(rows.map(r => r.id))].sort(), sloops: Object.fromEntries(rows.filter(r => r.k).map(r => [r.id, rows.some(q => q.id === r.id && !q.k) ? { k: r.k, n: Math.round(r.n) } : r.k])),
    clocks: Object.fromEntries(rows.filter(r => MC.WEIGHT[byId[r.id].m] && r.n > 1 && r.c < r.cap * 0.98).map(r => [r.id, Math.ceil(r.c * 1e4) / 1e4])), least: LOOP.every(id => rows.some(r => r.id === id)) ? { [RUBBER]: 2.5 } : {} };
}
/** Sayfanın hesabı (planner/app.js recalc ile aynı): yer araması, gerçek düğümler, Sink, Pressurizer ve pompa gücü santrallere sığana dek. q: layoutOf çıktısı -> { c, ch, extraMW, total, machines, ... } ya da null */
function page(q) {
  globalThis.SFReady = Object.assign({}, HP, q); const depot = HP.check.targets.map(t => t.item).concat(Object.keys(HP.check.depotExtra));
  const run = (extraMW, site) => { const c = F.compute(Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, maxFactories: 5, targets: HP.check.targets, depotExtra: HP.check.depotExtra, aug: q.aug, sloops: q.sloops, clocks: q.clocks, extraMW }), { least: q.least, site }); return c && c.plan && c.plan.ok && c.fuels.length ? c : null; };
  let c = run(0, HP.site), used = 0, ch = null; if (!c) return null;
  for (let k = 0; k < 4; k++) { ch = chainOf(c, c.plan, { quick: k === 0 }, depot); const mw = ch.infra.peakMW + sum(ch.factories, f => sum(f.packSteps || [], x => x.powerMW) + sum(f.miners, m => m.powerMW || 0) + (f.sink ? f.sink.powerMW : 0)) - sum(c.plan.raw, r => r.powerMW || 0); if (k && mw <= used + 1e-6) break; used = Math.max(mw, 0) * 1.03; c = run(used, c.site); if (!c) return null; }
  ch = chainOf(c, c.plan, {}, depot); const machines = sum(ch.factories, f => sum(f.steps, s => s.count) + sum(f.miners, m => m.count + (m.press || 0)) + (f.sink ? f.sink.count : 0)), plants = sum(c.fuels, f => f.count);
  return { c, ch, depot, extraMW: used, total: machines + plants + c.aug, machines, plants: c.fuels.map(f => f.count).join('+'), peakMW: Math.round(F.peakMW(c.plan) + used), sloops: SH.sloopsUsed(c.plan), waste: Math.round(sum(c.plan.surplus, x => x.rate)), lines: c.plan.rows.length };
}
const chainOf = (c, plan, o, depot) => CH.build(plan, Object.assign({ place: true, hub: true, maxFactories: 5, minerClock: 2.5, nm: i => D.items[i].n, fuel: c.fuel, fuels: c.fuels, aug: c.aug, depotItems: depot, nodes: {} }, o));
/** Kurulum sırası: asıl santralden önceki Tier'larda ihtiyacın %20 fazlasına göre açık (0: yeter), başlatma ya da elle beslenecek döngü yoksa. */
function early(ch) {
  const pl = ch.grid.plants, want = Object.assign({}, HP.check.depotExtra); HP.check.targets.forEach(t => { want[t.item] = (want[t.item] || 0) + t.rate; }); if (!LN.seeds(ch.factories).every(x => x.by)) return 9;
  const r = LN.ramp(ch.factories, LN.stages(ch.factories, pl), pl, { targets: want, peak: x => peakOf(x.id), extra: ch.infra.peakMW || 0, minerClock: 2.5 }); return Math.max(0, ...r.need.map((v, t) => (r.have[t] ? v * 1.2 / r.have[t] - 1 : 0))) + (r.start ? 0 : 1);
}
/** Milestone'ların istediği eşyaların plandan geldiği Tier'lar: { eşya: Tier } */
function arrival(ch) {
  const S = LN.stages(ch.factories, ch.grid.plants), t = {}, need = new Set(D.schematics.filter(m => m.t === 'Milestone').flatMap(m => m.cost.map(c => c[0]))); ch.factories.forEach(f => f.steps.forEach(x => x.out.forEach(o => { if (need.has(o.item)) t[o.item] = Math.min(o.item in t ? t[o.item] : 99, S.tier[f.letter + x.n]); }))); return t;
}
/** Her hat bütün tariflere eşit bölünürse (düz Splitter, Depot dolu) en az çalışan tarifin payı; 1: hepsi tam hıza çıkar, birbirini besleyen tarifler de dolar. Boş fabrikadan başlayan sabit nokta; her tarif hep tam ihtiyacını ister sayılır. */
function evenly(plan, fuels) {
  const M = plan.rows.map(r => ({ i: r.inputs.map(x => [x.item, x.rate]), o: r.outputs, u: 0 })).concat(fuels.filter(f => f.fuel).map(f => ({ i: [[f.fuel, f.rate], [WATER, f.water || 0]].filter(x => x[1] > 0), o: [], u: 0 }))), dug = {}, use = {}; plan.raw.forEach(e => { dug[e.item] = (dug[e.item] || 0) + e.rate; }); (plan.fromStock || []).forEach(h => { dug[h.item] = (dug[h.item] || 0) + h.rate; });
  M.forEach(r => r.i.forEach(([i, q]) => (use[i] = use[i] || []).push({ r, q }))); const U = Object.entries(use).map(([i, a]) => [i, a.sort((x, y) => x.q - y.q)]);
  for (let k = 0, d = 1; k < 1000 && d > 1e-7; k++) { const have = Object.assign({}, dug), top = new Map(); M.forEach(r => { top.set(r, 1); r.o.forEach(x => { have[x.item] = (have[x.item] || 0) + x.rate * r.u; }); });
    U.forEach(([i, a]) => { let left = have[i] || 0; a.forEach((x, n) => { const v = Math.min(x.q, left / (a.length - n)); left -= v; if (v / x.q < top.get(x.r)) top.set(x.r, v / x.q); }); }); d = 0; M.forEach(r => { const u = top.get(r); d = Math.max(d, Math.abs(u - r.u)); r.u = u; }); }
  return Math.min(...M.map(r => r.u));
}
module.exports = { layoutOf, page, early, arrival, evenly }; if (require.main !== module) return;

const [, , SRC, SEC, SEED, OUT] = process.argv; let s = +SEED || 1; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, one = a => a[Math.floor(rnd() * a.length)];
let q = layoutOf(SRC === 'hazir' ? HP : JSON.parse(fs.readFileSync(SRC, 'utf8'))); const aug = q.aug, BUDGET = 104 - (aug ? 10 * aug + 1 : 0), PLANT = 625 * (1 + 0.1 * aug), COAL = (13 * 187.5 + 500 * aug) * (1 + 0.1 * aug), plan = P.plan;
let last = null; P.plan = o => { last = o; return plan(o); }; // tam hesabın son çağrısı: santral yakıtı ve suyu hedeflerin içinde
// Tek LP, yalnız kümedeki tariflerle: tam hesap saniyeler, bu 2 ms sürer. Yakıt hattı o anki santral adedine göre sabittir; güç ihtiyacı yarı tam, yarı kesirli santral sayılır (küçük kazançlar da yol göstersin).
// Çıkarıcılar, fabrikanın yerindeki gerçek düğümlerden sayılır (g.at); suyu her fabrika kendi çıkarır.
let g = null; const settle = r => { const at = {}, home = {}, wet = {}; r.ch.factories.forEach(f => { f.miners.forEach(m => { at[m.item] = f.pos; }); f.steps.forEach(x => { home[x.id] = f.letter; }); wet[f.letter] = 0; }); r.ch.grid.plants.forEach(p => { wet[p.factory] = (wet[p.factory] || 0) + (p.water || 0); });
  g = { r, opts: last, at, home, wet, memo: {}, pos: Object.fromEntries(r.ch.factories.map(f => [f.letter, f.pos])), rest: 0 }; g.rest = r.extraMW - (dig(r.c.plan).mw - sum(r.c.plan.raw, x => x.powerMW || 0)); };
const mined = e => { const rate = Math.ceil(e.rate), key = e.item + rate; if (!g.memo[key]) { const x = Object.assign({}, e, { rate }), a = SI.nodeAlloc(x, { purity: null }, 2.5, PL.pick(x, g.nodes[e.item] = g.nodes[e.item] || PL.usable(e), g.at[e.item] || g.pos.A, 2.5, PL.K).order); g.memo[key] = { n: a.count + a.press, mw: a.power }; } return g.memo[key]; };
const dig = p => { g.nodes = g.nodes || {}; const wet = Object.assign({}, g.wet), W = D.machines.Build_WaterPump_C, r = { n: 0, mw: 0 }, add = x => { r.n += x.n; r.mw += x.mw; }; p.raw.forEach(e => { if (e.item !== WATER) add(mined(e)); });
  p.rows.forEach(x => x.inputs.forEach(i => { if (i.item === WATER) wet[g.home[x.id] || 'A'] += i.rate; })); Object.values(wet).forEach(w => { const n = Math.ceil(w / (W.ex.perMin * 2.5) - 1e-9); if (n) add({ n, mw: n * W.mw * Math.pow(w / n / W.ex.perMin, W.exp) }); }); return r; };
const quick = q => {
  const on = new Set(q.recipes.concat(Object.keys(q.least))), p = plan(Object.assign({}, g.opts, { sloops: q.sloops, least: q.least, clocks: q.clocks, prefer: on, forbid: D.recipes.map(r => r.id).filter(id => !on.has(id)) })); if (!p.ok) return null;
  const used = SH.sloopsUsed(p), x = dig(p), mw = sum(p.rows, r => r.powerMW * peakOf(r.id)) + x.mw + g.rest, heavy = sum(p.rows, r => (MC.WEIGHT[r.machine] || 1) * r.stack.machines), plants = (mw * 1.2 - COAL) / PLANT;
  return { p, used, rows: p.rows, cost: heavy + x.n + (plants + Math.ceil(plants)) / 2 + 0.015 * sum(p.surplus, y => y.rate) + 2 * p.rows.length + 3 * Math.max(0, used - BUDGET) };
};
const base = arrival(page(layoutOf(HP)).ch), slip = ch => { const t = arrival(ch); return sum(Object.keys(base), i => Math.max(0, (i in t ? t[i] : 99) - base[i])); }; // gömülü plana göre toplam gecikme (Tier)
const starve = (p, fuels) => { const v = 1 - evenly(p, fuels); return v < 1e-3 ? 0 : v; };
const late = y => { if (y.late == null) { const ch = chainOf(g.r.c, y.p, { quick: true, posOverride: g.pos }, g.r.depot); y.late = early(ch) + slip(ch) + starve(y.p, g.r.c.fuels); } return y.late; }; // ~14 ms: yalnız kabul edilecek adımda bakılır
const slots = r => D.machines[byId[r.id].m].sloops || 0, copy = q => ({ aug, recipes: q.recipes, sloops: Object.assign({}, q.sloops), clocks: Object.assign({}, q.clocks), least: Object.assign({}, q.least) });
const get = (q, r) => { const v = q.sloops[r.id]; return !v ? [0, 0] : typeof v === 'object' ? [v.k, Math.min(v.n, r.stack.machines)] : [v, r.stack.machines]; }, set = (q, r, k, n) => { if (!k || !n) delete q.sloops[r.id]; else q.sloops[r.id] = n >= r.stack.machines ? k : { k, n }; };
const less = (q, r) => { const [k, n] = get(q, r); if (!k) return false; if (n > 1 && rnd() < 0.6) set(q, r, k, n - 1); else set(q, r, k - 1, n); return true; };
const more = (q, r) => { const m = r.stack.machines, [k, n] = get(q, r); if (!slots(r)) return false; if (!k) set(q, r, 1, m > 1 && rnd() < 0.6 ? 1 + Math.floor(rnd() * m) : m); else if (n < m && rnd() < 0.6) set(q, r, k, n + 1); else if (k < slots(r)) set(q, r, k + 1, n); else return false; return true; };
// Tarif değişimi: eşyanın başka bir tarifi girer, eskisi çıkar; kümede yapanı olmayan girdiye standart tarifi, o yoksa bir alternatifi eklenir.
const RAW = new Set(D.recipes.flatMap(r => r.i.map(x => x[0])).filter(i => !D.recipes.some(r => r.o[0][0] === i && r.m !== 'Build_Converter_C') || i === WATER));
function swap(q, r) {
  const item = byId[r.id].o[0][0], x = one(D.recipes.filter(y => y.id !== r.id && y.o[0][0] === item && D.machines[y.m] && !q.recipes.includes(y.id))); if (!x) return null; const on = new Set(q.recipes); on.delete(r.id); on.add(x.id); delete q.sloops[r.id]; delete q.clocks[r.id];
  for (let k = 0, todo = [x]; todo.length && k < 6; k++) todo = todo.flatMap(y => y.i.map(z => z[0])).filter(i => !RAW.has(i) && ![...on].some(id => byId[id].o.some(o => o[0] === i))).map(i => { const all = D.recipes.filter(y => y.o[0][0] === i && D.machines[y.m] && !/^Build_(Packager|Converter)/.test(y.m)); return all.find(y => !y.alt) || one(all); }).filter(Boolean).map(y => (on.add(y.id), y));
  const [k] = get({ sloops: q.sloops }, r); q.recipes = [...on]; const n = Math.min(D.machines[x.m].sloops || 0, (r.sloops || 0) || k); if (n && rnd() < 0.7) q.sloops[x.id] = n; return q;
}
function move(q0, cur) {
  const q = copy(q0), u = rnd(), a = one(cur.rows), b = one(cur.rows);
  if (u < 0.52) return ((cur.used < BUDGET && rnd() < 0.2) || less(q, a)) && (b === a || more(q, b)) ? q : null; // birinden al, ötekine tak
  if (u < 0.62) return more(q, a) ? q : null;
  if (u < 0.7) return less(q, a) ? q : null;
  if (u < 0.8) { const r = one(cur.rows.filter(x => MC.recipePower(byId[x.id]).max >= 100 || x.stack.machines > 1)), x = r.stack.machines * r.clock, n = r.stack.machines + (rnd() < 0.5 ? 1 : -1); if (n < 1 || x / n > 2.5) return null; q.clocks[r.id] = Math.ceil(x / n * 1e4) / 1e4; return q; } // makine adedi
  if (u < 0.83) { const k = Object.keys(q.clocks); if (!k.length) return null; delete q.clocks[one(k)]; return q; }
  if (u < 0.93) return swap(q, a);
  if (!q.least[RUBBER]) return null; q.least[RUBBER] = Math.max(1, Math.min(7, q.least[RUBBER] + one([-1, -0.5, -0.25, 0.25, 0.5, 1]))); return q; // atıktan yapılan Rubber
}
const better = (a, b) => !b || a.total < b.total || a.total === b.total && a.peakMW / 1000 + a.waste / 50 < b.peakMW / 1000 + b.waste / 50 - 1e-6; // bina eşitse: 50 eşya/dk atık, 1 GW kadar kötü

let best = null; const t0 = Date.now(), T = +SEC * 1000, name = SRC.replace(/.*\//, ''), show = r => JSON.stringify(Object.fromEntries(['total', 'machines', 'plants', 'peakMW', 'extraMW', 'sloops', 'waste', 'lines', 'late'].map(k => [k, typeof r[k] === 'number' ? +r[k].toFixed(3) : r[k]])));
const keep = () => { const r = page(q); if (!r) return null; r.late = early(r.ch) + slip(r.ch) + starve(r.c.plan, r.c.fuels); if (!g) console.log(name, 'başta', show(r)); if (r.sloops <= BUDGET && r.late < 1e-3 && better(r, best)) best = Object.assign(r, { q: copy(q) }); return r; };
for (let k = 0; Date.now() - t0 < T; k++) {
  let r = keep(); if (!r) { if (!best) { console.log('başlangıç çözülemedi'); break; } q = best.q; r = page(q); } settle(r);
  const from = Date.now() - t0, to = Math.min(T, from + Math.max(T / 3, 12e3)); let cur = quick(q), low = cur, lq = q; if (!cur) break; late(cur);
  while (Date.now() - t0 < to) { const heat = (k ? 0.25 : 0.5) * Math.pow(0.04, (Date.now() - t0 - from) / (to - from)), z = move(q, cur), y = z && quick(z); if (y && (y.cost < cur.cost || rnd() < Math.exp((cur.cost - y.cost) / heat)) && late(y) <= Math.max(1e-6, cur.late)) { q = z; cur = y; if (y.used <= BUDGET && (y.late < low.late - 1e-9 && low.late > 1e-6 || y.late <= Math.max(1e-6, low.late) && y.cost < low.cost)) { low = y; lq = z; } } }
  q = Object.assign(copy(lq), { recipes: low.rows.map(x => x.id) });
}
keep(); if (best) { const b = best.q; fs.writeFileSync(OUT, JSON.stringify({ aug, recipes: [...new Set(b.recipes.concat(Object.keys(b.least)))].sort(), sloops: b.sloops, clocks: b.clocks, least: b.least })); console.log(name, 'tohum', SEED, show(best)); } else console.log(name, 'tohum', SEED, 'kurulabilir sonuç yok');
