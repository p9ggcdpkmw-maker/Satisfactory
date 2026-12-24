// Gömülü ana planın kurulum sırası: güç her Tier'da yetiyor mu, yakıt zinciri zamanında açılıyor mu, geri dönen sıvı ve kendi kendine başlamayan döngü bulunuyor mu?
const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../shared/data/gamedata.js'), F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), LN = require('../shared/core/lines.js'), G = require('../shared/core/guide.js'), A = require('../shared/data/hazir-plan.js');
globalThis.SFReady = A;
const c = F.compute(Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, targets: A.check.targets, depotExtra: A.check.depotExtra, aug: A.aug, sloops: A.sloops, maxFactories: A.autoFac.K }), { site: A.site });
const ch = CH.build(c.plan, { place: true, hub: true, maxFactories: c.state.maxFactories, minerClock: 2.5, nm: i => D.items[i].n, fuel: c.fuel, fuels: c.fuels, aug: c.aug, depotItems: c.state.targets.map(t => t.item), nodes: Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])) });
const fs = ch.factories, pl = ch.grid.plants, S = LN.stages(fs, pl), step = item => fs.flatMap(f => f.steps.filter(s => s.out[0].item === item).map(s => f.letter + s.n)), mk = { targets: Object.fromEntries(c.state.targets.map(t => [t.item, t.rate])) }, R = LN.ramp(fs, S, pl, mk);

test('sıra: yakıt, azot kuyusundan önce kurulmaz; kömür ve suyu, santralinden sonraya kalmaz', () => {
  const well = G.unlockOf(G.bRec('Build_FrackingSmasher_C')).tier; assert.equal(well, 8);
  assert.ok(S.main && S.mainTier >= well); S.fuel.steps.forEach(k => assert.ok(S.tier[k] <= S.mainTier, k)); assert.ok(step('Desc_NitricAcid_C').concat(step(S.main.fuel)).every(k => S.tier[k] >= well));
  const jobs = Object.values(S.byFac).flat(), coal = pl.find(p => p.gen === 'Build_GeneratorCoal_C'), job = jobs.find(j => /^maden:/.test(j.id) && j.tier === LN.plantTier(coal, fs, S.tier)); assert.ok(job && /Coal/.test(job.title) && /Water/.test(job.title));
});
test('makine açılış Tier\'ı: oyun dosyasında adı kaymış Smelter ve Foundry doğru', () => {
  assert.equal(G.unlockOf(G.bRec('Build_SmelterMk1_C')).tier, 0); assert.equal(G.unlockOf(G.bRec('Build_FoundryMk1_C')).tier, 3);
});
test('güç: her Tier\'ın sonunda kurulu güç, elle beslenen ilk Tier\'lar dışında ihtiyaca yeter; hepsi baştan tam kurulsa yetmezdi', () => {
  const t0 = R.have.findIndex(v => v > 0); assert.ok(t0 > 0 && R.need[t0 - 1] < 100); for (let t = t0; t <= 9; t++) assert.ok(R.need[t] <= R.have[t], `Tier ${t}: ${R.need[t]} > ${R.have[t]}`);
  assert.ok(R.full > R.have[R.tier - 1]); assert.ok(R.start && R.start.needMW <= R.have[R.tier - 1] && R.start.plants >= 1);
});
test('kömür santrali sayısı o gün açık olan bandın getirdiği kömür kadar; bant hızlandıkça artar, asıl santralden önce hepsi çalışır', () => {
  const coal = pl.find(p => p.gen === 'Build_GeneratorCoal_C'), t0 = LN.plantTier(coal, fs, S.tier), nodes = fs.flatMap(f => f.miners).filter(m => m.item === coal.fuel).flatMap(m => m.where).length, belt = t => Math.max(...Object.keys(D.machines).filter(k => /^Build_ConveyorBeltMk/.test(k) && G.unlockOf(G.bRec(k)).tier <= t).map(k => D.machines[k].perMin));
  assert.equal(R.fed[t0 - 1], 0); assert.ok(R.fed[t0] > 0 && R.fed[t0] < coal.count); assert.equal(R.fed[R.tier - 1], coal.count);
  for (let t = t0; t < R.tier; t++) { assert.ok(R.fed[t] >= R.fed[t - 1]); assert.ok(R.fed[t] * coal.rate / coal.count <= belt(t) * nodes + 1e-6, 'Tier ' + t); assert.ok(Math.abs(R.have[t] - R.fed[t] * coal.clock * D.machines[coal.gen].gen.mw) < 1e-6); }
});
test('kurulu güç (save) hepsine yetiyorsa azaltılmış ilk kurulum istenmez', () => {
  const q = LN.ramp(fs, S, pl, Object.assign({ installed: 20000 }, mk)); assert.equal(q.tier, 0); assert.deepEqual(q.first, {}); assert.equal(q.start, null); assert.ok(q.need[R.tier - 1] > R.need[R.tier - 1] && q.need.every((v, t) => v <= q.have[t]));
});
test('ilk kurulum: azaltılmış adet ve hız, o güne dek kurulan adımların girdisini ve Depot payını karşılar', () => {
  const on = fs.flatMap(f => f.steps.map(s => ({ s, k: f.letter + s.n }))).filter(x => S.tier[x.k] < R.tier), share = x => { const v = R.first[x.k], s = x.s; return v ? v.n * v.clock / ((s.full + (s.count > s.full ? s.clockLast : 0)) * s.clock) : 0; }, made = {}, use = {};
  assert.ok(on.length > 20); on.forEach(x => { const v = R.first[x.k]; if (v) assert.ok(v.n <= x.s.count && v.clock <= 2.5 + 1e-9, x.k); x.s.out.forEach(o => { made[o.item] = (made[o.item] || 0) + o.rate * share(x); }); x.s.in.forEach(i => { use[i.item] = (use[i.item] || 0) + i.rate * share(x); }); });
  Object.keys(made).forEach(i => assert.ok(made[i] >= Math.min((use[i] || 0) + (mk.targets[i] || 0), on.reduce((a, x) => a + x.s.out.filter(o => o.item === i).reduce((p, o) => p + o.rate, 0), 0)) * (1 - 1e-6) - 1e-6, D.items[i].n));
});
test('geri dönen sıvı: Aluminum Scrap\'in suyu tek bir Alumina Solution girişine döner, taze suyla birlikte tam o girişin ihtiyacı', () => {
  const L = LN.loops(fs, S.tier), w = L.find(x => x.item === 'Desc_Water_C'); assert.ok(w); const f = fs.find(x => x.letter === w.letter), from = f.steps.find(s => s.n === w.from), to = f.steps.find(s => s.n === w.to);
  assert.equal(from.out[0].item, 'Desc_AluminumScrap_C'); assert.equal(to.out[0].item, 'Desc_AluminaSolution_C'); assert.ok(w.fresh >= -1e-6 && Math.abs(w.take + w.fresh - to.water) < 1e-6);
});
test('işlerin akışı: her girdi tam karşılanır, su çıkarıcısı (santraller dahil) çıkardığından fazlasını dağıtmaz', () => {
  const W = 'Desc_Water_C', near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-3 * (1 + Math.abs(b)), `${m}: ${a} / ${b}`);
  fs.forEach(f => { const js = S.byFac[f.letter]; f.steps.forEach(s => [...s.in, ...(s.water > 0 ? [{ item: W, rate: s.water }] : [])].forEach(x => near(js.flatMap(j => j.flow).filter(e => e.b === 's' + s.n && e.item === x.item).reduce((a, e) => a + e.rate, 0), x.rate, f.letter + s.n + ' ' + x.item)));
    f.miners.forEach((m, k) => { const j = js.find(q => q.miners.includes(k)), out = j.flow.filter(e => e.a === 'm' + k).concat(j.outs.filter(o => o.item === m.item && o.n == null)).reduce((a, e) => a + e.rate, 0), sd = f.sends.find(q => q.item === m.item), burn = m.item === W ? pl.filter(p => p.factory === f.letter).reduce((a, p) => a + (p.water || 0), 0) : sd ? sd.burn : 0; if (!sd || !sd.to.length) near(out + burn, m.rate, f.letter + ' ' + m.item); }); });
});
test('kendi kendine başlamayan döngü: Recycled Rubber ve Recycled Plastic; tohum ham maddeden yapılabilir', () => {
  const q = LN.seeds(fs); assert.equal(q.length, 1); assert.deepEqual(q[0].steps.slice().sort(), step('Desc_Rubber_C').concat(step('Desc_Plastic_C')).sort()); assert.ok(q[0].steps.includes(q[0].into) && q[0].recipe);
});
test('hız yazısı 4 ondalık ve yukarı yuvarlanır: yazılan hız hesaplanandan az değildir', () => {
  [0.7422951, 2.5, 1 / 3, 0.010000001].forEach(x => { const v = +G.pct(x).replace(',', '.'); assert.ok(v >= x * 100 - 1e-7 && v - x * 100 < 1.01e-4, x + ' ' + v); }); assert.equal(G.pct(2.5), '250');
});
test('hiçbir adım tarifinin ham dosyadaki açılışından önce listelenmez', () => {
  fs.forEach(f => f.steps.forEach(s => { const t = G.recipeTier(s.id); assert.ok(t < 99 && S.tier[f.letter + s.n] >= t, s.recipe + ' ' + S.tier[f.letter + s.n] + ' < ' + t); }));
});
test('şalter atmadan geçiş: yazılan ilk hızlar, yazılan sayıda asıl santrali besler ve eldeki güce sığar', () => {
  const st = R.start, main = S.main, on = k => { const [l, n] = [k[0], +k.slice(1)], s = fs.find(f => f.letter === l).steps.find(x => x.n === n), v = st.steps[k]; return v ? v.n * v.clock / ((s.full + (s.count > s.full ? s.clockLast : 0)) * s.clock) : 0; };
  assert.ok(Object.keys(st.steps).length > 1 && Object.values(st.steps).every(v => !v || (v.n >= 1 && v.clock >= 0.01 && v.clock <= 2.5 + 1e-9))); assert.ok(st.needMW <= R.have[R.tier - 1]);
  const make = fs.flatMap(f => f.steps.filter(s => s.out[0].item === main.fuel).map(s => s.out[0].rate * on(f.letter + s.n))).reduce((a, b) => a + b, 0); assert.ok(make >= st.plants * main.rate / main.count * (1 - 1e-6), make + ' yakıt, ' + st.plants + ' santral');
  // Küçük santral azsa eksik gücü söyler; o kadarı eklenince zincir çalışır
  const few = pl.map(p => (p.gen === 'Build_GeneratorCoal_C' ? Object.assign({}, p, { count: p.count - 1, rate: p.rate * (1 - 1 / p.count), water: p.water * (1 - 1 / p.count) }) : p)), Q = LN.ramp(fs, LN.stages(fs, few), few, mk); assert.equal(R.startGap, 0); assert.ok(Q.start === null && Q.startGap > 0); assert.ok(LN.ramp(fs, LN.stages(fs, few), few, Object.assign({ installed: Q.startGap + 1 }, mk)).start);
});
test('Depot ve Sink malzemesi: depolanan eşya başına bir Uploader ve sandık, taşan yol için Smart Splitter, Sink sayısı zincirdeki kadar', () => {
  const q = id => (ch.infra.rows.find(r => r.id === id) || { count: 0 }).count, sends = fs.flatMap(f => f.sends), dep = sends.filter(s => s.depot > 1e-6);
  assert.ok(dep.length > 40); assert.equal(q('uploader'), dep.length); assert.equal(q('chest'), dep.length); assert.ok(q('smartSplitter') >= dep.length && q('smartSplitter') <= 2 * sends.length); assert.equal(q('sink'), fs.reduce((a, f) => a + (f.sink ? f.sink.count : 0), 0));
});
test('aynı eşya hem burada yapılıp fazlası Depot\'a gidiyor hem başka fabrikadan geliyorsa: oklar yalnız burada harcanan payı gösterir', () => {
  const it = 'Desc_ModularFrameFused_C', st = (n, i, o) => ({ n, id: 'R' + n, machineId: 'Build_Blender_C', count: 1, powerMW: 1, water: 0, in: i, out: o }), f = { letter: 'A', name: 'A', miners: [], steps: [st(1, [], [{ item: it, name: it, rate: 10 }]), st(2, [{ item: it, name: it, rate: 8 }], [{ item: 'Desc_SpaceElevatorPart_8_C', name: 'x', rate: 1 }])], ins: [{ item: it, name: it, from: 1, letter: 'B', rate: 5 }], sends: [{ item: it, made: 10, own: 3, to: [] }] };
  const fl = LN.split(f).flatMap(l => l.flow).filter(e => e.item === it), of = a => fl.filter(e => (e.a === 's1') === a).reduce((q, e) => q + e.rate, 0); assert.ok(Math.abs(of(true) - 3) < 1e-9 && Math.abs(of(false) - 5) < 1e-9, JSON.stringify(fl));
});
test('yakıtı iki Tier\'da yapılan santral, yakıt yettiğinde kurulur: azı Tier 8\'de gelse de 72 santral Tier 9\'u bekler', () => {
  const fuel = 'Desc_RocketFuel_C', st = (n, rate) => ({ n, in: [], out: [{ item: fuel, rate }] }), facs = [{ letter: 'A', steps: [st(1, 62), st(2, 688)] }], p = rate => ({ gen: 'Build_GeneratorFuel_C', fuel, rate }), tier = { A1: 8, A2: 9 };
  assert.equal(LN.plantTier(p(750), facs, tier), 9); assert.equal(LN.plantTier(p(60), facs, tier), 8);
});
