// Türev oyun verisini (rockfactory, MIT; Docs.json'dan üretilmiş) sadeleştirip shared/data/ altına yazar.
// Kullanım: node tools/gamedata/build-data.cjs [kaynak-klasör=.cache/rf]
const fs = require('fs'), path = require('path');
const src = process.argv[2] || '.cache/rf';
const rd = f => JSON.parse(fs.readFileSync(path.join(src, f + '.json'), 'utf8'));
const items = rd('FactoryItems'), recs = rd('FactoryRecipes'), blds = rd('FactoryBuildings'), schs = rd('FactorySchematics'), nodes = rd('WorldResourceNodes');
const r2 = n => Math.round(n * 1e6) / 1e6;

const ITEMS = {};
for (const i of items) ITEMS[i.id] = { n: i.name, f: i.form, s: i.sinkPoints || 0, e: i.energyValue || 0, ...(i.isFicsmas ? { fic: 1 } : {}), ...(i.radioactiveDecay ? { rad: i.radioactiveDecay } : {}) };
// Alien DNA Capsule'ün normal Sink puanı 0'dır ama Sink onu alır (oyunun eşya metni); puanı ayrı DNA sayacına gider (1.000, satisfactory.wiki.gg). 0 kalırsa plan "Sink'e giremez" der.
ITEMS.Desc_AlienDNACapsule_C.s = 1000;

const MACH = {};
const mk = (b, kind) => ({ n: b.name, kind, mw: b.powerConsumption || 0, exp: b.powerConsumptionExponent ?? null, sloops: b.somersloopSlots || 0, sexp: b.somersloopPowerConsumptionExponent ?? null, cost: (b.buildCost || []).map(c => [c.resource, c.amount]) });
for (const b of blds) {
  if (b.extractor) { const m = mk(b, 'extractor'); m.ex = { forms: b.extractor.allowedForms, res: b.extractor.allowedResources, perCycle: b.extractor.itemsPerCycle, cycle: b.extractor.cycleTime, perMin: b.extractor.itemsPerMinute }; MACH[b.id] = m; }
  else if (b.powerGenerator) { const m = mk(b, 'generator'); m.gen = { mw: b.powerGenerator.powerProduction, fuels: b.powerGenerator.fuels.map(f => f.resource), supp: b.powerGenerator.supplementalLoadAmount, fuelLoad: b.powerGenerator.fuelLoadAmount }; MACH[b.id] = m; }
  else if (b.conveyor) MACH[b.id] = { ...mk(b, b.id.includes('Lift') ? 'lift' : 'belt'), perMin: b.conveyor.speed };
  else if (b.pipeline) MACH[b.id] = { ...mk(b, 'pipe'), perMin: b.pipeline.flowRate };
  // Alien Power Augmenter: 500 MW ve +%10 (yakıtsız) oyunun Docs dosyasından (mBasePowerProduction, mBaseBoostPercentage); kaynak JSON'da bu alanlar yok.
  else if (b.id === 'Build_AlienPowerBuilding_C') MACH[b.id] = { ...mk(b, 'booster'), boost: { mw: 500, pct: 0.1 } };
  else if (b.id === 'Build_ResourceSink_C') MACH[b.id] = mk(b, 'sink');
}
// üretim makineleri: tariflerde geçenler
const prodIds = new Set(recs.filter(r => r.customType !== 'Power').map(r => r.producedIn));
for (const b of blds) if (prodIds.has(b.id)) { const m = mk(b, 'production'); m.pmin = b.minimumPowerConsumption; m.pmax = b.maximumPowerConsumption; MACH[b.id] = m; }

const RECIPES = [], GENFUEL = [];
for (const r of recs) {
  if (r.customType === 'Power') { // jeneratör yakıt kaydı: time = 1 birim yakıtın süresi (sn)
    GENFUEL.push({ gen: r.producedIn, fuel: r.ingredients[0].resource, perMin: r2(60 / r.time * r.ingredients[0].amount), water: r.ingredients[1] ? r2(r.ingredients[1].amount * 60 / r.time) : 0, mwPerUnit: r2(r.products[0].amount) });
    continue;
  }
  RECIPES.push({ id: r.id, n: r.name, alt: r.name.startsWith('Alternate:') ? 1 : 0, m: r.producedIn, t: r.time,
    i: r.ingredients.map(x => [x.resource, x.amount]), o: r.products.map(x => [x.resource, x.amount]),
    pf: r.powerConsumption, px: r.powerConsumptionFactor });
}
const SCH = schs.map(s => ({ id: s.id, n: s.name, tier: s.tier, t: s.type, dep: s.dependencies, cost: s.cost.map(c => [c.resource, c.amount]),
  rec: s.unlocks.filter(u => u.type === 'Recipe').flatMap(u => u.scripts) }));

// Kullanıcının Docs dosyasında (1.2.5.3) olup kaynak JSON'da olmayan iki MAM araştırması; araştırma toplamları (hedef adetler) bunlarsız eksik kalır.
SCH.push({ id: 'Research_Caterium_5_2_C', n: 'Upgraded Power Connectors', tier: 3, t: 'MAM', dep: [], cost: [['Desc_Computer_C', 15], ['Desc_HighSpeedConnector_C', 50], ['Desc_HighSpeedWire_C', 500]], rec: [] },
  { id: 'Research_Alien_PortalPotty_C', n: 'SPWN', tier: 0, t: 'MAM', dep: [], cost: [['Desc_WAT2_C', 1], ['Desc_SAMFluctuator_C', 11], ['Desc_SteelPipe_C', 20]], rec: ['Recipe_PortalPotty_C'] });

const META = {
  claimedGameVersion: '1.2.5.3',
  source: 'rockfactory/satisfactory-logistics (MIT) src/recipes/*.json, Docs.json türevi (v0.15.1, 2026-06-09)',
  status: 'estimated',
  crossCheck: 'Kullanıcının Docs.json raporuyla (docs/faz1/DOCS-JSON-RAPOR.md) sayı düzeyinde uyuşuyor: 291 makine tarifi, 109 alternatif şematik, Miner/jeneratör değerleri. İkinci bağımsız kaynak: wiki.gg tarif tablosu önbelleği (tools/audit/wiki.json) ile 279 fabrika tarifinin tamamı dakikadaki girdi/çıktı oranı ve makine bakımından aynı (tools/gamedata/compare-wiki.cjs); 12 FICSMAS etkinlik tarifi wikide yok. Oyun içi ölçüm değildir.',
  counts: { items: Object.keys(ITEMS).length, recipes: RECIPES.length, machines: Object.keys(MACH).length, schematics: SCH.length }
};
const head = '// ÜRETİLDİ: tools/gamedata/build-data.cjs. Elle düzenleme. Kaynak ve durum: SFData.meta (bkz. shared/data/KAYNAKLAR.md)\n';
const wrap = (name, obj) => head + `(function(g){g.${name}=${JSON.stringify(obj)};if(typeof module!=='undefined')module.exports=g.${name};})(typeof globalThis!=='undefined'?globalThis:this);\n`;
fs.writeFileSync('shared/data/gamedata.js', wrap('SFData', { meta: META, items: ITEMS, machines: MACH, recipes: RECIPES, genFuel: GENFUEL, schematics: SCH }));
fs.writeFileSync('shared/data/nodes.js', wrap('SFNodes', { meta: { source: 'rockfactory/satisfactory-logistics WorldResourceNodes.json (MIT), 2026-06-09; 1.2.5.3 için doğrulanmadı', status: 'estimated', unit: 'cm (oyun koordinatı)' }, nodes: nodes.map(n => [n.resource, n.purity, n.nodeType, Math.round(n.x), Math.round(n.y), Math.round(n.z)]) }));
console.log(META.counts, 'nodes', nodes.length);
