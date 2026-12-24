// En iyi plan aramasının (tools/en-iyi-plan.py) girdisini motorun kendi verisinden üretir ve stdout'a JSON yazar: tarifler (dakikalık), makineler, çıkarıcılar, hedefler, yakıtlar.
const C = '../shared/core/', F = require(C + 'freedom.js'), P = require(C + 'planner.js'), MC = require(C + 'machine.js'), D = require('../shared/data/gamedata.js'), R = require('../shared/data/hazir-plan.js');
const st = Object.assign(F.blank(), { objective: 'best', clock: 2.5, genClock: 2.5, minerClock: 2.5, evenClock: true, allOpen: true, maxFactories: 0, targets: R.check.targets, depotExtra: R.check.depotExtra });
const base = F.compute(st); if (!base.ok) throw new Error(base.error);
const fuels = D.genFuel.filter(f => f.gen === 'Build_GeneratorFuel_C' && !/Biofuel/.test(f.fuel));
const md = P.buildModel(Object.assign({}, base.plan.opts, { forbid: [], targets: st.targets.concat(fuels.map(f => ({ item: f.fuel, rate: 1e-9 }))) })), node = base.plan.opts.node;
const recipes = md.rec.map(r => { const m = D.machines[r.m], q = 60 / r.t, p = MC.recipePower(r); return { id: r.id, name: r.n, alt: !!r.alt, mn: m.n, w: MC.WEIGHT[r.m] || 1, slots: m.sloops || 0, exp: m.exp || MC.EXP_PROD, sexp: m.sexp || 2, mw: p.avg, peak: p.max, i: r.i.map(([i, a]) => [i, a * q]), o: r.o.map(([i, a]) => [i, a * q]) }; });
const raws = Object.keys(P.RAW).filter(i => i in md.idx).map(i => { const e = P.extractorFor(i, node); return { item: i, mw: e.mw, exp: e.exp || MC.EXP_PROD }; });
process.stdout.write(JSON.stringify({ recipes, raws, targets: st.targets, items: Object.fromEntries(md.items.map(i => [i, { f: D.items[i].f, s: D.items[i].s || 0 }])), fuels: fuels.map(f => ({ mw: D.machines[f.gen].gen.mw, fuel: f.fuel, rate: f.perMin })) }));
