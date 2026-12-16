// Önbellekteki wiki.gg eşya sayfalarından "Stack size N" okur, shared/data/stacks.js üretir.
// Kullanım: node tools/gamedata/build-stacks.cjs [klasör=.cache/stacks]
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.cache/stacks', D = require('../../shared/data/gamedata.js');
const stacks = {}, missing = [];
for (const id of Object.keys(D.items)) {
  const f = path.join(dir, 'h_' + id + '.html'); if (!fs.existsSync(f)) continue;
  const t = fs.readFileSync(f, 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const m = /Stack size ([0-9,]+)/.exec(t);
  if (m) stacks[id] = +m[1].replace(/,/g, ''); else missing.push(id);
}
const out = { meta: { source: 'satisfactory.wiki.gg eşya sayfaları (CC BY-SA), eşya başına "Stack size"', status: 'estimated', note: 'Docs mStackSize ile tek tek karşılaştırılmadı; eksik eşyalar lojistikte 100 varsayılır', missing }, stacks };
fs.writeFileSync('shared/data/stacks.js', '// ÜRETİLDİ: tools/gamedata/build-stacks.cjs\n(function(g){g.SFStacks=' + JSON.stringify(out) + ';if(typeof module!==\'undefined\')module.exports=g.SFStacks;})(typeof globalThis!==\'undefined\'?globalThis:this);\n');
console.log(Object.keys(stacks).length, 'yığın boyutu,', missing.length, 'eksik');
