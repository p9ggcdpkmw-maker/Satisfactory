# Satisfactory Fabrika Planlayıcı

Canlı site: https://p9ggcdpkmw-maker.github.io/Satisfactory/ (GitHub Pages, `main`)

Üç çalışma alanı tek sitede:
- **Yeni Planlayıcı (çekirdek)** (`planner/`): oyun sonu eşyası ve hız seç, tarif seçimini doğrusal programla yapar, nedenini yazar; makine sayısı (%100), güç, hammadde, modüller, harita (düğümler ve ızgara), taşıma önerisi, sıralı kurulum yol haritası. Her karar değiştirilebilir (tarif kilidi, yasak, "bende var", modül reddi/taşıma).
- **Akıllı Oto-Pilot** (`autopilot/`) ve **Endüstriyel Kokpit** (`cockpit/`): eski motorlar; sitede görünmez, yalnız karşılaştırma testleri için tutulur.

## Doğruluk
- Her sayı kaynak ve durumla gelir (`calculated`, `estimated`). **Hiçbiri "doğrulandı" değildir**: oyun içi ölçümle doğrulanmadı.
- Veri: oyunun `Docs.json` dosyasından türetilmiş MIT lisanslı bir veri seti, kullanıcının kendi `Docs.json` raporuyla sayı düzeyinde çapraz denetlendi. Ayrıntı ve sınırlar: `shared/data/KAYNAKLAR.md`.
- Biyom adları hücre düzeyinde yaklaşık, taşıma araç süreleri tahmin.

## Komutlar
```bash
npm test            # Node testleri (çekirdek, veri, eski motor karakterizasyonu)
npm run test:ui     # tarayıcı testi (playwright gerekir)
npm run data:build  # veriyi yeniden üret (önce tools/gamedata/fetch-sources.sh)
```

## Yapı
`shared/data/` veri (üretilmiş), `shared/core/` arayüzsüz çekirdek (LP, planlayıcı, harita, modül, taşıma, yol haritası, özgürlük), `planner/` arayüz, `tools/` denetim ve veri betikleri, `docs/` tasarım ve raporlar. Devir: `HANDOFF.md`, plan: `YOL-HARITASI.md`.

## Atıf
- Oyun: Satisfactory, Coffee Stain Studios. Bu proje resmî değildir.
- Veri türevi: [rockfactory/satisfactory-logistics](https://github.com/rockfactory/satisfactory-logistics) (MIT, © Leonardo Ascione).
- Yığın boyutları, araç değerleri, biyom ızgarası: [satisfactory.wiki.gg](https://satisfactory.wiki.gg) (CC BY-SA 4.0).
- Harita ve lejant ikonları (`assets/ikon/`): [satisfactory.wiki.gg](https://satisfactory.wiki.gg) dosya sayfalarından (CC BY-SA 4.0); oyun sanatı Coffee Stain Studios'a aittir, resmî oyun görselleridir, ticari kullanım değildir.
- Makine görselleri (`assets/ikon/makine/`, 23 adet, 96 px'e küçültüldü): [satisfactory.wiki.gg](https://satisfactory.wiki.gg) dosya sayfalarından (CC BY-SA 4.0); oyun sanatı Coffee Stain Studios'a aittir, resmî değil, hayran içeriği.
- Oyun içi harita katmanı (`assets/harita-oyun.jpg`, varsayılan): kullanıcının FModel ile kendi oyun dosyalarından çıkardığı harita dokusu, 2000 px, mevcut harita sınırına hizalı (su noktalarıyla kaba doğrulama, ölçülü değil); oyun sanatı Coffee Stain Studios'a aittir, bu proje resmî değil (hayran içeriği).
- Uydu harita katmanı (`assets/harita-uydu.jpg`): oyundan alınmış görsel (kullanıcı sağladı), biyom haritasına hizalandı; oyun sanatı Coffee Stain Studios'a aittir. Sade katman: satisfactory.wiki.gg `Map.jpg` (CC BY-SA 4.0).
