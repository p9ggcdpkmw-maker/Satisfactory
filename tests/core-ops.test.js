const test = require('node:test'), assert = require('node:assert/strict');
const O = require('../shared/core/ops.js'), F = require('../shared/core/freedom.js'), P = require('../shared/core/planner.js');
const plan = () => P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, explain: false });

test('depot: açık veren eşya boşalma süresi, üst sınırda fazla israf', () => {
  const d = O.depot({ a: 100, b: 10 }, { a: -10, b: 5 }, 20, { b: 50 });
  assert.equal(d.a.emptyAtMin, 10); assert.equal(d.a.end, 0); assert.equal(d.a.shortage, 100);
  assert.equal(d.b.end, 50); assert.equal(d.b.wasted, 60); assert.equal(d.b.fullAtMin, 8);
});
test('elevator: aşama verisi yoksa uydurmaz; varsa teslimat sırayla düşer, ETA hesaplanır', () => {
  assert.equal(O.elevator([], {}).ok, false);
  const r = O.elevator([{ name: 'A', parts: { x: 10 } }, { name: 'B', parts: { x: 10 } }], { x: 15 }, { x: 5 });
  assert.equal(r.phases[0].done, true); assert.equal(r.current, 1); assert.deepEqual(r.phases[1].remaining, { x: 5 }); assert.equal(r.phases[1].etaMin, 1);
  assert.equal(O.elevator([{ name: 'A', parts: { x: 1 } }], {}, {}).phases[0].etaMin, Infinity);
});
test('denetim: tam kurulu Certified, eksik Failed, %90 Warning, plansız tarif Warning', () => {
  const p = plan(), ids = Object.fromEntries(p.rows.map(r => [r.id, r.stack.machines]));
  assert.equal(O.audit(p, ids).verdict, 'Certified');
  const noPlate = Object.assign({}, ids, { [p.rows[0].id]: 0 });
  assert.equal(O.audit(p, noPlate).verdict, 'Failed');
  assert.equal(O.audit(p, Object.assign({}, ids, { Recipe_X: 1 })).verdict, 'Warning');
});
test('senaryo: Somersloop senaryosu makine sayısını düşürür; geçersiz senaryo atlanır', () => {
  const st = { targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, objective: 'machines' };
  const r = O.scenarios(st, { sloop: { sloops: { Build_ConstructorMk1_C: 1 } }, bozuk: { clock: 9 } });
  assert.ok(r.ok);
  const s = r.scenarios.find(x => x.name === 'sloop'); assert.ok(s.ok && s.machines < r.base.machines);
  assert.equal(r.scenarios.find(x => x.name === 'bozuk').ok, false);
});
test('formül izi: Iron Plate satırı makine adedi, güç ve somersloop adımlarını içerir ve sayılar satırla tutar', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, explain: false, sloops: { Build_ConstructorMk1_C: 1 } });
  const row = p.rows.find(r => r.name === 'Iron Plate'), t = O.trace(p, row);
  assert.deepEqual(t.map(x => x.label), ['Tarif', 'Makine başına çıktı', 'Makine adedi (kesirli)', 'Fiziksel yapı', 'Güç']);
  assert.equal(t[1].value, 40); assert.match(t[1].formula, /Somersloop 2/); assert.equal(t[2].value, 1); assert.equal(t[4].value, 16);
});
test('kayıtlı senaryolar: karşılaştırma özet verir, bozuk kayıt atlanır', () => {
  const ok = { targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true }, bad = Object.assign({}, ok, { clock: 9 });
  const r = O.compareSaved({ a: ok, b: bad });
  assert.ok(r[0].ok && r[0].machines > 0); assert.equal(r[1].ok, false);
});
test('senaryo kaydı plan sürümünde korunur (migrate)', () => {
  const st = F.migrate({ schemaVersion: 1, targets: [], scenarios: { x: { targets: [] } } });
  assert.deepEqual(Object.keys(st.scenarios), ['x']); assert.deepEqual(F.blank().scenarios, {});
});

test('tarif önerisi: seçenekler maliyete göre sıralı, öneri = en ucuz, fark yüzdesi tutarlı; tier yalnız rozet', () => {
  const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js'), O = require('../shared/core/ops.js');
  const id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
  const r = O.recommend(F.blank(), id('Iron Plate'), 60);
  assert.ok(r.options.length >= 3 && r.options[0].best && r.bestId === r.options[0].id);
  r.options.forEach((o, i) => { if (i) assert.ok(o.cost >= r.options[i - 1].cost - 1e-9); assert.ok(Math.abs(o.vsBestPct - (o.cost / r.options[0].cost - 1) * 100) < 1e-6); });
  assert.equal(r.options.find(o => /Coated Iron Plate/.test(o.name)).tier, 'S');
  assert.ok(r.options.some(o => !o.alt && o.tier === null), 'standart tarifin rozeti yok');
  const std = O.recommend(Object.assign(F.blank(), { standardOnly: true }), id('Iron Plate'), 60);
  assert.ok(std.options.every(o => !o.alt), 'yalnız standart modunda alternatif listelenmez');
});

test('tarif önerisi: hedef varsa öneri TÜM PLANA göre (planCost en düşük), hedef yoksa tek başına', () => {
  const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js'), O = require('../shared/core/ops.js');
  const id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
  assert.equal(O.recommend(F.blank(), id('Iron Plate'), 60).context, 'alone');
  const st = Object.assign(F.blank(), { targets: [{ item: id('Computer'), rate: 20 }, { item: id('Heavy Modular Frame'), rate: 10 }] });
  const row = F.compute(st).plan.rows.find(r => r.outputs[0].item === id('Iron Plate')), r = O.recommend(st, id('Iron Plate'), row.outputs[0].rate);
  assert.equal(r.context, 'plan');
  assert.ok(r.options.every(o => o.planCost > 0));
  const minPlan = Math.min(...r.options.map(o => o.planCost));
  assert.ok(Math.abs(r.options[0].planCost - minPlan) < 1e-9 && r.options[0].best);
  r.options.forEach(o => assert.ok(Math.abs(o.vsBestPct - (o.planCost / minPlan - 1) * 100) < 1e-6));
  // seçeneğin planCost'u, o kilitle kurulan gerçek planın maliyetiyle aynı
  const W = require('../shared/core/world.js'), wts = W.resourceWeights(null), worst = r.options[r.options.length - 1];
  const c = F.compute(Object.assign({}, st, { locks: { [id('Iron Plate')]: worst.id } }));
  assert.ok(c.ok && Math.abs(c.plan.raw.reduce((x, o) => x + (wts[o.item] == null ? 1 : wts[o.item]) * o.rate, 0) - worst.planCost) < 1e-6);
});
test('suggestUnlocks: kapalı alternatif öner, reddedince kalkar; save yoksa bilinmiyor', () => {
  const F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_ComputerSuper_C', rate: 2 }];
  assert.equal(O.suggestUnlocks(st).ok, false); // unlockedAlt null: save okunmadı, uydurma yok
  st.unlockedAlt = [];
  const r = O.suggestUnlocks(st); assert.ok(r.ok && r.items.length > 0 && r.items[0].savingPct > 0 && r.items[0].schematic);
  st.forbid = [r.items[0].id]; assert.ok(!O.suggestUnlocks(st).items.some(x => x.id === r.items[0].id));
});
test('connections: bağlı olmayan giriş, gelmeyen eşya, yetersiz bant bulunur', () => {
  const port = (connected, from, ext, beltMax) => ({ connected, from, ext, beltMax });
  const ok = (i) => ({ machine: 'Build_ConstructorMk1_C', recipe: 'Recipe_IronPlate_C', clock: 1, boost: 1, net: { item: { in: [port(true, [i], [], 120)], out: [port(true, [], [], 120)] }, fluid: { in: [], out: [] } } });
  const smelt = { machine: 'Build_SmelterMk1_C', recipe: 'Recipe_IngotIron_C', clock: 1, boost: 1, net: { item: { in: [port(true, [], ['MinerMk2'], 120)], out: [port(true, [], [], 120)] }, fluid: { in: [], out: [] } } };
  assert.equal(O.connections([smelt, ok(0)]).certified, 2);
  const bad = ok(0); bad.net.item.in = [port(false, [], [], null)]; assert.match(O.connections([smelt, bad]).findings[0].text, /bağlı değil/);
  const wrong = ok(0); wrong.recipe = 'Recipe_IronRod_C'; wrong.net.item.in = [port(true, [1], [], 120)];
  const f = O.connections([smelt, Object.assign({}, wrong, { recipe: 'Recipe_IronRod_C' }), { machine: 'x', recipe: 'Recipe_IngotCopper_C', clock: 1, boost: 1, net: smelt.net }]); assert.equal(f.machines, 3);
  const slow = ok(0); slow.net.item.in[0].beltMax = 20; assert.ok(O.connections([smelt, slow]).findings.some(x => /bant\/boru 20/.test(x.text)));
});
test('altCompare: iki plan da hesaplanır', () => {
  const O = require('../shared/core/ops.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_Computer_C', rate: 5 }];
  const r = O.altCompare(st); assert.ok(r.ok && r.std.machines > 0 && r.withAlt.machines > 0);
});
test('rescale: tarifler sabit kalır, hız artınca makine ve güç artar, fark yazılır', () => {
  const O = require('../shared/core/ops.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }]; st.fuelGen = 'Build_GeneratorCoal_C';
  const cur = F.compute(st), r = O.rescale(st, cur, { Desc_Motor_C: 75 });
  assert.ok(r.ok && r.diff.powerMW > 0 && Object.values(r.diff.machines).every(v => v >= 0) && Object.keys(r.diff.machines).length > 0);
  assert.deepEqual(r.result.plan.rows.map(x => x.id).sort(), cur.plan.rows.map(x => x.id).sort());
  const same = O.rescale(st, cur, { Desc_Motor_C: 50 }); assert.ok(Math.abs(same.diff.powerMW) < 1e-6); assert.deepEqual(same.diff.machines, {});
});
test('sloopAuto: bütçe aşılmaz, adım makine ya da hammaddeyi azaltır, kullanıcı seçimi korunur', () => {
  const O = require('../shared/core/ops.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }];
  const base = F.compute(st), r = O.sloopAuto(st, 40, { maxSteps: 2 });
  assert.ok(r.ok && r.used <= 40 && r.steps.length > 0 && r.result.plan.totals.rawCost < base.plan.totals.rawCost + 1e-9);
  assert.equal(O.sloopAuto(st, 0).steps.length, 0);
  const id = base.plan.rows.find(x => x.machine === 'Build_ConstructorMk1_C').id, f = O.sloopAuto(st, 40, { maxSteps: 2, fixed: { [id]: 1 } });
  assert.equal(f.sloops[id], 1); assert.ok(!f.steps.some(x => x.id === id));
});

test('sloopAuto: her sayıda değer sırasından kötü değil, sayı arttıkça skor kötüleşmez, kullanıcı seçimi önceliklidir', () => {
  const O = require('../shared/core/ops.js'), SL = require('../shared/core/sloops.js'), F = require('../shared/core/freedom.js'), st = F.blank(); st.targets = [{ item: 'Desc_ModularFrameHeavy_C', rate: 10 }, { item: 'Desc_Motor_C', rate: 50 }];
  const base = F.compute(st).plan, M = SL.model(base); let last = 1;
  for (const b of [1, 2, 4, 7, 10, 20, 40]) { const vo = O.sloopAlloc(base, b, {}), r = SL.best(base, b, {}, [{}, vo]), chk = M.run(r.sloops);
    assert.ok(r.used <= b && Math.abs(chk.s - r.score) < 1e-9 && r.score <= M.run(vo).s + 1e-9 && r.score <= last + 1e-9 && r.score >= M.bound(b) - 1e-9, 'bütçe ' + b); last = r.score; }
  const a = O.sloopAuto(st, 10), t = a.result.plan.totals; assert.ok(a.used <= 10 && t.machines < base.totals.machines && t.rawCost < base.totals.rawCost);
  const seeded = O.sloopAuto(st, 10, { plan: a.result.plan, seed: a.sloops, rounds: 1, kicks: 0, fixed: { [base.rows.filter(r => r.machine === 'Build_ConstructorMk1_C')[0].id]: { k: 1, n: 1 } } }); assert.ok(seeded.steps.length > 0 && seeded.used <= 10, 'kullanıcı seçimi bütçeyi aşırsa otomatik dağıtım boşalmaz, yeniden kurulur');
  const id = a.steps[0].id, cheap = base.rows.filter(r => r.machine === 'Build_ConstructorMk1_C').sort((x, y) => y.stack.machines - x.stack.machines)[0].id, u = O.sloopAuto(st, 10, { fixed: { [cheap]: { k: 1, n: 2 }, [id]: 0 } }).result.plan.rows;
  assert.equal(u.find(r => r.id === cheap).sloopN, 2); assert.equal(u.find(r => r.id === id).sloops, 0); assert.ok(u.reduce((q, r) => q + r.sloops * r.sloopN, 0) <= 10);
});
test('Somersloop araması: hızlı hesap öğrendiği çözümü birebir verir, aynı dağıtım ikinci kez baştan çözülmez', () => {
  const SL = require('../shared/core/sloops.js'), D = require('../shared/data/gamedata.js'), id = n => Object.keys(D.items).find(i => D.items[i].n === n); let seed = 5, learnt = 0; const rnd = n => (seed = (seed * 16807) % 2147483647) % n;
  // Superposition Oscillator'ın Dark Matter Residue artığı tam tüketilmek zorunda: Dark Matter Crystal'ı düz ve Somersloop'lu makineler birlikte yapar
  [{ 'Superposition Oscillator': 2 }, { 'Superposition Oscillator': 2, 'AI Expansion Server': 1 }].forEach(o => { const st = F.blank(); st.targets = Object.entries(o).map(([n, rate]) => ({ item: id(n), rate })); const M = SL.model(F.compute(st).plan), rows = M.rows.filter(r => r.slots);
    for (let i = 0; i < 100; i++) { const sl = {}; rows.forEach(r => { if (!rnd(3)) sl[r.id] = { k: 1 + rnd(r.slots), n: rnd(4) ? 1 + rnd(3) : SL.ALL }; }); const full = M.stat.full, a = M.quick(sl); if (!a || M.stat.full === full) continue;
      const b = M.quick(sl); learnt++; assert.equal(M.stat.full, full + 1); assert.ok(Math.abs(a.M - b.M) < 1e-6 && Math.abs(a.P - b.P) < 1e-3 && a.used === b.used, `makine ${a.M} / ${b.M}, güç ${a.P} / ${b.P}`); } });
  assert.ok(learnt > 3);
});
test('sloopAuto local: plan büyüyüp sınırı aşınca otomatik takılanlar sökülür, sayı olarak verilen başlangıç (bütün makineler) kabul edilir', () => {
  const SH = require('../shared/core/shards.js'), st = Object.assign(F.blank(), { objective: 'best', clock: 2.5, evenClock: true, fuelInPlan: false, targets: [{ item: 'Desc_ComputerSuper_C', rate: 30 }] });
  const all = {}; F.compute(st).plan.rows.forEach(r => { all[r.id] = 1; }); const D = require('../shared/data/gamedata.js'); Object.keys(all).forEach(i => { if (!D.machines[D.recipes.find(r => r.id === i).m].sloops) delete all[i]; });
  const c = F.compute(Object.assign({}, st, { sloops: all })), used = SH.sloopsUsed(c.plan), bud = Math.floor(used / 2); assert.ok(used > 4);
  const a = O.sloopAuto(st, bud, { plan: c.plan, local: true, seed: all }); assert.ok(a.ok && a.used <= bud && a.used > 0, `${used} -> ${a.used} / ${bud}`);
});
