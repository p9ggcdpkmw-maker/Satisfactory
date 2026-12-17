# satisfactorytools.com verisiyle karşılaştırma (oyun 1.2.5.0, build 26281294)

Ham dosyalar `veri-ham/satisfactorytools/` altında (gitignore'da, repoya girmez): `ver.json` (eşya/tarif/bina/şema), `nodes.json`, `coll.json`, `map.json`, `photo.json`, `help-index.json`. Kaynak: `api.new.satisfactorytools.com/data/...`. Bizim `gamedata.js` iddiası 1.2.5.3 (Docs.json türevi), site 1.2.5.0: sürüm farkı var.

| Karşılaştırma | Sonuç |
|---|---|
| Makine tarifleri (süre, girdi, çıktı, makine, alt bayrağı) | 276 ortak tariften 272 birebir aynı |
| Fark: 4 tarif | `Alternate_Coal_1`, `Alternate_Coal_2`, `Alternate_EnrichedCoal`, `Alternate_PolyesterFabric`: oranlar aynı; yalnız **alternatif bayrağı** farklı (bizde `alt=1`, sitede `false`). Hangisi doğru, oyun dosyasıyla bakılmalı |
| Yalnız bizde | 15 FICSMAS tarifi (site `ficsmas:false` verisi) |
| Yalnız sitede | yok |
| Makine güç, üs, Somersloop yuvası (27 makine) | hepsi uyuşuyor |
| Kaynak düğümleri (608 konum) | konum ve saflık 608/608 aynı |
| Harita sınırları | birebir aynı (x -324698..425301, y ±375000) |
| Toplanabilir sayıları | 106 / 298 / 596 / 389 / 257 / 118 |

**Sitede de yok:** Space Elevator aşama maliyetleri, Depot hız/kapasite. Bu yüzden oyun dosyası yine gerekli.
**Not:** İki kaynak aynı oyun çıkarımından geldiği için "bağımsız doğrulama" değildir; oyun içi ölçümün yerini tutmaz.
