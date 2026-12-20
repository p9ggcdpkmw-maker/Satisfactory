# FModel çıktıları (oyun 1.2.5.3)

Kullanıcı bu dosyaları kendi oyun kurulumundan FModel ile `Persistent_Level.umap` üzerinden çıkardı ve repoya eklenmesine açıkça izin verdi (20 Aralık 2026). İçerik: nesne adları, dünya koordinatları (cm), yükseklikler, GUID'ler. Kişisel veri yok. Oyun sanatı/dokusu değil. Oyun verisi Coffee Stain Studios'a aittir, bu proje resmî değil (hayran içeriği).

| Dosya | İçerik | Kullanım |
|---|---|---|
| `water_geometry.json` | 655 su nesnesi (merkez, ölçek, okyanus spline noktaları) | `tools/data/build-water-z.cjs` -> `shared/data/water-z.js` |
| `water_heights.json` | 902 su ile ilgili bileşen (yüzey z, bazıları göreli) | önceki, daha ham sürüm; `water_geometry.json` yeterli |
| `satisfactory_map_data.json` | Mercer, Somersloop, kapsül, gayzer, fracking, su, slug, kaynak düğümü konumları | karşılaştırma/doğrulama kaynağı |
| `drop_pods_guid.json` | 118 Hard Drive kapsülü, `mDropPodGuid` | `tools/data/add-droppod-guids.cjs` -> `shared/data/collectibles.js` |
| `map_extras.json` | 49 ambiyans hacmi (biyom sınırı DEĞİL), dünya sınırı, kaynak saflık özeti | yalnız bilgi |

Not: `drop_pods_guid.json` içindeki `location` göreli (kök bileşene), kullanma; konum `collectibles.js`'ten.
