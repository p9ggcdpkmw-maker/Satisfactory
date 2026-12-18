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
