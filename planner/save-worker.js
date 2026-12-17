// Kayıt okuma işçisi: .sav'ı ayrıştırır (yalnız okuma, dosya ağa gitmez), yalnız normalleştirilmiş özeti döndürür.
importScripts('../assets/vendor/sf-save-parser.js', '../shared/core/network.js', '../shared/core/save.js');
onmessage = e => {
  const t0 = Date.now();
  try {
    const save = SFSaveParser.Parser.ParseSave('kayit', e.data.buf);
    const ex = SFCore.save.extract(save);
    postMessage({ ok: ex.ok, error: ex.error, ex, ms: Date.now() - t0 });
  } catch (err) { postMessage({ ok: false, error: String((err && err.message) || err) }); }
};
