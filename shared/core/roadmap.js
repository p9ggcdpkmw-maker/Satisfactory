// Sıralı kurulum yol haritası: güç, madenler, modüller (hammaddeden merkeze), taşıma; her adımda önkoşul/kilit, makine, güç, inşaat maliyeti.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const nm = id => (D.items[id] ? D.items[id].n : id);
  const bySchRec = {}; D.schematics.forEach(s => s.rec.forEach(r => (bySchRec[r] = bySchRec[r] || []).push(s)));
  const bySchId = Object.fromEntries(D.schematics.map(s => [s.id, s]));
  const buildRecipeId = bid => (g.SFCore && g.SFCore.guide || require('./guide.js')).bRec(bid);

  // Bir tarif/bina için kilit açan şematik (en düşük tier, standart önce). unlocked: Set|null
  function unlockFor(recipeId, unlocked, kind, label) {
    const s = (bySchRec[recipeId] || []).slice().sort((a, b) => (a.tier == null) - (b.tier == null) || (a.tier || 0) - (b.tier || 0))[0];
    if (!s) return { kind, id: recipeId, label, schematic: null, unlocked: null, note: 'şematik bulunamadı' };
    const deps = (s.dep || []).map(d => bySchId[d]).filter(Boolean).map(d => ({ id: d.id, name: d.n, tier: d.tier }));
    return { kind, id: recipeId, label, schematic: { id: s.id, name: s.n, type: s.t, tier: s.tier, cost: s.cost.map(([i, a]) => ({ item: nm(i), amount: a })), deps }, unlocked: unlocked ? unlocked.has(s.id) : null,
      how: s.t === 'Alternate' ? 'Hard Drive araştırması (MAM)' : s.t === 'MAM' ? 'MAM araştırması' : s.t === 'Milestone' ? `Tier ${s.tier} milestone` : s.t === 'Tutorial' ? 'başlangıç' : s.t };
  }
  const STARTER = new Set(['Schematic_StartingRecipes_C']);

  function addCost(acc, cost, n) { cost.forEach(([i, a]) => (acc[i] = (acc[i] || 0) + a * n)); }

  function powerPlan(mw) {
    return ['Build_GeneratorBiomass_Automated_C', 'Build_GeneratorCoal_C', 'Build_GeneratorFuel_C', 'Build_GeneratorNuclear_C', 'Build_GeneratorGeoThermal_C'].map(id => {
      const m = D.machines[id]; if (!m) return null;
      const fuels = D.genFuel.filter(f => f.gen === id).map(f => ({ fuel: nm(f.fuel), perGenPerMin: f.perMin, water: f.water }));
      return { id, name: m.n, mwEach: m.gen.mw, count: Math.ceil(mw / m.gen.mw - 1e-9), fuels, status: 'calculated' };
    }).filter(Boolean);
  }

  // res: modules.split sonucu, plan: planner çıktısı
  function build(plan, res, opts) {
    opts = opts || {}; const unlocked = opts.unlocked || null;
    const mods = res.modules, order = []; const deps = {};
    mods.forEach(m => (deps[m.id] = new Set()));
    res.links.forEach(l => deps[l.to].add(l.from));
    const seen = new Set(); const visit = id => { if (seen.has(id)) return; seen.add(id); deps[id].forEach(visit); order.push(id); };
    mods.filter(m => m.id !== 'hub').forEach(m => visit(m.id)); if (deps.hub) visit('hub');
    const steps = []; let n = 1;
    steps.push({ id: 'power', n: n++, title: 'Elektrik', powerMW: plan.totals.powerMW, options: powerPlan(plan.totals.powerMW), needs: [],
      text: `Toplam ${plan.totals.powerMW.toFixed(1)} MW (ortalama; değişken güçlü makineler orta değerle). Önce bu kadar santral kur.`, status: 'calculated' });
    const need = new Set();
    order.forEach(id => {
      const m = mods.find(x => x.id === id);
      const mach = {}; const cost = {}; const needs = []; const seenN = new Set();
      const nedd = (rid, kind, label) => { if (seenN.has(rid)) return; seenN.add(rid); const u = unlockFor(rid, unlocked, kind, label); if (u.schematic && STARTER.has(u.schematic.id)) return; needs.push(u); };
      m.rows.forEach(r => {
        mach[r.machineName] = (mach[r.machineName] || 0) + r.stack.machines;
        addCost(cost, D.machines[r.machine].cost, r.stack.machines);
        nedd(buildRecipeId(r.machine), 'bina', r.machineName); nedd(r.id, 'tarif', r.name);
      });
      (m.extractors || []).forEach(e => { mach[e.extractorName] = (mach[e.extractorName] || 0) + e.stack.machines; addCost(cost, D.machines[e.extractor].cost, e.stack.machines); nedd(buildRecipeId(e.extractor), 'bina', e.extractorName); });
      const tier = Math.max(0, ...needs.map(x => (x.schematic && x.schematic.tier) || 0));
      const placement = m.placement;
      steps.push({ id: 'module:' + id, n: n++, title: m.name, module: id, machines: mach, machineTotal: m.machines, powerMW: m.powerMW, tier, needs,
        place: placement && { cell: placement.cell, biomes: placement.biomes, why: placement.why },
        buildCost: Object.entries(cost).map(([i, a]) => ({ item: nm(i), amount: a })).sort((a, b) => b.amount - a.amount),
        requires: [...deps[id]].map(d => 'module:' + d), status: 'calculated' });
    });
    res.links.forEach(l => steps.push({ id: `link:${l.from}>${l.to}:${l.item}`, n: n++, title: `Taşıma: ${l.name} (${(l.rate).toFixed(1)}/dk)`, link: l, requires: ['module:' + l.from, 'module:' + l.to],
      text: `${l.transport.pick}: ${l.transport.why}`, status: l.transport.status }));
    // bağlantıları ilgili modül adımlarından sonra, kurulumdan önce tutarlı sıraya sok
    const rank = s => s.id === 'power' ? 0 : s.module ? 1 : 2;
    steps.sort((a, b) => rank(a) - rank(b) || a.n - b.n); steps.forEach((s, i) => (s.n = i + 1));
    return { steps, tierMax: Math.max(0, ...steps.map(s => s.tier || 0)), unlockedKnown: !!unlocked };
  }
  const api = { build, unlockFor, powerPlan, buildRecipeId };
  g.SFCore = g.SFCore || {}; g.SFCore.roadmap = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
