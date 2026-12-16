// shared/recipes.js (eski motorların verisi) ile shared/data/gamedata.js (yeni çekirdek verisi) karşılaştırması.
// Kullanım: node tools/gamedata/compare-shared.cjs   (hiçbir dosyayı değiştirmez)
const fs = require('fs'), D = require('../../shared/data/gamedata.js');
const S = new Function(fs.readFileSync('shared/recipes.js', 'utf8') + ';return SHARED_RECIPES;')();
const norm = n => n.toLowerCase().replace(/^screws$/, 'screw').replace('synthetic power shard', 'power shard');
const nm = id => norm(D.items[id].n);
const MN = id => D.machines[id].n.replace('Hadron Collider', 'Particle Accelerator');
const rate = (r, a) => a * 60 / r.t;
const prod = D.recipes.filter(r => D.machines[r.m].kind === 'production');
const used = new Set(); let exact = 0; const rateDiff = [], onlyApp = [];
for (const s of S) {
  const c = prod.filter(r => MN(r.m) === s.machine && Object.keys(s.inputs).every(k => r.i.some(([i]) => nm(i) === norm(k))) && r.i.length === Object.keys(s.inputs).length);
  const hit = c.find(r => r.o.some(([, a]) => Math.abs(rate(r, a) - s.out) <= Math.max(0.01, s.out * 0.001)) && Object.entries(s.inputs).every(([k, v]) => { const x = r.i.find(([i]) => nm(i) === norm(k)); return Math.abs(rate(r, x[1]) - v) <= Math.max(0.01, v * 0.001); }));
  if (hit) { exact++; used.add(hit.id); } else if (c.length) rateDiff.push(`${s.item} (${s.machine}) uygulama ${s.out}/dk`); else onlyApp.push(`${s.item} (${s.machine})`);
}
const missing = prod.filter(r => !used.has(r.id));
console.log(JSON.stringify({ uygulamaKaydi: S.length, tamEsleme: exact, sayiFarki: rateDiff, uygulamadaOlupOyundaEsiYok: onlyApp, oyundaOlupUygulamadaYok: missing.length }, null, 1));
if (process.argv.includes('--list')) console.log(missing.map(r => r.n + ' [' + MN(r.m) + ']').join('\n'));
