const test = require('node:test'), assert = require('node:assert');
const SE = require('../shared/data/space-elevator.js');
test('Faz 4 oyun ekranıyla aynı, çarpan uygulanır', () => {
  assert.deepStrictEqual(SE.cost(4), { Desc_SpaceElevatorPart_7_C: 500, Desc_SpaceElevatorPart_6_C: 500, Desc_SpaceElevatorPart_8_C: 250, Desc_SpaceElevatorPart_9_C: 100 });
  assert.strictEqual(SE.cost(1, 2).Desc_SpaceElevatorPart_1_C, 100);
});
test('her kalem bilinen bir parça', () => {
  for (const p of SE.PHASES) for (const k of Object.keys(p.cost)) assert.ok(SE.PART[k], k);
});
