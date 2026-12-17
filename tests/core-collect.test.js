const test = require('node:test'), assert = require('node:assert/strict');
test('toplanabilir katmanı: veri dosyası boşsa uydurma yok; veri varsa hücre hesaplanır', () => {
  const W0 = require('../shared/core/world.js');
  assert.equal(W0.collectibles.length, 0); assert.equal(globalThis.SFCollect.meta.status, 'unknown');
  delete require.cache[require.resolve('../shared/core/world.js')];
  globalThis.SFCollect = { meta: {}, items: [['sloop', 0, 0, 0]] }; // yalnız test düzeneği
  try { const W1 = require('../shared/core/world.js'); assert.equal(W1.collectibles.length, 1); assert.match(W1.collectibles[0].cell.label, /^X\d+Y\d+$/); }
  finally { delete globalThis.SFCollect; delete require.cache[require.resolve('../shared/core/world.js')]; }
});
