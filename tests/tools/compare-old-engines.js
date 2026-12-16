// İki ESKİ motoru aynı girdilerle karşılaştırır ve fark raporu yazar. Hangisinin doğru olduğunu söylemez.
// Yeni çekirdek gelince aynı vaka listesine üçüncü sütun olarak eklenecek. Çalıştır: npm run compare:old
const fs = require('fs');
const path = require('path');
const cases = require('../helpers/cases');
const { runAutopilot, runCockpit } = require('../helpers/run-engines');

const near = (a, b, rel = 0.005) => Math.abs(a - b) <= Math.max(1e-9, rel * Math.max(Math.abs(a), Math.abs(b)));
let md = `# Eski motor karşılaştırması (Oto-Pilot ve Kokpit)

Üreten betik: \`npm run compare:old\`. Bu rapor **kim doğru** sorusunu cevaplamaz; yalnızca iki eski motorun aynı girdiyle ayrıştığı yerleri listeler. Nedenler yalnızca kodda gözlenen olgular olarak yazıldı, doğrulanmış değildir.
Kokpit değerleri ekranda görünen yuvarlanmış değerlerdir (MW tam sayı, saat hızı 1 ondalık).

`;
const summary = [];
for (const c of cases) {
  const a = runAutopilot(c), k = runCockpit(c);
  const ai = Object.keys(a.items), ki = Object.keys(k.items);
  const both = ai.filter(x => ki.includes(x));
  const onlyAp = ai.filter(x => !ki.includes(x)), onlyCk = ki.filter(x => !ai.includes(x));
  const rateDiff = both.filter(x => !near(a.items[x].rate, k.items[x].rate));
  const machDiff = both.filter(x => a.items[x].machine !== k.items[x].machine);
  const sameRateCountDiff = both.filter(x => near(a.items[x].rate, k.items[x].rate) && a.items[x].machine === k.items[x].machine && a.items[x].ceil !== k.items[x].whole);
  const apChainMW = Object.values(a.items).reduce((s, v) => s + v.mw, 0);
  const ckMW = Object.values(k.items).reduce((s, v) => s + v.mw, 0);
  summary.push({ id: c.id, both: both.length, onlyAp: onlyAp.length, onlyCk: onlyCk.length, rateDiff: rateDiff.length, machDiff: machDiff.length, cnt: sameRateCountDiff.length, apMW: apChainMW, ckMW });
  md += `## ${c.id}\n${c.note}\n\n`;
  md += `- ortak ürün: ${both.length}, yalnız Oto-Pilot: ${onlyAp.length}, yalnız Kokpit: ${onlyCk.length}\n`;
  md += `- oran farkı (>%0,5): ${rateDiff.length}, farklı makine: ${machDiff.length}, aynı oran/makine ama kurulum adedi farklı: ${sameRateCountDiff.length}\n`;
  md += `- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot ${apChainMW.toFixed(1)} MW, Kokpit ${ckMW} MW (Kokpit görünen, yuvarlı)\n`;
  md += `- toplam güç: Oto-Pilot ${a.consumedMW.toFixed(1)} MW (çıkarıcılar dahil), Kokpit ${k.telemetry[1]}\n`;
  const show = [...new Set([...rateDiff, ...machDiff, ...sameRateCountDiff])].slice(0, 12);
  if (show.length) {
    md += `\n| ürün | OP oran | KK oran | OP makine | KK makine | OP adet/saat% | KK adet/saat% |\n|---|---|---|---|---|---|---|\n`;
    show.forEach(x => { const p = a.items[x], q = k.items[x]; md += `| ${x} | ${p.rate} | ${q.rate} | ${p.machine} | ${q.machine} | ${p.ceil} / ${p.clockPct.toFixed(1)} | ${q.whole} / ${q.clockPct} |\n`; });
  }
  if (onlyAp.length || onlyCk.length) md += `\nyalnız OP: ${onlyAp.join(', ') || '-'}\nyalnız KK: ${onlyCk.join(', ') || '-'}\n`;
  md += '\n';
}
md += `## Özet\n\n| vaka | ortak | yalnız OP | yalnız KK | oran farkı | makine farkı | adet farkı |\n|---|---|---|---|---|---|---|\n`;
summary.forEach(s => { md += `| ${s.id} | ${s.both} | ${s.onlyAp} | ${s.onlyCk} | ${s.rateDiff} | ${s.machDiff} | ${s.cnt} |\n`; });
fs.writeFileSync(path.resolve(__dirname, '../../docs/faz0/ESKI-MOTOR-FARKLARI.md'), md);
console.table(summary);

// --- Seçilen tarif farkı: iki motor aynı strateji adında hangi tarifi seçiyor? (farkların bilinen bir nedeni)
const { loadAutopilot } = require('../helpers/load-autopilot');
const { loadCockpit } = require('../helpers/load-cockpit');
const sig = r => (r ? `${r.machine}|${r.out}|${JSON.stringify(Object.entries(r.inputs).sort())}` : '-');
let md2 = '\n# Seçilen tarif farkı (varsayılan strateji, geçersiz kılma yok)\n\nİki motor aynı ürün için aynı tarifi seçmiyorsa, yukarıdaki oran farklarının bilinen bir nedeni budur. Hangi seçimin "doğru" olduğu belirlenmedi.\n';
for (const [apS, ckS] of [['STD', 'std'], ['META', 'meta']]) {
  const ap = loadAutopilot(); ap.state = { ...ap.state, recipeStrategy: apS, recipeOverrides: {} };
  const { ck } = loadCockpit(); ck.setInputs({ recipeMode: ckS, customRecipes: {} });
  const items = Object.keys(ap.RECIPES_MULTI).filter(i => ck.RECIPES[i]);
  const diff = items.filter(i => sig(ap.getActiveRecipeForItem(i)) !== sig(ck.getChosenRecipe(i)));
  md2 += `\n## ${apS} / ${ckS}: ${items.length} ortak üründen ${diff.length} tanesinde seçilen tarif farklı\n\n| ürün | Oto-Pilot seçimi | Kokpit seçimi |\n|---|---|---|\n`;
  diff.forEach(i => { const a = ap.getActiveRecipeForItem(i), c = ck.getChosenRecipe(i); md2 += `| ${i} | ${a.id} (${a.machine}, ${a.out}/dk) | ${c.id} (${c.machine}, ${c.out}/dk) |\n`; });
}
fs.appendFileSync(path.resolve(__dirname, '../../docs/faz0/ESKI-MOTOR-FARKLARI.md'), md2);
