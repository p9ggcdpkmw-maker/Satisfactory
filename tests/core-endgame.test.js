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
