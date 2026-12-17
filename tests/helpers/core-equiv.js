// Eski Oto-Pilot ile çekirdeği aynı koşula getirir: eski motorun seçtiği tarifleri çekirdek tarif kimliğine eşler (ana çıktı + makine + dakikadaki girdiler).
const D = require('../../shared/data/gamedata.js'), P = require('../../shared/core/planner.js'), { loadAutopilot } = require('./load-autopilot');
const idOf = Object.fromEntries(Object.entries(D.items).map(([i, v]) => [v.n, i]));
const ALIAS = { Screws: 'Screw' }; // aynı eşya, iki adlandırma
const legacyForbid = D.recipes.filter(r => r.m === 'Build_Converter_C').map(r => r.id); // eski motorlar Converter tarifini bilmez
function lockFor(c) {
  const ap = loadAutopilot(); ap.state = { ...ap.state, recipeStrategy: c.ap.recipeStrategy, recipeOverrides: {} };
  const locks = {}, miss = [];
  for (const item of Object.keys(ap.RECIPES_MULTI)) {
    const r = ap.getActiveRecipeForItem(item), iid = idOf[item === 'Screw' ? 'Screws' : item]; if (!r || !iid) continue;
    const cand = D.recipes.find(x => x.o[0][0] === iid && D.machines[x.m].n === r.machine && !x.o.some(([i]) => D.items[i].fic) && x.i.length === Object.keys(r.inputs).length &&
      Object.entries(r.inputs).every(([n, a]) => { const q = x.i.find(([i]) => D.items[i].n === n || (n === 'Screw' && D.items[i].n === 'Screws')); return q && Math.abs(q[1] * 60 / x.t - a) < 0.01 * Math.max(1, a); }));
    if (cand) locks[iid] = cand.id; else miss.push(item);
  }
  return { locks, miss };
}
const targetsOf = c => Object.entries(c.ap.targets).map(([n, rate]) => ({ item: idOf[n], rate }));
// Çekirdek: eski motorun tarifleri kilitli, Converter kapalı, dengeli saat hızı (eski motor gibi). Çözülemezse null.
function corePlan(c) {
  const { locks } = lockFor(c), p = P.plan({ targets: targetsOf(c), locks, forbid: legacyForbid, evenClock: true, explain: false });
  return p.ok ? p : null;
}
const coreItems = p => { const o = {}; p.rows.forEach(r => { const n = D.items[r.outputs[0].item].n; o[ALIAS[n] || n] = r; }); return o; };
module.exports = { lockFor, corePlan, targetsOf, coreItems, idOf, ALIAS, legacyForbid };
