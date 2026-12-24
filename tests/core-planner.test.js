const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../shared/core/planner.js');
const M = require('../shared/core/machine.js');
const D = require('../shared/data/gamedata.js');
const ID = n => require('../shared/data/gamedata.js').recipes.length && n;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
const rawOf = (p, id) => (p.raw.find(r => r.item === id) || { rate: 0 }).rate;

test('Iron Plate 20/dk, yalnız standart: 30 cevher, 1 Smelter, 1 Constructor, güç elle hesapla uyuşur', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 20 }], standardOnly: true, explain: false });
  assert.ok(p.ok);
  near(rawOf(p, 'Desc_OreIron_C'), 30);
  assert.deepEqual(p.rows.map(r => r.name).sort(), ['Iron Ingot', 'Iron Plate']);
  p.rows.forEach(r => near(r.exact, 1));
  const miners = 30 / 480; // saf düğüm, Mk.3, %100
  near(p.raw[0].stack.exact, miners);
  near(p.totals.powerMW, 4 + 4 + M.stackPower(miners, 45, 1.321929), 1e-4);
});
test('amaç raw: Iron Ingot 65/dk saf demir külçesi seçer (35 cevher), standarda göre daha az hammadde', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronIngot_C', rate: 65 }] });
  assert.ok(p.ok);
  near(rawOf(p, 'Desc_OreIron_C'), 35, 1e-4);
  assert.ok(p.rows.some(r => r.name === 'Alternate: Pure Iron Ingot'));
  assert.ok(p.vsStandardPct > 40 && p.vsStandardPct < 50, 'standarda göre ' + p.vsStandardPct); // (65-36)/65 = %44,6
  assert.ok(p.rows.find(r => r.alt).savingPct > 0, 'gerekçe yüzdesi');
});
test('standart tarif kilidi verimsiz seçim uyarısı verir, plan yine çözülür (özgürlük)', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronIngot_C', rate: 65 }], locks: { Desc_IronIngot_C: 'Recipe_IngotIron_C' } });
  assert.ok(p.ok); near(rawOf(p, 'Desc_OreIron_C'), 65, 1e-4);
  const w = p.warnings.find(x => x.type === 'verimsiz-secim'); assert.ok(w && w.pct > 50);
});
test('açılmamış alternatifler (unlockedAlt=[]) kullanılmaz', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronIngot_C', rate: 65 }], unlockedAlt: [], explain: false });
  near(rawOf(p, 'Desc_OreIron_C'), 65, 1e-4); assert.ok(p.rows.every(r => !r.alt));
});
test('yan ürün: Plastic hedefinde ağır petrol kalıntısı artmaz (Sink sıvı almaz), Sink\'e gidebilen katıya çevrilir; çevirecek tarif yoksa sıvı fazlası uyarıyla kalır', () => {
  const o = { targets: [{ item: 'Desc_Plastic_C', rate: 20 }], standardOnly: true }, D = require('../shared/data/gamedata.js'), p = P.plan(o);
  assert.ok(p.surplus.length > 0 && p.surplus.every(s => D.items[s.item].f === 'Solid' && D.items[s.item].s > 0)); assert.ok(p.warnings.some(w => w.type === 'yan-urun'));
  const q = P.plan({ ...o, forbid: D.recipes.filter(r => r.i.some(([i]) => i === 'Desc_HeavyOilResidue_C')).map(r => r.id) });
  assert.ok(q.ok && q.surplus.some(s => s.item === 'Desc_HeavyOilResidue_C') && q.warnings.some(w => w.type === 'yan-urun' && w.item === 'Desc_HeavyOilResidue_C'));
});
test('kütle dengesi: her hedef istenen hızda üretilir', () => {
  const t = [{ item: 'Desc_Computer_C', rate: 5 }, { item: 'Desc_Motor_C', rate: 3 }];
  const p = P.plan({ targets: t, explain: false });
  assert.ok(p.ok);
  for (const x of t) {
    let net = 0; p.rows.forEach(r => { r.outputs.forEach(o => o.item === x.item && (net += o.rate)); r.inputs.forEach(o => o.item === x.item && (net -= o.rate)); });
    assert.ok(net >= x.rate - 1e-6, x.item + ' ' + net);
  }
});
test('amaç değişince plan değişebilir ve her amaç çözülür', () => {
  for (const objective of ['raw', 'power', 'machines']) {
    const p = P.plan({ targets: [{ item: 'Desc_ModularFrameHeavy_C', rate: 2 }], objective, explain: false });
    assert.ok(p.ok, objective); assert.ok(p.totals.powerMW > 0);
  }
});
test('güç çarpanı güce doğrusal yansır', () => {
  const a = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 20 }], standardOnly: true, explain: false });
  const b = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 20 }], standardOnly: true, powerMult: 2, explain: false });
  near(b.totals.powerMW, 2 * a.totals.powerMW, 1e-6);
});
test('"bende zaten var" talebi düşürür', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 20 }], have: { Desc_IronIngot_C: 30 }, standardOnly: true, explain: false });
  near(rawOf(p, 'Desc_OreIron_C'), 0);
});
test('bilinmeyen eşya ve olmayan hız hata verir', () => {
  assert.throws(() => P.plan({ targets: [{ item: 'x', rate: 1 }] }));
  assert.throws(() => P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 0 }] }));
});
test('performans: Supercomputer 2/dk gerekçesiz < 2 sn', () => {
  const t = Date.now(); const p = P.plan({ targets: [{ item: 'Desc_ComputerSuper_C', rate: 2 }], explain: false });
  assert.ok(p.ok); assert.ok(Date.now() - t < 2000, (Date.now() - t) + ' ms');
});

test('makine saat hızı: %250 saatte adet 2,5 kat az, güç ∝ saat^1.3219; tek makine tam doluyken eşit', () => {
  const t = [{ item: 'Desc_IronPlate_C', rate: 20 }];
  const a = P.plan({ targets: t, standardOnly: true, explain: false }), b = P.plan({ targets: t, standardOnly: true, clock: 2.5, explain: false });
  const ra = a.rows.find(r => r.name === 'Iron Plate'), rb = b.rows.find(r => r.name === 'Iron Plate');
  near(rb.stack.exact, ra.stack.exact / 2.5); // 0.4 makine
  near(rb.powerMW, ra.powerMW, 1e-9); // 0.4 makine x %250 = bir makine %100 eşdeğeri; kısmi makine %100'de
  const c = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 80 }], standardOnly: true, clock: 2.5, explain: false });
  const rc = c.rows.find(r => r.name === 'Iron Plate'); near(rc.stack.exact, 4 / 2.5); // 1,6 makine: 1 tam %250 + 0,6 makine
  near(rc.powerMW, 4 * Math.pow(2.5, 1.321929) + 4 * Math.pow(0.6 * 2.5, 1.321929), 1e-4);
  assert.throws(() => P.plan({ targets: t, clock: 3 }));
});
test('Somersloop ve Power Shard: Constructor 1 yuva ×2 çıktı ×4 güç; Assembler 1/2 yuva ×1,5; %250 saat 3 shard', () => {
  assert.deepEqual(M.boost('Build_ConstructorMk1_C', 1), { outMult: 2, powerMult: 4, shards: 0 });
  near(M.boost('Build_AssemblerMk1_C', 1).outMult, 1.5);
  assert.equal(M.boost('Build_AssemblerMk1_C', 0, 2.5).shards, 3);
  assert.equal(M.boost('Build_AssemblerMk1_C', 0, 1.5).shards, 1);
  assert.throws(() => M.boost('Build_ConstructorMk1_C', 2));
});
test('Somersloop: Constructor 1 yuva doluyken Iron Plate 40/dk için tek makine, 30 cevher (girdi aynı), güç ×4', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, explain: false, sloops: { Build_ConstructorMk1_C: 1 } });
  assert.ok(p.ok);
  const pl = p.rows.find(r => r.name === 'Iron Plate');
  near(pl.exact, 1); near(pl.inputs[0].rate, 30); // 30 külçe -> 40 plaka (girdi aynı)
  near(pl.powerMW, 4 * 4);
});
test('Somersloop yok: aynı hedef 2 makine', () => {
  const p = P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, explain: false });
  near(p.rows.find(r => r.name === 'Iron Plate').exact, 2);
});
// Regresyon: çok sıfır sağ taraflı (bozulmuş) LP'ler eskiden 'iterlimit' ile çözülemiyordu (sitenin varsayılan oyun sonu hedefleri dahil).
const balanceOk = p => {
  const D = require('../shared/data/gamedata.js'), net = {};
  p.rows.forEach(r => { r.outputs.forEach(o => (net[o.item] = (net[o.item] || 0) + o.rate)); r.inputs.forEach(o => (net[o.item] = (net[o.item] || 0) - o.rate)); });
  p.raw.concat(p.fromStock).forEach(o => (net[o.item] = (net[o.item] || 0) + o.rate));
  const want = {}; p.opts.targets.forEach(t => (want[t.item] = (want[t.item] || 0) + t.rate));
  return Object.keys(net).every(i => net[i] - (want[i] || 0) >= -1e-4) && p.opts.targets.every(t => net[t.item] >= t.rate - 1e-4);
};
test('4 oyun sonu ürünü 2/dk: standart ve tüm tariflerle çözülür, kütle dengesi tutar', () => {
  const D = require('../shared/data/gamedata.js'), id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0];
  const targets = ['Ballistic Warp Drive', 'AI Expansion Server', 'Biochemical Sculptor', 'Nuclear Pasta'].map(n => ({ item: id(n), rate: 2 }));
  for (const standardOnly of [true, false]) { const p = P.plan({ targets, standardOnly, explain: false }); assert.ok(p.ok, p.error); assert.ok(balanceOk(p), 'kütle dengesi ' + standardOnly); }
  for (const n of ['AI Expansion Server', 'Nuclear Pasta']) { const p = P.plan({ targets: [{ item: id(n), rate: 2 }], explain: false }); assert.ok(p.ok, n + ': ' + p.error); assert.ok(balanceOk(p)); }
});
test('alternatif eşiği: kazancı %10 altı alternatif kullanılmaz, eşik 0 ise kullanılır', () => {
  const t = [{ item: 'Desc_Motor_C', rate: 50 }], a = P.plan({ targets: t, explain: false }), b = P.plan({ targets: t, explain: false, altMinGain: 0 });
  assert.ok(a.rows.filter(r => r.alt).length < b.rows.filter(r => r.alt).length);
  a.pruned.forEach(d => assert.ok(d.gain < d.need || d.gain <= d.machInc) && assert.ok(d.need >= 10)); // eşik en az %10, külfet arttıkça yükselir
});
test('külfet: planın geri kalanında olmayan yeni hammadde getiren alternatif daha yüksek kazanç ister', () => {
  const p = P.plan({ targets: [{ item: 'Desc_Motor_C', rate: 50 }], explain: false }), r = p.pruned.find(d => /Rigor/.test(d.name));
  assert.ok(r && r.burden > 0 && r.need > 10, 'Quartz yeni hammadde: Rigor Motor tek hedefte külfetli');
});
test('tarif başına makine hızı: %200 olan satır yarı makine ister, diğerleri değişmez', () => {
  const t = [{ item: 'Desc_Motor_C', rate: 20 }], a = P.plan({ targets: t }), r = a.rows.find(x => x.stack.machines >= 4), b = P.plan({ targets: t, clocks: { [r.id]: 2 } }), r2 = b.rows.find(x => x.id === r.id);
  assert.ok(r2.stack.machines <= Math.ceil(r.stack.machines / 2) + 1 && r2.stack.machines < r.stack.machines);
  a.rows.filter(x => x.id !== r.id).forEach(x => assert.equal(b.rows.find(y => y.id === x.id).stack.machines, x.stack.machines));
});
test('külfet ağırlıkları ayarlanır: ağırlık büyüyünce eşik (need) yükselir', () => {
  const t = [{ item: 'Desc_Motor_C', rate: 50 }], a = P.plan({ targets: t, explain: false }), b = P.plan({ targets: t, explain: false, burdenW: [10, 20, 30] });
  const nd = p => Math.max(...p.pruned.map(d => d.need)); assert.ok(nd(b) > nd(a));
});

test('kısmi Somersloop: 1 makine sloop\'lu, 3 makine düz; Iron Plate 100/dk, girdi ve güç elle hesapla aynı', () => {
  const I = require('../shared/core/integer.js'), id = 'Recipe_IronPlate_C', plan = v => P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 100 }], standardOnly: true, explain: false, sloops: { [id]: v } }), p = plan({ k: 1, n: 1 }), r = p.rows.find(x => x.id === id);
  assert.equal(r.stack.machines, 4); assert.equal(r.sloopN, 1); assert.ok(Math.abs(r.outputs[0].rate - 100) < 1e-6 && Math.abs(r.inputs[0].rate - 120) < 1e-6); // 1x40 + 3x20 çıktı, 4x30 külçe
  assert.ok(Math.abs(r.powerMW - (4 * 4 + 3 * 4)) < 1e-6); // sloop'lu makine 4 kat güç
  const all = plan({ k: 1, n: 9 }).rows.find(x => x.id === id), num = plan(1).rows.find(x => x.id === id); assert.ok(Math.abs(all.exact - 2.5) < 1e-6 && all.sloopN === 3 && Math.abs(all.powerMW - num.powerMW) < 1e-6);
  const l = I.layout(p).rows.find(x => x.id === id); assert.equal(l.machines, 4); assert.ok(Math.abs(l.powerMW - 28) < 1e-6);
});
test("'best' + prefer: hazır plandaki tarifler kalır, listede olmayan tarif ancak başka yol yoksa ya da en az 2 bina kazandırırsa girer; kilitli tarife dokunulmaz", () => {
  const b = { objective: 'best', clock: 2.5, evenClock: true }, ids = p => p.rows.map(r => r.id), a = P.plan(Object.assign({}, b, { targets: [{ item: 'Desc_Motor_C', rate: 40 }] })), prefer = new Set(ids(a));
  const more = P.plan(Object.assign({}, b, { targets: [{ item: 'Desc_Motor_C', rate: 60 }, { item: 'Desc_IronPlate_C', rate: 5 }], prefer })), out = ids(more).filter(i => !prefer.has(i));
  assert.ok(more.ok && out.every(i => D.recipes.find(r => r.id === i).o.some(([x]) => x === 'Desc_IronPlate_C')), 'yalnız listede üreticisi olmayan eşya için yeni tarif: ' + out);
  const motor = ids(a).find(i => D.recipes.find(r => r.id === i).o[0][0] === 'Desc_Motor_C'), ban = P.plan(Object.assign({}, b, { targets: [{ item: 'Desc_Motor_C', rate: 40 }], prefer, forbid: [motor] }));
  assert.ok(ban.ok && !ids(ban).includes(motor) && ids(ban).some(i => !prefer.has(i)), 'yasaklanan tarifin yerine listede olmayan girer');
  const other = D.recipes.find(r => r.o[0][0] === 'Desc_Motor_C' && r.id !== motor && r.o.length === 1), lock = P.plan(Object.assign({}, b, { targets: [{ item: 'Desc_Motor_C', rate: 40 }], prefer, locks: { Desc_Motor_C: other.id } }));
  assert.ok(lock.ok && ids(lock).includes(other.id));
});
test("Somersloop'lu makine yarım kalmaz: tek hızla kurulan satır yazılan çıktıyı verir, sıvı yan ürün artmaz", () => {
  const MC = require('../shared/core/machine.js'), b = { explain: false, objective: 'best', clock: 2.5, evenClock: true }, silica = D.recipes.filter(r => r.o[0][0] === 'Desc_Silica_C').map(r => r.id);
  [ // katı ürün: makine doldurulur, küçük fazla kalır; sıvı yan ürünlü tarif: Somersloop'lu makine azaltılıp yeniden çözülür
    ['Recipe_DarkMatter_C', { targets: [{ item: 'Desc_QuantumOscillator_C', rate: 5 }], locks: { Desc_DarkMatter_C: 'Recipe_DarkMatter_C' }, sloops: { Recipe_DarkMatter_C: { k: 2, n: 1 } } }],
    ['Recipe_AluminumScrap_C', { targets: [{ item: 'Desc_Silica_C', rate: 300 }, { item: 'Desc_AluminumScrap_C', rate: 1300 }], forbid: silica, mix: { m: 1, p: 0.02, q: 1e-3 }, locks: { Desc_AluminumScrap_C: 'Recipe_AluminumScrap_C' }, sloops: { Recipe_AluminumScrap_C: { k: 2, n: 1 } } }],
  ].forEach(([id, o]) => { const p = P.plan(Object.assign({}, b, o)), r = p.rows.find(x => x.id === id), rec = D.recipes.find(x => x.id === id), m = MC.boost(r.machine, 2).outMult, n = r.sloops ? r.sloopN : 0, net = {}; assert.ok(p.ok);
    const built = rec.o[0][1] * 60 / rec.t * (n * r.clock * m + (r.exact - n * r.clock)); assert.ok(Math.abs(built - r.outputs[0].rate) < 1e-6, `${r.name}: kurulunca ${built}, yazan ${r.outputs[0].rate}`);
    p.rows.forEach(y => { y.outputs.forEach(q => { net[q.item] = (net[q.item] || 0) + q.rate; }); y.inputs.forEach(q => { net[q.item] = (net[q.item] || 0) - q.rate; }); });
    o.targets.forEach(t => assert.ok(net[t.item] >= t.rate - 1e-6)); Object.keys(net).filter(i => D.items[i].f !== 'Solid' && !(i in P.RAW)).forEach(i => assert.ok(Math.abs(net[i]) < 1e-6, i)); });
});
test('least: tarif en az istenen makine eşdeğeri kadar çalışır, hazır plan tarifi olmasa da elenmez', () => {
  const P = require('../shared/core/planner.js'), ID = 'Recipe_ResidualRubber_C', o = { targets: [{ item: 'Desc_Rubber_C', rate: 200 }], objective: 'best', explain: false }, on = p => { const r = p.rows.find(x => x.id === ID); return r ? r.outputs[0].rate / 20 : 0; }; // Residual Rubber: makine başına 20 Rubber/dk
  const a = P.plan(o), ids = new Set(a.rows.map(r => r.id)), b = P.plan(Object.assign({}, o, { least: { [ID]: 1.5 } })), c = P.plan(Object.assign({}, o, { prefer: ids, least: { [ID]: 1.5 } }));
  assert.ok(on(a) < 1.5, 'bu hedefte kendiliğinden seçilmemeli'); [b, c].forEach(p => { assert.ok(p.ok && on(p) >= 1.5 - 1e-6, on(p)); assert.ok(Math.abs(p.rows.reduce((q, r) => q + r.outputs.concat(r.inputs.map(i => ({ item: i.item, rate: -i.rate }))).filter(x => x.item === 'Desc_Rubber_C').reduce((s, x) => s + x.rate, 0), 0) - 200) < 1e-3); });
});

test('elle verilen makine hızı bir bandın ya da borunun taşıdığını aşamaz', () => {
  const id = 'Recipe_Alternate_RocketFuel_Nitro_C', o = { targets: [{ item: 'Desc_RocketFuel_C', rate: 700 }], objective: 'best', clock: 2.5, locks: { Desc_RocketFuel_C: id }, sloops: { [id]: 4 } }, per = p => { const r = p.rows.find(x => x.id === id); return r.outputs[0].rate / r.stack.machines; };
  const p = P.plan(Object.assign({ clocks: { [id]: 2.5 } }, o)); assert.ok(p.ok); assert.ok(per(p) <= 600 + 1e-6, 'boru 600 m³/dk taşır: ' + per(p)); // sınırsız hesapta tek makine 700 verirdi
  assert.ok(P.plan(Object.assign({ clocks: { [id]: 1 } }, o)).rows.find(x => x.id === id).stack.machines >= 3, 'sınırın altındaki hıza dokunulmaz');
});
