const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js');
const st0 = () => { const s = F.blank(); s.targets = [{ item: 'Desc_ComputerSuper_C', rate: 12 }]; s.maxFactories = 2; return s; };
test('son makineyi hızlandır: makine sayısı azalır, toplam iş aynı, hız <= %250', () => {
  const a = F.compute(st0()), s = st0(); s.lastOver = true; const b = F.compute(s);
  assert.ok(a.ok && b.ok); assert.ok(b.plan.totals.machines <= a.plan.totals.machines);
  const over = b.plan.rows.filter(r => r.stack.frac > 1); assert.ok(over.length > 0, 'en az bir satır birleşti');
  over.forEach(r => { assert.equal(r.stack.machines, r.stack.full + 1); assert.ok(r.stack.frac * r.clock <= 2.5 + 1e-9); assert.ok(Math.abs(r.stack.full + r.stack.frac - r.exact / r.clock) < 1e-6, 'toplam kapasite korunur'); });
});
test('madenci hızı eşya başına: yalnız o eşyanın madenci hızı yükselir', () => {
  const mk = mc => { const st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; st.minerClocks = mc; return F.compute(st).modules.modules.flatMap(m => m.extractors || []).filter(e => e.nodeList); };
  const a = mk(null), item = a[0].item, b = mk({ [item]: 2.5 }), pick = l => l.find(e => e.item === item), other = l => l.find(e => e.item !== item);
  assert.ok(pick(b).nodeClock >= pick(a).nodeClock && pick(b).nodeClock > 1.2, 'seçilen eşya ' + pick(a).nodeClock + ' -> ' + pick(b).nodeClock);
  if (other(a)) assert.equal(other(b).nodeClock, other(a).nodeClock, 'diğer eşyalar değişmez');
});
test('su çıkarıcı hızı: %250 çıkarıcı sayısını azaltır', () => {
  const cnt = mc => { const st = F.blank(); st.targets = [{ item: 'Desc_Motor_C', rate: 20 }]; st.maxFactories = 3; st.minerClocks = mc; return F.compute(st).modules.modules.flatMap(m => m.extractors || []).filter(e => e.item === 'Desc_Water_C').reduce((a, e) => a + e.stack.machines, 0); };
  const a = cnt(null), b = cnt({ Desc_Water_C: 2.5 }); assert.ok(a > 0 && b < a, a + ' -> ' + b);
});
test('çıkarıcı gücü saat hızıyla üstel artar (%250 aynı çıktı için %100\'den fazla güç)', () => {
  const pw = k => { const st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 30 }]; st.maxFactories = 0; st.minerClocks = k ? { Desc_Water_C: k } : null; return F.compute(st).plan.raw.filter(r => r.item === 'Desc_OreIron_C').reduce((a, r) => a + r.powerMW, 0); };
  const st = F.blank(); st.targets = [{ item: 'Desc_Plastic_C', rate: 1200 }]; st.maxFactories = 0; const w = k => { st.minerClocks = k ? { Desc_Water_C: k } : null; return F.compute(st).plan.raw.find(r => r.item === 'Desc_Water_C'); };
  const a = w(null), b = w(2.5); assert.ok(a && b); assert.ok(b.stack.exact * 1 < a.stack.exact || b.perExtractor > a.perExtractor); assert.ok(b.powerMW > a.powerMW * 1.2, a.powerMW + ' -> ' + b.powerMW);
});
// 'best' amacı: makine hızını sistem seçer (bina + güç en az), port ve Power Shard sınırını aşmaz
const D = require('../shared/data/gamedata.js'), MC = require('../shared/core/machine.js'), P = require('../shared/core/planner.js'), SH = require('../shared/core/shards.js');
const best0 = o => Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, maxFactories: 0 }, o);
test('en iyi makine hızı: hiçbir hız daha ucuz değil, bant ve boru sınırı ile üst sınır aşılmaz', () => {
  const w = P.mixOf({}).p, port = i => (D.items[i].f === 'Solid' ? 1200 : 600);
  D.recipes.filter(r => D.machines[r.m].kind === 'production').forEach(r => { const e = D.machines[r.m].exp || MC.EXP_PROD, n = D.machines[r.m].sloops || 0;
    [0, n].forEach(k => { const cost = c => (MC.WEIGHT[r.m] || 1) / c + w * MC.recipePower(r).max * MC.boost(r.m, k).powerMult * Math.pow(c, e - 1), top = MC.maxClock(r, k, 2.5), c = MC.bestClock(r, k, 2.5, w), u = 60 / r.t, f = MC.boost(r.m, k).outMult;
      assert.ok(c > 0 && c <= 2.5 + 1e-9, r.n); r.i.forEach(([i, a]) => assert.ok(a * u * c <= port(i) + 1e-6, r.n + ' giriş')); r.o.forEach(([i, a]) => assert.ok(a * u * f * c <= port(i) + 1e-6, r.n + ' çıkış'));
      for (let x = 0.1; x <= top; x += 0.1) assert.ok(cost(c) <= cost(x) + 1e-9, `${r.n} k${k}: %${Math.round(x * 100)} daha ucuz`); }); });
});
test('en iyi hız çok güç çeken makinede düşer, sıradan makinede sınırda kalır; kullanıcının verdiği hız değişmez', () => {
  const pasta = D.recipes.find(r => r.id === 'Recipe_SpaceElevatorPart_9_C'), plate = D.recipes.find(r => r.id === 'Recipe_IronPlate_C'), o = { objective: 'best', clock: 2.5 };
  assert.ok(P.clockAt(o, pasta, 0) < 2.5); assert.equal(P.clockAt(o, plate, 0), 2.5); assert.equal(P.clockAt(Object.assign({}, o, { clocks: { [plate.id]: 1.3 } }), plate, 0), 1.3); assert.ok(P.clockAt(Object.assign({}, o, { clock: 1 }), plate, 0) <= 1);
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 200 }], objective: 'best', clock: 2.5, evenClock: true }), q = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 200 }], objective: 'best', clock: 1, evenClock: true });
  assert.ok(p.totals.machines < q.totals.machines); p.rows.forEach(r => assert.ok(r.clock <= 2.5 + 1e-9));
});
test("en iyi planda yakıt: Tier 8'den önce düz Yakıt, sonra Rocket Fuel; kömür santralleri de hızlanır, gücü coalMax santralin %100 hızdaki gücünü geçmez", () => {
  const t = [{ item: 'Desc_ComputerSuper_C', rate: 60 }], fu = (c, g) => c.fuels.find(f => f.gen === g), a = F.compute(best0({ targets: t })), b = F.compute(best0({ targets: t, tierProfile: 7 }));
  assert.ok(a.ok && b.ok); assert.equal(fu(a, 'Build_GeneratorFuel_C').fuel, 'Desc_RocketFuel_C'); assert.equal(fu(a, 'Build_GeneratorFuel_C').clock, 2.5); if (fu(b, 'Build_GeneratorFuel_C')) assert.equal(fu(b, 'Build_GeneratorFuel_C').fuel, 'Desc_LiquidFuel_C');
  const co = fu(a, 'Build_GeneratorCoal_C'); assert.equal(co.clock, 2.5); assert.ok(co.count <= Math.ceil(32 / 2.5)); assert.ok(Math.abs(co.rate - co.count * 15 * 2.5) < 1e-6);
  const mw = a.fuels.reduce((s, f) => s + f.count * D.machines[f.gen].gen.mw * f.clock, 0); assert.ok(mw >= F.peakMW(a.plan) * 1.2 - 1e-6, 'santraller tepe gücü ve %20 payı karşılar');
});
