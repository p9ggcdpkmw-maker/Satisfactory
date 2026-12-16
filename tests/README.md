# Testler

`npm test` (Node 22, bağımlılık yok). Eski motorlara dokunulmaz: kaynak dosyalar `vm` içinde olduğu gibi çalıştırılır.

- `characterization.test.js`: eski motor çıktısı altın kayıtla aynı mı (doğruluk iddiası **yok**).
- `data-invariants.test.js`: ortak veri ve sabitler.
- `known-bugs.test.js`: `docs/faz0/BILINEN-HATALAR.md` kayıtları. `todo` testler beklenen sonucu taşır, kullanıcı onayına kadar bekler.
- `golden/`: eski motor çıktıları (`verified: false`). Yalnızca elle `npm run golden:record` ile değişir; değişirse farkı açıkla.
- `npm run compare:old`: iki eski motoru karşılaştırır, `docs/faz0/ESKI-MOTOR-FARKLARI.md` yazar.
- Sınır: Kokpit hesabı çizimle iç içe olduğundan değerler ekrandaki yuvarlı değerlerdir.
