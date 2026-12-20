// Kayıt çıkarıcı: ayrıştırıcı biçimindeki küçük sahte kayıtla (her zaman) ve varsa gerçek yerel .sav ile (veri-ham/, gitignore'lu).
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const S = require('../shared/core/save.js'), D = require('../shared/data/gamedata.js'), C = require('../shared/data/collectibles.js'), DP = require('../shared/data/depot.js');
const ref = p => ({ value: { pathName: p } }), num = v => ({ value: v });
const stack = (item, n) => ({ properties: { Item: { value: { itemReference: { pathName: '/G/' + item + '.' + item } } }, NumItems: num(n) } });
const fake = () => ({ header: { buildVersion: 588266, saveVersion: 60, playDurationSeconds: 10, sessionName: 'GİZLİ-OTURUM', saveName: 'GİZLİ-KAYIT' }, levels: { L: {
  collectables: [{ pathName: 'Persistent_Level:PersistentLevel.' + C.items.find(i => i[0] === 'sloop')[4] }],
  objects: [
    { typePath: '/x/BP_SchematicManager.BP_SchematicManager_C', instanceName: 'sm', properties: { mPurchasedSchematics: { values: [{ pathName: '/S/Research_Alien_CentralUploadBoost_02_C.Research_Alien_CentralUploadBoost_02_C' }, { pathName: '/S/Research_Alien_CentralStackExpansion_03_C.Research_Alien_CentralStackExpansion_03_C' }] } } },
    { typePath: '/Script/FactoryGame.FGRecipeManager', instanceName: 'rm', properties: { mAvailableRecipes: { values: [{ pathName: '/R/Recipe_IronPlate_C.Recipe_IronPlate_C' }] } } },
    { typePath: '/x/Char_Player.Char_Player_C', instanceName: 'pl', transform: { translation: { x: 1, y: 2, z: 3 } }, properties: { mInventory: ref('inv') } },
    { typePath: '', instanceName: 'inv', properties: { mInventoryStacks: { values: [stack('Desc_WAT1_C', 7), stack('Desc_IronPlate_C', 0)] } } },
    { typePath: '/x/Build_SmelterMk1.Build_SmelterMk1_C', instanceName: 'b1', transform: { translation: { x: 10.4, y: 20, z: 0 } }, properties: { mCurrentRecipe: ref('/R/Recipe_IngotIron.Recipe_IngotIron_C'), mCurrentPotential: num(0.6), mCurrentProductionBoost: num(2) } }
  ] } } });
test('sahte kayıttan alanlar okunur; kişisel ad çıktıya girmez', () => {
  const ex = S.extract(fake());
  assert.equal(ex.ok, true); assert.equal(ex.build, 588266);
  assert.deepEqual(ex.player.inventory, { Desc_WAT1_C: 7 });
  assert.equal(ex.buildings[0].clock, 0.6); assert.equal(ex.buildings[0].boost, 2); assert.deepEqual(ex.machineCounts, { Build_SmelterMk1_C: 1 });
  assert.ok(!JSON.stringify(ex).includes('GİZLİ'));
  assert.ok(ex.unknown.includes('depot') && ex.unknown.includes('phase'), 'olmayan alan bilinmiyor diye işaretlenir, uydurulmaz');
});
test('özet: Depot kademesi, toplananlar ve en yakın toplanmamış Somersloop', () => {
  const ex = S.extract(fake()), sm = S.summarize(ex, D, C, DP);
  assert.deepEqual(sm.depot, { uploadPerMin: 60, stacks: 4 }); assert.equal(sm.collectedByType.sloop, 1);
  const near = S.nearestUncollected(C.items, sm.collected, 'sloop', ex.player, 3);
  assert.equal(near.length, 3); assert.ok(near[0].dKm <= near[1].dKm);
  assert.ok(!near.some(n => sm.collected['sloop:' + n.x + ',' + n.y]));
});
test('bozuk giriş hata verir, çökmez', () => { assert.equal(S.extract({}).ok, false); assert.equal(S.extract(null).ok, false); });
const sav = path.join(__dirname, '../veri-ham/oyun/guncel.sav'), bundle = path.join(__dirname, '../assets/vendor/sf-save-parser.js');
test('gerçek kayıt (yerel dosya varsa)', { skip: !fs.existsSync(sav) }, () => {
  const P = new Function(fs.readFileSync(bundle, 'utf8') + ';return SFSaveParser')(), b = fs.readFileSync(sav);
  const ex = S.extract(P.Parser.ParseSave('k', b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), sm = S.summarize(ex, D, C, DP);
  assert.equal(ex.build, 588266); assert.equal(ex.nodePurity, 'NPS_AllPure'); assert.deepEqual(ex.unknown, []); assert.ok(ex.buildings.length > 500);
  assert.ok(ex.extractors.length > 50 && ex.generators.length > 50); assert.ok(sm.usedNodes.length > 20, 'kurulu çıkarıcılar düğüme eşlendi'); assert.ok(sm.installedMW > 1000 && sm.plants.Build_GeneratorFuel_C > 0);
  assert.ok(sm.altOpen.length + sm.altClosed.length === D.recipes.filter(r => r.alt).length && sm.altOpen.length > 0);
  assert.equal(sm.collectedByType.harddrive, ex.lootedDropPods, 'açılmış her kapsül (GUID ile) haritadaki bir Hard Drive konumuna eşlendi');
});
test('Hard Drive: kapsül GUID\'i isim eşleşmese de konuma eşlenir', () => {
  const hd = C.items.filter(i => i[0] === 'harddrive'); assert.ok(hd.length === 118 && hd.every(i => /^[0-9A-F]{8}(-[0-9A-F]{8}){3}$/.test(i[5])), 'her Hard Drive satırında GUID var');
  const ex = S.extract(fake()); ex.collectedNames = []; ex.lootedGuids = [hd[0][5], hd[1][5]]; const sm = S.summarize(ex, D, C, DP);
  assert.equal(sm.collectedByType.harddrive, 2);
});
test('save.clusters: yakın binalar tek kümede, uzak olan ayrı; makine türü sayımı', () => {
  const S = require('../shared/core/save.js'), b = (x, y, machine) => ({ machine, x, y }), c = S.clusters([b(0, 0, 'A'), b(10000, 0, 'A'), b(20000, 5000, 'B'), b(900000, 0, 'A'), { machine: 'A', x: null, y: null }], 30000);
  assert.equal(c.length, 2); assert.equal(c[0].n, 3); assert.deepEqual(c[0].machines, { A: 2, B: 1 }); assert.equal(c[1].n, 1);
});
