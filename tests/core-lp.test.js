const test = require('node:test'), assert = require('node:assert/strict');
const { solve } = require('../shared/core/lp.js');
test('LP: min x+y, x+2y>=4, 3x+y>=6 -> (1.6,1.2) obj 2.8', () => {
  const r = solve([1, 1], [[1, 2], [3, 1]], [4, 6]);
  assert.equal(r.status, 'optimal'); assert.ok(Math.abs(r.obj - 2.8) < 1e-7);
});
test('LP: sıfır rhs satırları (bozulmuş/dejenere) çözülür', () => {
  const r = solve([1, 0], [[1, -1], [-1, 1]], [0, 0]);
  assert.equal(r.status, 'optimal'); assert.ok(Math.abs(r.obj) < 1e-9);
});
test('LP: olursuz ve sınırsız', () => {
  assert.equal(solve([1], [[1], [-1]], [1, 1]).status, 'infeasible'); // x>=1 ve -x>=1
  assert.equal(solve([-1], [[1]], [1]).status, 'unbounded');
});
