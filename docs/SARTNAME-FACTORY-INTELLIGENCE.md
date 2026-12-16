# SATISFACTORY FACTORY INTELLIGENCE

MASTER PROJECT SPECIFICATION — TECHNICAL AUDIT, ARCHITECTURE & DEVELOPMENT ROADMAP

> Not: Bu dosya kullanıcının verdiği şartnamenin tam metnidir (olduğu gibi saklanır, düzenlenmez). Analiz ve uygulanabilirlik değerlendirmesi `YOL-HARITASI.md` içinde "Factory Intelligence şartnamesi" bölümündedir.

Sen bu projenin kıdemli yazılım mimarı, teknik lideri, test mühendisi ve Satisfactory oyun sistemleri uzmanısın.

Bu proje, basit bir Satisfactory üretim hesaplayıcısı olmayacak.

Hedefimiz, oyuncunun gerçek oyun dünyasını ve mevcut fabrikalarını analiz eden; üretim zincirlerini matematiksel olarak hesaplayan; yeni fabrikalar planlayan; kişisel Dimensional Depot stoklarını yöneten; Space Elevator ve Tier ilerlemesini takip eden; kurulmuş fabrikaları denetleyen kapsamlı bir FACTORY INTELLIGENCE SYSTEM geliştirmek.

Bu proje uzun soluklu olacak. Geliştirme küçük, test edilebilir, sıralı ve güvenilir aşamalarda ilerleyecek.

ŞU ANKİ GÖREVİN KOD YAZMAK DEĞİL.

Önce projeyi incele, aşağıdaki bütün gereksinimleri anla, mevcut durumla karşılaştır ve eksiksiz bir geliştirme yol haritası hazırla.

---

## BÖLÜM 1 — PROJEYE ERİŞİM VE MEVCUT DURUM DENETİMİ

Öncelikle sana verilen GitHub deposuna erişebildiğini doğrula.

Erişim sağlandığında:

* Repository dosyalarını incele.
* Proje klasör yapısını çıkar.
* Bütün önemli kaynak kodlarını incele.
* Kullanılan teknolojileri belirle.
* Üretim hesaplama motorunu bul.
* Tarif ve makine verilerinin nereden geldiğini tespit et.
* Mevcut kullanıcı arayüzünü incele.
* Harita ve fabrika planlama sistemlerini incele.
* Veri kaydetme ve yükleme sistemini incele.
* JSON içe/dışa aktarma sistemini incele.
* Mevcut testleri ve hata yönetimini incele.
* Birbirine bağımlı modülleri belirle.

Erişim sağlayamadığın dosyaları veya inceleyemediğin özellikleri tamamlanmış gibi gösterme.

Repository erişimi yoksa bunu açıkça bildir ve gerekli dosyaları iste. İncelemediğin kod hakkında kesin yorum yapma.

### Mevcut özelliklerin korunması

Bu projenin mevcut özellikleri değerlidir.

* Çalışan üretim hesaplama motorunu koru.
* Mevcut tarif sistemini koru.
* Mevcut üretim zinciri özelliklerini koru.
* Mevcut kullanıcı arayüzündeki işlevleri koru.
* Mevcut harita özelliklerini koru.
* Mevcut kayıt ve dışa aktarma özelliklerini koru.
* Çalışan hiçbir özelliği sırf yeni mimariye uymuyor diye silme.
* Gereksiz teknoloji değişikliğine gitme.
* Bütün projeyi tek bir devasa HTML dosyasına dönüştürme.
* Mevcut sistemin tamamını incelemeden yeniden yazım kararı verme.

Yeni özellikler mevcut sistemi geliştirerek eklenmeli.

---

## BÖLÜM 2 — SİSTEMİN TEMEL MİMARİSİ

Uygulama birbirinden ayrılmış ama birlikte çalışan modüllerden oluşmalı.

Önerilen ana modüller:

1. Game Data Engine
2. Save Parser
3. World Analyzer
4. Production Calculation Engine
5. Machine Optimizer
6. Recipe Optimization Engine
7. Resource Management
8. Dimensional Depot Manager
9. Progression & Space Elevator Manager
10. Factory Planner
11. Logistics Engine
12. Power Management
13. Factory Audit Engine
14. Construction Assistant
15. Interactive World Map
16. Scenario Manager
17. Inventory Manager
18. Data Persistence
19. User Interface
20. Testing & Validation

Bu liste mevcut mimariye göre uyarlanabilir. Gereksiz modüller veya katmanlar oluşturma. Ancak sorumlulukları birbirine karıştırma.

Özellikle hesaplama motoru, oyun verileri, save parser ve kullanıcı arayüzü birbirinden bağımsız çalışabilecek şekilde tasarlanmalı.

---

## BÖLÜM 3 — GAME DATA ENGINE

Satisfactory oyun verileri sistemin temelini oluşturacak.

Bütün hesaplamalar gerçek oyun verilerine dayanmalı.

Veri tabanı mümkün olduğunca şunları içermeli:

* Bütün üretilebilir ürünler.
* Bütün makineler.
* Bütün üretim tarifleri.
* Alternatif tarifler.
* Makine üretim hızları.
* Tariflerin girdi ve çıktı miktarları.
* Yan ürünler.
* Katı, sıvı ve gaz ürünleri.
* Ürünlerin stack boyutları.
* Conveyor Belt kapasiteleri.
* Pipe kapasiteleri.
* Miner seviyeleri.
* Extractor özellikleri.
* Jeneratörler.
* Yakıt türleri.
* Binaların inşaat maliyetleri.
* Teknoloji ve araştırma gereksinimleri.
* HUB Milestone gereksinimleri.
* Tier gereksinimleri.
* Space Elevator aşamaları.
* Dimensional Depot yükseltmeleri.
* Mercer Sphere ve Somersloop gereksinimleri.
* Power Shard mekanikleri.
* Üretim güçlendiricileri.
* Alien Power Augmenter.
* AWESOME Sink ve ilgili sistemler.

Oyun verileri sürüm kontrollü olmalı.

Yeni oyun güncellemesi geldiğinde eski verilerle yanlış hesaplama yapılmamalı.

Verilerin hangi oyun sürümüne ait olduğu bilinmeli.

Bir değer doğrulanamıyorsa tahmin edilerek kesin bilgi gibi kullanılmamalı.

---

## BÖLÜM 4 — SAVE PARSER VE GERÇEK DÜNYA ANALİZİ

Oyuncu .sav dosyasını sisteme yükleyebilmeli.

Sistem gerçek oyun dünyasını analiz etmeli.

Tespit edilebildiği ölçüde:

### Dünya bilgileri

* Oyun sürümü.
* Save sürümü.
* Dünya adı.
* World Seed.
* Mod durumu.
* World Randomization ayarı.
* Resource Node Purity ayarı.
* Oyun modları.
* Space Elevator ilerlemesi.
* Açılmış Tier ve Milestone bilgileri.

### Dünya ayarları

World Randomization seçenekleri:

* Default
* Random
* Basic Resource Rich
* Advanced Resource Rich
* Fossil Fuel Rich

Resource Node Purity seçenekleri:

* Default
* All Pure
* Mostly Pure
* Average
* Mostly Impure
* All Impure
* Random

Ayrıca oyun modlarındaki şu çarpanlar:

* Space Elevator Deliverable Cost Multiplier
* Recipe Parts Cost Multiplier
* Power Consumption Multiplier

Bu ayarların save dosyasından okunabilirliğini araştır.

Okunamıyorsa Unknown olarak göster ve kullanıcıdan gerekli bilgiyi iste.

Bir ayarın diğerinden çıkarımla belirlenmesine izin verme.

### Mevcut yapılar

Mümkün olduğunca bütün bina türlerini tanı:

* Miner.
* Smelter.
* Foundry.
* Constructor.
* Assembler.
* Manufacturer.
* Refinery.
* Blender.
* Particle Accelerator.
* Quantum Encoder.
* Packager.
* Fuel Generator.
* Coal Generator.
* Nuclear sistemleri.
* Dimensional Depot.
* Alien Power Augmenter.
* Storage.
* AWESOME Sink.
* Power Pole.
* Conveyor Belt.
* Pipe.
* Train Station.
* Truck Station.
* Drone Port.
* Diğer üretim ve lojistik yapıları.

Her yapı için mümkün olduğunca:

* Yapı türü.
* Koordinat.
* Yön ve rotasyon.
* Seçili tarif.
* Saat hızı.
* Üretim durumu.
* Somersloop yuvaları.
* Power Shard kullanımı.
* Giriş ve çıkış bağlantıları.
* Güç bağlantısı.
* Bağlı fabrika.
* Kilit veya kullanıcı tarafından belirlenmiş durum bilgisi.

### Kaynak düğümleri

* Kaynak türü.
* Koordinat.
* Saflık.
* Bağlı Miner.
* Miner seviyesi.
* Saat hızı.
* Shard kullanımı.
* Üretim kapasitesi.
* Kullanılan ve boş kapasite.

### Save karşılaştırma

Kullanıcı yeni bir save yüklediğinde önceki kayıtla karşılaştırılabilmeli.

* Yeni eklenen yapılar.
* Silinen yapılar.
* Tarifi değişen makineler.
* Clock değişiklikleri.
* Yeni bağlantılar.
* Değişen kaynak kullanımı.
* İlerleme değişiklikleri.
* Fabrika değişiklikleri.

Save Parser gerçek bir save dosyasıyla test edilmeden tamamlanmış kabul edilmemeli.

Parser’ın okuyamadığı anlık üretim akışları veya bağlantılar uydurulmamalı. Save dosyasında olmayan canlı telemetri varmış gibi gösterilmemeli.

---

## BÖLÜM 5 — PRODUCTION CALCULATION ENGINE

Projenin en kritik parçası budur.

Üretim matematiği mümkün olduğunca kesin olmalı.

Kullanıcı istediği ürüne üretim hedefi girebilmeli.

Örnek:

1200 Iron Plate / dakika.

Sistem:

* Gerekli ham maddeleri hesaplamalı.
* Üretim zincirini geriye doğru çözmeli.
* Gerekli makineleri belirlemeli.
* Tarifleri hesaba katmalı.
* Makine saat hızlarını hesaplamalı.
* Yan ürünleri hesaplamalı.
* Ortak ara ürünleri birleştirmeli.
* Mevcut fabrikaları dikkate almalı.
* Kaynak düğümlerini kontrol etmeli.
* Lojistik kapasitesini doğrulamalı.

Birden fazla hedef aynı anda hesaplanabilmeli.

Örneğin aynı anda Iron Plate, Motor, Computer ve Heavy Modular Frame üretim hedefleri bulunabilmeli.

Ortak ara ürünler mükerrer üretilmemeli.

### Makine optimizasyonu

Sistem sadece makine sayısını söylememeli. Her makinenin clock yüzdesini belirtmeli.

Örneğin:

* 26 makine %100.
* 1 makine %66,67.

Alternatif olarak:

* Daha az makine.
* Daha yüksek overclock.
* Daha fazla Power Shard.

gibi seçenekleri karşılaştırabilmeli.

Karşılaştırma ölçütleri:

* Makine sayısı.
* Toplam enerji.
* Power Shard kullanımı.
* İnşaat maliyeti.
* Ham madde tüketimi.
* Alan ihtiyacı.
* Lojistik karmaşıklığı.

Gerçek oyun sınırlarını dikkate al.

Fractional üretim hesaplarını erken yuvarlama.

Makine üretim formüllerini ve overclock davranışını oyun sürümüne göre doğrula.

Hedeflenen üretim miktarının karşılanıp karşılanmadığını son aşamada tekrar hesapla.

---

## BÖLÜM 6 — ALTERNATİF TARİF OPTİMİZASYONU

Alternatif tarifler bütün üretim zinciri bazında değerlendirilmelidir.

Sadece tek bir makinede daha iyi görünen tarifi seçmek yeterli değil.

Sistem şunları karşılaştırmalı:

* Ham madde tüketimi.
* Makine sayısı.
* Enerji tüketimi.
* Yan ürünler.
* Lojistik ihtiyacı.
* Mevcut fabrika uyumluluğu.
* Kaynak düğümü rekabeti.
* Gelecekteki üretim ihtiyaçları.

Kullanıcı tarifleri kilitleyebilmeli.

Kilitlenmiş veya henüz açılmamış tarifler planlamada kullanılamamalı.

Sistem kullanıcıya neden belirli bir tarifi önerdiğini açıklamalı.

---

## BÖLÜM 7 — DIMENSIONAL DEPOT KİŞİSEL STOK SİSTEMİ

Bu özellik temel sistemlerden biridir ve üretim planlamasının doğrudan bir parçası olmalıdır.

Kullanıcı her ürün için şu soruyu yanıtlayabilmeli:

“Bu ürünü Dimensional Depot’ta bulundurmak istiyor musun?”

Evet dediğinde minimum stok hedefi belirleyebilmeli.

Örnek:

* Iron Plate: 5 stack.
* Concrete: 5 stack.
* Reinforced Iron Plate: 3 stack.
* Computer: 5 stack.
* Motor: 2 stack.

Bunlar örnek değerlerdir. Her ürün için ayrı ayrı değiştirilebilir olmalı.

### Depot hesaplamaları

* Gerçek stack boyutlarını oyun verisinden al.
* Stack hedefini adet miktarına çevir.
* Mevcut stok miktarını hesaba kat.
* Eksik stok miktarını hesapla.
* Depo kapasitesini takip et.
* Depo yükseltmelerini takip et.
* Uploader hızlarını gerçek oyun verilerinden doğrula.
* 15/30/60/120/240 adet/dakika gibi hız kademelerini doğrula.
* Birden fazla uploader kullanıldığında toplam kapasiteyi hesapla.
* Gerekli üretim hızını belirle.
* Depo dolduğunda üretim fazlasını başka hedeflere yönlendir.
* AWESOME Sink yönlendirmesini destekle.
* Kullanıcının stok hedefini korumak için üretim önceliğini güncelleyebil.

Depo yükseltme maliyetleri, Mercer Sphere, SAM Fluctuator ve ilgili araştırma gereksinimleri takip edilmeli.

### Kritik ayrım

Dimensional Depot, fabrika içi doğrudan üretim lojistiği gibi modellenmemeli.

Kişisel envanter aktarımı ile fabrikaların kendi üretim hatları ayrı sistemlerdir.

Sistem, ürünleri kişisel Depot hedeflerine ayırırken fabrika tüketimini azaltmamalı.

Örnek:

1000 Iron Plate / dakika üretiliyor.

* 760/dk mevcut fabrikalarda tüketiliyor.
* 120/dk Dimensional Depot’a aktarılıyor.
* 120/dk AWESOME Sink’e gönderiliyor.

Bu dağılımı doğru hesaplamalı.

Kullanıcının minimum stok hedefi ile uploader hızını birbirine karıştırmamalı.

---

## BÖLÜM 8 — SPACE ELEVATOR, TIER VE PROGRESSION INTELLIGENCE

Sistem oyundaki ilerlemeyi bilmeli.

* HUB yükseltmeleri.
* Milestone gereksinimleri.
* Tier açılışları.
* Space Elevator aşamaları.
* Araştırmalar.
* MAM.
* Hard Drive ve alternatif tarif açılışları.
* AWESOME Shop.
* Bina ve makine kilitleri.
* Teknoloji ön koşulları.

### İhtiyaç sınıflandırması

Her ürünün ihtiyacını ayrı kategorilerde tut:

1. Space Elevator teslimat ihtiyacı.
2. HUB ve Milestone açılış ihtiyacı.
3. Tier ve araştırma ihtiyacı.
4. Fabrika inşaat malzemesi ihtiyacı.
5. Sürekli üretim ihtiyacı.
6. Kişisel Dimensional Depot stok hedefi.

Bir ürün yalnızca bir kez gerekli diye otomatik olarak kalıcı fabrika kurulmasını önerme.

Ancak kullanıcı o ürünü kişisel Depot’ta bulundurmak istiyorsa bu hedefi ayrıca değerlendir.

Gelecekteki Space Elevator aşamalarını hesaba kat.

Önceki aşamalarda üretilen Project Part’ların sonraki aşamalarda da tüketilebilmesini dikkate al.

Tamamlanmış teslimatları tekrar ihtiyaç olarak sayma.

Space Elevator ve Recipe Parts maliyet çarpanlarını doğru uygula.

### İlerleme önerileri

Sistem kullanıcıya:

* Şu anda hangi teknolojiyi açabileceğini.
* Bir sonraki mantıklı hedefi.
* Hangi malzemelerin gerektiğini.
* Hangi üretim hatlarının kurulmasının mantıklı olduğunu.
* Hangi ürünlerin yalnızca geçici üretilmesinin yeterli olduğunu.
* Hangi ürünlerin kalıcı üretim hattına dönüşmesi gerektiğini.

açıklamalı.

Üretim hedefleri ile oyun ilerlemesi birbirinden bağımsız değil, birlikte değerlendirilmelidir.

---

## BÖLÜM 9 — RESOURCE MANAGEMENT

Kaynak yönetimi kapsamlı olmalı.

* Bütün kaynak düğümleri.
* Düğüm saflıkları.
* Miner seviyeleri.
* Miner clock.
* Power Shard.
* Toplam kaynak kapasitesi.
* Kaynak tüketimi.
* Ortak kaynak kullanımı.
* Gelecekteki kaynak ihtiyaçları.

Bir kaynak düğümünü birden fazla fabrikanın kullanması durumunda kapasite çakışmalarını belirle.

Kaynak yetersizse alternatif düğümler veya farklı fabrika yerleri öner.

Düğüm kapasitesini aşan planları geçerli olarak sunma.

---

## BÖLÜM 10 — POWER MANAGEMENT

Enerji sistemi hesaplanmalı.

* Makine güç tüketimi.
* Clock hızına göre güç tüketimi.
* Power Consumption Multiplier.
* Power Shard.
* Somersloop ve üretim güçlendiricileri.
* Alien Power Augmenter.
* Jeneratörler.
* Yakıt tüketimi.
* Su ihtiyacı.
* Enerji ağları.
* Yedek kapasite.
* Başlangıç enerjisi.
* Enerji bağımlılıkları.

Güç hesapları gerçek oyun formüllerine dayanmalı.

Üretim motoru ile güç motoru birbirinden bağımsız test edilebilir olmalı.

Enerji görsel öncelik olarak üretim hesaplamasının gerisinde olsa da matematiksel doğruluğu korunmalı.

---

## BÖLÜM 11 — LOGISTICS ENGINE

Lojistik kapasitesi hesaplanmalı.

### Conveyor Belt

Mk.1–Mk.6 bantların gerçek kapasiteleri.

### Pipe

* Sıvı ve gaz akışı.
* Boru kapasiteleri.
* Head Lift.
* Pump.
* Akış kısıtları.
* Sıvı dalgalanması.
* Buffer.
* Yan ürün ve geri dönüş hatları.

### Tren

* İstasyonlar.
* Platformlar.
* Vagonlar.
* Yükleme ve boşaltma.
* Kapasite.
* Sefer süreleri.
* Hat bağlantıları.
* Sinyaller.
* Birden fazla trenin kullanımı.

### Kamyon ve Fluid Truck

* İstasyonlar.
* Rota.
* Kapasite.
* Tur süresi.
* Yükleme ve boşaltma.
* Yakıt.
* Gerçek oyun kapasitesi.

### Drone

* Drone Port.
* Batarya veya yakıt.
* Rota.
* Tur süresi.
* Taşıma kapasitesi.
* İhtiyaç duyulan drone sayısı.

Sistem lojistik yöntemi önerebilmeli ancak kullanıcı istediği yöntemi seçip kilitleyebilmeli.

Bir üretim hattı hesaplanırken taşıma kapasitesinin yeterliliği de doğrulanmalı.

---

## BÖLÜM 12 — FACTORY PLANNER

Kullanıcı fabrika mimarisini seçebilmeli:

* Mega Base.
* Modular Factories.
* Hybrid.

Sistem aşağıdaki kriterlere göre fabrika yerleri önermeli:

* Kaynak düğümleri.
* Saflık.
* Su.
* Petrol.
* Kömür.
* Diğer gerekli kaynaklar.
* Arazi.
* Mesafeler.
* Lojistik bağlantıları.
* Mevcut fabrikalar.
* Gelecekteki üretim hedefleri.
* Genişleme alanı.

Her fabrika için:

* Makine sayıları.
* Tarifler.
* Clock hızları.
* Girdi ve çıktılar.
* Bant ve borular.
* Enerji.
* Depo bağlantıları.
* İnşaat maliyeti.
* Genişleme potansiyeli.

Mevcut fabrikalar korunmalı.

Tamamlanmış fabrika kullanıcı izni olmadan yeniden tasarlanmamalı.

Yeni üretim ihtiyacı varsa önce mevcut kapasiteyi değerlendir. Yetersizse mevcut fabrikayı bozmadan ek üretim hattı önerebil.

---

## BÖLÜM 13 — FACTORY AUDIT & CERTIFICATION

Save dosyasındaki mevcut fabrikalar ile planlanan üretim karşılaştırılmalı.

Denetimler:

* Makine sayısı.
* Tarif.
* Clock.
* Girdi kapasitesi.
* Çıktı kapasitesi.
* Bant kapasitesi.
* Boru kapasitesi.
* Kaynak kapasitesi.
* Enerji.
* Yan ürünler.
* Depo hedefleri.
* Lojistik bağlantıları.

Durumlar:

* Certified
* Warning
* Failed
* Unknown

Sistem yalnızca hata göstermekle kalmamalı, çözüm de önermeli.

Önerilen değişiklikler kullanıcı onayına bağlı olmalı.

---

## BÖLÜM 14 — CONSTRUCTION ASSISTANT

Fabrika planı tamamlandığında gerçek inşaat listesi oluştur.

* Makine sayısı.
* Makine başına clock yüzdesi.
* Tarifler.
* Bantlar.
* Borular.
* Elektrik direkleri.
* Depolar.
* Uploader.
* İstasyonlar.
* Lojistik bağlantıları.
* İnşaat malzemeleri.
* Teknoloji ön koşulları.
* İnşa sırası.

Kullanıcının mevcut envanteri hesaba katılmalı.

Eksik inşaat malzemeleri ayrı listelenmeli.

İnşa aşamaları kontrol listesi olarak takip edilebilmeli.

Mümkünse Blueprint ve Blueprint maliyetleri desteklenmeli.

---

## BÖLÜM 15 — SCENARIO MANAGER

Kullanıcı ana planı bozmadan alternatif senaryolar oluşturabilmeli.

Örnekler:

* 600/dk yerine 1200/dk.
* Farklı tarif.
* Farklı kaynak bölgesi.
* Mega Base yerine Modular.
* Tren yerine kamyon.
* Depot 3 stack yerine 5 stack.
* Farklı uploader hızı.
* Somersloop kullanımı.
* Power Shard dağılımı.
* Farklı enerji rezervi.

Senaryolar arasında karşılaştırma yapılabilmeli.

Her senaryonun üretim, kaynak, enerji, makine, inşaat ve lojistik etkisi gösterilmeli.

Ana plan korunmalı.

---

## BÖLÜM 16 — INVENTORY & MATERIAL MANAGEMENT

İnşaat ve üretim ihtiyaçları ayrı tutulmalı.

* Toplam proje malzemesi.
* Mevcut envanter.
* Eksik malzeme.
* Toplanması gereken malzeme.
* Depot stokları.
* İnşaat öncelikleri.
* Blueprint maliyetleri.

Aynı malzemenin birden fazla fabrika tarafından tüketilmesi durumunda toplam ihtiyaç doğru hesaplanmalı.

---

## BÖLÜM 17 — INTERACTIVE WORLD MAP

Harita yalnızca dekoratif olmamalı.

Gerçek oyun dünyası üzerinde çalışmalı.

Haritada:

* Kaynak düğümleri.
* Mevcut fabrikalar.
* Planlanan fabrikalar.
* Makine konumları.
* Bantlar.
* Borular.
* Tren hatları.
* Lojistik rotaları.
* Enerji ağları.
* Fabrika bölgeleri.

gösterilebilmeli.

Katmanlar açılıp kapatılabilmeli.

Bir yapıya tıklandığında detayları görüntülenebilmeli.

Mevcut yapılar ile planlanan yapılar farklı renkte gösterilmeli.

Öncelik 2D harita. Gerçek fayda sağlıyorsa ileride 3D harita eklenebilir.

---

## BÖLÜM 18 — USER INTERFACE

Tasarım FICSIT endüstriyel kontrol merkezi hissi vermeli.

Görsel yön:

* Koyu endüstriyel arka plan.
* Turkuaz ve yeşil vurgular.
* Teknik veri panelleri.
* Üretim grafikleri.
* Makine ve fabrika kartları.
* Yoğun ama anlaşılır masaüstü arayüzü.
* Mobil uyumluluk.

Ana bölümler:

* Dashboard.
* World.
* Map.
* Production.
* Factories.
* Recipes.
* Resources.
* Depot.
* Space Elevator.
* Progression.
* Logistics.
* Power.
* Audits.
* Construction.
* Scenarios.
* Reports.
* Settings.

Mevcut tasarım ve işlevler korunarak geliştirilmeli.

Arayüz güzel görünmek uğruna işlev kaybetmemeli.

---

## BÖLÜM 19 — DATA PERSISTENCE

Sistem:

* Birden fazla dünya.
* Birden fazla save.
* Fabrika planları.
* Kullanıcı tercihleri.
* Depot hedefleri.
* Tarif kilitleri.
* Tamamlanmış fabrikalar.
* Senaryolar.
* Raporlar.

saklayabilmeli.

JSON import/export olmalı.

Veri yedekleme ve şema migrasyonu düşünülmeli.

Uygun yerde IndexedDB veya başka bir kalıcı veri sistemi kullanılabilir. Mevcut mimari incelenmeden teknoloji kararı verilmemeli.

---

## BÖLÜM 20 — DOĞRULUK VE TEST STRATEJİSİ

Bu projenin en önemli başarı kriteri doğru hesaplamadır.

Sadece arayüzün çalışması yeterli değildir.

Şu test kategorileri oluşturulmalı:

1. Game Data Tests.
2. Recipe Tests.
3. Production Calculation Tests.
4. Machine Clock Tests.
5. Overclock Tests.
6. Resource Node Tests.
7. Miner Tests.
8. Power Tests.
9. Somersloop Tests.
10. Depot Tests.
11. Space Elevator Tests.
12. Progression Tests.
13. Logistics Tests.
14. Fluid Tests.
15. Byproduct Tests.
16. Save Parser Tests.
17. Factory Audit Tests.
18. Scenario Tests.
19. Data Persistence Tests.
20. Regression Tests.

Özellikle:

* Tek ürün üretimi.
* Çoklu ürün üretimi.
* Ortak ara ürünler.
* Alternatif tarifler.
* Yan ürünler.
* Sıvılar.
* Yüksek üretim hedefleri.
* Kaynak çakışmaları.
* Depot hedefleri.
* Space Elevator gelecekteki aşamaları.
* Kilitli teknolojiler.
* Save değişiklikleri.

test edilmeli.

Her hesaplama testinin beklenen sonucu bulunmalı.

Mümkün olan yerlerde gerçek oyun içi sonuçlarla doğrulama yapılmalı.

Bir test geçmeden ilgili özellik tamamlandı kabul edilmemeli.

---

## BÖLÜM 21 — GELİŞTİRME YOL HARİTASI

Şimdi bütün bu gereksinimleri teknik bağımlılıklarına göre aşamalara ayır.

Bana genel geçer bir yapılacaklar listesi verme.

Her aşama için:

* Amaç.
* Geliştirilecek modüller.
* Değiştirilecek dosyalar.
* Yeni dosyalar.
* Bağımlılıklar.
* Teknik yaklaşım.
* Testler.
* Başarı kriterleri.
* Riskler.
* Tahmini zorluk.
* Tamamlanma koşulları.

belirt.

Aşamalar küçük ve doğrulanabilir olmalı.

Bir aşama tamamlanmadan diğerine geçilmemeli.

Önerilen öncelik sırasını değerlendir:

1. Mevcut sistemin ve özelliklerin korunması.
2. Mevcut kodun test altyapısının oluşturulması.
3. Game Data Engine.
4. Production Calculation Engine.
5. Machine Optimizer.
6. Recipe Optimization.
7. Save Parser.
8. World Analyzer.
9. Dimensional Depot Manager.
10. Space Elevator & Progression.
11. Resource Management.
12. Factory Planner.
13. Logistics Engine.
14. Power Management.
15. Interactive Map.
16. Factory Audit.
17. Construction Assistant.
18. Scenario Manager.
19. Inventory Manager.
20. UI entegrasyonu ve son iyileştirmeler.

Bu sıralamayı teknik bağımlılıklara göre değiştirebilirsin. Ancak neden değiştirdiğini açıkla.

---

## BÖLÜM 22 — UZUN VADELİ ÇALIŞMA PROTOKOLÜ

Bu proje tek seferlik bir kod üretimi değil.

Aşağıdaki kurallara bütün geliştirme süreci boyunca uy:

### Her aşamanın başlangıcında

* İlgili dosyaları incele.
* Mevcut bağımlılıkları kontrol et.
* Önceki aşamaların durumunu kontrol et.
* Değiştirilecek dosyaları belirle.
* O aşamanın hedeflerini netleştir.

### Geliştirme sırasında

* Küçük ve kontrollü değişiklikler yap.
* Çalışan kodu gereksiz yere değiştirme.
* Gereksiz refactoring yapma.
* Mevcut işlevleri koru.
* Hata yakalama ve doğrulama ekle.
* Oyun verilerini tahmin etme.
* Bilinmeyen bilgileri açıkça belirt.
* Büyük dosyaları gereksiz yere şişirme.
* Modülleri sorumluluklarına göre ayır.

### Her aşamanın sonunda

* Değişen dosyaları listele.
* Yapılan işleri açıkla.
* Testleri çalıştır.
* Test sonuçlarını bildir.
* Başarısız testleri gizleme.
* Bilinen sorunları listele.
* Önceki özelliklerin hâlâ çalıştığını doğrula.
* Başarı kriterlerini tek tek kontrol et.
* Bir sonraki aşamaya geçmek için hazır olup olmadığını belirt.

### Kesinlikle yapma

* Test edilmemiş özelliğe tamamlandı deme.
* Çalışmayan parser’ı çalışıyor gibi gösterme.
* Sahte oyun verileri kullanma.
* Hesaplanmamış değerleri kesinmiş gibi gösterme.
* Bir aşamada çok fazla modülü aynı anda değiştirme.
* Mevcut sistemi izinsiz yeniden yazma.
* Hataları gizleyerek başarılı sonuç bildirme.
* Kullanıcının onayı olmadan büyük mimari değişiklik yapma.

### Proje hafızası

Uzun süreli geliştirmede bağlam kaybı yaşanmaması için repository içerisinde bir proje dokümantasyon sistemi oluşturulmasını değerlendir.

Önerilen belgeler:

* PROJECT_SPEC.md
* ARCHITECTURE.md
* ROADMAP.md
* DEVELOPMENT_STATUS.md
* GAME_DATA_SOURCES.md
* TEST_STRATEGY.md
* DECISIONS.md
* KNOWN_ISSUES.md

Bu belgeler birbirini tekrar etmemeli.

Her geliştirme aşamasının sonunda DEVELOPMENT_STATUS.md güncellenmeli.

Bir sonraki oturumda önce bu belgeler ve GitHub’daki gerçek kod kontrol edilmeli.

Belgeler ile kod arasında çelişki varsa gerçek kodun durumu tespit edilmeli ve belgeler düzeltilmeli.

---

## BÖLÜM 23 — İLK CEVABININ İÇERİĞİ

Şu anda kod yazma veya dosya değiştirme.

İlk cevabında aşağıdakileri sun:

1. GitHub deposuna erişim durumun.
2. Gerçekten inceleyebildiğin dosyalar.
3. Mevcut projenin teknik durumu.
4. Mevcut özelliklerin tamamlanma tablosu.
5. Nihai hedef ile mevcut sistem arasındaki eksikler.
6. Önerdiğin mimari.
7. Aşamalı ve sıralı geliştirme yol haritası.
8. Kritik teknik riskler.
9. Save Parser için gerçekçi uygulanabilirlik değerlendirmesi.
10. Üretim hesaplama motoru için doğruluk stratejisi.
11. İlk geliştirme aşamasının kapsamı ve başarı kriterleri.

En sonunda bana şu soruyu cevapla:

“Bu projeyi mevcut çalışan özellikleri koruyarak, küçük ve test edilebilir aşamalarda, güvenilir bir Satisfactory Factory Intelligence sistemine dönüştürmek için en doğru teknik yol nedir?”

Henüz uygulamaya başlama.

Önce planı oluştur ve onay bekle.

BU BELGE PROJENİN ANA TEKNİK ŞARTNAMESİDİR. Bundan sonraki bütün geliştirme kararlarında buradaki gereksinimleri referans al.
