# HANDOFF (yeni sohbet buradan devam eder)

Son güncelleme: 20 Aralık 2026. Bu dosyada TEK güncel yapılacak listesi vardır: aşağıdaki "YAPILACAKLAR". Altındaki bölümler yalnız REFERANS (bitmiş işlerin bilgisi); orada yapılacak listesi YOKTUR.

## Oturum başlangıcı ve kurallar
- CLAUDE.md adımları: caveman + ponytail kontrol/etkinleştir, bu dosya + `YOL-HARITASI.md` oku. Kullanıcı Türkçe konuşur, kısa ve dürüst yanıt ister. "devam" yazılırsa aynı adımlar, sonra kaldığın yerden.
- **KOD YAZMA: kullanıcı "başla" demeden hiçbir kod yazılmaz** (yalnız konuşma ve HANDOFF notu). "başla" denince aşağıdaki Faz 1'den, sırayla, her adım küçük commit.
- **Kalıcı izin:** testler (`npm test`; `NODE_PATH=$(npm root -g) npm run test:ui` ~3-4 dk, arka planda) geçince sormadan push: `git add -A -- shared planner tests HANDOFF.md && git commit -s -m "..."`, `git push origin claude/keen-curie-i51rb3`, sonra `git fetch -q origin main && git merge-base --is-ancestor origin/main HEAD && git push origin claude/keen-curie-i51rb3:main`. PR YOK. Commit sonu: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ve `Claude-Session: <oturum linki>`.
- **Değişmez kurallar:** ham oyun dosyaları (`veri-ham/`, `.sav`, `en-US.json`, `tr.json`) repoya girmez; kişisel veri yok (repo public); eski motorlar (Oto-Pilot, Kokpit) ve üç eski HTML sekmesi kullanıcı "yüzde yüz doğru" demeden SİLİNMEZ; oyunda ölçülmeyen sayıya "verified/doğrulandı" yazma (etiket: estimated/calculated/manual/unknown), sayı uydurma; geri alınamaz adımdan önce sor; oyun görseli yalnız satisfactory.wiki.gg'den (CC BY-SA, oyun sanatı Coffee Stain Studios, hayran içeriği notu), .pak'tan çıkarılan görsel repoya girmez.
- Yapıldı (son durum): Fabrika Zinciri sekmesi (`shared/core/chain.js`, `guide.rawTier`, `vChain`, test `tests/core-chain.test.js`); eski coğrafi `sites.layout` ve Rehber/Fabrika Paneli yerinde duruyor.

## YAPILACAKLAR (tek güncel liste, sırayla; kullanıcı onaylı kararlar dahil)
Sıra bağımlılığa göredir: önce motor (arayüzsüz), sonra save/konum verisi, sonra arayüz, en son sadeleştirme. Her adım: `npm test` (+ ilgili UI testi), HANDOFF güncelle, dev+main push.

### FAZ 1: Motor
1. **Hedef modeli.** [KISMEN YAPILDI 20 Aralık: `endgame.sizing` Depot doldurma payı kaldırıldı, satırlarda `depotCap` + `needsStorage` ("ayrıca depolama gerekmez"); `sizing({overrides:{eşya:{qty,min}}})` eşya başına adet+süre ayarı (hız=adet/süre; makine sayısı LP'den hıza göre zaten geriye hesaplanır). İKİ AYRI STOK YAPILDI 20 Aralık: `chain.sends[].to[]` her akışa `transport` (araç) + `buffer` {items = 48 slot x stack (estimated), minutes} ekler, Fabrika Zinciri "Gönderilen / depolanan" satırında "Depot'a X/dk" ayrı. KALAN: ayarın arayüze bağlanması (Faz 3, madde 9).] Her hedef eşya: TOPLAM ADET + SÜRE (kullanıcı ayarı); hız = adet/süre; makine sayısı hıza göre zincirde geriye hesaplanır (süre kısalınca makine/güç katlanır). "Depot +1000 doldur" payı KALDIR (`endgame.sizing` totalMode şimdi toplam ÷ (15 aşama x 340 dk) + 2,94/dk Depot payı ekliyor; kullanıcı istemiyor). "Oyun boyunca eşit yay" YANLIŞ (erken lazım olan geç gelir); Tier bazlı "ne zaman lazım" seçenek olarak kalır. Depot kapasitesi = eşya başı 5 stack x stack boyutu (`shared/data/stacks.js`); toplam ihtiyaç bunu aşmıyorsa "ayrıca depolama gerekmez". Liste yalnız Milestone + Asansör + kullanıcının işaretlediği inşaat ihtiyaçları. Asansör fazları `shared/data/space-elevator.js`. Hızlı kıyas (hesaplanmış, standart tarif): 200 Ballistic Warp Drive 100 sa 52 makine/0,1 GW; 10 sa 111/2,6 GW; 3,3 sa 273/8,9 GW; 1 sa 854/30 GW; 10 dk 5004/183 GW; 12 Asansör parçası 1/dk: 915 makine/20,8 GW.
   - **İki ayrı stok:** Depot'tan banda/makineye ÇEKİLEMEZ (kullanıcı teyit etti); Depot yalnız oyuncu stoğu (Milestone, Asansör, inşaat). Fabrikalar tren/kamyon/bant ile beslenir, her fabrikanın girişinde kendi tampon sandığı (48 slot). Depot'a giden miktar için ayrı üretim kapasitesi ayrılır, üst makinenin girdisinden ÇEKİLMEZ. Planda her eşya için iki satır: "Depot'a X/dk" ve "B fabrikasına Y/dk, araç, tampon sandık". Kurulum: alt fabrikalar önce kurulur, üst fabrikanın sandığına birikir; her alt hat üstünün tükettiğinden >= hızla üretir.
   - UYARI: kullanıcının başka yapay zekâdan yapıştırdığı "ideal /dk" tablosu TUTARSIZ (Copper Powder 300/gerçek 700, Wire 3900/5320, Rotor 50/70 eksik; Superposition Oscillator 10/4, Concrete 1050/535 fazla); KULLANMA, hızları zincir hesabından üret. AI Expansion Server tarifi 1 Superposition Oscillator ister.
2. **Tarif seçimi zincire bağlı.** [YAPILDI 20 Aralık: (b) save'deki açık alternatif listesi artık `allOpen` Tier 9 varsayımını ezer (`freedom.js`); (c) `ops.suggestUnlocks` zaten vardı. (d) `ops.altCompare` + Plan sekmesinde "alternatifsiz karşılaştır" düğmesi; (e) `chain.js`: hacim artıran tarif (çıktı hızı > girdi hızı) tüketicilerinin EN ERKEN fabrikasına konur (geri akış yok); (f) `state.forbid` motoru zaten çalışıyor, "her kutuda + Ayarlar'da aynı liste" arayüzü Faz 3 madde 9'a kaldı. (a) MOTOR YAPILDI 20 Aralık: LP'ye DOKUNULMADI; `ops.placeAware(state,{topK,maxSteps,minDrop,maxMach})` plandaki alternatifleri tek tek yasaklayıp yeniden çözer, fabrikalar arası toplam akış >=%10 düşüyor ve makine artışı <=%10 ise en iyisini `forbid` önerisine ekler (state değişmez). Ölçüm (20 Heavy Frame + 30 Reinforced Steel Plate + 10 Computer, allOpen): fabrikalar arası akış 4458 -> 2199/dk, makine 275 -> 261 (Pure Iron Ingot yasaklanınca), ~15 sn (her aday tam `freedom.compute`). Kök neden: Coated Iron Plate gibi petrol girdili alternatif demir ürünlerini petrol fabrikasına iter. ARAYÜZ YAPILDI: Plan sekmesinde "yerleşime göre sadeleştir" düğmesi (sonuç + "uygula" onayı, `state.forbid`'e yazar), UI testi var. KALAN (a): hız (plan düzeyinde `run`).] (a) Fabrika sırası önce; tarif o aşamada elde olan hammaddeyle yapılabiliyorsa seçilir (Coke Steel Ingot petrol fabrikasına demir taşımaz; bilinen sorun: bugün 117 makinelik petrol fabrikası şişiyor). (b) Save varsa otomatik "save'deki açık alternatifler" modu (Tier 9 varsayımı kapanır; bugün freedom.js `unlockedAlt: st.allOpen ? null : ...`); save yoksa Tier 9 varsayımı aynen. (c) Kilitli ama işe yarar alternatifler ayrı liste: "Bu Hard Drive alternatifini aç: -N makine, -%X demir". (d) Alternatif/standart karşılaştırma sütunu ("alternatifsiz N makine"). Ölçüm (12 Asansör parçası 1/dk): standart 915 makine/20,8 GW; serbest (%10 eşik) 412/17,4 GW; vidasız 515/19,2 GW. (e) **Hacim artıran tarifler** (çıktı hızı/girdi hızı > 1: Vida, Tel) TÜKETİCİNİN fabrikasına konur, fabrikalar arası daha sıkı girdi (demir çubuk) taşınır; bugün `chain.js` satırı hammadde atalarının en geç ailesine koyuyor (vida demir fabrikasında üretilip uzağa taşınır = kötü). (f) **"Bu eşyayı üretme" (`forbid`)** her kutuda ve Ayarlar'da aynı liste, varsayılan boş; sistem otomatik yasaklamaz, yalnız öneri yazar. Her eşya mutlaka bir yere depolanır (Depot ya da sandık).
3. **Canlı yeniden hesap.** [MOTOR YAPILDI 20 Aralık: `ops.rescale(state, cur, {eşya: yeniHız})` tarif setini sabitler (plandaki tarifler dışı `forbid`), yeniden çözer, `diff` (makine türü ±, MW, hammadde) + `affected` döner. KALAN: arayüz (Faz 3 madde 9), "kurdum" işaretli fabrikada yalnız eklenecekler, "Tarifleri yeniden seç" düğmesi. Not: yeniden çözüm LP'dir, "akışları çarp" değil; hedef karışımı değişince doğru sonuç için gerekli.] Kurulu planda bir eşyanın hızı değişince (Warp Drive 1 -> 1,15/dk) tüm zincir anında ölçeklenir: TARİFLER SABİT (yalnız "Tarifleri yeniden seç" düğmesi değiştirir), LP çözülmeden akışlar çarpılır, makine sayısı yuvarlanır. Fark gösterimi: "+3 Constructor, +1 Manufacturer, +0,4 GW, +8 madenci"; "kurdum" işaretli fabrikalarda yalnız eklenecekler; paylaşılan eşya değişince "X ve Y'yi de etkiler" notu.
4. **Somersloop + makine hızı.** [MOTOR YAPILDI 20 Aralık: `ops.sloopAuto(state, bütçe, {fixed, run, maxSteps, topK})` sistem seçimi: ucuz tahminle ilk topK aday, her biri tam LP ile çözülür, kazanç (göreli makine + hammadde azalması) / takılan sloop, açgözlü; kullanıcı `fixed` dokunulmaz ve bütçeden düşer; adımlarda ΔMW. `planner/app.js` `sloopIter` bunu kullanıyor (maxSteps 6; Sink puanı artık kullanılmıyor, `endgame.sloopPick` yalnız eski testte duruyor). Maks. makine hızı: mevcut `state.clock` (global) zaten var. KALAN: satır başına otomatik/takma/tak arayüzü (Faz 3 madde 9, `state.sloops` zaten tarif id kabul ediyor), "maksimum hız %100/150/200/250" seçici + Power Shard satırı, bütçe save'den (envanter+Depot; save yoksa 0, şimdi qSloop elle), net güç etkisi oyunda ölçülmedi (estimated), hız: her adım ~3 LP (~1 sn/LP), büyük planda yavaş olabilir, ölçülmedi.] Karar A: hedef sabit, Somersloop'lu makinenin çıktısı 2x olduğundan aynı hedef için girdi/makine yarıya iner, etki alt zincire yayılır. Yuvalar (veri): Constructor 1, Assembler 2, Manufacturer 4, Refinery 2, Blender 4, Particle Accelerator 4, Quantum Encoder 4, Converter 2; tam dolu = çıktı 2x, girdi aynı, güç 4x (üs 2). Seçimi SİSTEM yapar, Sink puanı KULLANILMAZ (`endgame.sloopPick` değişir): aday satıra sloop takıp planı yeniden hesapla, kazanç = azalan makine + hammadde, maliyet = ek güç; açgözlü, bütçe bitene dek; zincirde aşağı da yayılır (Warp Drive'ın değerli girdilerine de). Kullanıcı özgür: satır başına otomatik / takma / tak (1..max yuva), sistem kalan bütçeyi revize eder. Bütçe = save'deki Somersloop (envanter+Depot), save yoksa 0. Net güç etkisi kodlarken ölçülür. Ek ayar: maksimum makine hızı %100/150/200/250 (Power Shard; 2/dk Warp Drive: %100 522 makine 18,1 GW, %200 273 makine 21,9 GW 102 shard, %250 219/23 GW/153 shard).
5. **Enerji tek şebeke.** [MOTOR YAPILDI 20 Aralık: `chain.build(plan,{fuel, noSloopMW})` -> `grid {consumptionMW, plants:[{factory, gen, count, fuel, rate, water}], sloopExtraMW}`; santral yakıtın ham madde/üretici fabrikasına konur. `planner/app.js` `fuel: cur.fuel` geçiriyor. KALAN: arayüz (santral fabrika kutusunda, "Gelen"de güç hattı, Enerji bölümünde Somersloop "+X MW, +Y santral" satırı: `noSloopMW` app'ten henüz verilmiyor), Tier takvimi (guide.power var) kutuya bağlanması, santral sayısı Somersloop'suz/sloop'lu karşılaştırması.] Oyunda tek ortak şebeke var (her fabrika kendi enerjisini yapmaz). Santraller yakıtın bulunduğu fabrika kutusunda, güç hattı "Gelen"de; Tier takvimi (A'da başlangıç biyokütle, sonra kömür, petrol, nükleer); Somersloop güç artışı Enerji bölümünde ayrı satır ("+X MW, +Y santral").

### FAZ 2: Save ve konum verisi
6. **Save'den okuma:** [KISMEN YAPILDI 20 Aralık: `save.extract` çıkarıcıları (Miner/OilPump/FrackingSmasher/WaterPump) ve santralleri okur; `summarize` -> `extractors` (düğüme eşlenmiş, <= 30 m), `usedNodes`, `plants`, `installedMW` (gamedata ortalaması, Geothermal 200 MW ortalama = estimated; Integrated Biomass MW bilinmiyor); gerçek save'de 55 çıkarıcı hepsi eşlendi (su pompası düğümsüz). `World.setBlocked(usedNodes)` kurulu düğümleri `sites()` sayımından düşürür, app save yüklenince çağırıyor. "Mevcut fabrikalarımı hesaba katma" = zaten varsayılan: `state.have` boş, kurulu üretim plandan düşülmez; Rehber'de "Hepsini say / Hiçbirini sayma" ile eşya eşya değişir. DEVAM 20 Aralık: `save.clusters(buildings, yarıçapCm=30000)` üretim binalarını yakınlığa göre kümeler; haritada numaralı daire (renk = baskın makine türü, tooltip "Kurulu fabrika N: M makine (tür adet...)"), filtre "Kurulu fabrikalarım (save)" (`mapBld`); testler (gerçek save ile UI dahil). Görsel olarak ekran görüntüsüyle kontrol EDİLMEDİ, yarıçap 300 m varsayım. KALAN: makine türüne göre ikon (şimdi yalnız renk), çıkarıcı/santral katmanı, Frack satelliti eşlemesi, kurulu çıkarıcı düğümlerinin haritada kırmızı/yasak gösterimi.] çıkarıcıları (miner, oil/water extractor, frack) oku, en yakın `shared/data/nodes.js` düğümüne eşle (bugün `tools/save/extract-unlocks.cjs` okumuyor; parser bundle genişlet); santralleri oku (kurulu MW); binaları ana haritaya türüne göre renk/ikonla taşı (bugün yalnız "Fabrika Yerleşimi" sekmesinde turuncu nokta); yakın binaları kümele ("Fabrika 1: 42 makine"). **KARAR:** kurulu çıkarıcıların düğümleri YASAK (sistem başka düğüm önerir). **"Mevcut fabrikalarımı hesaba katma" seçeneği:** save'den Tier/açık tarif, Hard Drive, Sloop/Shard, envanter ve Depot KALIR; kurulu üretim yok sayılır, plan sıfırdan; kullanıcı yenisini eskiye dokunmadan kurar, yenisi çalışınca eskiyi yıkar (yıkma sırası). Kullanıcının save'inde tüm düğümler pure. Diğer oyun ayarları save'de yok (GameRules boş), Ayarlar'da elle.
7. **Tam konum:** [KISMEN YAPILDI 20 Aralık: `sites.nodeAlloc` gerçek düğüm listesi döndürür (`nodeList` [{i,x,y,z (cm),purity,clock}], saf>normal>bozuk, kurulu düğümler hariç); `chain.build({nodes})` madenci satırına `where`; Fabrika Zinciri kutusunda "nerede: saf (x, y m)" satırı; `m.water.farFromWater` (uzaklık > `opts.waterMaxKm`, varsayılan 2 km; su YÜKSEKLİĞİ veride yok, ölçüt şimdilik yalnız uzaklık, estimated). KALAN: yükseklik farkı ölçütü (su z verisi gerekir), pompa sayısı (Mk.2, 10-55 m), paketleme adımları (Packager/Unpackager makineleri plana), karma ham madde aynı noktada ayrı kutular, "saat/shard <=%250" düğüm başı, koordinatın oyun içi biçimi (cm -> m yalnız gösterimde yuvarlanıyor), (`waterMaxKm` ayarı artık Rehber'de "Suya en çok km" girişi, 20 Aralık), `sites.layout`'un gerçek düğüm dağıtımının zincir boyutlandırmasına (şimdi zincir saf düğüm %100 sayıyor) taşınması.] zincir kutularına "nerede kur": hangi düğüm(ler), koordinat (cm -> oyun içi), saflık. Zincir bugün düğüm sayısına bakmıyor (her ham maddeyi saf düğüm %100 sayar); eski `sites.layout`/`nodeAlloc` gerçek düğümleri doldurur (saf>normal>bozuk, düğüm başına 1 çıkarıcı, saat/shard <=%250, kalanı başka yerden): zincire taşı. Aynı noktada karma ham madde = ayrı kutular, aynı yer. **Su lojistiği:** zincirde su yok, paketleme yok. Birincil kriter YÜKSEKLİK FARKI (<=10 m düz boru; 10-55 m N x Mk.2 pompa; fazlası paketleme ya da fabrikayı suya yaklaştır; düğüm z verisi var), ikincil mesafe varsayılan 2 km (Ayarlar'dan değişir; "wiki'de sınır yok, kullanıcı tercihi"). Paketleme (Packager -> tren/kamyon -> Unpackager, boş konteyner geri) ekstra makine adımları PLANA girer; suya bağımlı tarif uzak sudaysa standart tarifle karşılaştır. Wiki: yatay boru ~1,3 m head lift ister, sınır dikey (makine ~10 m, Pump Mk.1 22/max 23 m, Mk.2 55/max 57 m); "uzun boru bug" yalnız topluluk anlatısı.
8. **Taşıma:** [KISMEN YAPILDI 20 Aralık: `logistics.split` karma bölme (tam dolu n bant + kalan için araç/adet, estimated); `chain.build` her `links[]` öğesine `transport {distanceM, pick, options (araç+adet), why, split, railM (yatay x1,25, tahmin), status}` ekler (fabrika konumu = madenci düğümlerinin ortalaması; konumsuz fabrika bağlı fabrikaların ortalaması; konum yoksa null); Fabrika Zinciri sekmesinde "Taşıma" açılır listesi. Test: core-chain. KAMYON KONTROLÜ (20 Aralık): hesap kendi içinde tutarlı (2 kamyon x ~3760/dk); wiki: istasyonda yalnız 8 sn yanaşma, toplu yükleme, hız besleyen bantlarla sınırlı (eski "120 stack/dk" yazısı güncel değil), yani 30 sn yükleme kabulümüz temkinli. Eklendi: kamyon/tren seçeneğine `feedLines` (en az N bant istasyona girer), detail'de yazar; yanaşma süresi/gerçek ortalama hız ölçülmedi. KALAN: vagon kapasitesi (32 slot x stack, platform 48, ~27,08 sn yanaşma) logistics.VEH'e işlenmedi (VEH treni 4 vagon x 32 slot varsayıyor), eşya başına ayrı tren çizelgesi/durak filtresi metni, çok bacaklı rota (bant->istasyon->tren->kamyon...), fabrika içi bölme metni ("2000/dk: 2 banta böl, her bant 5 makine"), artan Depot'a "fabrikada depolanır (sandık + Uploader)" metni, harita çizgileri, ortak ray rotası sinyal notu.] `logistics.recommend({item,rate,distanceM})` ile `chain.js` `links` (from,to,item,rate) için araç + ADET: bant Mk.6 1200/dk, kamyon, tren, drone; karma bölme seçeneği (3 bant + 1 tren). Ölçüm (estimated): 5600/dk Vida 4 km: 5 bant/2 kamyon/1 tren/7 drone (kamyon iyimser görünüyor, kontrol et). Kapasite wiki verisiyle: vagon 32 slot x stack (vida 500 -> 16000), platform 48 slot, ~27,08 sn yanaşma, vagonda eşya+sıvı karışmaz, tek vagonda çok katı tür açık yazmıyor (doğrulanmadı). **KARAR:** tek ana hat DEĞİL; AKIŞ/EŞYA BAŞINA AYRI TREN (kendi çizelgesi, durakta eşya filtresi), raylar çakışan rotada ORTAK (sinyal notu). Çok bacaklı rota: bant -> istasyon -> tren -> istasyon -> kamyon -> depo -> bant -> makineler; fabrika içi bant haritada değil, kutuda. Arazi verisi YOK: rota düz çizgi, ray uzunluğu yatay mesafe x ~1,2-1,3 tahmin. Bölme metni: "trenden 2000/dk gelir: 2 banta böl, her bant 5 makineyi besler"; artan Depot'a: "180/dk fabrikada depolanır (sandık + Uploader)".

### FAZ 3: Arayüz
9. **Adım kutusu satır içi ayarlar + oklar:** [YAPILDI 20 Aralık, sınırlarla: Fabrika Zinciri adım satırında "ayarlar" (`stepCtl`): hedef hız (+/-, giriş), tarif seçici (kilitliler "Hard Drive gerekir"), tarif başına makine hızı (`state.clocks` -> `planner.plan({clocks})`, global saat yerine geçer), Somersloop (otomatik / takma / tak 1..yuva; kullanıcı seçimi `state.sloopUser`, `sloopAuto` bunlara dokunmaz; yanında çıktı/güç çarpanı notu), "Bu tarifi üretme". `change()` her değişiklikte yeniden hesaplar, #warn'da "makine A → B, güç ±MW, hammadde ±%" + etkilenen adım sayısı yazar ve o adımları vurgular (`li.chg`). Kutu altı "Toplam / girdi / çıkış" satırı. Ayarlar (kaynak) sekmesinde "Üretilmeyen tarifler" listesi (kaldır). SINIRLAR: "Depot payı" satırı YAPILMADI (Depot doldurma payı kullanıcı isteğiyle kaldırıldı; çıkışlar "Gönderilen / depolanan"da yazıyor, düzenlenemez); çıkış oklarının düzenlenmesi (şu kadarı X'e, şu kadarı Depot'a) YAPILMADI; "Bu eşyayı üretme" tarif bazlı (eşya bazlı değil); Somersloop öneri etkisi yalnız çarpan notu, MW değil; etki satırındaki hammadde % tüm katı+sıvı ağırlıklı `rawCost`.]
10. **Makine görselleri:** [KISMEN YAPILDI 20 Aralık: 23 makine (üretim, çıkarıcı, santral) wiki.gg'den indirildi, 96 px, `assets/ikon/makine/<makineKimliği>.png`; atıf README + KAYNAKLAR.md; Fabrika Zinciri adım ve madenci satırında 24 px ikon (`mimg`, dosya yoksa gizlenir); test: dosyalar var. Eksik makine yok. KALAN: görsellerin gözle kontrolü (yalnız Constructor ve Miner Mk.2 bakıldı), kutuların soldan sağa [Madenci]->[Makine xN]->...->[Depot] düzeni (şu an liste), Fabrika Paneli/Rehber/harita yan kutularında ikon, Dimensional Depot ikonu (makine tablosunda yok), ikon boyutu sayfa görüntüsünde elle kontrol edilmedi.]  `assets/ikon/` zaten 19 harita ikonu içeriyor. Eksik ~30 makine (Miner Mk.1/2/3, Oil/Water Extractor, Resource Well Pressurizer, Smelter, Foundry, Constructor, Assembler, Manufacturer, Refinery, Blender, Packager, Particle Accelerator, Converter, Quantum Encoder, Biomass Burner, Coal/Fuel/Nuclear generator, Dimensional Depot): `https://satisfactory.wiki.gg/images/<Ad>.png` (Constructor.png denendi: 512x512, 162 KB), 96 px'e küçült, atıf (KAYNAKLAR.md + README). Kutular soldan sağa: [Madenci] -> [Makine xN] -> ... -> [Depot], ikon + adet + tarif + hız + akış hızı.
11. **Harita:** [KISMEN YAPILDI 20 Aralık: tam ekran düğmesi + Esc (`.mapgrid.full`), filtreler "yalnız saf" ve "yalnız kullanılmayan", save'deki kurulu çıkarıcı düğümleri kırmızı halkayla işaretli (`World.isBlocked`), imleç koordinatı (`#mapXY`, m, ham x/y), UI testleri. Görsel olarak (ekran görüntüsüyle) kontrol EDİLMEDİ. KALAN: tam genişlik harita + katman düğmelerinin haritanın ÜST şeridine taşınması, hammadde filtresi şimdiki lejanttan ayrı, düğüm ayrıntısı, çift tık zoom, fabrika pinleri (harf+ikon), araca göre renkli bağlantı çizgileri + tıklayınca açıklama, numaralı rota, "kuruldu" işareti, mesafe cetveli zaten var (yatay/yükseklik), su yakınlığı katmanı, PNG dışa aktarım.]  tam ekran (Esc çıkış), tekerlek zoom + sürükleme + çift tık, katman düğmeleri haritanın ÜST şeridinde, harita tam genişlik; düğüm filtresi (hammadde, yalnız saf, yalnız kullanılmayan), düğüm ayrıntısı, kurulu çıkarıcılar farklı renk / yasaklar kırmızı; fabrika pinleri (harf+ikon), araca göre renkli bağlantı çizgileri (tıkla: "Demir cevheri 596/dk: tren, 2 hat, 4,2 km"), numaralı rota, "kuruldu" işareti, mesafe cetveli, su yakınlığı katmanı, imleç koordinatı, PNG dışa aktarım.
12. **Kurulum yardımcıları:** [KISMEN YAPILDI 20 Aralık: Fabrika Zinciri'nde fabrika başına "kurdum" işareti (`state.facDone`, anahtar fabrika adı, kalıcı) + ilerleme çubuğu (fabrika ve makine sayısı); `chain.build` fabrikaya `materials` (makine+madenci yapım malzemesi, bant/boru/direk/santral HARİÇ); kutuda açılır malzeme listesi, save varsa envanter+Depot karşılaştırması (var/eksik). Testler var. DEVAM 20 Aralık: "Save'den kurdum işaretle" düğmesi (save'deki makineler adımları karşılıyorsa), kurulum sırası listesi, "Bugün ne kuruyorum" kutusu (sıradaki fabrika + eksik malzeme), yıkma sırası (save tabanlı), darboğaz uyarısı (`chain.warnings` tür `cok-hat`: hat hızı en iyi banttan büyük), "neden bu yer" (`f.why`), yazdır düğmesi (@media print). Testler var. KALAN: bant/boru adedi hesabı (Taşıma listesinde kademe/hat var, parça adedi yok), plan A/B için yeni ekran yok (İşletme sekmesindeki senaryo kıyası kullanılır, ayrıca bakılmadı), telefon çıktısı yalnız yazdır; fabrika adı plan değişince değişirse işaret kaybolur.]  "kurdum" işareti + ilerleme çubuğu (save tekrar yüklenince otomatik), fabrika başına malzeme listesi + envanter karşılaştırması, bant/boru hesabı, fabrika içi kurulum sırası, yıkma sırası, darboğaz uyarısı, plan karşılaştırma A/B, "bugün ne kuruyorum", "neden bu yer", yazdırılabilir/telefon çıktısı.
13. **Sadeleştirme (en son):** [KISMEN YAPILDI 20 Aralık: sol gezinme 4 ana sekme (Plan = Fabrika Zinciri `zincir`, Harita, Malzemeler = Kurulum Rehberi `rehber`, Ayarlar = `kaynak`) + "⋯ Gelişmiş" menüsü (`details.advnav`, diğer 14 sekme, hiçbiri silinmedi; açılış sekmesi gelişmişse otomatik açık). UI testi `go(tab)` yardımcısıyla menüyü açar. Ekran görüntüsüyle kontrol edildi (1280 px). KALAN: tek ekran akışı (üstte tek satır [hedef][hız][Save yükle][Planı çıkar]), sağ panel ayarlarının "Gelişmiş ayarlar"a taşınması, varsayılan kısa metin/ayrıntı tıklayınca, notların tek "Nasıl okunur?" kutusunda toplanması, uyarıların kırmızı/sarı/gri sınıflaması, belirgin "Yeni plan" düğmesi, açılış sekmesi (şimdi Ana Panel, gelişmiş menüde), "Malzemeler" adlı gerçek bir malzeme sekmesi (şimdi Kurulum Rehberi).]  tek ekran akışı: hedef (Asansör ya da eşya+hız, ops. save) -> "Planı çıkar" -> yalnız Fabrika Zinciri (üstte Enerji -> A -> B şeridi). Solda 4 ana sekme: **Plan, Harita, Malzemeler, Ayarlar**; diğer 14 sekme "⋯ Gelişmiş" menüsünde (silinmez). Üstte tek satır [hedef][hız][Save yükle][Planı çıkar]; sağ panel ayarları "Gelişmiş ayarlar"da. Varsayılan kısa metin, ayrıntı tıklayınca; notlar tek "Nasıl okunur?" kutusunda; uyarılar kırmızı/sarı/gri; belirgin "Yeni plan" (planı temizle) butonu. Tarayıcı testleri güncellenir.

### FAZ 4: Küçük işler (kodla kontrol edildi)
14. Erken oyun geçici kurulum / yerinde tarif değişimi (yıkma sırasıyla birlikte).
15. Külfet ağırlıkları ve %10 eşiği (`altMinGain`, varsayılan 0,10) ayarlardan değiştirilebilsin.
16. Oynama süresini göster (save `playSeconds`, yalnız tempo, çarpan UYDURMA); `#qBuildPace` etiketini "manual" olarak kontrol et.
17. Eksik maliyetler: direk/asansör/destek/santral inşaat maliyeti; "toplam Concrete"; Overflow Splitter adı; nükleer atık.
18. Küçük hatalar: hazır şablon `powerMW` değerleri doğrulanmadı; Oto-Pilot `AP` META/STD bayrakları; Oto-Pilot/Kokpit tarif kapsamı 113/203 (eski motorlar SİLİNMEZ).
19. Bağlantı denetimi sınırı: ayırıcı/birleştirici mantığı yorumlanmaz (`network.js`, `ops.js`); çok hücreli dağıtımda hücreler arası taşıma bedeli yok.
20. Kozmetik: eksik çeviriler, uzun iki dilli tarif adları, "HARD DRİVE" büyük harf CSS, Fabrika Paneli uzun planda ekran görüntüsü kontrolü, uydu kenar çözünürlüğü.

### Kullanıcıdan veri/ölçüm gerekir (UYDURMA; toplu iste)
- Oyun içi güç ölçümleri: Smelter Iron Ingot, Pure Iron Ingot, Particle Accelerator/Converter MW aralığı, Pure node'da Miner Mk.3, 1 sloop slotu dolu güç, %150 clock MW, sloop/overclock değişken güç ölçeklenmesi (Somersloop güç hesabı buna bağlı, ölçülene dek "estimated").
- 14 çözülemeyen Hard Drive pod konumu (FModel `Persistent_Level.umap` gerekir).
- Eksik veri: Alien Power Augmenter, Fracking hız/güç/saflık ayrıntısı, arazi/yükseklik, azot kuyusu düğümleri, Geothermal saflık eşlemesi (wiki'den bulunursa kaynak yaz, yoksa "bilinmiyor").

### Kullanıcı "yüzde yüz doğru" demeden DOKUNMA
Açılış sayfası varsayılanı; eski motorların ve üç eski HTML sekmesinin kaldırılması.

### Açık küçük kararlar (başlarken sorma, uygun varsayılanı seç ve not düş)
Boru mesafesi 2 km; Somersloop bütçesi save yoksa 0; en çok 8 fabrika, <8 makinelik fabrika komşuyla birleşir; "yasaklı eşyalar" Ayarlar'da = kutudaki "üretme" ile aynı liste.

---
# REFERANS (bitmiş işler; yapılacak listesi değildir)

## Oyun sonu senaryo paneli
`#btnEnd` artık tek plan kurmaz: `showScenarios` (planner/app.js) 6 senaryoyu (`SCEN`: Hızlı, Dengeli, +madenci %250, +Somersloop, +ikisi, Rahat) `scenRun` ile ayrı hesaplar, `#warn` içinde tablo (makine, MW, madenci, Somersloop, Power Shard, yapı malzemesi) gösterir. `[data-scen]` düğmesi `qElevMin/qSloop/qMinerClock` yazıp `elevPlan(true)` çağırır. UI testi 6 senaryoyu bekler.

## Otomatik fabrika sayısı
`sites.autoK(plan, opts, limit)`: en küçük uygun K'dan 4 değer dener, fabrika başına makine sınırını (`#qMaxPer`, 300) aşmayanlar arasında en düşük km/dk'yı seçer. `#qAutoFac` (varsayılan açık) hem `elevPlan` hem `scenRun`'da `qMaxFac`'ın yerine geçer. Senaryo paneli artık ~45 sn sürer (her senaryo kendi planı için K seçer). Konum zaten `placement` (hücre+x,y) ile haritada gösteriliyor; arazi/yükseklik yok.

## Harita ikonları
`assets/ikon/*.png` (19 adet) satisfactory.wiki.gg'den (CC BY-SA 4.0, oyun sanatı Coffee Stain Studios) indirildi; `shared/data/map-icons.js` `REAL` tablosuna bağlı (yol `../assets/ikon/`). Kullanıcı onayıyla main'e gönderildi. FModel kullanıcıda çalışmadı (MainWindow NullReferenceException); yalnız 14 çözülemeyen Hard Drive konumu için gerekir.

## Harita hizası düzeltildi
Konum verisi doğru (save ile doğrulandı), görsel kaymıştı: `world.js` artık görseli tam harita sınırına oturtuyor, su araması ve ızgara kökü buna göre. Ayrıntı ve sayılar `shared/data/KAYNAKLAR.md` sonunda. Uydu katmanı varsayılan (`mapKind = 'uydu'`). Fabrika sayısı otomatik olduğundan UI testi 6 sınırı yerine 2-13 aralığını bekler.

**Modül haritası (yeni):** `shared/core/sites.js` (site-first `layout`, su, alternatifler, headroom), `overflow.js` (fazla üretim → Depot → Sink, `depotWhere`), `guide.js` (Kurulum Rehberi: harf, yön, program, enerji takvimi), `endgame.js` (`remaining`, `milestones`, `sizing`, `buildCosts`), `world.js` (`waterNear`), `shared/data/water.js`. UI: `planner/app.js` (`vGuide`, `elevPlan`, `flowSvg(sub)`), girdiler `#qElevMin` (120), `#qBuildX` (25), `#qBuildPace` (30), `#qMile`, `#qDepotWhere`, `#qMaxFac` (6). Ayarlar: `state.siteCap` 3, `beltPct` 100, `playerTier` 0, `maxFactories`, `depotWhere`. Script sırası index.html'de önemli (UMD, yükleme anında çözülür).
- Veri: `rockfactory/satisfactory-logistics` (MIT, 9 Haz 2026) + kullanıcının Docs 1.2.5.3 raporuyla sayı çapraz denetimi + wiki ile 279/291 tarif 0 fark (`tools/gamedata/compare-wiki.cjs`). Oyun içi ölçüm YOK; durum `estimated`/`calculated`, "verified" yazma.
- **Harita:** düğüme tıklayınca bilgi, tekerlek/düğme ile yakınlaştırma, sürükleyerek kaydırma var (`planner/app.js`); arka plan: wiki.gg Biome Map görseli var (`assets/harita-biyom.jpg`, ızgaradan hizalandı, CC BY-SA atfı UI ve KAYNAKLAR.md'de); harita araması (kaynak/saflık/hücre/biyom/toplanabilir, sözcük başı eşleşir) ve mesafe ölçme (yapışmalı, yatay + yükseklik farkı + temel sayısı, kuş uçuşu) var. **Toplanabilir katmanı (Somersloop, Mercer, 3 renk Power Slug, Hard Drive):** veri DOLU: 106 Somersloop, 298 Mercer, 596 mavi / 389 sarı / 257 mor slug, 118 Hard Drive (`shared/data/collectibles.js`, satisfactorytools.com harita verisinden, oyun 1.2.5.0; `tools/data/import-collectibles.cjs` ile üretilir). Konumlar bu projede oyunda ayrıca doğrulanmadı; node verimiz aynı kaynakla 608/608 konum+saflıkta eşleşti. Lisans: sitenin veri koşulu bakılmadı, yayımlamadan önce kullanıcı karar versin.
## DEVAM turu sonucu (17 Aralık, referans)
Kullanıcı `tr.json`, `en-US.json`, `.sav` verdi (üçü `veri-ham/oyun/` altındaki dosyalarla aynı, sha256 eşit; yerel, gitignore). `npm test` 136 geçer, `npm run test:ui` geçer (gerçek `.sav` testi dosya varsa koşar).
1. **Makine tablosu** (görev 1): yuva sayıları Docs ile karşılaştırıldı; Smelter Docs'ta 0 ama oyunda 1 (doğrulandı, kodda 1). `tests/gamedata.test.js` bunu kilitler. Değişken güç ortalaması = sabit + çarpan/2 (değişmedi). Overclock/sloop ile değişken güç aralığının ölçeklenmesi HÂLÂ doğrulanmadı.
2. **Save okuma** (görev 2): `shared/core/save.js` (saf çıkarıcı) + `planner/save-worker.js` (Web Worker) + `assets/vendor/sf-save-parser.js` (`@etothepii/satisfactory-file-parser` 4.1.2, MIT, esbuild IIFE; yeniden üretim `tools/save/build-parser-bundle.sh`). Gerçek 1.2.5.3 save'iyle (5,1 MB, build 588266) Node'da 3,5 sn, Chromium'da ~4 sn; headless Chromium süreç belleği tepe ~+370 MB (464→837 MB), parser tarayıcıda ÇALIŞIYOR. Okunanlar: açık şematik/tarif (→ `unlockedAlt`: 44/110 alt açık), Depot kademesi (60/dk, 4 stack), faz (şimdi 3, hedef 4), envanter (37 Somersloop) + Depot stoğu (83 kalem), Uzay Asansörü teslimatı (boş), 725 üretim makinesi (tarif, saat, sloop, konum), toplananlar. Kişisel veri (oturum/kayıt adı, mapOptions, kimlik) çıktıya girmez (testli). Toplananlar: `collectables` nesne adı ile `shared/data/collectibles.js` içindeki satisfactorytools adı eşleşir (5. eleman, `import-collectibles.cjs` yeniden üretti): 66 sloop, 171 mercer, 231/160/101 slug, 51 Hard Drive haritaya işlendi. **Hard Drive kapsülleri save'de GUID ile (65 açılmış), 14 tanesi konuma eşlenemedi** (kısmi). Mercer: save'de 171 toplanmış, dünya toplamı 298; eşleşmeyen toplananlar (örn. `_UAID_` adlı) sayılmadı.
   - "Açılması önerilenler": `ops.suggestUnlocks` (kapalı alternatifi tek tek açınca amaç maliyeti düşüşü %, yapı ve MW farkı, açan şematik); "Reddet" `state.forbid`'e ekler, plan yeniden hesaplanır. Alt Tarifler sekmesinde, save + hedef varken.
   - Plan için gereken Somersloop ve eldeki sayı; oyuncuya en yakın toplanmamış 3 Somersloop (yatay km). Üretim Akışı ve Fabrika Yerleşimi sekmeleri artık save'den dolar (tarif başına makine adedi, ort. saat, tavan çıktı; yerleşim noktaları). Canlı akış yok, makinenin gerçekten çalışıp çalışmadığı ölçülmez.
3. **Depot modu** (görev 3): `shared/core/depotmode.js`. Yükleyici = ceil(hız / yükleme hızı), dolma süresi, kapasite = stack × `SFStacks`. Docs'ta Depot'tan makineye çeken bina YOK (yalnız `Build_CentralStorage_C` yükleyici): "girdi depodan çekilir" modellenmedi. 240/dk ve 5 stack yalnız save yokken varsayım olarak gösterilir, save varsa save'deki kademe. Yükleme süresi doğrulaması: Docs `mUploadSpeedPercentageDecrease` 50/25/12,5/6,25 → 4 sn tabanla 30/60/120/240 dk (tutuyor).
4. **Tam sayı makine + Sink** (görev 4): `shared/core/integer.js`. Her makine %100; üretim tüketim+hedefi karşılayana dek artar; fazla katı eşya Sink'e (30 MW, 1200/dk, manual), sıvı/yan ürün fazlası "tıkanır" uyarısı. Geri dönüşümlü akışta (alüminyum/su döngüsü) tüketim LP akışında tutulur, makineler girdi bekler (uyarı yazılır). Dikkat: tüm makineler %100 olunca güç ve yapı sayısı kesirli plandan çok yüksek (örn. Super-State Computer 2/dk: 51 → 71 yapı, 627 → 2299 MW). Planlayıcı > Plan sekmesinde "Tam sayı makine yerleşimini göster".
5. **Uzay Asansörü hedefi** (görev 5): `shared/core/endgame.js`, form kutusu "Uzay Asansörü kalan fazlar": faz maliyeti (manual, yalnız faz 4 oyunda doğrulandı) × çarpan − teslim edilen, hız = adet/süre. "Oyun sonu hazır ayarı" ayrı bir önayar OLARAK YAPILMADI: kalan fazlar hedefi bunun yerine geçiyor; rastgele hız uydurulmadı. "Tüm haritaya plan" tek tıkla yok: bölge modu ve modül yerleri mevcut.
6. **Türkçe adlar** (görev 6): `tools/data/build-names-tr-docs.cjs` → `shared/data/names-tr.js`, 358 ad (eşya, makine, tarif) oyunun `mDisplayName` Türkçesinden, durum `calculated`, çakışma 0; Türkçesi İngilizceyle aynı olanlar (Rotor, Motor, Somersloop…) çevrilmez. Tarif adları plan ve ansiklopedi tablosunda dil seçicisine uyar. Alt Tarifler tablosunda "Alternate:" öneki kırpılan ad hâlâ İngilizce.
7. **Alt bayrağı farkı**: Alternate_Coal_1 (Charcoal), Coal_2 (Biocoal), EnrichedCoal (Compacted Coal), PolyesterFabric: Docs'ta adları "Alternate: …"; Compacted Coal ve Polyester MAM araştırmasıyla açılıyor (Hard Drive değil). Bizim `alt=1` Docs adıyla tutuyor, satisfactorytools sınıflaması farklı; kod değişmedi.
## Power Shard (18 Aralık)
`shared/core/shards.js`: plan için gereken shard (saat hızı >%100: %150/200/250 = 1/2/3 shard, makine ve madenci başına; Resource Well baskılayıcı hariç) + save'deki shard/slug (envanter + Depot) ile karşılaştırma; slug -> shard Docs Constructor tarifleri (mavi 1, sarı 2, mor 5), Constructor'a 1 Somersloop = x2. Planlayıcı'da Plan sekmesinde satır + Kayıtlar'da save satırı. Varsayılan çıkarıcı saat hızı %100 KALIR (kullanıcı kararı; elle ayarlanır). Kullanıcı beyanı (manual): Mk.3 saf düğüm %250 = 1200/dk = Mk6 bant üst sınırı.

## Fabrika gruplama + oyun sonu tek tuş (18 Aralık)
- `modules.split(plan,{groups})`: birleşik modül (ör. demir+bakır); `modules.autoGroups(plan,{maxFactories,groups,region})`: modül sayısı sınırı aşılırsa toplam taşıma yükünü (akış x km, taşınan ham madde dahil) en az artıran çift birleştirilir, kullanıcı grupları korunur. `freedom` durumu: `groups`, `maxFactories` (0 = kapalı), `depotExtra`.
- Çok-hammaddeli tarifte kullanılan hammadde (kömür, kireçtaşı, azot...) artık kendi kaynak modülünü alır ve hub'a ham madde bağlantısı çıkar (eskiden yok sayılıyordu).
- Planlayıcı sağ panel: "Oyun sonu planı" (faz = oyuncunun tier'ı, save varsa save'den), süre, Depot'a ekstra %, en fazla fabrika; "🚀 Oyun sonu planını kur" tek tuş: kalan fazları hedef yapar (x(1+ekstra)), Modüller sekmesine geçer. Modüller: grup editörü, Depot yükleyici tablosu, darboğaz (uygun taşıma yok) denetimi.
- Sınırlar: birleştirme sezgisel (hücre düzeyi, arazi yok); darboğaz denetimi yalnız bağlantıda uygun taşıma seçeneği var mı; Depot'tan makineye çekme yok (Docs); plan "tüm tarifler açık" bitiş durumu tasarımıdır, kurulum sırası Yol Haritası'nda.

## Kullanıcı ve çalışma biçimi
- Türkçe konuşur. Token tasarrufu ister: caveman + ponytail eklentileri kurulu (`claude plugin marketplace add /home/user/caveman`, `.../ponytail`, sonra `claude plugin install caveman@caveman ponytail@ponytail`; yeni oturumda `Skill` ile `caveman:caveman` ve `ponytail:ponytail` çağırılır).
- Kısa, doğru, dürüst yanıt. Doğrulanmamış şeyi "doğrulandı" diye yazma. "%100 birebir" iddiası kurma.
- Eski 3 HTML dosyası (kök dizin) yedek, silinmez. Silinmesi gereken bir şey çıkarsa önce sor.
- `main`'e doğrudan birleştirme yetkisi kullanıcı tarafından verildi ("direk main ile birleştirebilirsin"). Geliştirme dalı `claude/keen-curie-i51rb3`. PR açmaya gerek yok.
- Canlı site: https://p9ggcdpkmw-maker.github.io/Satisfactory/ (Pages `main`'den yayınlar).

## Hedef
Oyun sonu eşyası + hız (örn. 2/dk) seçilince komple fabrika planı: en verimli alt tarifler (neden seçildiği, verimsiz seçimde uyarı, kullanıcı değiştirebilir), modüler fabrika (demir/bakır/alüminyum nerede), biyom/harita önerisi, tren/drone/kamyon/bant önerisi, %100 verimli makine sayısı, fabrika başına güç, sıralı kurulum yol haritası. Kullanıcı her adımda özgür (reddet/taşı/değiştir). Oyunun son sürümüyle birebir olmalı: **oyun şu an 1.2.5.3** (Steam). Sitede hâlâ "1.1" yazan etiketler var, düzeltilecek.

## Repo yapısı (özet)
- `index.html`, `assets/shell.{css,js}`: üst kabuk, iki sekme (iframe), birleşik yedek/yükleme.
- `autopilot/` (Akıllı Oto-Pilot): `index.html`, `style.css`, `js/01..12-*.js` (sözlük, tarifler, şablonlar, durum, üretim motoru, render...), `js/99-bridge.js`.
- `cockpit/` (Endüstriyel Kokpit): `index.html`, `style.css`, `js/app.js`, `js/bridge.js`.
- `shared/recipes.js`: **tek tarif kaynağı** (203 tarif). Oto-Pilot ve Kokpit eski nesnelerini buradan türetir (`buildAutopilotRecipes`, `buildCockpitRecipes`). `shared/machines.js`: makine güç tablosu.
- `tools/audit/`: wiki ile karşılaştırma betikleri (`README.md` içinde sıra). `bash fetch-wiki.sh && node cmp2.cjs && python3 c2.py` → şu an 308 eşleşen, 0 rakam farkı, 8 isim farkı.
- Eski yedekler: `Satisfactory_1*.html` (3 dosya).

## Yapılanlar
1. 3 HTML dosyası bölünüp Pages uyumlu hale getirildi (iframe src ile).
2. Tarif rakamları wiki'ye göre düzeltildi (Encased Industrial Beam/Pipe, Recycled Rubber, Turbo Electric Motor, Super-State Computer, MFG makinesi, BWD, Packaged Turbofuel, reaktör atığı vb.).
3. Ortak veri dosyası, değişken güçlü makineler (Particle Accelerator, Converter, Quantum Encoder: `powerMin/powerMax`, ortalama `power`), `recipeMW()` ile tarife göre güç.
4. Yol haritası ve bu devir dosyası yazıldı.

## Veri kaynakları ve kararlar
- Asıl kaynak: **kullanıcının oyunundaki `CommunityResources/Docs/en-US.json`** (1.2.5.3, 15 Aralık 2026 FICSMAS Hotfix, 5,5 GB güncelleme). Bulut Windows klasörüne erişemediği için dosyayı kullanıcının **yerel Claude oturumu** inceler (`docs/faz1/YEREL-OTURUM-TALIMATI.md`); bulut yalnızca türetilmiş raporu okur.
- Düğüm konumları: oyunun `Persistent_Level.umap` dosyasından FModel ile; küçük bir süzme betiği yazılacak (UE 5.6.1, FModel ayarında takılma olabilir). Olmazsa MIT `rockfactory/satisfactory-logistics` (`src/recipes/WorldResourceNodes.json`, 626 düğüm, 9 Haziran 2026, 1.2 öncesi olabilir) "doğrulanmadı" etiketiyle kullanılır. Wiki düğüm sayıları bu veriyle birebir aynı çıktı.
- Wiki (satisfactory.wiki.gg) çapraz kontrol: güncel (Patch 1.2.5.3 sayfası var). CC BY-SA, atıf yazılacak.
- Satisfactory Calculator: bot erişimine kapalı (robots.txt). Sadece kullanıcının elle kontrolü için; ondan toplu veri çekme.
- SatisfactoryTools repo verisi 1.0'da kaldı, kullanma. Ham oyun dosyalarını herkese açık repoya koyma; sadece türetilen veri ve kaynak notu.
- Kullanıcı kararları: harita bölge düzeyi kabul (düğüm koordinatı gerçek, biyom etiketi ızgara hücresinden yaklaşık, belirsizlik açıkça yazılır); yeni motor ayrı sekme olarak eklenir (eskiler silinmez); varsayılan %100 saat hızı, ayar isteğe bağlı. (Bu üçüne kullanıcı "tamam/planı sevdim" dedi; netleşmediyse kısaca teyit et.)

## Yeni fikirler (planda)
- Toplanabilir takibi: `.sav` yükle, toplananları haritada işaretle (`YOL-HARITASI.md` Aşama 3b). Kullanıcı PC'de `Docs.json` ile birlikte bir `.sav` dosyasını (`%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\`) `satisfactory-veri` klasörüne koyacak. Alternatif tarif durumu: aynı `.sav`'dan açık/açılması gereken alternatif tarifler (`YOL-HARITASI.md` Aşama 3c). Kullanıcı başka fikirleri sonra yazacak.

- Factory Intelligence şartnamesi (23 bölüm) analiz edildi, `YOL-HARITASI.md` "Factory Intelligence şartnamesi" bölümünde. Yapılamaz: canlı akış. Belirsiz: save'deki oyun modu ayarları. Kısmi: bağlantı denetimi, arazi. Tam metin: `docs/SARTNAME-FACTORY-INTELLIGENCE.md`.

- İkinci şartname (küresel tutarlılık, 8 madde) analiz edildi: `YOL-HARITASI.md` "Küresel tutarlılık şartnamesi", tam metin `docs/SARTNAME-EKI-GLOBAL-TUTARLILIK.md`. Açık karar: eski iki sekme ile yeni çekirdek ilişkisi (kullanıcı onayı bekliyor).

- Mimari karar onaylandı (`docs/SARTNAME-EKI-MIMARI-KARAR.md`): `shared/core/` yeni çekirdek, eski motorlar kalır, modül modül geçiş. **Aşama 0 tamamlandı, kullanıcı onayı bekleniyor** (`docs/faz0/RAPOR.md`, `npm test`). Bilinen hata kaydı `docs/faz0/BILINEN-HATALAR.md` (düzeltmeler onay bekler). Onay gelmeden Aşama 1'e geçme. Üretim motoru koduna **kullanıcı onayı olmadan başlanmaz**. Çelişki kaydı: `YOL-HARITASI.md` "Belge çelişkileri ve çözümleri" (C1..C9).

## Teknik notlar
- Her değişiklikten sonra tarayıcı testi: `node tools/audit/t2.cjs` (yerel sunucu + playwright; `NODE_PATH=$(npm root -g)`), JS hatası olmamalı. Tailwind ve fontlar CDN'den gelir.
- Uygulama verisi 2 uygulamada iki farklı biçimde tutulur; değişiklik **`shared/`** altında (alt dizinler dahil) yapılır; eski motor kodunda hata düzeltmesi için bkz. YOL-HARITASI C7.
- Commit sonuna: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` ve `Claude-Session: https://claude.ai/code/session_01HGMq2cTQPbqJ6jmrMihKzD`.

## Tarif araştırması (faz2)
`node tools/analysis/recipe-study.cjs` → `docs/faz2/TARIF-ARASTIRMASI.md`. Kıt-kaynak ağırlıklı (demir=1) maliyet; veri tahmini, oyunda ölçülmedi. Karar bekleyen: planlayıcı varsayılanı kıtlık ağırlıklı ham madde olsun mu (eşit ağırlık seçenek kalır).

## satisfactorytools.com verisi
Ham dosyalar `veri-ham/satisfactorytools/` (gitignore). Karşılaştırma: `docs/faz2/SITE-KARSILASTIRMA.md` (272/276 tarif birebir; 4 tarifte alt bayrağı farkı; 15 FICSMAS yalnız bizde). Kullanıcı oyun dosyası verince hızlı karşılaştır: 4 alt bayrağı, Space Elevator aşamaları, Depot.

## Tier karşılaştırması
`node tools/analysis/tier-compare.cjs` → `docs/faz2/TIER-KARSILASTIRMA.md` (xgamingserver tier listesi ↔ bizim hesap). Ham miktarda 20 S-tier'in 14'ü uyuşuyor; kıtlık ağırlıklı sıralama farklı; ~12 tarif bizde 0 (girdi/yan ürün sayımı farkı, incelenmedi). Pure Caterium Ingot makalede "Skip" ama verimizde %33 ucuz.

## Kaynak kıtlığı ağırlıkları (adım 1, bitti)
`World.scarcity()` / `resourceWeights()`; amaç `scarce` (varsayılan) = haritadan türetilmiş ağırlık, `state.weights` ile elle ezilir; "Kaynak ve durum" sekmesinde tablo + sıfırla. Eski planlar (objective `raw`) aynen çalışır. Sıradaki: adım 2 bölge modu, 3 zincir bölme, 4 çok bölge. Tasarım: `docs/faz2/HARITA-TASARIM-MOTORU.md` (fazla üretim → depo → Sink eklendi).

## Bölge modu (adım 2, bitti)
`state.region = {x,y (cm), km}`; Harita sekmesi "📍 Bölge seç" + yarıçap; `World.scarcity(region)` yalnız dairedeki düğümleri sayar, bölgede olmayan kaynak `missing` (ağırlık 1000, plan uyarı verir). Normalleme bölgedeki demir kapasitesi. Taşıma maliyeti ve arazi engeli YOK (yalnız yatay daire). Sıradaki: adım 3 zinciri modüllere bölme + yer önerisi, adım 4 çok bölge.

## Yer seçimi (adım 3, bitti)
`modules.optimize`: her hammadde modülü için kapasiteli aday bölgeler (ilk 8, bölge modunda daire içi), koordinat inişi + Weiszfeld ile montaj merkezi; amaç Σ akış(/dk)×yatay km en az. Örnek plan: 2430 → 536 (−%78) en yüksek kapasiteye koymaya göre. Modüller sekmesinde gösterilir. Eksik: arazi/yükseklik ve gerçek taşıma bedeli (belt/boru/ray, direk) yok; tek hücre ihtiyacı karşılamazsa yalnız uyarı (çok hücreli dağıtım yok = adım 4); modül birleştirme/ayırma kararı yok (yalnız kaynak ailesine göre modül + tek montaj merkezi).

## Öneri rozeti (bitti)
Plan satırında: kilitli değilse "öneri" + topluluk tier rozeti (`shared/data/tiers.js`, yalnız bilgi); kilitliyse "önerilenden %X pahalı". "tarif seçenekleri" düğmesi her seçeneği ZORLAYARAK planlayıp tablo verir (`ops.recommend`: maliyet = amaç ağırlıklı hammadde, katı ham madde, su, yapı, MW, öneriye göre %); "Bunu seç" kilitler, "kilitleri kaldır" öneriye döner. En mantıksız tarif de seçilebilir. Sınır: seçenek karşılaştırması ürünü kendi başına planlar (diğer satırların etkileşimi yok); tier listesi tek kaynak, bazı yerlerde çelişiyor (TIER-KARSILASTIRMA.md).

## Öneri bağlamı (güncelleme)
`ops.recommend`: hedef varsa öneri TÜM PLANA göre (her seçenek ürüne zorlanıp seçili hedefler yeniden planlanır; `planCost`, `vsBestPct`), "tek başına" sütunları ayrıca (`cost`, `vsAlonePct`, `bestAlone`). Hedef yoksa `context:'alone'`.

## FICSIT kontrol merkezi arayüz kabuğu (additive)
- `planner/ficsit.css` + `index.html` yeniden düzen: sol gezinme (15 öğe), orta içerik/harita, sağ girdi paneli, üstte durum şeridi, altta alt paneller. Motor (`shared/core`) değişmedi; eski sekme id'leri (`plan, moduller, tasima, hammadde, yol, isletme, kaynak, harita`) aynı.
- Yeni: Ana Panel (açılış), Tarif Ansiklopedisi, Alt Tarifler, Hard Drive, Kayıtlar; hedefsiz açılır. "Üretim Akışı" ve "Fabrika Yerleşimi" = "henüz yok" (save gerekir).
- Toplananlar: `state.collected` (anahtar `tip:x,y`), haritada toplanan gri/soluk, bilgi panelinde "Toplandı" kutusu, filtrede `toplanan/toplam`; JSON dışa/içe aktarmada taşınır.
- Save kutusu (Kayıtlar): sadece dosya adı/boyut gösterir, ayrıştırıcı BAĞLI DEĞİL, dürüst mesaj verir. Sonraki adım: gerçek `.sav` + `@etothepii/satisfactory-file-parser` (Web Worker, tarayıcı içi, salt okunur).
- Hedef eklenince varsayılan sekme Ana Panel'den Planlayıcı'ya geçer.

## Üretim akış şeması (Planlayıcı sekmesi)
- `shared/core/diagram.js` (`SFCore.diagram.build`): plandan düğüm (kaynak, makine grubu, hedef, fazla) + ok (eşya, /dk). Ok hızı = üreticinin payı × tüketici ihtiyacı (hesap). Döngü (yan ürün geri dönüşü) kenarları `back` = kesikli. Test: `tests/core-diagram.test.js`.
- `planner/app.js` `flowSvg()`: planın üstünde `<details open>`; kutu = makine adı ×adet · saat, ok = eşya ve /dk. Ok bağlantı noktaları kutu kenarında dağıtılır; tekerlek=yakınlaştır, sürükle=kaydır, çift tık=sıfırla. Yoğun planda bazı etiketler hâlâ üst üste binebilir.

## Harita simgeleri
- `shared/data/map-icons.js` (`SFIcons.glyph`): her kaynak/toplanabilir için ayrı şekil (kendi çizdiğimiz vektörler; oyunun resmi ikonu DEĞİL). Gerçek oyun ikonu eklenirse `REAL` tablosuna anahtar→dosya yolu yazılır, o anahtar için resim kullanılır. satisfactorytools ikon API'si "yalnız resmi uygulama" dediği için oradan ikon ÇEKİLMEDİ.
- Gerçek ikon için gereken: oyundan çıkarılmış PNG'ler (kullanıcı sağlar), `assets/ikon/` altına.

## UI cilası (akış şeması sığdırma, bildirimler, durum şeridi)
- Akış şeması açılışta kutuya sığdırılır (`flowT.auto`); tekerlek/sürükleme otomatiği kapatır; "Sığdır" ve "Tam ekran" düğmeleri, çift tık = sığdır.
- Üstteki not/bilgi kutuları tek "ℹ N not ve bilgi" kutusunda toplanır; hatalar (kırmızı) açık kalır.
- Durum şeridi yalnız değeri olan kutuları gösterir ("bilinmiyor" kutuları kaldırıldı; boşsa şerit gizli).
- Hâlâ açık: eşya/tarif adları İngilizce (Türkçe ad tablosu oyun dosyasından gerekir), dar ekranda plan tablosu kart biçimi, şemada sütun başlıkları ve kutu seçince ok vurgusu.

## EN / EN+TR / TR ad seçici (Yeni Planlayıcı)
- Üst çubukta `EN | EN+TR | TR` (varsayılan EN+TR, `localStorage sf-lang`). Eşya ve makine adları plan tablosunda, şemada, hedef listesinde değişir. Tarif adları ("Alternate: ...") İngilizce kalır.
- Kaynak: `shared/data/names-tr.js`, `node tools/data/build-names-tr.cjs` ile eski Oto-Pilot sözlüğünden (110 ad) üretilir. **Durum: manual, oyunla doğrulanmadı** (örn. "Wire = Bakır Tel" resmî olmayabilir). Çevirisi olmayan ad İngilizce kalır (~90 eşya, 18 makine).
- Düzeltme/ekleme: `tools/data/names-tr-fix.json` ({"English ad": "Türkçe ad"}) yazıp üretici betiği çalıştır. Oyundaki resmî Türkçe adlar gelince bu dosyayla ezilir.
- Eksik: tarif adları, modül adları, harita/tarif ansiklopedisi bazı metinler.

## Tasarım denetimi (impeccable/ui-ux-pro-max/taste/diagram-design kılavuzlarına göre)
Eklentiler HOOK'larıyla KURULMADI (impeccable ve understand-anything oturum/araç sonrası komut + otomatik güncelleme hook'u çalıştırıyor); yalnız SKILL.md metinleri kılavuz olarak okundu. Ölçülen: yatay taşma yok, h1/main/lang var, etiketsiz girdi yok, odak halkası var (`planner.css`). Düzeltildi: `+ Hedef ekle` kontrastı (3.5:1 → koyu metin/turuncu), `summary` ve onay kutusu hedef boyutu >=24px, `prefers-reduced-motion`.
Yapıldı: sütun başlıkları (Hammadde/Aşama n/Hedef), kutu seçince yalnız onun okları vurgulu (diğerleri sönük), etiket yalnız kalın oklarda veya üzerine gelince, uzun adlar kısaltılıp tooltip. Açık: 25+ düğümlü şemayı iki şemaya bölme (örn. hammadde→ara, ara→hedef).

## Şema: serbest sürükleme + saat dağılımı
- Kutular sürüklenip bırakılır (`flowPos`, `localStorage sf-flowpos`, "Düzeni sıfırla"); sürükleme seçimi tetiklemez. Boşluğu sürükle = kaydır, tekerlek = yakınlaştır.
- Kutuda saat dağılımı yazar: `6×%100 + 1×%4,4` (tam makineler %100, son makine kesirli). Bu planlayıcının varsayılan davranışı; hepsi eşit saatte olsun diye "Dengeli saat hızı" seçeneği var.
- Hedef kutusunda EN adı (örn. "Turbo Motor") EN+TR modunda da bulunur (önceki "Eşya bulunamadı" hatası düzeltildi).
- Doğruluk: matematik dengesi testli (girdi = çıktı), ama tarif/güç verisi `estimated`; oyunda ölçülmedi.

## Harita yerleşimi
- Harita sekmesi iki sütun: solda büyük harita (sütun genişliği, 1920 px ekranda 984 px), sağda sabit filtre/legend/bilgi sütunu (`.mapgrid`, 1100 px altında tek sütun). Simgeler küçültüldü, modül etiketleri çakışınca aşağı kayar ve yakınlaştırmayla ölçeklenir.
- `view()` iç içe çizimi sıraya alır (odaktaki girdi blur/change tetikleyince "node to be removed" hatası veriyordu).

## VİZYON / GEREKSİNİMLER (kullanıcı, kod YAZILMADI; sıra: önce save okuma)
Hedef: yeni save'de oyun sonu eşyalarını seç → haritada komple oyun planı + merkez depo üssü; kullanıcı oyunda yalnız inşa eder.
1. **Depo (bulut) sayıları yalnız Dimensional Depot için:** MAM yükseltmesiyle yükleme 240/dk (max), 5 stack. Bunlar manual girdi (Docs'ta yok); başka yerde kullanılmaz. Depo modu: modüller fazlayı depoya yükler, girdiyi depodan çeker; yükleyici sayısı = ceil(hız/240) eşya başına.
2. **Makineler:** overclock/underclock (var: `state.clock`, `evenClock`), Somersloop (var: `state.sloops`, slot sayısı `D.machines[..].sloops`): girdi aynı kalır, çıktı ×2, güç artar. Tam verim, darboğazsız tam sayı makine; fazla ürün Sink'e.
3. **Save okuma (salt okunur, tarayıcıda), her fabrika için:**
   - Envanter: eldeki Somersloop vb. Plan "X fabrikasında 5 sloop lazım, sende 3 var → 2'sini haritadan bul" der; eksik sloopları oyuncu konumuna en yakın toplanmamış sloop işaretleriyle gösterir (oyuncu konumu save'de var).
   - Açık/kapalı tarifler: kapalı bir alternatif tarif planda işe yarıyorsa "şunu aç" önerisi; kullanıcı istemezse reddeder, plan o tarifsiz yeniden hesaplanır (`unlockedAlt`/`forbid` ile mevcut mekanizma).
   - Mevcut yapılar ve bağlantılar (kurulu fabrika denetimi `ops.audit`).
   - Toplananlar (`state.collected` otomatik dolar).
4. Tüm planlar "açık varsayım" olarak başlar, kullanıcı değiştirebilir; save okununca gerçek durumla değişir.
5. Engel: `@etothepii/satisfactory-file-parser` gerçek bir 1.2 `.sav` ile DENENMEDİ. Gerçek save gelmeden envanter/konum/tarif alanlarının adları bilinmiyor; uydurulmaz (ekranda "bilinmiyor").
6. Sıra önerisi: (a) tarif sayısı satırı + araç çubuğu + güç/yapı özeti, (b) save ayrıştırma (gerçek .sav ile), (c) depo modu, (d) tam sayı makine + Sink, (e) oyun sonu preset'i + komple harita planı.

## Araç çubuğu paketi (üretim akış şeması)
- Sol çubuk: geri al / ileri al (düğüm sürükleme geçmişi, localStorage), sığdır, tam ekran, etiket aç/kapa, yerleşimi sıfırla, PNG indir (`uretim-semasi.png`).
- Şema altı özet şeridi: MW, yapı, tarif sayısı, "N alternatif tarif açılmalı" (hesaplanan; Hard Drive sayısı kesin değil, tahmin).
- Hammadde/stok kutuları ilk tüketicinin bir sütun soluna yerleşir (`shared/core/diagram.js`).
- PNG yalnızca indirme olayıyla test edildi; içerik görsel olarak elle kontrol edilmedi.

## Oyun içi ekran görüntüsü doğrulamaları (kullanıcı, oyun 1.2.5.3 CL#588266) — status: manual
- Oturum ayarları: Space Elevator Deliverable Cost x1, Recipe Parts Cost x1, Power Consumption x1 (hepsi Default), Node Randomization Default, Purity All Pure, Teknik Kademe 8. Sürüm satırı `++FactoryGame+rel-main-1.2.6-CL-588266`, menüde 1.2.5.3.
- Space Elevator Aşama 4 (Montaj Projesi, "İtki Sistemleri", Tier 9 açar): Assembly Director System 500, Magnetic Field Generator 500, Thermal Propulsion Rocket 250, Nuclear Pasta 100. Hepsi 0 teslim. Aşama 5 ve sonrası henüz görülmedi (UNKNOWN).
- Güç formülü oyunla UYUŞTU: Constructor 4 MW taban; %250 + Somersloop x2 çıktı = 53,7 MW (4·2,5^1,3219·4 = 53,71; Somersloop güç çarpanı = çıktı çarpanının karesi); %60 = 2 MW (hesap 2,04); döngü 4 s / 0,6 = 6,7 s (oyun 6,7 sn), 6 s / 2,5 = 2,4 s (oyun 2,4 sn). Girdi/çıktı dk hızı saat ile doğrusal; Somersloop çıktıyı x2 yapar, girdiyi değil.
- Dimensional Depot: yükleme hızı ve stack artışı araştırma ağacında kademeli (Hard Drive kütüphanesi > Uzaylı Teknolojisi). "Yükleme güncellemesi: 120/dk" düğümü henüz alınmamış görünüyor (ödül metni "%12,5"), sonrası kilitli. Mevcut hız ve kaç stack kademesi açık = save'deki satın alınmış şematiklerden okunmalı; 240/dk sabit varsayılmamalı.

## Space Elevator fazları (`shared/data/space-elevator.js`, status manual)
Wiki tablosu (kullanıcı ekran görüntüsü), faz 1-5, x1 çarpan; faz 4 oyun ekranıyla uyuştu, diğerleri oyunda doğrulanmadı. Henüz UI'ya bağlı DEĞİL (planlayıcı hedefi olarak "kalan faz maliyeti" sıradaki iş). Wiki notu: sonraki fazlar önceki faz parçalarını da ara ürün olarak ister (örn. Modular Engine toplam 1.625), yani gerçek ham madde ihtiyacı faz tablosundan büyük; plan bunu üretim zinciriyle hesaplar.

## Depot yükseltmeleri (`shared/data/depot.js`, status manual)
Wiki: varsayılan 15/dk ve 1 stack; yükleme 30/60/120/240 dk, stack 2/3/4/5; her kademe maliyeti ağaçlarda aynı (3/47, 7/103, 13/151, 23/199 Mercer/SAM). 120/dk ve %500 maliyetleri oyun ekranıyla uyuştu. Kayıt (guncel.sav) okundu: UploadBoost_01-02 + StackExpansion_01-03 alınmış => şu an 60/dk, 4 stack; ekran görüntüsüyle tutarlı (120/dk ve %500 alınmamış). `SFDepot.fromSchematics(mPurchasedSchematics adları)` bunu hesaplar. Kullanıcı hedefi 240/dk + 5 stack = tam yükseltme. UI'ya bağlı değil.

## Wiki + oyun ekranı çapraz kontrolü (Somersloop, Overclock, Miner, jeneratör, Sink) — status manual
Doğrulananlar (wiki ekran görüntüsü ↔ en-US.json ↔ kullanıcının oyun ekranı):
- Güç formülü `taban · saat^1,321929 · (sloop çıktı çarpanı)^2`: Miner tablosu (Mk1 5, Mk2 15, Mk3 45 MW; %250: 16,8 / 50,4 / 151,1) formülle uyuşuyor. Docs üssü 1,321929 (koddaki 1,321928, fark etkisiz).
- Miner hızı = saflık (0,5/1/2) · saat · taban (Mk1 60, Mk2 120, Mk3 240 /dk); Docs'ta çevrim 1 / 0,5 / 0,25 sn, 1 parça. Oyun ekranı Mk1 saf kireçtaşı: 120/dk, 5 MW, 0,5 sn uyuştu.
- Power Shard: her shard +%50 saat (Docs `mExtraPotential` 0,5), 3 shard = %250 (ekranda 150/200/250 basamakları).
- Somersloop yuva ve yuva başına artış (Docs): Constructor 1×1,0; Foundry, Refinery, Assembler, Converter 2×0,5; Manufacturer, Blender, Particle Accelerator, Quantum Encoder 4×0,25; hepsi tam dolu = x2 çıktı, güç = çıktı çarpanı². ÇELİŞKİ: Docs'ta Smelter ve Packager yuvası 0. Oyunda kontrol edilmeli.
- FICSMAS Fiyonku ekranı: 2 hediye → 1 fiyonku, 12 sn; %250 + sloop: 4,8 sn, 25 giriş / 25 çıkış /dk, 53,7 MW; %60: 20 sn, 6 giriş / 3 çıkış, 2 MW.
- Jeneratör gücü (wiki = Docs): Biomass 30, Coal 75, Fuel 250, Nuclear 2500 MW; Geothermal Docs'ta taban 0 (saflığa bağlı, wiki 50-600).
- Sink: kupon maliyet formülleri wiki'de (ilk 3 kupon 500, sonra 250·(ceil(n/3)-1)²+1000, 2998. kuponda sabit 249.501.250). Eşya puanı Docs'ta `mResourceSinkPoints` (örn. Iron Plate 6).
Eksikler: Sink işleme hızı (eşya/dk) ve toplam puan/dk; Geothermal 50-600 MW'ın saflık eşlemesi; Alien Power Augmenter (Docs: 500 MW taban, +%10 boost, yakıt gerekir; wiki dipnotu görülmedi); Oil/Water/Fracking saflık çarpanları ve hızları; yakıt tüketim hızları (Docs enerji değerinden hesaplanır, wiki ile karşılaştırılmadı); jeneratörde overclock etkisi; kısmi sloop dolumunda güç (yalnız tam dolu doğrulandı).

## İkinci wiki/ekran turu (Mercer, kısmi sloop, Geothermal, jeneratör overclock, Augmenter) — status manual
- Mercer Sphere: dünyada 298 (wiki, 1.0), MAM araştırmaları için 98, uploader/depo yapımı için 200 kalır; sınıf `Desc_WAT2_C`, stack 50. Üçüncü taraf araçtaki 298 toplamla aynı.
- Kısmi Somersloop (Manufacturer, 4 yuva, oyun ekranı): 1/4 = x1,25; 2/4 = x1,5; 3/4 = x1,75 (Docs: 1 + dolu·0,25 ile uyuşuyor; Assembler/Refinery 2 yuva için 1 + dolu·0,5). Çıkış hızı çarpanla artar, giriş aynı. Panel "Güç Yok" iken güç hep 55 MW (taban) gösterdi => kısmi dolumda güç (çıktı çarpanı² varsayımı) HENÜZ DOĞRULANMADI; çalışan makinede ekran gerekli.
- Geothermal (wiki): 31 gayzer (9 impure, 13 normal, 9 pure); ortalama 100 / 200 / 400 MW, dalgalanma 0,5x-1,5x ortalama; toplam ort. 7100 MW (3550-10650). Overclock edilemez. Güç depolama önerisi: impure 0,5, normal 1, pure 2. Planlayıcı ortalamayı kullanmalı.
- Jeneratör overclock (oyun ekranı, 3 shard %250): Coal 187,5 MW (=75·2,5), su 113 m³/dk (=45·2,5), Fuel 625 MW (=250·2,5). Güç ve su doğrusal. Yakıt tüketiminin doğrusal olduğu varsayım (yakıt koymadan görüntü), doğrulanmadı.
- Alien Power Augmenter (wiki): her biri bağımsız +500 MW; çarpan = 0,1·yakıtsız + 0,3·yakıtlı (yakıtlı = 5 Alien Power Matrix/dk); toplam = (mevcut üretim + APA·500) · (1 + çarpan). Maliyet: 10 Somersloop, 50 SAM Fluctuator, 100 Cable, 50 Encased Industrial Beam, 25 Motor, 10 Computer.
Kalan eksikler: Sink işleme hızı; Oil/Water/Fracking hız ve saflık; yakıt tüketim hızları (wiki/oyun); kısmi sloop gücü (çalışan makine); Smelter/Packager yuva çelişkisi (kullanıcı henüz bakmadı).

## Üçüncü oyun ekranı turu (tam sloop gücü, yakıt, Smelter/Packager, Shredder) — status manual
- Manufacturer çalışırken 4/4 Somersloop (x2): 220 MW = 55 · 2² (Yüksek Hızlı Bağlayıcı: giriş 210 Quickwire + 37,5 Cable + 3,75 Circuit Board /dk, çıkış 7,5/dk = 3,75·2, 16 sn). Tam dolu güç = çıktı çarpanı² ÇALIŞAN makinede doğrulandı. Kısmi dolum gücü hâlâ ölçülmedi.
- Coal Generator %250, Compacted Coal yakıtı: 17,86/dk, 187,5 MW. Docs enerji değeri Compacted Coal 630 MJ: 187,5·60/630 = 17,857 => yakıt tüketimi saat ile doğrusal (doğrulandı). Su 113 m³/dk (45·2,5).
- Smelter (Iron Ingot, 4 MW): oyunda 1 Somersloop yuvası var (x2 önizleme 30 -> 60/dk). Docs `mProductionShardSlotSize` Smelter için 0 diyor => Docs yuva değeri tek başına güvenilir DEĞİL; oyunda doğrulanmamış makineler: Foundry, Converter, Quantum Encoder (kullanıcının saydıkları: Constructor 1, Assembler 2, Manufacturer 4, Refinery 2, Particle Accelerator 4, Blender 4).
- Packager (10 MW): yuva yok (Docs 0 ile uyuşuyor).
- AWESOME Shredder (Sink): kullanıcının tabanında standart puan 1.372.234 p/dk; DNA 0 p/dk. Sink'in kendi eşya/dk üst sınırı ekranda yok (eksik).

## Dördüncü oyun ekranı turu (Foundry, Water/Oil Extractor, kısmi sloop gücü) — status manual
- Foundry (Alt: Copper Alloy Ingot): 2 Somersloop yuvası (2/2 = x2, 16 MW taban, 6 sn); Docs 2 yuva ile uyuşuyor.
- Manufacturer 2/4 sloop ÇALIŞIRKEN (Yüksek Hızlı Bağlayıcı): 123,8 MW = 55 · 1,5² => kısmi dolumda da güç = çıktı çarpanı² (doğrulandı; çıktı 5,625/dk = 3,75·1,5).
- Water Extractor: %100 = 2 m³/sn döngü = 120 m³/dk, 20 MW; %250 = 300 m³/dk, 67,2 MW (20·2,5^1,3219 = 67,1), çevrim 0,4 sn. Saflık yok (sabit normal).
- Oil Extractor (saf düğüm): %100 = 240 m³/dk, 40 MW, 0,5 sn; %200 = 480 m³/dk, 100 MW (40·2^1,3219=100); %250 = 600 m³/dk, 134,3 MW. Taban 120 m³/dk · saflık(0,5/1/2) · saat. 600 m³/dk = Mk.2 boru üst sınırı ("Maksimum Akış Hızı").
- Aşama 5 maliyeti: oyunda henüz doğrulanamaz, wiki tablosu kullanılıyor (kullanıcı kararı).
Eksik: Fracking (Resource Well Pressurizer + extractor) hız/güç/saflık; Sink eşya/dk; Converter ve Quantum Encoder yuva sayısı (oyunda).

## Beşinci tur (Resource Well, Sink, Particle Accelerator) — status manual
- Resource Well Pressurizer (wiki): 150 MW taban (saat^1,3219 ile uyuşuyor: %25 24, %50 60, %200 375, %250 503,66 MW), Extractor güç istemez, Pressurizer akıştan bağımsız tam güç çeker (standby yok). Satellite düğüm hızı %100: impure 30, normal 60, pure 120 m³/dk (%250: 75/150/300); Pressurizer saati TÜM satellite'lere uygulanır. Kuyu toplamları (%250, wiki): Nitrogen 12.000 (2/7/36 düğüm, 6 kuyu), Crude Oil 2.700 (8/6/4, 3 kuyu), Water 13.125 (7/12/36, 8 kuyu): düğüm sayısı·hız ile hesap tutuyor. Tier 8 Advanced Aluminum Production ile açılır; Extractor yükseltme 10 m head lift.
- AWESOME Sink: 30 MW, boşta güç çekmez, tek Sink üst sınırı 1.200 eşya/dk (Mk.6 bant). Eşya puan tablosu wiki'de; 18 eşyalık örnek Docs `mResourceSinkPoints` ile birebir (fark 0), yani tam kaynak Docs. Sink'lenemeyenler: Power Slug/Shard, Hard Drive, Mercer Sphere, Somersloop, Alien kalıntıları, Uranium Waste (Plutonium Fuel Rod istisna) vb.
- Docs: bant hızı Mk1 120 / Mk6 2400 (iki katı = 60 / 1200 /dk, Sink 1200 ile tutarlı); boru akış sınırı Mk1 5, Mk2 10 (m³/sn; Mk2 = 600 m³/dk, oyunda "Maksimum Akış Hızı 600" ile tutarlı).
- Değişken güç (Particle Accelerator, Plutonium Pellet, oyun ekranı 250-750 MW): Docs tarif alanları `mVariablePowerConsumptionConstant`=250 ve `Factor`=500 => aralık 250..750, ortalama 500. Bina düzeyi tahmini aralıklar Docs'ta: Particle Accelerator 250-1500, Converter 100-400, Quantum Encoder 0-2000 (tarife göre değişir; tarif alanı kullanılmalı). Sloop/overclock ile çarpım doğrulanmadı.
- Particle Accelerator 4/4 sloop yuvası (ekran).
Eksik: Converter ve Quantum Encoder sloop yuva sayısı; değişken güçlü makinelerde saat/sloop çarpımı (aralık nasıl ölçekleniyor).

## Converter ve Quantum Encoder (wiki, status manual)
- Converter: 100-400 MW, ortalama 250 MW (üçgen dalga, döngü başı %62,5, %100 ve %25 uçları); Docs bina aralığı 100-400 ile aynı.
- Quantum Encoder: ortalama 1000 MW, en çok 2000 MW; döngünün her %10'unda basamaklı: 1000, 200, 800, 1600, 1200, 1000, 1800, 400, 2000, 0,1 MW (ortalama 1000,01; Docs 0-2000 ile uyumlu). Planlayıcı ortalamayı kullanmalı; şebeke dalgalanması ayrı not.
- Sloop yuvaları (wiki bilgi kutusu, kullanıcı görüntüsü): Converter 2, Quantum Encoder 4; Docs ile uyuşuyor (2x0,5 ve 4x0,25). Her ikisi overclock edilebilir. Overclock/sloop ile değişken güç aralığının ölçeklenmesi doğrulanmadı (varsayım: tüm eğri aynı çarpanla).

## Doğrulanmış kurallar ve save alanları (17 Aralık, referans)
Kullanıcı kuralları (sohbetten): Türkçe, kısa ve dürüst. Oyundan/wiki'den gelmeyen sayıyı "doğrulandı" yazma; etiketler estimated/calculated/manual/unknown. Wiki kullanıcı için kabul edilen kaynak (topluluk wiki'si, `manual` etiketle; çelişki olursa Docs ile karşılaştır, kullanıcıya sor). Eksik ekran görüntüsünü TEK SEFERDE hepsini iste, tek tek sorma. Ham oyun dosyaları (`veri-ham/`, .sav, en-US.json) asla commit edilmez. PR yok; `claude/keen-curie-i51rb3` ve `main`'e itilir. Eski motorlar silinmez. Oyun 1.2.5.3 CL#588266, tüm ekranlar aynı sürümden (kullanıcı bildirimi).

**Dosya durumu:** `.sav` ve `en-US.json` kopyaları yalnız eski konteynerde `veri-ham/oyun/` altındaydı (gitignore, kalıcı değil). Gerekirse kullanıcıdan yeniden iste; kayıt henüz yenilenmedi (Tier 9 açılınca yeni kayıt atacak). `origin/veri/yerel-rapor` dalında faz-1 raporları (`docs/faz1/SAVE-RAPOR.md`, `DOCS-JSON-RAPOR.md`, `tools/gamedata/analyze-docs.cjs`) var, main'e birleştirilmedi (yalnız docs + araç, kod yok): kullanıcıya sorup birleştir.

**Save'den okunan alanlar (Node'da çalıştı, 5,1 MB, 3 sn, 556 MB RAM; `@etothepii/satisfactory-file-parser` 4.1.2; tarayıcıda DENENMEDİ):** `BP_SchematicManager_C.mPurchasedSchematics` (açık şematikler; Alt tarifler `Schematic_Alternate_*`; depo yükseltmeleri `Research_Alien_CentralUploadBoost_01..04_C` ve `CentralStackExpansion_01..04_C`), `FGRecipeManager.mAvailableRecipes`, `BP_ResearchManager_C.mUnclaimedHardDriveData` (20 seçilmemiş Hard Drive), `mLootedDropPods` (65), `BP_GamePhaseManager_C` (şimdiki Phase_3, hedef Phase_4), Space Elevator `InputInventory` (teslim edilen parçalar; yalnız ilk yuvalar boş görüldü, hepsi okunmadı), `FGCentralStorageSubsystem.mStoredItems` (Depot, 90 kalem), `Char_Player` envanteri ve konumu, bina alanları `mCurrentRecipe`/`mCurrentPotential`(yoksa %100)/`mCurrentProductionBoost`/`transform.translation` (cm), `levels[*].collectables` (toplananlar), düğüm saflığı hepsi Pure, `BP_GameState_C.mIsSpaceElevatorBuilt`=false (anlamı bilinmiyor, yorumlama). Saklanmayacak/dışa aktarılmayacak: `mapOptions`, `sessionName`, `saveName`, `saveIdentifier` (kişisel veri).

**Oyun ayarları bu dünyada:** Space Elevator maliyet x1, tarif maliyeti x1, güç x1, düğüm rastgeleleştirme Default, saflık All Pure, Teknik Kademe 8, süre 207:45:13. Depot şu an 60/dk ve 4 stack; hedef tam yükseltme 240/dk ve 5 stack (ağaçta 120/dk ve %500 alınmamış).

**Doğrulanmış sayısal kurallar (özet, ayrıntı yukarıdaki bölümlerde):**
- Güç = taban · saat^1,321929 · (sloop çıktı çarpanı)². Çıktı çarpanı = 1 + dolu yuva · yuva başına artış. Yuvalar: Constructor 1x1,0; Smelter 1x1,0 (oyunda doğrulandı, Docs 0 diyor, YANLIŞ); Foundry/Assembler/Refinery/Converter 2x0,5; Manufacturer/Blender/Particle Accelerator/Quantum Encoder 4x0,25; Packager 0. Sloop giriş miktarını değiştirmez, yalnız çıktıyı artırır.
- Power Shard +%50 saat, 3 shard = %250. Saat dakika hızını doğrusal, süreyi ters orantılı değiştirir (4 s %60'ta 6,7 s).
- Miner = saflık(0,5/1/2) · saat · taban (60/120/240); güç Mk1 5, Mk2 15, Mk3 45 MW. Water Extractor 120 m³/dk 20 MW; Oil Extractor 120 m³/dk · saflık 40 MW; Resource Well Pressurizer 150 MW (Extractor güç istemez), satellite hızı saflığa göre 30/60/120 m³/dk @%100. Boru Mk2 600 m³/dk üst sınır; bant Mk6 1200/dk.
- Jeneratör (hepsi saat ile doğrusal güç, su ve yakıt): Coal 75, Fuel 250, Nuclear 2500, Biomass 30 MW; Geothermal ortalama 100/200/400 MW (impure/normal/pure; 31 gayzer, overclock yok); Alien Power Augmenter: +500 MW ve çarpan 0,1 (yakıtsız)/0,3 (yakıtlı).
- Değişken güç: tarif alanı sabit+faktör (Plutonium Pellet 250-750), planlamada ortalama (Particle Accelerator tarife göre, Converter 250 ort., Quantum Encoder 1000 ort.).
- Sink: 30 MW, 1200 eşya/dk üst sınır, puan = Docs `mResourceSinkPoints`; kupon maliyeti 250·(ceil(n/3)-1)²+1000 (ilk 3 kupon 500); DNA kuponu 1000·ceil(n/3).
- Space Elevator: `shared/data/space-elevator.js` (Aşama 4 oyunda doğrulandı); Depot: `shared/data/depot.js` (15/dk ve 1 stack taban; 30/60/120/240 dk; 2/3/4/5 stack; maliyetler 3/47, 7/103, 13/151, 23/199 Mercer/SAM). Mercer Sphere dünyada 298 (98 araştırma, 200 uploader); Hard Drive 118.

## Güncelleme: Türkçe Docs dosyası alındı

- Kullanıcı Türkçe Docs dosyasını verdi: `veri-ham/oyun/tr.json` (UTF-16LE, gitignore'da, commit edilmez). `mDisplayName` Türkçe isimleri içerir (Ham Petrol, Demir Cevheri, Kömür...).
- DEVAM görevi 6 (Türkçe isimler): isimleri bu dosyadan çıkar, `tools/data/names-tr-fix.json` elle yazma. Etiket: `calculated` (oyun dosyasından).
- Kullanıcı `.sav`/`en-US.json`'ı repoda tutmaya izin verdi ama GitHub'a GÖNDERME (repo public, git geçmişi kalıcı). Dosyalar sadece `veri-ham/oyun/` altında yerel kalır. Konteyner sıfırlanırsa kullanıcıdan yeniden iste.

## Kullanıcı kararı (17 Aralık, akşam)
Uzay Asansörü faz maliyetleri: wiki tablosu (`shared/data/space-elevator.js`) TEMEL ALINIR; oyunda ilerleyince kullanıcı doğrulama/düzeltme gönderir. Faz 5 ekranı beklenmez.

## Kontrol turu (17 Aralık): denetlenmemişleri denetle
- Bağlantı denetimi, gerçek save üstünde `network.js`'ten bağımsız elle bant yürüyüşüyle sınandı. "Bağlı değil" bulgularının hepsi gerçek (konnektör save'de boş). "Bulunamadı" bulgularında yukarı akış tarandı: hiçbir üretici makineye ulaşılmadı (uçlar boş bant/bölücü girişi); sahte pozitif bulunmadı. Tek not: Motor/Stator/PCC üreticisinde bir Packager çıkışına bağlı bant var, ama Packager o ürünü üretmez, bulgu doğru.
- Telefon: Pixel 5 görünümü + 4x CPU kısıtı ile gerçek .sav içe aktarma 4,8 sn, JS hatası yok, ana iş parçacığı yığını ~10 MB. Kısıt yalnız ana iş parçacığına uygular, ayrıştırma worker'da. Gerçek telefon RAM'i HÂLÂ ölçülmedi (masaüstü Chromium süreci +~370 MB idi; düşük RAM'li telefonda sorun çıkabilir).

## Su (18 Aralık)
- `shared/data/water.js`: `assets/harita-biyom.jpg` renk eşiğinden 100x100 su maskesi (estimated; biyom renkleriyle karışma payı var, Blue Crater gibi). `W.waterNear(x,y)` en yakın göl/deniz uzaklığı (m).
- `sites.layout`: su borusu taşıma maliyetine girer; her modül kendi suyunu çıkarır (net su, brüt kullanıma orantılı), `m.water = {perMin, extractors100, extractors250, pipes, distKm}`.
- Doğrulanmadı: göl çıkarıcı sınırı, 9 m derinlik şartı, Water Extractor %250 = 300/dk (kullanıcı beyanı), Mk.2 boru 600/dk.

## Fazla üretim → Depot → Sink (18 Aralık)
- `shared/core/overflow.js` `assign(plan, modules, dp, stock)`: tam sayı yerleşim artığı üretici paylarına göre modüllere dağılır; `m.surplus = {items(Depot yükleyici/dolma), sinks, sinkMW, solidPerMin, blocked}`. Sink sayısı = katı fazla ÷ 1200 (Depot dolunca tamamı Sink'e gider, hat tıkanmaz). Sıvı/puansız fazla Sink'e gidemez: kartta uyarı.
- Doğrulanmadı: taşan akışı ayıran bina (Overflow Splitter) adı/kademesi veride yok; Sink 30 MW/1200 dk manual.

## Tavan ve bant verimi (18 Aralık)
- `state.siteCap` (varsayılan 3): fabrika başına makine tavanı = siteCap × toplam/K. `state.beltPct` (varsayılan 100): bant hızı çarpanı, `logistics.setDerate`; 98 ≈ 1180/dk kullanıcı deneyimi (manual, Docs değeri 1200). Boru etkilenmez.
- Uzun hatta tren: lojistik karşılaştırması bant/boru/kamyon/tren/dron arasında mesafe ve hıza göre zaten öneriyor.

## Şartname karşılaştırması (18 Aralık)
- Eklendi: fabrika başına 3 alternatif konum (toplam taşıma yükü farkı % + su uzaklığı), genişleme payı (%250 yerel kapasite - ihtiyaç).
- Yok / yapılamıyor: arazi-yükseklik-inşaat alanı (veri yok), pompa/yükseklik sınırı, ara depo/tampon boyutu, tren istasyon süreleri gerçek ölçüm, per-ürün stok hedefi ve geri doldurma süresi, save'den mevcut fabrika/makine/tarif okuma (yalnız şematik, envanter, Depot, faz okunuyor; tarayıcıda denenmedi).

## Depot yeri + kurulum özeti (18 Aralık)
- `state.depotWhere` ('hub' | 'factory'): `overflow.depotWhere` Depot'a ayrılan ekstra üretimi merkezde ya da üreten fabrikada yükler (`m.depotExtra`); 'factory'de merkeze giden bağlantı o kadar azalır ve taşıma önerisi yeniden hesaplanır. Merkez yoksa en çok üreten modül.
- Modüller sekmesinde "Kurulum özeti" tablosu: yer, hücre, makine, MW, ne nereye (km, taşıma), Depot, Sink.
- Düzeltildi: `sites.js` best hücresi `caps` taşımıyordu; save ile bir hammaddenin seçili olmayan hücreden taşınması hesabı çökertiyordu (UI testi bunu eski/stale görünümle gizlemişti, test artık `#depotWhere` bekliyor).

## Kurulum Rehberi (18 Aralık)
- `shared/core/guide.js` `build(res, nm)`: modülleri A, B, C... (merkez M) harflendirir; yön ızgara hücresinden ("sağ üst"); her bağlantı için "eşya X/dk: araç ile, km. neden" cümlesi.
- Yeni sekme "Kurulum Rehberi" (`rehber`, oyun sonu tek tuşu buraya açar): yer listesi, tıklayınca o yerin şeması (`flowSvg(sub)`, gelen eşyalar "gelir:", giden "gider:"), gelen/giden bağlantılar (karşı uca göre gruplu), Depot/Sink, makine listesi.
- Yön: sabit 7x6 ızgara, üçte bir eşikleri. Taşıma kuralı logistics.recommend (hız >= 240/dk ya da >2,5 km tren) olduğu gibi; kısa mesafede tren önermesi bu kuraldan gelir.

## Kurulum sırası = oyun ilerlemesi (18 Aralık)
- `guide.build`: her tarif ve bina için açılış Tier'ı (Milestone tier; Tutorial/Custom = 0; MAM ve Hard Drive alternatifi Tier'sız, not düşülür). Modül `start` (ilk aşama) ve `need` (son aşama) Tier'ı; harfler `start`'a göre artar (A = en erken kurulabilen), merkez M sonda.
- Rehber detayında "Kurulum aşamaları": hangi Tier'da hangi tarif/makine eklenir. Kapsam: Tier'a bakar; faz/Space Elevator ve oyuncunun gerçek açılmış şematikleri (save) sıralamaya girmiyor.

## Enerji takvimi (18 Aralık)
- `guide.build().power`: Tier Tier eklenen MW (aşama MW'si = tarif+çıkarıcı powerMW), kümülatif MW, o Tier'da açık santrallerden öneri (kural manual: >2500 MW ve Nükleer açıksa Nükleer, yoksa Fuel, Kömür, Biomass), adet, yakıt/dk, yakıtın çıkarıldığı fabrika.
- Bilinen sınır: santral yakıtı planın hammaddesine EKLENMİYOR (ayrıca çıkarılmalı); Fuel/Nükleer yakıtı planda üretilmiyorsa "ayrı kurulmalı" yazar; nükleer atık yok; santral yeri yalnız yakıt hammaddesinin çıkarıldığı fabrika.

## Kurulum programı (oyuncunun durumuna göre) (18 Aralık)
- `guide.build(res, nm, unlockedList, playerTier)` → `program`: Tier Tier adımlar; her adımda önce açılacak Milestone'lar (`toUnlock`, maliyetiyle), o anda kurulabilecek yapılar (modül başına), eklenen MW ve santral önerisi. Açık/kapalı: save'den açık şematikler varsa onlar, yoksa `state.playerTier` (kullanıcı seçer, varsayılan 0).
- Hard Drive/MAM tarifleri satırda ⚠ ile işaretlenir (save varsa açık/kapalı). Bilinen sorun: planlayıcı varsayılan olarak alternatif tarifleri açık sayıyor, bu yüzden erken Tier'larda çok alternatif çıkabilir; "yalnız standart tarif" ya da save yükleme bunu kısıtlar.
- Hesaba KATILMAYAN: eldeki envanter/stok (inşaat malzemesi), oyuncunun mevcut fabrikaları, Space Elevator fazı.

## Oyun sonu hedefleri mantığı (18 Aralık)
- Hedef = Uzay Asansörü kalan parçaları (`endgame.remaining`: çalışılan fazdan faz 5'e, teslim edilenler düşülür) ÷ süre (dk) + isteğe bağlı kalan Milestone maliyetleri (`endgame.milestones`: açık olmayan Milestone şematiklerinin maliyeti; save varsa açık şematikler, yoksa oyuncunun Tier'ı). Hız = adet ÷ süre (kullanıcı tercihi). Depot ekstra yalnız asansör parçalarına uygulanır.
- Seçilen faz yükseldikçe hedef türü azalır (Faz 4-5 = 7 parça türü, Faz 5 = 4). Oyuncunun Tier'ı seçildiyse (save yoksa) çalışılan faz en az o Tier'ın fazı olur.
- Kapsam dışı: MAM araştırma maliyetleri, Depot yükseltmeleri (Mercer/SAM), santral/bina inşaat malzemesi, stok hedefleri.

## Aşama aşama boyutlandırma (18 Aralık)
- `endgame.sizing({stageMin:120, buildMin:600, ...})`: aşamalar = Asansör fazları, HUB Tier Milestone'ları, Tier'a göre inşaat (`endgame.buildCosts(plan, ekstra%)`: planlanan makinelerin yapım malzemesi, makinenin açıldığı Tier'a göre; bant/boru/santral/direk dahil DEĞİL). Eşya hızı = en büyük aşamanın ihtiyacı ÷ pencere (Asansör/Milestone 120 dk, inşaat 600 dk) + Depot dolumu ((5 stack × stack boyutu − save'deki stok) ÷ 120). Fabrika en büyük aşamaya göre kurulur; aşamalar ardışık sayılır.
- "Oyun sonu planını kur" bunu kullanır: ilk geçişte inşaatsız plan çıkar, makine maliyetinden inşaat aşamaları eklenip ikinci geçiş yapılır (tek yineleme, yaklaşık). Seçili tariflerle üretilemeyen hedefler ayıklanır ve uyarıda yazar. Rehberde "Üretim hızları nereden geliyor?" tablosu (state.sizing).
- Sonuç büyüklüğü (Tier 0'dan, 120/600 dk): ~11.000 demir cevheri/dk (kullanıcının tahminiyle uyumlu) ama ~144 GW; süreler büyütülünce hızlar küçülür. Süre değerleri kullanıcı tercihi, "ideal" oyuncuya göre değişir.

- İnşaat penceresi artık kurma hızından: `qBuildPace` (saatte makine, varsayılan 30, manual varsayım) → buildMin = ilk geçiş plan makine sayısı ÷ hız × 60. Ölçüm: hız 30/60/120 makine/saat için güç ~140 GW, demir cevheri ~10.3-10.5k/dk (yani inşaat penceresi sonucu neredeyse değiştirmez; güç/ham madde asıl olarak Asansör fazlarının aşama süresinden gelir: 120 dk=141 GW, 240=70, 480=35, 960=17).

## Haritada fabrika rozetleri
- Kare işaret kaldırıldı. Fabrika/maden noktası, ham madde ikonlarıyla (en çok 3) rozet olarak çizilir; merkez turkuaz "M" dairesi.
- Etiket kısa: "Demir madeni", "Bakır fabrikası", "Montaj merkezi". Tam ad tooltip'te (`m.name`). Kod: `vMap()` içinde `SFIcons.glyph` + `C.modules.FAM`.
- Toplanabilir konumları save ile doğrulandı (667 nesne, ortanca 47 cm). Su maskesinde kalan 18 nokta sığ kıyı/gölet, hata değil.

## Site kabuğu sadeleştirildi
- Eski Oto-Pilot/Kokpit sekmeleri gizli (`hidden`), `autopilot/` ve `cockpit/` yalnız `tests/core-vs-old` karşılaştırması için duruyor. Kök dizindeki 3 eski tek-dosya HTML silindi.
- Çift başlık ve "çekirdek" yazıları kaldırıldı; kabuk sekme çubuğu gizli, planlayıcı doğrudan açılır.
- Fabrika adları kısa: "Demir fabrikası · X5Y3".

## Tam sekme taraması (save'li/save'siz, plan, TR/EN/Basit)
- 16 sekme x 5 senaryo: NaN/undefined/boş sayfa/JS hatası yok.
- Düzeltilenler: Hard Drive sekmesi save varken "bilinmiyor" diyordu (artık save'den); Fabrika Yerleşimi uydu zeminli; "veri bekliyor" rozeti artık plan/save varken kalkar; denetim etiketleri Türkçe (Uygun/Uyarı/Eksik); harita notu güncel; Ana Panel başlığı save'den + elle.
- Bilinen: "HARD DRİVE" büyük harf noktası (lang=tr CSS), kozmetik.

## Gece turu (bant/boru malzemesi)
- `logiMat(modules)` (planner/app.js): bant/boru seçilen bağlantıların malzemesi inşaat toplamına eklendi; tren/kamyon/drone yolu, direk, yükseltici yok. Test: "inşaat malzemesine bant/boru eklendi".
- "HARD DRİVE" noktalı İ: chip etiketleri `lang="en"`.
- YAPILMADI (bilerek): santral yakıtını LP'ye/ham toplama katmak (tabloda zaten Yakıt /dk var, LP'yi değiştirir, riskli); kurulu makine çıktısını hedeften düşmek (anlamı belirsiz); FModel/arazi/azot/oyun içi ölçüm (dış veri gerekir).

## Kullanıcı kararları (19 Aralık): kurulu fabrikalar, santral yakıtı, yapım şeması
- **Santral yakıtı plana dahil (şart):** `freedom.compute` -> `st.fuelInPlan` (varsayılan true), `st.fuelGen` ('auto': toplam güç 3 GW üstü Nükleer, altı Kömür; Kömür/Yakıt/Nükleer seçilebilir). Güç -> santral adedi -> yakıt+su hedefi döngüsü LP ile (6 tur), sonra tek yerleşim hesabı. Sonuç `c.fuel`. Nükleer atık modellenmedi. Arayüz: `#qFuelGen`. Test: `tests/core-fuel.test.js`.
- **Kurulu fabrikalar eşya bazlı:** Rehber'de "Save'deki fabrikalarım plana katılsın mı?" tablosu (`haveCard`, `saveProd`): save'deki tarif çıktısı /dk (saat dahil) ve her eşya için Say kutusu; sayılan eşya `state.have` ile plandan düşer. "Hepsini say / Hiçbirini sayma". Başka işe gidip gitmediğini bilemez.
- **Yapım şeması:** Rehber'deki tarif listesi yerine her fabrika/aşama için `buildCard`: soldan sağa kutu zinciri (makine adedi, çıktı, hız) + numaralı adımlar (makine, tarif, girdi nereden, çıktı nereye). `guide.build` aşamalara `ids` ekler.

## Fabrika Paneli (sade yapım şeması)
- Yeni sekme `fabrika` (`vFab`): fabrika düğmeleri + tek fabrikanın tüm yapım şeması. Haritadaki fabrika rozetine (`data-fac`) ya da Rehber kartındaki "Fabrika paneli" düğmesine tıklayınca açılır.
- `buildCard`: kutu zinciri (N × makine, çıkan eşya, hız) + tek satırlık adımlar ("N × makine kur, hızı %X yap, tarif: Y, çıkanı Z'ye yolla"). Girdi/çıktı hızları "ayrıntı" altında. Ayrıntılı akış şemasına düğme var.

## 19 Aralık: Tier 9 varsayımı, toplam boyutlandırma, külfet, Depot fabrikada (kullanıcı kararı, sırayla yapıldı)
- **Doğrulama:** `endgame.milestones` toplamı wiki "Total materials needed" ile 32 kalemde uyuşuyor; tek fark Tier 0 HUB (veride `Tutorial`, tier'sız) bizde sayılmıyordu, `mileTier` ile Tier 0 oldu. Test: `core-endgame.test.js`.
- **Boyutlandırma:** `sizing({totalMode})` hız = tüm aşamaların toplamı ÷ toplam pencere (hat bir kez kurulur, oyun sonuna yeter). UI `#qTotal` (varsayılan açık), `#qAllOpen` Tier 9 varsayımı (varsayılan açık: faz 1'den, tüm Milestone, teslimat/ilerleme yok sayılır; `state.allOpen` alt tarifleri de açar; save'deki stok ve kurulu makine yine düşer). `szBase` (planner/app.js).
- **Alternatif eşiği (`planner.pruneAlts`):** kazanç ÜRÜN düzeyinde (alternatifin ana çıktısı için 1/dk tek hedef planı; ilk sürümde tüm plana oranlıyordu, büyük planda hepsini eliyordu, düzeltildi). Eşik = max(%10, 0,025 × külfet); külfet = eklenen tarif sayısı + 2 × yeni makine türü + 3 × yeni hammadde türü (standart plana göre yeni olanlar; ağırlıklar manual tahmin). Makine artışını karşılamayan elenir. `plan.pruned` {gain, machInc, burden, need}.
- **Depot fabrikada (`state.depotWhere='factory'`):** `sites.layout({noHub})` merkez kurmaz; hedef ürünler (katı) üretildiği fabrikadan Depot'a yüklenir (`overflow.depotWhere`, hedef hız `m.depotExtra`'a eklenir).
- **Ölçüm (oyun sonu, 340 dk, Tier 9 varsayımı):** eski (tepe aşama + merkez) 2499 makine / 77,4 GW / 8 fabrika+merkez; yeni (toplam + Depot fabrikada) 1123 makine / 34,3 GW / 7 fabrika, merkez yok. Alternatif 13/80 tarif. Eşik 0'da (tüm alternatifler) 459 makine / 18,9 GW ama demir 165 (basit olmayan zincirler).
- **Hard Drive alternatif Tier'ı (kullanıcı: tarifler Tier listesine göre açılıyor):** `guide.altTier(id)` = {tier (girdilerin en erken yolu: Milestone, Docs'ta 'Custom' ama Tier'lı Schematic_N-x-x, ya da MAM = Tier 1 + mam bayrağı), buildTier (makine de açık), ok}. Wiki ile uyuşuyor: Electric Motor Tier 8, Rigor Motor Tier 4 + MAM Quartz (makine Manufacturer Tier 6, buildTier 6). Tür 'Tier'ımı önemse' (`#qAllOpen` kapalı, `state.allOpen===false`, save yok): planlayıcı yalnız buildTier <= playerTier olan alternatifleri kullanır (`freedom.altsByTier`). Standart tarifler Tier'a göre kısıtlanmaz. Türetilmiş, oyunda doğrulanmadı.
- **Açık:** külfet ağırlıkları ve %10 eşiği manual; erken oyun geçici kurulum/yerinde tarif değişimi (Tier'a göre yükseltme noktası) kodlanmadı, plan yalnız bitmiş tasarımı verir.
