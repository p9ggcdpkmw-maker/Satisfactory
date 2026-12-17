// Dimensional Depot yükseltmeleri. Kaynak: wiki tablosu (kullanıcı ekran görüntüsü), status manual.
// Oyunda doğrulanan: 120/dk (13 Mercer + 151 SAM) ve %500 (23 Mercer + 199 SAM) maliyetleri kullanıcının oyun ekranıyla aynı.
// Kayıttaki şematik adları (mPurchasedSchematics) okundu: Research_Alien_CentralUploadBoost_NN_C / CentralStackExpansion_NN_C.
// NN -> kademe eşlemesi (01=30/dk, 02=60/dk...) sıra varsayımı, kullanıcının oyun ekranıyla tutarlı; ayrıca doğrulanmadı.
(function (g) {
  const BASE = { uploadPerMin: 15, stacks: 1 };
  const UPLOAD = [30, 60, 120, 240];          // /dk, UploadBoost_01..04
  const STACKS = [2, 3, 4, 5];                // item başına stack, StackExpansion_01..04
  const COST = [[3, 47], [7, 103], [13, 151], [23, 199]]; // [Mercer Sphere, SAM Fluctuator], iki ağaçta da aynı
  const fromSchematics = names => {
    const n = re => Math.max(0, ...names.map(s => (s.match(re) || [])[1]).filter(Boolean).map(Number));
    const u = n(/CentralUploadBoost_(\d+)_C/), s = n(/CentralStackExpansion_(\d+)_C/);
    return { uploadPerMin: u ? UPLOAD[u - 1] : BASE.uploadPerMin, stacks: s ? STACKS[s - 1] : BASE.stacks };
  };
  const api = { status: 'manual', BASE, UPLOAD, STACKS, COST, fromSchematics };
  g.SFDepot = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
