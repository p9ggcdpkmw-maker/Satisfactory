# Oyun verisi kaynakları

| Dosya | İçerik | Kaynak | Durum |
|---|---|---|---|
| `gamedata.js` (`SFData`) | eşya, makine, tarif, jeneratör yakıtı, şematik | `rockfactory/satisfactory-logistics` (MIT) `src/recipes/*.json`, oyunun `Docs.json` dosyasından üretilmiş (v0.15.1, 2026-06-09) | `estimated` |
| `nodes.js` (`SFNodes`) | 626 kaynak düğümü/çökeltisi/fracking/geyser, koordinat cm | aynı repo `WorldResourceNodes.json` (oyunun `Persistent_Level.umap` dosyasından) | `estimated`, 1.2.5.3 için doğrulanmadı |

Çapraz denetim (tek tek doğrulama değildir): kullanıcının kendi `Docs.json` dosyasından çıkan rapor (`docs/faz1/DOCS-JSON-RAPOR.md`) ile 291 makine tarifi, 109 alternatif şematik, 42 milestone, Miner Mk.1/2/3, jeneratör MW ve yakıt oranları, güç üsleri, bant/boru hızları uyuşuyor (`tests/gamedata.test.js`). Kullanıcının save dosyasındaki 626'ya yakın düğüm sayıları ve 118 fracking uydusu raporla tutarlı.

Yeniden üretim: `tools/gamedata/fetch-sources.sh && node tools/gamedata/build-data.cjs`. Ham oyun dosyası repoya girmez.
Eski motorlarla fark: `node tools/gamedata/compare-shared.cjs --list`.
Lisans notu: türev sayılar (oranlar, güç) olgu verisidir; rockfactory MIT telifi ve wiki (CC BY-SA) atfı README'de.
