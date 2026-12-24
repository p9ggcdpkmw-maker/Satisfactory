// Ek fabrikanın tam sayı modelinin (tools/ek-plan.py) girdisini motorun kendi verisinden üretir ve stdout'a JSON yazar: tarifler (dakikalık), santralde yakma, çıkarıcılar, elle toplananlar, hedefler.
const C = '../shared/core/', E = require('../shared/data/ek.js'); E.on(); // hesap dosyalarından önce: yakma tarifleri
const D = require('../shared/data/gamedata.js'), P = require(C + 'planner.js'), MC = require(C + 'machine.js'), R = require('../shared/data/hazir-plan.js');
const all = E.targets(R.check.targets.map(t => t.item)), targets = all.filter(t => !t.line).map(t => ({ item: t.item, rate: t.rate })), node = { purity: 'pure', clock: 2.5, mk: 3 };
const md = P.buildModel({ targets: targets.concat(all.filter(t => t.line).map(t => ({ item: t.item, rate: 1e-9 }))), forbid: E.FORBID, locks: {} });
const recipes = md.rec.map(r => { const m = D.machines[r.m], q = 60 / r.t, p = MC.recipePower(r); return { id: r.id, name: r.n, alt: !!r.alt, w: MC.WEIGHT[r.m] || 1, exp: m.exp || MC.EXP_PROD, mw: p.avg, peak: p.max, gen: r.burn ? m.gen.mw : 0, cap: MC.maxClock(r, 0, 2.5), i: r.i.map(([i, a]) => [i, a * q]), o: r.o.map(([i, a]) => [i, a * q]) }; });
const raws = Object.keys(P.RAW).filter(i => i in md.idx).map(i => { const e = P.extractorFor(i, node); return { item: i, mw: e.mw, exp: e.exp || MC.EXP_PROD, rate: e.rate100 }; }).concat(E.HAND.filter(i => i in md.idx).map(item => ({ item, hand: 1 })));
process.stdout.write(JSON.stringify({ recipes, raws, targets, items: Object.fromEntries(md.items.map(i => [i, { n: D.items[i].n, f: D.items[i].f, s: D.items[i].s || 0 }])) }));
