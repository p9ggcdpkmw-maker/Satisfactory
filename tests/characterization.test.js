// Karakterizasyon: eski motorların BUGÜNKÜ çıktısı altın kayıtla aynı mı?
// Bu testler "doğru" demez, "değişmedi" der. Motor veya veri değişirse kırılır; fark raporlanır, sessizce üzerine yazılmaz.
const test = require('node:test');
const assert = require('node:assert/strict');
const cases = require('./helpers/cases');
const { runAutopilot, runCockpit } = require('./helpers/run-engines');
const goldAp = require('./golden/autopilot.json');
const goldCk = require('./golden/cockpit.json');

for (const c of cases) {
  test(`Oto-Pilot [${c.id}] altın kayıtla aynı (eski motor çıktısı, doğrulanmadı)`, () => {
    assert.deepEqual(runAutopilot(c), goldAp.cases[c.id]);
  });
  test(`Kokpit [${c.id}] altın kayıtla aynı (ekranda görünen değerler, doğrulanmadı)`, () => {
    assert.deepEqual(runCockpit(c), goldCk.cases[c.id]);
  });
}

test('altın kayıtlar doğrulanmış olarak işaretli değil', () => {
  assert.equal(goldAp.meta.verified, false);
  assert.equal(goldCk.meta.verified, false);
});
