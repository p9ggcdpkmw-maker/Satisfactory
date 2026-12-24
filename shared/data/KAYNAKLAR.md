# Oyun verisi kaynakları

| Dosya | İçerik | Kaynak | Durum |
|---|---|---|---|
| `gamedata.js` (`SFData`) | eşya, makine, tarif, jeneratör yakıtı, şematik | `rockfactory/satisfactory-logistics` (MIT) `src/recipes/*.json`, oyunun `Docs.json` dosyasından üretilmiş (v0.15.1, 2026-06-09) | `estimated` |
| `nodes.js` (`SFNodes`) | 626 kaynak düğümü/çökeltisi/fracking/geyser, koordinat cm | aynı repo `WorldResourceNodes.json` (oyunun `Persistent_Level.umap` dosyasından) | `estimated`, 1.2.5.3 için doğrulanmadı |

Çapraz denetim 1 (kullanıcının Docs raporu; tek tek doğrulama değildir): kullanıcının kendi `Docs.json` dosyasından çıkan rapor (`docs/faz1/DOCS-JSON-RAPOR.md`) ile 291 makine tarifi, 109 alternatif şematik, 42 milestone, Miner Mk.1/2/3, jeneratör MW ve yakıt oranları, güç üsleri, bant/boru hızları uyuşuyor (`tests/gamedata.test.js`). Kullanıcının save dosyasındaki 626'ya yakın düğüm sayıları ve 118 fracking uydusu raporla tutarlı.

Kaynakta eksik olup kullanıcının Docs dosyasından (1.2.5.3) elle eklenenler (`build-data.cjs`): MAM araştırmaları `Research_Caterium_5_2_C` ve `Research_Alien_PortalPotty_C`. Alien DNA Capsule'ün Sink puanı (1.000, ayrı DNA sayacı) satisfactory.wiki.gg'den, status manual.

Yeniden üretim: `tools/gamedata/fetch-sources.sh && node tools/gamedata/build-data.cjs`. Ham oyun dosyası repoya girmez.
Eski motorlarla fark: `node tools/gamedata/compare-shared.cjs --list`.
Lisans notu: türev sayılar (oranlar, güç) olgu verisidir; rockfactory MIT telifi ve wiki (CC BY-SA) atfı README'de.

## Ek: yığın boyutları ve düğüm denetimi
- `stacks.js` (`SFStacks`): eşya başına yığın boyutu, wiki.gg eşya sayfaları (CC BY-SA), 138 katı eşya; 16 etkinlik eşyası eksik (lojistikte 100 varsayılır). Üretim: `tools/gamedata/fetch-stacks.sh && node tools/gamedata/build-stacks.cjs`. Docs `mStackSize` ile tek tek karşılaştırılmadı: `estimated`.
- Düğüm verisi denetimi: 459 `node` ve 118 `frackingSatellite` kaydı, kullanıcının save dosyasındaki `BP_ResourceNode_C` (459) ve `BP_FrackingSatellite_C` (118) sayılarıyla aynı; çarpan toplamı x 600 formülü Limestone 69.300, Iron 92.100 verir (KB-01).
- Araç değerleri (`shared/core/logistics.js`): wiki.gg Truck 48 yuva, Freight Car 32 yuva, Electric Locomotive 120 km/h, Drone 9 yuva; yükleme süreleri yaklaşık, sonuçlar `estimated`.
- Biyom adları: wiki.gg "World#Biome list" ızgara aralıkları (1,024 km hücre); belirsiz ve çakışan iki kayıt (Northern Forest, Desert Canyons) alınmadı. Hücre sınırı gerçek, biyom adı yaklaşık.

## Ek: ikinci bağımsız kaynak (wiki)
`node tools/gamedata/compare-wiki.cjs --list`: 291 makine tarifinin 279'u `tools/audit/wiki.json` (wiki.gg tarif tablosu önbelleği) ile dakikadaki girdi/çıktı oranı ve makine bakımından **aynı, 0 fark**; kalan 12 FICSMAS etkinlik tarifi wikide yok. Bu iki bağımsız karşılaştırma (Docs raporu + wiki) yan yana, tarif verisinin güvenilirliğini yüksek yapar ama oyun içi ölçüm değildir, bu yüzden durum `estimated` kalır.

## Ek: harita arka plan görseli
`assets/harita-biyom.jpg`: satisfactory.wiki.gg `Biome_Map.jpg` (5000 px) 2000 px'e küçültüldü. Wiki içeriği CC BY-SA 4.0; oyun sanatı Coffee Stain Studios'a ait (hayran içeriği). Hizalama: ızgara çizgileri ölçüldü (X0 sol kenar px 95, Y0 güney kenarı px 4550, hücre 684,3 px = 1,024 km), `world.js` `MAPIMG`. Düğümler kıyılarla gözle tutarlı; kuzey denizinde bazı düğümler denizde görünüyor (veri/görsel farkı, açıklanmadı). Durum: `estimated`.

## Ek: toplanabilir konumları
`shared/data/collectibles.js`: satisfactorytools.com harita verisi (`api.new.satisfactorytools.com/data/world/collectibles-*.json`, oyun 1.2.5.0). Sayılar beklenenle birebir (106/298/596/389/257/118). Aynı kaynağın `nodes-*.json` dosyası mevcut `nodes.js` ile 608/608 konum ve saflıkta eşleşti. Oyun içinde ölçülmedi; lisans koşulu incelenmedi.

## Ek: Türkçe adlar ve kayıt ayrıştırıcı (17 Aralık)
- `shared/data/names-tr.js`: oyunun Docs `en-US.json` + `tr.json` dosyalarındaki `mDisplayName` (1.2.5.3), `tools/data/build-names-tr-docs.cjs`. Durum `calculated`. Ham dosyalar repoya girmez (`veri-ham/`).
- `assets/vendor/sf-save-parser.js`: `@etothepii/satisfactory-file-parser` 4.1.2 (MIT, `sf-save-parser.LICENSE.md`), tarayıcı için paketlendi (`tools/save/build-parser-bundle.sh`). Kayıt dosyası tarayıcıdan çıkmaz; kişisel alanlar okunmaz.
- `shared/data/collectibles.js`: her kayda satisfactorytools nesne adı eklendi (kayıttaki toplananlarla eşleme için).

## Düzeltme: harita hizası (18 Aralık)
İlk hizalama ızgara çizgilerinden elle yapılmıştı ve görsel y'de yaklaşık 450 px (≈675 m) kaymıştı. Doğrulama: (1) save'deki 50 madenci, düğüm verisindeki konuma ≤1 cm; (2) save'de bulunan 667 toplanabilir nesne verideki konuma ortanca 47 cm (en çok 161 cm): konum verisi oyun koordinatında doğru; (3) görsel tüm harita sınırını kaplar (5000 px = x -324698,83..425301,83, y -375000..375000 cm); bu çerçevede düğümlerin 0/460'ı, toplanabilirlerin 18/1764'ü su maskesinde (eski hizada 40 ve 270). `world.js` `MAPIMG`, su aramasının görsel koordinatı ve ızgara kökü (hücre 1026,45 m, X0 -3104,49 m, Y0 3075 m) buna göre değişti; hücre adları ve biyom tablosu wiki görselindeki basılı ızgaraya göredir. Uydu katmanı (`assets/harita-uydu.jpg`) ve sade katman (`harita-sade.jpg`) aynı çerçevede.

`assets/ikon/makine/*.png` (23 üretim, çıkarıcı ve santral makinesi): satisfactory.wiki.gg `images/<Makine_Adı>.png` (512 px), 96 px'e küçültüldü. Wiki içeriği CC BY-SA 4.0; oyun sanatı Coffee Stain Studios'a ait, bu proje resmî değil (hayran içeriği). Dosya adı = gamedata makine kimliği (`Build_ConstructorMk1_C.png`).

## Ek: oyun içi harita dokusu (20 Aralık)
`assets/harita-oyun.jpg`: kullanıcı FModel ile kendi oyun dosyalarından çıkardı (2000x2000, JPEG q88'e çevrildi). Hiza: mevcut harita sınırı (x -324699..425302, y ±375000); kaydırma/ölçek taramasında sıfır kayma en iyi çıktı, 215 su noktasının %54'ü mavi piksele denk geldi (kaba doğrulama). Kullanıcı public repoya konmasını açıkça onayladı. Oyun sanatı Coffee Stain Studios'a aittir (hayran içeriği).

## Ek: su yüzeyi yüksekliği (20 Aralık)
`shared/data/water-z.js`: kullanıcının FModel ile `Persistent_Level.umap`'tan çıkardığı su nesneleri (BP_Water_C, BP_LakeWater_C, BP_TranslucentWater_C, okyanus spline noktaları), 420 nokta, z = yüzey (metre = z_cm/100). Ham dosya repoya girmez. Durum estimated: yalnız merkez noktaları (kıyı çizgisi yok), nesne ölçeği birimi doğrulanmadı ve kullanılmadı; FGWaterVolume kutu merkezi yüzeyin ~25 m altında olduğundan atlandı. Karar kuralı (düz boru/pompa/yüksek) kullanıcıdan.

## Ek: makine taban ölçüleri (23 Aralık)
`shared/data/footprint.js`: 14 üretim makinesi ve santralin en x boy ölçüsü (m), rockfactory/satisfactory-logistics `FactoryBuildings.json` `clearance` alanı (oyunun Docs verisinden türetilmiş). Durum estimated: oyunda ölçülmedi.

## Ek: altyapı maliyetleri (23 Aralık)
`shared/data/infra.js`: ray, durak, tren, sinyal, direk, asansör, ayırıcı ve temel yapım maliyeti ile durak/lokomotif gücü, kullanıcının Docs dosyasından (1.2.5.3). Üretim: `node tools/gamedata/build-infra.cjs`. `ratio`: bir kayıttaki 736 üretim makinesine 60 m yakınlıktaki parçaların makine başına ortalaması; başka plana uygulanınca `estimated`.
