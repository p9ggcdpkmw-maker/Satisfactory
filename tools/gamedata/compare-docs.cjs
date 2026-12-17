// Verinin 291 tarifini oyunun kendi Docs en-US.json dosyasıyla karşılaştırır (girdi, çıktı, süre). Kullanım: node tools/gamedata/compare-docs.cjs [en-US.json]
// Sıvı/gaz miktarları Docs'ta mL (x1000). Çıktıda tarif ürünü Desc_ olmayan tek tarif (Automated Miner) ayrıştırma sınırıdır, gerçek fark değil.
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
const f0 = process.argv[2] || path.join(R, 'veri-ham/oyun/en-US.json');
if (!fs.existsSync(f0)) { console.error('dosya yok: ' + f0); process.exit(2); }
const j = JSON.parse(fs.readFileSync(f0, 'utf16le').replace(/^\uFEFF/, '')), D = require(path.join(R, 'shared/data/gamedata.js')), docs = {};
for (const c of j) for (const n of c.Classes || []) if (/^Recipe_/.test(n.ClassName)) docs[n.ClassName] = n;
const parse = s => [...(s || '').matchAll(/\.(Desc_[A-Za-z0-9_]+_C)'",Amount=(\d+)/g)].map(m => m[1] + ':' + (D.items[m[1]] && D.items[m[1]].f !== 'Solid' ? m[2] / 1000 : +m[2])).sort().join(',');
const f = a => a.map(([k, n]) => k + ':' + n).sort().join(',');
let tot = 0; const bad = [];
for (const r of D.recipes) { const d = docs[r.id]; if (!d) continue; tot++; const t = +d.mManufacturingDuration;
  if (parse(d.mIngredients) !== f(r.i) || parse(d.mProduct) !== f(r.o) || Math.abs(t - r.t) > 1e-6) bad.push(r.id); }
console.log(`karşılaştırılan ${tot}/${D.recipes.length}, fark ${bad.length}`, bad.join(' '));
