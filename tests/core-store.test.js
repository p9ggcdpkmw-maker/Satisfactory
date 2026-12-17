const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../shared/core/store.js');
test('kayıt deposu (bellek yedeği): yaz, oku, listele, sil; kopya saklanır', async () => {
  assert.equal(S.backend(), 'bellek'); // Node'da indexedDB yok; gerçek IndexedDB tarayıcı testinde
  const o = { a: { b: 1 } }; await S.put('x', o); o.a.b = 2;
  assert.deepEqual(await S.get('x'), { a: { b: 1 } });
  assert.deepEqual((await S.list()).map(r => r.name), ['x']);
  await S.del('x'); assert.equal(await S.get('x'), null); assert.equal((await S.list()).length, 0);
});
