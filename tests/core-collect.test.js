const test = require('node:test'), assert = require('node:assert/strict');
test('toplanabilir katmanı: veri dosyası boşsa uydurma yok; veri varsa hücre hesaplanır', () => {
  const W0 = require('../shared/core/world.js');
  const n = t => W0.collectibles.filter(c => c.type === t).length;
  assert.deepEqual([n('sloop'), n('mercer'), n('slug_blue'), n('slug_yellow'), n('slug_purple'), n('harddrive')], [106, 298, 596, 389, 257, 118]);
  assert.ok(W0.collectibles.every(c => c.cell && /^X\d+Y\d+$/.test(c.cell.label)));
  delete require.cache[require.resolve('../shared/core/world.js')];
  globalThis.SFCollect = { meta: {}, items: [['sloop', 0, 0, 0]] }; // yalnız test düzeneği
  try { const W1 = require('../shared/core/world.js'); assert.equal(W1.collectibles.length, 1); assert.match(W1.collectibles[0].cell.label, /^X\d+Y\d+$/); }
  finally { delete globalThis.SFCollect; delete require.cache[require.resolve('../shared/core/world.js')]; }
});
