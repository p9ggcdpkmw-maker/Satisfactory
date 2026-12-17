# Geçiş raporu: eski motorlar ↔ `shared/core/` çekirdeği

Tarih: 17 Aralık 2026. Protokol maddeleri 3 ila 6 uygulandı (çekirdeği aynı girdiyle çalıştırma, farkları raporlama, nedenleri bulma, kanıtlananı regresyon testi yapma). Madde 8 gereği eski motorlar **değiştirilmedi, silinmedi, devre dışı bırakılmadı**. Ayrıntılı tablo: `UC-MOTOR-KARSILASTIRMA.md` (`node tests/tools/compare-core.js`).

## Bulgular
1. **Çekirdek çözücü hatası (düzeltildi).** Sıfır sağ taraflı satırı çok olan (bozulmuş) doğrusal programlar `iterlimit` ile çözülemiyordu. Sitenin varsayılan hedefi olan 4 oyun sonu ürünü (standart tariflerle), ayrıca tüm tariflerle AI Expansion Server ve Nuclear Pasta tek başına çözülemiyordu. Sağ taraf satır başına küçük farklı değerlerle oynatılıp çözüm gerçek sağ tarafla yeniden hesaplanıyor. Regresyon testi: `tests/core-planner.test.js` (eski çözücüyle başarısız, yenisiyle geçer).
2. **Güç farkının nedeni: saat dağılımı.** Eski Oto-Pilot kesirli makine sayısında tüm makineleri aynı hızda çalıştırıyor (7 Constructor %95,2), çekirdek "tam makineler %100 + son makine kısmi" varsayıyordu. Güç saat^1,32 ile ölçeklendiğinden dengeli dağılım daha az güç harcar. Çekirdeğe `evenClock` seçeneği ve arayüze "Dengeli saat hızı" kutusu eklendi (varsayılan kapalı, sonuçlar değişmesin diye).
3. **Eşdeğerlik kanıtlandı (4/5 vaka).** Eski motorun seçtiği tarifler çekirdeğe kilitlenip Converter kapatılınca ve `evenClock` açılınca: iron-rod-2, iron-rod-100-std, multi-shared-intermediates, huge-target vakalarında eşya oranları, kesirli makine adedi, yapı sayısı, hammadde ve toplam güç %0,01 içinde aynı. Bunlar `tests/core-vs-old.test.js` regresyon testleri oldu. **Eşdeğerlik doğruluk değildir:** iki motor da oyunda ölçülmedi, durum `estimated`.
4. **Kalan vaka (default-endgame-2-std) eşdeğer değil.** Oran farkları Silica, Dark Matter Residue ve Reanimated SAM'de. Olası nedenler (kanıtlanmadı): çekirdek yan ürünü (Silica) başka tarife sayıyor, eski motor saymıyor (eski motorlarda yan ürün modeli yok); çekirdek Converter tarifleriyle Limestone/SAM üretmeyi tercih edebiliyor. Hedefin kendisi Converter olmadan üretilemediği için Converter kapatılamıyor.
5. **Varsayılan amacın yan etkisi (karar bekliyor).** Çekirdeğin varsayılan amacı "en az ağırlıklı hammadde"; güce bakmıyor. multi-shared-intermediates vakasında Converter yolu hammaddeyi azaltırken toplam gücü 2887 MW'tan 3801 MW'a çıkarıyor (+914 MW). Eski motorlar bu yola girmiyor.

## Geçiş durumu
- Yeni Planlayıcı sekmesi çekirdeği kullanıyor.
- Oto-Pilot ve Kokpit kendi motorlarıyla çalışmaya devam ediyor; kullanıcı verisi anahtarları dokunulmadı.
- **Eski sekmeleri çekirdeğe bağlamak ve eski motorları emekli etmek yapılmadı.** Gerekçe: eşdeğerlik tek hedef ve çoklu hedef zincir hesabında (STD) kanıtlı, ama META stratejisi çekirdekte yok, yan ürün ve Converter davranışı farklı, Kokpit karşılaştırması yapılmadı, kullanıcı yedeği göçü gerçek yedekle denenmedi. Protokol 8 bunu önkoşul sayıyor.
