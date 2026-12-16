// Kokpit motorunu DEĞİŞTİRMEDEN Node'da yükler. Kokpit'te hesap ile çizim iç içe olduğu için
// DOM yerine kayıt tutan bir taklit kullanılır; sonuçlar çizilen HTML'den okunur.
// SINIR: gösterilen değerler yuvarlıdır (MW tam sayı), bu yüzden altın kayıt "ekranda görünen" değerdir.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

function makeDom() {
  const els = {};
  const make = () => ({
    innerHTML: '', textContent: '', value: '', checked: true, style: {},
    classList: { add() {}, remove() {}, toggle() {} }
  });
  return {
    els,
    document: {
      getElementById(id) { return (els[id] = els[id] || make()); },
      querySelectorAll() { return []; },
      addEventListener() {}
    }
  };
}

function loadCockpit() {
  const dom = makeDom();
  const src = read('shared/recipes.js') + '\n;\n' + read('cockpit/js/app.js') + `
;globalThis.__ck = {
  setInputs(o) {
    if (o.targets) targets = o.targets;
    if (o.customRecipes) customRecipes = o.customRecipes;
    if (o.customClocks) customClocks = o.customClocks;
    if (o.customBiomes) customBiomes = o.customBiomes;
    if (o.selectedTemplates) selectedTemplates = o.selectedTemplates;
    if (o.templateBiomes) templateBiomes = o.templateBiomes;
    if (o.recipeMode) recipeMode = o.recipeMode;
    currentLang = 'en';
  },
  recalculate, getChosenRecipe,
  RECIPES, TEMPLATES, RESOURCE_CAPS, ITEMS, TARGET_ITEMS, SHARED_RECIPES
};`;
  const ctx = vm.createContext({ console, document: dom.document, window: {}, localStorage: { getItem() { return null; }, setItem() {} } });
  vm.runInContext(src, ctx, { filename: 'cockpit-bundle.js' });
  return { ck: ctx.__ck, dom };
}

// Çizilen HTML'den sayıları çıkarır (yalnızca karakterizasyon testleri için).
function readCockpitResult(dom) {
  const e = dom.els;
  const tele = (e['cockpit-telemetry'] || {}).innerHTML || '';
  const pills = [...tele.matchAll(/<span class="tele-val[^"]*">([^<]*)<\/span>/g)].map(m => m[1]);
  const rows = [...(((e['flow-tbody'] || {}).innerHTML) || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => m[1]).map(tr => {
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]);
    if (tds.length < 6) return null;
    const item = (tds[0].match(/<b>([^<]*)<\/b>/) || [])[1];
    const rate = parseFloat((tds[1].match(/<b>([^<]*)<\/b>/) || [])[1]);
    const mach = tds[3].match(/<b>(\d+)x<\/b>\s*([^<]*?)\s*<span[^>]*>\(@([\d.]+)%\)/);
    const mw = parseFloat(tds[4]);
    return item && mach ? { item, rate, machine: mach[2], whole: +mach[1], clockPct: +mach[3], mw } : null;
  }).filter(Boolean);
  const raw = {};
  [...(((e['res-bars'] || {}).innerHTML) || '').matchAll(/<b>([^<]*)<\/b>\s*<span>(\d+) \/ ([\d.,]+)/g)].forEach(m => { raw[m[1]] = +m[2]; });
  return { pills, rows, raw };
}

module.exports = { loadCockpit, readCockpitResult, root };
