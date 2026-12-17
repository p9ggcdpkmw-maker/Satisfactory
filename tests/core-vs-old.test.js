// Geçiş protokolü adım 6: eski motorla çekirdeğin AYNI sonucu verdiği vakalar regresyon testi olur. Bu eşdeğerliktir, doğruluk kanıtı DEĞİL (docs/faz2/UC-MOTOR-KARSILASTIRMA.md).
const test = require('node:test'), assert = require('node:assert/strict');
const cases = require('./helpers/cases'), { runAutopilot } = require('./helpers/run-engines'), E = require('./helpers/core-equiv');
const near = (a, b, rel) => Math.abs(a - b) <= Math.max(1e-6, rel * Math.max(Math.abs(a), Math.abs(b)));
for (const id of ['iron-rod-2', 'iron-rod-100-std', 'multi-shared-intermediates', 'huge-target']) {
  test(`çekirdek ≡ eski Oto-Pilot (${id}): oran, makine adedi, hammadde ve toplam güç`, () => {
    const c = cases.find(x => x.id === id), a = runAutopilot(c), p = E.corePlan(c); assert.ok(p, 'çekirdek çözemedi');
    const ci = E.coreItems(p);
    assert.deepEqual(Object.keys(ci).sort(), Object.keys(a.items).sort());
    for (const [n, o] of Object.entries(a.items)) { assert.ok(near(o.rate, ci[n].outputs[0].rate, 1e-4), n + ' oran'); assert.ok(near(o.exact, ci[n].exact, 1e-4), n + ' makine'); assert.equal(o.ceil, ci[n].stack.machines, n + ' yapı adedi'); }
    const rawC = Object.fromEntries(p.raw.map(r => [require('../shared/data/gamedata.js').items[r.item].n, r.rate]));
    for (const k of new Set([...Object.keys(a.raw), ...Object.keys(rawC)])) assert.ok(near(a.raw[k] || 0, rawC[k] || 0, 1e-4), 'hammadde ' + k);
    assert.ok(near(a.consumedMW, p.totals.powerMW, 1e-4), `güç ${a.consumedMW} / ${p.totals.powerMW}`);
  });
}
