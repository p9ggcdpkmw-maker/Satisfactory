# HANDOFF (yeni sohbet buradan devam eder)

> **ÖNCE OKU: en alttaki "UYGULAMA SIRASI" bölümü (20 Aralık) en günceldir.** Kullanıcı "başla" demeden KOD YAZILMAZ (yalnız konuşma/not). Başla denince Faz 1'den, sırayla, her adımda test + HANDOFF + dev ve main'e push (kalıcı izin).

Son güncelleme: 18 Aralık 2026 (en üstteki "YENİ SOHBET: BURADAN BAŞLA" bölümü en güncel). **"devam" yazılırsa: en alttaki "SOHBET TEMİZLENDİ → DEVAM TALİMATI" bölümünü uygula.** Önce bu dosyayı, sonra `YOL-HARITASI.md`'yi oku. Başka bir şeyi baştan keşfetme.

## Oyun sonu senaryo paneli
`#btnEnd` artık tek plan kurmaz: `showScenarios` (planner/app.js) 6 senaryoyu (`SCEN`: Hızlı, Dengeli, +madenci %250, +Somersloop, +ikisi, Rahat) `scenRun` ile ayrı hesaplar, `#warn` içinde tablo (makine, MW, madenci, Somersloop, Power Shard, yapı malzemesi) gösterir. `[data-scen]` düğmesi `qElevMin/qSloop/qMinerClock` yazıp `elevPlan(true)` çağırır. UI testi 6 senaryoyu bekler.

## Otomatik fabrika sayısı
`sites.autoK(plan, opts, limit)`: en küçük uygun K'dan 4 değer dener, fabrika başına makine sınırını (`#qMaxPer`, 300) aşmayanlar arasında en düşük km/dk'yı seçer. `#qAutoFac` (varsayılan açık) hem `elevPlan` hem `scenRun`'da `qMaxFac`'ın yerine geçer. Senaryo paneli artık ~45 sn sürer (her senaryo kendi planı için K seçer). Konum zaten `placement` (hücre+x,y) ile haritada gösteriliyor; arazi/yükseklik yok.

## Harita ikonları
`assets/ikon/*.png` (19 adet) satisfactory.wiki.gg'den (CC BY-SA 4.0, oyun sanatı Coffee Stain Studios) indirildi; `shared/data/map-icons.js` `REAL` tablosuna bağlı (yol `../assets/ikon/`). Kullanıcı onayıyla main'e gönderildi. FModel kullanıcıda çalışmadı (MainWindow NullReferenceException); yalnız 14 çözülemeyen Hard Drive konumu için gerekir.

## Harita hizası düzeltildi
Konum verisi doğru (save ile doğrulandı), görsel kaymıştı: `world.js` artık görseli tam harita sınırına oturtuyor, su araması ve ızgara kökü buna göre. Ayrıntı ve sayılar `shared/data/KAYNAKLAR.md` sonunda. Uydu katmanı varsayılan (`mapKind = 'uydu'`). Fabrika sayısı otomatik olduğundan UI testi 6 sınırı yerine 2-13 aralığını bekler.

## YENİ SOHBET: BURADAN BAŞLA (18 Aralık 2026, en güncel; diğer bölümlerden önce bunu uygula)

**Kullanıcının en son isteği (KISMEN YAPILDI, bkz. aşağıdaki "Save'i hesaba katma" notu):** Oyun sonu boyutlandırması save'i hesaba katsın. Kullanıcının sözleri: save'deki oynama süresi (~207 saat) ve toplanmış eşyalar ve yapılmış binalar hesaba katılsın; makine kurulumu uzun sürmez, blueprint var, hızlı kurulur. Önceki varsayım ("saatte 30 makine", `#qBuildPace`) çok yavaş ve yanlış bulundu.
**Gerçek düğüm saflığı + madenci Power Shard (18 Aralık, kullanıcı isteği):** `sites.nodeAlloc` (yer seçimi çıktısında): ham maddenin hücresindeki gerçek düğümler (pure 2x, normal 1x, impure 0,5x; `W.sites(res)`) saf→bozuk sırayla doldurulur, düğüm başına bir çıkarıcı; güç = mw × saat^1,321929; hücre %100'de yetmezse hız yalnız gerektiği kadar artar (en çok %250), ondan fazlası `short` (başka yerden, eski saf varsayımıyla). `state.minerClock` (1 / 1,5 / 2 / 2,5; UI `#qMinerClock`): madenci saat üst sınırı = shard sayısı (1 shard %150 ... 3 shard %250). Modül çıkarıcılarında `e.shards`, `e.nodeClock`, `e.nodes`, `e.short`. Rehber başında madenci adedi ve Power Shard toplamı. Su ve düğümsüz (azot kuyusu) eski yolda. BULUNAN HATA: `endgame.buildCosts` içinde çıkarıcı satırı yanlışlıkla yorumun içine kaçmıştı (892543f'den beri madenci yapım malzemesi sayılmıyordu), düzeltildi; `buildTotals` artık son modüllerden (gerçek madenci sayısı) hesaplanır. Kullanıcı iddiası "shard MW'ı düşürür": wiki'ye göre YANLIŞ (güç ∝ saat^1,321928; %250'de 3,36 makine gücüyle 2,5x üretim, eşya başına ≈ +%34 MW; MW yalnız %100 altına inince düşer); makine sayısı ve yapım malzemesi düşer. Ölçüm (340 dk, 6 fabrika, tam hedef): madenci hızı %100: 32 madenci, 76.420 yapı malzemesi; %250: 28 madenci, 76.112, toplam MW 49.970 → 50.027. Kaynak: satisfactory.wiki.gg/wiki/Tutorial:Advanced_clock_speed. YAPILMADI: üretim makinelerine (Assembler vb.) gerekli yerde Power Shard; "her makine %100" varsayımının kaldırılması (üretim satırlarında saat hızı seçimi).

**Somersloop yalnız en pahalı eşyalara (18 Aralık, kullanıcı isteği):** `planner.slotsOf` artık `opts.sloops` anahtarı olarak tarif id'sini (öncelikli) ya da makine id'sini kabul eder (`ops.js` aynı). `endgame.sloopPick(plan, budget)`: tarifin ana çıktısının Sink puanına (`D.items[i].s`, Docs) göre pahalıdan ucuza tam yuva takar, bütçe adedini aşmaz. UI: `#qSloop` (varsayılan 64, 0 = kullanma); "Oyun sonu planını kur" bunu `state.sloops`'a yazar (bütçe 0 ise sloops sıfırlanır). Ölçüm (2 Ballistic Warp Drive/dk): sloopsuz 283 makine/16.410 MW; bütçe 8 → 159/8.172; 32 → 105/6.993; 106 → 84/7.405 (gerçek kullanım bütçeden düşük). Dünya toplamı 106 Somersloop (harita verisi). Kullanıcı creative modda: oyun güç göstermiyor, MW değerleri veriden (ölçülmedi). Kullanıcının fikri: 4 yuvalı makineler (Manufacturer 55 MW, 60 sn, tarif girdileri ekran görüntüsüyle uyumlu).

**Bant seviyesi + toplam güç (18 Aralık, kullanıcı isteği):** (1) Gereken bant (Mk5 Tier 7, Mk6 Tier 9) açık değilse bağlantı cümlesi "kullan" demez: `guide.sentence` sonuna "Conveyor Belt Mk.6 henüz açık değil (Tier 9, Peak Efficiency); açılana dek Mk.5 ile N hat" ekler (`logistics.options` bant seçeneğine `belt` id'si eklendi). Açıklık: save varsa şematikten, yoksa `playerTier`'dan. (2) Rehber başında "Toplam: N makine, X MW (her makine %100, Somersloop yok)" + yedek paylı MW; sloop/saat hızı/güç çarpanı varsa onsuz yeniden hesaplanır. Ölçüm (faz 3 hedef, Tier 8, 6 fabrika, aşama süresi → makine / MW): 120 dk 3441 / 137.782; 240 dk 1743 / 68.431; 340 dk 1247 / 48.086; 480 dk 898 / 33.949. Aşama süresi varsayılanı hâlâ 120 (karar kullanıcıda; video beyanı ~50 GW).

**Güç hesabı (18 Aralık, kullanıcı kararı):** enerji dakika/aşama süresine bağlanmaz: kurulacak makinelerin toplam MW'ı + biraz yedek pay. Yapıldı: `guide.build(res, nm, unlocked, tier, reserve)` ve `powerTimeline` `needMW = makine toplamı × (1+reserve)`, santral sayısı payla hesaplanır; `state.reserve` varsayılan 0,15 (manual, İşletme'deki "Yedek kapasite %" ile aynı alan). Rehber tablosunda "Makine toplamı MW" ve "Pay dahil MW". Video (Kibitz 1.1 rehberi, tek oyuncu beyanı): "oyunu bitirmek için ~50 GW yeter", Mk5 bant 780/dk, erken-orta oyun ölçeği ve Depot'a çoklu yükleyici notları; kurulum süresi için sayı yok.

**Kullanıcı düzeltmesi (18 Aralık, ekran görüntüsüyle):** (1) İnşaat malzemesi (steel pipe vb.) dakikaya bölünüp üretim hızına EKLENMEZ: 2 saatte o kadar makine kurulmaz, oyun boyunca birikip harcanır. Yapıldı: `state.buildTotals` toplam adet olarak Rehber'de "İnşaat malzemesi (toplam adet)" tablosunda; `sizing` artık inşaat almıyor (`#qBuildPace` artık etkisiz, kaldırılabilir). (2) Plan neredeyse tek yere yığılıyordu (siteCap 3: 1646/1230/21/26 makine). Varsayılan siteCap 1,5 (dengeli: ~730-830 makine/fabrika). (3) Kullanıcı oyunun mantığını öğrenmem için oyun videosu izletmek istedi; henüz yapılmadı (claude-video `watch` skill'i var, ağ erişimi denenmedi). Canlı sitede `#qBuildPace` hâlâ 30 görünüyordu: Pages dağıtımı gecikmiş olabilir, tarayıcı önbelleği temizlenmeli.

**Save'i hesaba katma (18 Aralık, yapıldı):** save'de zaten üretim makineleri (`machineCounts`, 725 adet: 200 Smelter, 187 Constructor, 125 Assembler...), `playSeconds` (207,65 saat), Depot ve oyuncu envanteri okunuyordu (üstteki 1. madde gereksizdi). Şimdi `endgame.buildCosts(plan, extraPct, have)` kayıttaki kurulu makineleri yapım malzemesinden düşer (tür bazında, `have` kopyalanır). `app.js` `stockOf(sd)` Depot + oyuncu envanterini Depot dolumundan düşer. `#qBuildPace` varsayılanı 30 → 150 (blueprint, manual varsayım). Uyarı satırı save varsa kurulu makine sayısı + oynanan saati yazar. UI testi artık yalnız Fabrika/Merkez kartlarını sayar (Maden noktası kartı ayrı tür). Henüz YOK: kurulu makinelerin plandaki üretimi/tarifleri sayılması (yalnız yapım maliyeti düşüyor, üretim hedefi aynı), oynama süresinden tempo çıkarımı (bilerek eklenmedi, uydurma çarpan olurdu), bant/boru/santral/direk maliyeti.

Eski yapılacaklar listesi (1 ve 2-3 yapıldı):
1. Save'den (`veri-ham/oyun/guncel.sav`, yerel, gitignore; `shared/core/save.js` + `planner/save-worker.js`) oynama süresi, envanter/Depot, **mevcut yapılar (bina sayısı, tarif başına makine)**, teslim edilen Asansör parçaları okunsun. Bina/makine okuma şu an UI'de yok (parser okuyabilir, tarayıcıda denenmedi).
2. `endgame.sizing` ve `buildCosts`: zaten kurulu makineler ve eldeki stok düşülsün (yalnız eksik kısım için üretim hızı).
3. Kurulum hızı: blueprint varsayımı. `#qBuildPace` varsayılanını çok yüksek yap ya da "blueprint ile kur" seçeneği ekle; kullanıcı ayarlayabilsin. Değer manual varsayım, etiketle.
4. Oynama süresini kullanıcıya göster; hesabın neye dayandığını açıkça yaz (oynama süresi doğrudan sayıyı belirlemez: yalnız ilerleme/tempo göstergesi; uydurma çarpan koyma).
5. Test (`npm test`, `npm run test:ui`) geçerse main'e gönder (kalıcı izin, aşağıda).

**Kalıcı izin:** testler sorunsuz geçince sormadan `main`'e gönder. `git add -A -- shared planner tests HANDOFF.md && git commit -s -m "..."`, `git push origin claude/keen-curie-i51rb3`, sonra `git fetch -q origin main && git merge-base --is-ancestor origin/main HEAD && git push origin claude/keen-curie-i51rb3:main`. PR açma. Test kırılırsa gönderme, haber ver. Commit sonu: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` + `Claude-Session: https://claude.ai/code/session_01HGMq2cTQPbqJ6jmrMihKzD`. Ham oyun dosyaları (`veri-ham/`, `.sav`, `en-US.json`, `tr.json`) asla commit edilmez. Eski motorlar (Oto-Pilot, Kokpit) ve 3 eski HTML silinmez (yalnız kullanıcı "yüzde yüz doğru" derse). "Verified" yalnız oyun içi ölçümle. Kullanıcı kişisel veri çıktıya girmez.

**Bu oturumda yayınlanan zincir (hepsi dev + main'de, son main = `2875b79`):** `993f55f` site-first yerleşim → `901ed81` su → `c8b929a` fazla üretim → `a489c89` tavan/bant verimi → `b167725` alternatif konum/genişleme payı → `e6f9fff` Depot yeri + kurulum özeti → `fcb2e13` Rehber sekmesi → `67cebd4` Tier sırası → `a199d72` enerji takvimi → `8cba7ec` Milestone adı + save açık/kapalı → `589f80c` kurulum programı → `1042219` Milestone hedefleri → `4c51999` aşama aşama boyutlandırma → `2875b79` inşaat penceresi kurma hızından. Testler: `npm test` 158 geçer, `npm run test:ui` hatasız.

**Modül haritası (yeni):** `shared/core/sites.js` (site-first `layout`, su, alternatifler, headroom), `overflow.js` (fazla üretim → Depot → Sink, `depotWhere`), `guide.js` (Kurulum Rehberi: harf, yön, program, enerji takvimi), `endgame.js` (`remaining`, `milestones`, `sizing`, `buildCosts`), `world.js` (`waterNear`), `shared/data/water.js`. UI: `planner/app.js` (`vGuide`, `elevPlan`, `flowSvg(sub)`), girdiler `#qElevMin` (120), `#qBuildX` (25), `#qBuildPace` (30), `#qMile`, `#qDepotWhere`, `#qMaxFac` (6). Ayarlar: `state.siteCap` 3, `beltPct` 100, `playerTier` 0, `maxFactories`, `depotWhere`. Script sırası index.html'de önemli (UMD, yükleme anında çözülür).

**Ölçümler (Tier 0'dan, aşama 120 dk):** ~3569 makine, demir ~10,3-11k/dk, güç ~140 GW; aşama 240/480/960 dk → 70/35/17 GW; inşaat penceresi sonucu neredeyse değiştirmez; asıl etken Asansör penceresi (yalnız Asansör 120 dk = 114 GW, yalnız Milestone = 26 GW). Makine yapım malzemesinde Concrete ~240 (zemin/duvar/bant sayılmıyor).

**Açık kararlar / eksikler:** aşama süresi varsayılanı 120 dk mı 480 dk mı (kullanıcıya soruldu, cevap yok); "toplam Concrete" girişi; santral yakıtı ham toplamda yok; nükleer atık yok; bant/boru/santral/direk inşaat maliyeti yok; erken Tier'da alternatif tarifler açık sayılıyor (⚠); arazi/yükseklik verisi yok; Overflow Splitter adı verilerde yok; gerçek oyun ikonları, 14 Hard Drive konumu, oyun içi ölçümler (aşağıdaki "ŞU AN").

**Oturum başı:** CLAUDE.md talimatı (caveman + ponytail kontrol/etkinleştir, bu dosya + `YOL-HARITASI.md` oku). Kullanıcı Türkçe konuşur, kısa ve dürüst yanıt ister.

## ŞU AN (önce bunu oku)
- **Aşama 0-7 çekirdek olarak bitti** (DEVAM turu sonucu en altta "DEVAM turu sonucu" bölümünde) (kullanıcı "her aşamayı yap, sorma, en sonda rapor ver" dedi; D-01..D-04 ve Aşama 1 onaylı sayıldı). Yeni sekme: `planner/` (harita, modüller, taşıma, yol haritası, özgürlük katmanı). Çekirdek: `shared/core/*`, veri: `shared/data/*` (kaynaklar `shared/data/KAYNAKLAR.md`). `npm test` 107 geçer, `npm run test:ui` (playwright) geçer.
- **KULLANICIDAN BEKLENEN (oturum başında hatırlat):** Kullanıcı eve gidince oyundan şu ölçümleri verecek: (1) Smelter Iron Ingot dakikadaki girdi/çıktı + MW, (2) Pure Iron Ingot (su + Refinery dahil), (3) Particle Accelerator veya Converter MW aralığı, (4) Miner Mk.3 saf düğümde gerçek dk hızı, (5) Somersloop 1 yuva doluyken çıktı + MW, (6) %150 saat hızında MW. Gelince siteyle karşılaştır; tutan satırı `verified`, tutmayanı formül düzelt. Ayrıca gerçek `.sav` dosyası (`%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\`) ve yerel oturumdan Docs'ta Uzay Asansörü aşama gereksinimleri + Depot hızı/kapasitesi araması.
- Veri: `rockfactory/satisfactory-logistics` (MIT, 9 Haz 2026) + kullanıcının Docs 1.2.5.3 raporuyla sayı çapraz denetimi + wiki ile 279/291 tarif 0 fark (`tools/gamedata/compare-wiki.cjs`). Oyun içi ölçüm YOK; durum `estimated`/`calculated`, "verified" yazma.
- **Geçiş (17 Aralık):** onay verildi; protokol 3-6 uygulandı, bkz. `docs/faz2/GECIS-RAPORU.md`. LP çözücü bozulma hatası düzeltildi (4 oyun sonu hedefi eskiden `iterlimit` veriyordu), `evenClock` seçeneği eklendi, 4 vaka eski Oto-Pilot ile eşdeğer ve testli. Eski sekmelerin çekirdeğe bağlanması ve eski motor emekliliği YAPILMADI (META yok, yan ürün/Converter farkı, Kokpit karşılaştırılmadı). Karar (18 Aralık, kullanıcı): güç gösterilir ama amaç/kriter OLMAZ, en son önemli (şu anki davranış zaten bu: `planner.js` 'raw' amacında güç yalnız 1e-6 eşitlik kırıcı); kod değişmedi.
- **Harita:** düğüme tıklayınca bilgi, tekerlek/düğme ile yakınlaştırma, sürükleyerek kaydırma var (`planner/app.js`); arka plan: wiki.gg Biome Map görseli var (`assets/harita-biyom.jpg`, ızgaradan hizalandı, CC BY-SA atfı UI ve KAYNAKLAR.md'de); harita araması (kaynak/saflık/hücre/biyom/toplanabilir, sözcük başı eşleşir) ve mesafe ölçme (yapışmalı, yatay + yükseklik farkı + temel sayısı, kuş uçuşu) var. **Toplanabilir katmanı (Somersloop, Mercer, 3 renk Power Slug, Hard Drive):** veri DOLU: 106 Somersloop, 298 Mercer, 596 mavi / 389 sarı / 257 mor slug, 118 Hard Drive (`shared/data/collectibles.js`, satisfactorytools.com harita verisinden, oyun 1.2.5.0; `tools/data/import-collectibles.cjs` ile üretilir). Konumlar bu projede oyunda ayrıca doğrulanmadı; node verimiz aynı kaynakla 608/608 konum+saflıkta eşleşti. Lisans: sitenin veri koşulu bakılmadı, yayımlamadan önce kullanıcı karar versin.
- **Yapılmayanlar (dürüst liste):** İşletme sekmesinde ayrıca: modül başına güç dengesi (santral seçimi, yedek %), küresel kaynak bütçesi (mevcut plan + kayıtlı senaryolar, orantılı/öncelik kuralı, gerekçeli; `shared/core/budget.js`), IndexedDB plan kayıtları (`shared/core/store.js`). Bütçe kapasitesi düğüm çarpanından (estimated); su/petrol kuyusu kapasitesi hesaplanmadı. Kayıtlı senaryolar (İşletme sekmesi, `state.scenarios`) ve plan satırında "nasıl hesaplandı?" formül izi (`ops.trace`) var. Bant/boru/direk inşaat maliyeti YAPILMADI: Docs'ta direk/asansör maliyeti yok, bant maliyetinin birim uzunluğu belirsiz. Depot/Asansör/denetim/senaryo/Somersloop: `shared/core/ops.js` + Planlayıcı'da "İşletme" sekmesi var (asansör aşama gereksinimleri Docs'ta yok, kullanıcı JSON girer; Depot yükleme hızı/kapasite verisi yok; denetim yalnız makine adedi); tarayıcıda `.sav` ayrıştırma (yalnızca yerel `tools/save/extract-unlocks.cjs`, gerçek kayıtla denenmedi); koleksiyon takibi; Power Shard yalnız gereken shard sayısı olarak gösterilir (saat hızı > %100 zaten planlanabilir); oyun modu çarpanları elle (varsayılan 1); eski motorlar çekirdeğe taşınmadı (bilinçli); istif boyutları wiki'den, 16 etkinlik eşyası yok; araç süreleri ve biyom adları yaklaşık.
- Düzeltilenler: KB-01 (Limestone 69.300, düğümlerden doğrulandı), KB-03 (Packaged Fuel), güç kuralı (değişken güç yalnız pmin/pmax'lı 3 bina).
- Sonraki iş: kullanıcı gerçek kullanımda hata/istek bildirirse onu düzelt; yukarıdaki yapılmayanlardan öncelik sırası kullanıcıdan.
- Ham dosyalar herkese açık repoya girmez (`.gitignore`). Windows PC bulutta kullanılamaz.
- Oturum uzayınca uyar, bu dosyayı güncelle, `/clear` öner.

## DEVAM turu sonucu (17 Aralık, akşam) — YAPILANLAR ve KALANLAR
Kullanıcı `tr.json`, `en-US.json`, `.sav` verdi (üçü `veri-ham/oyun/` altındaki dosyalarla aynı, sha256 eşit; yerel, gitignore). `npm test` 136 geçer, `npm run test:ui` geçer (gerçek `.sav` testi dosya varsa koşar).
1. **Makine tablosu** (görev 1): yuva sayıları Docs ile karşılaştırıldı; Smelter Docs'ta 0 ama oyunda 1 (doğrulandı, kodda 1). `tests/gamedata.test.js` bunu kilitler. Değişken güç ortalaması = sabit + çarpan/2 (değişmedi). Overclock/sloop ile değişken güç aralığının ölçeklenmesi HÂLÂ doğrulanmadı.
2. **Save okuma** (görev 2): `shared/core/save.js` (saf çıkarıcı) + `planner/save-worker.js` (Web Worker) + `assets/vendor/sf-save-parser.js` (`@etothepii/satisfactory-file-parser` 4.1.2, MIT, esbuild IIFE; yeniden üretim `tools/save/build-parser-bundle.sh`). Gerçek 1.2.5.3 save'iyle (5,1 MB, build 588266) Node'da 3,5 sn, Chromium'da ~4 sn; headless Chromium süreç belleği tepe ~+370 MB (464→837 MB), parser tarayıcıda ÇALIŞIYOR. Okunanlar: açık şematik/tarif (→ `unlockedAlt`: 44/110 alt açık), Depot kademesi (60/dk, 4 stack), faz (şimdi 3, hedef 4), envanter (37 Somersloop) + Depot stoğu (83 kalem), Uzay Asansörü teslimatı (boş), 725 üretim makinesi (tarif, saat, sloop, konum), toplananlar. Kişisel veri (oturum/kayıt adı, mapOptions, kimlik) çıktıya girmez (testli). Toplananlar: `collectables` nesne adı ile `shared/data/collectibles.js` içindeki satisfactorytools adı eşleşir (5. eleman, `import-collectibles.cjs` yeniden üretti): 66 sloop, 171 mercer, 231/160/101 slug, 51 Hard Drive haritaya işlendi. **Hard Drive kapsülleri save'de GUID ile (65 açılmış), 14 tanesi konuma eşlenemedi** (kısmi). Mercer: save'de 171 toplanmış, dünya toplamı 298; eşleşmeyen toplananlar (örn. `_UAID_` adlı) sayılmadı.
   - "Açılması önerilenler": `ops.suggestUnlocks` (kapalı alternatifi tek tek açınca amaç maliyeti düşüşü %, yapı ve MW farkı, açan şematik); "Reddet" `state.forbid`'e ekler, plan yeniden hesaplanır. Alt Tarifler sekmesinde, save + hedef varken.
   - Plan için gereken Somersloop ve eldeki sayı; oyuncuya en yakın toplanmamış 3 Somersloop (yatay km). Üretim Akışı ve Fabrika Yerleşimi sekmeleri artık save'den dolar (tarif başına makine adedi, ort. saat, tavan çıktı; yerleşim noktaları). Canlı akış yok, makinenin gerçekten çalışıp çalışmadığı ölçülmez.
3. **Depot modu** (görev 3): `shared/core/depotmode.js`. Yükleyici = ceil(hız / yükleme hızı), dolma süresi, kapasite = stack × `SFStacks`. Docs'ta Depot'tan makineye çeken bina YOK (yalnız `Build_CentralStorage_C` yükleyici): "girdi depodan çekilir" modellenmedi. 240/dk ve 5 stack yalnız save yokken varsayım olarak gösterilir, save varsa save'deki kademe. Yükleme süresi doğrulaması: Docs `mUploadSpeedPercentageDecrease` 50/25/12,5/6,25 → 4 sn tabanla 30/60/120/240 dk (tutuyor).
4. **Tam sayı makine + Sink** (görev 4): `shared/core/integer.js`. Her makine %100; üretim tüketim+hedefi karşılayana dek artar; fazla katı eşya Sink'e (30 MW, 1200/dk, manual), sıvı/yan ürün fazlası "tıkanır" uyarısı. Geri dönüşümlü akışta (alüminyum/su döngüsü) tüketim LP akışında tutulur, makineler girdi bekler (uyarı yazılır). Dikkat: tüm makineler %100 olunca güç ve yapı sayısı kesirli plandan çok yüksek (örn. Super-State Computer 2/dk: 51 → 71 yapı, 627 → 2299 MW). Planlayıcı > Plan sekmesinde "Tam sayı makine yerleşimini göster".
5. **Uzay Asansörü hedefi** (görev 5): `shared/core/endgame.js`, form kutusu "Uzay Asansörü kalan fazlar": faz maliyeti (manual, yalnız faz 4 oyunda doğrulandı) × çarpan − teslim edilen, hız = adet/süre. "Oyun sonu hazır ayarı" ayrı bir önayar OLARAK YAPILMADI: kalan fazlar hedefi bunun yerine geçiyor; rastgele hız uydurulmadı. "Tüm haritaya plan" tek tıkla yok: bölge modu ve modül yerleri mevcut.
6. **Türkçe adlar** (görev 6): `tools/data/build-names-tr-docs.cjs` → `shared/data/names-tr.js`, 358 ad (eşya, makine, tarif) oyunun `mDisplayName` Türkçesinden, durum `calculated`, çakışma 0; Türkçesi İngilizceyle aynı olanlar (Rotor, Motor, Somersloop…) çevrilmez. Tarif adları plan ve ansiklopedi tablosunda dil seçicisine uyar. Alt Tarifler tablosunda "Alternate:" öneki kırpılan ad hâlâ İngilizce.
7. **Alt bayrağı farkı**: Alternate_Coal_1 (Charcoal), Coal_2 (Biocoal), EnrichedCoal (Compacted Coal), PolyesterFabric: Docs'ta adları "Alternate: …"; Compacted Coal ve Polyester MAM araştırmasıyla açılıyor (Hard Drive değil). Bizim `alt=1` Docs adıyla tutuyor, satisfactorytools sınıflaması farklı; kod değişmedi.
**Yapılmadı / bekliyor (dürüst liste):**
- Kullanıcıdan oyun ölçümleri (ŞU AN bölümündeki 6 kalem) ve Aşama 5 ekranı (Aşama 4 teslim edilince).
- Gerçek oyun ikonları (PNG yok), `SFIcons.REAL` boş.
- Açılış sayfası (kök `index.html`) varsayılanı, eski motor emekliliği: kullanıcı onayı yok, dokunulmadı.
- Hard Drive kapsüllerinin 14'ü haritaya eşlenemedi (GUID); `_UAID_` adlı toplananlar eşlenmedi. Kontrol edildi: save'deki `BP_Ship_C` nesnelerinde GUID alanı yok, eşleme yalnız oyunun harita dosyasından (FModel) yapılabilir.
- Save'den oyun ayarları: yalnız düğüm saflığı okunur (`BP_GameState_C.mNodePuritySettings` = `NPS_AllPure`, kullanıcının ayarıyla tutuyor) ve `mNodeRandomizationSeed`. Space Elevator/tarif maliyeti/güç çarpanları save'de BULUNAMADI (`FGGameRulesSubsystem` yalnız `mHasInitialized`, `PlayerRules` boş; `mapOptions` yalnız kimlik alanları); çarpan elle girilir.
- Bağlantı denetimi YAPILDI (kısmi): `shared/core/network.js` (graf) + `ops.connections` (port bağlı mı, girdi eşyası bağlı üretici/dış kaynaktan gelebiliyor mu, ilk bant/boru hızı yeter mi); Üretim Akışı sekmesinde panel. Gerçek save: 725 makine, 690 sağlam, 19 uyarı, 16 sorunlu. SINIR: ayırıcı/birleştirici/akıllı ayırıcı mantığı ve banttaki gerçek akış yorumlanmaz, bant ucu boş zincir 'bulunamadı' verir, hız yalnız ilk banttan, hangi porttan hangi eşya geldiği bilinmez. `ops.audit` hâlâ yalnız makine adedi.
- Tier karşılaştırması 7 tarif farkı: İNCELENDİ. `node tools/gamedata/compare-docs.cjs`: 291 tarifin 290'ı oyunun Docs en-US.json'ıyla girdi/çıktı/süre olarak AYNI (kalan 1, Automated Miner, ayrıştırma sınırı). Yani fark bizim veride değil; topluluk listesi yan ürünü/girdiyi farklı sayıyor (yöntem farkı). Veri düzeltmesi gerekmedi.
- Adım 4 YAPILDI: çok hücreli dağıtım (`m.extraCells`; hücreler arası taşıma bedeli yok) ve gerçek bant/boru malzemesiyle yer seçimi (`logistics.pathCost`: 2 m parça, Docs `mMeshLength` 200; ağırlık = km başına malzeme). Direk, asansör, destek malzemesi DAHİL DEĞİL. Açık: modül birleştirme/ayırma kararı (yalnız `combined` seçeneği var).
- Tarayıcı belleği: yalnız headless Chromium'da ölçüldü; düşük RAM'li telefonda denenmedi.
- Alt Tarifler: "Açık mı" sütunu save'den gelir; Hard Drive araştırması sürerken kaydedilmiş yeni kayıtla yenilenmesi gerekir.

## Power Shard (18 Aralık)
`shared/core/shards.js`: plan için gereken shard (saat hızı >%100: %150/200/250 = 1/2/3 shard, makine ve madenci başına; Resource Well baskılayıcı hariç) + save'deki shard/slug (envanter + Depot) ile karşılaştırma; slug -> shard Docs Constructor tarifleri (mavi 1, sarı 2, mor 5), Constructor'a 1 Somersloop = x2. Planlayıcı'da Plan sekmesinde satır + Kayıtlar'da save satırı. Varsayılan çıkarıcı saat hızı %100 KALIR (kullanıcı kararı; elle ayarlanır). Kullanıcı beyanı (manual): Mk.3 saf düğüm %250 = 1200/dk = Mk6 bant üst sınırı.

## Fabrika gruplama + oyun sonu tek tuş (18 Aralık)
- `modules.split(plan,{groups})`: birleşik modül (ör. demir+bakır); `modules.autoGroups(plan,{maxFactories,groups,region})`: modül sayısı sınırı aşılırsa toplam taşıma yükünü (akış x km, taşınan ham madde dahil) en az artıran çift birleştirilir, kullanıcı grupları korunur. `freedom` durumu: `groups`, `maxFactories` (0 = kapalı), `depotExtra`.
- Çok-hammaddeli tarifte kullanılan hammadde (kömür, kireçtaşı, azot...) artık kendi kaynak modülünü alır ve hub'a ham madde bağlantısı çıkar (eskiden yok sayılıyordu).
- Planlayıcı sağ panel: "Oyun sonu planı" (faz = oyuncunun tier'ı, save varsa save'den), süre, Depot'a ekstra %, en fazla fabrika; "🚀 Oyun sonu planını kur" tek tuş: kalan fazları hedef yapar (x(1+ekstra)), Modüller sekmesine geçer. Modüller: grup editörü, Depot yükleyici tablosu, darboğaz (uygun taşıma yok) denetimi.
- Sınırlar: birleştirme sezgisel (hücre düzeyi, arazi yok); darboğaz denetimi yalnız bağlantıda uygun taşıma seçeneği var mı; Depot'tan makineye çekme yok (Docs); plan "tüm tarifler açık" bitiş durumu tasarımıdır, kurulum sırası Yol Haritası'nda.

## Kullanıcı ve çalışma biçimi
- Türkçe konuşur. Token tasarrufu ister: caveman + ponytail eklentileri kurulu (`claude plugin marketplace add /home/user/caveman`, `.../ponytail`, sonra `claude plugin install caveman@caveman ponytail@ponytail`; yeni oturumda `Skill` ile `caveman:caveman` ve `ponytail:ponytail` çağırılır).
- Kısa, doğru, dürüst yanıt. Doğrulanmamış şeyi "doğrulandı" diye yazma. "%100 birebir" iddiası kurma.
- Eski 3 HTML dosyası (kök dizin) yedek, silinmez. Silinmesi gereken bir şey çıkarsa önce sor.
- `main`'e doğrudan birleştirme yetkisi kullanıcı tarafından verildi ("direk main ile birleştirebilirsin"). Geliştirme dalı `claude/keen-curie-i51rb3`. PR açmaya gerek yok.
- Canlı site: https://p9ggcdpkmw-maker.github.io/Satisfactory/ (Pages `main`'den yayınlar).

## Hedef
Oyun sonu eşyası + hız (örn. 2/dk) seçilince komple fabrika planı: en verimli alt tarifler (neden seçildiği, verimsiz seçimde uyarı, kullanıcı değiştirebilir), modüler fabrika (demir/bakır/alüminyum nerede), biyom/harita önerisi, tren/drone/kamyon/bant önerisi, %100 verimli makine sayısı, fabrika başına güç, sıralı kurulum yol haritası. Kullanıcı her adımda özgür (reddet/taşı/değiştir). Oyunun son sürümüyle birebir olmalı: **oyun şu an 1.2.5.3** (Steam). Sitede hâlâ "1.1" yazan etiketler var, düzeltilecek.

## Repo yapısı (özet)
- `index.html`, `assets/shell.{css,js}`: üst kabuk, iki sekme (iframe), birleşik yedek/yükleme.
- `autopilot/` (Akıllı Oto-Pilot): `index.html`, `style.css`, `js/01..12-*.js` (sözlük, tarifler, şablonlar, durum, üretim motoru, render...), `js/99-bridge.js`.
- `cockpit/` (Endüstriyel Kokpit): `index.html`, `style.css`, `js/app.js`, `js/bridge.js`.
- `shared/recipes.js`: **tek tarif kaynağı** (203 tarif). Oto-Pilot ve Kokpit eski nesnelerini buradan türetir (`buildAutopilotRecipes`, `buildCockpitRecipes`). `shared/machines.js`: makine güç tablosu.
- `tools/audit/`: wiki ile karşılaştırma betikleri (`README.md` içinde sıra). `bash fetch-wiki.sh && node cmp2.cjs && python3 c2.py` → şu an 308 eşleşen, 0 rakam farkı, 8 isim farkı.
- Eski yedekler: `Satisfactory_1*.html` (3 dosya).

## Yapılanlar
1. 3 HTML dosyası bölünüp Pages uyumlu hale getirildi (iframe src ile).
2. Tarif rakamları wiki'ye göre düzeltildi (Encased Industrial Beam/Pipe, Recycled Rubber, Turbo Electric Motor, Super-State Computer, MFG makinesi, BWD, Packaged Turbofuel, reaktör atığı vb.).
3. Ortak veri dosyası, değişken güçlü makineler (Particle Accelerator, Converter, Quantum Encoder: `powerMin/powerMax`, ortalama `power`), `recipeMW()` ile tarife göre güç.
4. Yol haritası ve bu devir dosyası yazıldı.

## Veri kaynakları ve kararlar
- Asıl kaynak: **kullanıcının oyunundaki `CommunityResources/Docs/en-US.json`** (1.2.5.3, 15 Aralık 2026 FICSMAS Hotfix, 5,5 GB güncelleme). Bulut Windows klasörüne erişemediği için dosyayı kullanıcının **yerel Claude oturumu** inceler (`docs/faz1/YEREL-OTURUM-TALIMATI.md`); bulut yalnızca türetilmiş raporu okur.
- Düğüm konumları: oyunun `Persistent_Level.umap` dosyasından FModel ile; küçük bir süzme betiği yazılacak (UE 5.6.1, FModel ayarında takılma olabilir). Olmazsa MIT `rockfactory/satisfactory-logistics` (`src/recipes/WorldResourceNodes.json`, 626 düğüm, 9 Haziran 2026, 1.2 öncesi olabilir) "doğrulanmadı" etiketiyle kullanılır. Wiki düğüm sayıları bu veriyle birebir aynı çıktı.
- Wiki (satisfactory.wiki.gg) çapraz kontrol: güncel (Patch 1.2.5.3 sayfası var). CC BY-SA, atıf yazılacak.
- Satisfactory Calculator: bot erişimine kapalı (robots.txt). Sadece kullanıcının elle kontrolü için; ondan toplu veri çekme.
- SatisfactoryTools repo verisi 1.0'da kaldı, kullanma. Ham oyun dosyalarını herkese açık repoya koyma; sadece türetilen veri ve kaynak notu.
- Kullanıcı kararları: harita bölge düzeyi kabul (düğüm koordinatı gerçek, biyom etiketi ızgara hücresinden yaklaşık, belirsizlik açıkça yazılır); yeni motor ayrı sekme olarak eklenir (eskiler silinmez); varsayılan %100 saat hızı, ayar isteğe bağlı. (Bu üçüne kullanıcı "tamam/planı sevdim" dedi; netleşmediyse kısaca teyit et.)

## Bilinen hatalar
- Oto-Pilot `WORLD_MAX_CAPS` Limestone 69.900, doğrusu 69.300 (wiki; formül: çarpan toplamı × 600).
- Miner hız tabanı: wiki "Maximum per min" Mk.3 + %250 hız (600). Kodda şu an 480 (saf düğüm %100, `RAW_EXTRACTORS`); tabanı açıkça etiketle.
- Kokpit `diluted_pfuel` yanlış ürünün (Fuel) altında; ürün Packaged Fuel.
- Hazır şablonların `powerMW`/`powerGenMW` değerleri doğrulanmadı.
- Oto-Pilot, Kokpit'in 203 tarifinden yalnızca 113'ünü kullanıyor; wiki'de ~90 fabrika tarifi uygulamada yok (Converter, paketleme, mühimmat, biyokütle, FICSMAS, ~14 alternatif).
- Oto-Pilot'un `AP` kopyasındaki "elle yazılmış META/STD" bayrakları hesaplanmıyor.

## Sıradaki adımlar
1. Yerel oturum raporu gelince yukarıdaki "ŞU AN" prosedürü. (Eski plan olan "klasör paylaşımı + `request_computer_folder`" bulut için **geçersiz**.)
2. Kullanıcı onayıyla Aşama 1: oyundan veri (`Docs.json`) → ortak veriyi yeniden üret, her sayıya kaynak+sürüm yaz, fark raporu. Sürüm etiketlerini 1.2.5.3 yap. Bilinen hata düzeltmeleri ayrı ve onaylı (YOL-HARITASI C7).
3. Düğüm verisi (FModel `Persistent_Level.umap` JSON'u veya MIT verisi + "doğrulanmadı" etiketi). FModel işi kullanıcıdadır, gerekirse yerel oturumla.
4. Onay sonrası `shared/core/` çekirdeği, sonra diğer aşamalar. Ayrıntı: `YOL-HARITASI.md`.

## Yeni fikirler (planda)
- Toplanabilir takibi: `.sav` yükle, toplananları haritada işaretle (`YOL-HARITASI.md` Aşama 3b). Kullanıcı PC'de `Docs.json` ile birlikte bir `.sav` dosyasını (`%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\`) `satisfactory-veri` klasörüne koyacak. Alternatif tarif durumu: aynı `.sav`'dan açık/açılması gereken alternatif tarifler (`YOL-HARITASI.md` Aşama 3c). Kullanıcı başka fikirleri sonra yazacak.

- Factory Intelligence şartnamesi (23 bölüm) analiz edildi, `YOL-HARITASI.md` "Factory Intelligence şartnamesi" bölümünde. Yapılamaz: canlı akış. Belirsiz: save'deki oyun modu ayarları. Kısmi: bağlantı denetimi, arazi. Tam metin: `docs/SARTNAME-FACTORY-INTELLIGENCE.md`.

- İkinci şartname (küresel tutarlılık, 8 madde) analiz edildi: `YOL-HARITASI.md` "Küresel tutarlılık şartnamesi", tam metin `docs/SARTNAME-EKI-GLOBAL-TUTARLILIK.md`. Açık karar: eski iki sekme ile yeni çekirdek ilişkisi (kullanıcı onayı bekliyor).

- Mimari karar onaylandı (`docs/SARTNAME-EKI-MIMARI-KARAR.md`): `shared/core/` yeni çekirdek, eski motorlar kalır, modül modül geçiş. **Aşama 0 tamamlandı, kullanıcı onayı bekleniyor** (`docs/faz0/RAPOR.md`, `npm test`). Bilinen hata kaydı `docs/faz0/BILINEN-HATALAR.md` (düzeltmeler onay bekler). Onay gelmeden Aşama 1'e geçme. Üretim motoru koduna **kullanıcı onayı olmadan başlanmaz**. Çelişki kaydı: `YOL-HARITASI.md` "Belge çelişkileri ve çözümleri" (C1..C9).

## Teknik notlar
- Her değişiklikten sonra tarayıcı testi: `node tools/audit/t2.cjs` (yerel sunucu + playwright; `NODE_PATH=$(npm root -g)`), JS hatası olmamalı. Tailwind ve fontlar CDN'den gelir.
- Uygulama verisi 2 uygulamada iki farklı biçimde tutulur; değişiklik **`shared/`** altında (alt dizinler dahil) yapılır; eski motor kodunda hata düzeltmesi için bkz. YOL-HARITASI C7.
- Commit sonuna: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ve `Claude-Session: https://claude.ai/code/session_01HGMq2cTQPbqJ6jmrMihKzD`.

## Yeni sohbette yazılacak mesaj
(Kısa form: "Devam. HANDOFF.md'deki ŞU AN bölümünden başla." Tam form aşağıda.)
"Devam edelim. Cevap vermeden önce sırayla şunları yap: 1) caveman ve ponytail kurulu mu kontrol et (`claude plugin list`); kurulu değilse `/home/user/caveman` ve `/home/user/ponytail` klonlarından kur (`claude plugin marketplace add <klasör>` sonra `claude plugin install caveman@caveman` ve `ponytail@ponytail`), 2) `Skill` ile `caveman:caveman` ve `ponytail:ponytail` etkinleştir, 3) `HANDOFF.md` ve `YOL-HARITASI.md` dosyalarını oku, 4) kaldığımız yerden başla."

Not: klonlar yoksa `add_repo` ile caveman ve ponytail repolarını oturuma ekle, sonra kur.

## Tarif araştırması (faz2)
`node tools/analysis/recipe-study.cjs` → `docs/faz2/TARIF-ARASTIRMASI.md`. Kıt-kaynak ağırlıklı (demir=1) maliyet; veri tahmini, oyunda ölçülmedi. Karar bekleyen: planlayıcı varsayılanı kıtlık ağırlıklı ham madde olsun mu (eşit ağırlık seçenek kalır).

## satisfactorytools.com verisi
Ham dosyalar `veri-ham/satisfactorytools/` (gitignore). Karşılaştırma: `docs/faz2/SITE-KARSILASTIRMA.md` (272/276 tarif birebir; 4 tarifte alt bayrağı farkı; 15 FICSMAS yalnız bizde). Kullanıcı oyun dosyası verince hızlı karşılaştır: 4 alt bayrağı, Space Elevator aşamaları, Depot.

## Tier karşılaştırması
`node tools/analysis/tier-compare.cjs` → `docs/faz2/TIER-KARSILASTIRMA.md` (xgamingserver tier listesi ↔ bizim hesap). Ham miktarda 20 S-tier'in 14'ü uyuşuyor; kıtlık ağırlıklı sıralama farklı; ~12 tarif bizde 0 (girdi/yan ürün sayımı farkı, incelenmedi). Pure Caterium Ingot makalede "Skip" ama verimizde %33 ucuz.

## Kaynak kıtlığı ağırlıkları (adım 1, bitti)
`World.scarcity()` / `resourceWeights()`; amaç `scarce` (varsayılan) = haritadan türetilmiş ağırlık, `state.weights` ile elle ezilir; "Kaynak ve durum" sekmesinde tablo + sıfırla. Eski planlar (objective `raw`) aynen çalışır. Sıradaki: adım 2 bölge modu, 3 zincir bölme, 4 çok bölge. Tasarım: `docs/faz2/HARITA-TASARIM-MOTORU.md` (fazla üretim → depo → Sink eklendi).

## Bölge modu (adım 2, bitti)
`state.region = {x,y (cm), km}`; Harita sekmesi "📍 Bölge seç" + yarıçap; `World.scarcity(region)` yalnız dairedeki düğümleri sayar, bölgede olmayan kaynak `missing` (ağırlık 1000, plan uyarı verir). Normalleme bölgedeki demir kapasitesi. Taşıma maliyeti ve arazi engeli YOK (yalnız yatay daire). Sıradaki: adım 3 zinciri modüllere bölme + yer önerisi, adım 4 çok bölge.

## Yer seçimi (adım 3, bitti)
`modules.optimize`: her hammadde modülü için kapasiteli aday bölgeler (ilk 8, bölge modunda daire içi), koordinat inişi + Weiszfeld ile montaj merkezi; amaç Σ akış(/dk)×yatay km en az. Örnek plan: 2430 → 536 (−%78) en yüksek kapasiteye koymaya göre. Modüller sekmesinde gösterilir. Eksik: arazi/yükseklik ve gerçek taşıma bedeli (belt/boru/ray, direk) yok; tek hücre ihtiyacı karşılamazsa yalnız uyarı (çok hücreli dağıtım yok = adım 4); modül birleştirme/ayırma kararı yok (yalnız kaynak ailesine göre modül + tek montaj merkezi).

## KALANLAR (oyun dosyası gelince) — tek liste
Kullanıcı kararı: adım 4 veri gelince yapılacak. Eksik veri uydurulmaz.

**Oyun dosyasından (Docs.json / save) alınacak:**
1. Space Elevator aşama maliyetleri (şu an kullanıcı girer).
2. Dimensional Depot hız ve kapasitesi; AWESOME Sink puan/bilet tablosu.
3. Taşıma: belt/boru/ray hızı ve segment uzunluğu, direk ve boru maliyeti.
4. Makine ayak izi (modül alanı) ve arazi/yükseklik engeli.
5. 4 tarifte "alternatif" bayrağı farkı: Alternate_Coal_1, Alternate_Coal_2, Alternate_EnrichedCoal, Alternate_PolyesterFabric (sitede alt değil, bizde alt).
6. Açık şematikler / alt tarifler (`.sav`), toplanan eşyalar, mevcut fabrika bağlantıları.
7. **Gerçek oyun ikonları** (harita, akış şeması, tarif listesi): oyundan çıkarılmış PNG'ler (FModel vb.) kullanıcı sağlar → `assets/ikon/`, sonra `shared/data/map-icons.js` `REAL` tablosuna anahtar→yol. Şu an kendi vektör şekillerimiz var. satisfactorytools ikon API'si "yalnız resmi uygulama" (403) → kullanılmaz; wiki.gg otomatik erişime kapalı.
8. Gerçek `.sav` + `@etothepii/satisfactory-file-parser` (tarayıcı içi, Web Worker, salt okunur): Dünya/Save durum şeridi, Üretim Akışı, Fabrika Yerleşimi, toplananların otomatik dolması. Parser 1.2 save'ini okuyor mu henüz DENENMEDİ.
9. Akış şeması: makine/eşya ikonları, modül (bölüm) kutuları, etiket çakışması iyileştirmesi.
10. Açılış sayfası: kök `index.html` hâlâ Akıllı Oto-Pilot ile açılıyor; Yeni Planlayıcı 3. sekme. Varsayılanı değiştirmek kullanıcı onayı ister. Eski motorlar yalnız "yüzde yüz doğru" onayından sonra silinir.

**Adım 4 (kod):** çok hücreli dağıtım (tek bölge yetmezse), modül birleştirme/ayırma kararı (hammadde yanında mı, son hatta mı), fazla üretim → depo → Sink akışı, gerçek taşıma bedeliyle yer seçimi.

**Açık sapmalar (incelenmedi):** tier karşılaştırmasında Heavy Oil Residue, Sloppy Alumina, Coke Steel, Super-State Computer, Instant Scrap, Petroleum Diamonds, Infused Uranium Cell sayı farkı; 8 tarif Converter kapalıyken çözülemiyor.

**Oyunda ölçülecek örnekler:** önceki "KULLANICIDAN BEKLENEN" listesi (Smelter, Pure Iron Ingot, Particle Accelerator/Converter MW, Miner Mk.3, Somersloop, %150 saat hızı).

**Kullanıcı kararları (kapandı):** toplanabilirler ve harita görseli herkese açık, kaynak notu durur. `autopilot/index.html:374` "(1.1)" büyük olasılıkla harita kodu (başındaki yazı gezegen adı); dokunulmaz. Petrol ağırlığı özel ayarlanmaz: tüm kaynaklar haritadaki düğümlere ve çıkarılabilir kapasiteye göre sıralanır (şu anki hesap, petrol 5,69). Eski motorlar (Oto-Pilot, Kokpit): kullanıcı yalnızca yeni kaynakların %100 doğru olduğundan emin olunca silinmesini istedi; oyun dosyası/ölçümle doğrulanmadan silinmez (şu an doğrulanmadı, SİLME).

## Öneri rozeti (bitti)
Plan satırında: kilitli değilse "öneri" + topluluk tier rozeti (`shared/data/tiers.js`, yalnız bilgi); kilitliyse "önerilenden %X pahalı". "tarif seçenekleri" düğmesi her seçeneği ZORLAYARAK planlayıp tablo verir (`ops.recommend`: maliyet = amaç ağırlıklı hammadde, katı ham madde, su, yapı, MW, öneriye göre %); "Bunu seç" kilitler, "kilitleri kaldır" öneriye döner. En mantıksız tarif de seçilebilir. Sınır: seçenek karşılaştırması ürünü kendi başına planlar (diğer satırların etkileşimi yok); tier listesi tek kaynak, bazı yerlerde çelişiyor (TIER-KARSILASTIRMA.md).

## Öneri bağlamı (güncelleme)
`ops.recommend`: hedef varsa öneri TÜM PLANA göre (her seçenek ürüne zorlanıp seçili hedefler yeniden planlanır; `planCost`, `vsBestPct`), "tek başına" sütunları ayrıca (`cost`, `vsAlonePct`, `bestAlone`). Hedef yoksa `context:'alone'`.

## FICSIT kontrol merkezi arayüz kabuğu (additive)
- `planner/ficsit.css` + `index.html` yeniden düzen: sol gezinme (15 öğe), orta içerik/harita, sağ girdi paneli, üstte durum şeridi, altta alt paneller. Motor (`shared/core`) değişmedi; eski sekme id'leri (`plan, moduller, tasima, hammadde, yol, isletme, kaynak, harita`) aynı.
- Yeni: Ana Panel (açılış), Tarif Ansiklopedisi, Alt Tarifler, Hard Drive, Kayıtlar; hedefsiz açılır. "Üretim Akışı" ve "Fabrika Yerleşimi" = "henüz yok" (save gerekir).
- Toplananlar: `state.collected` (anahtar `tip:x,y`), haritada toplanan gri/soluk, bilgi panelinde "Toplandı" kutusu, filtrede `toplanan/toplam`; JSON dışa/içe aktarmada taşınır.
- Save kutusu (Kayıtlar): sadece dosya adı/boyut gösterir, ayrıştırıcı BAĞLI DEĞİL, dürüst mesaj verir. Sonraki adım: gerçek `.sav` + `@etothepii/satisfactory-file-parser` (Web Worker, tarayıcı içi, salt okunur).
- Hedef eklenince varsayılan sekme Ana Panel'den Planlayıcı'ya geçer.

## Üretim akış şeması (Planlayıcı sekmesi)
- `shared/core/diagram.js` (`SFCore.diagram.build`): plandan düğüm (kaynak, makine grubu, hedef, fazla) + ok (eşya, /dk). Ok hızı = üreticinin payı × tüketici ihtiyacı (hesap). Döngü (yan ürün geri dönüşü) kenarları `back` = kesikli. Test: `tests/core-diagram.test.js`.
- `planner/app.js` `flowSvg()`: planın üstünde `<details open>`; kutu = makine adı ×adet · saat, ok = eşya ve /dk. Ok bağlantı noktaları kutu kenarında dağıtılır; tekerlek=yakınlaştır, sürükle=kaydır, çift tık=sıfırla. Yoğun planda bazı etiketler hâlâ üst üste binebilir.

## Harita simgeleri
- `shared/data/map-icons.js` (`SFIcons.glyph`): her kaynak/toplanabilir için ayrı şekil (kendi çizdiğimiz vektörler; oyunun resmi ikonu DEĞİL). Gerçek oyun ikonu eklenirse `REAL` tablosuna anahtar→dosya yolu yazılır, o anahtar için resim kullanılır. satisfactorytools ikon API'si "yalnız resmi uygulama" dediği için oradan ikon ÇEKİLMEDİ.
- Gerçek ikon için gereken: oyundan çıkarılmış PNG'ler (kullanıcı sağlar), `assets/ikon/` altına.

## UI cilası (akış şeması sığdırma, bildirimler, durum şeridi)
- Akış şeması açılışta kutuya sığdırılır (`flowT.auto`); tekerlek/sürükleme otomatiği kapatır; "Sığdır" ve "Tam ekran" düğmeleri, çift tık = sığdır.
- Üstteki not/bilgi kutuları tek "ℹ N not ve bilgi" kutusunda toplanır; hatalar (kırmızı) açık kalır.
- Durum şeridi yalnız değeri olan kutuları gösterir ("bilinmiyor" kutuları kaldırıldı; boşsa şerit gizli).
- Hâlâ açık: eşya/tarif adları İngilizce (Türkçe ad tablosu oyun dosyasından gerekir), dar ekranda plan tablosu kart biçimi, şemada sütun başlıkları ve kutu seçince ok vurgusu.

## EN / EN+TR / TR ad seçici (Yeni Planlayıcı)
- Üst çubukta `EN | EN+TR | TR` (varsayılan EN+TR, `localStorage sf-lang`). Eşya ve makine adları plan tablosunda, şemada, hedef listesinde değişir. Tarif adları ("Alternate: ...") İngilizce kalır.
- Kaynak: `shared/data/names-tr.js`, `node tools/data/build-names-tr.cjs` ile eski Oto-Pilot sözlüğünden (110 ad) üretilir. **Durum: manual, oyunla doğrulanmadı** (örn. "Wire = Bakır Tel" resmî olmayabilir). Çevirisi olmayan ad İngilizce kalır (~90 eşya, 18 makine).
- Düzeltme/ekleme: `tools/data/names-tr-fix.json` ({"English ad": "Türkçe ad"}) yazıp üretici betiği çalıştır. Oyundaki resmî Türkçe adlar gelince bu dosyayla ezilir.
- Eksik: tarif adları, modül adları, harita/tarif ansiklopedisi bazı metinler.

## Tasarım denetimi (impeccable/ui-ux-pro-max/taste/diagram-design kılavuzlarına göre)
Eklentiler HOOK'larıyla KURULMADI (impeccable ve understand-anything oturum/araç sonrası komut + otomatik güncelleme hook'u çalıştırıyor); yalnız SKILL.md metinleri kılavuz olarak okundu. Ölçülen: yatay taşma yok, h1/main/lang var, etiketsiz girdi yok, odak halkası var (`planner.css`). Düzeltildi: `+ Hedef ekle` kontrastı (3.5:1 → koyu metin/turuncu), `summary` ve onay kutusu hedef boyutu >=24px, `prefers-reduced-motion`.
Yapıldı: sütun başlıkları (Hammadde/Aşama n/Hedef), kutu seçince yalnız onun okları vurgulu (diğerleri sönük), etiket yalnız kalın oklarda veya üzerine gelince, uzun adlar kısaltılıp tooltip. Açık: 25+ düğümlü şemayı iki şemaya bölme (örn. hammadde→ara, ara→hedef).

## Şema: serbest sürükleme + saat dağılımı
- Kutular sürüklenip bırakılır (`flowPos`, `localStorage sf-flowpos`, "Düzeni sıfırla"); sürükleme seçimi tetiklemez. Boşluğu sürükle = kaydır, tekerlek = yakınlaştır.
- Kutuda saat dağılımı yazar: `6×%100 + 1×%4,4` (tam makineler %100, son makine kesirli). Bu planlayıcının varsayılan davranışı; hepsi eşit saatte olsun diye "Dengeli saat hızı" seçeneği var.
- Hedef kutusunda EN adı (örn. "Turbo Motor") EN+TR modunda da bulunur (önceki "Eşya bulunamadı" hatası düzeltildi).
- Doğruluk: matematik dengesi testli (girdi = çıktı), ama tarif/güç verisi `estimated`; oyunda ölçülmedi.

## Harita yerleşimi
- Harita sekmesi iki sütun: solda büyük harita (sütun genişliği, 1920 px ekranda 984 px), sağda sabit filtre/legend/bilgi sütunu (`.mapgrid`, 1100 px altında tek sütun). Simgeler küçültüldü, modül etiketleri çakışınca aşağı kayar ve yakınlaştırmayla ölçeklenir.
- `view()` iç içe çizimi sıraya alır (odaktaki girdi blur/change tetikleyince "node to be removed" hatası veriyordu).

## VİZYON / GEREKSİNİMLER (kullanıcı, kod YAZILMADI; sıra: önce save okuma)
Hedef: yeni save'de oyun sonu eşyalarını seç → haritada komple oyun planı + merkez depo üssü; kullanıcı oyunda yalnız inşa eder.
1. **Depo (bulut) sayıları yalnız Dimensional Depot için:** MAM yükseltmesiyle yükleme 240/dk (max), 5 stack. Bunlar manual girdi (Docs'ta yok); başka yerde kullanılmaz. Depo modu: modüller fazlayı depoya yükler, girdiyi depodan çeker; yükleyici sayısı = ceil(hız/240) eşya başına.
2. **Makineler:** overclock/underclock (var: `state.clock`, `evenClock`), Somersloop (var: `state.sloops`, slot sayısı `D.machines[..].sloops`): girdi aynı kalır, çıktı ×2, güç artar. Tam verim, darboğazsız tam sayı makine; fazla ürün Sink'e.
3. **Save okuma (salt okunur, tarayıcıda), her fabrika için:**
   - Envanter: eldeki Somersloop vb. Plan "X fabrikasında 5 sloop lazım, sende 3 var → 2'sini haritadan bul" der; eksik sloopları oyuncu konumuna en yakın toplanmamış sloop işaretleriyle gösterir (oyuncu konumu save'de var).
   - Açık/kapalı tarifler: kapalı bir alternatif tarif planda işe yarıyorsa "şunu aç" önerisi; kullanıcı istemezse reddeder, plan o tarifsiz yeniden hesaplanır (`unlockedAlt`/`forbid` ile mevcut mekanizma).
   - Mevcut yapılar ve bağlantılar (kurulu fabrika denetimi `ops.audit`).
   - Toplananlar (`state.collected` otomatik dolar).
4. Tüm planlar "açık varsayım" olarak başlar, kullanıcı değiştirebilir; save okununca gerçek durumla değişir.
5. Engel: `@etothepii/satisfactory-file-parser` gerçek bir 1.2 `.sav` ile DENENMEDİ. Gerçek save gelmeden envanter/konum/tarif alanlarının adları bilinmiyor; uydurulmaz (ekranda "bilinmiyor").
6. Sıra önerisi: (a) tarif sayısı satırı + araç çubuğu + güç/yapı özeti, (b) save ayrıştırma (gerçek .sav ile), (c) depo modu, (d) tam sayı makine + Sink, (e) oyun sonu preset'i + komple harita planı.

## Araç çubuğu paketi (üretim akış şeması)
- Sol çubuk: geri al / ileri al (düğüm sürükleme geçmişi, localStorage), sığdır, tam ekran, etiket aç/kapa, yerleşimi sıfırla, PNG indir (`uretim-semasi.png`).
- Şema altı özet şeridi: MW, yapı, tarif sayısı, "N alternatif tarif açılmalı" (hesaplanan; Hard Drive sayısı kesin değil, tahmin).
- Hammadde/stok kutuları ilk tüketicinin bir sütun soluna yerleşir (`shared/core/diagram.js`).
- PNG yalnızca indirme olayıyla test edildi; içerik görsel olarak elle kontrol edilmedi.

## Oyun içi ekran görüntüsü doğrulamaları (kullanıcı, oyun 1.2.5.3 CL#588266) — status: manual
- Oturum ayarları: Space Elevator Deliverable Cost x1, Recipe Parts Cost x1, Power Consumption x1 (hepsi Default), Node Randomization Default, Purity All Pure, Teknik Kademe 8. Sürüm satırı `++FactoryGame+rel-main-1.2.6-CL-588266`, menüde 1.2.5.3.
- Space Elevator Aşama 4 (Montaj Projesi, "İtki Sistemleri", Tier 9 açar): Assembly Director System 500, Magnetic Field Generator 500, Thermal Propulsion Rocket 250, Nuclear Pasta 100. Hepsi 0 teslim. Aşama 5 ve sonrası henüz görülmedi (UNKNOWN).
- Güç formülü oyunla UYUŞTU: Constructor 4 MW taban; %250 + Somersloop x2 çıktı = 53,7 MW (4·2,5^1,3219·4 = 53,71; Somersloop güç çarpanı = çıktı çarpanının karesi); %60 = 2 MW (hesap 2,04); döngü 4 s / 0,6 = 6,7 s (oyun 6,7 sn), 6 s / 2,5 = 2,4 s (oyun 2,4 sn). Girdi/çıktı dk hızı saat ile doğrusal; Somersloop çıktıyı x2 yapar, girdiyi değil.
- Dimensional Depot: yükleme hızı ve stack artışı araştırma ağacında kademeli (Hard Drive kütüphanesi > Uzaylı Teknolojisi). "Yükleme güncellemesi: 120/dk" düğümü henüz alınmamış görünüyor (ödül metni "%12,5"), sonrası kilitli. Mevcut hız ve kaç stack kademesi açık = save'deki satın alınmış şematiklerden okunmalı; 240/dk sabit varsayılmamalı.

## Space Elevator fazları (`shared/data/space-elevator.js`, status manual)
Wiki tablosu (kullanıcı ekran görüntüsü), faz 1-5, x1 çarpan; faz 4 oyun ekranıyla uyuştu, diğerleri oyunda doğrulanmadı. Henüz UI'ya bağlı DEĞİL (planlayıcı hedefi olarak "kalan faz maliyeti" sıradaki iş). Wiki notu: sonraki fazlar önceki faz parçalarını da ara ürün olarak ister (örn. Modular Engine toplam 1.625), yani gerçek ham madde ihtiyacı faz tablosundan büyük; plan bunu üretim zinciriyle hesaplar.

## Depot yükseltmeleri (`shared/data/depot.js`, status manual)
Wiki: varsayılan 15/dk ve 1 stack; yükleme 30/60/120/240 dk, stack 2/3/4/5; her kademe maliyeti ağaçlarda aynı (3/47, 7/103, 13/151, 23/199 Mercer/SAM). 120/dk ve %500 maliyetleri oyun ekranıyla uyuştu. Kayıt (guncel.sav) okundu: UploadBoost_01-02 + StackExpansion_01-03 alınmış => şu an 60/dk, 4 stack; ekran görüntüsüyle tutarlı (120/dk ve %500 alınmamış). `SFDepot.fromSchematics(mPurchasedSchematics adları)` bunu hesaplar. Kullanıcı hedefi 240/dk + 5 stack = tam yükseltme. UI'ya bağlı değil.

## Wiki + oyun ekranı çapraz kontrolü (Somersloop, Overclock, Miner, jeneratör, Sink) — status manual
Doğrulananlar (wiki ekran görüntüsü ↔ en-US.json ↔ kullanıcının oyun ekranı):
- Güç formülü `taban · saat^1,321929 · (sloop çıktı çarpanı)^2`: Miner tablosu (Mk1 5, Mk2 15, Mk3 45 MW; %250: 16,8 / 50,4 / 151,1) formülle uyuşuyor. Docs üssü 1,321929 (koddaki 1,321928, fark etkisiz).
- Miner hızı = saflık (0,5/1/2) · saat · taban (Mk1 60, Mk2 120, Mk3 240 /dk); Docs'ta çevrim 1 / 0,5 / 0,25 sn, 1 parça. Oyun ekranı Mk1 saf kireçtaşı: 120/dk, 5 MW, 0,5 sn uyuştu.
- Power Shard: her shard +%50 saat (Docs `mExtraPotential` 0,5), 3 shard = %250 (ekranda 150/200/250 basamakları).
- Somersloop yuva ve yuva başına artış (Docs): Constructor 1×1,0; Foundry, Refinery, Assembler, Converter 2×0,5; Manufacturer, Blender, Particle Accelerator, Quantum Encoder 4×0,25; hepsi tam dolu = x2 çıktı, güç = çıktı çarpanı². ÇELİŞKİ: Docs'ta Smelter ve Packager yuvası 0. Oyunda kontrol edilmeli.
- FICSMAS Fiyonku ekranı: 2 hediye → 1 fiyonku, 12 sn; %250 + sloop: 4,8 sn, 25 giriş / 25 çıkış /dk, 53,7 MW; %60: 20 sn, 6 giriş / 3 çıkış, 2 MW.
- Jeneratör gücü (wiki = Docs): Biomass 30, Coal 75, Fuel 250, Nuclear 2500 MW; Geothermal Docs'ta taban 0 (saflığa bağlı, wiki 50-600).
- Sink: kupon maliyet formülleri wiki'de (ilk 3 kupon 500, sonra 250·(ceil(n/3)-1)²+1000, 2998. kuponda sabit 249.501.250). Eşya puanı Docs'ta `mResourceSinkPoints` (örn. Iron Plate 6).
Eksikler: Sink işleme hızı (eşya/dk) ve toplam puan/dk; Geothermal 50-600 MW'ın saflık eşlemesi; Alien Power Augmenter (Docs: 500 MW taban, +%10 boost, yakıt gerekir; wiki dipnotu görülmedi); Oil/Water/Fracking saflık çarpanları ve hızları; yakıt tüketim hızları (Docs enerji değerinden hesaplanır, wiki ile karşılaştırılmadı); jeneratörde overclock etkisi; kısmi sloop dolumunda güç (yalnız tam dolu doğrulandı).

## İkinci wiki/ekran turu (Mercer, kısmi sloop, Geothermal, jeneratör overclock, Augmenter) — status manual
- Mercer Sphere: dünyada 298 (wiki, 1.0), MAM araştırmaları için 98, uploader/depo yapımı için 200 kalır; sınıf `Desc_WAT2_C`, stack 50. Üçüncü taraf araçtaki 298 toplamla aynı.
- Kısmi Somersloop (Manufacturer, 4 yuva, oyun ekranı): 1/4 = x1,25; 2/4 = x1,5; 3/4 = x1,75 (Docs: 1 + dolu·0,25 ile uyuşuyor; Assembler/Refinery 2 yuva için 1 + dolu·0,5). Çıkış hızı çarpanla artar, giriş aynı. Panel "Güç Yok" iken güç hep 55 MW (taban) gösterdi => kısmi dolumda güç (çıktı çarpanı² varsayımı) HENÜZ DOĞRULANMADI; çalışan makinede ekran gerekli.
- Geothermal (wiki): 31 gayzer (9 impure, 13 normal, 9 pure); ortalama 100 / 200 / 400 MW, dalgalanma 0,5x-1,5x ortalama; toplam ort. 7100 MW (3550-10650). Overclock edilemez. Güç depolama önerisi: impure 0,5, normal 1, pure 2. Planlayıcı ortalamayı kullanmalı.
- Jeneratör overclock (oyun ekranı, 3 shard %250): Coal 187,5 MW (=75·2,5), su 113 m³/dk (=45·2,5), Fuel 625 MW (=250·2,5). Güç ve su doğrusal. Yakıt tüketiminin doğrusal olduğu varsayım (yakıt koymadan görüntü), doğrulanmadı.
- Alien Power Augmenter (wiki): her biri bağımsız +500 MW; çarpan = 0,1·yakıtsız + 0,3·yakıtlı (yakıtlı = 5 Alien Power Matrix/dk); toplam = (mevcut üretim + APA·500) · (1 + çarpan). Maliyet: 10 Somersloop, 50 SAM Fluctuator, 100 Cable, 50 Encased Industrial Beam, 25 Motor, 10 Computer.
Kalan eksikler: Sink işleme hızı; Oil/Water/Fracking hız ve saflık; yakıt tüketim hızları (wiki/oyun); kısmi sloop gücü (çalışan makine); Smelter/Packager yuva çelişkisi (kullanıcı henüz bakmadı).

## Üçüncü oyun ekranı turu (tam sloop gücü, yakıt, Smelter/Packager, Shredder) — status manual
- Manufacturer çalışırken 4/4 Somersloop (x2): 220 MW = 55 · 2² (Yüksek Hızlı Bağlayıcı: giriş 210 Quickwire + 37,5 Cable + 3,75 Circuit Board /dk, çıkış 7,5/dk = 3,75·2, 16 sn). Tam dolu güç = çıktı çarpanı² ÇALIŞAN makinede doğrulandı. Kısmi dolum gücü hâlâ ölçülmedi.
- Coal Generator %250, Compacted Coal yakıtı: 17,86/dk, 187,5 MW. Docs enerji değeri Compacted Coal 630 MJ: 187,5·60/630 = 17,857 => yakıt tüketimi saat ile doğrusal (doğrulandı). Su 113 m³/dk (45·2,5).
- Smelter (Iron Ingot, 4 MW): oyunda 1 Somersloop yuvası var (x2 önizleme 30 -> 60/dk). Docs `mProductionShardSlotSize` Smelter için 0 diyor => Docs yuva değeri tek başına güvenilir DEĞİL; oyunda doğrulanmamış makineler: Foundry, Converter, Quantum Encoder (kullanıcının saydıkları: Constructor 1, Assembler 2, Manufacturer 4, Refinery 2, Particle Accelerator 4, Blender 4).
- Packager (10 MW): yuva yok (Docs 0 ile uyuşuyor).
- AWESOME Shredder (Sink): kullanıcının tabanında standart puan 1.372.234 p/dk; DNA 0 p/dk. Sink'in kendi eşya/dk üst sınırı ekranda yok (eksik).

## Dördüncü oyun ekranı turu (Foundry, Water/Oil Extractor, kısmi sloop gücü) — status manual
- Foundry (Alt: Copper Alloy Ingot): 2 Somersloop yuvası (2/2 = x2, 16 MW taban, 6 sn); Docs 2 yuva ile uyuşuyor.
- Manufacturer 2/4 sloop ÇALIŞIRKEN (Yüksek Hızlı Bağlayıcı): 123,8 MW = 55 · 1,5² => kısmi dolumda da güç = çıktı çarpanı² (doğrulandı; çıktı 5,625/dk = 3,75·1,5).
- Water Extractor: %100 = 2 m³/sn döngü = 120 m³/dk, 20 MW; %250 = 300 m³/dk, 67,2 MW (20·2,5^1,3219 = 67,1), çevrim 0,4 sn. Saflık yok (sabit normal).
- Oil Extractor (saf düğüm): %100 = 240 m³/dk, 40 MW, 0,5 sn; %200 = 480 m³/dk, 100 MW (40·2^1,3219=100); %250 = 600 m³/dk, 134,3 MW. Taban 120 m³/dk · saflık(0,5/1/2) · saat. 600 m³/dk = Mk.2 boru üst sınırı ("Maksimum Akış Hızı").
- Aşama 5 maliyeti: oyunda henüz doğrulanamaz, wiki tablosu kullanılıyor (kullanıcı kararı).
Eksik: Fracking (Resource Well Pressurizer + extractor) hız/güç/saflık; Sink eşya/dk; Converter ve Quantum Encoder yuva sayısı (oyunda).

## Beşinci tur (Resource Well, Sink, Particle Accelerator) — status manual
- Resource Well Pressurizer (wiki): 150 MW taban (saat^1,3219 ile uyuşuyor: %25 24, %50 60, %200 375, %250 503,66 MW), Extractor güç istemez, Pressurizer akıştan bağımsız tam güç çeker (standby yok). Satellite düğüm hızı %100: impure 30, normal 60, pure 120 m³/dk (%250: 75/150/300); Pressurizer saati TÜM satellite'lere uygulanır. Kuyu toplamları (%250, wiki): Nitrogen 12.000 (2/7/36 düğüm, 6 kuyu), Crude Oil 2.700 (8/6/4, 3 kuyu), Water 13.125 (7/12/36, 8 kuyu): düğüm sayısı·hız ile hesap tutuyor. Tier 8 Advanced Aluminum Production ile açılır; Extractor yükseltme 10 m head lift.
- AWESOME Sink: 30 MW, boşta güç çekmez, tek Sink üst sınırı 1.200 eşya/dk (Mk.6 bant). Eşya puan tablosu wiki'de; 18 eşyalık örnek Docs `mResourceSinkPoints` ile birebir (fark 0), yani tam kaynak Docs. Sink'lenemeyenler: Power Slug/Shard, Hard Drive, Mercer Sphere, Somersloop, Alien kalıntıları, Uranium Waste (Plutonium Fuel Rod istisna) vb.
- Docs: bant hızı Mk1 120 / Mk6 2400 (iki katı = 60 / 1200 /dk, Sink 1200 ile tutarlı); boru akış sınırı Mk1 5, Mk2 10 (m³/sn; Mk2 = 600 m³/dk, oyunda "Maksimum Akış Hızı 600" ile tutarlı).
- Değişken güç (Particle Accelerator, Plutonium Pellet, oyun ekranı 250-750 MW): Docs tarif alanları `mVariablePowerConsumptionConstant`=250 ve `Factor`=500 => aralık 250..750, ortalama 500. Bina düzeyi tahmini aralıklar Docs'ta: Particle Accelerator 250-1500, Converter 100-400, Quantum Encoder 0-2000 (tarife göre değişir; tarif alanı kullanılmalı). Sloop/overclock ile çarpım doğrulanmadı.
- Particle Accelerator 4/4 sloop yuvası (ekran).
Eksik: Converter ve Quantum Encoder sloop yuva sayısı; değişken güçlü makinelerde saat/sloop çarpımı (aralık nasıl ölçekleniyor).

## Converter ve Quantum Encoder (wiki, status manual)
- Converter: 100-400 MW, ortalama 250 MW (üçgen dalga, döngü başı %62,5, %100 ve %25 uçları); Docs bina aralığı 100-400 ile aynı.
- Quantum Encoder: ortalama 1000 MW, en çok 2000 MW; döngünün her %10'unda basamaklı: 1000, 200, 800, 1600, 1200, 1000, 1800, 400, 2000, 0,1 MW (ortalama 1000,01; Docs 0-2000 ile uyumlu). Planlayıcı ortalamayı kullanmalı; şebeke dalgalanması ayrı not.
- Sloop yuvaları (wiki bilgi kutusu, kullanıcı görüntüsü): Converter 2, Quantum Encoder 4; Docs ile uyuşuyor (2x0,5 ve 4x0,25). Her ikisi overclock edilebilir. Overclock/sloop ile değişken güç aralığının ölçeklenmesi doğrulanmadı (varsayım: tüm eğri aynı çarpanla).

## SOHBET TEMİZLENDİ → DEVAM TALİMATI (17 Aralık 2026, kullanıcı: "devam" yazınca TÜM işleri halledeceksin)
Kullanıcı kuralları (sohbetten): Türkçe, kısa ve dürüst. Oyundan/wiki'den gelmeyen sayıyı "doğrulandı" yazma; etiketler estimated/calculated/manual/unknown. Wiki kullanıcı için kabul edilen kaynak (topluluk wiki'si, `manual` etiketle; çelişki olursa Docs ile karşılaştır, kullanıcıya sor). Eksik ekran görüntüsünü TEK SEFERDE hepsini iste, tek tek sorma. Ham oyun dosyaları (`veri-ham/`, .sav, en-US.json) asla commit edilmez. PR yok; `claude/keen-curie-i51rb3` ve `main`'e itilir. Eski motorlar silinmez. Oyun 1.2.5.3 CL#588266, tüm ekranlar aynı sürümden (kullanıcı bildirimi).

**Dosya durumu:** `.sav` ve `en-US.json` kopyaları yalnız eski konteynerde `veri-ham/oyun/` altındaydı (gitignore, kalıcı değil). Gerekirse kullanıcıdan yeniden iste; kayıt henüz yenilenmedi (Tier 9 açılınca yeni kayıt atacak). `origin/veri/yerel-rapor` dalında faz-1 raporları (`docs/faz1/SAVE-RAPOR.md`, `DOCS-JSON-RAPOR.md`, `tools/gamedata/analyze-docs.cjs`) var, main'e birleştirilmedi (yalnız docs + araç, kod yok): kullanıcıya sorup birleştir.

**Save'den okunan alanlar (Node'da çalıştı, 5,1 MB, 3 sn, 556 MB RAM; `@etothepii/satisfactory-file-parser` 4.1.2; tarayıcıda DENENMEDİ):** `BP_SchematicManager_C.mPurchasedSchematics` (açık şematikler; Alt tarifler `Schematic_Alternate_*`; depo yükseltmeleri `Research_Alien_CentralUploadBoost_01..04_C` ve `CentralStackExpansion_01..04_C`), `FGRecipeManager.mAvailableRecipes`, `BP_ResearchManager_C.mUnclaimedHardDriveData` (20 seçilmemiş Hard Drive), `mLootedDropPods` (65), `BP_GamePhaseManager_C` (şimdiki Phase_3, hedef Phase_4), Space Elevator `InputInventory` (teslim edilen parçalar; yalnız ilk yuvalar boş görüldü, hepsi okunmadı), `FGCentralStorageSubsystem.mStoredItems` (Depot, 90 kalem), `Char_Player` envanteri ve konumu, bina alanları `mCurrentRecipe`/`mCurrentPotential`(yoksa %100)/`mCurrentProductionBoost`/`transform.translation` (cm), `levels[*].collectables` (toplananlar), düğüm saflığı hepsi Pure, `BP_GameState_C.mIsSpaceElevatorBuilt`=false (anlamı bilinmiyor, yorumlama). Saklanmayacak/dışa aktarılmayacak: `mapOptions`, `sessionName`, `saveName`, `saveIdentifier` (kişisel veri).

**Oyun ayarları bu dünyada:** Space Elevator maliyet x1, tarif maliyeti x1, güç x1, düğüm rastgeleleştirme Default, saflık All Pure, Teknik Kademe 8, süre 207:45:13. Depot şu an 60/dk ve 4 stack; hedef tam yükseltme 240/dk ve 5 stack (ağaçta 120/dk ve %500 alınmamış).

**Doğrulanmış sayısal kurallar (özet, ayrıntı yukarıdaki bölümlerde):**
- Güç = taban · saat^1,321929 · (sloop çıktı çarpanı)². Çıktı çarpanı = 1 + dolu yuva · yuva başına artış. Yuvalar: Constructor 1x1,0; Smelter 1x1,0 (oyunda doğrulandı, Docs 0 diyor, YANLIŞ); Foundry/Assembler/Refinery/Converter 2x0,5; Manufacturer/Blender/Particle Accelerator/Quantum Encoder 4x0,25; Packager 0. Sloop giriş miktarını değiştirmez, yalnız çıktıyı artırır.
- Power Shard +%50 saat, 3 shard = %250. Saat dakika hızını doğrusal, süreyi ters orantılı değiştirir (4 s %60'ta 6,7 s).
- Miner = saflık(0,5/1/2) · saat · taban (60/120/240); güç Mk1 5, Mk2 15, Mk3 45 MW. Water Extractor 120 m³/dk 20 MW; Oil Extractor 120 m³/dk · saflık 40 MW; Resource Well Pressurizer 150 MW (Extractor güç istemez), satellite hızı saflığa göre 30/60/120 m³/dk @%100. Boru Mk2 600 m³/dk üst sınır; bant Mk6 1200/dk.
- Jeneratör (hepsi saat ile doğrusal güç, su ve yakıt): Coal 75, Fuel 250, Nuclear 2500, Biomass 30 MW; Geothermal ortalama 100/200/400 MW (impure/normal/pure; 31 gayzer, overclock yok); Alien Power Augmenter: +500 MW ve çarpan 0,1 (yakıtsız)/0,3 (yakıtlı).
- Değişken güç: tarif alanı sabit+faktör (Plutonium Pellet 250-750), planlamada ortalama (Particle Accelerator tarife göre, Converter 250 ort., Quantum Encoder 1000 ort.).
- Sink: 30 MW, 1200 eşya/dk üst sınır, puan = Docs `mResourceSinkPoints`; kupon maliyeti 250·(ceil(n/3)-1)²+1000 (ilk 3 kupon 500); DNA kuponu 1000·ceil(n/3).
- Space Elevator: `shared/data/space-elevator.js` (Aşama 4 oyunda doğrulandı); Depot: `shared/data/depot.js` (15/dk ve 1 stack taban; 30/60/120/240 dk; 2/3/4/5 stack; maliyetler 3/47, 7/103, 13/151, 23/199 Mercer/SAM). Mercer Sphere dünyada 298 (98 araştırma, 200 uploader); Hard Drive 118.

**YAPILACAKLAR (sırayla, kullanıcı hepsini "devam"da yapmanı istedi; her adım testli, eski özellik bozulmaz):**
1. Çekirdeğe makine tablosu (yukarıdaki sloop yuvaları + güç formülü) bağlı mı kontrol et; farklıysa düzelt (özellikle Smelter, Converter, Quantum Encoder). Değişken güç ortalaması.
2. Save okuma (Web Worker, tarayıcıda, YALNIZ OKUMA, yüklenmez, orijinali değiştirme): hangi alt tarifler açık => `unlockedAlt`; kapalı bir alt tarif planı iyileştiriyorsa "şu tarifi aç" önerisi, kullanıcı reddedebilir ve plan yeniden hesaplanır; envanter ve Depot stoğu; sahip olunan vs gereken Somersloop ve oyuncu konumuna göre en yakın toplanmamış sloop; mevcut binalar (tarif, saat, sloop); Depot kademesi (`SFDepot.fromSchematics`); Space Elevator fazı ve teslim edilen miktar; toplananlar haritada. Parser tarayıcıda 556 MB RAM sorunu olabilir: ölç, rapor et. Okunamayan alan "bilinmiyor" gösterilir; gerçek ve hesaplanan veri görsel ayrı.
3. Depot modu: uploader sayısı = ceil(hız / yükleme hızı); 240/dk ve 5 stack YALNIZ Depot için geçerli (kullanıcı elle seçebilir veya save'den okunur); varsayım "tüm alt tarifler açık" düzenlenebilir.
4. Tam sayı makine (hepsi %100, tek kesirli makineden kaçın), fazla üretim Sink'e (1200/dk ve 30 MW sınırı, puan Docs'tan).
5. Oyun sonu hazır ayarı ve tüm haritaya plan; Space Elevator "kalan faz maliyeti" hedefi (`SFSpaceElevator.cost(phase, çarpan)`, save'den teslim edileni düş).
6. Türkçe isimler: oyun şu an Türkçe, ekran görüntülerinde Türkçe adlar var (örn. Kauçuk=Rubber, Demir Külçesi, Yüksek Hızlı Bağlayıcı, Modüler Motor, Madenci, Plütonyum Paketi, Boş Kutu, Sıkıştırılmış Kömür, Kömür/Yakıt Jeneratörü, Petrol/Su Çıkarıcı, Uzay Asansörü, Montaj Projesi, Teknik Kademe). Oyun klasöründe `CommunityResources/Docs/` altında Türkçe dil dosyası varsa (adı sürüme göre değişir) kullanıcıdan iste; yoksa ekran görüntülerinden `tools/data/names-tr-fix.json` doldur. Etiket manual.
7. Açık eski maddeler (üstteki KALANLAR bölümü): satisfactorytools standart-tarif sayı karşılaştırması (bizde Turbo Motor 16/dk standart tarifle 968 yapı/13,0 GW; kullanıcı kendi araçta aynı ayarla bakacak), gerçek oyun ikonları (`assets/ikon/` + `SFIcons.REAL`; kullanıcı görsel verirse), landing varsayılanı (kullanıcı onayı), eski motor emekliliği (yalnız kullanıcı "yüzde yüz emin" derse).
8. Faz 5 sonrası: Aşama 4 teslim edilince Aşama 5 ekranını doğrulat (wiki değerleri `manual`).

## Güncelleme: Türkçe Docs dosyası alındı

- Kullanıcı Türkçe Docs dosyasını verdi: `veri-ham/oyun/tr.json` (UTF-16LE, gitignore'da, commit edilmez). `mDisplayName` Türkçe isimleri içerir (Ham Petrol, Demir Cevheri, Kömür...).
- DEVAM görevi 6 (Türkçe isimler): isimleri bu dosyadan çıkar, `tools/data/names-tr-fix.json` elle yazma. Etiket: `calculated` (oyun dosyasından).
- Kullanıcı `.sav`/`en-US.json`'ı repoda tutmaya izin verdi ama GitHub'a GÖNDERME (repo public, git geçmişi kalıcı). Dosyalar sadece `veri-ham/oyun/` altında yerel kalır. Konteyner sıfırlanırsa kullanıcıdan yeniden iste.

## Kullanıcı kararı (17 Aralık, akşam)
Uzay Asansörü faz maliyetleri: wiki tablosu (`shared/data/space-elevator.js`) TEMEL ALINIR; oyunda ilerleyince kullanıcı doğrulama/düzeltme gönderir. Faz 5 ekranı beklenmez.

## Kontrol turu (17 Aralık): denetlenmemişleri denetle
- Bağlantı denetimi, gerçek save üstünde `network.js`'ten bağımsız elle bant yürüyüşüyle sınandı. "Bağlı değil" bulgularının hepsi gerçek (konnektör save'de boş). "Bulunamadı" bulgularında yukarı akış tarandı: hiçbir üretici makineye ulaşılmadı (uçlar boş bant/bölücü girişi); sahte pozitif bulunmadı. Tek not: Motor/Stator/PCC üreticisinde bir Packager çıkışına bağlı bant var, ama Packager o ürünü üretmez, bulgu doğru.
- Telefon: Pixel 5 görünümü + 4x CPU kısıtı ile gerçek .sav içe aktarma 4,8 sn, JS hatası yok, ana iş parçacığı yığını ~10 MB. Kısıt yalnız ana iş parçacığına uygular, ayrıştırma worker'da. Gerçek telefon RAM'i HÂLÂ ölçülmedi (masaüstü Chromium süreci +~370 MB idi; düşük RAM'li telefonda sorun çıkabilir).

## KALANLAR (17 Aralık, sohbet temizlenmeden önce; kullanıcı müsait olunca yapılacak)
Kullanıcı "devam" yazınca bu listeyi tekrar yaz, sırayla ilerle. Bende tek başına yapılabilecek iş kalmadı.
Kullanıcı notu: telefon RAM'i önemli değil; PC'de gerçek .sav yüklendi, açıldı, sorun çıkmadı.
1. **Gerçek oyun ikonları** (harita ikonları oyundan olmadığı için kullanıcıya hoş gelmiyor). Kullanıcıdan FModel PNG'leri gerekir → `assets/ikon/` + `SFIcons.REAL`.
2. **14 çözülemeyen Hard Drive pod konumu.** Kullanıcıdan FModel ile `Persistent_Level.umap` çıktısı gerekir.
3. **Oyun içi ölçümler** (kullanıcı verecek; tek seferde toplu iste): Smelter Iron Ingot, Pure Iron Ingot, Particle Accelerator/Converter MW aralığı, Pure node'da Miner Mk.3, 1 sloop slotu dolu güç, %150 clock MW, sloop/overclock değişken güç ölçeklenmesi.
4. **Modül birleştirme/bölme kuralı**: kullanıcı kuralı söyleyecek.
5. **EN SON, son kontrolde:** açılış sayfası varsayılanı (planlayıcı önce açılsın mı) ve eski motorlar/üç eski HTML sekmesinin kaldırılması. Yalnız kullanıcı "yüzde yüz doğru" derse yapılır.
Bırakılanlar: faz 5 / faz 1-3 ekranları yoksayıldı (wiki Space Elevator maliyetleri taban).

## Su (18 Aralık)
- `shared/data/water.js`: `assets/harita-biyom.jpg` renk eşiğinden 100x100 su maskesi (estimated; biyom renkleriyle karışma payı var, Blue Crater gibi). `W.waterNear(x,y)` en yakın göl/deniz uzaklığı (m).
- `sites.layout`: su borusu taşıma maliyetine girer; her modül kendi suyunu çıkarır (net su, brüt kullanıma orantılı), `m.water = {perMin, extractors100, extractors250, pipes, distKm}`.
- Doğrulanmadı: göl çıkarıcı sınırı, 9 m derinlik şartı, Water Extractor %250 = 300/dk (kullanıcı beyanı), Mk.2 boru 600/dk.

## Fazla üretim → Depot → Sink (18 Aralık)
- `shared/core/overflow.js` `assign(plan, modules, dp, stock)`: tam sayı yerleşim artığı üretici paylarına göre modüllere dağılır; `m.surplus = {items(Depot yükleyici/dolma), sinks, sinkMW, solidPerMin, blocked}`. Sink sayısı = katı fazla ÷ 1200 (Depot dolunca tamamı Sink'e gider, hat tıkanmaz). Sıvı/puansız fazla Sink'e gidemez: kartta uyarı.
- Doğrulanmadı: taşan akışı ayıran bina (Overflow Splitter) adı/kademesi veride yok; Sink 30 MW/1200 dk manual.

## Tavan ve bant verimi (18 Aralık)
- `state.siteCap` (varsayılan 3): fabrika başına makine tavanı = siteCap × toplam/K. `state.beltPct` (varsayılan 100): bant hızı çarpanı, `logistics.setDerate`; 98 ≈ 1180/dk kullanıcı deneyimi (manual, Docs değeri 1200). Boru etkilenmez.
- Uzun hatta tren: lojistik karşılaştırması bant/boru/kamyon/tren/dron arasında mesafe ve hıza göre zaten öneriyor.

## Şartname karşılaştırması (18 Aralık)
- Eklendi: fabrika başına 3 alternatif konum (toplam taşıma yükü farkı % + su uzaklığı), genişleme payı (%250 yerel kapasite - ihtiyaç).
- Yok / yapılamıyor: arazi-yükseklik-inşaat alanı (veri yok), pompa/yükseklik sınırı, ara depo/tampon boyutu, tren istasyon süreleri gerçek ölçüm, per-ürün stok hedefi ve geri doldurma süresi, save'den mevcut fabrika/makine/tarif okuma (yalnız şematik, envanter, Depot, faz okunuyor; tarayıcıda denenmedi).

## Depot yeri + kurulum özeti (18 Aralık)
- `state.depotWhere` ('hub' | 'factory'): `overflow.depotWhere` Depot'a ayrılan ekstra üretimi merkezde ya da üreten fabrikada yükler (`m.depotExtra`); 'factory'de merkeze giden bağlantı o kadar azalır ve taşıma önerisi yeniden hesaplanır. Merkez yoksa en çok üreten modül.
- Modüller sekmesinde "Kurulum özeti" tablosu: yer, hücre, makine, MW, ne nereye (km, taşıma), Depot, Sink.
- Düzeltildi: `sites.js` best hücresi `caps` taşımıyordu; save ile bir hammaddenin seçili olmayan hücreden taşınması hesabı çökertiyordu (UI testi bunu eski/stale görünümle gizlemişti, test artık `#depotWhere` bekliyor).

## Kurulum Rehberi (18 Aralık)
- `shared/core/guide.js` `build(res, nm)`: modülleri A, B, C... (merkez M) harflendirir; yön ızgara hücresinden ("sağ üst"); her bağlantı için "eşya X/dk: araç ile, km. neden" cümlesi.
- Yeni sekme "Kurulum Rehberi" (`rehber`, oyun sonu tek tuşu buraya açar): yer listesi, tıklayınca o yerin şeması (`flowSvg(sub)`, gelen eşyalar "gelir:", giden "gider:"), gelen/giden bağlantılar (karşı uca göre gruplu), Depot/Sink, makine listesi.
- Yön: sabit 7x6 ızgara, üçte bir eşikleri. Taşıma kuralı logistics.recommend (hız >= 240/dk ya da >2,5 km tren) olduğu gibi; kısa mesafede tren önermesi bu kuraldan gelir.

## Kurulum sırası = oyun ilerlemesi (18 Aralık)
- `guide.build`: her tarif ve bina için açılış Tier'ı (Milestone tier; Tutorial/Custom = 0; MAM ve Hard Drive alternatifi Tier'sız, not düşülür). Modül `start` (ilk aşama) ve `need` (son aşama) Tier'ı; harfler `start`'a göre artar (A = en erken kurulabilen), merkez M sonda.
- Rehber detayında "Kurulum aşamaları": hangi Tier'da hangi tarif/makine eklenir. Kapsam: Tier'a bakar; faz/Space Elevator ve oyuncunun gerçek açılmış şematikleri (save) sıralamaya girmiyor.

## Enerji takvimi (18 Aralık)
- `guide.build().power`: Tier Tier eklenen MW (aşama MW'si = tarif+çıkarıcı powerMW), kümülatif MW, o Tier'da açık santrallerden öneri (kural manual: >2500 MW ve Nükleer açıksa Nükleer, yoksa Fuel, Kömür, Biomass), adet, yakıt/dk, yakıtın çıkarıldığı fabrika.
- Bilinen sınır: santral yakıtı planın hammaddesine EKLENMİYOR (ayrıca çıkarılmalı); Fuel/Nükleer yakıtı planda üretilmiyorsa "ayrı kurulmalı" yazar; nükleer atık yok; santral yeri yalnız yakıt hammaddesinin çıkarıldığı fabrika.

## Kurulum programı (oyuncunun durumuna göre) (18 Aralık)
- `guide.build(res, nm, unlockedList, playerTier)` → `program`: Tier Tier adımlar; her adımda önce açılacak Milestone'lar (`toUnlock`, maliyetiyle), o anda kurulabilecek yapılar (modül başına), eklenen MW ve santral önerisi. Açık/kapalı: save'den açık şematikler varsa onlar, yoksa `state.playerTier` (kullanıcı seçer, varsayılan 0).
- Hard Drive/MAM tarifleri satırda ⚠ ile işaretlenir (save varsa açık/kapalı). Bilinen sorun: planlayıcı varsayılan olarak alternatif tarifleri açık sayıyor, bu yüzden erken Tier'larda çok alternatif çıkabilir; "yalnız standart tarif" ya da save yükleme bunu kısıtlar.
- Hesaba KATILMAYAN: eldeki envanter/stok (inşaat malzemesi), oyuncunun mevcut fabrikaları, Space Elevator fazı.

## Oyun sonu hedefleri mantığı (18 Aralık)
- Hedef = Uzay Asansörü kalan parçaları (`endgame.remaining`: çalışılan fazdan faz 5'e, teslim edilenler düşülür) ÷ süre (dk) + isteğe bağlı kalan Milestone maliyetleri (`endgame.milestones`: açık olmayan Milestone şematiklerinin maliyeti; save varsa açık şematikler, yoksa oyuncunun Tier'ı). Hız = adet ÷ süre (kullanıcı tercihi). Depot ekstra yalnız asansör parçalarına uygulanır.
- Seçilen faz yükseldikçe hedef türü azalır (Faz 4-5 = 7 parça türü, Faz 5 = 4). Oyuncunun Tier'ı seçildiyse (save yoksa) çalışılan faz en az o Tier'ın fazı olur.
- Kapsam dışı: MAM araştırma maliyetleri, Depot yükseltmeleri (Mercer/SAM), santral/bina inşaat malzemesi, stok hedefleri.

## Aşama aşama boyutlandırma (18 Aralık)
- `endgame.sizing({stageMin:120, buildMin:600, ...})`: aşamalar = Asansör fazları, HUB Tier Milestone'ları, Tier'a göre inşaat (`endgame.buildCosts(plan, ekstra%)`: planlanan makinelerin yapım malzemesi, makinenin açıldığı Tier'a göre; bant/boru/santral/direk dahil DEĞİL). Eşya hızı = en büyük aşamanın ihtiyacı ÷ pencere (Asansör/Milestone 120 dk, inşaat 600 dk) + Depot dolumu ((5 stack × stack boyutu − save'deki stok) ÷ 120). Fabrika en büyük aşamaya göre kurulur; aşamalar ardışık sayılır.
- "Oyun sonu planını kur" bunu kullanır: ilk geçişte inşaatsız plan çıkar, makine maliyetinden inşaat aşamaları eklenip ikinci geçiş yapılır (tek yineleme, yaklaşık). Seçili tariflerle üretilemeyen hedefler ayıklanır ve uyarıda yazar. Rehberde "Üretim hızları nereden geliyor?" tablosu (state.sizing).
- Sonuç büyüklüğü (Tier 0'dan, 120/600 dk): ~11.000 demir cevheri/dk (kullanıcının tahminiyle uyumlu) ama ~144 GW; süreler büyütülünce hızlar küçülür. Süre değerleri kullanıcı tercihi, "ideal" oyuncuya göre değişir.

- İnşaat penceresi artık kurma hızından: `qBuildPace` (saatte makine, varsayılan 30, manual varsayım) → buildMin = ilk geçiş plan makine sayısı ÷ hız × 60. Ölçüm: hız 30/60/120 makine/saat için güç ~140 GW, demir cevheri ~10.3-10.5k/dk (yani inşaat penceresi sonucu neredeyse değiştirmez; güç/ham madde asıl olarak Asansör fazlarının aşama süresinden gelir: 120 dk=141 GW, 240=70, 480=35, 960=17).

## Haritada fabrika rozetleri
- Kare işaret kaldırıldı. Fabrika/maden noktası, ham madde ikonlarıyla (en çok 3) rozet olarak çizilir; merkez turkuaz "M" dairesi.
- Etiket kısa: "Demir madeni", "Bakır fabrikası", "Montaj merkezi". Tam ad tooltip'te (`m.name`). Kod: `vMap()` içinde `SFIcons.glyph` + `C.modules.FAM`.
- Toplanabilir konumları save ile doğrulandı (667 nesne, ortanca 47 cm). Su maskesinde kalan 18 nokta sığ kıyı/gölet, hata değil.

## Site kabuğu sadeleştirildi
- Eski Oto-Pilot/Kokpit sekmeleri gizli (`hidden`), `autopilot/` ve `cockpit/` yalnız `tests/core-vs-old` karşılaştırması için duruyor. Kök dizindeki 3 eski tek-dosya HTML silindi.
- Çift başlık ve "çekirdek" yazıları kaldırıldı; kabuk sekme çubuğu gizli, planlayıcı doğrudan açılır.
- Fabrika adları kısa: "Demir fabrikası · X5Y3".

## Tam sekme taraması (save'li/save'siz, plan, TR/EN/Basit)
- 16 sekme x 5 senaryo: NaN/undefined/boş sayfa/JS hatası yok.
- Düzeltilenler: Hard Drive sekmesi save varken "bilinmiyor" diyordu (artık save'den); Fabrika Yerleşimi uydu zeminli; "veri bekliyor" rozeti artık plan/save varken kalkar; denetim etiketleri Türkçe (Uygun/Uyarı/Eksik); harita notu güncel; Ana Panel başlığı save'den + elle.
- Bilinen: "HARD DRİVE" büyük harf noktası (lang=tr CSS), kozmetik.

## Gece turu (bant/boru malzemesi)
- `logiMat(modules)` (planner/app.js): bant/boru seçilen bağlantıların malzemesi inşaat toplamına eklendi; tren/kamyon/drone yolu, direk, yükseltici yok. Test: "inşaat malzemesine bant/boru eklendi".
- "HARD DRİVE" noktalı İ: chip etiketleri `lang="en"`.
- YAPILMADI (bilerek): santral yakıtını LP'ye/ham toplama katmak (tabloda zaten Yakıt /dk var, LP'yi değiştirir, riskli); kurulu makine çıktısını hedeften düşmek (anlamı belirsiz); FModel/arazi/azot/oyun içi ölçüm (dış veri gerekir).

## Kullanıcı kararları (19 Aralık): kurulu fabrikalar, santral yakıtı, yapım şeması
- **Santral yakıtı plana dahil (şart):** `freedom.compute` -> `st.fuelInPlan` (varsayılan true), `st.fuelGen` ('auto': toplam güç 3 GW üstü Nükleer, altı Kömür; Kömür/Yakıt/Nükleer seçilebilir). Güç -> santral adedi -> yakıt+su hedefi döngüsü LP ile (6 tur), sonra tek yerleşim hesabı. Sonuç `c.fuel`. Nükleer atık modellenmedi. Arayüz: `#qFuelGen`. Test: `tests/core-fuel.test.js`.
- **Kurulu fabrikalar eşya bazlı:** Rehber'de "Save'deki fabrikalarım plana katılsın mı?" tablosu (`haveCard`, `saveProd`): save'deki tarif çıktısı /dk (saat dahil) ve her eşya için Say kutusu; sayılan eşya `state.have` ile plandan düşer. "Hepsini say / Hiçbirini sayma". Başka işe gidip gitmediğini bilemez.
- **Yapım şeması:** Rehber'deki tarif listesi yerine her fabrika/aşama için `buildCard`: soldan sağa kutu zinciri (makine adedi, çıktı, hız) + numaralı adımlar (makine, tarif, girdi nereden, çıktı nereye). `guide.build` aşamalara `ids` ekler.

## Fabrika Paneli (sade yapım şeması)
- Yeni sekme `fabrika` (`vFab`): fabrika düğmeleri + tek fabrikanın tüm yapım şeması. Haritadaki fabrika rozetine (`data-fac`) ya da Rehber kartındaki "Fabrika paneli" düğmesine tıklayınca açılır.
- `buildCard`: kutu zinciri (N × makine, çıkan eşya, hız) + tek satırlık adımlar ("N × makine kur, hızı %X yap, tarif: Y, çıkanı Z'ye yolla"). Girdi/çıktı hızları "ayrıntı" altında. Ayrıntılı akış şemasına düğme var.

## 19 Aralık: Tier 9 varsayımı, toplam boyutlandırma, külfet, Depot fabrikada (kullanıcı kararı, sırayla yapıldı)
- **Doğrulama:** `endgame.milestones` toplamı wiki "Total materials needed" ile 32 kalemde uyuşuyor; tek fark Tier 0 HUB (veride `Tutorial`, tier'sız) bizde sayılmıyordu, `mileTier` ile Tier 0 oldu. Test: `core-endgame.test.js`.
- **Boyutlandırma:** `sizing({totalMode})` hız = tüm aşamaların toplamı ÷ toplam pencere (hat bir kez kurulur, oyun sonuna yeter). UI `#qTotal` (varsayılan açık), `#qAllOpen` Tier 9 varsayımı (varsayılan açık: faz 1'den, tüm Milestone, teslimat/ilerleme yok sayılır; `state.allOpen` alt tarifleri de açar; save'deki stok ve kurulu makine yine düşer). `szBase` (planner/app.js).
- **Alternatif eşiği (`planner.pruneAlts`):** kazanç ÜRÜN düzeyinde (alternatifin ana çıktısı için 1/dk tek hedef planı; ilk sürümde tüm plana oranlıyordu, büyük planda hepsini eliyordu, düzeltildi). Eşik = max(%10, 0,025 × külfet); külfet = eklenen tarif sayısı + 2 × yeni makine türü + 3 × yeni hammadde türü (standart plana göre yeni olanlar; ağırlıklar manual tahmin). Makine artışını karşılamayan elenir. `plan.pruned` {gain, machInc, burden, need}.
- **Depot fabrikada (`state.depotWhere='factory'`):** `sites.layout({noHub})` merkez kurmaz; hedef ürünler (katı) üretildiği fabrikadan Depot'a yüklenir (`overflow.depotWhere`, hedef hız `m.depotExtra`'a eklenir).
- **Ölçüm (oyun sonu, 340 dk, Tier 9 varsayımı):** eski (tepe aşama + merkez) 2499 makine / 77,4 GW / 8 fabrika+merkez; yeni (toplam + Depot fabrikada) 1123 makine / 34,3 GW / 7 fabrika, merkez yok. Alternatif 13/80 tarif. Eşik 0'da (tüm alternatifler) 459 makine / 18,9 GW ama demir 165 (basit olmayan zincirler).
- **Hard Drive alternatif Tier'ı (kullanıcı: tarifler Tier listesine göre açılıyor):** `guide.altTier(id)` = {tier (girdilerin en erken yolu: Milestone, Docs'ta 'Custom' ama Tier'lı Schematic_N-x-x, ya da MAM = Tier 1 + mam bayrağı), buildTier (makine de açık), ok}. Wiki ile uyuşuyor: Electric Motor Tier 8, Rigor Motor Tier 4 + MAM Quartz (makine Manufacturer Tier 6, buildTier 6). Tür 'Tier'ımı önemse' (`#qAllOpen` kapalı, `state.allOpen===false`, save yok): planlayıcı yalnız buildTier <= playerTier olan alternatifleri kullanır (`freedom.altsByTier`). Standart tarifler Tier'a göre kısıtlanmaz. Türetilmiş, oyunda doğrulanmadı.
- **Açık:** külfet ağırlıkları ve %10 eşiği manual; erken oyun geçici kurulum/yerinde tarif değişimi (Tier'a göre yükseltme noktası) kodlanmadı, plan yalnız bitmiş tasarımı verir.

## DEVAM ET: tarif seçimi ve filtre (19 Aralık, kullanıcı kararı bekleyen/verilen)
Kalıcı izin: testler (`npm test`, `NODE_PATH=$(npm root -g) npm run test:ui`) sorunsuz geçerse sormadan `main`'e gönder (PR yok). Bitince kullanıcıya Türkçe rapor ver (yapılanlar, emin olunanlar, yapılamayanlar).

### Bulgu (ölçüldü)
- Tarif sayıları (girdi/çıktı) veriyle uyumlu. Sorun tarif SEÇİMİ: varsayılan amaç `scarce` (en az kıt kaynak), save yokken tüm alternatifler açık varsayılıyor.
- Örnek: 100/dk Iron Plate tek hedef: varsayılanda 7 tarif (6 alternatif: Pure Iron Ingot, Heavy Oil Residue, Coated Iron Plate, Diluted Fuel, Recycled Plastic, Recycled Rubber) 12 makine; `standardOnly` ile 2 tarif 13 makine. Çözücü 1 makine/biraz demir için petrol zinciri kuruyor.
- Oyun sonu planı (senaryo 1): 31 alternatif, 24 Converter (Sulfur/Caterium/Bauxite/Uranium/Ficsite dönüşümleri, Reanimated SAM ister), 204 rafineri Pure Copper Ingot, 90 rafineri Pure Iron Ingot, 10 demir madencisi.
- Plan TEK ORTAK AĞ: her tarif tek satır, tüm tüketiciler paylaşır (üç ekran görüntüsünde aynı makine sayıları). Fabrika kopyalanmıyor.

### Kullanıcının istediği (yapılacak)
1. **YAPILDI (19 Aralık, `SFCore.diagram.focus`, testli; kutu 'bu hedefe N' payı, ok hızları paylı):** Akış şeması filtresi (`planner/app.js` `focusSet`, `flowOnly`) paylı olmalı:** şimdi hedeften geriye bağlantıları izleyip her düğümü TAM makine sayısıyla gösteriyor. Olması gereken: ortak fabrikanın yalnız o hedefe giden payı. Örn. kauçuk fabrikası 100/dk üretip 20'si Iron Plate zincirine gidiyorsa "Rubber: 20/dk (toplam 100'ün payı)", makine sayısı/saat hızı orantılı ("Rubber Refinery ×12, bu hedefe 2,4"). Pay: her düğümün çıktısını tüketici bağlantılarının akışına oranla, hedeften geriye doğru yay (bağlantı akış miktarları `shared/core/diagram.js` kenarlarında var). Diğer hedeflere giden pay o görünümde yer almaz.
2. **YAPILDI (19 Aralık, kullanıcı kararı D: 'mantıklı tarifi sistem seçsin', eşik %10):** `planner.pruneAlts` (`opts.altMinGain`, varsayılan 0,10, 0 = kapalı): kullanılan her alternatif için kazanç = max(o olmadan hammadde maliyet artışı, standart plana yalnız o eklenince düşüş); kazanç <%10 ya da makine artışını karşılamıyorsa yasaklanıp yeniden çözülür (en çok 4 tur, kilitliye dokunulmaz, sonuç `plan.pruned`, önbellekli). Ölçüm: 100/dk Iron Plate 7 → 3 alternatif; Reinforced Iron Plate 60/dk demir 720 → 281 (eski 7 alternatifli plan <144 idi); oyun sonu planı alternatif 41 → 2 ama makine 344 → 676 (kazanç yalnız hammaddeden ölçülür, makine tasarrufu sayılmaz; istenirse kural değişir); ilk hesap ~2 sn. Eski madde (yalnız bilgi): (A/B/C önerisi; kullanıcı "öyle olmaz" dedi, yani bunları doğrudan uygulama):** kullanıcı itirazı "her zincir için ayrı fabrika kurulmaz, ortak fabrika dağıtır". Yani plan mantığı (ortak ağ) doğru; asıl sorun hangi yolun seçildiği (saçma görünen alternatif zincirleri). Uygulamadan önce kullanıcıya şunu sor/netleştir: varsayılan alternatif politikası (A: alternatifler yalnız save'den açıksa/izinle; B: Converter varsayılan kapalı; C: amaç en az makine/güç öne çıksın). Onay gelmeden varsayılanı değiştirme (testler alternatifli planlara bağlı).
3. Tarif seçiminde plan "öncesinden" düşünmeli: bir ortak fabrika (örn. kauçuk) kurulduysa onun çıktısı tüm tüketicilere dağıtılır; filtre ve rehber bunu paylı göstermeli (madde 1).

### Eski açık işler (dış veri/karar)
14 Hard Drive konumu (FModel), arazi/yükseklik, azot kuyusu düğüm verisi, oyun içi güç ölçümü, Sink hızı/yakıt tüketim hızları, erken Tier alternatif tarifler, uydu kenar çözünürlüğü, nükleer atık, merkez başlığı "Merkez M (Water)" -> "Montaj merkezi", uzun iki dilli tarif adlarının kısaltılması, Fabrika Paneli'ni uzun planlarda ekran görüntüsüyle kontrol.

## 19 Aralık (2): Fabrika Zinciri (Tier sıralı, merkezsiz)
- Kullanıcı isteği: "A fabrikası demir: şu kadar madenci, şu kadar pişirici, kalanı B'ye gönder; B kömürle çelik yapar..." Yani coğrafyasız, ilerleme sırasıyla, kutu kutu.
- `shared/core/chain.js` `build(plan, {nm, maxFactories, depotItems, minMachines})`: fabrika = ham madde ailesi, sıra = `guide.rawTier` (ham maddenin ilk kullanıldığı standart tarifin Tier'ı, hesaplanmış, oyunda doğrulanmadı). Tarif, dolaylı ham madde atalarının en geç ailesinin fabrikasına gider (su atlanır) => akış hep ileri, döngü yok. 8 makineden küçük ya da `maxFactories` üstü fabrikalar komşuyla birleşir (sıra bozulmaz).
- Çıktı: her fabrikada `miners` (Mk.3 / Mk.2 / Mk.1 adetleri, saf düğüm %100), `steps` (makine adedi, %100 + son makine saat, girdi/çıktı), `sends` (fabrikaya / Depot'a / artan), `ins` (yalnız önceki fabrikalardan). Hedef eşyalar (katı) üretildiği fabrikadan Depot'a.
- UI: yeni sekme "Fabrika Zinciri" (`vChain` in planner/app.js), plan hesaplanınca varsayılan açılır. Eski Rehber/Fabrika Paneli (coğrafi `sites.layout`) yerinde.
- Bilinen: alternatif tarifler (örn. Coke Steel Ingot) petrol atasını zincire sokar, o fabrika şişer; konum/mesafe yok (taşıma ayrı); santral fabrikaları yok; "Depot nerede" ayarı bu görünümde kullanılmaz.
- Test: tests/core-chain.test.js.

## SIRADAKİ İŞLER (kullanıcı onayladı, bu sırayla)
1. **Save'den kullanılan düğümler:** save dosyasındaki kurulu çıkarıcıları (miner, oil extractor, water extractor, frack) oku, en yakın `shared/data/nodes.js` düğümüne eşle; kullanılan düğümleri `world.sites`/`sites.layout` adaylarından çıkar (fabrika/maden oraya konmasın). Şu an save.js çıkarıcı OKUMUYOR (tools/save/extract-unlocks.cjs yalnız unlock/depot/collectibles). Parser bundle'ı genişlet.
2. **Tam konum:** şu an yerleşim 1,024 km'lik hücre etiketi (X3Y2) veriyor; kullanıcı haritada gidip kuracak. Çıktıya düğüm bazlı net konum ekle: hangi düğüm(ler), koordinat (cm→oyun içi), saflık, hangi hammaddeler aynı yerde (demir+bakır aynı bölge). Zincir kutularına "nerede kur" satırı.
3. **Enerji (tek şebeke):** santraller yakıtın bulunduğu fabrika kutusunda, şebekeye bağlı; Tier takvimi (A'da başlangıç biyokütle, sonra kömür, petrol, nükleer); güç hattı "Gelen"de.
4. **Tarif seçimi zincire bağlı:** fabrika sırası önce; tarif o aşamada elde olan hammaddeyle yapılabiliyorsa seçilir (örn. çelik demir+kömürle, Coke Steel Ingot petrol fabrikasına demir taşımaz).
5. **"Mevcut fabrikalarımı hesaba katma" seçeneği (save ile):** kullanıcının save'i 200 saat, Tier 8; fabrikasını beğenmiyor, yeniden başlamak istemiyor. Save'den açık tarif/Tier, Hard Drive, Sloop/Shard, envanter ve Depot stoğu KALIR; kurulu üretim (fabrikalar, çıkarıcılar) seçenek açıkken yok sayılır, plan sıfırdan önerilir. Kullanıcı eski fabrikaya dokunmadan yenisini kurar, yenisi çalışınca eskiyi yıkar (geçiş planı). KARAR: kurulu çıkarıcıların düğümleri YASAK (varsayılan); sistem başka düğüm önerir, eski fabrika çalışırken yenisi kurulur. İsteğe bağlı 'serbest' modu sonra.
- Kural: kullanıcı "başla" demeden kod yazılmaz.
6. **Sadeleştirme (en sona, içerik doğru olduktan sonra):** tek ekran, üç adım: hedef (Uzay Asansörü ya da eşya+hız, isteğe bağlı save) -> "Planı çıkar" (tüm ayarlar varsayılan) -> yalnız Fabrika Zinciri (üstte Enerji -> A -> B... şeridi, kutularda "nerede kur / kaç madenci / makineler / nereye gönder", her fabrikada "kurdum" işareti, sıradaki açılır). Görünür sekmeler: Plan, Harita, Ayarlar. Diğer 11 sekme "Gelişmiş" menüsünde (silinmez). Sağ panel ayarları "Gelişmiş ayarlar" açılırında. Tarayıcı testleri güncellenir.
7. **Makine görselleri:** wiki'den indirilebildi (denendi, çalıştı): `https://satisfactory.wiki.gg/images/<Makine_Adi>.png` (örn. Constructor.png, 512x512 şeffaf PNG, 162 KB). Plan: ~30 makine (Miner Mk.1/2/3, Oil/Water Extractor, Resource Well Pressurizer, Smelter, Foundry, Constructor, Assembler, Manufacturer, Refinery, Blender, Packager, Particle Accelerator, Converter, Quantum Encoder, Biomass Burner, Coal/Fuel/Nuclear generator, Dimensional Depot) indir, 96 px'e küçült (~10-15 KB), `assets/ikon/` altına koy, atıf notu ekle (wiki CC BY-SA, oyun sanatı Coffee Stain Studios, hayran içeriği; KAYNAKLAR.md + README). Oyun dosyalarından (.pak) çıkarılan görsel repoya KONMAZ. Fabrika kutuları soldan sağa görsel akış: [Madenci] -> [Makine xN] -> ... -> [Depot], ikon + adet + tarif + hız (%100/%67) + akış hızı, altta "toplam makine, MW, konum".
8. **Sağ panel/sekme/yazı sadeleştirme ayrıntısı (6. maddeyle birlikte):** varsayılan kısa, ayrıntı tıklayınca; notlar tek "Nasıl okunur?" kutusunda; cümle yerine etiket; uyarılar kırmızı/sarı/gri; "Yeni plan" (planı temizle) belirgin buton; sağ panel yerine üstte tek satır [hedef][hız][Save yükle][Planı çıkar] + "Gelişmiş ayarlar".
- Kullanıcı sohbeti temizleyecek; yeni oturumda CLAUDE.md başlangıç adımlarını yap, bu listeyi oku, "başla" denmeden kod yazma.
9. **Konum seçimi düğüm sayısına bağlı (2. maddeye ek):** zincir ekranı şu an düğümlere bakmıyor (her ham maddeyi saf düğüm, %100 sayıp makine adedi hesaplıyor); eski `sites.layout`/`nodeAlloc` ise hücredeki gerçek düğümleri (saf>normal>bozuk) sırayla doldurur, düğüm başına 1 çıkarıcı, gerekirse saat/shard (<=%250), kalanı "başka yerden". Zincire taşı: (a) bir yerde kaç düğüm varsa o kadar çıkarıcı, yetmezse saat/shard ya da ikinci nokta; (b) aynı noktada birden çok ham madde (örn. 2 demir + 1 bakır + 1 kömür pure) varsa tek yer önerisi ("A fabrikası: şu düğümler"); (c) save'deki kurulu çıkarıcı düğümleri yasak.
10. **Kurulum yardımcıları (kullanıcı onayladı):** "kurdum" işareti + ilerleme çubuğu (save tekrar yüklenince otomatik işaretlenir); fabrika başına malzeme listesi ve envanterle karşılaştırma; bant/boru hesabı (hangi hat, kaç adet, mesafe); fabrika içi kurulum sırası; yıkma sırası (yenisi çalışınca eski hat yıkılabilir, Depot'a dönecek eşya); darboğaz uyarısı; plan karşılaştırma (A/B); harita üstünde numaralı rota; yazdırılabilir/telefon çıktısı; "bugün ne kuruyorum" (yalnız o Tier'da kurulabilenler); "neden bu yer" açıklaması; kurulu fabrikayla verim karşılaştırması.
11. **Su lojistiği (konum seçimine bağlı):** şu an yalnız eski `sites.layout` suyu boru maliyeti (`wKm`, `wPer`) olarak sayıyor; zincirde su yok, paketleme yok. Kullanıcı: su borusu uzun mesafede bug çıkarabiliyor; çözümler: (1) fabrikayı suya yaklaştır (cevher bant/tren ile gelir), (2) suyu denizin yanında paketle (Packager -> tren/kamyon -> Unpackager, boş konteyner geri; ekstra makine adımları PLANA girmeli), (3) boru (kısa mesafe). Kural önerisi: su <=1-2 km boru; daha uzak fabrikayı suya yaklaştır, olmazsa paketle; her seçenekte ekstra makine maliyeti yazılsın. Suya bağımlı tarif (Pure Iron Ingot vb.) uzak sudaysa standart tarifle karşılaştırma ("-%70 cevher ama su gerekir"). Aynı noktada karma ham madde: ayrı kutular, aynı yer (karar verildi).
   - **Araştırma sonucu (su borusu):** wiki.gg Head lift/Pipeline Pump/Pipelines sayfaları: yatay boru uzunluktan bağımsız ~1,3 m head lift ister; sınır DİKEY yükseklik: makine ~10 m, Pump Mk.1 öneri 20 m (gerçek 22, max 23), Mk.2 öneri 50 m (gerçek 55, max 57); sınır aşılınca akış aniden düşer; pompa akış artırmaz; Mk.1 boru 300 m3/dk, Mk.2 iki kat. "Uzun hat bug" wiki'de yok, yalnız topluluk anlatısı (tek Steam başlığı, tartışmalı), doğrulanmadı. KARAR (öneri, kullanıcı onayı bekler): birincil kriter yükseklik farkı (<=10 m düz boru; 10-55 m N x Mk.2 pompa; fazlası paketleme/fabrikayı suya yaklaştır, düğüm z verisi var); ikincil kriter mesafe, varsayılan 2 km, Ayarlar'dan değişir, notla "wiki'de sınır yok, kullanıcı tercihi". Kaynaklar: satisfactory.wiki.gg/wiki/Head_lift, /wiki/Pipeline_Pump, /wiki/Pipelines.
12. **Yeni sekme düzeni (6. maddenin ayrıntısı, 18 -> 4):** solda ANA 4 sekme: **Plan** (açılış: üstte [hedef][hız][Save yükle][Planı çıkar]; altında Fabrika Zinciri, sıra şeridi Enerji -> A -> B..., makine görselli kutular, "kurdum" işareti + ilerleme çubuğu; save yüklüyse "Eski fabrikalar" bölümü + yıkma sırası), **Harita** (fabrika konumları, düğümler, numaralı rota, fabrikalar arası bağlantı çizgileri ve taşıma aracı, kurulu çıkarıcı düğümleri kırmızı/yasak), **Malzemeler** (fabrika başına malzeme listesi, envanter karşılaştırma, bant/boru hesabı, eksikler), **Ayarlar** (Save, "mevcut fabrikalarımı hesaba katma", boru mesafesi (varsayılan 2 km), Tier, dil, gelişmiş). "⋯ Gelişmiş" menüsü (kapalı): Kurulum Rehberi, Fabrika Paneli, Genel Bakış, Lojistik Ağı, Tarif Ansiklopedisi, Alternatif Tarifler, Hard Drive, Enerji ve İşletme, Kaynak Analizi, Yol Haritası, Kayıtlar, Üretim Akışı, Fabrika Yerleşimi. Enerji ayrı sekme değil: şeridin başında ve yakıt fabrikası kutusunda.
13. **Haritada fabrikalar arası bağlantı ve taşıma aracı:** A->B, B->C... çizgileri haritada, her çizgide taşıma aracı (bant Mk.N, boru, tren, kamyon, drone) + adet + mesafe; araç seçimi mevcut `logistics.recommend` (bant/boru/tren/kamyon/drone, hız ve mesafeye göre) ile; çizgi rengi/ikonu araca göre; tıklayınca "Demir cevheri 596/dk: tren, 2 hat, 4,2 km". Zincirin `links` verisi (from, to, item, rate) kaynak; mesafe düğüm konumlarından (2. madde sonrası).
14. **Harita yerleşimi:** sağdaki aç/kapa simgeleri (katman düğmeleri: kaynaklar, toplanabilirler vb.) haritanın ÜST şeridine taşınır; harita tam genişlik/tam boyut olur (yan panel yok).
15. **Harita özellikleri (kullanıcı hepsini istedi; öncelik: tam ekran+zoom, düğüm filtresi, mesafe cetveli, fabrika pinleri+bağlantı çizgileri):** görünüm: tam ekran düğmesi (Esc çıkış), tekerlekle zoom + sürükleme + çift tık odak, mini harita, arka plan seçimi (biyom/uydu/sade), tema ve etiket boyutu. Düğümler: filtre (hammadde, yalnız saf, yalnız kullanılmayan), üzerine gelince ayrıntı (saflık, /dk, yükseklik, kurulu mu), save'den kurulu çıkarıcılar farklı renk, yasaklar kırmızı çarpı, aynı yerde çok hammadde için küme balonu. Plan: harf+ikonlu fabrika pinleri (tıkla kutu açılır), araca göre renkli bağlantı çizgileri, numaralı rota, kuruldu işareti (yeşil, save'de otomatik), alternatif konumlar soluk pin + taşıma. Ölçme: mesafe cetveli (km, temel, yükseklik), su yakınlığı katmanı, imleç koordinatı + hücre + kopyala, toplanabilirler (mevcut). Dışa aktar: pin ve rota ile PNG.
16. **Save'den binaları haritada göster:** şu an `save.js` okur: açık tarif/Milestone, faz/Tier, Elevator teslimatı, Hard Drive/toplanabilirler, envanter+Depot stoğu, Sloop/Shard, oyuncu konumu, düğüm saflığı ayarı (`mNodePuritySettings`), ve YALNIZ tarifli üretim makineleri (tarif, saat, boost, x/y/z, kısmi bant grafiği). Okunmaz: diğer Advanced Game Settings (GameRules boş), çıkarıcılar, santraller, depolar, bant/boru, tren. Bina noktaları yalnız "Fabrika Yerleşimi" sekmesinde (turuncu nokta, kümeleme yok), ana Harita'da YOK. Yapılacak: binaları ana haritaya türüne göre renk/ikonla taşı; çıkarıcıları oku (madde 1 ile aynı iş); santralleri oku (kurulu MW, enerji planına girdi); yakın binaları kümele ("Fabrika 1: 42 makine, ana ürün"). Diğer oyun ayarları Ayarlar'da elle girilir.
17. **Hedef listesi mantığı (YENİDEN TASARIM, "toplam adet ve süre"):** şu an `endgame.sizing` totalMode = toplam ÷ (15 aşama x 340 dk = 5100 dk) + her eşyaya "Depot 1000 doldur" payı (+2,94/dk, plastikte +%36); kullanıcı bunu istemiyor (garip hızlar: Smart Plating 0,59/dk). Yeni mantık: (a) her hedef eşya: TOPLAM ADET (ana sayı) + SÜRE (kullanıcı ayarı); hız = adet/süre; makine sayısı hıza göre geriye doğru tüm zincirde hesaplanır (makine ~ hız; süre kısalınca makine/güç katlanır). Denendi (hesaplanmış): 200 Ballistic Warp Drive, standart tarif: 100 sa 52 makine 0,1 GW; 10 sa 111/2,6 GW; 3,3 sa 273/8,9 GW; 1 sa 854/30 GW; 10 dk 5004/183 GW. Warp Drive 1/dk tek başına 273 makine, Rocket ekleyince 425, 12 Asansör parçası 1/dk 915 makine/20,8 GW (ortak ara ürünler paylaşılır). (b) Süre kaydırıcısı: değişince makine+MW anında görünür; varsayılan oyun takvimi (Tier başına birkaç saat). (c) Depot payı KALDIR; Depot kapasitesi = 5 stack x eşyanın stack boyutu (shared/data/stacks.js), toplam ihtiyaç bunu aşmıyorsa "ayrıca depolama gerekmez"; üretim -> 48 slotluk sandık -> Dimensional Depot Uploader -> Depot (sandık tampon, stok payı değil). (d) Liste yalnız Milestone + Asansör + kullanıcının işaretlediği inşaat ihtiyaçları; Depot için eşya eklenmez. (e) Not: "oyun boyunca eşit yay" yanlış (erken lazım olan geç gelir); Tier bazlı "ne zaman lazım" süresi seçeneği olarak kalır. Asansör fazları (space-elevator.js): F1 Smart Plating 50; F2 Smart Plating 1000, Versatile Framework 1000, Automated Wiring 100; F3 Versatile 2500, Modular Engine 500, Adaptive Control Unit 100; F4 Assembly Director 500, Magnetic Field Gen 500, Thermal Rocket 250, Nuclear Pasta 100; F5 Nuclear Pasta 1000, Biochemical Sculptor 1000, AI Expansion Server 256, Ballistic Warp Drive 200.
18. **Canlı hız düzenleme:** kurulu planda bir eşyanın hızı (örn. Ballistic Warp Drive 1 -> 1,15/dk) değişince tüm zincir anında ölçeklenir. TARİFLER SABİT kalır (kurulu fabrika bozulmaz; yalnız "Tarifleri yeniden seç" düğmesi tarifleri değiştirir); sabit tarifle ihtiyaç doğrusal ölçeklenir -> LP'yi çözmeden akışları x1,15 yap, makine sayısını yuvarla (şimdi plan hesabı ~2 sn; doğrusal ölçekleme anlık). Fark gösterimi: "+3 Constructor, +1 Manufacturer, +0,4 GW, +8 madenci"; "kurdum" işaretli fabrikalarda yalnız eklenecekler; paylaşılan eşya (Iron Plate vb.) değişince "X ve Y'yi de etkiler" notu.
19. **UYARI: kullanıcının yapıştırdığı "ideal /dk" tablosu (başka bir yapay zekâdan) tutarsız, kullanma.** Standart tariflerle karşılaştırma (12 Asansör parçası tablodaki hızlarda: Warp 1, AI Server 2, Sculptor 2, Nuclear Pasta 3, Rocket 1, MFG 2, ADS 2, ACU 4, Modular Engine 3, Automated Wiring 30, Versatile 5, Smart Plating 6): Copper Powder tablo 300 / gerçek 700; Wire 3900/5320; Cable 1500/2144; Stator 90/129; Rotor 50/70 (EKSİK); Superposition Oscillator 10/4; Singularity Cell 10/5; Concrete 1050/535; Alclad 300/176 (FAZLA); Iron Rod/Screws/Turbo Motor tutuyor. AI Expansion Server tarifi 1 SO ister (tablo 8 diyor). Bu hızlarla gerçek maliyet: 1776 makine, 37 GW. Hızları planlayıcının zincir hesabından üret.
20. **İki ayrı stok (kullanıcı kararı):** Depot'tan fabrikaya/banda ÇEKİLEMEZ (kullanıcı teyit etti), Depot yalnız OYUNCU stoğu (Milestone, Asansör, inşaat; eşya başı 5 stack x stack boyutu). Fabrikalar tren/kamyon/bant ile beslenir; her fabrikanın girişinde kendi tampon sandığı (48 slot) olur. Planda her eşya için ayrı iki satır: "Depot'a X/dk" ve "B fabrikasına Y/dk, araç, tampon sandık". Kurulum mantığı: alt fabrikalar önce kurulur ve üst fabrikanın girişindeki sandığa birikir; üst makine başlayınca sandıktan %100 çalışır. Her alt hat, üstünün tükettiğinden >= hızla üretmeli (stok yalnız başlangıç açığını kapatır, sürekli eksiği değil); tampon sandık sayısı ara ürün başına yazılır. Depot payı (+1000 doldur) kaldırıldı (madde 17).
21. **Somersloop önerisi (kullanıcı onayladı):** makine sayısını artırmadan çıktıyı 2x yap: yuvalar (veri: Constructor 1, Assembler 2, Manufacturer 4, Refinery 2, Blender 4, Particle Accelerator 4, Quantum Encoder 4, Converter 2; tüm yuvalar dolu = çıktı 2x, girdi aynı, güç 4x (güç üssü 2)). Sistem en pahalı eşyaların ANA makinelerine (Warp Drive, Nuclear Pasta, Assembly Director, Sculptor...) Somersloop önerir, bütçe = save'deki Sloop (envanter+Depot); hammadde ve makine yaklaşık yarıya düşer; güç artışı ENERJİ bölümünde ayrı satır ("+X MW, +Y santral"). Ucuz eşyalara (Screws, Wire) takılmaz. "Somersloop kullanma" anahtarı. Temel hazır: `endgame.sloopPick(plan, budget)` (Sink puanına göre sıralar) ama yeni zincire BAĞLI DEĞİL; net güç etkisi kodlarken ölçülecek. Ayrıca ayar: "Maksimum makine hızı %100/%150/%200/%250" (Power Shard gerekir): 2/dk Warp Drive: %100 522 makine 18,1 GW; %200 273 makine 21,9 GW 102 shard; %250 219 makine 23 GW 153 shard.
22. **Alternatif tarif kullanımı save ile (kullanıcı onayladı):** "standart" = oyunun varsayılan (alt olmayan) tarifi; plan ZATEN alternatiflerle yapılır (%10 eşik, külfet). Şu an: "Tier 9 varsayımı" açıkken (varsayılan) save'deki alternatif listesi KULLANILMAZ (freedom.js `unlockedAlt: st.allOpen ? null : ...`). Yapılacak: (1) save yüklenince otomatik "save'deki açık alternatifler" modu (Tier 9 varsayımı kapanır); (2) kilitli ama işe yarar alternatifler ayrı listelenir: "Bu Hard Drive alternatifini aç: -N makine, -%X demir" (planı o alternatifle/olmadan karşılaştırıp fark yaz); (3) save yoksa Tier 9 varsayımı aynen; (4) "yalnız standart" hesabı sadece karşılaştırma sütunu ("alternatifsiz olsa N makine"). Ölçüm (12 Asansör parçası 1/dk, hesaplanmış): standart 915 makine/20,8 GW; serbest (%10 eşik) 412/17,4 GW (vida üreten makine 80->9); vida yasağıyla 515/19,2 GW. Genel "yasaklı eşyalar" listesi (vida, plastik vb.) Ayarlar'da (forbid recipe) önerildi, kullanıcı henüz karar vermedi.
23. **Hacim artıran tarifler tüketici fabrikada + "üretme" listesi (kullanıcı kararı):** vida üretimi dağıtım açısından zor (1 demir çubuk -> 4 vida; 5600/dk vida ~7 bant, aynı iş için çubuk 1400/dk). Kullanıcı: eşyaları otomatik yasaklama, sistem mantıklıysa önersin; yasak yerine AYARLARDA "şu eşyayı hiç üretmeden yap" seçeneği (varsayılan boş; `forbid` ile tarifleri kapatır; senaryo çeşitliliği). Her eşya (vida dahil) mutlaka bir yere depolanır (Depot ya da sandık; belirsiz eşya yok). KURAL (chain.js): çıktı hızı / girdi hızı (tariften) > 1 olan "hacim artıran" satırlar (Vida, Tel) TÜKETİCİNİN fabrikasına konur; fabrikalar arası daha sıkı girdi taşınır (demir çubuk, külçe). Planda: "Rotor fabrikası: Demir çubuk <- Fabrika A (1400/dk), vida burada üretilir". Şu an chain.js satırı ham madde atalarının en geç ailesine koyar (vida demir fabrikasında üretilip uzağa taşınır = kötü).
24. **Taşıma adedi akışa göre (zincire bağla):** `logistics.recommend({item, rate, distanceM})` akışı araç kapasitesine bölüp ADET verir (bant Mk.6 1200/dk, kamyon, tren, drone). Ölçüm (hesaplanmış, doğrulanmadı): 5600/dk Vida, 4 km: 5 bant / 2 kamyon / 1 tren / 7 drone; 1400/dk Iron Plate 10 km: 2 bant / 3 kamyon / 1 tren; 3000/dk Demir cevheri 20 km: 3 bant / 18 kamyon / 6 tren. Yapılacak: (a) chain.js `links` (from,to,item,rate) için recommend çağır, kutuda ve haritada "2 tren / 3 kamyon / 5 bant" göster (madde 13); (b) tek araç türü yerine karma bölme (ör. 3 bant + 1 tren) seçeneği; (c) kamyon/tren kapasite ve tur süresi varsayımlarını (stack boyutu, vagon slotu, hız) doğrula, şu an tahmin ("estimated"); kamyon 5600/dk vidaya 2 adet fazla iyimser görünüyor, kontrol et; (d) vida gibi hacimli akışta madde 23 (tüketicide üret) ile birlikte çalışsın.
25. **Haritada çok bacaklı taşıma rotası (kullanıcı isteği):** bir akış bacaklara bölünür: "fabrika bant -> istasyon -> tren -> istasyon -> kamyon -> depo -> bant -> makineler". Haritada her bacak ayrı çizgi (araca göre renk), tıkla: "tren, 2 hat, 4,2 km, 1700/dk". Fabrika içi bant haritada değil, fabrika kutusunda. TEK ANA HAT (trunk) önerisi: fabrikalar Tier sırasıyla (A,B,C...) dizili olduğundan tek tren hattı sırayla hepsinin istasyonundan geçer; A->B ve A->C eşyaları aynı trene yüklenir, her istasyon payını boşaltır; segment kapasitesi akış toplamı ("A->B 1700/dk: 2 tren, B->C 1100/dk: 1 tren"); küçük/uzak akışlar için kamyon/drone. Sınır: arazi verisi YOK (dağ/göl/uçurum/yol yok; yalnız x,y,z) -> rota düz çizgi/fabrika sırası, gerçek ray güzergâhını oyuncu seçer; ray uzunluğu yatay mesafe x ~1,2-1,3 tahmin payı; tren/kapasite hesabı tahmin (madde 24). Kullanıcıya karar sorulacak: tek ana hat mı, ikili hatlar mı (önerilen: ana hat).
   - **KARAR (madde 25, kullanıcı + araştırma):** tek ana hat DEĞİL; AKIŞ/EŞYA BAŞINA AYRI TREN (kendi çizelgesinde yalnız kendi durakları, durakta eşya filtresi), raylar rota çakıştığı yerde ORTAK (sinyal notu). Wiki bulguları: filtre tren çizelgesindeki DURAKTA (varsayılan hepsi); platform ya yükler ya boşaltır (ikisi birden yok); hangi vagon boşalır pozisyonla (Empty Platform ile aralık); vagon 32 slot (sıvı 2400 m3), platform 48 slot; vagonda eşya+sıvı karışmaz; tek vagonda birden çok katı eşya türü wiki'de AÇIK YAZMIYOR (doğrulanmadı); yanaşma ~27,08 sn, bu sürede platform portları kilitli (tampon sandık). Tren adedi: vagon başına 32 slot x stack boyutu (vida 500 -> 16000), tur süresi = gidiş-dönüş + ~27 sn; madde 24'teki tahmin bununla düzeltilecek. Kaynaklar: satisfactory.wiki.gg/wiki/Freight_Platform, /Freight_Car, /Electric_Locomotive, /Tutorial:Trains, /Tutorial:Train_throughput.
26. **ÖZET TASARIM (kullanıcı onayı: "buraya kadar anlaştık"):** (a) hedef hız kutudan değişir (Warp Drive 1 -> 2/dk) ve tüm zincir anında yeniden hesaplanır (madde 18); (b) pahalı eşyalara (Warp Drive, Nuclear Pasta, ADS...) Somersloop önerilir, enerji artışı Enerji bölümünde (madde 21); AÇIK SORU: "hammadde aynı kalacak" = (A) hedef aynı, makine ve hammadde yarıya iner, ya da (B) girdi aynı, çıktı 2x? (c) DEPO AYRI ÜRETİLİR: Depot'a giden miktar için fazladan üretim kapasitesi ayrılır, üst makinelerin girdisinden ÇEKİLMEZ (üst makine asla eksik kalmaz); (d) fabrika görsellerinde (kutular) çıkan oklardan ayar: her ok "şu kadarı şu fabrikaya, şu kadarı Depot'a, şu kadarı bu fabrikada depolanır" ve düzenlenebilir; (e) taşıma ve bölme otomatik en mantıklı araçla: "Bant Mk.6, 2 hat; 10 makineye böl, her makine 120/dk"; "trenden 2000/dk gelir: 2 banta böl (1000/dk = Mk.6'nın %83'ü), her bant 5 makineyi besler"; "180/dk fabrika içinde depolanır (sandık + Uploader)"; bant süreleri/oranları yazılır. Madde 17, 18, 20, 21, 23, 24, 25 ile birlikte uygulanır.
   - **KARAR (madde 26b, kullanıcı):** Somersloop = seçenek A: hedef sabit (örn. Warp Drive 1/dk), Somersloop'lu makinenin çıktısı 2x olduğundan aynı hedef için girdi/makine yarıya iner; etki o eşyanın bütün ALT zincirine yayılır (paylaşılan ara ürünlerde yalnız o eşyanın payı kadar). Güç: makinede 4x ama alt zincir küçüldüğü için net etki daha az; kodlarken ölçülecek ("güç artışı Enerji bölümünde").
27. **Somersloop seçimi (sistem, kodla; kullanıcı onayı):** sistem hangi makineye takılacağını seçer. Zincirde AŞAĞI doğru: örn. Ballistic Warp Drive'a takılınca onun 4 girdisi (Thermal Rocket, Singularity Cell, Superposition Oscillator, Dark Matter Crystal) değerliyse onlara da takar; takılanların hammaddesi yarıya iner ve altlarına yayılır, takılmayanlar sabit kalır. DEPO PAYI ayrı hesaplanır: her eşya için "zincir ihtiyacı + Depot'a ayrılan" toplamı makine adedini belirler (Somersloop'lu makinede aynı toplam daha az makine). Kutuda: "Warp Drive: 1 Manufacturer (4 Somersloop), ihtiyaç 1/dk + Depot 0,2/dk". SEÇİM ÖLÇÜSÜ ÖNERİSİ: Sink puanı (`sloopPick`) yerine GERÇEK KAZANÇ: aday satıra sloop takıp planı yeniden hesapla; kazanç = azalan makine + hammadde, maliyet = ek güç; sloop başına en çok kazandıranı seç, bütçe bitene dek açgözlü tekrarla. Bütçe = save'deki Somersloop (envanter+Depot), save yoksa elle (varsayılan 0 = öneri yok). Planner satırlarında `sloops` alanı ve `opts` ile takma desteği var (satır başına yuva). Madde 21 ve 26b ile birlikte.
   - **KARAR (madde 27b, kullanıcı):** Sink puanı KULLANILMAZ; sistem her olasılığı (hangi satıra kaç yuva) planı yeniden hesaplayarak değerlendirir, en çok kazandıranı önerir. KULLANICI ÖZGÜR: her üretim hattında öneriyi değiştirebilir ("burada takma" ya da "buraya tak" kilidi/zorlaması); sistem öneriyi kullanıcının seçimine göre REVİZE eder (kilitli yuvalar sabit, kalan bütçe yeniden dağıtılır, canlı hesap madde 18 ile). Satır başına anahtar: otomatik / takma / tak (1..max yuva).
28. **Üretim adımı kutusunda satır içi ayarlar (kullanıcı isteği):** her adım kutusu (makine+tarif+hız) içinde: hedef hız [x] /dk (+/-), tarif açılır listesi (alternatifler; kilitli olanlar "Hard Drive gerekir"), makine hızı (%100/150/200/250, Power Shard), Somersloop (otomatik / takma / tak [1..max yuva]) + öneri ve etkisi ("4 yuva -> girdi yarıya, +2,1 MW"), Depot payı [x] /dk, "Bu eşyayı üretme" onay kutusu (forbid). Değişiklik anında tüm zincir yeniden hesaplanır (madde 18), kutunun altında etki yazar: "makine 4 -> 2, güç +2,1 MW, hammadde -%50", etkilenen diğer kutular vurgulanır. Ayrı ayar sayfası yok; hepsi kutudan. Kutu altı: girdiler, çıkışlar (-> Fabrika D, tren 1 hat; Depot 0,2), toplam makine/MW. Madde 12-13, 17-18, 20-21, 23, 26-27 ile birlikte.

## UYGULAMA SIRASI (20 Aralık, kullanıcı onayı: "mantıklı sıraya göre başlarsın")
Numaralar yukarıdaki "SIRADAKİ İŞLER" maddeleridir (1-28). Bağımlılığa göre sıralandı: önce motor (arayüzsüz), sonra veri, sonra arayüz, en son sadeleştirme. Her adım: küçük commit, `npm test` (+ ilgili UI testi), HANDOFF güncelle, dev+main push. Kullanıcı arayüzü beğenmezse sonra değiştirilir.

**FAZ 1: Motor (hedef, tarif, canlı hesap, enerji)**
1. **Hedef modeli (17, 20):** toplam adet + hız, Depot payı "+1000" kaldır, Depot kapasitesi = 5 stack x stack boyutu, Depot payı ayrı üretilir (üst makinelerin girdisinden çekilmez), iki ayrı stok. Liste yalnız Milestone+Asansör+kullanıcı inşaatı. (Not: mevcut `endgame.sizing` totalMode değişir.)
2. **Tarif seçimi zincire bağlı (4, 22, 23):** save varsa save'deki alternatifler (Tier 9 varsayımı kapanır), kilitli faydalı alternatif listesi, hacim artıran tarifler (vida, tel) tüketici fabrikada, "bu eşyayı üretme" (forbid) listesi, alternatif/standart karşılaştırma sütunu.
3. **Canlı yeniden hesap (18):** tarifler sabit, doğrusal ölçekleme ile anlık; fark gösterimi.
4. **Somersloop + makine hızı (21, 26b, 27, 27b):** gerçek kazanç ölçüsü (Sink yok), zincirde aşağı yayılma, kullanıcı kilidi (otomatik/takma/tak), bütçe = save; maksimum makine hızı %100-250 (shard).
5. **Enerji tek şebeke (madde 3 + 12 Aralık enerji kararı):** santraller yakıt fabrikası kutusunda, Tier takvimi (A'da biyokütle başlangıç), güç hattı, Somersloop güç satırı.

**FAZ 2: Save ve konum verisi**
6. **Save'den okuma (1, 5, 16):** çıkarıcılar (kurulu düğümler YASAK), santraller, binaların ana haritada gösterimi, "mevcut fabrikalarımı hesaba katma" seçeneği (envanter/Depot/Tier kalır).
7. **Tam konum (2, 9, 11):** düğüm bazlı net konum (düğüm sayısı sınırı, aynı noktada çok hammadde = ayrı kutular aynı yer), su lojistiği (yükseklik farkı birincil, mesafe 2 km ikincil, paketleme).
8. **Taşıma (24, 25, 26e):** akışa göre adet ve bölme (bant Mk.6 1200/dk, "2 hat, 10 makineye böl"), akış başına ayrı tren + ortak ray, çok bacaklı rota, tren/kamyon kapasitesi wiki verisiyle (vagon 32 slot x stack, ~27 sn yanaşma).

**FAZ 3: Arayüz**
9. **Adım kutusu satır içi ayarlar + oklar (28, 26d):** hız, tarif, makine hızı, Somersloop, Depot payı, üretme; ok bazlı gönderilen/depolanan; bölme gösterimi.
10. **Makine görselleri (7):** `assets/ikon/` zaten 19 harita ikonu içeriyor (wiki, CC BY-SA); eksik makine ikonlarını `https://satisfactory.wiki.gg/images/<Ad>.png` ile indir, 96 px küçült, atıf. Oyun dosyasından çıkarılan görsel konmaz.
11. **Harita (13, 14, 15):** tam ekran + zoom, katman düğmeleri üstte, düğüm filtresi, mesafe cetveli, fabrika pinleri, bağlantı çizgileri (araç rengi), numaralı rota, kullanılan düğümler kırmızı.
12. **Kurulum yardımcıları (10):** kurdum işareti + ilerleme, malzeme listesi/envanter, yıkma sırası, bant/boru hesabı, bugün ne kuruyorum, çıktı alma.
13. **Sadeleştirme (6, 8, 12):** 4 ana sekme (Plan, Harita, Malzemeler, Ayarlar) + "Gelişmiş" menüsü, tek ekran akışı, kısa metin/ayrıntı tıklayınca, uyarı renkleri, "Yeni plan" butonu. Tarayıcı testleri güncellenir.

**Açık sorular (başlamadan sorma, kodlarken uygun varsayılanı seç ve not düş):** boru mesafe varsayılanı 2 km; Somersloop bütçesi save yoksa 0; fabrika sayısı üst sınırı 8, küçük fabrika (<8 makine) birleşir; "yasaklı eşyalar" listesi Ayarlar'da (kutudaki "üretme" ile aynı).

## FAZ 4: ESKİ BÖLÜMLERDEN TOPLANAN KÜÇÜK İŞLER (20 Aralık, kullanıcı: "sıraya kat")
Faz 1-3'ten SONRA (ya da ilgili faz sırasında uygun yerde) yapılır. Kaynak: bu dosyanın eski bölümleri (17-19 Aralık). Yeni tasarımla çakışanlar belirtildi.

**A) Kodla yapılabilir**
14. **Erken oyun geçici kurulum / yerinde tarif değişimi:** plan yalnız bitmiş tasarımı verir; Tier'a göre "yükseltme noktası" kodlanmadı (ör. A'da şimdilik standart tarif, Tier X açılınca alternatife geç, makine ekle/değiştir). Faz 1-2 (tarif seçimi, save alternatifleri) sonrası, "yıkma sırası" (madde 10) ile birlikte.
15. **Külfet ağırlıkları ve %10 eşiği manual:** (+1 tarif, +2 makine türü, +3 ham madde, eşik %10) ayarlardan değiştirilebilir yap, "manual" etiketi kalsın.
16. **Oynama süresini göster** (207,65 saat; yalnız tempo göstergesi, çarpan UYDURMA) ve hesabın neye dayandığını açıkça yaz; kurulum hızı (`#qBuildPace`, blueprint varsayımı) kullanıcı ayarlı, "manual" etiketli. Yapıldı mı kontrol et (eski liste 4. madde belirsiz).
17. **Eksik maliyetler:** bant/boru/santral/direk/asansör/destek inşaat maliyeti yok (`logistics.pathCost` yalnız bant/boru parçası); "toplam Concrete" girişi; Overflow Splitter adı verilerde yok; santral yakıtı hammaddede (şu an `fuelInPlan` ile ekleniyor, kontrol et), nükleer atık yok.
18. **Küçük hatalar:** Oto-Pilot `WORLD_MAX_CAPS` Limestone 69.900 -> 69.300; Miner hız tabanı etiketi (kodda 480 = saf düğüm %100, wiki 600 = %250) açıkça etiketle; Kokpit `diluted_pfuel` yanlış ürünün (Fuel) altında (ürün Packaged Fuel); hazır şablon `powerMW` değerleri doğrulanmadı; Oto-Pilot `AP` elle META/STD bayrakları hesaplanmıyor; Oto-Pilot/Kokpit tarif kapsamı (203'ten 113). Eski motorlar SİLİNMEZ (yalnız düzeltme).
19. **Bağlantı denetimi sınırı:** ayırıcı/birleştirici/akıllı ayırıcı mantığı kısmi (`network.js`); çok hücreli dağıtımda hücreler arası taşıma bedeli yok; direk/asansör/destek dahil değil.
20. **Metin/çeviri/kozmetik:** eksik tarif/modül/ansiklopedi çevirileri, uzun iki dilli tarif adlarının kısaltılması, "Merkez M (Water)" -> "Montaj merkezi", "HARD DRİVE" büyük harf CSS (lang=tr), Fabrika Paneli'ni uzun planlarda ekran görüntüsüyle kontrol, uydu kenar çözünürlüğü.
21. **Save yenileme notu:** Alt Tarifler "Açık mı" sütunu Hard Drive araştırması sürerken yeni save ile yenilenmeli (kullanıcı yeniden yüklerse otomatik); düşük RAM'li telefonda denenmedi (kullanıcı: önemli değil).

**B) Kullanıcıdan veri/ölçüm gerekir (kodlamadan önce toplu iste, UYDURMA)**
22. Oyun içi ölçümler: Smelter Iron Ingot, Pure Iron Ingot, Particle Accelerator/Converter MW aralığı, Pure node'da Miner Mk.3, 1 sloop slotu dolu güç, %150 clock MW, sloop/overclock değişken güç ölçeklenmesi. (Madde 21/27 Somersloop güç hesabı bunlara bağlı: kodlarken ölçülmemiş değerler "estimated" etiketli.)
23. 14 çözülemeyen Hard Drive pod konumu: FModel ile `Persistent_Level.umap` çıktısı gerekir (save'de GUID yok).
24. Eksik veri: Sink işleme hızı (eşya/dk), Fracking (Resource Well Pressurizer + extractor) hız/güç/saflık, yakıt tüketim hızları, Alien Power Augmenter, Geothermal saflık eşlemesi, arazi/yükseklik verisi (yalnız x,y,z var), azot kuyusu düğüm verisi. Wiki'den bulunabiliyorsa araştır ve kaynak yaz; bulunamazsa "bilinmiyor", uydurma yok.
25. Oyun görselleri: `assets/ikon/` 19 harita ikonu var; makine ikonları madde 10 (Faz 3) ile wiki'den.

**C) Kullanıcı kararı/"yüzde yüz doğru" bekler (DOKUNMA)**
26. Açılış sayfası varsayılanı (planlayıcı önce açılsın mı) ve eski motorlar/üç eski HTML sekmesinin kaldırılması: yalnız kullanıcı "yüzde yüz doğru" derse.
27. Modül birleştirme/bölme kuralı: yeni zincirde (<8 makine birleşir, <=8 fabrika) kısmen çözüldü; kullanıcı ek kural söylerse güncelle.
28. Eski "aşama süresi 120 dk mı 480 dk mı" sorusu: yeni hedef modeliyle (madde 17) geçersiz.
