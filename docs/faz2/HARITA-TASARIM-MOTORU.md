# Harita tasarım motoru (fikir, kullanıcı tarifi; henüz yapılmadı)

**İstek:** Kullanıcı oyun sonu ürünlerini ve hızlarını söyler. Sistem tüm haritada karar verir: hangi tarif, hangi fabrika nerede, hangi üretim hattı hangi fabrikada birleşir/ayrılır, hammadde nereden çekilir. Kullanıcı yalnız oyunda tasarım ve mimariyi yapar. Daha çok makine/enerji kabul, ama uğraşmaya değmeli.

## Boru hattı
1. **Hedef:** ürün + hız listesi (planlayıcıda var).
2. **Tarif seçimi:** kıtlık ağırlıklı + ham miktar (TIER-KARSILASTIRMA, TARIF-ARASTIRMASI).
3. **Üretim ağacını bölme:** zincir parçalara bölünür (ör. "demir plaka", "bakır levha", "elektronik", "petrol"). Her parça için: tek fabrika / ortak fabrika / hammadde yanında ayrı fabrika kararı.
4. **Yer seçimi:** node konumları + saflık + taşıma mesafesi → her modül için en mantıklı hücre/koordinat.
5. **Taşıma:** modüller arası ürün akışı (ray / boru / belt), hızı ve mesafesi.
6. **Çıktı:** haritada modül konumları, her modüle tarif listesi, makine sayısı, güç, hammadde bağlantıları, gerekçe.

## Eldeki
Çekirdek planlayıcı (LP), node konumları (626), mesafe ölçümü, harita arayüzü, kaynak kapasite ağırlıkları, tarif verisi.

## Eksik (uydurulmaz)
- Belt/boru/ray taşıma maliyeti ve hızları, direk ve boru maliyeti → oyun verisi.
- Arazi/yükseklik engeli (uçurum, dağ, su): yalnız yatay mesafe hesaplanabilir.
- Bina yerleşim ölçüsü (bir modülün kapladığı alan): kullanıcı ölçer ya da Docs'tan.
- Bölge modu ve kaynak ağırlığı ayarı (planlanan, yapılmadı).

## Matematik (dürüst not)
Bu "tesis yeri seçimi + akış" problemidir. Küçük için LP/MIP, büyük için sezgisel arama (ör. node kümeleri → aday modül yerleri → en ucuz akış). Sonuç "en iyi" değil, "ölçülebilir ölçüte göre iyi" olur; ölçüt kullanıcıyla netleşmeli. Her öneri gerekçeyle verilir, kullanıcı bölgeyi/tarifi değiştirebilir.

## Önerilen sıra
1. Kaynak ağırlığı ayarı + kaynak tablosu (küçük).
2. Bölge modu (tek daire).
3. Üretim ağacı bölme (hangi ara ürün nerede üretilir).
4. Çok bölgeli yer seçimi + taşıma.

## Ek fikir: fazla üretim, depo ve AWESOME Sink (kullanıcı isteği)
Hedeften "şu kadar fazla üret" denir; fazlası ana depoya (Dimensional Depot) gider ve oradan kullanılır; depo dolunca kalan AWESOME Sink'e verilir, böylece hat tıkanmaz, makine durmaz ve sürekli bilet basılır. Planlayıcıya "fazla üretim hedefi" ve "sink'e giden akış" olarak eklenecek. Depo hız/kapasite verisi ve Sink puan/bilet tablosu elde yok (oyun dosyası gerekir); sayı uydurulmaz.
