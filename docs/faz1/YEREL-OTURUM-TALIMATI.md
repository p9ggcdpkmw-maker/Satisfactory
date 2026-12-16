# Yerel oturum talimatı (kullanıcının Windows bilgisayarında çalışan Claude için)

Bu belge, bulut oturumunun erişemediği ham oyun dosyalarını **kullanıcının bilgisayarında** inceleyip repoya yalnızca **türetilmiş, kişisel veri içermeyen rapor** göndermek içindir. Kullanıcı Türkçe konuşur; kısa, dürüst yanıt ister. Doğrulanmayan şeyi "doğrulandı" diye yazma.

## Önce oku
Repo: `https://github.com/p9ggcdpkmw-maker/Satisfactory` (herkese açık). `main` dalını klonla. Sırayla oku: `HANDOFF.md`, `YOL-HARITASI.md`, `docs/faz0/RAPOR.md`, `docs/faz0/BILINEN-HATALAR.md`, `docs/faz0/CEKIRDEK-TASARIM.md`, `docs/faz0/SAVE-PARSER-ARASTIRMA.md`. Oyun sürümü **1.2.5.3** (Steam, 15 Aralık 2026).

## Kesin sınırlar
1. **Ham dosyalar repoya girmez:** `Docs.json`/`en-US.json`, `.sav`, `.umap`, `.pak`, ham dökümler. Kök `.gitignore` bunları engeller; yine de her commit öncesi `git status` ile kontrol et. Yalnızca rapor ve türetilmiş sayısal veri commit edilir.
2. **Kişisel veri yok:** `.sav` içindeki oturum adı, oyuncu adı, Steam kimliği, kullanıcı adı, dosya yolları (`C:\Users\...`) raporlara yazılmaz; `[gizlendi]` yaz.
3. **Telifli metin yok:** oyunun açıklama/hikâye metinlerini kopyalama. Yalnızca sınıf adları, sayılar, oranlar.
4. **Mevcut kodu değiştirme:** `autopilot/`, `cockpit/`, `shared/`, `assets/`, `index.html` salt okunur. Bilinen hataları **düzeltme** (kullanıcı onayı gerekir). Yeni üretim motoru yazma.
5. Yeni dalda çalış (`veri/yerel-rapor`), `main`'e birleştirme, **push et ve kullanıcıya haber ver**. Bulut oturumu oradan devam eder.
6. Tahmin ile ölçülmüşü ayır. Okuyamadığın veya çalıştıramadığın şeyi "tamam" yazma; nedenini yaz.
7. Raporlar ve kod yorumları Türkçe.

## Görev A: oyun verisi (`Docs.json`, `CommunityResources\Docs\en-US.json`)
Yeni dosyalar: `tools/gamedata/analyze-docs.cjs` (yalnızca okuyup rapor üretir, çıktı repoda küçük olsun) ve `docs/faz1/DOCS-JSON-RAPOR.md`.
1. **Biçim:** kodlama (büyük olasılıkla UTF-16 LE + BOM; `fs.readFileSync(p, 'utf16le')`), üst yapı, `NativeClass` türleri ve her birinin sınıf sayısı, dosyada oyun sürümü/derleme bilgisi var mı.
2. **Tarif karşılaştırması:** oyundaki fabrika tariflerini (`FGRecipe`, makine ile üretilenler; elle üretim ve build gun tarifleri ayrı say) `shared/recipes.js` ile (203 tarif) karşılaştır: ürün başına girdi/çıktı miktarı ve **dakikadaki oran** (miktar × 60 / süre), makine, güç. Raporla: eşleşen, sayı farkı olan, oyunda olup uygulamada olmayan (ad listesi), uygulamada olup oyunda olmayan, yalnızca isim farkı olan. **Hiçbirini düzeltme.**
3. **Bilinen hataların dayanağı** (`docs/faz0/BILINEN-HATALAR.md`): Docs'ta bulunabilenlerin gerçek değerini yaz: KB-02 Miner Mk.1/2/3 (`mExtractCycleTime`, `mItemsPerCycle`, güç), KB-03 `diluted_pfuel` tarifinin gerçek ürünü, N-05 jeneratör güç eğrisi, N-18 makinelerin `mPowerConsumptionExponent` değeri, N-10 santral çıktıları (Rocket/Nuclear). Docs'ta olmayanı "Docs'ta yok" diye yaz (Limestone dünya limiti düğüm verisidir, Docs'ta olmayabilir).
4. **Ek veri envanteri:** bant ve boru kapasiteleri, stack boyutları, Dimensional Depot yükseltme ve Uploader verisi, Space Elevator aşamaları, schematic/Tier/Milestone/MAM/Hard Drive alternatif tarif şematikleri, Somersloop/Power Shard verisi: **hangi sınıflarda ve alanlarda bulunduğunu** listele (değerleri değil, yer ve sayıyı).
5. **Test:** repo kökünde `npm test` (Node gerekir) Windows'ta çalışıyor mu, sonucu yaz.

## Görev B: kayıt dosyası (`.sav`)
Yeni dosya: `docs/faz1/SAVE-RAPOR.md`. Ayrıştırıcıyı **repo dışında** geçici bir klasörde kur (`npm i @etothepii/satisfactory-file-parser`); repoya `package.json` bağımlılığı ekleme. Büyük save için `node --max-old-space-size=8192` kullan.
1. Ayrıştırma çalıştı mı: süre, bellek, hata (tam hata metni, gizli veri hariç). Çalışmazsa nedenini ve ayrıştırıcının hangi aşamada düştüğünü yaz.
2. Başlık: `saveVersion`, `buildVersion`, `mapName`, `mapOptions` (içerik, kişisel veri hariç), `isModdedSave`, `creativeModeEnabled`. Oyuncu/oturum adı yazma.
3. Gövde: seviye sayısı, nesne sayısı, en sık 40 `typePath` türü (sayıyla).
4. **Oyun ayarları var mı:** nesne `typePath` ve özelliklerinde `GameRules|GameMode|WorldSettings|Randomiz|Purity|Multiplier|Seed` arama; bulunan nesne türlerini, alan adlarını ve değerlerini (kişisel değilse) yaz. Bulunamazsa "bulunamadı" yaz.
5. **Toplanabilirler:** `levels[*].collectables` ve `destroyedActorsMap`: boyutları ve 20 örnek sınıf adı; hangisinin "toplanmış" anlamına geldiği oyunla uyuşuyor mu (kullanıcıya sor: oyunda kaç Hard Drive / Somersloop topladı, kıyasla).
6. **Alternatif tarifler ve ilerleme:** açılmış schematic/tarif tutan nesneleri bul, sayılarını ve örnek sınıf adlarını yaz; kullanıcının MAM'daki alternatif tarif sayısıyla karşılaştır.
7. **Depot ve envanter:** Dimensional Depot (central storage) ve oyuncu envanteri nesnelerini bul; kalem sayıları (miktarlar değil, genel yapı). 
8. **Yapı örneği:** tek bir makineyi (örn. kullanıcının bildiği bir Constructor) bul; `typePath`, tarif, saat hızı alanı adlarını göster; kullanıcıdan oyundaki değerle karşılaştırmasını iste.
9. İkinci bir kayıt varsa (otomatik/manuel) iki kaydın nesne kimliği kararlılığını (aynı nesne aynı kimlikle mi) test et.

## Bitirirken
- `git status` ve `git diff --stat` ile yalnızca beklenen dosyaların (rapor, `tools/gamedata/analyze-docs.cjs`) eklendiğini doğrula; ham dosya veya kişisel veri yoksa commit et (dosyaları tek tek ekle, `git add -A` kullanma), `veri/yerel-rapor` dalına push et.
- Kullanıcıya kısa özet ver: ne bulundu, ne bulunamadı, hangi sayılar doğrulandı, neler belirsiz kaldı. Bulut oturumuna "yerel rapor hazır" demesini söyle.
