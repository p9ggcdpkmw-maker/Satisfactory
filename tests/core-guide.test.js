const test = require('node:test'), assert = require('node:assert');
const G = require('../shared/core/guide.js'), F = require('../shared/core/freedom.js'), E = require('../shared/core/endgame.js');
test('yön: ızgara hücresinden', () => {
  assert.equal(G.direction('X6Y5'), 'sağ üst'); assert.equal(G.direction('X6Y0'), 'sağ alt'); assert.equal(G.direction('X0Y3'), 'sol'); assert.equal(G.direction('X3Y2'), 'harita ortası');
});
test('rehber: her modül harf alır, her bağlantı iki uçta cümle olarak görünür', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 4;
  const r = F.compute(st), g = G.build(r.modules);
  assert.equal(new Set(g.modules.map(m => m.letter)).size, g.modules.length);
  assert.equal(g.modules.reduce((a, m) => a + m.outs.length, 0), r.modules.links.length);
  assert.equal(g.modules.reduce((a, m) => a + m.ins.length, 0), r.modules.links.length);
  assert.ok(g.modules.every(m => m.where.startsWith('harita üzerinde')));
});

test('sıra: erken başlanabilen önce, harfler başlangıç Tier\'ına göre artar, merkez sonda', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const g = G.build(F.compute(st).modules), f = g.modules.filter(m => m.kind !== 'Merkez');
  for (let i = 1; i < f.length; i++) assert.ok(f[i - 1].start <= f[i].start);
  assert.equal(g.modules[g.modules.length - 1].letter, 'M');
  assert.ok(f.every(m => m.stages.length && m.start <= m.need));
});

test('enerji takvimi: toplam MW artar, son satır planın MW toplamına eşit, her satırda santral önerisi var', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const r = F.compute(st), g = G.build(r.modules), tot = r.modules.modules.reduce((a, m) => a + m.powerMW, 0);
  for (let i = 1; i < g.power.length; i++) assert.ok(g.power[i].cumMW >= g.power[i - 1].cumMW);
  assert.ok(Math.abs(g.power[g.power.length - 1].cumMW - tot) < 1e-6);
  const bl = G.build(r.modules, undefined, null, 3).modules.flatMap(m => [...m.ins, ...m.outs]).filter(x => x.mode === 'bant'), bl0 = G.build(r.modules, undefined, null, 9).modules.flatMap(m => [...m.ins, ...m.outs]).filter(x => x.mode === 'bant');
  assert.ok(bl0.every(x => !/henüz açık değil/.test(x.text)), 'tüm bantlar açıksa uyarı yok');
  assert.ok(bl.every(x => !/Mk\.6 henüz/.test(x.text) || /açılana dek/.test(x.text)), 'açık olmayan bant için alternatif yazılır');
  const gr = G.build(r.modules, undefined, null, 0, 0.2).power; assert.ok(gr.every((p, i) => Math.abs(p.needMW - g.power[i].cumMW * 1.2) < 1e-6 && p.pick.count >= g.power[i].pick.count), "yedek pay makine toplamının üstüne biner, santral sayısı azalmaz");
  assert.ok(g.power.every(p => p.pick && p.pick.count >= 1));
});

test('program: oyuncunun Tier\'ı arttıkça hazır adım sayısı azalmaz, kapalı adımlar Milestone maliyeti taşır', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 6;
  const r = F.compute(st), ready = t => G.build(r.modules, undefined, null, t).program.filter(p => p.ready).length;
  assert.ok(ready(0) <= ready(3) && ready(3) <= ready(9)); assert.equal(G.build(r.modules, undefined, null, 9).program.every(p => p.ready), true);
  const p = G.build(r.modules, undefined, null, 0).program.find(x => !x.ready);
  assert.ok(p.toUnlock.length && p.toUnlock.every(x => x.cost.length));
  const sv = G.build(r.modules, undefined, ['Schematic_3-1_C'], 0).program; assert.ok(sv.find(x => x.tier === 3).milestones.some(m => m.open));
});

test('milestone hedefleri: yüksek Tier\'dan başlayan oyuncuda daha az malzeme, hepsi üretilebilir eşya', () => {
  const m0 = E.milestones({ playerTier: 0, horizonMin: 600 }), m5 = E.milestones({ playerTier: 5, horizonMin: 600 });
  assert.ok(Object.keys(m0.total).length >= Object.keys(m5.total).length && Object.keys(m5.total).length > 0);
  assert.ok(Object.values(m0.total).reduce((a, b) => a + b, 0) > Object.values(m5.total).reduce((a, b) => a + b, 0));
  assert.equal(E.milestones({ playerTier: 9, horizonMin: 600 }).targets.length, 0);
  const sv = E.milestones({ unlocked: ['Schematic_3-1_C'], playerTier: 0, horizonMin: 600 }); assert.ok(sv.total.Desc_IronPlateReinforced_C <= m0.total.Desc_IronPlateReinforced_C - 150);
});

test('boyutlandırma: BWD hızı en büyük aşama / süre + Depot dolumu; inşaat Tier\'a göre; aşama süresi büyüdükçe hız düşer', () => {
  const r = E.sizing({ stageMin: 120 }), b = r.rows.find(x => x.item === 'Desc_SpaceElevatorPart_11_C');
  assert.equal(b.stage, 'Faz 5'); assert.ok(Math.abs(b.rate - 200 / 120) < 1e-9); assert.equal(b.depotRate, undefined); assert.ok(b.depotCap > 0);
  const np = r.rows.find(x => x.item === 'Desc_SpaceElevatorPart_9_C'); assert.equal(np.q, 1000); // 100 (Faz 4) ve 1000 (Faz 5): en büyük aşama
  const r2 = E.sizing({ stageMin: 240 }); assert.ok(r2.rows.find(x => x.item === 'Desc_SpaceElevatorPart_11_C').rate < b.rate);
  const st = F.blank(); st.targets = r.targets.map(t => ({ item: t.item, rate: t.rate })); st.maxFactories = 0;
  const c = F.compute(st), bc = E.buildCosts(c.plan, 0), bc2 = E.buildCosts(c.plan, 100);
  const sum = o => Object.values(o).reduce((a, t) => a + Object.values(t).reduce((x, y) => x + y, 0), 0);
  assert.ok(sum(bc) > 0 && Math.abs(sum(bc2) - 2 * sum(bc)) < 1e-6);
  assert.ok(sum(E.buildCosts({ rows: [], raw: c.plan.raw }, 0)) > 0, 'çıkarıcıların yapım malzemesi sayılır');
  const have = {}; c.plan.rows.forEach(r => { have[r.machine] = (have[r.machine] || 0) + r.stack.machines; });
  assert.equal(sum(E.buildCosts({ rows: c.plan.rows, raw: [] }, 0, have)), 0, 'kayıtta yeterli makine varsa yapım malzemesi gerekmez'); assert.ok(have[c.plan.rows[0].machine] > 0, 'verilen nesne değişmez');
  const half = {}; Object.entries(have).forEach(([m, n]) => (half[m] = Math.floor(n / 2))); const sh = sum(E.buildCosts(c.plan, 0, half)); assert.ok(sh > 0 && sh < sum(bc));
  const r3 = E.sizing({ stageMin: 120, build: bc }); assert.ok(r3.stages.some(s => s.kind === 'inşaat'));
  const x = Object.keys(bc)[0], it = Object.keys(bc[x])[0], a = E.sizing({ stageMin: 120, buildMin: 600, build: { [x]: { [it]: 6000 } } }).rows.find(q => q.item === it), b2 = E.sizing({ stageMin: 120, buildMin: 1200, build: { [x]: { [it]: 6000 } } }).rows.find(q => q.item === it);
  assert.ok(Math.abs(a.rate - 6000 / 600) < 1e-9 || a.kind !== 'inşaat'); assert.ok(b2.rate <= a.rate);
});

test('Somersloop yalnız en pahalı eşyalara: bütçe aşılmaz, tarif anahtarı çalışır', () => {
  const st = F.blank(); st.targets = [{ item: 'Desc_SpaceElevatorPart_11_C', rate: 2 }]; st.maxFactories = 0;
  const base = F.compute(st).plan, pk = E.sloopPick(base, 30);
  assert.ok(pk.used > 0 && pk.used <= 30, 'bütçe aşılmaz'); assert.equal(pk.rows[0].item, 'Desc_SpaceElevatorPart_11_C', 'en pahalı eşya (Sink puanı) önce');
  assert.ok(pk.rows.every((x, i, a) => i === 0 || a[i - 1].value >= x.value), 'pahalıdan ucuza');
  st.sloops = pk.sloops; const sl = F.compute(st).plan, used = sl.rows.reduce((a, r) => a + (r.sloops || 0) * r.stack.machines, 0);
  assert.ok(used <= 30 && sl.totals.powerMW < base.totals.powerMW && sl.totals.machines < base.totals.machines, 'Somersloop tüketimi ve makine sayısını düşürür');
  assert.equal(E.sloopPick(base, 0).used, 0);
});

test('tarife göre kurulu makine yalnız o tarifin makinelerini düşer; santral hızı sayıyı azaltır', () => {
  const c = F.compute(Object.assign(F.blank(), { targets: [{ item: 'Desc_IronPlate_C', rate: 30 }], maxFactories: 0 })), r0 = c.plan.rows[0];
  const sum = o => Object.values(o).reduce((a, t) => a + Object.values(t).reduce((x, y) => x + y, 0), 0);
  const full = sum(E.buildCosts(c.plan, 0, null, {})), part = sum(E.buildCosts(c.plan, 0, null, { [r0.id]: r0.stack.machines }));
  assert.ok(part < full);
  const mods = c.modules, p1 = G.build(mods, null, null, 9, 0.15, 1).power, p25 = G.build(mods, null, null, 9, 0.15, 2.5).power;
  const a = p1[p1.length - 1].options.find(o => o.mwEach), b = p25[p25.length - 1].options.find(o => o.id === a.id);
  assert.ok(b.count <= a.count && b.shards >= 0 && b.clock === 2.5);
});

test('Hard Drive alternatifinin Tier eşiği girdilerinden türetilir (wiki: Electric Motor Tier 8, Rigor Motor MAM Quartz + Tier 4)', () => {
  const G = require('../shared/core/guide.js'), e = G.altTier('Recipe_Alternate_ElectricMotor_C'), r = G.altTier('Recipe_Alternate_Motor_1_C');
  assert.equal(e.tier, 8); assert.ok(!e.mam); assert.equal(r.tier, 4); assert.ok(r.mam); assert.ok(r.buildTier >= 6, 'Manufacturer Tier 6');
});
test("Tier'ımı önemse: düşük Tier'da alternatifler kısıtlanır, Tier 9'da hepsi", () => {
  const F = require('../shared/core/freedom.js'), mk = pt => { const s = F.blank(); s.targets = [{ item: 'Desc_Motor_C', rate: 10 }]; s.allOpen = false; s.playerTier = pt; return F.compute(s); };
  const lo = mk(2), hi = mk(9);
  assert.ok(lo.ok && hi.ok); assert.ok(lo.plan.rows.filter(r => r.alt).length < hi.plan.rows.filter(r => r.alt).length);
});
test("enerji takvimi: Yakıt Santrali Rocket Fuel açılana dek düz Yakıtla sayılır; kömür santrali de santral hızında; nükleer yalnız planda yakıtı üretiliyorsa", () => {
  const st = Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, maxFactories: 3, targets: [{ item: 'Desc_ComputerSuper_C', rate: 60 }, { item: 'Desc_IronPlate_C', rate: 60 }] });
  const c = F.compute(st), rows = G.build(c.modules, null, null, 9, 0.2, 2.5).power, open = G.altTier('Recipe_RocketFuel_C').buildTier; assert.ok(c.ok && c.plan.rows.some(r => r.outputs.some(o => o.item === 'Desc_RocketFuel_C')));
  const opt = (r, id) => r.options.find(o => o.id === id), D = require('../shared/data/gamedata.js'), per = i => D.genFuel.find(x => x.gen === 'Build_GeneratorFuel_C' && x.fuel === i).perMin; let n = 0;
  rows.forEach(r => { const f = opt(r, 'Build_GeneratorFuel_C'), k = opt(r, 'Build_GeneratorCoal_C'); if (f) { n++; assert.ok(Math.abs(f.fuelPerMin - f.count * 2.5 * per(r.tier < open ? 'Desc_LiquidFuel_C' : 'Desc_RocketFuel_C')) < 1e-6, 'Tier ' + r.tier); assert.equal(f.shards, f.count * 3); } if (k) { assert.equal(k.clock, 2.5); assert.equal(k.shards, k.count * 3); } assert.notEqual(r.pick && r.pick.id, 'Build_GeneratorNuclear_C'); });
  assert.ok(n > 0);
});
test('recipeTier: MAM, sonradan kendiliğinden gelen Milestone ve Hard Drive önkoşulu ham açılış kurallarından', () => {
  // Caterium Ingot MAM'dan Tier 1'de gelir (oyun Tier'ı gelince de verir); Quickwire Stator'ın önkoşul araştırması Tier 4, Heat Exchanger ve Oil-Based Diamonds makinesi ve girdisiyle açılır.
  assert.deepEqual(['Recipe_IngotCaterium_C', 'Recipe_Alternate_Stator_C', 'Recipe_Alternate_HeatSink_1_C', 'Recipe_Alternate_Diamond_OilBased_C'].map(G.recipeTier), [1, 4, 8, 9]);
});
