const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../shared/core/planner.js'), M = require('../shared/core/modules.js'), E = require('../shared/core/endgame.js');
const FE = 'Desc_OreIron_C', CU = 'Desc_OreCopper_C';
const endPlan = () => P.plan({ targets: E.remaining({ fromPhase: 1, horizonMin: 600 }).targets, explain: false });
const outer = r => r.modules.filter(m => m.id !== 'hub');

test('grup: demir + bakır tek modül olur, ham madde taşıması yazılır', () => {
  const plan = endPlan(), r0 = M.split(plan, {}), r1 = M.split(plan, { groups: [[FE, CU]] });
  const g = r1.modules.find(m => m.raw.includes(FE) && m.raw.includes(CU));
  assert.ok(g && g.raw.length === 2 && g.rows.length >= r0.modules.find(m => m.id === FE).rows.length);
  assert.ok(!r1.modules.some(m => m.id === FE || m.id === CU), 'tek hammaddeli modüller kalmaz');
});
test('otomatik birleştirme: fabrika sayısı maxFactories\'i aşmaz, kullanıcı grubu korunur', () => {
  const plan = endPlan(), n0 = outer(M.split(plan, {})).length; assert.ok(n0 >= 5);
  const gr = M.autoGroups(plan, { maxFactories: 3, groups: [[FE, CU]] });
  assert.ok(outer(M.split(plan, { groups: gr })).length <= 3);
  assert.ok(gr.some(x => x.includes(FE) && x.includes(CU)));
  assert.deepEqual(M.autoGroups(plan, { maxFactories: 0, groups: [] }), []);
});
test('ham madde modülü: yalnız çok-hammaddeli tarifte kullanılan hammadde de bağlantı alır', () => {
  const plan = endPlan(), r = M.split(plan, {});
  assert.ok(r.links.some(l => /^Desc_Ore|Desc_Stone|Desc_Coal/.test(l.item) && l.to === 'hub'));
});
