const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../shared/core/planner.js'), S = require('../shared/core/shards.js'), D = require('../shared/data/gamedata.js');
const plan = clock => P.plan({ targets: [{ item: 'Desc_SpaceElevatorPart_11_C', rate: 10 }], node: { purity: 'pure', clock }, explain: false });

test('slug -> shard oranları Docs Constructor tarifleriyle aynı, Constructor 1 sloop yuvalı', () => {
  for (const [id, k] of Object.values(S.SLUG)) { const r = D.recipes.find(x => x.i.some(([i]) => i === id) && x.m === 'Build_ConstructorMk1_C'); assert.equal(r.o[0][0], S.SHARD); assert.equal(r.o[0][1], k); }
  assert.equal(D.machines.Build_ConstructorMk1_C.sloops, 1);
});
test('gereken shard saat hızıyla artar: %100 = 0, %250 madenci başına 3', () => {
  assert.equal(S.need(plan(1)).total, 0);
  const n = S.need(plan(2.5)); assert.ok(n.total > 0 && n.total % 3 === 0 || n.parts.some(p => p.shards > 0));
  assert.ok(n.parts.some(p => /Miner/.test(p.label)));
});
test('slug stoku: sloop shard\'ı ikiye katlar, eksik/yeter doğru', () => {
  const s = { have: 4, slugs: { Desc_Crystal_C: 3, Desc_Crystal_mk2_C: 2, Desc_Crystal_mk3_C: 1 } };
  const c = S.check(27, s); assert.equal(c.slugShards, 3 + 4 + 5); assert.equal(c.slugShardsSloop, 24);
  assert.equal(c.ok, false); assert.equal(c.okSlugs, false); assert.equal(c.okSloop, true);
});
test('oyundaki üst sınır: 104 Somersloop, 2.650 Power Shard (Somersloop ile 5.300)', () => {
  assert.deepEqual(S.CAP, { sloopsMap: 106, sloops: 104, shards: 2650, shardsSloop: 5300 }); // 2.650 ve 5.300 satisfactory.wiki.gg Power Shard sayfasıyla aynı
  assert.equal(S.sloopBudget(300), 104); assert.equal(S.sloopBudget(-5), 0); assert.equal(S.sloopBudget('12.7'), 12); assert.equal(S.sloopBudget('abc'), 0);
});
test('sınır tarifin bütün makinelerine yetmezse yalnız yeten kadarına takılır', () => {
  const row = (id, exact, sloops) => ({ id, machine: 'Build_ConstructorMk1_C', sloops: sloops || 0, stack: { exact, machines: Math.ceil(exact) } });
  const big = row('big', 217.8), small = row('small', 20), on = row('on', 90, 1), pl = { rows: [big, small, on] };
  assert.deepEqual(S.sloopFit(pl, big, 1), { m: 109, need: 109, n: 104, ok: true }); // otomatik takılan 90, kullanıcı seçimine yer açar
  assert.deepEqual(S.sloopFit(pl, big, 1, { on: 1 }), { m: 109, need: 109, n: 14, ok: true }); // kullanıcının taktığı 90 korunur
  assert.deepEqual(S.sloopFit(pl, small, 1), { m: 10, need: 10, n: 10, ok: true }); assert.equal(S.sloopFit(pl, on, 1).need, 90);
  assert.equal(S.sloopFit({ rows: [small, row('full', 104, 1)] }, small, 1, { full: 1 }).ok, false);
});
test('madenci hızı eşya başına verilince shard sayılır (çıkarıcının kendi saati)', () => {
  const o = c => P.plan({ targets: [{ item: 'Desc_IronIngot_C', rate: 6000 }], minerClocks: { Desc_OreIron_C: c }, standardOnly: true, explain: false });
  assert.equal(S.need(o(1)).total, 0); const p = o(2.5), r = p.raw.find(x => x.item === 'Desc_OreIron_C'); assert.equal(r.clock, 2.5); assert.ok(S.need(p).total >= 3 * r.stack.full);
});
test('toplam shard: makine, madenci, santral ve paketleyici birlikte', () => {
  const pl = { rows: [{ clock: 2, stack: { full: 3, frac: 0.5, machines: 4 } }] }, ch = { factories: [{ miners: [{ shards: 7 }, {}], packSteps: [{ count: 2, clock: 1.5 }] }], grid: { plants: [{ count: 10 }] } };
  assert.deepEqual(S.total(pl, ch, 2.5), { machines: 6, miners: 7, plants: 30, pack: 2, total: 45 });
});
