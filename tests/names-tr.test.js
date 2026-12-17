const test = require('node:test'), assert = require('node:assert'), N = require('../shared/data/names-tr.js');
test('ad etiketi: en / tr / both, çeviri yoksa İngilizce kalır', () => {
  assert.equal(N.label('Iron Ingot', 'en'), 'Iron Ingot');
  assert.equal(N.label('Iron Ingot', 'tr'), 'Demir Külçesi');
  assert.equal(N.label('Iron Ingot', 'both'), 'Iron Ingot (Demir Külçesi)');
  assert.equal(N.label('Yok Böyle Eşya', 'both'), 'Yok Böyle Eşya');
  assert.equal(N.label('Constructor', 'both'), 'Constructor (Üretici)');
  assert.equal(N.meta.status, 'calculated');
});
