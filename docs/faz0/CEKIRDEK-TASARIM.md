# `shared/core/` teknik tasarımı (taslak, uygulama onay bekliyor)

Durum: **tasarım**. Üretim hesaplama kodu yazılmadı. Karar kaynağı: `docs/SARTNAME-*.md`, kullanıcı onayı (mimari karar eki). Bu belge Aşama 0 raporuyla sunulur; onaydan önce çekirdek koduna başlanmaz.

## 1. İlkeler
1. **Tek doğruluk kaynağı:** üretim, kaynak, makine, saat hızı, güç, tarif, yan ürün, optimizasyon yalnızca çekirdekte hesaplanır. Arayüzler (eski ve yeni) çekirdeğin sonucunu gösterir, kendi hesabını yapmaz.
2. **Arayüzsüz ve saf:** çekirdek `document`, `window`, `localStorage` bilmez. Node'da test edilir. Girdi → sonuç + iz (trace).
3. **Eski motorlar yerinde kalır.** Çekirdek yeni dizinde yaşar; eski uygulamalar geçiş tamamlanana kadar kendi hesaplarını yapar (`GECIS-PLANI.md`).
4. **Sayı politikası:** kesirli makine ve oranlar erken yuvarlanmaz. Yuvarlama yalnızca gösterimde. Tek tolerans sabiti (`EPS = 1e-9`); eski motorlardaki 0,0001 ve 0,00001 (N-14) bilinçli olarak birleştirilir ve farkı raporlanır. Güç üssü `Math.log2(2.5)`; eski kısa sabitle (N-18) fark ölçülür.
5. **Bilinmeyen = UNKNOWN.** Doğrulanamayan değer tahminle doldurulmaz.

## 2. Dizin ve modül yerleşimi

```
shared/core/
  value.js        kaynak izli değer: {value, source, version, formula, inputs, status}
  gamedata/       sürümlü oyun verisi (veri dosyası + yükleyici + doğrulayıcı)
  model.js        tek veri modeli ve dört veri sınıfı
  graph.js        bağımlılık grafiği (kirli işaretleme, etkilenen alt grafik, döngü tespiti)
  solve/          üretim çözücü (tarif seçimi, yan ürün, çoklu hedef)
  machine.js      saat hızı, makine adedi, Power Shard, Somersloop
  power.js        güç hesapları (üretim motorundan bağımsız test edilir)
  budget.js       küresel kaynak/üretim bütçesi, öncelik kuralları, açıklama kayıtları
  plan-store.js   plan sürümü, migration, son geçerli planı koruma
  compat/         eski anahtar ve yedek biçimleri → çekirdek (yalnızca okuma)
tests/            (var) karakterizasyon + çekirdek birim testleri
```
Sonraki aşamalar (ayrı onay): `depot.js`, `progression.js`, `logistics.js`, `resources.js`, `audit.js`, `construction.js`, `scenario.js`. Şartnamedeki 20 modülün hepsi ayrı dosya olmak zorunda değil; sorumluluk sınırı korunur.

## 3. Tek veri modeli

Dört veri sınıfı **ayrı koleksiyonlar**dır, hiçbir hesap bunları tek listede karıştırmaz:

| Sınıf | İçerik | Kaynak etiketi |
|---|---|---|
| `physical` | save'deki gerçek makine ve fabrikalar | `save` |
| `planned` | yalnızca planlayıcıdaki fabrika/hatlar | `plan` |
| `inventory` | oyuncu envanteri | `save` veya `manual` |
| `depot` | Dimensional Depot stoku, hedefi, yükseltmeleri | `save` veya `manual` |

Her sayı `Quantity`: `{value, unit, status, source, gameVersion, formula, assumptions[]}`. `status` ∈ `verified | calculated | estimated | manual | unknown`. `verified` yalnızca oyun verisi (`Docs.json`) + formül + testle ya da kullanıcının oyun içi ölçümüyle konabilir; eski motorlardan gelen sonuç `estimated` veya `unknown` kalır.

Fabrika: `{id, class, locked, certified, targets, recipeChoices, clock, location, priority}`. `locked/certified` fabrikaya yazan her değişiklik **öneri** (diff) üretir, uygulanmaz.

## 4. Bağımlılık grafiği
- Düğümler: hedef, tarif seçimi, fabrika, kaynak düğümü, ürün havuzu, taşıma, depot hedefi.
- Kenarlar: "bunun sonucu şuna girdi". Bir değişiklik düğümü kirletir; yalnızca **ulaşılabilir alt grafik** yeniden çözülür (tüm dünya değil).
- **Döngü:** (a) tarif döngüsü (yan ürünün geri dönüşü) geçerli olabilir ve çözücü içinde doğrusal sistem olarak çözülür; (b) bağımlılık döngüsü (A, B'yi kirletip B, A'yı) hata olarak yakalanır ve plan değişmez. İkisi ayrı raporlanır.
- **Atomiklik:** yeni durum, eskisinin kopyasında hesaplanır; başarısız olursa **önceki geçerli plan korunur** ve hata gösterilir.
- Her değişiklik bir `ChangeSet` döner: etkilenen fabrikalar, değişen sayılar (önce/sonra), neden (izden).

## 5. Çözücü ve küresel bütçe
- Girdi: hedef listesi, izinli tarif kümesi (kilitli/açılmamış tarifler çıkarılır), kilitli tarif seçimleri, amaç (en az hammadde, en az güç, en az makine, en sade), oyun modu çarpanları.
- Yöntem: ürün akışları üzerinde doğrusal program (küçük kendi çözücü, bağımlılık eklenmez); alternatif tarif ve yan ürünler aynı modelde. Gerekçe izi: seçilen tarifin alternatiflere göre maliyet farkı.
- Küresel bütçe: tüm fiziksel + planlı fabrikaların üretim/tüketimi tek defterde; kaynak düğümü ve hat kapasitesi taahhütleri düşülür; aynı kapasitenin iki fabrikaya yazılması engellenir; **öncelik kuralları veri**dir ve her tahsisin gerekçesi kayda geçer (gizli karar yok).

## 6. Sürümleme ve migration
- Oyun verisi: `gamedata/<sürüm>/`; yaşayan veri kümesi hangi oyun sürümüne ait olduğunu taşır. Uyumsuz sürümle yüklenen plan uyarı alır, sessiz yeniden hesaplanmaz.
- Plan şeması: `schemaVersion`; her sürüm için `migrate(n → n+1)` saf fonksiyon; yedek alınmadan migration yazılmaz; migration başarısız olursa orijinal veri dokunulmaz.
- **Eski anahtarlar** (`ficsit_1_1_exact_bilingual_v3`, `satisfactory_unified_cockpit_v1`) çekirdek tarafından asla yeniden adlandırılmaz, silinmez, üzerine yazılmaz. Çekirdek yeni anahtar kullanır, eski veriyi `compat/` ile **okur**.

## 7. Dağıtım biçimi (karar bekliyor, D-02)
Bugün uygulamalar klasik `<script>` ile çalışır (yerel dosya olarak da açılabilir). ES modülleri `file://` altında tarayıcıda engellenebilir. Öneri: çekirdek **klasik script uyumlu** yazılır (tek `SFCore` ad alanı + Node için `module.exports`), build adımı yok. Alternatif: ES modülü (yalnızca https/Pages'te çalışır). Karar kullanıcıda.

## 8. Test mimarisi
- Katmanlar: (1) karakterizasyon (var; eski motor), (2) çekirdek birim testleri, (3) eski/yeni karşılaştırma (`tests/tools/compare-old-engines.js` üçüncü sütun alır), (4) oyun verisi doğrulama (Aşama 1), (5) save ayrıştırıcı testleri (gerçek save gelince).
- Her hesap kaydı: `{beklenen, eski motor, çekirdek, fark, farkın nedeni, doğrulama durumu}`. Neden alanı boşsa fark **açık** sayılır; eski motorun hatalı ya da çekirdeğin doğru olduğu varsayımı yapılmaz.
- Şartnamedeki 20 test kategorisi için eşleme `GECIS-PLANI.md` içinde.
- Değişen sonuç asla sessizce yeniden kaydedilmez: altın kayıt yalnızca elle `npm run golden:record` ile, fark açıklanarak değişir.

## 9. Bilinçli olarak yapılmayanlar
Arayüz değişikliği, yeni sekme, save ayrıştırıcıyı sayfaya bağlama, oyun verisi yeniden üretimi, eski motor düzeltmesi: bunların hiçbiri Aşama 0 kapsamında değildir.

## 10. Açık sorular (kullanıcı kararı)
- D-01 Miner hız tabanı (480 mi 600 mü; bkz. KB-02) planın varsayılanı hangisi olacak, ya da ikisi birden etiketli mi gösterilecek?
- D-02 Dağıtım biçimi (klasik script uyumlu mu, ES modülü mü).
- D-03 Doğrusal programlama için kendi küçük çözücümüz mü, yoksa tek bir küçük açık kaynak kütüphane mi? (Öneri: kendi çözücü, bağımlılık yok; büyük fabrikalarda performans testiyle doğrulanacak.)
- D-04 Oyun modu çarpanları save'den okunamazsa kullanıcıdan nasıl alınacak (ayar paneli).
