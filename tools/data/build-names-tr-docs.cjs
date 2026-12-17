// Türkçe ad tablosu: oyunun kendi Docs dosyalarından (en-US.json + tr.json, UTF-16LE). Durum: calculated (oyun dosyası).
// Kullanım: node tools/data/build-names-tr-docs.cjs [veri-ham/oyun]  → shared/data/names-tr.js
// Anahtar: SFData'daki İngilizce ad (eşya, makine, tarif); değer: tr.json mDisplayName. Aynı ada iki farklı Türkçe düşerse ilk (eşya > makine > tarif) kalır, çakışma raporlanır.
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
const dir = path.resolve(process.argv[2] || path.join(R, 'veri-ham/oyun'));
const D = require(path.join(R, 'shared/data/gamedata.js'));
const load = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf16le').replace(/^\uFEFF/, ''));
const names = j => { const m = {}; for (const c of j) for (const k of c.Classes || []) if (k.mDisplayName) m[k.ClassName] = k.mDisplayName; return m; };
const en = names(load('en-US.json')), tr = names(load('tr.json'));
const out = {}, conflicts = [], missing = [];
const put = (kind, id, name) => {
  const t = tr[id];
  if (!t) { missing.push(kind + ':' + id); return; }
  if (t === name) return; // çeviri yok sayılır (aynı)
  if (out[name] && out[name] !== t) conflicts.push(`${name}: "${out[name]}" ≠ "${t}" (${kind}:${id})`); else out[name] = t;
};
Object.entries(D.items).forEach(([id, v]) => put('item', id, v.n));
Object.entries(D.machines).forEach(([id, v]) => put('machine', id, v.n));
D.recipes.forEach(r => put('recipe', r.id, r.n));
const fixF = path.join(__dirname, 'names-tr-fix.json'), fix = fs.existsSync(fixF) ? JSON.parse(fs.readFileSync(fixF, 'utf8')) : {};
Object.assign(out, fix);
const body = `// OTOMATİK ÜRETİLDİ: node tools/data/build-names-tr-docs.cjs. Elle düzenlemeyin; düzeltme için tools/data/names-tr-fix.json.
// Durum: calculated (oyunun Docs en-US.json + tr.json mDisplayName, oyun 1.2.5.3). Çevirisi olmayan ad İngilizce kalır.
(function (g) {
  const TR = ${JSON.stringify(out, null, 1)};
  // mod: 'en' | 'tr' | 'both' (İngilizce (Türkçe))
  const label = (en, mode) => { const t = TR[en]; return mode === 'en' || !t ? en : mode === 'tr' ? t : en + ' (' + t + ')'; };
  const api = { meta: { status: 'calculated', source: 'oyun Docs en-US.json + tr.json mDisplayName (1.2.5.3)' }, TR, label };
  g.SFNames = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
fs.writeFileSync(path.join(R, 'shared/data/names-tr.js'), body);
const all = [...Object.values(D.items).map(v => v.n), ...Object.values(D.machines).map(v => v.n), ...D.recipes.map(r => r.n)];
console.log(`${Object.keys(out).length} ad yazıldı; trde eksik ${missing.length}; çakışma ${conflicts.length}; çevirisiz ${new Set(all.filter(n => !out[n])).size}`);
conflicts.slice(0, 15).forEach(c => console.log('ÇAKIŞMA', c)); missing.slice(0, 15).forEach(c => console.log('EKSİK', c));
