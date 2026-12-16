// Oto-Pilot motorunu DEĞİŞTİRMEDEN Node'da yükler: kaynak dosyalar olduğu gibi okunur,
// tarayıcıdaki script sırasıyla tek bağlamda çalıştırılır. Her çağrı temiz bir bağlam verir.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const FILES = [
  'shared/machines.js', 'shared/recipes.js',
  'autopilot/js/01-sozluk-i18n.js', 'autopilot/js/02-manuel-esyalar.js',
  'autopilot/js/03-tarifler.js', 'autopilot/js/04-sablonlar.js',
  'autopilot/js/05-durum-state.js', 'autopilot/js/06-uretim-motoru.js'
];

function loadAutopilot() {
  const src = FILES.map(read).join('\n;\n') + `
;globalThis.__ap = {
  get state() { return state; }, set state(v) { state = v; },
  computeFullPlan, getActiveRecipeForItem, recipeMW,
  RECIPES_MULTI, RAW_EXTRACTORS, WORLD_MAX_CAPS, FACTORY_TEMPLATES_28, BIOMES_DB, MACHINES_DB, TARGET_ITEMS_LIST,
  NON_AUTOMATED_ITEMS, SHARED_RECIPES
};`;
  const ctx = vm.createContext({ console, localStorage: { getItem() { return null; }, setItem() {} } });
  vm.runInContext(src, ctx, { filename: 'autopilot-bundle.js' });
  return ctx.__ap;
}

module.exports = { loadAutopilot, root };
