const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../shared/core/freedom.js'), W = require('../shared/core/world.js'), D = require('../shared/data/gamedata.js');
const id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
const mk = o => Object.assign(F.blank(), { targets: [{ item: id('Computer'), rate: 20 }, { item: id('Heavy Modular Frame'), rate: 10 }] }, o);

test('yer seçimi: taşıma yükü (akış × km) en yüksek kapasiteli bölgeye koymaktan fazla olamaz ve düşer', () => {
  const r = F.compute(mk({})).modules;
  assert.ok(r.load.kmPerMin <= r.load.kmPerMinNaive + 1e-6);
  assert.ok(r.load.kmPerMin < r.load.kmPerMinNaive * 0.9, 'bu planda belirgin kazanç beklenir');
});

test('yer seçimi: bölge modunda her hammadde modülü daire içinde', () => {
  const c = W.centerOf(3, 3), region = { x: c.x, y: c.y, km: 2.5 };
  const r = F.compute(mk({ region })).modules;
  r.modules.filter(m => m.raw.length).forEach(m => assert.ok(m.outsideRegion || W.dist(m.placement, region) <= region.km * 1000 + 1, m.id + ' bölge dışında ve işaretsiz'));
});

test('yer seçimi: kapasite yetmeyen modül uyarılır, yeten bölge varsa o seçilir', () => {
  const r = F.compute(mk({})).modules;
  r.modules.filter(m => m.raw.length).forEach(m => { const cap = W.sites(m.raw[0], { clock: 2.5 }).find(s => s.label === m.placement.cell).capacityPerMin; const need = m.extractors.reduce((s, e) => s + e.rate, 0); assert.equal(!m.shortfall, cap >= need); });
});

test('yer seçimi: bölgede kaynağı olmayan modül yine yerleşir ama bölge dışı uyarısı alır', () => {
  const region = { x: 0, y: 0, km: 0.3 }, r = F.compute(mk({ region })).modules;
  r.modules.forEach(m => assert.ok(m.placement, m.id + ' yerleşimsiz'));
  const out = r.modules.filter(m => m.outsideRegion); assert.ok(out.length > 0);
  out.forEach(m => assert.match(m.placement.why, /bölgede bu kaynak yok/));
});
