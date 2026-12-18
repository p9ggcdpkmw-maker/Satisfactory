const test = require('node:test'), assert = require('node:assert');
const P = require('../shared/core/planner.js'), S = require('../shared/core/sites.js'), E = require('../shared/core/endgame.js');
const plan = P.plan({ targets: E.remaining({ fromPhase: 1, horizonMin: 600 }).targets, explain: false });

test('haritadan yerleşim: en çok K fabrika, her makine bir kez, merkez ve bağlantılar var', () => {
  const r = S.layout(plan, { maxFactories: 4 });
  assert.ok(r.modules.filter(m => m.id.startsWith('site:') && m.rows.length).length <= 4);
  assert.equal(r.modules.reduce((a, m) => a + m.machines, 0), plan.totals.machines);
  assert.ok(r.modules.some(m => m.id === 'hub') && r.links.length > 0);
  const ids = r.modules.flatMap(m => m.rows.map(x => x.id));
  assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, plan.rows.length);
});
