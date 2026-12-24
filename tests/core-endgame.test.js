const test = require('node:test'), assert = require('node:assert/strict'), E = require('../shared/core/endgame.js'), P = require('../shared/core/planner.js');
test('kalan faz maliyeti: faz 4-5, teslim edilen düşer, hız = adet/süre', () => {
  const r = E.remaining({ fromPhase: 4, delivered: { Desc_SpaceElevatorPart_7_C: 200 }, horizonMin: 100 });
  assert.equal(r.remaining.Desc_SpaceElevatorPart_7_C, 300); assert.equal(r.remaining.Desc_SpaceElevatorPart_9_C, 1100); // faz 4: 100 + faz 5: 1000
  assert.equal(r.targets.find(t => t.item === 'Desc_SpaceElevatorPart_9_C').rate, 11);
});
test('maliyet çarpanı ve teslim yalnız çalışılan faza uygulanır', () => {
  const r = E.remaining({ fromPhase: 4, toPhase: 4, mult: 2, delivered: { Desc_SpaceElevatorPart_9_C: 5000 } });
  assert.equal(r.remaining.Desc_SpaceElevatorPart_9_C, undefined); assert.equal(r.remaining.Desc_SpaceElevatorPart_7_C, 1000);
});
test('hedefler planlayıcıya verilir (Phase 5 tek başına çözülür)', () => {
  const t = E.remaining({ fromPhase: 5, horizonMin: 600 }).targets, p = P.plan({ targets: t, explain: false });
  assert.ok(p.ok || /infeasible/.test(p.error), 'plan çağrısı çökmez'); if (p.ok) assert.ok(p.totals.machines > 0);
});
test('Milestone toplamı wiki "Total materials needed" ile uyuşur (Tier 0 HUB dahil, manual kaynak)', () => {
  const t = E.milestones({ playerTier: -1 }).total, w = { Desc_IronPlate_C: 13055, Desc_IronRod_C: 1775, Desc_Wire_C: 8720, Desc_Cable_C: 4720, Desc_Cement_C: 6480, Desc_Motor_C: 1450, Desc_SteelPlateReinforced_C: 0 };
  Object.entries(w).filter(([, n]) => n).forEach(([i, n]) => assert.equal(t[i], n, i));
});
test('toplam modu: hız = toplam ihtiyaç ÷ toplam süre, tepe aşama hızından küçük', () => {
  const a = E.sizing({ playerTier: -1, stageMin: 340 }), b = E.sizing({ playerTier: -1, stageMin: 340, totalMode: true }), f = r => r.rows.find(x => x.item === 'Desc_IronPlate_C');
  assert.ok(f(b).rate < f(a).rate && f(b).q === 13055);
});
test('Depot doldurma payı yok: hedef hızı yalnız ihtiyaçtan; kapasite aşılırsa depolama uyarısı', () => {
  const r = E.sizing({ playerTier: -1, stageMin: 340, totalMode: true });
  r.rows.forEach(x => { assert.equal(x.depotRate, undefined); assert.equal(x.needsStorage, x.q > x.depotCap); });
  assert.deepEqual(r.depotExtra, {});
  assert.ok(r.rows.some(x => x.needsStorage) && r.rows.some(x => !x.needsStorage));
});
test('kullanıcı adet+süre ayarı: hız = adet/süre, süre kısalınca hız artar', () => {
  const f = (min) => E.sizing({ playerTier: -1, stageMin: 340, totalMode: true, overrides: { Desc_IronPlate_C: { qty: 600, min } } }).rows.find(x => x.item === 'Desc_IronPlate_C');
  assert.equal(f(60).rate, 10); assert.equal(f(30).rate, 20); assert.equal(f(60).stage, 'kullanıcı'); assert.equal(f(60).needsStorage, 600 > f(60).depotCap);
});
test('çapa: Ballistic hızı verilir, diğer eşyalar toplam adet oranında hızlanır (hepsi aynı anda biter)', () => {
  const BW = 'Desc_SpaceElevatorPart_11_C', r = E.sizing({ playerTier: -1, stageMin: 340, anchor: { item: BW, rate: 1 } }), t = E.sizing({ playerTier: -1, stageMin: 340, totalMode: true }), bw = r.rows.find(x => x.item === BW);
  assert.equal(bw.rate, 1); assert.equal(bw.stage, 'çapa');
  r.rows.forEach(x => assert.ok(Math.abs(x.rate / x.q - 1 / 200) < 1e-9)); // süre = 200 dk, hepsi için aynı
  assert.equal(r.rows.length, t.rows.length);
  assert.equal(E.sizing({ playerTier: -1, stageMin: 340, anchor: { item: BW, rate: 0 } }).rows.find(x => x.item === BW).stage !== 'çapa', true); // 0 = çapa yok
});
test('filtreler: Milestone bitse de ikisi de ana planda, birer stack; Milestone kapalıysa yok', () => {
  const F = ['Desc_Filter_C', 'Desc_HazmatFilter_C'], run = o => E.sizing(Object.assign({ playerTier: -1, stageMin: 340, anchor: { item: 'Desc_SpaceElevatorPart_11_C', rate: 1 } }, o)).rows.filter(r => F.includes(r.item)).sort((a, b) => (a.item < b.item ? -1 : 1));
  assert.deepEqual(run().map(r => [r.item, r.q, r.rate]), F.map(i => [i, 50, 0.25])); // Gas Filter'ı Hazmat Suit Milestone'u ister
  assert.deepEqual(run({ unlocked: ['Schematic_7-3_C'] }).map(r => [r.item, r.q]), F.map(i => [i, 50])); assert.equal(run({ milestones: false }).length, 0);
});
test('MAM parçaları: başka hedefi olmayan 12 ara parça da depolanır, hızı MAM toplamı kadar; araştırma açıldıysa payı düşer', () => {
  const D = require('../shared/data/gamedata.js'), an = { item: 'Desc_SpaceElevatorPart_11_C', rate: 1 }, a = E.sizing({ playerTier: -1, stageMin: 340, anchor: an }), mam = a.rows.filter(r => r.stage === 'MAM');
  assert.equal(mam.length, 12); assert.equal(a.rows.length, 57);
  mam.forEach(r => { const q = D.schematics.filter(s => s.t === 'MAM').reduce((x, s) => x + s.cost.filter(c => c[0] === r.item).reduce((y, c) => y + c[1], 0), 0); assert.equal(r.q, q); assert.ok(Math.abs(r.rate - q / 200) < 1e-9); });
  const all = D.schematics.filter(s => s.t === 'MAM').map(s => s.id); assert.equal(E.sizing({ playerTier: -1, stageMin: 340, anchor: an, unlocked: all }).rows.filter(r => r.stage === 'MAM').length, 0);
});
