// Gömülü ana planın kurulum sırası: güç her Tier'da yetiyor mu, yakıt zinciri zamanında açılıyor mu, geri dönen sıvı ve kendi kendine başlamayan döngü bulunuyor mu?
const test = require('node:test'), assert = require('node:assert/strict');
const D = require('../shared/data/gamedata.js'), F = require('../shared/core/freedom.js'), CH = require('../shared/core/chain.js'), LN = require('../shared/core/lines.js'), G = require('../shared/core/guide.js'), A = require('../shared/data/hazir-plan.js');
globalThis.SFReady = A;
const c = F.compute(Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, targets: A.check.targets, depotExtra: A.check.depotExtra, aug: A.aug, sloops: A.sloops, maxFactories: A.autoFac.K }), { site: A.site });
const ch = CH.build(c.plan, { place: true, hub: true, maxFactories: c.state.maxFactories, minerClock: 2.5, nm: i => D.items[i].n, fuel: c.fuel, fuels: c.fuels, aug: c.aug, depotItems: c.state.targets.map(t => t.item), nodes: Object.fromEntries(c.modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])) });
const fs = ch.factories, pl = ch.grid.plants, S = LN.stages(fs, pl), step = item => fs.flatMap(f => f.steps.filter(s => s.out[0].item === item).map(s => f.letter + s.n)), mk = { targets: Object.fromEntries(c.state.targets.map(t => [t.item, t.rate])) }, R = LN.ramp(fs, S, pl, mk);
const tiersOf = f => [...new Set(S.byFac[f.letter].map(j => j.tier))].map(t => S.byFac[f.letter].filter(j => j.tier === t).map(j => j.id));

test('sıra: yakıt, azot kuyusundan önce kurulmaz; kömür ve suyu, santralinden sonraya kalmaz', () => {
  const well = G.unlockOf(G.bRec('Build_FrackingSmasher_C')).tier; assert.equal(well, 8);
  assert.ok(S.main && S.mainTier >= well); S.fuel.steps.forEach(k => assert.ok(S.tier[k] <= S.mainTier, k)); assert.ok(step('Desc_NitricAcid_C').concat(step(S.main.fuel)).every(k => S.tier[k] >= well));
  const jobs = Object.values(S.byFac).flat(), coal = pl.find(p => p.gen === 'Build_GeneratorCoal_C'), job = jobs.find(j => /^maden:/.test(j.id) && j.tier === LN.plantTier(coal, fs, S.tier)), dug = job.miners.map(k => fs.find(f => f.letter === coal.factory).miners[k].item);
  assert.ok(dug.includes('Desc_Coal_C') && dug.includes('Desc_Water_C')); assert.equal(job.plants.length, pl.filter(p => p.gen === coal.gen).length); // kömür, suyu ve kömür santrallerinin hepsi tek iş
});
test('santraller: her biri tek işte ve yakıtını o iş verir; asıl santralden önceki işler yalnız eldeki güçle çalışır', () => {
  const jobs = fs.flatMap(f => S.byFac[f.letter].map((j, k) => ({ f, j, k }))), at = p => jobs.filter(x => x.j.plants.some(q => q.p === p)), made = ({ f, j }) => j.miners.map(k => f.miners[k].item).concat(j.steps.flatMap(s => s.out.map(o => o.item)));
  pl.forEach(p => { assert.equal(at(p).length, 1); if (p.fuel) assert.ok(made(at(p)[0]).includes((p.start || p).fuel), p.fuel); });
  const m = at(S.main)[0], early = jobs.filter(x => x.j.tier === S.mainTier && (x.f === m.f ? x.k <= m.k : made(x).some(i => S.fuel.raws.has(i)))).flatMap(x => x.j.steps.map(s => x.f.letter + s.n)); assert.ok(early.length > S.fuel.steps.size);
  early.forEach(k => assert.ok(R.first[k] !== undefined && (!R.first[k] || S.fuel.steps.has(k) || S.build.has(k)), k)); // kısık hızı yazılı ya da "bekle"
  (D.machines[S.main.gen].cost || []).forEach(([i]) => { const by = step(i); assert.ok(by.length && by.some(k => S.tier[k] < S.mainTier || early.includes(k)), D.items[i].n); }); // yapım malzemesi santralden önce üretilir
});
test('makine açılış Tier\'ı: oyun dosyasında adı kaymış Smelter ve Foundry doğru', () => {
  assert.equal(G.unlockOf(G.bRec('Build_SmelterMk1_C')).tier, 0); assert.equal(G.unlockOf(G.bRec('Build_FoundryMk1_C')).tier, 3);
});
test('güç: her Tier\'ın sonunda kurulu güç, elle beslenen ilk Tier\'lar dışında ihtiyaca yeter; hepsi baştan tam kurulsa yetmezdi', () => {
  const t0 = R.have.findIndex(v => v > 0); assert.ok(t0 > 0 && R.need[t0 - 1] < 100); for (let t = t0; t <= 9; t++) assert.ok(R.need[t] <= R.have[t], `Tier ${t}: ${R.need[t]} > ${R.have[t]}`);
  assert.ok(R.full > R.have[R.tier - 1]); assert.ok(R.start && R.start.needMW * 1.05 <= R.have[R.tier - 1] && R.start.plants >= 1); // %5 pay: listede olmayan küçük bir tüketici şalteri attırmasın
});
test('kömür santrali sayısı o gün açık olan bandın getirdiği kömür kadar; bant hızlandıkça artar, asıl santralden önce hepsi çalışır', () => {
  const coal = LN.early(pl).find(p => p.gen === 'Build_GeneratorCoal_C'), t0 = LN.plantTier(coal, fs, S.tier), nodes = fs.flatMap(f => f.miners).filter(m => m.item === coal.fuel).flatMap(m => m.where).length, belt = t => Math.max(...Object.keys(D.machines).filter(k => /^Build_ConveyorBeltMk/.test(k) && G.unlockOf(G.bRec(k)).tier <= t).map(k => D.machines[k].perMin));
  assert.equal(R.fed[t0 - 1], 0); assert.ok(R.fed[t0] > 0 && R.fed[t0] < coal.count); assert.equal(R.fed[R.tier - 1], coal.count);
  for (let t = t0; t < R.tier; t++) { assert.ok(R.fed[t] >= R.fed[t - 1]); assert.ok(R.fed[t] * coal.rate / coal.count <= belt(t) * nodes + 1e-6, 'Tier ' + t); assert.ok(Math.abs(R.have[t] - R.fed[t] * coal.clock * D.machines[coal.gen].gen.mw) < 1e-6); }
});
test('kurulu güç (save) hepsine yetiyorsa azaltılmış ilk kurulum istenmez', () => {
  const q = LN.ramp(fs, S, pl, Object.assign({ installed: 20000 }, mk)), w = LN.ramp(fs, S, pl, Object.assign({ pump: 8 }, mk)); assert.ok(Math.abs(w.start.needMW - R.start.needMW - 8) < 1e-6); /* pompa ilk çalıştırmada da çeker */ assert.equal(q.tier, 0); assert.deepEqual(q.first, {}); assert.equal(q.start, null); assert.ok(q.need[R.tier - 1] > R.need[R.tier - 1] && q.need.every((v, t) => v <= q.have[t]));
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
  // merged: her Tier'ın işleri tek parçada; akış yine tutmalı
  const merged = Object.fromEntries(fs.map(f => [f.letter, tiersOf(f).map(ids => S.join(f.letter, ids))])); [S.byFac, merged].forEach(J => fs.forEach(f => { const js = J[f.letter]; f.steps.forEach(s => [...s.in, ...(s.water > 0 ? [{ item: W, rate: s.water }] : [])].forEach(x => near(js.flatMap(j => j.flow).filter(e => e.b === 's' + s.n && e.item === x.item).reduce((a, e) => a + e.rate, 0), x.rate, f.letter + s.n + ' ' + x.item)));
    f.miners.forEach((m, k) => { const j = js.find(q => q.miners.includes(k)), out = j.flow.filter(e => e.a === 'm' + k).concat(j.outs.filter(o => o.item === m.item && o.n == null)).reduce((a, e) => a + e.rate, 0), sd = f.sends.find(q => q.item === m.item), burn = m.item === W ? pl.filter(p => p.factory === f.letter).reduce((a, p) => a + (p.water || 0), 0) : sd ? sd.burn : 0; if (!sd || !sd.to.length) near(out + burn, m.rate, f.letter + ' ' + m.item); }); }));
});
test('tek şemada birleşen işler: bütün kutuları içinde, giriş ve çıkış yalnız öbür işlerle; seçilmeyenler aynı kalır', () => {
  const key = x => (typeof x === 'object' ? x.n || 'g' + x.k : 'm' + x), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6 * (1 + Math.abs(b)), m), sum = (a, h) => a.filter(h).reduce((x, y) => x + y.rate, 0);
  fs.forEach(f => { const all = S.byFac[f.letter], first = all.slice(0, 4).map(j => j.id); [...tiersOf(f), first, [all[0].id, all[all.length - 1].id], all.map(j => j.id)].filter(ids => new Set(ids).size > 1).forEach(ids => { const l = S.join(f.letter, ids), js = all.filter(j => ids.includes(j.id));
    ['steps', 'miners', 'plants'].forEach(k => assert.deepEqual(l[k].map(key).sort(), js.flatMap(j => j[k]).map(key).sort(), l.id + ' ' + k)); assert.equal(l.machines, js.reduce((a, j) => a + j.machines, 0));
    [['ins', 'from'], ['outs', 'to']].forEach(([k, at]) => { const out = js.flatMap(j => j[k]).filter(x => !ids.includes(x[at])); assert.ok(l[k].every(x => !x[at] || (!ids.includes(x[at]) && all.some(j => j.id === x[at])))); out.forEach(x => near(sum(l[k], y => y.item === x.item && y[at] === x[at]), sum(out, y => y.item === x.item && y[at] === x[at]), l.id + ' ' + k + ' ' + x.item)); assert.equal(new Set(l[k].map(x => x.item + x[at])).size, new Set(out.map(x => x.item + x[at])).size); }); }); });
  assert.equal(JSON.stringify(LN.stages(fs, pl).byFac), JSON.stringify(S.byFac)); assert.ok(S.join('A', tiersOf(fs[0])[1]).flow.length > 0);
});
test('kendi kendine başlamayan döngü: Recycled Rubber ve Recycled Plastic; tohum ham maddeden yapılabilir', () => {
  const aid = fs.flatMap(f => f.steps.filter(s => s.id === 'Recipe_ResidualRubber_C').map(s => f.letter + s.n)), ring = step('Desc_Rubber_C').concat(step('Desc_Plastic_C')).filter(k => !aid.includes(k)).sort(); assert.equal(aid.length, 1); // atık Polymer Resin'den Rubber yapan makine döngünün dışında
  const q = LN.seeds(fs); assert.equal(q.length, 1); assert.deepEqual(q[0].steps.slice().sort(), ring); assert.equal(q[0].by, aid[0]);
  const bare = LN.seeds(fs.map(f => Object.assign({}, f, { steps: f.steps.filter(s => !aid.includes(f.letter + s.n)) }))); assert.equal(bare.length, 1); assert.equal(bare[0].by, null); assert.deepEqual(bare[0].steps.slice().sort(), ring); assert.ok(ring.includes(bare[0].into) && bare[0].recipe); // o makine olmasa elle konacak yer
  const back = LN.seeds(fs.map(f => Object.assign({}, f, { steps: f.steps.slice().reverse() }))); assert.equal(back.length, 1); assert.equal(back[0].by, aid[0]); // adım sırası sonucu değiştirmez: önce Plastic gelse de Rubber'ı dışarıdan yapan makine döngüyü başlatır
});
test('Compacted Coal yakan kömür santralleri: Rocket Fuel gelene dek Coal yakar, sayısı ve suyu değişmez', () => {
  const cc = pl.filter(p => p.start), coal = pl.filter(p => p.gen === 'Build_GeneratorCoal_C'), one = LN.early(pl).filter(p => p.gen === 'Build_GeneratorCoal_C'), tot = (a, k) => a.reduce((s, p) => s + p[k], 0);
  assert.equal(cc.length, 1); assert.equal(cc[0].fuel, 'Desc_CompactedCoal_C'); assert.equal(one.length, 1); ['count', 'water'].forEach(k => assert.ok(Math.abs(one[0][k] - tot(coal, k)) < 1e-6, k));
  assert.ok(Math.abs(one[0].rate - one[0].count * 37.5) < 1e-6); assert.ok(Math.abs(cc[0].rate - cc[0].count * 2.5 * 75 * 60 / 630) < 1e-3); // 300 ve 630 MJ
  const made = fs.flatMap(f => f.steps).flatMap(s => s.out).filter(o => o.item === cc[0].fuel).reduce((a, o) => a + o.rate, 0); assert.ok(made >= cc[0].rate && made - cc[0].rate < cc[0].rate / cc[0].count); // bir santral daha beslenemez
});
test('iki fabrika da su çekiyorsa her birinin çıkarıcısı bir kez sayılır; santralsiz fabrikanınki ilk su isteyen adımıyla gelir', () => {
  const W = 'Desc_Water_C', wet = fs.filter(f => f.miners.some(m => m.item === W)), dry = fs.map(f => Object.assign({}, f, { miners: f.miners.map(m => (m.item === W ? Object.assign({}, m, { powerMW: 0 }) : m)) })), Q = LN.ramp(dry, S, pl, mk), mw = wet.flatMap(f => f.miners.filter(m => m.item === W)).reduce((a, m) => a + m.powerMW, 0);
  assert.ok(wet.length > 1); wet.filter(f => !pl.some(p => p.factory === f.letter && p.water > 0)).forEach(f => { const j = S.byFac[f.letter].find(q => q.miners.some(k => f.miners[k].item === W)); assert.ok(!/^maden:/.test(j.id)); assert.equal(j.tier, Math.min(...f.steps.filter(s => s.water > 0).map(s => S.tier[f.letter + s.n]))); });
  R.need.forEach((v, t) => assert.ok(v - Q.need[t] <= mw + 1e-6, `Tier ${t}: ${v - Q.need[t]} > ${mw}`)); assert.ok(R.need[9] - Q.need[9] > 0.99 * mw);
  assert.ok(Math.abs(wet.reduce((a, f) => a + R.raw[f.letter + W], 0) - R.raw[W]) < 1e-6); wet.forEach(f => assert.ok(R.raw[f.letter + W] <= f.miners.find(m => m.item === W).rate * (1 + 1e-6), f.letter));
});
test('madenler: hiçbir düğümün bandı ya da borusu %95\'ten dolu değil, aynı saflıktaki düğümler aynı hızda', () => {
  const L = require('../shared/core/logistics.js'), W = require('../shared/core/world.js'), top = i => Math.max(...(D.items[i].f === 'Solid' ? L.belts() : L.pipes()).map(b => b.perMin));
  fs.flatMap(f => f.miners).filter(m => m.where && m.where.length).forEach(m => { const by = {}; m.where.forEach(n => { assert.ok(D.machines[m.extractorId].ex.perMin * W.MULT[n.purity] * n.clock <= 0.95 * top(m.item) + 1e-6, m.item); (by[n.purity] = by[n.purity] || []).push(n.clock); }); Object.values(by).forEach(v => assert.ok(Math.max(...v) - Math.min(...v) < 1e-9, m.item)); });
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
  const less = k => pl.map(p => (p.gen === 'Build_GeneratorCoal_C' && !p.start ? Object.assign({}, p, { count: p.count - k, rate: p.rate * (1 - k / p.count), water: p.water * (1 - k / p.count) }) : p)), run = p => LN.ramp(fs, LN.stages(fs, p), p, mk), few = [1, 2, 3, 4, 5, 6, 7].map(less).find(p => !run(p).start), Q = run(few); assert.equal(R.startGap, 0); assert.ok(Q.start === null && Q.startGap > 0); assert.ok(LN.ramp(fs, LN.stages(fs, few), few, Object.assign({ installed: Q.startGap + 1 }, mk)).start);
});
test('ilk çalıştırma: o günkü kömür madencisi (Mk.2, Mk.5 bant) kömür santralleriyle birlikte yakıt zincirine de yeter, eldeki güç bol olsa da', () => {
  const c = 'Desc_Coal_C', cap = fs.flatMap(f => f.miners).filter(m => m.item === c).flatMap(m => m.where).reduce((a, w) => a + Math.min(780, 300 * { pure: 2, normal: 1, impure: 0.5 }[w.purity]), 0);
  const need = q => q.raw[c] + fs.flatMap(f => f.steps.map(s => { const v = S.tier[f.letter + s.n] >= q.tier && q.start.steps[f.letter + s.n], i = s.in.find(x => x.item === c); return v && i ? i.rate * v.n * v.clock / ((s.full + (s.count > s.full ? s.clockLast : 0)) * s.clock) : 0; })).reduce((a, b) => a + b, 0);
  [R, LN.ramp(fs, S, pl, Object.assign({ installed: 3000 }, mk))].forEach(q => assert.ok(need(q) > q.raw[c] && need(q) <= cap + 1e-6, `${need(q)} / ${cap}`));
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
test('sıra: sıvı çıktı veren adım, o sıvıyı harcayan ilk adımdan önce kurulmaz (Heavy Oil Residue, Blender gelene dek birikip makineyi durdururdu)', () => {
  const lk = { Desc_LiquidFuel_C: 'Recipe_Alternate_DilutedFuel_C', Desc_HeavyOilResidue_C: 'Recipe_Alternate_HeavyOilResidue_C', Desc_Rubber_C: 'Recipe_ResidualRubber_C', Desc_Plastic_C: 'Recipe_Alternate_Plastic_1_C' };
  const p = F.compute(Object.assign(F.blank(), { objective: 'machines', allOpen: true, targets: [{ item: 'Desc_Plastic_C', rate: 60 }], locks: lk, fuelInPlan: false })), h = CH.build(p.plan, { hub: true, nm: i => D.items[i].n }), all = h.factories.flatMap(f => f.steps.map(s => [s.id, f.letter + s.n])), T = LN.stages(h.factories, []).tier, at = id => T[all.find(x => x[0] === id)[1]];
  assert.equal(G.recipeTier(lk.Desc_HeavyOilResidue_C), 5); assert.ok(at(lk.Desc_LiquidFuel_C) >= 7); assert.ok(at(lk.Desc_HeavyOilResidue_C) >= at(lk.Desc_LiquidFuel_C)); assert.ok(at(lk.Desc_Rubber_C) >= at(lk.Desc_HeavyOilResidue_C), 'Polymer Resin de o zaman gelir');
});
test('başlangıç üssü: milestone ya da Uzay Asansörü bir eşyayı planın ürettiği Tier\'dan önce istiyorsa listede; hepsi açıldıysa liste boş', () => {
  const L = LN.late(fs, S.tier), get = n => L.find(x => D.items[x.item].n === n); assert.ok(L.length > 5 && L.every(x => x.tier > x.need));
  assert.equal(get('Rotor').need, 2); assert.equal(get('Smart Plating').need, 2, 'Faz 1, Tier 3\'ten önce teslim edilir'); assert.equal(get('Cable'), undefined, 'planda Tier 1\'den beri var'); assert.equal(get('Ballistic Warp Drive'), undefined, 'son faz bir Tier açmaz');
  assert.deepEqual(LN.late(fs, S.tier, D.schematics.map(m => m.id)), []); assert.equal(LN.late(fs, S.tier, D.schematics.filter(m => m.tier <= 3).map(m => m.id)).some(x => x.need < 4), false);
});
