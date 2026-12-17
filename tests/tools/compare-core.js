// Üçüncü sütun: yeni çekirdek, eski Oto-Pilot ile aynı girdilerle (STD vakaları). Kim doğru demez; farkları ve bilinen nedeni yazar.
// Çalıştır: node tests/tools/compare-core.js  (docs/faz2/UC-MOTOR-KARSILASTIRMA.md yazar)
const fs = require('fs'), path = require('path');
const cases = require('../helpers/cases'), { runAutopilot } = require('../helpers/run-engines');
const D = require('../../shared/data/gamedata.js'), P = require('../../shared/core/planner.js'), { loadAutopilot } = require('../helpers/load-autopilot');
const idOf = Object.fromEntries(Object.entries(D.items).map(([i, v]) => [v.n, i]));
const near = (a, b, rel = 0.005) => Math.abs(a - b) <= Math.max(1e-6, rel * Math.max(Math.abs(a), Math.abs(b)));
// Eski motorlar Converter/Quantum Encoder/Particle Accelerator gibi 1.0+ tariflerini bilmez; eşdeğer koşul için çekirdekte bu makinelerin tarifleri kapatılır.
const legacyForbid = D.recipes.filter(r => r.m === 'Build_Converter_C').map(r => r.id);
let md = `# Çekirdek ↔ eski Oto-Pilot karşılaştırması (STD vakaları)\n\nÜreten: \`node tests/tools/compare-core.js\`. **Kim doğru sorusunu cevaplamaz.** Çekirdek: standart tarifler, Converter tarifleri kapalı (mümkünse), amaç en az hammadde, dengeli saat hızı (\`evenClock\`: tüm makineler aynı hızda, eski Oto-Pilot gibi). META vakaları karşılaştırılamaz (META tanımı eski motorlara özgü).\n\n`;
const { lockFor } = require('../helpers/core-equiv');
const out = [];
for (const c of cases.filter(x => x.ap.recipeStrategy === 'STD')) {
  const a = runAutopilot(c);
  const targets = Object.entries(c.ap.targets).map(([n, rate]) => ({ item: idOf[n], rate }));
  // eşdeğer koşul: Converter tarifleri kapalı (eski motorlar bilmez); hedef bununla üretilemiyorsa (örn. Dark Matter) Converter açık, not düşülür
  let conv = 'kapalı', p = P.plan({ targets, standardOnly: true, evenClock: true, forbid: legacyForbid, explain: false });
  if (!p.ok) { conv = 'AÇIK (hedef Converter olmadan üretilemiyor)'; p = P.plan({ targets, standardOnly: true, evenClock: true, explain: false }); }
  if (!p.ok) { md += `## ${c.id}\nçekirdek çözemedi: ${p.error}\n\n`; out.push({ id: c.id, err: true }); continue; }
  const ALIAS = { Screws: 'Screw' }; // aynı eşya, iki adlandırma
  const coreItems = {}; p.rows.forEach(r => { const n0 = D.items[r.outputs[0].item].n; coreItems[ALIAS[n0] || n0] = r; });
  const both = Object.keys(a.items).filter(i => coreItems[i]), onlyAp = Object.keys(a.items).filter(i => !coreItems[i]), onlyCore = Object.keys(coreItems).filter(i => !a.items[i]);
  const rateDiff = both.filter(i => !near(a.items[i].rate, coreItems[i].outputs[0].rate));
  const exactDiff = both.filter(i => !near(a.items[i].exact, coreItems[i].exact));
  let lockTxt = '';
  { const { locks, miss } = lockFor(c), pl0 = P.plan({ targets, locks, evenClock: true, forbid: legacyForbid, explain: false }), pl = pl0.ok ? pl0 : P.plan({ targets, locks, evenClock: true, explain: false });
    if (pl.ok) { const ci = {}; pl.rows.forEach(r => { const n0 = D.items[r.outputs[0].item].n; ci[ALIAS[n0] || n0] = r; });
      const d = Object.keys(a.items).filter(i => ci[i] && !near(a.items[i].rate, ci[i].outputs[0].rate)).length;
      lockTxt = `- **Eski motorun tarifleri çekirdeğe kilitlenirse** (${Object.keys(locks).length} tarif eşlendi, ${miss.length} eşlenemedi${miss.length ? ': ' + miss.slice(0, 6).join(', ') : ''}): oran farkı ${d}, toplam güç ${pl.totals.powerMW.toFixed(1)} MW (Oto-Pilot ${a.consumedMW.toFixed(1)} MW)\n`; }
    else lockTxt = `- Eski motorun tarifleri kilitlenince çekirdek çözemedi: ${pl.error}\n`; }
  const rawA = a.raw, rawC = Object.fromEntries(p.raw.map(r => [D.items[r.item].n, r.rate]));
  const mwA = a.consumedMW;
  const rawDiff = [...new Set([...Object.keys(rawA), ...Object.keys(rawC)])].filter(k => !near(rawA[k] || 0, rawC[k] || 0));
  out.push({ id: c.id, both: both.length, onlyAp: onlyAp.length, onlyCore: onlyCore.length, rateDiff: rateDiff.length, exactDiff: exactDiff.length, rawDiff: rawDiff.length, apMW: a.consumedMW, coreMW: p.totals.powerMW });
  md += `## ${c.id}\n${c.note}\n\n- ortak ürün ${both.length}, yalnız Oto-Pilot ${onlyAp.length}, yalnız çekirdek ${onlyCore.length}\n- oran farkı ${rateDiff.length}, makine adedi (kesirli) farkı ${exactDiff.length}, hammadde farkı ${rawDiff.length}\n- Converter: ${conv}\n- toplam güç: Oto-Pilot ${a.consumedMW.toFixed(1)} MW, çekirdek ${p.totals.powerMW.toFixed(1)} MW (fark ${(p.totals.powerMW - a.consumedMW).toFixed(2)} MW)\n${lockTxt}`;
  if (rateDiff.length || exactDiff.length) { md += `\n| ürün | OP oran | çekirdek oran | OP kesirli makine | çekirdek kesirli makine |\n|---|---|---|---|---|\n`; [...new Set([...rateDiff, ...exactDiff])].slice(0, 15).forEach(i => (md += `| ${i} | ${a.items[i].rate} | ${coreItems[i].outputs[0].rate.toFixed(4)} | ${a.items[i].exact} | ${coreItems[i].exact.toFixed(4)} |\n`)); }
  if (rawDiff.length) md += `\nhammadde farkı: ${rawDiff.map(k => `${k} OP ${(rawA[k] || 0).toFixed(2)} / çekirdek ${(rawC[k] || 0).toFixed(2)}`).join('; ')}\n`;
  if (onlyAp.length || onlyCore.length) md += `\nyalnız OP: ${onlyAp.join(', ') || '-'}\nyalnız çekirdek: ${onlyCore.join(', ') || '-'}\n`;
  md += '\n';
}
md += `## Özet\n\n| vaka | ortak | yalnız OP | yalnız çekirdek | oran farkı | makine farkı | hammadde farkı | OP MW | çekirdek MW |\n|---|---|---|---|---|---|---|---|---|\n`;
out.forEach(s => (md += s.err ? `| ${s.id} | çözülemedi |\n` : `| ${s.id} | ${s.both} | ${s.onlyAp} | ${s.onlyCore} | ${s.rateDiff} | ${s.exactDiff} | ${s.rawDiff} | ${s.apMW.toFixed(1)} | ${s.coreMW.toFixed(1)} |\n`));
fs.writeFileSync(path.resolve(__dirname, '../../docs/faz2/UC-MOTOR-KARSILASTIRMA.md'), md);
console.table(out);
