// Tarif araştırması: her ürün için standart tarif zinciri ↔ en iyi (kıt kaynak ağırlıklı) alternatif zincir. Çıktı: docs/faz2/TARIF-ARASTIRMASI.md
// Ağırlık = demir kapasitesi / kaynak kapasitesi (dünya düğümleri × çarpan × Mk.3 %250); su 0,05 (bol). Çalıştır: node tools/analysis/recipe-study.cjs
const fs = require('fs'), path = require('path');
const D = require('../../shared/data/gamedata.js'), W = require('../../shared/core/world.js'), P = require('../../shared/core/planner.js');
const nm = i => (D.items[i] ? D.items[i].n : i);
// kapasite (/dk): düğüm/kuyu çarpanı × makine hızı × %250
const CAP = {};
const rate = { Desc_LiquidOil_C: 120, Desc_NitrogenGas_C: 60 };
W.nodes.forEach(n => { if (n.type === 'geyser') return; const r = rate[n.res] || 240; CAP[n.res] = (CAP[n.res] || 0) + W.MULT[n.purity] * r * 2.5; });
const weights = {}; Object.keys(CAP).filter(i => i !== 'Desc_Water_C').forEach(i => (weights[i] = CAP.Desc_OreIron_C / CAP[i])); weights.Desc_Water_C = 0.05;
const RAWS = new Set(Object.keys(P.RAW));
const forbidConv = D.recipes.filter(r => r.m === 'Build_Converter_C').map(r => r.id);
const items = [...new Set(D.recipes.filter(r => D.machines[r.m].kind === 'production' && !r.o.some(([i]) => D.items[i].fic)).map(r => r.o[0][0]))].filter(i => !RAWS.has(i));
const run = (item, o) => P.plan(Object.assign({ targets: [{ item, rate: 60 }], objective: 'raw', weights, explain: false }, o));
const wcost = p => p.raw.reduce((s, r) => s + (weights[r.item] || 1) * r.rate, 0);
const solidRaw = p => p.raw.filter(r => r.item !== 'Desc_Water_C').reduce((s, r) => s + r.rate, 0);
const res = [];
for (const item of items) {
  const a = run(item, { standardOnly: true, forbid: forbidConv }), b = run(item, { forbid: forbidConv }), c = run(item, {});
  if (!a.ok || !b.ok) { res.push({ item, skip: true }); continue; }
  const alts = p => p.rows.filter(r => r.alt).map(r => r.name.replace(/^Alternate: /, ''));
  const water = p => (p.raw.find(r => r.item === 'Desc_Water_C') || { rate: 0 }).rate;
  res.push({ item, name: nm(item), stdCost: wcost(a), altCost: wcost(b), convCost: c.ok ? wcost(c) : null, save: (wcost(a) - wcost(b)) / wcost(a) * 100, saveConv: c.ok ? (wcost(b) - wcost(c)) / wcost(b) * 100 : 0,
    stdRaw: solidRaw(a), altRaw: solidRaw(b), stdWater: water(a), altWater: water(b), stdMach: a.totals.machines, altMach: b.totals.machines, alts: alts(b), altsConv: c.ok ? alts(c) : [], convUsed: c.ok ? c.rows.filter(r => r.machine === 'Build_Converter_C').map(r => r.name) : [] });
}
const ok = res.filter(r => !r.skip);
const f = (n, d = 1) => (+n).toFixed(d);
let md = `# Tarif araştırması: standart zincir ↔ en iyi alternatif zincir\n\nÜreten: \`node tools/analysis/recipe-study.cjs\`. Veri: oyun verisi (\`shared/data/gamedata.js\`, durum \`estimated\`). **Oyunda ölçülmedi**; sonuçlar bu verinin hesabıdır.\n\n## Yöntem\n- Her ürün için 60/dk hedef; tek ürün, ara ürünler zincir içinde çözülür.\n- Maliyet = Σ(ham kaynak/dk × ağırlık). Ağırlık = demir dünya kapasitesi ÷ kaynağın dünya kapasitesi (kıt kaynak pahalı); su 0,05 (bol). Kapasite: düğüm çarpanı × çıkarıcı hızı × %250.\n- A: yalnız standart tarifler. B: tüm alternatifler açık, Converter kapalı. C: Converter da açık.\n- Ek makine ve su cezalandırılmıyor (isteğin gibi); yalnız raporlanıyor.\n\nAğırlıklar (demir = 1): ${Object.entries(weights).sort((x, y) => x[1] - y[1]).map(([i, w]) => `${nm(i)} ${f(w, 2)}`).join(', ')}.\n\n`;
const top = ok.filter(r => r.save > 0.5).sort((x, y) => y.save - x.save);
md += `## Sonuç özeti\n- Çözülen ürün: ${ok.length}. Alternatif tarif zinciri kıt kaynak maliyetini >%0,5 düşüren ürün: ${top.length}. %20'den fazla düşüren: ${top.filter(r => r.save > 20).length}. %40'tan fazla: ${top.filter(r => r.save > 40).length}.\n- Converter ek olarak >%0,5 düşüren ürün: ${ok.filter(r => r.saveConv > 0.5).length}.\n\n## En çok tasarruf (A → B)\n| Ürün | Standart maliyet | Alternatif maliyet | Tasarruf | Katı hammadde A → B (/dk) | Su A → B | Makine A → B | Kullanılan alternatifler |\n|---|---|---|---|---|---|---|---|\n`;
top.slice(0, 40).forEach(r => (md += `| ${r.name} | ${f(r.stdCost, 0)} | ${f(r.altCost, 0)} | %${f(r.save)} | ${f(r.stdRaw, 0)} → ${f(r.altRaw, 0)} | ${f(r.stdWater, 0)} → ${f(r.altWater, 0)} | ${f(r.stdMach, 0)} → ${f(r.altMach, 0)} | ${r.alts.slice(0, 6).join(', ')}${r.alts.length > 6 ? ' …' : ''} |\n`));
// tarif sıklığı ve etki: her alternatif tarif kaç ürünün en iyi zincirinde, ortalama tasarruf
const freq = {};
top.forEach(r => r.alts.forEach(a => { const o = freq[a] || (freq[a] = { n: 0, s: 0, max: 0 }); o.n++; o.s += r.save; o.max = Math.max(o.max, r.save); }));
md += `\n## En çok kullanılan alternatif tarifler (en iyi zincirde geçen ürün sayısı)\n| Alternatif tarif | Kaç ürünün en iyi zincirinde | Bu ürünlerde ortalama tasarruf | En yüksek |\n|---|---|---|---|\n`;
Object.entries(freq).sort((x, y) => y[1].n - x[1].n).slice(0, 40).forEach(([a, o]) => (md += `| ${a} | ${o.n} | %${f(o.s / o.n)} | %${f(o.max)} |\n`));
const conv = ok.filter(r => r.saveConv > 0.5).sort((x, y) => y.saveConv - x.saveConv);
md += `\n## Converter'ın ek kazancı (B → C)\n${conv.length ? '| Ürün | B maliyet | C maliyet | Ek tasarruf | Converter tarifleri |\n|---|---|---|---|---|\n' + conv.slice(0, 20).map(r => `| ${r.name} | ${f(r.altCost, 0)} | ${f(r.convCost, 0)} | %${f(r.saveConv)} | ${r.convUsed.join(', ')} |`).join('\n') : 'Yok.'}\n`;
md += `\n## Standart tarifin zaten en iyi olduğu ürünler (alternatif kazancı ≤%0,5)\n${ok.filter(r => r.save <= 0.5).map(r => r.name).join(', ')}\n`;
const skipped = res.filter(r => r.skip).map(r => nm(r.item)); if (skipped.length) md += `\n## Çözülemeyen (standart ya da B)\n${skipped.join(', ')}\n`;
// oyun sonu 4 hedef
const D4 = ['Ballistic Warp Drive', 'AI Expansion Server', 'Biochemical Sculptor', 'Nuclear Pasta'].map(n => ({ item: Object.entries(D.items).find(([, v]) => v.n === n)[0], rate: 2 }));
md += `\n## Oyun sonu 4 hedef (2/dk her biri), hepsi birlikte\n| Mod | Katı hammadde /dk | Su /dk | Kıt kaynak maliyeti | Makine | Güç MW |\n|---|---|---|---|---|---|\n`;
for (const [lab, o] of [['A standart (Converter kapalı)', { standardOnly: true, forbid: forbidConv }], ['A standart (Converter açık)', { standardOnly: true }], ['B alternatifler, Converter kapalı', { forbid: forbidConv }], ['C alternatifler + Converter', {}]]) {
  const p = P.plan(Object.assign({ targets: D4, objective: 'raw', weights, explain: false }, o));
  md += p.ok ? `| ${lab} | ${f(solidRaw(p), 0)} | ${f((p.raw.find(r => r.item === 'Desc_Water_C') || { rate: 0 }).rate, 0)} | ${f(wcost(p), 0)} | ${p.totals.machines} | ${f(p.totals.powerMW, 0)} |\n` : `| ${lab} | çözülemedi: ${p.error} |\n`;
}
fs.mkdirSync(path.resolve(__dirname, '../../docs/faz2'), { recursive: true });
fs.writeFileSync(path.resolve(__dirname, '../../docs/faz2/TARIF-ARASTIRMASI.md'), md);
fs.writeFileSync(path.resolve(__dirname, '../../.cache-study.json'), JSON.stringify({ weights, res }, null, 0));
console.log(md.split('\n').slice(0, 60).join('\n'));
