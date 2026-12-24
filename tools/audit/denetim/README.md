# Denetim betikleri

Sayfanın yazdığı sayıları ham oyun dosyasına karşı yeniden hesaplayan betikler. Site bunları kullanmaz.

Kurulum: `cp -r tools/audit/denetim/. <iş klasörü>/ && sed -i "s#@DENET@#<iş klasörü>#g" <iş klasörü>/*.{cjs,py,sh} <iş klasörü>/sn/*`. Ham oyun dosyası `veri-ham/` altında olmalıdır; repoda yoktur. Save isteyen senaryolar `veri-ham/oyun/kayit.sav` dosyasını okur.

- `bash hepsi.sh`: iki sayfanın bütün denetimleri (30 saniye). Ardından `insaat_denet.py [ana|ek]`, `sira_denet.py`, `node kesik.cjs`.
- `node sayfa.cjs simdi`: sayfadaki bina sayısı.
- `node ana_ver.cjs ./ana_ver.json`, sonra `node benzet.cjs ./ana_ver.json 10 [duzbol|depodolu]`: 10 saatlik zaman benzetimi.
- `node ektier.cjs <eski ek-plan.js> <yeni ek-plan.js>`: ek planda hangi eşya hangi Tier'da gelir, hangisi gecikir. Ek planı yeniden gömmeden önce bak.
- `bash sn/hepsi6.sh`, sonra `bash sn/ozet.sh <ad ...>`: 60 ayar, save ve yapay harita senaryosu.
- `bash par.sh <test adları>`: birim testleri paralel. `bash ship.sh "mesaj"`: commit, dev dalı ve `main`. `bash canli.sh`: canlı site yerelle aynı mı.
