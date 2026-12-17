// xgamingserver.com tier listesi (13 Haz 2026) ↔ bizim hesap. Her alternatif tarif TEK BAŞINA açıkken ürününün kıt-kaynak maliyeti, standarda göre.
// Çalıştır: node tools/analysis/tier-compare.cjs  → docs/faz2/TIER-KARSILASTIRMA.md
const fs = require('fs'), path = require('path');
const D = require('../../shared/data/gamedata.js'), W = require('../../shared/core/world.js'), P = require('../../shared/core/planner.js');
const CAP = {}, rate = { Desc_LiquidOil_C: 120, Desc_NitrogenGas_C: 60 };
W.nodes.forEach(n => { if (n.type === 'geyser') return; const r = rate[n.res] || 240; CAP[n.res] = (CAP[n.res] || 0) + W.MULT[n.purity] * r * 2.5; });
const weights = {}; Object.keys(CAP).filter(i => i !== 'Desc_Water_C').forEach(i => (weights[i] = CAP.Desc_OreIron_C / CAP[i])); weights.Desc_Water_C = 0.05;
const forbid = D.recipes.filter(r => r.m === 'Build_Converter_C').map(r => r.id);
const solid = p => p.raw.filter(r => r.item !== 'Desc_Water_C').reduce((s, r) => s + r.rate, 0);
const wcost = p => p.raw.reduce((s, r) => s + (weights[r.item] || 1) * r.rate, 0);
// makalenin tier'ı ve iddia ettiği tasarruf (%; negatif = daha pahalı). null = belirtilmemiş
const ART = {
  'Solid Steel Ingot': ['S', 33], 'Coated Iron Plate': ['S', 57], 'Steel Rod': ['S', 50], 'Steel Screws': ['S', 38], 'Adhered Iron Plate': ['S', 50], 'Fused Wire': ['S', 53], 'Quickwire Cable': ['S', 56],
  'Caterium Circuit Board': ['S', 53], 'Rigor Motor': ['S', 50], 'Fine Concrete': ['S', 54], 'Sloppy Alumina': ['S', 33], 'Heavy Encased Frame': ['S', 38], 'Polymer Resin': ['S', 77], 'Heavy Oil Residue': ['S', 75],
  'Recycled Plastic': ['S', null], 'Recycled Rubber': ['S', null], 'Silicon High-Speed Connector': ['S', 34], 'Plastic AI Limiter': ['S', 35], 'Insulated Crystal Oscillator': ['S', 34], 'Pure Copper Ingot': ['S', 60],
  'Pure Iron Ingot': ['A', 46], 'Leached Iron Ingot': ['A', 50], 'Iron Alloy Ingot': ['A', 33], 'Coke Steel Ingot': ['A', 25], 'Steel Cast Plate': ['A', 33], 'Stitched Iron Plate': ['A', 31], 'Caterium Wire': ['A', null],
  'Insulated Cable': ['A', 32], 'Silicon Circuit Board': ['A', 43], 'Crystal Computer': ['A', 28], 'Caterium Computer': ['A', 20], 'Super-State Computer': ['A', 20], 'Steeled Frame': ['A', 25], 'Flexible Framework': ['A', 30],
  'Rubber Concrete': ['A', 52], 'Wet Concrete': ['A', null], 'Instant Scrap': ['A', 32], 'Heat Exchanger': ['A', 19], 'Electric Motor': ['A', 34], 'Fertile Uranium': ['A', 45], 'Oil-Based Diamonds': ['A', 75], 'Diluted Fuel': ['A', null],
  'Iron Wire': ['B', null], 'Fused Quickwire': ['B', -11], 'Biocoal': ['B', null], 'Charcoal': ['B', null], 'Coated Cable': ['B', null], 'Copper Rotor': ['B', 26], 'Steel Rotor': ['B', 20], 'Quickwire Stator': ['B', 19], 'Pink Diamonds': ['B', 35], 'Turbo Blend Fuel': ['B', null],
  'Basic Iron Ingot': ['Skip', -30], 'Bolted Iron Plate': ['Skip', -10], 'Bolted Frame': ['Skip', -4], 'Compacted Steel Ingot': ['Skip', -91], 'Steel Canister': ['Skip', -167], 'Polyester Fabric': ['Skip', -186], 'Fine Black Powder': ['Skip', -360],
  'Cloudy Diamonds': ['Skip', -80], 'Turbo Heavy Fuel': ['Skip', null], 'Dark-Ion Fuel': ['Skip', null], 'Pure Caterium Ingot': ['Skip', -33],
  'Cast Screws': ['-', null], 'Aluminum Rod': ['-', 46], 'Uranium Fuel Unit': ['-', 29], 'Infused Uranium Cell': ['-', 26], 'Pink Diamonds ': ['-', null], 'Dark Matter Crystallization': ['-', 33], 'Petroleum Diamonds': ['Skip', -20],
  'Heavy Flexible Frame': ['-', 28], 'Heat-Fused Frame': ['-', 8], 'Encased Industrial Pipe': ['A', 21],
};
const f = (n, d = 0) => (n == null ? '–' : (+n).toFixed(d));
const rows = [];
for (const [nm, [tier, claim]] of Object.entries(ART)) {
  const r = D.recipes.find(x => x.n === 'Alternate: ' + nm.trim()); if (!r) { rows.push({ nm, tier, claim, miss: true }); continue; }
  const item = r.o[0][0];
  const run = o => P.plan(Object.assign({ targets: [{ item, rate: 60 }], objective: 'raw', weights, explain: false, forbid }, o));
  const a = run({ standardOnly: true }), b = run({ unlockedAlt: [r.id], locks: { [item]: r.id } }); // tarif ZORLANIR: ağırlıklar seçimi bozmasın
  if (!a.ok || !b.ok) { rows.push({ nm, tier, claim, skip: true }); continue; }
  const usedReal = b.rows.some(x => x.alt);
  const wa = wcost(a), wb = wcost(b);
  rows.push({ nm, tier, claim, item: D.items[item].n, save: (wa - wb) / wa * 100, rawSave: (solid(a) - solid(b)) / solid(a) * 100, usedReal });
}
const ok = rows.filter(r => r.save != null);
const cmp = r => (r.claim == null ? '' : Math.abs(r.rawSave - r.claim) <= 10 ? 'uyuşuyor' : (r.rawSave * r.claim < 0 || (r.claim > 0 && r.rawSave <= 0.5)) ? '**ters**' : 'farklı');
let md = `# Tier listesi karşılaştırması (xgamingserver.com, 13 Haz 2026) ↔ bizim hesap\n\nÜreten: \`node tools/analysis/tier-compare.cjs\`. Bizim sütun: tarif TEK BAŞINA açık VE ürününde zorlanmış (kilitli) iken ürününün 60/dk zincirinin kıt-kaynak ağırlıklı maliyeti, standart tarife göre % (pozitif = ucuz; Converter kapalı; ağırlıklar \`TARIF-ARASTIRMASI.md\` ile aynı). Makalenin sütunu: makalenin kendi söylediği ham madde tasarrufu (yalnız yazıda sayı verilenler). "Durum" sütunu makalenin ölçüsüne (katı ham madde miktarı, su hariç) bakar; kıtlık ağırlıklı sütun ek bilgidir. İki sayı da oyun içinde ölçülmedi.\n\n| Tarif | Makale tier | Ürün | Makale % | Bizim % (katı ham madde miktarı) | Bizim % (kıtlık ağırlıklı) | Durum |\n|---|---|---|---|---|---|---|\n`;
const order = { S: 0, A: 1, B: 2, '-': 3, Skip: 4 };
rows.sort((x, y) => order[x.tier] - order[y.tier] || (y.save || -999) - (x.save || -999)).forEach(r => (md += r.miss ? `| ${r.nm} | ${r.tier} | – | ${f(r.claim)} | – | tarif bizde yok | |\n` : r.skip ? `| ${r.nm} | ${r.tier} | – | ${f(r.claim)} | – | çözülemedi | |\n` : `| ${r.nm} | ${r.tier} | ${r.item} | ${r.claim == null ? '–' : (r.claim > 0 ? '' : '') + f(r.claim)} | ${f(r.rawSave, 1)} | ${f(r.save, 1)} | ${cmp(r)} |\n`));
const sOK = ok.filter(r => r.tier === 'S'), skip = ok.filter(r => r.tier === 'Skip');
md += `\n## Özet\n- S tier (${sOK.length} tarif ölçüldü): bizde ham madde miktarı ortalama %${f(sOK.reduce((s, r) => s + r.rawSave, 0) / sOK.length, 1)}, kıtlık ağırlıklı %${f(sOK.reduce((s, r) => s + r.save, 0) / sOK.length, 1)} tasarruf; ham miktarda %0,5'ten fazla tasarruf eden ${sOK.filter(r => r.rawSave > 0.5).length}.\n- Skip tier (${skip.length} tarif): bizde ham madde miktarı ortalama %${f(skip.reduce((s, r) => s + r.rawSave, 0) / skip.length, 1)}; hâlâ tasarruf gösteren: ${skip.filter(r => r.rawSave > 0.5).map(r => r.nm + ' (%' + f(r.rawSave) + ')').join(', ') || 'yok'}.\n`;
fs.writeFileSync(path.resolve(__dirname, '../../docs/faz2/TIER-KARSILASTIRMA.md'), md);
console.log(md);
