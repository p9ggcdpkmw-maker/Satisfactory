// Depot modu: fazla üretim Dimensional Depot'a yüklenir. Docs'ta Depot'tan makineye çeken bina YOK (yalnız Build Gun ve el işçiliği kullanır),
// bu yüzden "girdi depodan çekilir" modellenmez; yalnız yükleme tarafı: yükleyici sayısı, dolma süresi, kapasite.
// Hız/kapasite oyuncunun yükseltmesine bağlı: save'den (SFDepot.fromSchematics) ya da elle. 240/dk ve 5 stack YALNIZ tam yükseltilmiş Depot içindir.
// Durum: calculated (hesap), girdi sayıları manual/real etiketiyle gelir.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const ST = g.SFStacks || (function () { try { return require('../data/stacks.js'); } catch (e) { return null; } })();
  const stackOf = item => (ST && ST.stacks[item]) || 100;
  const EPS = 1e-9;

  // flows: {eşya: +/dk yüklenecek}; depot: {uploadPerMin, stacks}; stock: {eşya: şu anki adet} (save'den, opsiyonel).
  // Yükleyici (Dimensional Depot Uploader) bir eşya türüne ceil(hız/uploadPerMin) adet; aynı yükleyici tek eşya türü alır (varsayım: tür başına ayrı hat).
  function plan(flows, depot, stock) {
    stock = stock || {};
    const rows = Object.entries(flows).filter(([, r]) => r > EPS).map(([item, rate]) => {
      const it = D.items[item], cap = stackOf(item) * depot.stacks, have = stock[item] || 0, free = Math.max(0, cap - have), up = Math.ceil(rate / depot.uploadPerMin - EPS);
      return { item, name: it ? it.n : item, rate, uploaders: up, perUploader: depot.uploadPerMin, capacity: cap, stock: have, fullInMin: rate > EPS ? free / rate : null, fluid: !!(it && it.f !== 'Solid') };
    }).sort((a, b) => b.rate - a.rate);
    const warnings = [];
    rows.forEach(r => { if (r.fluid) warnings.push({ type: 'sivi', item: r.item, text: `${r.name} sıvı/gaz: Depot'a yüklenemez (yalnız katı eşyalar).` }); });
    const ok = rows.filter(r => !r.fluid);
    return { ok: true, status: 'calculated', depot, rows: ok, uploaders: ok.reduce((a, r) => a + r.uploaders, 0), warnings,
      note: 'Docs\'ta Depot\'tan makineye çeken bina yok: Depot içeriği yalnız Build Gun ve el işçiliğinde kullanılır.' };
  }
  const api = { plan, stackOf };
  g.SFCore = g.SFCore || {}; g.SFCore.depotmode = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
