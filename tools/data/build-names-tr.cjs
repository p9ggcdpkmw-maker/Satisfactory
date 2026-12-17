// Türkçe ad tablosu: eski Oto-Pilot sözlüğünden (autopilot/js/01-sozluk-i18n.js, shared/machines.js) üretir.
// Durum: manual. Oyunla/resmi çeviriyle DOĞRULANMADI; tr==en olanlar atlanır (çeviri yok sayılır).
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(R, 'autopilot/js/01-sozluk-i18n.js'), 'utf8'), i = src.indexOf('const ITEMS_I18N');
const items = new Function('return ' + src.slice(i + 'const ITEMS_I18N ='.length, src.indexOf('\n};', i) + 3).replace(/;\s*$/, ''))();
const msrc = fs.readFileSync(path.join(R, 'shared/machines.js'), 'utf8'), machines = new Function(msrc + '; return SHARED_MACHINES;')();
const tr = {}; [items, machines].forEach(t => Object.entries(t).forEach(([en, v]) => { if (v.tr && v.tr !== v.en && v.tr !== en) tr[en] = v.tr.replace(/\s*\(([^)]*)\)\s*$/, (m, x) => (x.toLowerCase() === en.toLowerCase() ? '' : m)); }));
const out = `// OTOMATİK ÜRETİLDİ: node tools/data/build-names-tr.cjs. Elle düzenlemeyin; düzeltme için tools/data/names-tr-fix.json.
// Durum: manual (eski Oto-Pilot sözlüğü, oyun çevirisiyle doğrulanmadı). Çevirisi olmayan ad İngilizce kalır.
(function (g) {
  const TR = ${JSON.stringify(Object.assign(tr, fs.existsSync(path.join(__dirname, 'names-tr-fix.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'names-tr-fix.json'), 'utf8')) : {}), null, 1)};
  // mod: 'en' | 'tr' | 'both' (İngilizce (Türkçe))
  const label = (en, mode) => { const t = TR[en]; return mode === 'en' || !t ? en : mode === 'tr' ? t : en + ' (' + t + ')'; };
  const api = { meta: { status: 'manual', source: 'eski Oto-Pilot sözlüğü; oyunla doğrulanmadı' }, TR, label };
  g.SFNames = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
fs.writeFileSync(path.join(R, 'shared/data/names-tr.js'), out); console.log(Object.keys(tr).length, 'ad');
