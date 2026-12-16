// shared/data/gamedata.js tariflerini wiki önbelleğiyle (tools/audit/wiki.json) karşılaştırır: dakikadaki girdi/çıktı oranı ve makine.
// wiki.json miktarları zaten dakikadadır (miktar x 60 / süre karşılaştırılır).
// Kullanım: node tools/gamedata/compare-wiki.cjs [--list]   (hiçbir dosyayı değiştirmez)
const D = require('../../shared/data/gamedata.js'), W = require('../audit/wiki.json');
const nm = id => D.items[id].n, MN = m => D.machines[m].n;
const key = n => n.replace(/^(Alternate|Alt): ?/, '').replace(/ Alternate$/, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const wiki = {}; W.forEach(w => (wiki[key(w.name)] = (wiki[key(w.name)] || []).concat(w)));
let match = 0, diffs = [], noWiki = [];
const used = new Set();
const eq = (a, b) => Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-4);
const wname = n => n.replace(/^Screw$/, 'Screws').toLowerCase();
const check = (r, w) => {
  const bad = [];
  if (w.machine && MN(r.m).toLowerCase() !== w.machine.toLowerCase()) bad.push(`makine ${MN(r.m)} ≠ wiki ${w.machine}`);
  const cmp = (a, o, lab) => { const wk = Object.fromEntries(Object.entries(o).map(([k, v]) => [wname(k), v])); a.forEach(([i, am0]) => { const am = am0 * 60 / r.t; const x = wk[wname(nm(i))] ?? wk[wname(nm(i)).replace(/s$/, '')]; if (x == null) bad.push(`${lab} ${nm(i)} wikide yok`); else if (!eq(am, x)) bad.push(`${lab} ${nm(i)} ${am} ≠ wiki ${x}`); }); if (a.length !== Object.keys(o).length) bad.push(`${lab} sayısı ${a.length} ≠ wiki ${Object.keys(o).length}`); };
  cmp(r.i, w.inputs, 'girdi'); cmp(r.o, w.outputs, 'çıktı'); return bad;
};
for (const r of D.recipes.filter(r => D.machines[r.m].kind === 'production')) {
  const ws = wiki[key(r.n)] || wiki[key(r.n.replace(/ \((.*)\)$/, ''))]; if (!ws) { noWiki.push(r.n); continue; }
  const res = ws.map(w => check(r, w)); if (res.some(b => !b.length)) match++; else diffs.push(r.n + ': ' + res[0].join('; '));
}
console.log(JSON.stringify({ oyunTarifi: D.recipes.filter(r => D.machines[r.m].kind === 'production').length, wikiIleTamEsleme: match, farkli: diffs.length, wikideBulunamayan: noWiki.length }, null, 1));
if (process.argv.includes('--list')) { console.log('FARKLAR\n' + diffs.join('\n')); console.log('WİKİDE YOK\n' + noWiki.join('\n')); }
