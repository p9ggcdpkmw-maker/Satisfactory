const test = require('node:test'), assert = require('node:assert/strict');
const N = require('../shared/core/nuclear.js'), F = require('../shared/core/freedom.js'), MC = require('../shared/core/machine.js'), D = require('../shared/data/gamedata.js');
const base = () => { const st = F.blank(); st.targets = [{ item: 'Desc_IronPlate_C', rate: 10 }]; return st; };
test('nükleer: Sink modu atığı tamamen tüketir, Plütonyum çubuğu Sink\'e ayrılır', () => {
  const r = N.build(base(), { mode: 'sink', plants: 2 }); assert.ok(r.ok && r.conv);
  assert.ok(Math.abs(r.waste.uranium.made - 2 * 0.2 * 50) < 1e-9); assert.ok(Math.abs(r.waste.uranium.used - r.waste.uranium.made) < 1e-2 * r.waste.uranium.made);
  assert.deepEqual(r.sinkItems, [N.ROD.p]); assert.equal(r.plants.plutonium, 0); assert.equal(r.warnings.length, 0); assert.ok(r.water >= 2 * 240);
});
test('nükleer: Ficsonium modunda Plütonyum Atığı da tüketilir, Sink yok, Ficsonium çubuğu atıksız', () => {
  const r = N.build(base(), { mode: 'ficsonium', plants: 2 }); assert.ok(r.ok && r.conv && r.sinkItems.length === 0);
  assert.ok(Math.abs(r.waste.plutonium.made - r.rods.plutonium * 10) < 1e-9); assert.ok(Math.abs(r.waste.plutonium.used - r.waste.plutonium.made) < 1e-2 * r.waste.plutonium.made);
  assert.ok(Math.abs(r.rods.ficsonium - r.waste.plutonium.made / 2) < 1e-9); assert.equal(r.warnings.length, 0); assert.ok(r.plants.total > 2);
});
test('nükleer: Tier 5 profilinde Tier 9 ürünleri için net uyarı, gizli alternatif yok; kapalı mod hesap yapmaz', () => {
  const st = base(); st.tierProfile = 5; const r = N.build(st, { mode: 'ficsonium', plants: 1 });
  assert.ok(r.ok && r.warnings.some(w => /Nükleer santral Tier 8/.test(w)) && r.warnings.some(w => /Tier 9/.test(w) || /Tier 8/.test(w)));
  const st9 = base(); st9.tierProfile = 9; assert.equal(N.build(st9, { mode: 'ficsonium', plants: 1 }).warnings.length, 0); assert.equal(N.build(base(), { mode: 'off' }).off, true);
});
test('Somersloop santrale takılamaz: yuva 0, boost hata verir (yalnız destekleyen üretim makineleri)', () => {
  for (const [id, m] of Object.entries(D.machines)) if (m.kind === 'generator') { assert.equal(m.sloops || 0, 0, id); assert.throws(() => MC.boost(id, 1), /Somersloop/); }
});
