# Satisfactory Planlayıcı: Yol Haritası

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
- En iyi tarif hesapla seçilir: amaç seçilebilir (en az hammadde, en az güç, en az makine, en sade). Her seçimin nedeni gösterilir.
- Kullanıcı her ara ürün için tarifi kilitleyebilir veya değiştirebilir.
- Karar: eski iki uygulama silinmez. Yeni motor üçüncü bir sekme olarak eklenir, eşitlik sağlanınca birleştirilir.

### Aşama 3: Harita ve biyomlar
- Oyun haritasındaki bölgeler ve hangi kaynağın nerede olduğu eklenir. Kaynak: wiki'deki `Map` sayfasında düğüm verisi yok, önce uygun kaynak aranacak. Düğüm düzeyinde veri bulunamazsa bölge düzeyinde başlanır ve bu açıkça yazılır.
- Biyomlar arası mesafe bilgisi taşıma önerisi için kullanılır.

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

## Kurallar
- Her sayı wiki'deki güncel oyun verisiyle doğrulanır; doğrulanamayan açıkça "doğrulanmadı" diye işaretlenir.
- Mevcut özellikler silinmez. Silinmesi gereken bir şey çıkarsa önce sorulur.
- Her aşama sonunda tarayıcı testi (JS hatası yok) ve denetim betiği.
