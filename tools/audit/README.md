# Veri denetimi (wiki ile karşılaştırma)
Sıra: `bash fetch-wiki.sh` (wiki.json üretir) → `node cmp2.cjs` (uygulama verisini app.json'a döker) → `python3 c2.py` (farkları yazar).
`t2.cjs` yerel sunucuda Oto-Pilot ve Kokpit'i açıp JS hatası var mı bakar (playwright gerekir).
Gereksinim: python3 + beautifulsoup4 + lxml, node, playwright.
Sonuçlar (rec.json, wiki.json, app.json, res.json) repoya konmaz.

# Plan denetimi (motoru kullanmadan)
`NODE_PATH=$(npm root -g) node plan-dok.cjs <cikti.json> [ek]` gömülü planı gerçek sayfada kurup döker; `python3 -I plan-denet.py <cikti.json> [en-US.json]` her tarifi, dengeyi, gücü ve giriş/çıkış sınırını ham oyun dosyasından yeniden hesaplar. Beklenen çıktı: `hata []`.
