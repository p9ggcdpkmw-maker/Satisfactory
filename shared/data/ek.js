// Ek fabrikalar (planner/index.html?plan=ek): ana planın üretmediği her eşya için ayrı zincir. Ana plandan hiçbir girdi almaz; kendi madenleri ve uranyum santrali vardır.
// on() yalnız ek planda çağrılır (tarayıcıda adresten anlaşılır) ve hesap dosyalarından ÖNCE çalışmalıdır (tarif listesini büyütür); ana plan bu tarifleri hiç görmez.
(function (g) {
  const D = g.SFData || require('./gamedata.js'), NUC = 'Build_GeneratorNuclear_C';
  // Santralde yakma da bir tarif gibi hesaba girer: atığın tamamı harcanmak zorundadır. Çubuk hızı ve su D.genFuel'den, çubuk başına atık Docs mAmountOfWaste'ten.
  const burn = (id, rod, waste, n) => { const f = D.genFuel.find(x => x.gen === NUC && x.fuel === rod), t = 60 / f.perMin; return { id, n: D.items[rod].n + ' yakma', alt: 0, m: NUC, t, i: [[rod, 1], ['Desc_Water_C', f.water * t / 60]], o: [[waste, n]], pf: 0, px: 1, burn: 1 }; };
  const BURN = [burn('Yak_Uranyum', 'Desc_NuclearFuelRod_C', 'Desc_NuclearWaste_C', 50), burn('Yak_Plutonyum', 'Desc_PlutoniumFuelRod_C', 'Desc_PlutoniumWaste_C', 10)];
  const HAND = ['Desc_Wood_C', 'Desc_Leaves_C', 'Desc_Mycelia_C', 'Desc_HogParts_C', 'Desc_SpitterParts_C', 'Desc_StingerParts_C', 'Desc_HatcherParts_C']; // madenden çıkmaz: oyuncu toplayıp sandığa koyar
  // Elle toplanandan kömür ve canlı artığından Biomass yapılmaz (oyuncuya iş çıkarır); plütonyum hücresi peletten geçer ki pelet de hatta olsun.
  const FORBID = ['Recipe_Alternate_Coal_1_C', 'Recipe_Alternate_Coal_2_C', 'Recipe_Biomass_AlienProtein_C', 'Recipe_Alternate_InstantPlutoniumCell_C'];
  // Sink'e gidemeyen ve atığı harcayan ara ürünler: ayrı pay üretilmez, sandık hattın üstüne konur; dolunca akış aynen sürer ve atık birikmez.
  const MIN = 200; // bir stack kaç dakikada dolar (varsayılan): ana planın süresi (200 Ballistic Warp Drive, dakikada 1)
  const LINE = ['Desc_NonFissibleUranium_C', 'Desc_PlutoniumPellet_C', 'Desc_PlutoniumCell_C', 'Desc_Ficsonium_C'], WASTE = ['Desc_NuclearWaste_C', 'Desc_PlutoniumWaste_C'];
  const on = () => { if (!D.recipes.some(r => r.burn)) D.recipes.push(...BURN); };
  // Hedefler: ana planın depolamadığı, tarifi olan her katı eşya (ham madde, atık ve FICSMAS hariç). min dakikada bir stack; MAM daha çok istiyorsa o kadar.
  function targets(main, min) {
    const ST = (g.SFStacks || require('./stacks.js')).stacks, RAW = (g.SFCore && g.SFCore.planner || require('../core/planner.js')).RAW, has = new Set(main), mam = {};
    D.schematics.filter(x => x.t === 'MAM').forEach(x => x.cost.forEach(([i, q]) => { mam[i] = (mam[i] || 0) + q; }));
    return [...new Set(D.recipes.filter(r => !r.o.some(([i]) => D.items[i].fic)).flatMap(r => r.o.map(o => o[0])))].filter(i => D.items[i].f === 'Solid' && !has.has(i) && !(i in RAW) && !WASTE.includes(i))
      .map(item => ({ item, q: Math.max(ST[item] || 100, mam[item] || 0), line: LINE.includes(item) })).map(x => Object.assign(x, { rate: x.q / (min || MIN) }));
  }
  // Arayüzün boyutlandırma biçimi (endgame.sizing ile aynı alanlar)
  const sizing = (main, min, exclude) => { const rows = targets(main, min).filter(t => !t.line && !(exclude || []).includes(t.item)).map(t => ({ item: t.item, stage: 'çapa', kind: 'çapa', q: t.q, rate: t.rate })).sort((a, b) => b.rate - a.rate); return { rows, targets: rows.map(r => ({ item: r.item, rate: r.rate })), depotExtra: {}, stageMin: min || MIN }; };
  // Yeni ek planın durumu: elle toplananlar bol sayılır, Somersloop kullanılmaz (hepsi ana planda). Azot kuyudan değil Converter'dan gelir (pahalı ağırlık): tek makine yeter, kuyu ise ayrı yer, Pressurizer ve uzun boru ister.
  const state = () => ({ ek: true, weights: { Desc_NitrogenGas_C: 1e5 }, forbid: FORBID.slice(), have: Object.fromEntries(HAND.map(i => [i, 1e4])) });
  const api = { on, targets, sizing, state, BURN, HAND, FORBID, LINE, MIN, active: !!(g.location && /[?&]plan=ek\b/.test(g.location.search || '')) };
  if (api.active) on();
  g.SFEk = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
