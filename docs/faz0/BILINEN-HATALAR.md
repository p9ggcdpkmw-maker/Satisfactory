# Bilinen hatalar ve çözümlenmemiş riskler

Kural (kullanıcı kararı C7): hiçbir kayıt kaybolmaz; hatalar bugünkü davranışla test vakası olarak korunur; **düzeltmeden önce fark raporlanır ve kullanıcı onayı alınır**. Aşama 0'da motor kodu ve veri **değiştirilmedi**.
Durum sütunu: `ölçüldü` = testle yeniden üretildi, `okundu` = kodda görüldü (kaynak metin testi var), `doğrulanmadı` = oyun/wiki kanıtı yok. "Onay" = düzeltme için kullanıcı onayı gerekir (hepsi bekliyor).
Testler: `tests/known-bugs.test.js` (kimlik testin adındadır). `todo` testler beklenen sonucu kayda geçirir ve onaya kadar bekler.

## A. Önceki oturumlardan gelen hatalar (HANDOFF)

| ID | Mevcut davranış | Beklenen | Dayanak | Etkilenen hesap | Durum |
|---|---|---|---|---|---|
| KB-01 | Oto-Pilot `WORLD_MAX_CAPS` Limestone = 69.900. Kokpit `RESOURCE_CAPS` = 69.300 | 69.300 | Wiki; düğüm çarpanları toplamı × 600 (HANDOFF). Wiki sayfası bu oturumda yeniden doğrulanmadı | Oto-Pilot kaynak çubuğu yüzdesi, "aşıldı" uyarısı, HUD "dünya %" | ölçüldü; beklenen: doğrulanmadı. `todo` testi var |
| KB-02 | Oto-Pilot `RAW_EXTRACTORS` Miner Mk.3 hızı 480/dk, tabanı kodda etiketsiz | Tabanın açıkça etiketlenmesi. Wiki "Maximum per min" Mk.3 + %250 = 600 | HANDOFF. 480 (saf düğüm %100) ile 600 farklı tabanlar; hangisinin plan varsayılanı olacağı **kullanıcı kararı** | Oto-Pilot çıkarıcı adedi, çıkarıcı gücü, bölgesel çıkarıcı sayısı | ölçüldü (480); beklenen değer belirsiz, bu yüzden `todo` testi yok |
| KB-03 | Kokpit `diluted_pfuel` tarifi `Fuel` ürünü altında listeleniyor | `Packaged Fuel` altında | HANDOFF ("ürün Packaged Fuel"); tarifin girdisi Heavy Oil Residue + Packaged Water. Wiki'de yeniden doğrulanmadı | Kokpit tarif ansiklopedisi, bu tarif seçilirse Fuel zinciri | ölçüldü; beklenen: doğrulanmadı. `todo` testi var |
| KB-04 | Şablon `powerMW` / `powerGenMW` (Oto-Pilot) ve `mw` (Kokpit) elle yazılmış; iki tablo birbirinden farklı | Şablon gücü tariflerden türetilmiş ve doğrulanmış | HANDOFF "doğrulanmadı" | Her iki uygulamanın toplam güç ve güç dengesi | ölçüldü (farklılık); doğru değerler doğrulanmadı |
| KB-05 | Oto-Pilot 203 tarifin yalnızca 113'ünü kullanıyor (~90 eksik: Converter, paketleme, mühimmat, biyokütle, FICSMAS, ~14 alternatif) | Aynı tarif kümesi | HANDOFF | Oto-Pilot META/STD seçimi, tarif geçersiz kılma | ölçüldü (113/203) |
| KB-06 | Oto-Pilot `isMeta`/`isStd` bayrakları elle yazılmış, hesaplanmıyor (74/74) | Hesaplanmış seçim ve gerekçe | HANDOFF, plan Aşama 2 | Her Oto-Pilot zinciri | ölçüldü |
| KB-07 | Sitede "1.1" etiketleri (başlıklar, `ficsit_1_1_...` anahtarı, dosya adları) | 1.2.5.3 | HANDOFF | Yalnızca etiket. **Depolama anahtarı yeniden adlandırılmamalı** (N-15) | okundu |

## B. Aşama 0'da kod okunarak bulunan yeni bulgular

Bunlar önceki kayıtlarda yoktu. Hepsi **gözlem**dir; "doğru değer" iddiası taşımaz.

| ID | Mevcut davranış | Neden önemli | Etkilenen hesap | Durum |
|---|---|---|---|---|
| N-01 | Kokpit toplam makine ve güçten hammadde çıkarıcılarını (Miner, Oil, Water...) hesaba katmıyor; Oto-Pilot katıyor | Aynı hedef için iki uygulama farklı toplam makine/güç gösterir (30/dk Iron Ingot: Oto-Pilot 5,15 MW, Kokpit 4 MW) | Kokpit telemetri | ölçüldü |
| N-02 | Kokpit gerçek saat hızını 1 ondalığa yuvarlayıp güç hesabına yuvarlanmış değerle girer; Oto-Pilot yuvarlamaz | Küçük sistematik güç farkı; "kesirli hesabı erken yuvarlama" ilkesine aykırı | Kokpit güç | okundu |
| N-03 | Yan ürünler iki motorda da hesaba katılmıyor (Oto-Pilot tarif yapısı alanı taşımıyor, Kokpit yalnızca gösteriyor); 23 tarif yan ürünlü | Yan ürün tıkanması, yan ürünün başka zincire girdi olması hesaplanmıyor | Tüm zincirler | ölçüldü |
| N-04 | Oto-Pilot `resolveDemand` döngü/derinlik koruması içermiyor (Kokpit'te var) | Döngülü bir tarif seçimi sonsuz özyinelemeye yol açabilir. Mevcut verilerde tetiklendiği **denenmedi** | Oto-Pilot zincir | okundu; risk, tekrarlanmadı |
| N-05 | Negatif güç (üretim) alanlı reaktör tarifleri tüketim eğrisiyle (saat^1,321928) ölçekleniyor | Jeneratör çıktısının saat ile nasıl ölçeklendiği bu oturumda doğrulanmadı; hatalı olabilir | Kokpit güç (Uranium/Plutonium Waste) | ölçüldü; doğruluk doğrulanmadı |
| N-06 | Oto-Pilot zincir tablosu satır gücü doğrusal (`exactM * recipeMW`), plan toplamı eğri kullanıyor | Aynı satır için iki farklı güç (0,5 makine Quantum Encoder: 500 MW tablo, ~400 MW toplam) | Oto-Pilot zincir tablosu | ölçüldü |
| N-07 | Bölgesel sekme çıkarıcı sayısını biyom başına `ceil` ile yeniden hesaplıyor | Biyom ceil toplamı genel ceil'den büyük olabilir; iki ekran çelişebilir | Oto-Pilot bölgesel | okundu |
| N-08 | Taşıma aracı: `oran > 250` Tren, değilse Drone | Kapasite, mesafe, tur süresi modeli yok | Oto-Pilot bölgesel | okundu |
| N-09 | Makine tablosu gücü: otomatik kısım tarife özgü, şablon kısmı makine ortalaması | Karışık yöntem, satır gücü tutarsız | Oto-Pilot analiz | okundu |
| N-10 | Güç açığı önerisi sabit +60.000 MW ve +50.000 MW santral sabitleri; Kokpit şablonunda Roket Yakıtı santrali +75 GW | Kaynaksız sabitler, iki uygulama çelişiyor | Oto-Pilot analiz | okundu; doğru değer doğrulanmadı |
| N-11 | Tarif denetim listesi ilk 60 kartla kesilir | Arama olmadan 203 tarifin 60'ı görünür | Oto-Pilot denetim | okundu |
| N-12 | İki uygulamanın "28 şablon" kataloğu farklı içerik ve kimlik (1..28 sayı / `t01..t28`), farklı çekirdek kümesi | Birleşik yedekte ve ileride tek çekirdekte şablonlar eşlenemez | Her iki şablon sekmesi | ölçüldü |
| N-13 | Oto-Pilot yükleme/içe aktarma sığ birleştirme, şema doğrulaması yok | Bozuk/eski yedek durumu kirletebilir; sürüm geçişi için engel | Oto-Pilot kalıcılık | okundu |
| N-14 | Talep kesme eşiği farklı (0,00001 / 0,0001) | Çok küçük taleplerde iki motor farklı satırlar üretebilir | Zincir | okundu |
| N-15 | Depolama anahtarları `ficsit_1_1_exact_bilingual_v3`, `satisfactory_unified_cockpit_v1` | Geçişte yeniden adlandırılırsa kullanıcı verisi kaybolur (karar madde 9) | Kalıcılık | okundu |
| N-16 | STD stratejide tek tarif farkı Ficsite Ingot: Oto-Pilot `std` 15/dk, Kokpit `std_fing_alu` 30/dk. META'da 16 üründe tarif farklı | İki motor aynı hedefte farklı sonuç verir. Hangisinin doğru olduğu bilinmiyor | Zincir | ölçüldü (`ESKI-MOTOR-FARKLARI.md`) |
| N-17 | Her iki motorda hesaplanan değer yalnızca çizimden okunabiliyor (Kokpit) veya render içinde tekrar hesaplanıyor (Oto-Pilot) | "Tek doğruluk kaynağı" ilkesine aykırı; çekirdeğe geçişin ana nedeni | Mimari | okundu |
| N-18 | Güç üssü kodda `1.321928` olarak kısaltılmış; matematiksel değer log2(2,5) = 1,3219280949 | Göreli etkisi ~1e-7; altın kayıtlarda tolerans gerektirir. Oyunun kullandığı kesin üs doğrulanmadı | Tüm güç hesapları | okundu (dört yerde sabit) |

## C. Çözümlenmemiş riskler (hata değil, bilinmeyen)
- R-01 Oyun verisi (`Docs.json` 1.2.5.3) elimizde değil; tarif/makine/güç sayılarının hiçbiri oyundan doğrulanmadı, yalnızca wiki ile 308 eşleşme (HANDOFF).
- R-02 Save ayrıştırıcının 1.2.5.3 kaydını okuyup okumadığı denenmedi (bkz. `SAVE-PARSER-ARASTIRMA.md`).
- R-03 Kokpit çıktılarını yalnızca ekrandan okuyabiliyoruz; altın kayıtlar yuvarlı değerlerdir.
- R-04 Tarayıcıda görsel/etkileşim testi bu aşamada çalıştırılmadı (`tools/audit/t2.cjs` çalıştırılmadı).
- R-05 `01-sozluk-i18n.js`, `07`, HTML/CSS ve şablon verilerinin ayrıntısı incelenmedi (`ENVANTER.md` §6).
- R-06 İki motor arasındaki sayısal farkların çoğunun nedeni belirlenmedi; yalnızca seçilen tarif farkı (N-16) bulundu.

## D. Düzeltme süreci (onaya bağlı)
Her kayıt için: (1) bugünkü sonuç zaten altın kayıtta, (2) beklenen sonuç ve dayanak belgelenir ve doğrulanır, (3) fark raporu (etkilenen ürün, tarif, makine, clock, güç) sunulur, (4) **kullanıcı onayı**, (5) düzeltme + `todo` kaldırılır + altın kayıt bilinçli yeniden üretilir ve farkı commit mesajında açıklanır.

## E. Oyun verisi bulguları (Aşama 1 ön denetimi)

Kaynak: kullanıcının kurulumundaki `CommunityResources/Docs/en-US.json`, kullanıcının bildirdiği sürüm 1.2.5.3 (dosyada sürüm alanı yok, kanıtlanamaz) ve `.sav` (buildVersion 588266). Ayrıntı: `docs/faz1/DOCS-JSON-RAPOR.md`, `docs/faz1/SAVE-RAPOR.md`. **Hiçbir düzeltme yapılmadı**; düzeltmeler kullanıcı onayı bekler.

| ID | Oyun verisinin gösterdiği | Durum |
|---|---|---|
| KB-01 | Limestone dünya limiti Docs'ta yok (harita verisi). 69.300 hâlâ yalnız wiki dayanaklı | doğrulanmadı |
| KB-02 | Docs: Mk.3 çevrim 0,25 sn, 1 eşya, normal düğüm %100 = 240/dk. Saflık ×2 ve %250 sınırı Docs'ta yok. Kabulle: saf %100 = 480 (uygulama), normal %250 = 600 (HANDOFF). Her iki sayı farklı taban; save'de tüm düğümler saf (NPS_AllPure) | hesap; çarpanlar doğrulanmadı |
| KB-03 | Docs: `Alternate: Diluted Packaged Fuel` ürünü `Desc_Fuel_C` = Packaged Fuel. Beklenti **oyun verisiyle uyuşuyor** | oyun verisiyle desteklendi |
| KB-05 | Docs'ta makinede üretilen 291 tarif; uygulama 203 kayıt (1 tekrar), 91'i oyunda olup uygulamada yok (Converter, Packager, mühimmat, biyokütle, 12 FICSMAS, 5 alternatif vb.) | ölçüldü |
| N-05 | Jeneratör `mPowerConsumptionExponent` = 1,6 (uygulamadaki 1,3219 değil). Üretimin saatle nasıl ölçeklendiği Docs'ta yok | oyun içi ölçüm gerekir |
| N-10 | Tek santral çıktıları Docs'ta var (Fuel 250, Nuclear 2500 MW; reaktör atığı ve su 240 m³/dk uyuşuyor). +60.000/+50.000/+75 GW sabitleri Docs'ta yok | sabitler kaynaksız |
| N-18 | Üretim makineleri/çıkarıcılar 1,321929, jeneratörler 1,6 (42 bina 1,6; 20 bina 1,321929) | oyun verisiyle desteklendi |
| Yeni KB-08 | Uygulama `tp_tm` ile `te_tm` aynı Turbo Electric Motor verisi; oyundaki `Alternate: Turbo Pressure Motor` yok | Docs |
| Yeni KB-09 | Docs eşya adı farkları: Screw→Screws, Non-fissile→Non-Fissile Uranium, Synthetic Power Shard→Power Shard | Docs |
| Yeni KB-10 | Tarif sayı farkı: **0** (199 tam eşleşme, 202 karşılaştırıldı) | Docs |
