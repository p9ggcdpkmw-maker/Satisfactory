# Aşama 0: Mevcut sistem teknik envanteri

Durum: 15 Aralık 2026 deposu (`main`). Yöntem: kaynak kod okundu, hesaplama davranışı Node'da çalıştırılıp ölçüldü (`tests/`). Etiketler: **[okundu]** kodda görüldü, **[ölçüldü]** testle yeniden üretildi, **[doğrulanmadı]** oyun/wiki karşısında kanıtı yok.

## 1. Genel yapı

| Parça | Dosyalar | Rol |
|---|---|---|
| Kabuk | `index.html`, `assets/shell.js`, `assets/shell.css` | İki iframe sekmesi (Oto-Pilot, Kokpit) ve birleşik yedek/yükleme |
| Oto-Pilot | `autopilot/index.html`, `autopilot/js/01..12, 99`, `style.css` | Hedeften zincir, 28 şablon, bölgesel kurulum, analiz |
| Kokpit | `cockpit/index.html`, `cockpit/js/app.js`, `bridge.js`, `style.css` | Hedeften zincir, canlı tarif/clock editörü, biyom tuvali, tam tarif listesi |
| Ortak veri | `shared/recipes.js` (203 tarif), `shared/machines.js` (15 makine) | İki uygulamanın tek tarif kaynağı |
| Denetim | `tools/audit/` | Wiki ile veri karşılaştırma, tarayıcı açılış testi (repo testi değil) |
| Test (yeni, Aşama 0) | `tests/`, `package.json` | Node test koşucusu, altın kayıtlar |

Teknoloji [okundu]: düz JavaScript, build adımı yok, Tailwind ve fontlar CDN. Uygulamalar iframe içinde ayrı sayfalar; birbirine yalnızca `window.__satisfactoryExport/Import` ile bağlı.

## 2. Oto-Pilot

### 2.1 Hesaplama davranışı (`autopilot/js/06-uretim-motoru.js`, 260 satır) [okundu, ölçüldü]
- Girdi: `state.targets` (ürün → /dk), `recipeStrategy` (META/STD), `recipeOverrides`, `smartSynergy`, `selectedTemplates`, `templateBiomeOverrides`, `regionalSource` (BOTH/AUTO/TPL).
- Tarif seçimi: önce kullanıcı geçersiz kılması, sonra STD ise `isStd`, aksi halde `isMeta`. Bayraklar elle yazılmış (74 META, 74 STD) [ölçüldü].
- Zincir: özyinelemeli `resolveDemand`; hammadde = `RAW_EXTRACTORS` anahtarı. Kesme eşiği 0,00001. Döngü/derinlik koruması yok.
- Sinerji: hazır şablon çıktıları havuzdan düşülür (ürün bazında, ilk gelen alır).
- Makine: `exact = net/out`, `ceil = ceil(exact - 0,0001)`, `saat = exact/ceil`. Güç: `ceil * recipeMW * saat^1,321928`.
- Çıkarıcılar: `rate / ext.rate` (Miner Mk.3 480, Oil 240, Water 120, Nitrogen 600), güç `MACHINES_DB.mw` (yoksa 30) ile aynı eğri.
- Şablonlar: sabit `powerMW`, `powerGenMW`, `machines`, `inputs`, `outputs`; saat hızı yok.
- Çıktı: üretim, makine, güç, hammadde, biyom bazlı fabrika ve aktarım listesi (`mergedTransfers`).
- Yan ürün: **hesaba katılmıyor**; `buildAutopilotRecipes` `byprod` alanını aktarmıyor. Yan ürün uyarıları sabit metin [okundu].
- Saat hızı kullanıcı girdisi yok. Somersloop, Power Shard, oyun modu çarpanı yok.

### 2.2 Hesabın arayüze sızdığı yerler [okundu]
- `08-sekme-render.js`: zincir tablosunda satır MW = `exactM * recipeMW` (doğrusal), plan toplamı ise `saat^1,321928` eğrisi kullanıyor. Aynı ürün için iki farklı güç değeri üretilebilir (N-06).
- `10-bolgesel-kurulum.js`: bölge başına çıkarıcı sayısı render içinde tekrar hesaplanıyor; taşıma aracı kuralı `oran > 250 ise Tren, değilse Drone` (kapasite modeli yok).
- `11-dogrulama.js`: makine satırı gücü, otomatik kısım için tarife özgü, şablon kısmı için makine ortalaması; güç açığı önerisi sabit `+60.000 MW` / `+50.000 MW` sabitleriyle; denetim listesi `slice(0, 60)` ile kesiliyor.

### 2.3 Özellikler (arayüz) [okundu]
Hedef ızgarası (`TARGET_ITEMS_LIST`, 16 ürün), senaryo düğmeleri (p5_1, p5_2, p5_5, rod2), META/STD seçimi, akıllı sinerji, ürün bazında tarif geçersiz kılma ve sıfırlama, zincir tablosu, 28 hazır fabrika (kategori filtresi, adet, biyom geçersiz kılma, "önerilen 8 çekirdek", "hepsini ekle", temizle), bölgesel kurulum (biyom kartları, kurulum adımı tamamlama, aktarımlar), analiz (güç dengesi, makine tablosu, dünya hammadde kapasitesi), tarif/manuel eşya denetimi (arama, AUTO/MANUAL filtre), TR/EN/ikili dil, JSON dışa/içe aktarma, HUD özeti.

### 2.4 Kalıcılık [okundu]
`localStorage["ficsit_1_1_exact_bilingual_v3"]` = tüm `state`. Yükleme: sığ birleştirme `{...state, ...saved}`. JSON içe aktarma da sığ birleştirme, şema doğrulaması yok (N-13). Alanlar: `lang, bilingualLabels, activeTab, recipeStrategy, smartSynergy, regionalSource, targets, recipeOverrides, selectedTemplates, templateBiomeOverrides, completedSteps`.

## 3. Kokpit

### 3.1 Hesaplama davranışı (`cockpit/js/app.js` `recalculate`, 723 satır dosya) [okundu, ölçüldü]
- Hesap ve çizim aynı fonksiyonda iç içe; sonuçlar yalnızca çizilen HTML'e yazılıyor (testler bu yüzden ekrandaki değerleri okuyor).
- Tarif seçimi: kullanıcı geçersiz kılması, `meta` modunda `meta` bayraklı, `std` modunda ilk `alt` olmayan tarif.
- Zincir: `walkDemand`, hammadde = `ITEMS[x].raw`; eşik 0,0001; derinlik 40 ve `path.includes` ile döngü koruması var. Şablon çıktıları ürün bazında düşülür (`chk-deduct` kutusu).
- Saat: ürün başına taban saat (`customClocks`, tam sayı %), `effOut = out * taban`, `exact = oran/effOut`, `whole = ceil(exact - 0,0001)`; gerçek saat `(exact/whole)*taban` **1 ondalığa yuvarlanıp** (`toFixed(1)`) güce giriyor (N-02).
- Güç: `whole * power * saat^1,321928`. Hammadde çıkarıcı makine ve güç **hesaba katılmıyor** (N-01). Şablon gücü sabit `mw` (negatif = üretim).
- Yan ürün: yalnızca etiket olarak gösterilir, düşülmez.
- Dünya limitleri `RESOURCE_CAPS` (12 kaynak; Water yok), Limestone 69.300.

### 3.2 Özellikler [okundu]
Hedef ızgarası (`TARGET_ITEMS`, 18 ürün), hazır ayarlar (endgame2, nuclear, rocketfuel, rod2), META/STD, canlı tarif/saat/biyom editörü (ürün bazında), biyom ve tren tuvali (6 biyom, görev tamamlama), akış tablosu, 28 hazır tesis (katalog Oto-Pilot'unkinden **farklı**, N-12), dünya hammadde çubukları, tam tarif ansiklopedisi (arama, STD/ALT filtre), manuel eşya tablosu (17 satır), TR/EN/ikili dil, sıfırla.

### 3.3 Kalıcılık [okundu]
`localStorage["satisfactory_unified_cockpit_v1"]`; alanlar `currentLang, recipeMode, activeCanvasMode, targets, customRecipes, customClocks, customBiomes, inspectedItem, selectedTemplates, templateBiomes, completedTasks`. Birleşik yedek `kind: "kokpit"`, `version: 1`.

## 4. Kabuk ve yedek [okundu]
`backupAll` etkin sekmeyi iframe'den, diğerini `localStorage`'dan okur ve tek JSON yazar (`format: "SatisfactoryUnifiedBackup"`, `version: 1`). Geri yükleme doğrudan `localStorage`'a yazar; ilgili sekme açılınca yüklenir.

## 5. Ortak veri [okundu, ölçüldü]
`shared/recipes.js`: 203 tarif; her kayıtta `ck` (hepsinde) ve `ap` (113'ünde). 23 tarifte `byprod`. Güç üssü 1,321928 dört yerde sabit (Oto-Pilot 2, Kokpit 2). `shared/machines.js`: 15 makine, 3'ünde `mwMin/mwMax`.

## 6. İnceleme kapsamı ve boşluklar
Tam okundu: `06`, `05`, `03`, `11`, `12`, `99`, `shared/machines.js`, `cockpit/js/app.js`, `bridge.js`, `shell.js`, `shared/recipes.js` yapısı ve dönüştürücü fonksiyonlar.
Kısmen okundu (hesapla ilgili satırlar): `08`, `09`, `10`.
**Okunmadı veya ayrıntılı incelenmedi** (tamamlandı sayılmaz): `01-sozluk-i18n.js` (metin sözlüğü, `BIOMES_DB`, `ITEMS_I18N` içeriği), `07-dil-anahtari.js`, `04-sablonlar.js` şablon verilerinin tek tek doğruluğu, HTML şablonları ve CSS, `tools/audit` betik içeriği (yalnızca README okundu), tarayıcıda görsel davranış (Playwright testi bu aşamada çalıştırılmadı).
