const test = require('node:test'), assert = require('node:assert/strict');
const O = require('../shared/core/ops.js'), F = require('../shared/core/freedom.js'), P = require('../shared/core/planner.js');
const plan = () => P.plan({ targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, explain: false });

test('depot: açık veren eşya boşalma süresi, üst sınırda fazla israf', () => {
  const d = O.depot({ a: 100, b: 10 }, { a: -10, b: 5 }, 20, { b: 50 });
  assert.equal(d.a.emptyAtMin, 10); assert.equal(d.a.end, 0); assert.equal(d.a.shortage, 100);
  assert.equal(d.b.end, 50); assert.equal(d.b.wasted, 60); assert.equal(d.b.fullAtMin, 8);
});
test('elevator: aşama verisi yoksa uydurmaz; varsa teslimat sırayla düşer, ETA hesaplanır', () => {
  assert.equal(O.elevator([], {}).ok, false);
  const r = O.elevator([{ name: 'A', parts: { x: 10 } }, { name: 'B', parts: { x: 10 } }], { x: 15 }, { x: 5 });
  assert.equal(r.phases[0].done, true); assert.equal(r.current, 1); assert.deepEqual(r.phases[1].remaining, { x: 5 }); assert.equal(r.phases[1].etaMin, 1);
  assert.equal(O.elevator([{ name: 'A', parts: { x: 1 } }], {}, {}).phases[0].etaMin, Infinity);
});
test('denetim: tam kurulu Certified, eksik Failed, %90 Warning, plansız tarif Warning', () => {
  const p = plan(), ids = Object.fromEntries(p.rows.map(r => [r.id, r.stack.machines]));
  assert.equal(O.audit(p, ids).verdict, 'Certified');
  const noPlate = Object.assign({}, ids, { [p.rows[0].id]: 0 });
  assert.equal(O.audit(p, noPlate).verdict, 'Failed');
  assert.equal(O.audit(p, Object.assign({}, ids, { Recipe_X: 1 })).verdict, 'Warning');
});
test('senaryo: Somersloop senaryosu makine sayısını düşürür; geçersiz senaryo atlanır', () => {
  const st = { targets: [{ item: 'Desc_IronPlate_C', rate: 40 }], standardOnly: true, objective: 'machines' };
  const r = O.scenarios(st, { sloop: { sloops: { Build_ConstructorMk1_C: 1 } }, bozuk: { clock: 9 } });
  assert.ok(r.ok);
  const s = r.scenarios.find(x => x.name === 'sloop'); assert.ok(s.ok && s.machines < r.base.machines);
  assert.equal(r.scenarios.find(x => x.name === 'bozuk').ok, false);
});
