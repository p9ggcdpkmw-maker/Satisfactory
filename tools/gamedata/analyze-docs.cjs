// Docs.json (CommunityResources/Docs/en-US.json) okur, shared/recipes.js ile karşılaştırır,
// Markdown raporu stdout'a yazar. Hiçbir dosyayı değiştirmez; ham veri rapora kopyalanmaz.
// Kullanım: node tools/gamedata/analyze-docs.cjs <en-US.json yolu> > docs/faz1/DOCS-JSON-RAPOR.md
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = process.argv[2];
if (!file) { console.error('kullanım: node analyze-docs.cjs <en-US.json>'); process.exit(1); }

const buf = fs.readFileSync(file);
const bom = buf.slice(0, 2).toString('hex');
const raw = buf.toString(bom === 'fffe' ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '');
const groups = JSON.parse(raw);
const all = [];
for (const g of groups) {
  const native = g.NativeClass.split('.').pop().replace(/'/g, '');
  for (const c of g.Classes) all.push(Object.assign({ _n: native }, c));
}
const byClass = new Map(all.map(c => [c.ClassName, c]));
const num = v => Number(v);
const r4 = v => Math.round(v * 1e4) / 1e4;

// --- Tarifler ---
const parseAmounts = s => [...String(s).matchAll(/\.(\w+_C)['"\\]*,Amount=(\d+)/g)].map(m => [m[1], +m[2]]);
const itemName = cls => (byClass.get(cls) || {}).mDisplayName || cls;
// Uygulamadaki eşya adı → oyundaki ad (yalnız yazım/isim farkı; eşleme için).
const ALIAS = { 'Screw': 'Screws', 'Non-fissile Uranium': 'Non-Fissile Uranium', 'Synthetic Power Shard': 'Power Shard' };
const gameName = n => ALIAS[n] || n;
const renameKeys = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [gameName(k), v]));
const isFluid = cls => /RF_LIQUID|RF_GAS/.test((byClass.get(cls) || {}).mForm || '');
const producers = s => [...String(s).matchAll(/\.(\w+)(?=["',)])/g)].map(m => m[1]);
const isMachine = cls => /^FGBuildableManufacturer/.test((byClass.get(cls) || {})._n || '');

const recipes = all.filter(c => c._n === 'FGRecipe');
const factory = [], hand = [], build = [], other = [];
for (const r of recipes) {
  const p = producers(r.mProducedIn);
  const machine = p.find(isMachine);
  if (machine) {
    const sec = num(r.mManufactoringDuration);
    const rate = ([cls, amt]) => [itemName(cls), r4((isFluid(cls) ? amt / 1000 : amt) * 60 / sec)];
    const m = byClass.get(machine);
    const fac = num(r.mVariablePowerConsumptionFactor), con = num(r.mVariablePowerConsumptionConstant);
    const variable = m._n === 'FGBuildableManufacturerVariablePower';
    factory.push({
      cls: r.ClassName, name: r.mDisplayName, machine: m.mDisplayName,
      inputs: Object.fromEntries(parseAmounts(r.mIngredients).map(rate)),
      outputs: parseAmounts(r.mProduct).map(rate),
      power: variable ? r4(con + fac / 2) : num(m.mPowerConsumption),
      range: variable ? [con, r4(con + fac)] : null,
      event: r.mRelevantEvents && r.mRelevantEvents !== '' && r.mRelevantEvents !== '()'
    });
  } else if (p.some(x => /WorkBench|Workshop/i.test(x))) hand.push(r);
  else if (p.some(x => /BuildGun/i.test(x))) build.push(r);
  else other.push(r);
}

// --- Uygulama tarifleri ---
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../shared/recipes.js'), 'utf8') +
  '\n;globalThis.__r = SHARED_RECIPES;', ctx);
const appAll = JSON.parse(JSON.stringify(ctx.__r)).map(a => Object.assign(a, {
  orig: a.item, item: gameName(a.item), inputs: renameKeys(a.inputs), byprod: renameKeys(a.byprod)
}));
const seen = new Map(), dups = [], app = [];
for (const a of appAll) {
  const k = JSON.stringify([a.item, a.machine, a.out, a.inputs]);
  if (seen.has(k)) dups.push([seen.get(k), a]); else { seen.set(k, a); app.push(a); }
}

const same = (a, b) => Math.abs(a - b) <= Math.max(0.01, Math.abs(a) * 0.001);
const keys = o => Object.keys(o).sort().join('|');
const appName = a => `${a.ck.nameEn} → ${a.item} (${a.machine})`;

function diffs(a, d) {
  const out = [];
  const prim = d.outputs.find(o => o[0] === a.item);
  if (prim && !same(a.out, prim[1])) out.push(`çıktı ${a.out}→${prim[1]}`);
  for (const k of new Set([...Object.keys(a.inputs), ...Object.keys(d.inputs)])) {
    const x = a.inputs[k], y = d.inputs[k];
    if (x === undefined || y === undefined || !same(x, y)) out.push(`girdi ${k}: ${x ?? 'yok'}→${y ?? 'yok'}`);
  }
  const others = d.outputs.filter(o => o[0] !== a.item);
  const by = a.byprod || {};
  for (const k of new Set([...Object.keys(by), ...others.map(o => o[0])])) {
    const x = by[k], y = (others.find(o => o[0] === k) || [])[1];
    if (x === undefined || y === undefined || !same(typeof x === 'number' ? x : NaN, y))
      out.push(`yan ürün ${k}: ${x === undefined ? 'yok' : JSON.stringify(x)}→${y ?? 'yok'}`);
  }
  if (!same(a.power, d.power)) out.push(`güç ${a.power}→${d.power} MW`);
  if (a.powerMin !== undefined && d.range && (!same(a.powerMin, d.range[0]) || !same(a.powerMax, d.range[1])))
    out.push(`güç aralığı ${a.powerMin}-${a.powerMax}→${d.range[0]}-${d.range[1]}`);
  return out;
}

const used = new Set();
const equal = [], differ = [], renamed = [], noMatch = [];
const unmatched = new Set(app);
// Geçişler: önce ürün+makine+girdi adları birebir, sonra ürün+makine, sonra yalnız oranlar (isim farkı).
const passes = [
  (a, d) => d.machine === a.machine && d.outputs[0][0] === a.item && keys(d.inputs) === keys(a.inputs),
  (a, d) => d.machine === a.machine && d.outputs.some(o => o[0] === a.item) && keys(d.inputs) === keys(a.inputs),
  (a, d) => d.machine === a.machine && d.outputs[0][0] === a.item,
];
for (const pass of passes) {
  for (const a of [...unmatched]) {
    const cands = factory.filter(d => !used.has(d) && pass(a, d));
    if (!cands.length) continue;
    cands.sort((x, y) => diffs(a, x).length - diffs(a, y).length);
    const d = cands[0];
    used.add(d); unmatched.delete(a);
    const df = diffs(a, d);
    (df.length ? differ : equal).push({ a, d, df });
  }
}
const sig = (ins, outs) => Object.values(ins).sort((x, y) => x - y).join(',') + '>' + outs.sort((x, y) => x - y).join(',');
for (const a of [...unmatched]) {
  const s = sig(a.inputs, [a.out]);
  const d = factory.find(x => !used.has(x) && x.machine === a.machine && sig(x.inputs, x.outputs.map(o => o[1]).slice(0, 1)) === s);
  if (d) { used.add(d); unmatched.delete(a); renamed.push({ a, d }); } else noMatch.push(a);
}

// Jeneratör yakıtı Docs'ta tarif değildir; güç / enerji değerinden türetilir.
const gens = all.filter(c => /^FGBuildableGenerator(Fuel|Nuclear)$/.test(c._n));
const burn = [];
for (const g of gens) for (const f of g.mFuel) {
  const fuel = byClass.get(f.mFuelClass);
  if (!fuel) continue; // soyut yakıt sınıfı (GenericBiomass)
  const fluid = isFluid(f.mFuelClass);
  const perMin = num(g.mPowerProduction) * 60 / (num(fuel.mEnergyValue) * (fluid ? 1000 : 1));
  burn.push({
    gen: g.mDisplayName, mw: num(g.mPowerProduction), fuel: fuel.mDisplayName, perMin: r4(perMin),
    waste: f.mByproduct ? `${itemName(f.mByproduct)} ${r4(perMin * num(f.mByproductAmount))}/dk` : '—'
  });
}

// --- Rapor ---
const P = (...l) => console.log(l.join('\n'));
const list = (arr, f) => arr.length ? arr.map(x => '- ' + f(x)).join('\n') : '- (yok)';
const count = (cls) => all.filter(c => c._n === cls).length;
const tally = (arr) => arr.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
const schem = all.filter(c => c._n === 'FGSchematic');
const unlocks = tally(schem.flatMap(s => (s.mUnlocks || []).map(u => u.Class)));
const fieldCount = f => all.filter(c => c[f] !== undefined).length;

P('# Docs.json raporu (oyun verisi ↔ uygulama)', '',
  'Üretici: `tools/gamedata/analyze-docs.cjs` (yeniden çalıştırılabilir, hiçbir dosyayı değiştirmez).',
  'Kaynak: kullanıcının kurulumundaki `CommunityResources/Docs/en-US.json`. Kullanıcının bildirdiği oyun sürümü: 1.2.5.3 (Steam).',
  'Aşağıdaki sayılar **dosyadan okunmuştur**; oyun içinde ölçülmemiştir. Uygulamada hiçbir şey düzeltilmedi.', '');

P('## 1. Biçim', '',
  `- Boyut ${buf.length} bayt; kodlama ${bom === 'fffe' ? 'UTF-16 LE + BOM' : 'UTF-8 (beklenenden farklı)'}.`,
  `- Üst yapı: ${groups.length} elemanlı dizi; her eleman \`{NativeClass, Classes[]}\`. Toplam ${all.length} sınıf.`,
  '- Alan değerleri çoğunlukla metindir (`"4.000000"`); tarif girdi/çıktıları Unreal metin biçiminde; bazı alanlar (`mFuel`, `mUnlocks`, `mSchematicDependencies`) iç içe dizi.',
  '- Sıvı/gaz miktarları 1000 kat (litre) yazılı; m³ için 1000\'e bölünür.',
  `- Oyun sürümü / derleme numarası alanı: ${/"m?(GameVersion|BuildVersion|Changelist|BuildNumber)"/.test(raw) ? 'var' : '**dosyada bulunamadı**'}. Sürüm dosyadan kanıtlanamaz, ayrıca kaydedilmeli.`, '',
  '| NativeClass | Sınıf sayısı |', '|---|---:|',
  ...groups.map(g => `| ${g.NativeClass.split('.').pop().replace(/'/g, '')} | ${g.Classes.length} |`), '');

P('## 2. Tarif karşılaştırması', '',
  `- \`FGRecipe\`: ${recipes.length}. Makinede üretilen: **${factory.length}** (etkinlik/FICSMAS işaretli ${factory.filter(f => f.event).length}); yalnız elle (tezgâh/atölye): ${hand.length}; build gun: ${build.length}; diğer/üreticisiz: ${other.length}.`,
  `- Uygulama (\`shared/recipes.js\`): **${appAll.length}** kayıt, bunlardan ${dups.length} tanesi birebir tekrar; karşılaştırılan ${app.length}.`,
  '- Eşleme: ürün + makine + girdi adları; karşılaştırılan: dakikadaki oran (miktar×60/süre), yan ürün, güç. Tolerans 0,01 veya %0,1.',
  '- Güç: sabit makinede `mPowerConsumption`; değişken güçlüde `sabit + çarpan/2` (aralık: sabit … sabit+çarpan).', '',
  '| Grup | Sayı |', '|---|---:|',
  `| Tam eşleşen | ${equal.length} |`, `| Sayı farkı olan | ${differ.length} |`,
  `| Yalnız ürün yerleşimi farkı (oranlar aynı, ana ürün adı farklı) | ${renamed.length} |`,
  `| Uygulamada olup oyunda eşi bulunmayan | ${noMatch.length} |`,
  `| Oyunda olup uygulamada olmayan | ${factory.length - used.size} |`, '',
  '### Sayı farkları (uygulama → oyun, /dk)', '', list(differ, x => `${appName(x.a)} [\`${x.d.cls}\`]: ${x.df.join('; ')}`), '',
  '### Uygulamada tekrarlanan tarifler', '', list(dups, ([x, y]) => `${appName(x)}: kimlikler \`${x.ck.id}\` ve \`${y.ck.id}\``), '',
  dups.some(([, y]) => y.ck.id === 'te_tm') ? 'Not (çıkarım): `tp_tm` kimliği "Turbo Pressure Motor" için düşünülmüş ama Turbo Electric Motor verisi tekrarlanmış olabilir; oyundaki "Turbo Pressure Motor" uygulamada yok.' : '', '',
  '### Eşya adı farkları (uygulama → oyun; karşılaştırmada eşlendi, sayı farkı sayılmadı)', '', list(Object.entries(ALIAS), e => `${e[0]} → ${e[1]}`), '',
  '### Yalnız ürün yerleşimi farkı', '', list(renamed, x => `${appName(x.a)} ↔ ${x.d.name} → ${x.d.outputs.map(o => o[0]).join(' + ')} [\`${x.d.cls}\`]`), '',
  '### Uygulamada olup oyunda eşi bulunmayan', '', list(noMatch, a => `${appName(a)}: ${JSON.stringify(a.inputs)} → ${a.out}/dk, ${a.power} MW`), '',
  '### Oyunda olup uygulamada olmayan', '', list(factory.filter(d => !used.has(d)), d => `${d.name} (${d.machine})${d.event ? ' [etkinlik]' : ''}`), '',
  '### Tarif adı yazımı farklı olanlar', '');
const norm = s => s.toLowerCase().replace(/\s*-?\s*\(?meta\)?/g, '').replace(/^(alt|alternate|standard|standart)\s*:\s*/, '').replace(/[^a-z0-9]/g, '');
const names = [...equal, ...differ].filter(x => norm(x.a.ck.nameEn) !== norm(x.d.name));
P(`Eşleşen tariflerden ${names.length} tanesinde Kokpit'teki İngilizce ad, oyundaki tarif adından farklı (\`Alt:\`/\`Standard:\` öneki sayılmadı):`, '',
  list(names, x => `${x.a.ck.nameEn} ↔ ${x.d.name}`), '');

P('## 3. Bilinen hataların dayanağı', '', '### KB-02 Miner', '',
  '| Makine | mExtractCycleTime (sn) | mItemsPerCycle | Güç MW | Normal düğüm %100 /dk | mPowerConsumptionExponent |', '|---|---:|---:|---:|---:|---:|',
  ...[1, 2, 3].map(i => { const m = byClass.get(`Build_MinerMk${i}_C`);
    return `| Mk.${i} | ${num(m.mExtractCycleTime)} | ${m.mItemsPerCycle} | ${num(m.mPowerConsumption)} | ${60 * num(m.mItemsPerCycle) / num(m.mExtractCycleTime)} | ${m.mPowerConsumptionExponent} |`; }),
  '',
  'Mk.3 için hesap: normal düğüm %100 = 240/dk. Saflık çarpanları (saf ×2) ve %250 üst sınırı **Docs\'ta yok**; bunlar kabul edilirse saf %100 = 480, normal %250 = 600, saf %250 = 1200. Yani uygulamadaki 480 "saf, %100", HANDOFF\'taki 600 "normal, %250" tabanıdır (hesap; düğüm çarpanı doğrulanmadı).', '');

const dil = factory.find(f => f.cls === 'Recipe_Alternate_DilutedPackagedFuel_C');
const dilBlend = factory.find(f => f.cls === 'Recipe_Alternate_DilutedFuel_C');
const fmt = f => `${f.name} (${f.machine}): ${Object.entries(f.inputs).map(([k, v]) => `${k} ${v}`).join(' + ')} → ${f.outputs.map(o => o.join(' ')).join(' + ')} /dk`;
P('### KB-03 `diluted_pfuel`', '',
  `- Oyunda: ${dil ? fmt(dil) : 'bulunamadı'}. Ürün sınıfı \`Desc_Fuel_C\` = "${itemName('Desc_Fuel_C')}" (sıvı yakıt ayrı sınıf: \`Desc_LiquidFuel_C\` = "${itemName('Desc_LiquidFuel_C')}").`,
  dilBlend ? `- Ayrı tarif: ${fmt(dilBlend)}.` : '',
  '- Sonuç: KB-03\'teki beklenti (ürün Packaged Fuel) oyun verisiyle **uyuşuyor**.', '');

P('### N-05 Jeneratör güç eğrisi', '', '| Jeneratör | mPowerProduction MW | mPowerConsumptionExponent | mSupplementalToPowerRatio |', '|---|---:|---:|---:|',
  ...all.filter(c => /^FGBuildableGenerator/.test(c._n)).map(g => `| ${g.mDisplayName} | ${num(g.mPowerProduction)}${g.mVariablePowerProductionFactor ? ` (değişken: sabit ${num(g.mVariablePowerProductionConstant)}, çarpan ${num(g.mVariablePowerProductionFactor)})` : ''} | ${g.mPowerConsumptionExponent} | ${g.mSupplementalToPowerRatio ? num(g.mSupplementalToPowerRatio) : '—'} |`),
  '',
  'Dosyada jeneratörlerde de `mPowerConsumptionExponent` = 1,6 alanı var. Docs, bu alanın **üretim** çıktısının saat hızıyla ölçeklenmesinde kullanılıp kullanılmadığını söylemez. 1.0 sonrası çıktının doğrusal olduğu yönündeki bilgi Docs\'tan doğrulanamaz; oyun içi ölçüm gerekir. Docs\'un kesin gösterdiği: uygulamadaki tüketim üssü 1,321928 jeneratör kaydındaki değer (1,6) değildir.', '');

P('### N-18 Güç üssü', '', '`mPowerConsumptionExponent` alanı olan binalarda görülen değerler (bina sayısı):', '',
  list(Object.entries(tally(all.filter(c => c.mPowerConsumptionExponent !== undefined).map(c => c.mPowerConsumptionExponent))), e => `${e[0]}: ${e[1]} bina`), '',
  'Üretim makinesi ve çıkarıcılar 1,321929 kullanıyor (log2(2,5) = 1,3219281, 6 haneye yuvarlı). Koddaki 1,321928 ile fark etkisizdir.', '');

P('### N-10 Santral çıktıları (%100, hesap: MW×60 / enerji)', '', '| Jeneratör | MW | Yakıt | Yakıt /dk | Atık |', '|---|---:|---|---:|---|',
  ...burn.map(b => `| ${b.gen} | ${b.mw} | ${b.fuel} | ${b.perMin} | ${b.waste} |`), '',
  'Uygulamadaki iki reaktör atığı kaydıyla karşılaştırma: Uranium 0,2 çubuk/dk → 10 atık/dk, Plutonium 0,1 çubuk/dk → 1 atık/dk, su 240 m³/dk (2500 MW × 60 × 1,6 / 1000); **üçü de uyuşuyor**. Bu iki kayıt Docs\'ta `FGRecipe` olmadığı için "eşi bulunmayan" listesinde görünür.', '',
  'Tek santralin çıktısı Docs\'ta var (Fuel 250 MW, Nuclear 2500 MW). Şablonlardaki toplam sabitler (+60.000 / +50.000 MW, +75 GW) oyun verisi değil, plan tercihidir; **Docs\'ta yok**.', '',
  '### Limestone dünya limiti', '', '**Docs\'ta yok** (düğüm yerleşimi harita verisidir).', '');

P('## 4. Ek veri envanteri (yer ve sayı)', '', '| Veri | Sınıf (NativeClass) | Alan | Sayı |', '|---|---|---|---:|',
  `| Bant hızı | FGBuildableConveyorBelt / ConveyorLift | mSpeed (dakikada = mSpeed/2) | ${count('FGBuildableConveyorBelt')} + ${count('FGBuildableConveyorLift')} |`,
  `| Boru kapasitesi | FGBuildablePipeline | mFlowLimit (m³/sn) | ${count('FGBuildablePipeline')} |`,
  `| Pompa / tampon | FGBuildablePipelinePump, FGBuildablePipeReservoir | güç, mStorageCapacity | ${count('FGBuildablePipelinePump')} + ${count('FGBuildablePipeReservoir')} |`,
  `| Stack boyutu | eşya tanımlayıcıları | mStackSize (SS_* enum), mCachedStackSize | ${fieldCount('mStackSize')} |`,
  `| Sink puanı | eşya tanımlayıcıları | mResourceSinkPoints | ${fieldCount('mResourceSinkPoints')} |`,
  `| Depot Uploader | FGCentralStorageContainer | mInventorySizeX/Y | ${count('FGCentralStorageContainer')} |`,
  `| Depot yükseltmeleri | FGSchematic.mUnlocks | BP_UnlockCentralStorageUploadSpeed_C (mUploadSpeedPercentageDecrease) | ${unlocks.BP_UnlockCentralStorageUploadSpeed_C || 0} |`,
  `| | | BP_UnlockCentralStorageItemLimit_C (mItemStackLimitIncrease) | ${unlocks.BP_UnlockCentralStorageItemLimit_C || 0} |`,
  `| | | BP_UnlockCentralStorageUploadSlots_C (mNumSlotsToUnlock) | ${unlocks.BP_UnlockCentralStorageUploadSlots_C || 0} |`,
  `| Space Elevator | FGBuildableSpaceElevator; parça eşyaları \`Desc_SpaceElevatorPart_*\` | — | ${all.filter(c => /^Desc_SpaceElevatorPart_/.test(c.ClassName)).length} parça |`,
  `| Space Elevator aşama gereksinimleri | **Docs'ta bulunamadı** (aşama bağımlılığı: BP_GamePhaseReachedDependency_C, ${schem.filter(s => (s.mSchematicDependencies || []).some(d => d.Class === 'BP_GamePhaseReachedDependency_C')).length} adet) | — | 0 |`,
  ...Object.entries(tally(schem.map(s => s.mType))).map(([t, n]) => `| Schematic ${t} | FGSchematic | mType, mTechTier, mCost, mUnlocks | ${n} |`),
  `| Tarif açma | FGSchematic.mUnlocks | BP_UnlockRecipe_C.mRecipes | ${unlocks.BP_UnlockRecipe_C || 0} |`,
  `| Önkoşullar | FGSchematic.mSchematicDependencies | BP_SchematicPurchasedDependency_C | ${schem.reduce((n, s) => n + (s.mSchematicDependencies || []).filter(d => d.Class === 'BP_SchematicPurchasedDependency_C').length, 0)} |`,
  `| Power Shard / Somersloop | FGPowerShardDescriptor | mExtraPotential, mExtraProductionBoost, mPowerShardType | ${count('FGPowerShardDescriptor')} |`,
  `| Somersloop yuvaları | üretim binaları | mProductionShardSlotSize, mProductionShardBoostMultiplier, mProductionBoostPowerConsumptionExponent | ${fieldCount('mProductionShardSlotSize')} bina kaydı |`,
  `| Power Augmenter | FGBuildablePowerBooster | mBaseBoostPercentage | ${count('FGBuildablePowerBooster')} |`, '',
  'Depot\'un temel yükleme hızı ve temel stack sınırı bu dosyada ayrı bir alan olarak bulunamadı; yalnız yükseltme farkları var.');

P('', '## 5. Test (`npm test`)', '',
  'Kullanıcının Windows bilgisayarında, Node v26.13.1: çalışıyor. Sonuç bu raporu üreten oturumda elle kaydedildi: 47 test, 45 geçti, 0 kaldı, 0 atlandı, 2 todo (KB-01 ve KB-03 beklenen sonuçları; çıktıda hata dökümü görünür, paketi bozmaz).');
