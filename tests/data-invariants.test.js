// Veri düzeyi karakterizasyon: ortak tarif verisi ve iki motorun sabitleri.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadAutopilot } = require('./helpers/load-autopilot');
const { loadCockpit } = require('./helpers/load-cockpit');

const ap = loadAutopilot();
const { ck } = loadCockpit();
const R = ap.SHARED_RECIPES;

test('ortak tarif sayısı (bugünkü): 203 tarif, 113 tanesi Oto-Pilot, 203 tanesi Kokpit', () => {
  assert.equal(R.length, 203);
  assert.equal(R.filter(r => r.ap).length, 113);
  assert.equal(R.filter(r => r.ck).length, 203);
});

test('her tarifte çıktı > 0, güç sayı (negatif güç yalnızca reaktör tarifleri), girdiler sayı', () => {
  for (const r of R) {
    assert.ok(r.out > 0, `${r.item}: out`);
    assert.ok(Number.isFinite(r.power), `${r.item}: power`);
    if (r.power < 0) assert.equal(r.machine, 'Nuclear Power Plant', `${r.item}: negatif güç`);
    for (const [k, v] of Object.entries(r.inputs)) assert.ok(Number.isFinite(v) && v > 0, `${r.item} girdi ${k}`);
  }
});

test('Kokpit tarif kimlikleri tekil', () => {
  const ids = R.map(r => r.ck.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('Oto-Pilot: ürün başına tarif kimlikleri tekil', () => {
  for (const [item, e] of Object.entries(ap.RECIPES_MULTI)) {
    const ids = e.recipes.map(r => r.id);
    assert.equal(new Set(ids).size, ids.length, item);
  }
});

test('Oto-Pilot META/STD bayrakları elle yazılmış: 74 META, 74 STD (hesaplanmıyor)', () => {
  assert.equal(R.filter(r => r.ap && r.ap.isMeta).length, 74);
  assert.equal(R.filter(r => r.ap && r.ap.isStd).length, 74);
});

test('güç üssü iki motorda da 1.321928 (kod okunarak; oyun değeri doğrulanmadı)', () => {
  const fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, '../autopilot/js/06-uretim-motoru.js'), 'utf8')
    + fs.readFileSync(require('path').join(__dirname, '../cockpit/js/app.js'), 'utf8');
  assert.equal((src.match(/1\.321928/g) || []).length, 4); // Oto-Pilot 2, Kokpit 2
});

test('Oto-Pilot hammadde çıkarıcıları: Miner Mk.3 hızı 480, Oil 240, Water 120, Nitrogen 600 (bugünkü; doğrulanmadı)', () => {
  const e = ap.RAW_EXTRACTORS;
  assert.equal(e['Iron Ore'].rate, 480);
  assert.equal(e['Crude Oil'].rate, 240);
  assert.equal(e['Water'].rate, 120);
  assert.equal(e['Nitrogen Gas'].rate, 600);
});

test('Kokpit hammadde seti, Oto-Pilot RAW_EXTRACTORS ile aynı kümeyi mi kullanıyor', () => {
  const apRaw = Object.keys(ap.RAW_EXTRACTORS).sort();
  const ckRaw = Object.entries(ck.ITEMS).filter(([, v]) => v.raw).map(([k]) => k).sort();
  assert.deepEqual(ckRaw, apRaw);
});

test('şablon sayısı iki motorda 28', () => {
  assert.equal(ap.FACTORY_TEMPLATES_28.length, 28);
  assert.equal(ck.TEMPLATES.length, 28);
});
