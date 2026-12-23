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
test('LP: yuvarlama gürültüsü çözülebilir modeli "sınırsız" göstermez (4 satırlık küçültülmüş örnek; elle: x4 = 1670·x1 + 7,7·x3)', () => {
  const c = [0.564, 0.401, 0.846, 0.207, 0.645], A = [[1.87, 0, 0, 0, 0], [0, 708, 0, 0, 0], [0, -4.67, 2280, 0, 0], [-1670, 0, -7.7, 1, 0]], b = [0.303, 144, 0, 0], r = solve(c, A, b);
  assert.equal(r.status, 'optimal');
  const x1 = 0.303 / 1.87, x2 = 144 / 708, x3 = 4.67 * x2 / 2280, x4 = 1670 * x1 + 7.7 * x3; [x1, x2, x3, x4, 0].forEach((v, j) => assert.ok(Math.abs(r.x[j] - v) < 1e-6 * Math.max(1, v), 'x' + (j + 1)));
});
