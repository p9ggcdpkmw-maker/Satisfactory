// Eski iki motoru ortak bir çıktı biçimine çevirir. Motorlara dokunmaz.
const { loadAutopilot } = require('./load-autopilot');
const { loadCockpit, readCockpitResult } = require('./load-cockpit');

const r6 = x => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);
const sortObj = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));

function runAutopilot(c, extra = {}) {
  const ap = loadAutopilot();
  ap.state = { ...ap.state, selectedTemplates: {}, templateBiomeOverrides: {}, recipeOverrides: {}, regionalSource: 'AUTO', smartSynergy: true, ...c.ap, ...extra };
  const plan = ap.computeFullPlan();
  const items = {};
  Object.values(plan.mergedBiomeFactories).flat().filter(f => f.source === 'AUTO').forEach(f => {
    items[f.itemName] = { rate: r6(f.rate), machine: f.machine, exact: r6(f.exactMachines), ceil: f.ceilMachines, clockPct: r6(f.clockPct), mw: r6(f.mw) };
  });
  return {
    items: sortObj(items),
    raw: sortObj(Object.fromEntries(Object.entries(plan.mergedRaw).map(([k, v]) => [k, r6(v)]))),
    consumedMW: r6(plan.totalConsumedMW), producedMW: r6(plan.totalProducedMW),
    exactMachines: sortObj(Object.fromEntries(Object.entries(plan.mergedExactMachines).map(([k, v]) => [k, r6(v)]))),
    ceilMachines: sortObj(plan.mergedCeilMachines)
  };
}

function runCockpit(c, extra = {}) {
  const { ck, dom } = loadCockpit();
  ck.setInputs({ ...c.ck, ...extra });
  ck.recalculate();
  const out = readCockpitResult(dom);
  const items = {};
  out.rows.forEach(r => { items[r.item] = { rate: r.rate, machine: r.machine, whole: r.whole, clockPct: r.clockPct, mw: r.mw }; });
  return { items: sortObj(items), rawUsedDisplayed: sortObj(out.raw), telemetry: out.pills };
}

module.exports = { runAutopilot, runCockpit };
