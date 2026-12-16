# Eski motorlardan `shared/core/` çekirdeğine geçiş planı

Kaynak: kullanıcı mimari kararı (9 maddelik geçiş protokolü). Bu plan **uygulanmadı**; Aşama 0 raporu sonrası kullanıcı onayı beklenir. Hiçbir adımda eski motor kodu bu planla değiştirilmez; her kaldırma ayrı onay ister.

## Geçiş protokolü ve durum

| # | Protokol maddesi | Durum |
|---|---|---|
| 1 | İki motorun davranış envanteri | **Yapıldı** (`ENVANTER.md`), bazı dosyalar okunmadı (§6) |
| 2 | Eski sonuçları test vakası olarak kaydet | **Yapıldı** (7 vaka x 2 motor, `tests/golden/`) |
| 3 | Çekirdeği aynı girdilerle çalıştır | Beklemede (çekirdek yok) |
| 4 | Farkları ürün/tarif/makine/clock/güç alanlarına göre raporla | Eski-eski karşılaştırma **yapıldı** (`ESKI-MOTOR-FARKLARI.md`); çekirdek sütunu eklenecek |
| 5 | Her farkın nedeni; "kim doğru" varsayımı yok | Başladı: seçilen tarif farkı (N-16). Diğer farkların çoğunun nedeni **açık** |
| 6 | Kanıtlanan sonuçlardan regresyon testi | Beklemede (kanıt Aşama 1 verisine bağlı) |
| 7 | Modülleri tek tek geçir | Planlandı (aşağı) |
| 8 | Geçiş bitmeden eski motoru kaldırma | Kural |
| 9 | Kullanıcı verisi (plan, tarif tercihi, ayar) kaybolmaz | Kural; mekanizma `CEKIRDEK-TASARIM.md` §6 |

## Modül sırası (öneri, her biri ayrı onaylı)
1. **Veri katmanı:** `shared/recipes.js` ve `machines.js` aynen kalır; çekirdek bunu "legacy" veri kümesi (status `estimated`) olarak yükler. Aşama 1'de `Docs.json` ile yeni küme üretilir ve **fark raporu** çıkar.
2. **Saat/güç/makine adedi** (en küçük, en iyi tanımlı parça): çekirdek birimi + eski iki motorla karşılaştırma. Beklenen etki: N-02, N-06, N-14, N-18 farkları ölçülür.
3. **Tek hedef zincir çözücü** (tarif seçimi sabit): eski motorlarla aynı girdiyle karşılaştırma. Beklenen: N-16 gibi tarif seçimi farklarından gelen farklar.
4. **Çoklu hedef + ortak ara ürün + sinerji/şablon düşümü.**
5. **Yan ürün ve alternatif tarif optimizasyonu** (eski motorlarda yok; yeni davranış, ayrı etiket).
6. **Küresel bütçe + öncelik kuralları.**
7. **Arayüz bağlama:** önce yeni sekme (çekirdeğin ilk arayüzü). Eski sekmeler çekirdeği **kullanan görünüme** çevrilmeden önce onay.
8. **Eski motor emekliliği:** yalnızca ilgili modül çekirdekte ≥ eşdeğer ve testli olduğunda ve kullanıcı onaylayınca; her seferinde yedek, geri alma yolu ve kullanıcı verisi göçü kanıtlanır.

Her adım çıkışı: gerçek kod + test çıktısı + fark raporu; "belgede tamam" yetmez.

## Kullanıcı verisini koruma
- Anahtarlar sabit: `ficsit_1_1_exact_bilingual_v3`, `satisfactory_unified_cockpit_v1` (N-15); birleşik yedek `SatisfactoryUnifiedBackup v1` okunabilir kalır.
- Çekirdek yeni anahtar kullanır, eskileri yalnızca okur; ilk göçte eski veri dokunulmadan kalır ve geri dönüş mümkündür.
- Göç öncesi yedek dosyası üretilir; göç testi gerçek eski yedeklerle (mümkünse kullanıcıdan alınan örnek) yapılır. **Elde gerçek kullanıcı yedeği yok; örnek yedek üretilip test edilecek.**

## Şartname test kategorileri ile eşleme (20)
| Kategori | Bugünkü durum |
|---|---|
| 1 Game Data, 2 Recipe | Kısmen (`data-invariants`); Docs.json ile Aşama 1 |
| 3 Production, 4 Clock, 5 Overclock, 15 Byproduct | Karakterizasyon var (eski motor); doğrulanmış vaka yok |
| 6 Resource Node, 7 Miner | Yalnızca sabit kontrolleri; düğüm verisi yok |
| 8 Power | Üs ve negatif güç karakterizasyonu |
| 9 Somersloop, 10 Depot, 11 Space Elevator, 12 Progression, 13 Logistics, 14 Fluid | Yok (özellik yok) |
| 16 Save Parser | Yok (gerçek save bekleniyor) |
| 17 Audit, 18 Scenario, 19 Persistence | Yok / yalnızca N-13, N-15 kayıtları |
| 20 Regression | Altın kayıtlar + bilinen hata testleri (bu aşama) |
