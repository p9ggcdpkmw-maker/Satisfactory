const test = require('node:test'), assert = require('node:assert');
const G = require('../shared/core/guide.js'), F = require('../shared/core/freedom.js'), E = require('../shared/core/endgame.js');
test('yön: ızgara hücresinden', () => {
  assert.equal(G.direction('X6Y5'), 'sağ üst'); assert.equal(G.direction('X6Y0'), 'sağ alt'); assert.equal(G.direction('X0Y3'), 'sol'); assert.equal(G.direction('X3Y2'), 'harita ortası');
});
test('rehber: her modül harf alır, her bağlantı iki uçta cümle olarak görünür', () => {
  const st = F.blank(); st.targets = E.remaining({ fromPhase: 1, horizonMin: 600 }).targets; st.maxFactories = 4;
  const r = F.compute(st), g = G.build(r.modules);
  assert.equal(new Set(g.modules.map(m => m.letter)).size, g.modules.length);
  assert.equal(g.modules.reduce((a, m) => a + m.outs.length, 0), r.modules.links.length);
  assert.equal(g.modules.reduce((a, m) => a + m.ins.length, 0), r.modules.links.length);
  assert.ok(g.modules.every(m => m.where.startsWith('harita üzerinde')));
});
