const test = require('node:test'), assert = require('node:assert/strict'), M = require('../shared/core/depotmode.js');
test('yükleyici sayısı = ceil(hız / yükleme hızı), sıvı yüklenmez, dolma süresi stoktan', () => {
  const r = M.plan({ Desc_IronPlate_C: 500, Desc_Water_C: 300 }, { uploadPerMin: 240, stacks: 5 }, { Desc_IronPlate_C: 1000 });
  const p = r.rows.find(x => x.item === 'Desc_IronPlate_C'); assert.equal(p.uploaders, 3); // 500/240 -> 3
  assert.equal(p.capacity, M.stackOf('Desc_IronPlate_C') * 5); assert.ok(Math.abs(p.fullInMin - (p.capacity - 1000) / 500) < 1e-9);
  assert.ok(!r.rows.some(x => x.item === 'Desc_Water_C') && r.warnings.some(w => w.type === 'sivi'));
  assert.equal(M.plan({ Desc_IronPlate_C: 240 }, { uploadPerMin: 240, stacks: 5 }).uploaders, 1); // tam sınır: 1 yükleyici
});
