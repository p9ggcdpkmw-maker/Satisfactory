const test = require('node:test'), assert = require('node:assert');
const D = require('../shared/data/depot.js');
test('açık kademeler şematik adlarından okunur', () => {
  assert.deepStrictEqual(D.fromSchematics([]), { uploadPerMin: 15, stacks: 1 });
  assert.deepStrictEqual(D.fromSchematics(['Research_Alien_CentralUploadBoost_01_C', 'Research_Alien_CentralUploadBoost_02_C',
    'Research_Alien_CentralStackExpansion_01_C', 'Research_Alien_CentralStackExpansion_02_C', 'Research_Alien_CentralStackExpansion_03_C']), { uploadPerMin: 60, stacks: 4 });
});
