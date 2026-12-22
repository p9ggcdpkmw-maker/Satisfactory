// Özgürlük katmanı: kullanıcı kararları (kilit, yasak, "bende var", modül reddi/taşıma, tamamlanan adımlar) tek durumda;
// hesap her değişiklikte yeniden yapılır, fark (ChangeSet) döner. Hesap hatasında önceki geçerli plan korunur.
(function (g) {
  const C = g.SFCore || {};
  const P = C.planner || require('./planner.js'), WD = C.world || require('./world.js'), M = C.modules || require('./modules.js'), SI = C.sites || require('./sites.js'), LG = C.logistics || require('./logistics.js'), TR = C.tier || require('./tier.js'), OV = C.overflow || require('./overflow.js'), R = C.roadmap || require('./roadmap.js');
  const D = g.SFData || require('../data/gamedata.js'), SCHEMA = 1, KEY = 'sf_planner_state_v1'; // eski uygulamaların anahtarlarından ayrı
  const blank = () => ({ schemaVersion: SCHEMA, targets: [], objective: 'scarce', weights: {}, region: null, collected: {}, standardOnly: false, locks: {}, forbid: [], have: {}, unlockedAlt: null,
    unlockedSchematics: null, node: { purity: 'pure', clock: 1 }, clock: 1, clocks: {}, powerMult: 1, generators: {}, reserve: 0.15, genClock: 1, fuelInPlan: true, fuelGen: 'auto', budget: { mode: 'proportional', order: [] }, scenarios: {}, sloops: {}, sloopUser: {}, built: {}, facDone: {}, depot: {}, elevator: { phases: [], delivered: {} }, combined: false, groups: [], maxFactories: 0, siteCap: 1.5, minerClock: 1, playerTier: 0, tierProfile: null, nuclear: { mode: 'off', plants: 1 }, beltPct: 100, depotExtra: {}, depotWhere: 'hub', placement: {}, rejected: [], done: [], notes: '' });
  const migrate = s => { // n -> n+1 saf fonksiyonlar; bilinmeyen/yeni sürüm reddedilir, veri değişmez
    if (!s || typeof s !== 'object') throw new Error('geçersiz plan dosyası');
    if (s.schemaVersion > SCHEMA) throw new Error('bu plan daha yeni bir sürümden (' + s.schemaVersion + ')');
    return Object.assign(blank(), JSON.parse(JSON.stringify(s)), { schemaVersion: SCHEMA });
  };

  let slKey = '', slVal = null; // son yerleşim önbelleği (plan değişmedikçe yeniden hesaplanmaz)
  function siteLayout(plan, st) {
    const key = JSON.stringify([st.groups, st.maxFactories, st.siteCap, st.waterMaxKm, st.minerClock, st.beltPct, st.tierProfile, st.region, plan.raw.map(r => [r.item, Math.round(r.rate)]), plan.rows.map(r => [r.id, Math.round(r.exact * 100)]), st.depotWhere === 'factory']);
    if (key !== slKey) { slVal = SI.layout(plan, { groups: st.groups, maxFactories: st.maxFactories, capFactor: st.siteCap, waterMaxKm: st.waterMaxKm, minerClock: st.minerClock, region: st.region, noHub: st.depotWhere === 'factory' }); slKey = key; }
    return JSON.parse(JSON.stringify(slVal)); // relocate sonucu değiştirir; önbellek bozulmasın
  }
  // "Tier'ımı önemse" (allOpen === false) ve save yokken: yalnız oyuncunun Tier'ında kurulabilen alternatifler (girdileri ve makinesi açık; türetilmiş, oyunda doğrulanmadı).
  const altsByTier = pt => { const G = C.guide || require('./guide.js'); return D.recipes.filter(r => { if (!r.alt) return false; const a = G.altTier(r.id); return a.ok && a.buildTier <= pt; }).map(r => r.id); };
  function compute(state) {
    const st = migrate(state); LG.setDerate((st.beltPct || 100) / 100); const tl = st.tierProfile != null ? TR.limits(st.tierProfile) : null; LG.setCap(tl); // Tier profili: bant/boru/madenci sınırı (null = sınırsız)
    if (!st.targets.length) return { ok: false, error: 'hedef yok' };
    const scarce = st.objective === 'scarce';
    const base = () => ({ targets: st.targets, objective: scarce ? 'raw' : st.objective, weights: scarce ? Object.assign(WD.resourceWeights(st.region), st.weights) : st.weights, standardOnly: st.standardOnly, locks: st.locks, forbid: st.forbid, node: tl ? Object.assign({}, st.node, { mk: tl.minerMk }) : st.node, powerMult: st.powerMult, clock: st.clock, clocks: st.clocks, evenClock: st.evenClock, sloops: st.sloops, altMinGain: st.altMinGain, burdenW: st.burdenW,
      unlockedAlt: Array.isArray(st.unlockedAlt) ? st.unlockedAlt : st.tierProfile != null ? altsByTier(st.tierProfile) : st.allOpen ? null : (st.allOpen === false && st.playerTier != null ? altsByTier(st.playerTier) : null), explain: false });
    const solve = extra => {
      const tg = {}; st.targets.concat(extra).forEach(t => { tg[t.item] = (tg[t.item] || 0) + t.rate; });
      let have = Object.assign({}, st.have), plan, res;
      for (let pass = 0; pass < 3; pass++) {
        plan = P.plan(Object.assign(base(), { targets: Object.entries(tg).map(([item, rate]) => ({ item, rate })), have }));
        if (!plan.ok) return { plan };
        res = st.maxFactories > 0 ? siteLayout(plan, st) : M.split(plan, { combined: st.combined, region: st.region, groups: st.groups });
        const rej = res.modules.filter(m => st.rejected.includes(m.id));
        if (!rej.length) break;
        // reddedilen modül dışarıdan (zaten var) sağlanır: ihracatı "bende var" olur
        const add = {}; res.links.filter(l => st.rejected.includes(l.from) && !st.rejected.includes(l.to)).forEach(l => (add[l.item] = (add[l.item] || 0) + l.rate));
        const next = Object.assign({}, st.have); Object.entries(add).forEach(([i, r]) => (next[i] = Math.max(next[i] || 0, r)));
        if (JSON.stringify(next) === JSON.stringify(have)) break; have = next;
      }
      return { plan, res, have };
    };
    // Santral yakıtı: makine gücü -> santral adedi -> yakıt (+su) hedefi -> yeniden hesap; adet değişmeyene dek (en çok 5 tur).
    let extra = [], fuel = null, out = solve(extra);
    if (!out.plan.ok) return out.plan;
    if (st.fuelInPlan) {
      // otomatik: 3 GW üstü Nükleer (yakıt çubuğu az, atık hesaba katılmaz), altı Kömür
      const gid = st.fuelGen && st.fuelGen !== 'auto' ? st.fuelGen : (out.plan.totals.powerMW > 3000 ? 'Build_GeneratorNuclear_C' : 'Build_GeneratorCoal_C');
      const gen = D.machines[gid], f = D.genFuel.find(x => x.gen === gid);
      if (gen && gen.gen && f) {
        const gc = st.genClock || 1, ext = n => { const e = [{ item: f.fuel, rate: n * f.perMin * gc }]; if (f.water) e.push({ item: 'Desc_Water_C', rate: n * f.water * gc }); return e; }, tgOf = e => { const tg = {}; st.targets.concat(e).forEach(t => { tg[t.item] = (tg[t.item] || 0) + t.rate; }); return Object.entries(tg).map(([item, rate]) => ({ item, rate })); };
        let n = -1, pl = out.plan; // yineleme yalnız LP ile (yerleşim yok): hızlı
        for (let k = 0; k < 6; k++) {
          const cnt = Math.max(1, Math.ceil(pl.totals.powerMW * (1 + st.reserve) / (gen.gen.mw * gc) - 1e-9));
          if (cnt === n) break; n = cnt;
          const p2 = P.plan(Object.assign(base(), { targets: tgOf(ext(n)), have: Object.assign({}, st.have) })); if (!p2.ok) { n = -1; break; } pl = p2;
        }
        if (n > 0) { const o2 = solve(ext(n)); if (o2.plan.ok) { out = o2; fuel = { gen: gid, count: n, fuel: f.fuel, rate: n * f.perMin * gc, water: f.water ? n * f.water * gc : 0 }; } }
      }
    }
    let { plan, res, have } = out;
    OV.depotWhere(plan, res, st.depotExtra, st.depotWhere);
    M.relocate(res, st.placement);
    const unlocked = st.unlockedSchematics ? new Set(st.unlockedSchematics) : null;
    const roadmap = R.build(plan, res, { unlocked });
    roadmap.steps.forEach(s => (s.done = st.done.includes(s.id)));
    return { ok: true, state: st, plan, modules: res, roadmap, have, fuel };
  }
  const summary = c => ({ powerMW: c.plan.totals.powerMW, machines: c.plan.totals.machines, raw: Object.fromEntries(c.plan.raw.map(r => [r.item, r.rate])), rows: Object.fromEntries(c.plan.rows.map(r => [r.id, r.exact])) });
  function diff(a, b) {
    const A = summary(a), B = summary(b), ch = { powerMW: B.powerMW - A.powerMW, machines: B.machines - A.machines, raw: {}, rows: {} };
    for (const k of new Set([...Object.keys(A.raw), ...Object.keys(B.raw)])) { const d = (B.raw[k] || 0) - (A.raw[k] || 0); if (Math.abs(d) > 1e-6) ch.raw[k] = d; }
    for (const k of new Set([...Object.keys(A.rows), ...Object.keys(B.rows)])) { const d = (B.rows[k] || 0) - (A.rows[k] || 0); if (Math.abs(d) > 1e-6) ch.rows[k] = { from: A.rows[k] || 0, to: B.rows[k] || 0 }; }
    return ch;
  }
  // Durumu değiştir, yeniden hesapla, farkı ver. Hata olursa eski sonuç ve eski durum korunur.
  function change(current, patch) {
    const prevState = current.state, next = migrate(Object.assign({}, prevState, typeof patch === 'function' ? patch(JSON.parse(JSON.stringify(prevState))) : patch));
    try { const c = compute(next); if (!c.ok) return { ok: false, error: c.error, kept: current }; return { ok: true, result: c, changes: diff(current, c) }; }
    catch (e) { return { ok: false, error: String(e.message || e), kept: current }; }
  }
  // Açık şematik/tarif listesi (tools/save/extract-unlocks.cjs çıktısı) -> durum. Standart tarifler her zaman planlanabilir (yol haritasında "açık değil" görünür);
  // alternatifler yalnız açık olanlarla sınırlanır.
  function applyUnlocks(state, u) {
    if (!u || u.format !== 'SatisfactoryUnlocks') throw new Error('açık şematik dosyası değil');
    const D = (g.SFData || require('../data/gamedata.js')), sch = new Set(u.schematics || []), alt = new Set(u.recipes || []);
    D.schematics.filter(x => x.t === 'Alternate' && sch.has(x.id)).forEach(x => x.rec.forEach(r => alt.add(r)));
    const st = migrate(state); st.unlockedSchematics = [...sch]; st.unlockedAlt = D.recipes.filter(r => r.alt && alt.has(r.id)).map(r => r.id);
    return st;
  }
  const exportState = st => JSON.stringify(migrate(st), null, 1);
  const importState = txt => migrate(JSON.parse(txt));
  const save = (st, store) => store.setItem(KEY, exportState(st));
  const load = store => { const t = store.getItem(KEY); return t ? importState(t) : null; };
  const api = { applyUnlocks, SCHEMA, KEY, blank, migrate, compute, change, diff, exportState, importState, save, load };
  g.SFCore = g.SFCore || {}; g.SFCore.freedom = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
