# Yerel oturum: toplanabilir konumları (Somersloop, Mercer Sphere, Power Slug, Hard Drive)

Amaç: `shared/data/collectibles.js` dosyasını gerçek konumlarla doldurmak. Düğüm verisiyle aynı yol: oyunun `Persistent_Level.umap` dosyası FModel ile JSON'a çıkarılır, küçük bir betik yalnızca ilgili aktörleri süzer. Ham oyun dosyası repoya girmez.

## Yapılacak
1. FModel ile `Persistent_Level` (ve alt seviyeler) JSON'unu çıkar.
2. Aktör sınıf adlarını ara. Beklenen (DOĞRULANMADI, dosyada kontrol et): Power Slug mavi/sarı/mor `BP_Crystal_C` / `BP_Crystal_mk2_C` / `BP_Crystal_mk3_C`; Somersloop `BP_WAT1_C` ve benzerleri; Mercer Sphere için "Sphere" içeren sınıf; Hard Drive için `BP_DropPod_C` (Crash Site). Bulunan adları rapora yaz.
3. Her aktörün dünya konumunu (X, Y, Z, santimetre) al. Düğümlerle aynı sistem: `shared/data/nodes.js` içindeki bir düğümün koordinatıyla örnek karşılaştır.
4. Sayıları doğrula: oyun Somersloop 106, Mercer Sphere 298, Power Slug 1242 (596 mavi, 389 sarı, 257 mor), Hard Drive 118 olmalı (wiki / topluluk sayıları, 1.0 öncesi sürümlere göre farklı olabilir). Tutmuyorsa nedenini yaz, tahminle doldurma.
5. Çıktı biçimi:
   `items: [["sloop", x, y, z], ["mercer", ...], ["slug_blue", ...], ["slug_yellow", ...], ["slug_purple", ...], ["harddrive", ...]]`
   `meta: {source: "<nasıl çıkarıldı, sürüm>", status: "estimated"}`
6. Konum verisi oyun dosyasından türetilmiş olgu verisidir; dosyaya ham JSON değil yalnızca bu dizi girer.

Sonra bulut oturumuna dosyayı ver. Harita filtreleri veri gelince kendiliğinden dolar (kod hazır).
