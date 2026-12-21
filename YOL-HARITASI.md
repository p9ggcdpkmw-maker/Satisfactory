# Satisfactory Planlayıcı: Yol Haritası

> Güncelleme: oyun sürümü **1.2.5.3** (Steam, 15 Aralık 2026). Sitedeki tüm "1.1" etiketleri 1.2.5.3 olacak.

Canlı site: https://p9ggcdpkmw-maker.github.io/Satisfactory/
Hedef: oyunun son sürümüyle birebir uyumlu, oyun sonu eşyasını ve hızını (örn. 2/dk) seçince tam fabrika planı, biyom ve taşıma önerisi, sıralı kurulum yol haritası veren; ama kullanıcıyı her adımda özgür bırakan bir rehber.

## Vizyon (kullanıcının istedikleri)
1. Oyun sonu eşyaları ve hızı seçilir; sistem komple fabrikayı verir.
2. Alt tarifler dahil en mantıklı tarif seçilir, neden seçildiği söylenir, kullanıcı istediği tarifi değiştirebilir.
3. Modüler fabrika: bakır şuraya, demir şuraya (ya da ikisi bir yerde), alüminyum şuraya; hepsi ortak bir merkeze bağlanır.
4. Taşıma önerisi: tren, drone, kamyon veya bant; hangisi mantıklıysa o gösterilir.
5. Oyun haritası ve biyomlar oyunla birebir aynı.
6. Makineler oyundaki makinelerle birebir aynı ve %100 verimlilikte; makine sayısı, fabrika başına elektrik, "önce şunu kur" sırası.
7. Özgürlük: doğru/yanlış yok. Her öneri reddedilebilir, taşınabilir, değiştirilebilir. Plan yeniden hesaplanır.

## Veri kaynakları (sıra önemli)
1. **Kullanıcının oyunundaki `Docs.json` (`CommunityResources/Docs/en-US.json`)**: asıl kaynak, 1.2.5.3. Kullanıcı bilgisayarında klasör paylaşır (Claude masaüstü, Remote Control), ben okurum.
2. Düğüm konumları: oyunun `Persistent_Level.umap` dosyasından FModel ile çıkarılır; betik yalnızca düğümleri süzer. Olmazsa MIT satisfactory-logistics verisi "1.2 için doğrulanmadı" etiketiyle kullanılır.
3. satisfactory.wiki.gg: çapraz kontrol (tarifler, düğüm sayıları, makine gücü). Wiki içeriği CC BY-SA, atıf yazılacak.
4. Satisfactory Calculator: sadece kullanıcının elle kontrol aracı. Botla veri çekilmez (robots.txt kapalı).
- Ham oyun dosyaları herkese açık repoya konmaz; yalnızca türetilen veri ve kaynak notu konur.
- Her sayının yanında kaynak ve doğrulama durumu gösterilir. Kesin "%100 birebir" iddiası yazılmaz.

## Güncel durum (21 Aralık 2026)
Tek güncel yapılacak listesi `HANDOFF.md` "YAPILACAKLAR" bölümündedir (kodla denetlendi); bu dosya vizyon, aşamalar ve kararlar içindir. Eski Oto-Pilot/Kokpit sekmeleri sitede görünmez (yalnız `tests/` karşılaştırması için klasörleri duruyor). Aşama 0-7 çekirdeği tamam; Fabrika Zinciri (plan, enerji şebekesi, taşıma, Depot + Sink taşması, kurulum yardımcıları, harita pinleri) çalışıyor. Askıda: harita çözünürlüğü (orijinal doku bekleniyor), su hattı tepe sınırı (karo verisi bekleniyor). Açık işler: A/B/C/D maddeleri, ayrıntı HANDOFF'ta.

## Durum (16 Aralık 2026, tarihsel)
Aşama 0-7 çekirdek tamam: veri (`shared/data`), LP planlayıcı (`shared/core`), harita/biyom, modüller, taşıma, yol haritası, özgürlük katmanı, yeni "Planlayıcı" sekmesi. 17 Aralık turu: tarayıcıda .sav okuma (Web Worker), açık alt tarif ve öneri, Depot modu, tam sayı makine + Sink, Uzay Asansörü hedefi, oyun Türkçe adları eklendi. Açık kalanlar: bağlantı grafiği denetimi, gerçek ikonlar, oyun ölçümleri. Ayrıntı: `HANDOFF.md` ("DEVAM turu sonucu").

## Bilinen hatalar (KB-01 ve KB-03 düzeltildi; ayrıntı docs/faz0/BILINEN-HATALAR.md)
- Oto-Pilot Limestone dünya limiti 69.900, doğrusu 69.300 (wiki; formül: düğüm çarpanları toplamı × 600).
- Miner hız tabanı etiketsiz: wiki "Maximum per min" Mk.3 + %250 hız (600/dk) tabanında. Tabanı açıkça etiketle (şu an 480 yazıldı, saf düğüm %100).
- Kokpit `diluted_pfuel` tarifi yanlış ürünün altında (Packaged Fuel olmalı).
- Hazır şablonların `powerMW`/`powerGenMW` değerleri doğrulanmadı.

## Bugünkü durum (denetlendi)
| Alan | Durum |
|---|---|
| Tarif sayıları | 316 tarifin 308'i wiki ile aynı, rakam farkı yok |
| Tarif kapsamı | Wiki'de 279 fabrika tarifi, uygulamada yaklaşık 90 eksik (Converter, paketleme, mühimmat, biyokütle, FICSMAS, 14 alternatif) |
| Tek veri kaynağı | `shared/recipes.js`, `shared/machines.js` (var) |
| Tarife göre güç | Var (Particle Accelerator, Converter, Quantum Encoder) |
| Biyomlar | 6 genelleştirilmiş grup, oyundaki bölgeler yok |
| Makineler | 15 üretim makinesi; santraller, taşıma, depolama yapıları yok |
| Saat hızı | Kesirli saat hızı kullanılıyor, %100 modu yok |
| En iyi tarif | META/STD bayrakları elle yazılmış, hesaplanmıyor, neden söylenmiyor |
| Modüler fabrika | 28 sabit şablon; hedeften otomatik modül üretimi yok |
| Taşıma önerisi | Yok |
| Kurulum sırası ve önkoşul | Yok (yalnızca genel uyarılar) |
| Özgürlük | Tarif değiştirme ve şablon biyomu değiştirme var; fabrikayı reddedip yeniden hesaplama yok |
| Doğrulanmamış | Şablonların `powerMW`/`powerGenMW`, hammadde limitleri, Resource Well değerleri |

## Aşamalar

### Aşama 0: Temel, envanter ve tasarım (yapıldı, kullanıcı onayı bekleniyor; üretim kodu yok)
Çıktılar: `docs/faz0/` (RAPOR.md, ENVANTER.md, BILINEN-HATALAR.md, CEKIRDEK-TASARIM.md, SAVE-PARSER-ARASTIRMA.md, GECIS-PLANI.md, ESKI-MOTOR-FARKLARI.md), `tests/` (`npm test`: 47 test, 45 geçti, 0 kaldı, 2 todo). Onaysız sonraki aşamaya geçilmez.
Kullanıcı onaylı kapsam, yalnızca bunlar:
1. **Teknik envanter:** Oto-Pilot (`autopilot/js/06-uretim-motoru.js` ve bağlı dosyalar) ve Kokpit (`cockpit/js/app.js`) hesaplama davranışları ve özellikleri, kod okunarak çıkarılır.
2. **Çekirdek tasarımı:** `shared/core/` modül sınırları, kaynak izli değer biçimi `{değer, kaynak, sürüm, formül, durum}`, dört veri sınıfı, bağımlılık grafiği (döngü tespiti, yalnızca etkilenen düğümleri çözme), plan sürümü ve migration.
3. **Test altyapısı:** Node test koşucusu (build adımı yok). Eski motorların bugünkü sonuçları "eski motor çıktısı" vakası olarak kaydedilir; bunlar beklenen değer değildir. Docs.json ve oyun verisinden bağımsız vakalar ayrıca yazılır.
4. **Save ayrıştırıcı teknik araştırması:** kütüphane seçenekleri, 1.2.5.3 uyumu, hangi alanların okunabildiği. Gerçek save PC'de gelince denenir.
5. **Geçiş planı ve belgeler.**
Çıkış: rapor sunulur, **kullanıcı onayı** alınır, ondan sonra üretim motoru geçişi başlar. Belgede "tamam" yazmak yetmez: gerçek kod, test çıktısı ve doğrulanabilir sonuç gerekir.

### Aşama 1: Veri eksiksiz ve birebir
- Wiki'den eksik tüm tarifler eklenir; iki uygulama aynı kümeyi kullanır.
- Eşya, makine, yapı (santral, bant, boru, depo), araç (tren, drone, kamyon) ve kilit açma aşaması (tier/milestone) verisi eklenir.
- Tekrar çalıştırılabilir denetim betiği repoya konur (`tools/`), sürüm değişince veri yeniden doğrulanır.
- Çıkış ölçütü: denetim 0 fark, 0 eksik.
- Güncelleme: wiki ile 0 fark tek başına doğruluk kanıtı değildir (bkz. çelişki C4). Bu aşamadan önce Aşama 0 tamamlanır.

### Aşama 2: Yeni planlama motoru (ortak veri üzerinde)
- Hedef eşya ve hız verilir; tarif ağacı çözülür, makine sayısı %100 saat hızıyla hesaplanır (isteğe bağlı saat hızı).
- En iyi tarif hesapla seçilir (alternatifler ve yan ürünler için küçük doğrusal programlama çözücüsü). Amaç seçilebilir: en az hammadde (varsayılan), en az güç, en az makine, en sade. Her seçimin nedeni gösterilir.
- **Verimlilik skoru:** her tarif için çıktı başına hammadde, güç, makine sayısı, ek altyapı (su, petrol, boru) ve yan ürün hesaplanır; standart tarife göre fark gösterilir.
- **Uyarılar (engel değil):** "standarda göre %X fazla hammadde", "su hattı ve Refinery ister", "yan ürün işlenmezse fabrika tıkanır". En verimli seçenek öne çıkarılır, kullanıcı istediğini seçer, uyarı yanında kalır. Başlangıç örneği: Iron Ingot standart 1,0 külçe/cevher, Pure Iron Ingot yaklaşık 1,86 külçe/cevher (ama su + Refinery + 30 MW).
- Kullanıcı her ara ürün için tarifi kilitleyebilir veya değiştirebilir.
- **Oyun modu ayarları (1.2):** tarif maliyet çarpanı (0,25 ile 2), güç tüketimi çarpanı (0,25 ile 5), kaynak düğümü saflığı ve rastgeleleştirme seçenekleri plana yansır.
- Karar: eski iki uygulama silinmez. Yeni motor üçüncü bir sekme olarak eklenir, eşitlik sağlanınca birleştirilir.
- Güncelleme: yeni hesap `shared/core/` altında arayüzsüz çekirdek olarak kurulur; üçüncü sekme çekirdeğin ilk arayüzüdür. "Birleştirme" modül modül yapılır, kullanıcı onayıyla (bkz. C2, C3). Üretim motoruna geçişten önce kullanıcı onayı şart.

### Aşama 3: Harita ve biyomlar
- Oyun haritasındaki bölgeler ve hangi kaynağın nerede olduğu eklenir. Kaynak: wiki'deki `Map` sayfasında düğüm verisi yok, önce uygun kaynak aranacak. Düğüm düzeyinde veri bulunamazsa bölge düzeyinde başlanır ve bu açıkça yazılır.
- Biyomlar arası mesafe bilgisi taşıma önerisi için kullanılır.

### Aşama 3b: Toplanabilir eşya takibi (fikir, kullanıcı onayladı)
- Kullanıcı oyun kayıt dosyasını (`.sav`) yükler; haritada toplanan Hard Drive, Somersloop, Mercer Sphere ve Power Slug işaretlenir, kalanlar gösterilir.
- Gerçek zamanlı değil: son kayda kadar güncel. Resmî canlı API yok; bellek okuma önerilmez.
- Ayrıştırma: açık kaynak kayıt ayrıştırıcı (örn. `@etothepii/satisfactory-file-parser`). Konumlar: düğüm verisiyle aynı yol (`Persistent_Level.umap` veya etiketli topluluk verisi).
- Doğrulanmadı: 1.2.5.3 kayıt biçimini ayrıştırıcı destekliyor mu; toplanan-eşya alanı gerçek dosyada denenecek. Önkoşul: kullanıcı bir `.sav` dosyasını `satisfactory-veri` klasörüne koyar.
- Kullanıcı yeni fikirleri sonradan yazacak; mantıklıysa buraya eklenir.

### Aşama 3c: Alternatif tarif durumu (fikir, kullanıcı istedi)
- Aynı `.sav` yüklemesinden hangi alternatif tariflerin açık olduğu okunur. Liste iki gruba ayrılır: "açık" ve "açılması gereken".
- Plan motoru açık olmayan bir alternatif tarif seçerse uyarır: "bu tarif henüz açık değil, önce Hard Drive araştırması gerekir". Kullanıcı yine de seçebilir (özgürlük kuralı).
- Kilit açma ve tier bilgisi de aynı yoldan: açık kilit/milestone'lar planın önkoşul uyarılarına girer (Aşama 5).
- Doğrulanmadı: kayıtta açık tariflerin hangi alanda durduğu (açılmış schematic/recipe listesi) gerçek dosyada denenecek. Önkoşul: `.sav` dosyası ve `en-US.json` (tarif/schematic adları için).

### Aşama 4: Modüler fabrika ve taşıma
- Plan modüllere ayrılır: demir, bakır, alüminyum gibi; birleşik veya ayrı seçeneği.
- Her modüle önerilen biyom; kullanıcı taşıyabilir veya reddedebilir.
- Merkeze bağlantı: mesafe ve akış hızına göre tren, drone, kamyon veya bant önerisi (gerekçeyle).

### Aşama 5: Kurulum yol haritası
- Sıralı adımlar: önkoşul, kilit açma gereksinimi, makine sayısı, fabrika başına güç, santral ihtiyacı.
- Adımlar tamamlandı olarak işaretlenir.

### Aşama 6: Özgürlük katmanı
- Her modül ve adım için: kur, kurma, başka yere taşı, "bende zaten var". Plan yeniden hesaplanır.
- Kullanıcı seçimleri kaydedilir, JSON olarak dışa aktarılır.

### Aşama 7: Tasarım ve mobil
- Düzen, renk, mobil görünüm, erişilebilirlik. Veri ve motor oturduktan sonra.

## Factory Intelligence şartnamesi (kullanıcı verdi, analiz edildi)
Tam metin: `docs/SARTNAME-FACTORY-INTELLIGENCE.md`. Kullanıcı 23 bölümlük bir ana şartname verdi: save analizi, üretim motoru, Dimensional Depot, Space Elevator/tier takibi, kaynak, güç, lojistik, fabrika planlayıcı, denetim, inşaat listesi, senaryo, envanter, 2D harita, kalıcılık, 20 test kategorisi. Karar: **yapılabilir, ama kademeli ve bazı parçalar kısmi**. Mevcut özellikler korunur, eski iki uygulama silinmez, tek dev HTML yapılmaz.

| Alan | Değerlendirme |
|---|---|
| Game Data (tarif, makine, stack, bant, boru, tier, Space Elevator, Depot yükseltmeleri) | Yapılabilir. Kaynak `Docs.json` 1.2.5.3. Her sayı kaynak+sürümle. Docs.json'da hangi alanların olduğu PC'de doğrulanacak |
| Üretim motoru, clock, overclock, yan ürün, çoklu hedef, alternatif tarif | Yapılabilir. Saf hesap, doğrusal programlama. Yuvarlama sonda |
| Güç, Somersloop, Power Shard, Depot stok ve uploader matematiği, senaryo, kalıcılık, JSON/IndexedDB | Yapılabilir. Depot ile fabrika tüketimi ayrı modellenir |
| Space Elevator, tier, açık tarif/schematic takibi | Yapılabilir, save'den okunur. Biçim doğrulanmadı |
| Save: yapılar, koordinat, tarif, clock, düğümler, Depot içeriği, save karşılaştırma | Büyük olasılıkla yapılabilir. Kütüphane 1.2.5.3'ü okuyor mu denenmedi. İlk iş gerçek save ile spike |
| Save: oyun modu çarpanları, World Randomization, Node Purity ayarı | Belirsiz. Save'de olup olmadığı bilinmiyor. Okunamazsa "Unknown" gösterilir, çıkarım yapılmaz |
| Bant/boru/ray bağlantı grafiği, Factory Audit (Certified/Warning/Failed) | Kısmi ve ağır. Bağlantılar save'de var ama grafiği çözmek büyük iş. Denetim önce makine/tarif/clock/kaynak/güç düzeyinde, bağlantı denetimi sonra |
| Canlı üretim akışı | **Yapılamaz.** Save'de yok. Uydurulmaz, UI'da yazılır |
| Fabrika yeri önerisi | Kısmi. Kaynak, saflık, mesafe, su/petrol var. Arazi uygunluğu verisi yok |
| Tren/kamyon/drone/boru | Kapasite ve yaklaşık tur süresi hesabı yapılır, "tahmin" etiketiyle. Sinyal ve sıvı dalgalanması simüle edilmez |
| 2D harita ve katmanlar | Yapılabilir. 3D kapsam dışı |
| Test | Şu an test yok (yalnızca `tools/audit`). Önce bu kurulur: saf hesap modülleri + Node test koşucusu, build adımı yok |

Mimari: mevcut düz JS + `shared/` kalır. Hesap ve veri `shared/core/` altında saf ES modülleri (arayüzsüz, Node'da test edilir). Save ayrıştırıcı ayrı modül. 20 modül ayrı dosya olmak zorunda değil, sorumluluğa göre birleşir.

Sıra (mevcut aşamalarla birleşik, bağımlılığa göre): 1) test altyapısı, 2) Game Data (Docs.json), 3) üretim motoru + clock + alternatif tarif, 4) **save ayrıştırıcı spike (riski erken göster)**, 5) World Analyzer + toplanabilir + açık tarif, 6) Depot, 7) Space Elevator/tier, 8) kaynak çakışması + güç, 9) lojistik, 10) planlayıcı + senaryo + inşaat listesi, 11) denetim, 12) harita katmanları, 13) UI birleştirme. Her aşama bitmeden sonrakine geçilmez; test geçmeden "tamam" denmez.

Belgeler: şartname 8 belge öneriyor; mevcut `HANDOFF.md` + `YOL-HARITASI.md` yeterli, tekrar yaratmaz. Gerekirse `KNOWN_ISSUES.md` ve `GAME_DATA_SOURCES.md` eklenir.

## Küresel tutarlılık şartnamesi (ikinci şartname, analiz edildi)
Tam metin: `docs/SARTNAME-EKI-GLOBAL-TUTARLILIK.md`. 8 madde: otomatik bağımlılık yeniden hesabı, küresel üretim/kaynak bütçesi, öncelik kuralları, dört ayrı veri sınıfı (fiziksel, planlı, envanter, Depot), hesap şeffaflığı ve kaynak izi, regresyon testleri, tek veri kaynağı, onaylı küçük aşamalarla uygulama. Karar: **yapılabilir. Bunlar özellik değil mimari kuraldır, bu yüzden çekirdek baştan buna göre kurulur.**

| Madde | Değerlendirme |
|---|---|
| 1 Otomatik yeniden hesap | Yapılabilir. Tek durum nesnesi + bağımlılık grafiği; değişiklikte etkilenen planlar yeniden çözülür, fark gösterilir. Sertifikalı/kilitli fabrika değişmez, yalnızca "öneri" üretilir |
| 2 Küresel bütçe | Yapılabilir. Tüm fabrikalar tek doğrusal programlama modelinde. Fiziksel bant/boru/tren kapasitesi save bağlantı grafiğine bağlı, kısmi (önceki şartname notuna bak) |
| 3 Öncelik kuralları | Yapılabilir. Kurallar veri olarak tutulur, her dağıtım kararının gerekçesi yazılır, gizli karar yok |
| 4 Dört veri sınıfı | Yapılabilir, ama her kayıt `kaynak: save / hesap / plan / tahmin / elle` etiketi taşır. Oyuncu envanterinin save'de olup olmadığı doğrulanmadı |
| 5 Şeffaflık ve kaynak izi | Yapılabilir. Her sayı `{değer, kaynak, sürüm, formül, durum}` taşır. "Verified" yalnızca oyun içi kontrolle konur; kontrol yoksa "estimated/unknown" |
| 6 Regresyon | Yapılabilir ama bugün doğrulanmış vaka yok. İlk altın vakalar wiki + `Docs.json` + kullanıcının oyun içi ölçümleri. Bir sonucun sessizce değişmesi testle yakalanır |
| 7 Tek veri kaynağı | Yapılabilir, ama **mevcut iki uygulamayla gerilim var** (aşağı bak) |
| 8 Onaylı küçük aşamalar | Zaten çalışma biçimimiz |

**Gerilim (ÇÖZÜLDÜ, kullanıcı önerilen yolu onayladı; bkz. "Mimari karar ve geçiş protokolü"):** Madde 7 "ayrı hesap uygulaması olmasın" diyor; ilk şartname ve kullanıcı kuralı "mevcut özellikleri silme" diyor. Oto-Pilot ve Kokpit bugün tarifleri `shared/`'ten alıyor ama hesabı kendi motorlarıyla yapıyor. Önerilen yol: yeni çekirdek `shared/core/` içinde ayrı kurulur ve testlenir; eski sekmeler çalışmaya devam eder; yeni çekirdek eşdeğerliğe ulaşınca eski sekmeler çekirdeğin üzerinde görünüme çevrilir (silme değil, kullanıcı onayıyla). O zamana kadar iki hesap yan yana durur ve aralarındaki fark raporlanır.

Plana etkisi: test altyapısı ve veri modeli (kaynak izli değer biçimi, dört veri sınıfı) Aşama 1'den önce tasarlanır; sonradan eklemek tüm sayıları yeniden yazmak demek olurdu.

## Mimari karar ve geçiş protokolü (kullanıcı onayladı)
Tam metin: `docs/SARTNAME-EKI-MIMARI-KARAR.md`. Özet:
- `shared/core/` yeni, bağımsız çekirdek; üretim, kaynak, makine, clock, güç, tarif, yan ürün ve optimizasyonun tek doğruluk kaynağı. Yeni özellikler çekirdeğe göre yazılır.
- Eski Oto-Pilot ve Kokpit motorları silinmez, değiştirilmez, devre dışı bırakılmaz. Geçiş dönemi: iki motorun sonuçları yan yana karşılaştırılır.
- Geçiş sırası: (1) iki motorun davranış envanteri, (2) eski sonuçlar vaka olarak kaydedilir, (3) çekirdek aynı girdiyle çalışır, (4) fark ürün/tarif/makine/clock/güç alanlarına göre raporlanır, (5) her farkın nedeni bulunur (eski hatalı ya da yeni doğru varsayımı yok), (6) kanıtlanan sonuç regresyon testi olur, (7) modüller tek tek geçer, (8) geçiş bitmeden eski motor kalkmaz, (9) kullanıcı verisi, kayıtlı plan, tarif tercihi ve ayar kaybolmaz.
- Eşdeğerlik doğruluk değildir. Her hesapta: beklenen sonuç, eski motor sonucu, çekirdek sonucu, fark ve nedeni, doğrulama durumu tutulur. Doğrulanmayan **Verified** olmaz.
- Veri modeli ve bağımlılık grafiği tek: global kaynak bütçesi, etkilenen planların yeniden çözümü, kilitli/sertifikalı fabrikaya onaysız dokunulmaz, dört veri sınıfı ayrı, her değişiklikte etkilenenler gösterilir.
- Performans: yalnızca etkilenen bağımlılıklar yeniden çözülür, döngü tespit edilir, kaynak çifte tahsis edilmez, hesap hatasında önceki geçerli plan bozulmaz, kayıtlı planlar sürümlü ve migration'lı.
- **Onay kapısı:** Aşama 0 raporundan sonra, üretim motoru geçişine başlamadan önce kullanıcıdan onay alınır.

## Belge çelişkileri ve çözümleri (hiçbiri sessizce silinmedi)
| # | Çelişki | Karar |
|---|---|---|
| C1 | Aşama 1 "önce veri" ↔ yeni karar "önce envanter, tasarım, test, save araştırması" | Yeni **Aşama 0** eklendi. Aşama 1 (Docs.json ile veri) üretim motoru onayından bağımsız ama Aşama 0'dan sonra. Docs.json PC gerektirir |
| C2 | Aşama 2 "eşitlik sağlanınca birleştirilir" (tümü) ↔ "modül modül, bitmeden eski motor kalkmaz" | Modül bazlı geçiş. Birleştirme/kaldırma her modül için ayrı ve kullanıcı onaylı |
| C3 | Aşama 2 "üçüncü sekme" ↔ `shared/core/` arayüzsüz çekirdek | Çekirdek arayüzsüz. Üçüncü sekme onun ilk arayüzü. İkisi çelişmez, ikisi de geçerli |
| C4 | Aşama 1 çıkışı "wiki ile 0 fark" ↔ "eşdeğerlik/uyum doğruluk kanıtı değildir" | Wiki uyumu gerekli, yeterli değil. Doğruluk için Docs.json + formül + oyun içi ölçüm. Verified yalnızca bunlarla |
| C5 | Yol haritası "%100 birebir iddiası yazılmaz" ↔ şartname "Verified" durumu | Çelişki yok: Verified yalnızca doğrulama kanıtı olan sayıya konur; yoksa estimated/unknown. "%100 birebir" iddiası yine yazılmaz |
| C6 | HANDOFF "değişiklik sadece `shared/*.js`" ↔ `shared/core/` alt dizini | Kural `shared/` (alt dizinler dahil) olarak güncellendi |
| C7 | HANDOFF "bilinen hataları düzelt" (Limestone 69.900 vb.) ↔ "eski motorlara dokunma, önce sonucu kaydet" | Eski motorda hata düzeltmesinden önce bugünkü sonuç vaka olarak kaydedilir, fark kullanıcıya raporlanır, düzeltme kullanıcı onayıyla yapılır. Bu yüzden "bilinen hatalar" Aşama 0 sonrasına kaldı |
| C8 | Şartname 8 belge öneriyor ↔ mevcut 2 belge + `docs/` | `HANDOFF.md` + `YOL-HARITASI.md` + `docs/` şartname dosyaları. `KNOWN_ISSUES.md`, `GAME_DATA_SOURCES.md` gerekince eklenir. Kullanıcı itiraz etmedi; itiraz ederse değişir |
| C9 | Önceki "Gerilim (onay gerekir)" paragrafı | Çözüldü, işaretlendi, silinmedi |

## Oturum devri
- Sohbet uzayınca token maliyeti artar. Bu durumda `HANDOFF.md` yazılır (durum, kararlar, açık işler) ve yeni sohbette ondan devam edilir. Claude uzamayı fark edince kullanıcıyı uyarır.

## Kurallar
- Her sayı wiki'deki güncel oyun verisiyle doğrulanır; doğrulanamayan açıkça "doğrulanmadı" diye işaretlenir.
- Mevcut özellikler silinmez. Silinmesi gereken bir şey çıkarsa önce sorulur.
- Her aşama sonunda tarayıcı testi (JS hatası yok) ve denetim betiği.
