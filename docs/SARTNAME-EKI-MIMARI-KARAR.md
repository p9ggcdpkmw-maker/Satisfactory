# Mimari karar eki (kullanıcı onayı)

> Not: Kullanıcının üçüncü mesajının metni. `SARTNAME-FACTORY-INTELLIGENCE.md` ve `SARTNAME-EKI-GLOBAL-TUTARLILIK.md` ile birlikte geçerli. Uygulama durumu ve çelişki kaydı `YOL-HARITASI.md` içinde.

Önerdiğin mimari yaklaşımı kabul ediyorum. Ancak bunu birkaç önemli güvenceyle uygulamanı istiyorum. Amacımız çalışan mevcut sistemi korurken, uzun vadede bütün uygulamanın tek ve güvenilir bir hesaplama çekirdeğine geçmesini sağlamak.

## 1. Yeni çekirdek mimarisi

`shared/core/` altında yeni ve bağımsız bir hesaplama çekirdeği oluştur.

* Yeni çekirdek bütün üretim, kaynak, makine, clock, güç, reçete, yan ürün ve optimizasyon hesaplarının tek doğruluk kaynağı olacak.
* Yeni özellikler doğrudan bu çekirdeğe göre geliştirilecek.
* Eski Oto-Pilot ve Kokpit motorlarını hemen silme, değiştirme veya devre dışı bırakma.
* Mevcut arayüzler ve çalışan özellikler kullanılabilir durumda kalmalı.
* Eski motorların sonuçları ile yeni çekirdeğin sonuçlarını karşılaştırabileceğimiz bir geçiş dönemi oluştur.

## 2. Eski motorlardan yeni çekirdeğe geçiş

Geçiş kontrollü ve aşamalı olmalı.

1. Önce mevcut iki motorun bütün hesaplama davranışlarını ve özelliklerini envantere çıkar.
2. Eski motorların mevcut sonuçlarını test vakaları olarak kaydet.
3. Yeni çekirdeği aynı girdilerle çalıştır ve sonuçları karşılaştır.
4. Farklılıkları ürün, reçete, makine sayısı, clock, güç ve diğer hesaplama alanlarına göre raporla.
5. Her farklılığın nedenini belirle. Eski motorun hatalı olduğu veya yeni motorun daha doğru olduğu varsayımını otomatik yapma.
6. Doğruluğu kanıtlanan hesaplamalar için regresyon testleri oluştur.
7. Her modülü ayrı ayrı yeni çekirdeğe geçir.
8. Bir modülün geçişi tamamlanmadan eski hesaplama motorunu kaldırma.
9. Eski sistemden yeni sisteme geçiş sırasında kullanıcı verilerini, kayıtlı planları, reçete tercihlerini ve ayarları kaybetme.

## 3. Sonuç eşdeğerliği ve doğruluk

İki motorun sonuçlarının aynı çıkması tek başına doğruluk kanıtı değildir. Yeni çekirdek oyun verileri, formüller ve oyun içi doğrulamalarla da test edilmeli.

Her hesaplama için:

* Beklenen sonuç.
* Eski motorun sonucu.
* Yeni çekirdeğin sonucu.
* Fark ve farkın nedeni.
* Doğrulama durumu.

tutulmalı.

Bir hesaplama doğrulanmadıysa Verified olarak işaretlenmemeli.

## 4. Tek veri modeli ve bağımlılık grafiği

Yeni çekirdekte tek bir merkezi veri modeli ve bağımlılık grafiği kullanılmalı.

* Fabrikalar birbirinden bağımsız hesaplanmamalı.
* Aynı kaynağı kullanan fabrikalar global kaynak bütçesine dahil edilmeli.
* Bir üretim hedefi değiştiğinde etkilenen tüm planlar yeniden hesaplanmalı.
* Sertifikalı veya kilitli fabrikalar kullanıcı onayı olmadan değiştirilmemeli.
* Fiziksel üretim, planlı üretim, oyuncu envanteri ve Dimensional Depot verileri ayrı kalmalı.
* Her değişiklikte etkilenen fabrikalar ve hesaplamalar gösterilmeli.

## 5. Test altyapısı ve altın test vakaları

İlk geliştirme aşamasında test altyapısını kur. Oto-Pilot ve Kokpit’in mevcut hesaplamalarını mümkün olduğunca test vakalarına dönüştür.

Bunlara ek olarak Docs.json ve doğrulanmış oyun verilerinden bağımsız test vakaları oluştur.

Özellikle şu durumları kapsa:

* Tam sayı ve kesirli makine gereksinimleri.
* Underclock ve overclock optimizasyonu.
* Birden fazla üretim hedefi.
* Ortak ara ürünler.
* Alternatif reçeteler.
* Yan ürünler.
* Kaynak saflığı ve miner seviyeleri.
* Power Shard ve Somersloop etkileri.
* Oyun modu çarpanları.
* Depot stok hedefleri ve upload sınırları.
* Space Elevator ve ilerleme gereksinimleri.

## 6. Performans ve veri bütünlüğü

Bağımlılık grafiği büyük fabrikalarda ve çok sayıda eş zamanlı hedefte de verimli çalışmalı.

* Gereksiz yere bütün dünyayı yeniden hesaplamak yerine etkilenen bağımlılıkları yeniden çöz.
* Döngüsel bağımlılıkları tespit et.
* Aynı kaynağın birden fazla fabrikaya tahsis edilmesini önle.
* Hesaplama başarısız olduğunda önceki geçerli planı bozma.
* Veri modeli değişikliklerinde kayıtlı planlar için sürümleme ve migration sistemi kullan.

## 7. Aşamalı geliştirme ve onay

İlk aşamada yalnızca:

* Mevcut motorların ve özelliklerin teknik envanteri.
* Yeni çekirdek mimarisinin tasarımı.
* Test altyapısı.
* Save parser teknik araştırması.
* Geçiş planı ve dokümantasyon.

üzerinde çalış.

Bunlar tamamlandıktan sonra rapor sun. Üretim motoruna geçişe başlamadan önce benden onay al.

## Son karar

Bu mimariyi uzun vadeli hedef olarak kabul ediyorum: Uygulamanın bütün modülleri sonunda aynı çekirdeği kullanacak. Ancak bu hedefe ulaşırken mevcut özellikler, hesaplamalar ve kullanıcı verileri kaybolmayacak.

Önemli: Sadece belgelerde tamamlandı yazmak yeterli değil. Her aşama gerçek kod, test sonuçları ve doğrulanabilir çıktılarla tamamlanmış sayılmalı.

Şimdi bu kararları şartnameye ve yol haritasına işle. Mevcut belgelerde çelişki varsa sessizce birini silme; çelişkiyi tespit et, kararını belgele ve bana raporla. Henüz üretim kodlamasına başlama.
