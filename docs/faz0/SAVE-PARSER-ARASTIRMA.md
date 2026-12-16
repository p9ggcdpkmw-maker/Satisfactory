# Save ayrıştırıcı teknik yapılabilirlik araştırması

Tarih: 16 Aralık 2026. **Bu araştırmada gerçek bir `.sav` dosyası kullanılmadı** (elimizde yok). Aşağıdaki her "yapılabilir" ifadesi bu yüzden **ön değerlendirmedir**; Şartname kuralı gereği ayrıştırıcı gerçek bir save ile test edilmeden tamamlanmış sayılmaz.

## 1. Bulunan aday
**`@etothepii/satisfactory-file-parser`** (npm) [paket meta verisi ve paket içeriği okundu]
- Sürüm 4.1.2, son güncelleme 26 Temmuz 2026, lisans MIT, tek bağımlılık `pako`. Kaynak: `github.com/etothepii4/satisfactory-file-parser`.
- README tablosu: U1.0 / U1.1 / **U1.2 "compatible"**. CHANGELOG 4.0.0 (18 Nisan 2026): "Supporting 1.2 Saves and Blueprints". 4.0.1: 1.2 oyun modunda düğüm saflığı geçersiz kılma ByteProperty düzeltmesi. Bu, **1.2 oyun modu ayarlarının save özelliklerinde yer aldığına dair ipucudur, kanıt değildir**.
- Bu oturumda doğrulananlar: paket Node 22'de yükleniyor (`require` çalışıyor); bozuk girdiyi `Offset is outside the bounds of the DataView` hatasıyla reddediyor. **Gerçek save okuma denenmedi.**
- Desteklenen sürüm iddiası "1.2"; oyun şu an **1.2.5.3**. Alt sürüm (1.2.5.x) uyumu belirsiz [doğrulanmadı].
- Tarayıcıda çalıştığı README'de "should work in browser as well" diye geçiyor [doğrulanmadı]. Akış (WHATWG stream) API'si var.
- Yalnızca ayrıştırır/yazar; "oyun mantığını bilmez" (README). Yani yapı → ürün/tarif eşlemesi bizim işimiz.

## 2. Pakette görülen veri alanları (tür tanımlarından [okundu])
- Başlık: `saveVersion, buildVersion, mapName, mapOptions, sessionName, playDurationSeconds, saveDateTime, sessionVisibility, isModdedSave, modMetadata, creativeModeEnabled`. Dünya tohumu, rastgeleleştirme, saflık ve oyun modu çarpanlarının **burada ayrı alan olarak yer almadığı** görülüyor; `mapOptions` dizesinin içeriği bilinmiyor [doğrulanmadı].
- Gövde: `levels[levelName] = { objects[], collectables[], destroyedActorsMap }`. `objects` tüm yapı/bileşen nesneleri ve özellikleri. `collectables` ve `destroyedActorsMap` toplanabilir takibi için aday alanlar; **neyi temsil ettikleri gerçek dosyada doğrulanmalı**.

## 3. Şartname maddeleri için ön değerlendirme

| İstek | Ön değerlendirme | Gerekçe / belirsizlik |
|---|---|---|
| Oyun/save sürümü, dünya adı | Büyük olasılıkla | Başlık alanı |
| World Seed | Belirsiz | Başlıkta alan yok; `mapOptions` veya nesne özelliklerinde olabilir |
| World Randomization, Node Purity ayarı, oyun modu çarpanları (3 adet) | **Belirsiz** | 4.0.1 notu saflık geçersiz kılmanın nesne özelliği olduğunu düşündürüyor; çarpanlar için kanıt yok. Okunamazsa `UNKNOWN` (şartname) |
| Mod durumu | Büyük olasılıkla | `isModdedSave`, `modMetadata` |
| Yapılar: tür, koordinat, yön, tarif, saat hızı, Somersloop, Power Shard | Büyük olasılıkla | Nesne `typePath`, dönüşüm ve özellikler; adlandırma eşlemesi gerekir |
| Yapı bağlantıları (bant, boru, güç, ray) | Olası ama **ağır** | Bağlantı bileşenleri nesne referanslarıyla tutulur; grafik kurmak ayrı iş |
| Kaynak düğümleri ve bağlı Miner | Kısmen | Düğümün kendisi dünya verisidir (umap), save yalnızca durum/saflık geçersiz kılma/üzerindeki yapıyı içerir |
| Açılmış Tier/Milestone, Space Elevator, alternatif tarif | Olası | Schematic/araştırma yöneticisi nesneleri; adlar `Docs.json` ile eşlenecek [doğrulanmadı] |
| Toplanan Hard Drive/Somersloop/Slug/Sphere | Olası | `collectables`/`destroyedActorsMap` aday; koordinat için dünya verisi (umap/FModel) gerekir |
| Oyuncu envanteri, Dimensional Depot içeriği | Olası | Envanter nesnelerinde; 4.1.0 notu envanter öğesi durumu düzeltmesini içeriyor |
| Save karşılaştırma | Olası | Aynı JSON yapısının iki kayıtta farkı; nesne kimliği kararlılığı doğrulanmalı |
| **Canlı üretim akışı** | **Yok** | Save anlık akış telemetrisi taşımıyor. Uydurulmaz |

## 4. Teknik riskler
- **Boyut:** gelişmiş bir save'in JSON karşılığı yüz MB'larca olabilir [tahmin; doğrulanmadı]. Tarayıcıda bellek ve süre sorunu muhtemel; akış API'si veya Node/işçi tarafı çözümü gerekebilir.
- **Sürüm kayması:** oyun güncellenir; ayrıştırıcı sürümü ve save sürümü her sonuçta kaydedilmelidir ("sürüm kontrollü veri" şartı).
- **Eşleme sözlüğü:** `Build_ConstructorMk1_C` gibi iç adların `Docs.json` ile bire bir eşlenmesi bizim sorumluluğumuz.
- **Gizlilik:** save kullanıcı verisidir; tarayıcıda yerel işlenmeli, hiçbir yere gönderilmemeli.
- Alternatif (kendi ayrıştırıcımızı yazmak) pratik değil, yalnızca ayrıştırıcı başarısız olursa değerlendirilir.

## 5. Gerçek save ile kabul testleri (PC açılınca)
- S-1 Dosya yükleniyor mu? Süre ve bellek. S-2 Başlık alanları, `mapOptions` içeriği. S-3 Oyun modu/saflık/seed alanı var mı (hangi nesne). S-4 Bir bilinen makineyi (konum, tarif, saat hızı) oyunla karşılaştır. S-5 Açılmış alternatif tarif listesi oyundaki MAM ile eşleşiyor mu. S-6 `collectables` toplanmış mı, kalan mı. S-7 Depot ve envanter sayıları oyun içi ile aynı mı. S-8 İki ardışık save'in farkı (yeni yapı) oyundaki değişiklikle uyumlu mu.
- Her biri `verified` ancak oyun içi karşılaştırmayla işaretlenir; geçemeyen madde `UNKNOWN` kalır.

## 6. Sonuç
Ayrıştırıcı **mevcut ve MIT, Node'da yükleniyor, 1.2 desteği iddia ediliyor**. Gerçek save ile doğrulanana kadar save tabanlı hiçbir özellik "yapılabilir" olarak işaretlenmeyecek, "ön değerlendirme" olarak kalacak. Kritik belirsizlikler: oyun modu çarpanlarının varlığı, 1.2.5.x uyumu, toplanabilir alanlarının anlamı, boyut.
