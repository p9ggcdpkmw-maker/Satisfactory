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

## Bilinen hatalar (düzeltilecek)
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

### Aşama 1: Veri eksiksiz ve birebir
- Wiki'den eksik tüm tarifler eklenir; iki uygulama aynı kümeyi kullanır.
- Eşya, makine, yapı (santral, bant, boru, depo), araç (tren, drone, kamyon) ve kilit açma aşaması (tier/milestone) verisi eklenir.
- Tekrar çalıştırılabilir denetim betiği repoya konur (`tools/`), sürüm değişince veri yeniden doğrulanır.
- Çıkış ölçütü: denetim 0 fark, 0 eksik.

### Aşama 2: Yeni planlama motoru (ortak veri üzerinde)
- Hedef eşya ve hız verilir; tarif ağacı çözülür, makine sayısı %100 saat hızıyla hesaplanır (isteğe bağlı saat hızı).
- En iyi tarif hesapla seçilir (alternatifler ve yan ürünler için küçük doğrusal programlama çözücüsü). Amaç seçilebilir: en az hammadde (varsayılan), en az güç, en az makine, en sade. Her seçimin nedeni gösterilir.
- **Verimlilik skoru:** her tarif için çıktı başına hammadde, güç, makine sayısı, ek altyapı (su, petrol, boru) ve yan ürün hesaplanır; standart tarife göre fark gösterilir.
- **Uyarılar (engel değil):** "standarda göre %X fazla hammadde", "su hattı ve Refinery ister", "yan ürün işlenmezse fabrika tıkanır". En verimli seçenek öne çıkarılır, kullanıcı istediğini seçer, uyarı yanında kalır. Başlangıç örneği: Iron Ingot standart 1,0 külçe/cevher, Pure Iron Ingot yaklaşık 1,86 külçe/cevher (ama su + Refinery + 30 MW).
- Kullanıcı her ara ürün için tarifi kilitleyebilir veya değiştirebilir.
- **Oyun modu ayarları (1.2):** tarif maliyet çarpanı (0,25 ile 2), güç tüketimi çarpanı (0,25 ile 5), kaynak düğümü saflığı ve rastgeleleştirme seçenekleri plana yansır.
- Karar: eski iki uygulama silinmez. Yeni motor üçüncü bir sekme olarak eklenir, eşitlik sağlanınca birleştirilir.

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

## Oturum devri
- Sohbet uzayınca token maliyeti artar. Bu durumda `HANDOFF.md` yazılır (durum, kararlar, açık işler) ve yeni sohbette ondan devam edilir. Claude uzamayı fark edince kullanıcıyı uyarır.

## Kurallar
- Her sayı wiki'deki güncel oyun verisiyle doğrulanır; doğrulanamayan açıkça "doğrulanmadı" diye işaretlenir.
- Mevcut özellikler silinmez. Silinmesi gereken bir şey çıkarsa önce sorulur.
- Her aşama sonunda tarayıcı testi (JS hatası yok) ve denetim betiği.
