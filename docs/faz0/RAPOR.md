# Aşama 0 raporu

Tarih: 16 Aralık 2026. Kapsam: kullanıcı onaylı 7 madde. Üretim hesaplama kodu yazılmadı, eski motorlar ve veri **değiştirilmedi** (`git diff` autopilot/, cockpit/, shared/, assets/, index.html: boş).

## 1. Maddeler ve durum

| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 1 | Envanter | Yapıldı, **boşluklarla** | `ENVANTER.md`; okunmayan dosyalar §6'da |
| 2 | Hesaplamaları test vakasına çevir | Yapıldı (7 vaka x 2 motor) | `tests/golden/*.json`, `characterization.test.js` |
| 3 | `shared/core/` teknik tasarımı | Tasarım hazır, **kod yok** | `CEKIRDEK-TASARIM.md` |
| 4 | Test altyapısı + davranış kaydı | Yapıldı | `package.json`, `tests/`, `npm test` |
| 5 | Save parser yapılabilirlik araştırması | **Ön değerlendirme**; gerçek save ile test edilmedi | `SAVE-PARSER-ARASTIRMA.md` |
| 6 | Geçiş planı | Hazır, uygulanmadı | `GECIS-PLANI.md` |
| 7 | Bilinen hata ve riskler | Yapıldı: 7 eski (KB) + 18 yeni (N) kayıt, 6 risk | `BILINEN-HATALAR.md` |

## 2. Test sonuçları (`npm test`, Node v22.23.5)
```
tests 47 | pass 45 | fail 0 | skipped 0 | todo 2
```
- 15 karakterizasyon testi (7 vaka x iki motor + altın kaydın `verified: false` kontrolü); 14 vaka testi altın kayıtla aynı. Bu "doğru" demek değildir; altın kayıtlar `verified: false`.
- 9 veri değişmezi testi, 23 bilinen hata testi (KB-01..05 ve N-01..N-16; KB-06 veri değişmezlerinde; KB-07, N-17, N-18 yalnızca belgede).
- 2 `todo` (beklenen sonuç): KB-01 (Limestone 69.300) ve KB-03 (`diluted_pfuel` altı `Packaged Fuel`). Şu an başarısız olmaları **beklenen**; onaya kadar bekler. (`todo` testlerin başarısızlığı paket sonucunu bozmaz.)
- Çalıştırılmayan: tarayıcı testi `tools/audit/t2.cjs` (uygulama dosyaları değişmediği için gerekmedi, ama çalıştırılmadı), görsel kontrol.

## 3. Dosya değişiklikleri (hepsi yeni)
`package.json`, `tests/` (3 test dosyası, `helpers/` 4, `tools/` 2, `golden/` 2, `README.md`), `docs/faz0/` (7 belge, `ESKI-MOTOR-FARKLARI.md` betikle üretilir). Mevcut hiçbir dosya değişmedi (HANDOFF/YOL-HARITASI güncellemesi hariç).

## 4. Öne çıkan bulgular
- İki eski motor aynı hedefte **aynı sonucu vermiyor**: STD stratejide yalnızca Ficsite Ingot tarifi farklı (Oto-Pilot 15/dk, Kokpit 30/dk) ve bu bile alüminyum zincirinde 6 üründe oran farkı üretiyor; META'da 16 üründe tarif farklı, oran farkı 34 satır. Hangisinin doğru olduğu **bilinmiyor**.
- Kokpit çıkarıcıları saymıyor (N-01); Oto-Pilot yan ürünü ve saat hızı girdisini hiç taşımıyor; iki uygulamanın 28 şablonluk katalogları birbirinden bağımsız ve farklı (N-12).
- Hesap iki motorda da arayüze karışık (N-17): bu, tek çekirdeğe geçişin somut gerekçesi.
- Save: bulunan ayrıştırıcı 1.2'yi destekliyor iddiasında (MIT, Node'da yükleniyor); **oyun modu çarpanlarının save'de olup olmadığı belirsiz**.

## 5. Bilinen sınırlar ve doğrulanmamışlar
- Hiçbir oyun sayısı oyunun kendi verisinden doğrulanmadı (`Docs.json` yok).
- Kokpit altın kayıtları ekrandaki yuvarlı değerlerdir (MW tam sayı).
- Eski/eski karşılaştırmada farkların çoğunun nedeni açık.
- `01`, `07`, HTML/CSS ve şablon verisi ayrıntı incelenmedi.
- Save ayrıştırıcı gerçek dosyayla denenmedi.

## 6. Başarı kriterleri (Aşama 0)
| Kriter | Sonuç |
|---|---|
| Eski motor davranışı testle kaydedildi | Evet (7 vaka); kapsam sınırlı: şablon, saat geçersiz kılma, tarif geçersiz kılma vakaları **yok** |
| Bilinen hatalar test olarak korunuyor | Evet (KB-01, KB-03 beklenen sonuç `todo`; diğerleri bugünkü davranış) |
| Çekirdek tasarımı yazıldı | Evet; 4 açık karar (D-01..D-04) |
| Eski motorlara dokunulmadı | Evet |
| Sonraki aşamaya geçiş hazır mı? | **Kullanıcı onayına bağlı.** Önerilen sıra: Aşama 1 veri (Docs.json için PC), sonra çekirdek kodu |

## 7. Senden beklenen kararlar
1. Aşama 0 çıktısını onaylıyor musun, eksik gördüğün yer var mı (özellikle test vaka kapsamını genişletmemi ister misin: şablonlar, tarif geçersiz kılma, saat geçersiz kılma)?
2. D-01 Miner taban hızı, D-02 dağıtım biçimi (klasik script uyumlu önerim), D-03 çözücü, D-04 oyun modu çarpanı girişi.
3. Aşama 1'e (Docs.json ile veri) geçiş onayı. Üretim motoru koduna **ayrıca** onay isteyeceğim.
