// Yerel çalıştırılır: .sav dosyasından YALNIZ açık şematik/tarif kimliklerini çıkarır (kişisel veri yok: oturum/oyuncu adı, kimlik, yol yazılmaz).
// Kullanım (repo dışında bir klasörde):  npm i @etothepii/satisfactory-file-parser
//   node --max-old-space-size=8192 tools/save/extract-unlocks.cjs <kayit.sav> > acik-sematikler.json
// Çıktıyı planlayıcıda "Açık şematik yükle" ile içe aktarın.
// DURUM: gerçek 1.2.5.3 kaydıyla bulutta denenmedi. Ayrıştırıcı nesne biçimi bilinmediği için alan adlarına (mPurchasedSchematics, mAvailableRecipes,
// mLootedDropPods) genel derin arama yapar; sonuç boşsa bunu belirtir.
const fs = require('fs');
function findKeys(o, keys, out, depth) {
  if (!o || typeof o !== 'object' || depth > 60) return;
  for (const k of Object.keys(o)) {
    if (keys.includes(k)) out[k].push(o[k]);
    findKeys(o[k], keys, out, depth + 1);
  }
}
function ids(v, re, acc) {
  if (v == null) return;
  if (typeof v === 'string') { const m = v.match(re); if (m) acc.add(m[m.length - 1]); return; }
  if (typeof v === 'object') for (const k of Object.keys(v)) ids(v[k], re, acc);
}
function extract(save) {
  const out = { mPurchasedSchematics: [], mAvailableRecipes: [], mLootedDropPods: [] };
  findKeys(save, Object.keys(out), out, 0);
  const sch = new Set(), rec = new Set(), pods = new Set();
  out.mPurchasedSchematics.forEach(v => ids(v, /((?:Schematic|Research)_[A-Za-z0-9_\-]+_C)/, sch));
  out.mAvailableRecipes.forEach(v => ids(v, /(Recipe_[A-Za-z0-9_\-]+_C)/, rec));
  out.mLootedDropPods.forEach(v => { if (Array.isArray(v)) v.forEach(x => pods.add(JSON.stringify(x))); });
  return { format: 'SatisfactoryUnlocks', version: 1, gameVersionClaim: '1.2.5.3', schematics: [...sch].sort(), recipes: [...rec].sort(), lootedDropPodCount: pods.size,
    note: sch.size || rec.size ? '' : 'Hiçbir açık şematik/tarif bulunamadı: ayrıştırıcı biçimi beklenenden farklı olabilir.' };
}
module.exports = { extract };
if (require.main === module) {
  const f = process.argv[2]; if (!f) { console.error('kullanım: node extract-unlocks.cjs <kayit.sav>'); process.exit(2); }
  let Parser; try { Parser = require('@etothepii/satisfactory-file-parser'); } catch (e) { console.error('Önce kurun: npm i @etothepii/satisfactory-file-parser'); process.exit(2); }
  const buf = fs.readFileSync(f); const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const save = Parser.Parser.ParseSave('save', ab); // ad parametresi çıktıya yazılmaz
  process.stdout.write(JSON.stringify(extract(save), null, 1) + '\n');
}
