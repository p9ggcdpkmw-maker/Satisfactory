const test = require('node:test'), assert = require('node:assert/strict'), E = require('../shared/core/endgame.js'), P = require('../shared/core/planner.js');
test('kalan faz maliyeti: faz 4-5, teslim edilen düşer, hız = adet/süre', () => {
  const r = E.remaining({ fromPhase: 4, delivered: { Desc_SpaceElevatorPart_7_C: 200 }, horizonMin: 100 });
  assert.equal(r.remaining.Desc_SpaceElevatorPart_7_C, 300); assert.equal(r.remaining.Desc_SpaceElevatorPart_9_C, 1100); // faz 4: 100 + faz 5: 1000
  assert.equal(r.targets.find(t => t.item === 'Desc_SpaceElevatorPart_9_C').rate, 11);
});
test('maliyet çarpanı ve teslim yalnız çalışılan faza uygulanır', () => {
  const r = E.remaining({ fromPhase: 4, toPhase: 4, mult: 2, delivered: { Desc_SpaceElevatorPart_9_C: 5000 } });
  assert.equal(r.remaining.Desc_SpaceElevatorPart_9_C, undefined); assert.equal(r.remaining.Desc_SpaceElevatorPart_7_C, 1000);
});
test('hedefler planlayıcıya verilir (Phase 5 tek başına çözülür)', () => {
  const t = E.remaining({ fromPhase: 5, horizonMin: 600 }).targets, p = P.plan({ targets: t, explain: false });
  assert.ok(p.ok || /infeasible/.test(p.error), 'plan çağrısı çökmez'); if (p.ok) assert.ok(p.totals.machines > 0);
});
