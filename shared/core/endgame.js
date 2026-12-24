// Oyun sonu hedefleri: Uzay Asansörü kalan faz maliyeti -> planlayıcı hedef listesi.
// Faz maliyetleri SFSpaceElevator (wiki, manual; faz 4 oyun ekranıyla uyuştu, faz 5'i kullanıcı doğru kabul etti). Teslim edilenler save'den (varsa) düşer.
// Hedef hızı = kalan adet / horizonMin (kullanıcının seçtiği süre); hesap değil, kullanıcı tercihi.
(function (g) {
  const SE = g.SFSpaceElevator || require('../data/space-elevator.js');
  const EPS = 1e-9;
  // fromPhase: üzerinde çalışılan faz (save'de mTargetGamePhase). Dönüş: {phases, remaining:{eşya:adet}, targets:[{item,rate}], status}
  function remaining(opts) {
    const o = Object.assign({ fromPhase: 1, toPhase: 5, mult: 1, delivered: {}, horizonMin: 120 }, opts);
    if (!(o.horizonMin > 0)) throw new Error('süre > 0 olmalı');
    const from = Math.max(1, Math.min(o.fromPhase, 5)), to = Math.min(5, Math.max(from, o.toPhase)), total = {};
    for (let p = from; p <= to; p++) for (const [i, n] of Object.entries(SE.cost(p, o.mult))) total[i] = (total[i] || 0) + n;
    // Teslim edilenler yalnız çalışılan faza aittir (asansör envanteri); sonraki fazlar için sayılmaz.
    const left = Object.assign({}, total), cur = SE.cost(from, o.mult);
    for (const [i, have] of Object.entries(o.delivered || {})) if (cur[i] != null) left[i] = Math.max(0, left[i] - Math.min(have, cur[i]));
    const remaining = Object.fromEntries(Object.entries(left).filter(([, n]) => n > EPS));
    return { fromPhase: from, toPhase: to, mult: o.mult, horizonMin: o.horizonMin, total, remaining, targets: Object.entries(remaining).map(([item, n]) => ({ item, rate: n / o.horizonMin })), status: SE.status === 'manual' ? 'manual' : 'calculated' };
  }
  // HUB yükseltmeleri (Tier 0) veride 'Tutorial' türünde ve tier'sız; wiki "Total materials needed" toplamına girer, Tier 0 sayılır.
  const mileTier = x => (x.t === 'Milestone' && x.tier != null ? x.tier : x.t === 'Tutorial' ? 0 : null);
  // Kalan Milestone maliyetleri (HUB): açık olmayan Milestone şematiklerinin maliyeti. unlocked: save'den açık şematikler (Set/dizi) ya da null; playerTier: save yoksa bu Tier'a kadar açık sayılır.
  // Yalnız planlayıcının üretebildiği eşyalar hedefe girer; üretilemeyenler `skipped` olarak döner. Hız = adet / horizonMin (kullanıcı tercihi).
  function milestones(opts) {
    const D = g.SFData || require('../data/gamedata.js'), o = Object.assign({ unlocked: null, playerTier: 0, horizonMin: 120 }, opts), open = o.unlocked ? new Set(o.unlocked) : null;
    const made = new Set(); D.recipes.forEach(r => r.o.forEach(([i]) => made.add(i)));
    const total = {}, skipped = {};
    D.schematics.filter(x => mileTier(x) != null && !(open ? open.has(x.id) : mileTier(x) <= o.playerTier)).forEach(x => x.cost.forEach(([i, n]) => { const t = made.has(i) ? total : skipped; t[i] = (t[i] || 0) + n; }));
    return { total, skipped, targets: Object.entries(total).map(([item, n]) => ({ item, rate: n / o.horizonMin })) };
  }
  // Hedeflerde olmayan ama elde de lazım olan ara parçalar (kullanıcı: hammadde dışında neredeyse her eşya depolanır). Payları, MAM araştırmalarının istediği toplam adet kadar.
  const PARTS = ['Fabric', 'PolymerResin', 'HighSpeedConnector', 'CircuitBoard', 'GoldIngot', 'CircuitBoardHighSpeed', 'Silica', 'CrystalOscillator', 'QuartzCrystal', 'Stator', 'SingularityCell', 'SAMIngot'].map(x => 'Desc_' + x + '_C');
  // Aşama aşama boyutlandırma (oyun sonu): her eşya için her aşamanın (Asansör fazı, HUB Tier'ı, inşaat Tier'ı) ihtiyacı aşama süresine bölünür,
  // fabrika EN BÜYÜK aşamanın hızına göre kurulur (aşamalar ardışık, üst üste binmez). Üstüne Depot dolumu (eşya başına 5 stack - eldeki) / süre eklenir.
  // Süre (stageMin, varsayılan 120 dk) kullanıcı tercihi; ideal değer oyuncudan oyuncuya değişir. Dönüş: targets, depotExtra, rows (kırılım).
  function sizing(opts) {
    const D = g.SFData || require('../data/gamedata.js'), ST = g.SFStacks || require('../data/stacks.js');
    const o = Object.assign({ fromPhase: 1, mult: 1, delivered: {}, stageMin: 120, unlocked: null, playerTier: 0, milestones: true, build: {}, depotStacks: 5, depotStock: {}, exclude: [], buildMin: 600, totalMode: false, overrides: {}, anchor: null }, opts), skip = new Set(o.exclude || []);
    if (!(o.stageMin > 0)) throw new Error('süre > 0 olmalı');
    const stages = [], from = Math.max(1, Math.min(o.fromPhase, 5));
    for (let p = from; p <= 5; p++) { const c = Object.assign({}, SE.cost(p, o.mult)); if (p === from) for (const [i, have] of Object.entries(o.delivered || {})) if (c[i] != null) c[i] = Math.max(0, c[i] - have); stages.push({ id: 'Faz ' + p, kind: 'asansör', items: c }); }
    if (o.milestones) { const open = o.unlocked ? new Set(o.unlocked) : null, made = new Set(); D.recipes.forEach(r => r.o.forEach(([i]) => made.add(i)));
      const byT = {}; D.schematics.filter(x => mileTier(x) != null && !(open ? open.has(x.id) : mileTier(x) <= o.playerTier)).forEach(x => x.cost.forEach(([i, n]) => { if (made.has(i)) { const t = byT[mileTier(x)] || (byT[mileTier(x)] = {}); t[i] = (t[i] || 0) + n; } }));
      Object.keys(byT).forEach(t => stages.push({ id: 'Tier ' + t + ' Milestone', kind: 'milestone', items: byT[t] })); }
    const madeB = new Set(); D.recipes.forEach(r => r.o.forEach(([i]) => madeB.add(i))); // üretilemeyen (ham/özel) eşya hedef olamaz
    Object.keys(o.build || {}).forEach(t => stages.push({ id: 'Tier ' + t + ' inşaat', kind: 'inşaat', items: Object.fromEntries(Object.entries(o.build[t]).filter(([i]) => madeB.has(i))) }));
    const peak = {}; let perQ = 1 / o.stageMin; // perQ: 1 adetlik toplam ihtiyacın hızı
    const win = k => (k === 'inşaat' ? o.buildMin : o.stageMin); // inşaat: kurmak oyuncu zamanı alır, ayrı (daha uzun) pencere
    stages.forEach(s => Object.entries(s.items).forEach(([i, n]) => { if (n > EPS && (!peak[i] || n / win(s.kind) > peak[i].rate)) peak[i] = { stage: s.id, kind: s.kind, q: n, rate: n / win(s.kind) }; }));
    // Toplam ihtiyaç modu: hat bir kez kurulur ve oyun sonuna dek çalışır; hız = tüm aşamaların toplamı ÷ toplam süre (aşamalar ardışık, pencereler toplanır).
    if (o.totalMode) { const sum = {}, dur = stages.reduce((a, s) => a + win(s.kind), 0); stages.forEach(s => Object.entries(s.items).forEach(([i, n]) => { if (n > EPS) sum[i] = (sum[i] || 0) + n; }));
      perQ = 1 / dur; Object.keys(sum).forEach(i => { peak[i] = { stage: 'toplam', kind: 'toplam', q: sum[i], rate: sum[i] / dur }; }); }
    // Çapa: tek eşyanın hızı (örn. Ballistic Warp Drive 1/dk) verilir, diğer eşyaların hızı oyunun istediği TOPLAM adet oranında kendiliğinden çıkar (hepsi aynı anda biter).
    if (o.anchor && o.anchor.rate > 0) { const sum = {}; stages.forEach(s => Object.entries(s.items).forEach(([i, n]) => { if (n > EPS) sum[i] = (sum[i] || 0) + n; })); const qa = sum[o.anchor.item];
      if (qa > EPS) { perQ = o.anchor.rate / qa; Object.keys(sum).forEach(i => { peak[i] = { stage: 'çapa', kind: 'çapa', q: sum[i], rate: sum[i] * perQ }; }); } }
    if (o.milestones) { const open = new Set(o.unlocked || []), need = {}; D.schematics.filter(x => x.t === 'MAM' && !open.has(x.id)).forEach(x => x.cost.forEach(([i, n]) => { if (PARTS.includes(i)) need[i] = (need[i] || 0) + n; }));
      Object.keys(need).forEach(i => { if (!peak[i]) peak[i] = { stage: 'MAM', kind: 'mam', q: need[i], rate: need[i] * perQ }; });
      // Filtreler harcanır: Milestone bitse de birer stack kadar üretilir. Gas Filter'ı Hazmat Suit Milestone'u istediği için ondan yapılan filtre de ana plandadır; ek fabrika Gas Filter'ı ikinci kez yapmaz.
      ['Desc_Filter_C', 'Desc_HazmatFilter_C'].forEach(i => { if (!peak[i]) peak[i] = { stage: 'sarf malzemesi', kind: 'sarf', q: ST.stacks[i], rate: ST.stacks[i] * perQ }; }); }
    // Kullanıcı ayarı: eşya başına toplam adet + süre (dk); hız = adet/süre. Ayar yoksa aşama hesabı.
    Object.entries(o.overrides || {}).forEach(([i, v]) => { if (v && v.qty > 0 && v.min > 0) peak[i] = { stage: 'kullanıcı', kind: 'kullanıcı', q: v.qty, rate: v.qty / v.min }; });
    const rows = Object.entries(peak).filter(([i]) => !skip.has(i)).map(([item, pk]) => {
      const cap = (ST.stacks[item] || 100) * o.depotStacks; // Depot kapasitesi (eşya başı); doldurma payı YOK, hız yalnız ihtiyaçtan
      return { item, stage: pk.stage, kind: pk.kind, q: pk.q, rate: pk.rate, depotCap: cap, needsStorage: pk.q > cap };
    }).sort((a, b) => b.rate - a.rate);
    return { totalMode: o.totalMode, stageMin: o.stageMin, buildMin: o.buildMin, stages: stages.map(s => ({ id: s.id, kind: s.kind, items: Object.keys(s.items).length })), rows, targets: rows.map(r => ({ item: r.item, rate: r.rate })), depotExtra: {}, status: SE.status === 'manual' ? 'manual' : 'calculated' };
  }
  // have: save'deki kurulu makineler {binaId: adet}, kopyası tüketilir (verilen nesne değişmez). Planlanan makinelerin yapım malzemesi, makinenin açıldığı Tier'a göre: {tier: {eşya: adet}}. extraPct: kendi ekstra yapıların için yüzde. Bant/boru/santral/direk dahil değil.
  // have: makine türüne göre kurulu sayı; haveRecipe: tarife göre kurulu makine eşdeğeri (kurulu makine x saat). haveRecipe verilirse yalnız o tarifin kurulu makineleri düşülür (daha kesin).
  function buildCosts(plan, extraPct, have, haveRecipe) {
    const D = g.SFData || require('../data/gamedata.js'), G = g.SFCore && g.SFCore.guide || require('./guide.js'), k = 1 + (extraPct || 0) / 100, out = {}; have = have ? Object.assign({}, have) : null; haveRecipe = haveRecipe ? Object.assign({}, haveRecipe) : null;
    const add = (bid, n) => { const m = D.machines[bid]; if (!m || !m.cost) return; const t = G.unlockOf(G.bRec(bid)).tier || 0, o = out[t] || (out[t] = {}); m.cost.forEach(([i, a]) => { o[i] = (o[i] || 0) + a * n * k; }); };
    plan.rows.forEach(r => { if (haveRecipe) { const h = haveRecipe[r.id] || 0; haveRecipe[r.id] = Math.max(0, h - r.stack.machines); add(r.machine, Math.max(0, r.stack.machines - h)); return; } const h = have && have[r.machine] || 0; if (h > 0) have[r.machine] = Math.max(0, h - r.stack.machines); add(r.machine, Math.max(0, r.stack.machines - h)); });
    plan.raw.forEach(e => { add(e.extractor, e.stack.machines); if (e.press) add('Build_FrackingSmasher_C', e.press); }); // save'de kurulu üretim makinesi yeniden kurulmaz (çıkarıcılar save'de yok, her zaman sayılır)
    return out;
  }
  // Somersloop yalnız en pahalı eşyalara: tarifin ana çıktısının Sink puanına (D.items[i].s) göre sıralar, bütçe (adet) bitene dek tam yuva takar.
  // plan: Somersloop'suz plan (makine adetleri buradan). Dönüş: {sloops:{tarifId:yuva}, used, rows}. Gerçek kullanım, yeniden hesaplanan planda bundan az olur.
  function sloopPick(plan, budget) {
    const D = g.SFData || require('../data/gamedata.js'), out = { sloops: {}, used: 0, rows: [] };
    if (!(budget > 0)) return out;
    plan.rows.map(r => ({ r, slots: D.machines[r.machine] && D.machines[r.machine].sloops || 0, val: (D.items[r.outputs[0].item] || {}).s || 0 }))
      .filter(x => x.slots > 0 && x.val > 0).sort((a, b) => b.val - a.val)
      .forEach(x => { const need = x.r.stack.machines * x.slots; if (out.used + need > budget) return; out.used += need; out.sloops[x.r.id] = x.slots; out.rows.push({ item: x.r.outputs[0].item, machine: x.r.machine, machines: x.r.stack.machines, slots: x.slots, sloops: need, value: x.val }); });
    return out;
  }
  const api = { remaining, milestones, sizing, buildCosts, sloopPick };
  g.SFCore = g.SFCore || {}; g.SFCore.endgame = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
