// BİLİNEN HATA KAYDI (test olarak). Her hata için iki test:
//  1) "bugünkü davranış": hatalı davranış korunur (motorlara dokunulmaz). Düzeltilirse bu test kırılır ve fark raporlanır.
//  2) "beklenen": todo olarak işaretli; düzeltme kullanıcı onayına kadar BEKLER. Onaylanınca todo kaldırılır.
// Ayrıntı: docs/faz0/BILINEN-HATALAR.md
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadAutopilot } = require('./helpers/load-autopilot');
const { loadCockpit } = require('./helpers/load-cockpit');
const { runAutopilot, runCockpit } = require('./helpers/run-engines');

const ap = loadAutopilot();
const { ck } = loadCockpit();
const TODO = 'düzeltme kullanıcı onayı bekliyor (C7)';

// KB-01 Limestone dünya limiti
test('KB-01 düzeltildi: Limestone limiti iki motorda 69300 (dayanak: düğüm verisi, çarpan toplamı 115,5 x 600; shared/data/nodes.js)', () => {
  assert.equal(ap.WORLD_MAX_CAPS['Limestone'].max, 69300);
  assert.equal(ck.RESOURCE_CAPS['Limestone'], 69300);
  const N = require('../shared/data/nodes.js'), m = { impure: 0.5, normal: 1, pure: 2 };
  const sum = N.nodes.filter(n => n[0] === 'Desc_Stone_C' && n[2] === 'node').reduce((s, n) => s + m[n[1]], 0);
  assert.equal(sum * 600, 69300);
});

// KB-02 Miner hız tabanı
test('KB-02 bugünkü: Oto-Pilot Miner Mk.3 hızı 480/dk (saf düğüm, %100 varsayımı), tabanı kodda etiketli değil', () => {
  assert.equal(ap.RAW_EXTRACTORS['Iron Ore'].rate, 480);
});
// Beklenen değer belirsiz: wiki "Maximum per min" 600 (Mk.3 + %250) ile 480 farklı tabanlar. Hangi tabanın seçileceği kullanıcı kararı.

// KB-03 diluted_pfuel yanlış ürünün altında
test('KB-03 düzeltildi: "diluted_pfuel" "Packaged Fuel" ürününün altında (dayanak: Docs.json 1.2.x, Desc_Fuel_C = Packaged Fuel)', () => {
  assert.ok((ck.RECIPES['Packaged Fuel'] || []).some(r => r.id === 'diluted_pfuel'));
  assert.ok(!(ck.RECIPES['Fuel'] || []).some(r => r.id === 'diluted_pfuel'));
});

// KB-04 şablon güç değerleri
test('KB-04 bugünkü: iki motorun şablon güç tabloları aynı değil (ayrı elle yazılmış)', () => {
  const apMW = ap.FACTORY_TEMPLATES_28.map(t => t.powerMW - t.powerGenMW);
  const ckMW = ck.TEMPLATES.map(t => t.mw);
  assert.notDeepEqual(apMW, ckMW);
});

// KB-05 Oto-Pilot tarif kapsamı
test('KB-05 bugünkü: Oto-Pilot, ortak 203 tarifin yalnızca 113 tanesini kullanıyor', () => {
  assert.equal(ap.SHARED_RECIPES.filter(r => r.ap).length, 113);
});

// KB-06 META/STD bayrakları: data-invariants.test.js içinde kayıtlı.

// N-01 Kokpit çıkarıcı makine ve güç saymıyor
test('N-01 bugünkü: Kokpit toplam makine/güç hesabına hammadde çıkarıcılarını katmıyor, Oto-Pilot katıyor', () => {
  const c = { ap: { targets: { 'Iron Ingot': 30 }, recipeStrategy: 'STD' }, ck: { targets: { 'Iron Ingot': 30 }, recipeMode: 'std' } };
  const a = runAutopilot(c), k = runCockpit(c);
  assert.ok(Object.keys(a.ceilMachines).includes('Miner Mk.3'));
  assert.equal(k.telemetry[0], '1'); // yalnızca Smelter
});

// N-02 Kokpit saat hızını 1 ondalığa yuvarlayıp güce yuvarlanmış değerle girer
test('N-02 bugünkü: Kokpit saat hızı toFixed(1) ile yuvarlanıyor (Oto-Pilot yuvarlamıyor)', () => {
  const fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, '../cockpit/js/app.js'), 'utf8');
  assert.match(src, /actualClk = \(\(exactM \/ wholeM\) \* \(clk \* 100\)\)\.toFixed\(1\)/);
});

// N-03 yan ürünler hiçbir hesapta düşülmüyor
test('N-03 bugünkü: Oto-Pilot tarif yapısı yan ürün (byprod) alanını taşımıyor; Kokpit yalnızca gösteriyor', () => {
  const anyAp = Object.values(ap.RECIPES_MULTI).flatMap(e => e.recipes);
  assert.ok(anyAp.every(r => r.byprod === undefined));
  assert.ok(ap.SHARED_RECIPES.some(r => r.byprod)); // veri var, Oto-Pilot'a aktarılmıyor
});

// N-04 Oto-Pilot döngü koruması yok (Kokpit'te var)
test('N-04 bugünkü: Oto-Pilot resolveDemand döngü/derinlik koruması içermiyor', () => {
  const fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, '../autopilot/js/06-uretim-motoru.js'), 'utf8');
  assert.ok(!/depth|path\.includes/.test(src));
});

// N-05 üretim (negatif güç) tarifleri tüketim eğrisiyle ölçekleniyor
test('N-05 bugünkü: reaktör tarifleri güç alanında negatif değer taşıyor ve motorlar bunu da clock^1.321928 ile ölçekliyor (jeneratör eğrisi doğrulanmadı)', () => {
  const neg = ap.SHARED_RECIPES.filter(r => r.power < 0);
  assert.deepEqual(Array.from(neg, r => r.item).sort(), ['Plutonium Waste', 'Uranium Waste']);
  const c = { ck: { targets: { 'Uranium Waste': 7 }, recipeMode: 'std' } };
  const k = runCockpit(c);
  assert.ok(k.items['Uranium Waste'].mw < 0);
});

// Aşağıdakiler kod okunarak bulunan ek bulgulardır (kaynak metin kontrolü). Düzeltilirse test kırılır ve fark raporlanır.
const fs = require('fs');
const pth = require('path');
const src = f => fs.readFileSync(pth.join(__dirname, '..', f), 'utf8');

test('N-06 bugünkü: Oto-Pilot zincir tablosu satır gücünü doğrusal (exactM * recipeMW) hesaplıyor, plan toplamı saat eğrisi kullanıyor', () => {
  assert.match(src('autopilot/js/08-sekme-render.js'), /const mw = exactM \* recipeMW\(activeRec\);/);
  const c = { ap: { targets: { 'AI Expansion Server': 2 }, recipeStrategy: 'STD' } };
  const row = runAutopilot(c).items['AI Expansion Server'];
  assert.notEqual(row.exact * 1000, row.mw); // 0,5 makine: doğrusal 500 MW, eğri ~400 MW
});

test('N-07 bugünkü: Oto-Pilot bölgesel sekmesi çıkarıcı sayısını render içinde yeniden hesaplıyor', () => {
  assert.match(src('autopilot/js/10-bolgesel-kurulum.js'), /Math\.ceil\(\(rv \/ ext\.rate\) - 0\.0001\)/);
});

test('N-08 bugünkü: taşıma aracı kuralı sabit eşik (oran > 250 Tren, değilse Drone), kapasite modeli yok', () => {
  assert.match(src('autopilot/js/10-bolgesel-kurulum.js'), /tr\.rate > 250/);
});

test('N-09 bugünkü: makine tablosu satır gücü otomatik kısım için tarife özgü, şablon kısmı için makine ortalaması', () => {
  assert.match(src('autopilot/js/11-dogrulama.js'), /Math\.max\(0, exactCount - autoEx\) \* unitMW/);
});

test('N-10 bugünkü: güç açığı önerisi sabit +60.000 / +50.000 MW sabitleri kullanıyor (kaynak yok); Kokpit şablonunda Roket Yakıtı santrali +75 GW', () => {
  assert.match(src('autopilot/js/11-dogrulama.js'), /deficitMW \/ 60000/);
  assert.match(src('autopilot/js/11-dogrulama.js'), /deficitMW \/ 50000/);
  assert.equal(ck.TEMPLATES.find(t => t.id === 't15').mw, -75000);
});

test('N-11 bugünkü: Oto-Pilot tarif denetim listesi ilk 60 kartla kesiliyor', () => {
  assert.match(src('autopilot/js/11-dogrulama.js'), /cards\.slice\(0, 60\)/);
});

test('N-12 bugünkü: iki motorun 28 şablonluk kataloğu farklı içerik, farklı kimlik ve farklı çekirdek kümesi', () => {
  const apIds = ap.FACTORY_TEMPLATES_28.map(t => String(t.id));
  const ckIds = ck.TEMPLATES.map(t => t.id);
  assert.notDeepEqual(apIds, ckIds);
  assert.equal(ap.FACTORY_TEMPLATES_28.filter(t => t.isCore).length, 8);
  assert.equal(ck.TEMPLATES.filter(t => t.core).length, 8);
});

test('N-13 bugünkü: Oto-Pilot yükleme ve içe aktarma sığ birleştirme yapıyor, şema doğrulaması yok', () => {
  assert.match(src('autopilot/js/05-durum-state.js'), /state = \{ \.\.\.state, \.\.\.saved \}/);
  assert.match(src('autopilot/js/12-ana-render-yedek.js'), /state = \{ \.\.\.state, \.\.\.imported \}/);
});

test('N-14 bugünkü: talep kesme eşiği Oto-Pilot 0,00001, Kokpit 0,0001', () => {
  assert.match(src('autopilot/js/06-uretim-motoru.js'), /neededRate <= 0\.00001/);
  assert.match(src('cockpit/js/app.js'), /rate <= 0\.0001\) return/);
});

test('N-15 bugünkü: depolama anahtarları sabit ve "1_1" içeriyor; göç sırasında DEĞİŞTİRİLMEMELİ', () => {
  assert.match(src('autopilot/js/05-durum-state.js'), /ficsit_1_1_exact_bilingual_v3/);
  assert.match(src('cockpit/js/bridge.js'), /satisfactory_unified_cockpit_v1/);
});

test('N-16 bugünkü: STD stratejisinde tek tarif farkı Ficsite Ingot (Oto-Pilot std 15/dk, Kokpit std_fing_alu 30/dk)', () => {
  const a = loadAutopilot(); a.state = { ...a.state, recipeStrategy: 'STD', recipeOverrides: {} };
  const { ck: k } = loadCockpit(); k.setInputs({ recipeMode: 'std', customRecipes: {} });
  assert.equal(a.getActiveRecipeForItem('Ficsite Ingot').out, 15);
  assert.equal(k.getChosenRecipe('Ficsite Ingot').out, 30);
});
