// Sayfanın İngilizcesi. Yazılar kodda Türkçedir; EN seçilince ekrandaki her yazı ve ipucu bu sözlükle çevrilir, sayılar İngilizce biçime döner (1.787,4 → 1,787.4; %250 → 250%).
// Anahtar kalıptır: sayı §, eşya/makine/tarif adı @, böyle adların listesi ¤ ("Silica (#31), Water (#2) ve Fuel (#4)"). Çeviride §2 ya da @1 sırayı değiştirir, {s} önceki sayı 1 değilse çoğul ekidir.
// Tam karşılığı olmayan yazı noktalama işaretlerinden bölünüp parça parça çevrilir. Karşılığı bulunmayan Türkçe kalır ve SFEN.miss'e yazılır; tarayıcı testi bunu boş ister.
(function (g) {
  const DICT = `
Fabrika Planlayıcı ⇒ Factory Planner
Satisfactory §.§.§.§ Fabrika Planlayıcı ⇒ Satisfactory §.§.§.§ Factory Planner
Satisfactory §.§.§.§ · veri: ⇒ Satisfactory §.§.§.§ · data:
estimated · §.§.§.§ (kaynak ve çapraz denetim: shared/data/KAYNAKLAR.md) ⇒ estimated · §.§.§.§ (sources and cross-checks: shared/data/KAYNAKLAR.md)
Hangi plan ⇒ Which plan
Ana plan ⇒ Main plan
Ek fabrika ⇒ Extra factory
Uzay Asansörü, Milestone ve inşaat malzemeleri ⇒ Space Elevator, Milestone and building materials
Ana planın depolamadığı her şey: silah, paketli sıvı, nükleer, @. Ana plandan bağımsızdır. ⇒ Everything the main plan does not store: weapons, packaged fluids, nuclear, @. Independent of the main plan.
Bölümler ⇒ Sections
Plan ⇒ Plan
Yapım şeması ⇒ Build diagram
Harita ⇒ Map
⚙ Planı değiştir ⇒ ⚙ Change the plan
Planı değiştir ⇒ Change the plan
Fabrika büyüklüğü, elektrik, @ sayısı, elle hedef ⇒ Factory size, power, number of Somersloops, manual targets
Save yükle ⇒ Load save
Kullandığın madenler ve elindekiler hesaba katılır, plan kendini yeniler ⇒ Your miners and stock are taken into account and the plan updates itself
Eşya adı dili ⇒ Language
Basit görünüm ⇒ Simple view
Ayrıntılı görünüm ⇒ Detailed view
Basit: yalnız sonuç. Ayrıntılı: formül, gerekçe, notlar. ⇒ Simple: results only. Detailed: formulas, reasons, notes.
Planı dışa aktar ⇒ Export plan
Plan yükle ⇒ Import plan
Sıfırla ⇒ Reset
Emin misin? Tekrar tıkla ⇒ Are you sure? Click again
Her şeyi sıfırlar: plan, hesaplar, ayarlar, save; başlangıç ekranına döner ⇒ Resets everything (plan, calculations, settings, save) and returns to the start screen
Durum çubuğu ⇒ Status bar
Plan ayarları ⇒ Plan settings
Plan hazır gelir. Bir ayarı değiştirirsen kendini yeniler. ⇒ The plan comes ready. Change a setting and it updates itself.
§. Oyunu baştan sona planla ⇒ §. Plan the whole game
Açık: § fazın ve bütün Milestone'ların ihtiyacı, tüm tarifler açık sayılır. Kapalı: yalnız kaldığın yerden sonrası. ⇒ On: covers all § phases and every Milestone, with all recipes unlocked. Off: only what comes after your current progress.
Kaldığın yer ⇒ Your progress
Save yüklüyse oradan okunur. ⇒ Read from the save if one is loaded.
Faz § (Tier §) ⇒ Phase § (Tier §)
Faz § (Tier §-§) ⇒ Phase § (Tier §-§)
Faz § (Tier §-§ oyuncusu) ⇒ Phase § (Tier §-§ player)
Bir stack kaç dakikada dolsun? ⇒ How many minutes to fill one stack?
Her eşyadan bir stack (MAM daha çok istiyorsa o kadar) bu sürede birikir. Kısa süre = daha büyük fabrika. ⇒ One stack of every item (more if the MAM asks for more) builds up in this time. Shorter time = bigger factory.
§. Fabrika ne kadar büyük olsun? ⇒ §. How big should the factory be?
Dakikada kaç @ çıksın? Diğer bütün eşyalar buna oranlanır: § yazarsan hızlar yarıya iner, fabrika küçülür, teslimat iki kat sürer. ⇒ How many @ per minute? All other items scale with it: enter § and every rate halves, the factory shrinks and deliveries take twice as long.
§. Elektrik nereden gelsin? ⇒ §. Where should power come from?
Seçtiğin santralin yakıtı ve suyu da plana eklenir. ⇒ The fuel and water of the generator you pick are added to the plan.
Otomatik (önce Kömür, sonra Yakıt, son çare Uranyum) ⇒ Automatic (Coal first, then Fuel, Uranium as a last resort)
Kömür santrali ⇒ Coal generator
Yakıt (@) santrali ⇒ Fuel generator
Nükleer (atık hesaba katılmaz) ⇒ Nuclear (waste not included)
Hesaba katma (elektriğim hazır) ⇒ Leave it out (I already have power)
§. Kaç @ kullanayım? ⇒ §. How many @s may it use?
Sistem en çok kazandıran yerlere takar; § = hiç kullanma. ⇒ The planner puts them where they save the most; § = use none.
En çok § (haritada § var, §'si araştırmaya gider). Sistem bina sayısını en çok azaltan yerlere takar; kartlardan değiştirebilirsin. § = hiç kullanma. ⇒ At most § (the map has §, § go into research). The planner puts them where they remove the most buildings; you can change that on the cards. § = use none.
Hazır seçenekleri karşılaştır (yavaş) ⇒ Compare the presets (slow)
§ hazır seçeneği ayrı ayrı hesaplar; dakikalar sürebilir ⇒ Calculates § presets one by one; this can take minutes
İnce ayar (isteğe bağlı) ⇒ Fine tuning (optional)
Madenci, su ve santral ⇒ Miners, water and generators
, kömür sınırı ⇒ , coal limit
Değişince plan kendini yeniler. ⇒ The plan updates itself when this changes.
Madenci hızı ⇒ Miner clock speed
Hızlı madenci = daha az maden noktası, daha çok @. ⇒ Faster miners = fewer resource nodes, more @s.
§ (shard yok) ⇒ § (no shards)
§ (§ shard/madenci) ⇒ § (§ shard{s} per miner)
§ (§ shard) ⇒ § (§ shard{s})
Santral hızı ⇒ Generator clock speed
Hızlı santral = daha az santral binası. Güç ve yakıt aynı oranda artar. ⇒ Faster generators = fewer buildings. Power and fuel rise at the same rate.
En çok kaç kömür santrali? ⇒ At most how many coal generators?
§ hıza göre; § hızda aynı gücü § yerine § santral verir. Yalnız elektrik "otomatik" iken; kalan güç Yakıt santralinden gelir. ⇒ Counted at §; at § the same power takes §4 generators instead of §3. Only when power is "automatic"; the rest comes from Fuel generators.
Kaç güç artırıcı? (@) ⇒ How many power augmenters? (@)
Her biri § MW verir ve toplam gücü § artırır. @ ile beslenirse artış § olur, ama plan beslemez: Matrix zinciri kazandırdığından çok makine ister. Tanesi § @, araştırması § @; §. sorudaki sayıdan düşülür. ⇒ Each gives § MW and raises total power by §. Fed with @ the bonus is §, but the plan does not feed it: the Matrix chain costs more machines than it saves. Each takes § @s and the research §; both come out of the number in question §.
Fabrikaların yeri ⇒ Factory locations
kaç fabrika, tren, Depot ⇒ number of factories, trains, Depot
Fabrika sayısını program seçsin ⇒ Let the planner pick the number of factories
Haritaya bakarak seçer. Kapatırsan sayıyı aşağıda kendin verirsin. ⇒ It decides from the map. Turn it off to set the number yourself below.
Bir fabrikada en çok makine ⇒ Most machines in one factory
Otomatik seçimde sınır. Küçük sayı = daha çok, daha küçük fabrika. Merkez bu sınıra girmez. ⇒ Limit for the automatic choice. Smaller number = more, smaller factories. The hub is exempt.
En çok kaç fabrika? ⇒ At most how many factories?
Merkez hariç. ⇒ Not counting the hub.
Depot'a nerede yüklensin? ⇒ Where should items go into the Depot?
@ yükleyicilerinin yeri. ⇒ Where the @ Uploaders stand.
Merkezde (her şey merkeze akar) ⇒ At the hub (everything flows there)
Üretildiği fabrikada (merkez kurulmaz; her ürün üretildiği yerden Depot'a yüklenir) ⇒ At the factory that makes it (no hub; each product is uploaded where it is made)
Tren süresine ek pay (%) ⇒ Extra train time (%)
Eğim, sinyal ve duruş için. Varsayım, oyunda ölçülmedi. ⇒ For slopes, signals and stops. An assumption, not measured in game.
Bu gruptakiler değiştirince hemen uygulanır. ⇒ Settings in this group apply at once.
Katı malzemeler tek merkezde işlensin ⇒ Process solids in one hub
Ham petrol ve azot yine kaynağında işlenir. Kapalı: her hammadde ailesi ayrı fabrika. ⇒ Crude oil and nitrogen are still processed at the source. Off: a separate factory per resource family.
Hepsi tek fabrika olsun ⇒ Everything in one factory
Yalnız fabrika sayısı § iken etkili. ⇒ Only works when the number of factories is §.
Makineler ve tarifler ⇒ Machines and recipes
hız, alternatif tarif, amaç ⇒ clock speed, alternate recipes, goal
Tarifler neye göre seçilsin? ⇒ What should decide the recipes?
Aynı eşyanın birden çok tarifi varsa hangisi tercih edilsin. "En az güç" makineleri §'ün üstüne çıkarmaz. ⇒ Which recipe to prefer when an item has several. "Least power" never overclocks machines above §.
En az bina (makine + santral) ⇒ Fewest buildings (machines + generators)
En az kıt kaynak (haritaya göre) ⇒ Least scarce resources (by the map)
En az hammadde (eşit ağırlık) ⇒ Least raw material (equal weight)
En az güç ⇒ Least power
En az makine ⇒ Fewest machines
Alternatif tarifler ⇒ Alternate recipes
@ ile açılan tarifler kullanılsın mı? ⇒ Use the recipes unlocked with @s?
Hepsi açık ⇒ All unlocked
Hiçbiri açık değil ⇒ None unlocked
Yalnız standart tarifler ⇒ Standard recipes only
Alternatifleri tamamen kapatır. ⇒ Turns alternates off completely.
Makineler en çok kaç % hızlansın? ⇒ Highest clock speed for machines (%)
Sistem her makineye en az bina isteyen hızı seçer, bu sınırı aşmaz. § = makinelere @ takma. Tek makineyi kartından ayarlayabilirsin. ⇒ The planner gives each machine the speed that needs the fewest buildings, never above this limit. § = no @s in machines. You can set single machines on their cards.
Son makineyi hızlandır ⇒ Overclock the last machine
§ × § + § × § yerine § × § + § × §. Bir makine az, @ ister. ⇒ § × § + § × § instead of § × § + § × §. One machine less, needs @s.
Hepsi aynı hızda çalışsın ⇒ Run them all at the same speed
Kesirli makine yerine hepsi biraz yavaşlar; daha az elektrik. ⇒ All slow down a little instead of one partial machine; less power.
Açık şematik yükle (save'den) ⇒ Load unlocked schematics (from a save)
Save okunmadı: açık/kapalı durumu bilinmiyor. ⇒ No save read: what is unlocked is unknown.
Miktar hesabı ⇒ Amounts
Milestone, inşaat payı, süre ⇒ Milestones, building materials, time
güç çarpanı, düğüm saflığı ⇒ power multiplier, node purity
Milestone malzemelerini de üret ⇒ Make Milestone materials too
MAM'ın istediği ara parçalar da girer. Kapalı: yalnız Uzay Asansörü parçaları. ⇒ Includes the parts the MAM asks for. Off: Space Elevator parts only.
§. soru § iken etkili. Kapalı: her faz için ayrı boyut. ⇒ Works when question § is §. Off: a separate size for each phase.
Hatları bir kez, toplam ihtiyaca göre kur ⇒ Build each line once, sized for the total need
Kendi yapıların için ek malzeme (%) ⇒ Extra materials for your own builds (%)
Planda olmayan süs, yol, bina için inşaat listesine eklenir. ⇒ Added to the building list for decoration, roads and buildings outside the plan.
Bir faz kaç dakikada bitsin? ⇒ How many minutes per phase?
§. soru § iken hızı bu belirler. ⇒ Sets the rates when question § is §.
Uzay Asansörü maliyet çarpanı ⇒ Space Elevator cost multiplier
Oyun ayarında değiştirdiysen yaz; normal oyun = §. Save yükleyince oradan okunur. ⇒ Enter it if you changed it in the game settings; normal game = §. Read from the save when you load one.
Güç çarpanı ⇒ Power multiplier
Oyun modunda elektrik tüketimi değiştiyse yaz; normal oyun = §. Save yükleyince oradan okunur. ⇒ Enter it if your game mode changes power use; normal game = §. Read from the save when you load one.
Varsayılan düğüm saflığı ⇒ Default node purity
İlk tahmin için. Haritadaki gerçek düğümler seçilince onların saflığı geçerli olur. ⇒ For the first estimate. Once real nodes on the map are picked, their purity counts.
Saf değil (×§) ⇒ Impure (×§)
Normal (×§) ⇒ Normal (×§)
Saf (×§) ⇒ Pure (×§)
Varsayılan çıkarıcı hızı (%) ⇒ Default extractor clock speed (%)
İlk tahmin için; su çıkarıcılar dahil. ⇒ For the first estimate; includes water extractors.
Elle hedef ekle ⇒ Add a manual target
tek bir eşya planla ⇒ plan a single item
Oyun sonu eşyası ⇒ Endgame item
Herhangi eşya ⇒ Any item
Seç… ⇒ Choose…
örn. @ ⇒ e.g. @
+ Hedef ekle ⇒ + Add target
Hedefler ⇒ Targets
Hedef listesi (§) ⇒ Target list (§)
Hedef /dk ⇒ Target /min
@ hedefini kaldır ⇒ Remove the @ target
Yalnız Uzay Asansörü parçalarını ekle ⇒ Add only the Space Elevator parts
Yukarıdaki kaldığın yer ve faz süresiyle, fabrika kurmadan yalnız hedefleri yazar ⇒ Writes only the targets, using your progress and phase time above, without building factories
Faz maliyetleri wiki tablosundan (manual; yalnız faz § oyunda doğrulandı). Save dosyanı Harita sekmesinden yükle. ⇒ Phase costs come from the wiki table (manual; only phase § was checked in game). Load your save file on the Map tab.
Save yüklenince otomatik dolacak ⇒ Filled in once a save is loaded
Save dosyası ⇒ Save file
Dosya seç ⇒ Choose file
Henüz dosya seçilmedi. ⇒ No file chosen yet.
.sav dosyasını buraya bırak ⇒ Drop the .sav file here
Dosya tarayıcı dışına gönderilmez ve değiştirilmez; yalnız okunur (Web Worker). Oturum/kayıt adı ve kimlik bilgisi kaydedilmez. ⇒ The file never leaves the browser and is not changed, only read (Web Worker). Session name and identity are not stored.
Açık olanlar: bilinmiyor (save yüklenmedi) ⇒ Unlocked: unknown (no save loaded)
Hangi tariflerin/binaların açık olduğu bilinmiyor (save okunmadı): yol haritasındaki kilit durumları "bilinmiyor" görünür. ⇒ Which recipes and buildings are unlocked is unknown (no save read): the roadmap shows them as "unknown".
bilinmiyor ⇒ unknown
Uyarılar ⇒ Warnings
ℹ § not ⇒ ℹ § note{s}
⚠ § uyarı ⇒ ⚠ § warning{s}
Kapat ⇒ Close
hepsi ⇒ all
hesaplanan ⇒ calculated
ya da ⇒ or
ve @ ⇒ and @
Plan üretim hedefi ⇒ Plan target
Plan gücü ⇒ Plan power
Planlı modül ⇒ Planned modules
Son analiz ⇒ Last calculated
Plan hammadde (katı) ⇒ Plan raw material (solid)
Güç (plan, modül başına MW) ⇒ Power (plan, MW per module)
Kaynak dağılımı (katı, plan) ⇒ Resource split (solid, plan)
Alt analiz panelleri ⇒ Lower analysis panels
Makine ve madenci ⇒ Machines and miners
Ortalama güç ⇒ Average power
En yüksek güç ⇒ Peak power
Pompa gücü (dahil) ⇒ Pump power (included)
@ net güç ⇒ @ net power
Güç artırıcı ⇒ Power augmenter
Santral ⇒ Generators
Fabrika ⇒ Factories
Merkez ⇒ Hub
Montaj merkezi ⇒ Assembly hub
Bu plan nedir? Neden § fabrika ve bu kadar az makine? ⇒ What is this plan? Why § factories and so few machines?
Bu fabrika ne yapar? ⇒ What does this factory do?
Ne üretir: ⇒ What it makes:
§ eşyayı (Faz § ile Faz § arası asansör teslimleri, Milestone'lar ve MAM'ın istediği ara parçalar; Tier § varsayımı) sürekli akışla üretir; her eşyanın hızı ve süresi "Çıkış eşyaları" tablosundadır. Fazlalık Depot'a (hızı elle ayarlanır) ya da @'e gider. Sonunda elinde: § makine ve madenci, § GW ortalama güç ve bu liste olur. ⇒ § items in a steady flow (elevator deliveries from Phase § to Phase §, Milestones and the parts the MAM asks for; Tier § assumed). The rate and time of each item are in the "Output items" table. The surplus goes to the Depot (you set the rate) or the @. In the end you have § machines and miners, § GW average power and this list.
Neden § fabrika: ⇒ Why § factories:
Katı malzemeler tek merkezde toplanır; ham petrol ve azot gibi akışkanlar taşınması zor olduğu için kaynağının yanında işlenir. Merkez kendi içinde üretim hatlarına (demir, çelik, bakır, elektronik...) ayrılır; her hattın ayrı şeması vardır. Gelişmiş ayarlardaki "Merkez + uydu" kutusu kapatılırsa ham madde ailesine göre bölünür. Her fabrika kendi yakınındaki madenleri kullanır, gerisini diğer fabrikalardan alır (kutudaki "Fab B" gibi etiketler). ⇒ Solids come together in one hub; crude oil and nitrogen are hard to move, so they are processed next to their source. The hub is split into production lines (iron, steel, copper, electronics...), each with its own diagram. Turn off "Process solids in one hub" to split by resource family instead. Each factory uses the nodes near it and gets the rest from the others (labels such as "Fab B" in the boxes).
Neden bu kadar az makine: ⇒ Why so few machines:
aynı üretim @'suz ve § hızda § üretim makinesi isterdi, planda § var (madenci ve santral hariç). Üç neden: ⇒ the same output without @s at § speed would take § production machines; the plan has § (not counting miners and generators). Three reasons:
§. @ yavaş değildir: tek @ § hızda dakikada § tane yapar. ⇒ §. @ is not slow: one @ at § makes § per minute.
§. @'la §'ye çıkan makine § makinenin işini yapar: § makine kalır. ⇒ §. With @s at § one machine does the work of §: § machines remain.
§. § @ zincirin son halkalarında çıktıyı iki katına çıkarır, altındaki her şey yarıya iner. Art arda üç halkada bu § kattır. ⇒ §. § @s double the output at the end of the chain, so everything below halves. Three links in a row make that § times.
Karşılığı güçtür: ortalama § GW. ⇒ The price is power: § GW on average.
Sayılar oyun dosyasındaki tariflerden hesaplandı, plan oyunda denenmedi. ⇒ The numbers are calculated from the recipes in the game file, the plan has not been tried in game.
Güç formülü oyunla sınandı: oyunun bir kayda yazdığı § çalışan makinenin gücüyle aynı (§'inin hızı değiştirilmiş, §'inde @ var). ⇒ The power formula was tested against the game: it matches the power the game wrote for § running machines in a save (§ with a changed clock speed, § with a @).
Hedef hız = oyunun istediği toplam adet ÷ süre. Süreyi sen seçersin ("⚙ Planı değiştir": bir stack kaç dakikada dolsun). "Planın ürettiği" = tüm makinelerin çıktısı − diğer makinelerin tüketimi + ham madde. Bu, planın kendi içinde tutarlılık kontrolüdür (hesaplandı), oyunda ölçülmedi. Fazlası Depot'a gider. ⇒ Target rate = total the game asks for ÷ time. You choose the time ("⚙ Change the plan": how many minutes to fill one stack). "Made by the plan" = output of all machines − use by other machines + raw material. This checks that the plan adds up (calculated), it was not measured in game. The surplus goes to the Depot.
Hedef hız = oyunun istediği toplam adet ÷ süre. Süreyi @ hızı belirler (Gelişmiş ayarlar). "Planın ürettiği" = tüm makinelerin çıktısı − diğer makinelerin tüketimi + ham madde. Bu, planın kendi içinde tutarlılık kontrolüdür (hesaplandı), oyunda ölçülmedi. Fazlası Depot'a gider. ⇒ Target rate = total the game asks for ÷ time. The @ rate sets the time (question 2). "Made by the plan" = output of all machines − use by other machines + raw material. This checks that the plan adds up (calculated), it was not measured in game. The surplus goes to the Depot.
§/§ hedef karşılanıyor, hiçbir eşyada tüketim üretimi aşmıyor ⇒ §/§ targets met, no item is used faster than it is made
Dakikada ne üretilir? Çıkış eşyaları ⇒ What is made per minute? Output items
(§ eşya, inşaat malzemeleri dahil) ⇒ (§ items, building materials included)
Eşya ⇒ Item
Hedef nereden ⇒ Why this target
Planın ürettiği /dk ⇒ Made by the plan /min
Nerede üretiliyor ⇒ Made where
Hız (/dk) ⇒ Rate (/min)
§ adet ÷ § dk ⇒ § items ÷ § min
sarf malzemesi ⇒ consumable
Eşya akışı: üretim = zincire + Depot'a ⇒ Item flow: made = to the chain + to the Depot
Üretim /dk ⇒ Made /min
Zincire /dk ⇒ To the chain /min
Depot'a /dk ⇒ To the Depot /min
Sink'e /dk ⇒ To the Sink /min
Depo dolma süresi ⇒ Time to fill storage
İnşaat adet ⇒ Needed for building
Çıkış düzeni ⇒ Output order
oyunda baktım ⇒ checked in game
Depot hızı /dk, elle ⇒ Depot rate /min, manual
Üretim/dk = bu eşyanın tüm makinelerdeki toplam çıktısı. Zincire = başka makinelerin girdisi. Depot'a = depolanacak eşyalarda artan miktar; kutuya sayı yazarsan o kadarı Depot'a, kalanı doğrudan Sink'e gider. Depo dolma süresi: Splitter'ın Depot çıkışı önce bulut sandığı (§ stack) doldurur, dolunca normal sandığı (§ stack); ikisi de dolunca Splitter'ın gidecek yeri kalmaz ve aynı miktar Sink'e gider (Sink'in almadığı eşyada makine, Depot boşalana dek durur). "Çıkış düzeni" okla sırayı gösterir: Splitter önce sonraki makineyi besler, taşan sıradaki yere gider. Süre = stack boyutu (oyun verisinden) × stack sayısı ÷ Depot'a hızı. Depolanmayacak eşyada artan doğrudan Sink'e gider. İnşaat adet = oyun boyunca makineleri kurmak için gereken toplam adet. Enerji santrallerinin yakıt ve su tüketimi "zincire" sütununa dahildir. Sayılar hesaplandı, oyunda ölçülmedi: "oyunda baktım" kutusunu bir sayıyı oyunla karşılaştırınca işaretle. ⇒ Made/min = total output of this item over all machines. To the chain = input of other machines. To the Depot = what is left of items worth storing; enter a number to send that much to the Depot and the rest straight to the Sink. Time to fill storage: the Splitter's Depot output first fills the cloud storage (§ stacks), then the normal container (§ stacks); when both are full the Splitter sends the same amount to the Sink (for items the Sink refuses, the machine stops until the Depot has room). "Output order" shows the order with arrows: the Splitter feeds the next machine first, the overflow goes to the next place. Time = stack size (from the game data) × stacks ÷ rate to the Depot. What is left of items not stored goes straight to the Sink. Needed for building = total needed over the whole game to build the machines. Fuel and water of the power plants are in the "to the chain" column. The numbers are calculated, not measured in game: tick "checked in game" once you have compared one with the game.
bulut § dk, sandık § dk (toplam § dk) ⇒ cloud § min, container § min (total § min)
bulut § dk, sandık § saat (toplam § saat) ⇒ cloud § min, container § h (total § h)
bulut § saat, sandık § saat (toplam § saat) ⇒ cloud § h, container § h (total § h)
bulut § saat, sandık § saat (toplam § gün) ⇒ cloud § h, container § h (total § days)
bulut § saat, sandık § gün (toplam § gün) ⇒ cloud § h, container § days (total § days)
bulut § gün, sandık § gün (toplam § gün) ⇒ cloud § days, container § days (total § days)
hattın üstündeki sandık: önce o dolar, sonra hat sürer ⇒ container in the line: it fills first, then the line goes on
hattın üstünde: önce § adet dolar (yaklaşık § dk), sonra hat sürer ⇒ in the line: § items fill it first (about § min), then the line goes on
her sandık bir kez dolana dek § adet ⇒ § until each container is full once
Sandık (hattan) ⇒ Container (in line)
Sandık ⇒ Container
zincir yok ⇒ no chain
zincir ⇒ chain
zincir §/dk ⇒ chain §/min
Kurulum sırası ⇒ Build order
(§ iş, Tier §-§) ⇒ (§ jobs, Tier §-§)
Yapım şeması sekmesindeki işlerin özeti; sayı makine adedidir. İşe tıkla, şeması açılsın. ⇒ Summary of the jobs on the Build diagram tab; the number is the machine count. Click a job to open its diagram.
Başlangıç üssünü sökme: ⇒ Keep your starter base:
bu plan oyun sonu içindir. Milestone'ların ve Uzay Asansörü'nün istediği § eşyayı istendikleri Tier'dan sonra üretmeye başlar; o zamana dek onları kendi küçük üssün yapsın. Planda ilk üretim: ⇒ this plan is for the endgame. It starts making § of the items that Milestones and the Space Elevator ask for only after the Tier that asks for them; until then let your own small base make them. First production in the plan:
Ana plandan bağımsız: ⇒ Independent of the main plan:
ondan malzeme almaz, onun madenlerini ve yerini kullanmaz. İçinde § ayrı üretim hattı var (Yapım şeması sekmesinde her hat ayrı çizilir). Süre: her eşyadan bir stack § dakikada birikir; MAM daha çok istiyorsa o kadar. ⇒ it takes no material from it and uses neither its nodes nor its ground. It holds § separate production lines (each drawn on its own on the Build diagram tab). Time: one stack of every item builds up in § minutes; more if the MAM asks for more.
Ana planın depolamadığı § eşya: silah ve cephane, paketli sıvılar, nükleer, @ ve kalan parçalar ⇒ § items the main plan does not store: weapons and ammo, packaged fluids, nuclear, @ and the remaining parts
Elle toplanacaklar: ⇒ To collect by hand:
Elle toplanır ⇒ Collected by hand
@ (sandıklar bir kez dolana dek §), @ (sandıklar bir kez dolana dek §). Madenden çıkmazlar; toplayıp ✋ kutusunun sandığına koyarsın. ⇒ @ (§ until the containers are full once), @ (§ until the containers are full once). They are not mined; collect them and put them in the container of the ✋ box.
@ (sandıklar bir kez dolana dek §). Madenden çıkmazlar; toplayıp ✋ kutusunun sandığına koyarsın. ⇒ @ (§ until the container is full once). It is not mined; collect it and put it in the container of the ✋ box.
Sen toplarsın, sandığa koyarsın: her sandık bir kez dolana dek § adet ⇒ You collect it and put it in the container: § until each container is full once
Radyoaktif eşyaların @'a girip girmediği bilinmiyor; girmezse yükleyicinin yerine sandık koy. @, Rebar Gun, @ gibi giyilen ve elde tutulan ekipman yalnız Equipment Workshop'ta elle yapılır, makineyle üretilemez. Sayılar hesaplandı, oyunda ölçülmedi. ⇒ Whether radioactive items fit in the @ is unknown; if not, use a container instead of the uploader. Worn and hand-held equipment such as @, Rebar Gun and @ is only made by hand at the Equipment Workshop, not by machines. The numbers are calculated, not measured in game.
Kendi elektriği (§ nükleer santral) ⇒ Its own power (§ nuclear plants)
§ santral @ yakar (+§ MW), § santral @ yakar (+§ MW). Toplam § MW. Santralleri en son kur (Tier §: atığı harcayan hat da o zaman biter), o zamana dek fabrikayı ana şebekeye bağla. Atığın tamamı hatta harcanır, birikmez. ⇒ § plant{s} burning @ (+§ MW), § plant{s} burning @ (+§ MW). § MW in total. Build the plants last (Tier §: the line that uses up the waste is done then too) and run the factory from the main grid until then. The line uses up all the waste, none piles up.
Üretim zinciri özeti ⇒ Production chain summary
§ tarif satırı · § yapı · § modül ⇒ § recipe rows · § buildings · § modules
Kartları ⠿ tutamacından sürükleyip istediğin sıraya koyabilirsin. ⇒ Drag the cards by the ⠿ handle to put them in any order.
Kart düzenini sıfırla ⇒ Reset card order
Sade liste ⇒ Simple list
Kart ayrıntıları ⇒ Card details
Ayrıntı ⇒ Details
Sürükleyip yerini değiştir ⇒ Drag to move
Fabrika adı ⇒ Factory name
Haritada göster ⇒ Show on the map
Fabrikaya git ⇒ Go to the factory
Kutuları okuma: ⇒ How to read the boxes:
#§, #§ makine numarasıdır; "← girdi: #§" o malzemenin hangi kutudan geldiğini, "→ çıktı: #§, Fab B, Depot" nereye gittiğini gösterir. M§ madenci kutusudur. ⇒ #§ and #§ are machine numbers; "← input: #§" shows which box the material comes from, "→ output: #§, Fab B, Depot" where it goes. M§ is a miner box.
§ adım · § makine ⇒ § step{s} · § machine{s}
· § makine ⇒ · § machine{s}
§ makine ⇒ § machine{s}
§ makine, § ⇒ § machine{s}, §
§ makine · § MW ⇒ § machine{s} · § MW
§ makine · § GW ⇒ § machine{s} · § GW
makine başı ⇒ per machine
(§/mk) ⇒ (§ each)
Makine hızı % ⇒ Clock speed %
Makine hızı yüzdesi ⇒ Clock speed in percent
Madenci hızı % ⇒ Miner speed %
Madenci hızı yüzdesi ⇒ Miner clock speed in percent
Çıkarıcı hızı % ⇒ Extractor speed %
Santral hızı % ⇒ Generator speed %
Santral hızı yüzdesi ⇒ Generator clock speed in percent
Boş: hızı sistem seçer ⇒ Empty: the planner picks the speed
Boş: madenciler düğüme göre otomatik hızlandırılır ⇒ Empty: miners are overclocked automatically for their node
oto ⇒ auto
oto: takma ⇒ auto: none
oto: § tane ⇒ auto: §
takma ⇒ none
§ tane ⇒ §
§ tane (toplam §) ⇒ § each (§ in total)
Takılı makine ⇒ Machines with it
@ takılı makine sayısı ⇒ Number of machines with a @
§ @ tak ⇒ Insert § @{s}
§ makineye § @ tak ⇒ § machine{s}: insert § @ each
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda) = § makine ÷ hız § → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §) = § machines ÷ speed § → § building{s}
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda, @'lu) = § makine ÷ hız § → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §, with @) = § machines ÷ speed § → § building{s}
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda, § makinede @: ortalama) = § makine ÷ hız § → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §, average with @s in § machines) = § machines ÷ speed § → § building{s}
Mk.§, pure düğüm, § saat = §/dk (etiketli taban; Docs: normal düğüm § = §/dk) ⇒ Mk.§, pure node, § clock = §/min (labelled base; Docs: normal node at § = §/min)
Mk.§, normal düğüm, § saat = §/dk (etiketli taban; Docs: normal düğüm § = §/dk) ⇒ Mk.§, normal node, § clock = §/min (labelled base; Docs: normal node at § = §/min)
@ tabanı: ⇒ Base of @:
(§ MW): hız ve § @ ona verilir, kuyudaki bütün çıkarıcılara uygulanır ⇒ (§ MW): it takes the clock speed and § @s, which apply to every extractor of the well
§ düğüm, hız § ⇒ § node{s}, clock §
§ düğüm, hız §, § @ ⇒ § node{s}, clock §, § @{s}
Boru başına en çok § çıkarıcı bağla ⇒ Connect at most § extractor{s} per pipe
Çıkarıcıları yan yana birbirine bağla, § boruyu aralarından çek: boru başına § m³/dk ⇒ Join the extractors side by side and run § pipes from between them: § m³/min per pipe
@ yoksa: § hızda § santral yaklaşık aynı gücü verir ⇒ Without @s: at § speed, § generators give about the same power
@ §/dk · su § m³/dk ⇒ @ §/min · water § m³/min
Santral §/dk ⇒ Generators §/min
Sink §/dk ⇒ Sink §/min
Depot §/dk ⇒ Depot §/min
Splitter → Depot; Sink almaz, Depot dolunca makine durur ⇒ Splitter → Depot; the Sink refuses it, the machine stops when the Depot is full
Splitter → Depot; dolunca makine yalnız zincir kadar çalışır ⇒ Splitter → Depot; when full, the machine only runs for the chain
@ yan ürünü §/dk fazla: Depot'a, dolunca @'e gider. ⇒ By-product @, §/min too much: to the Depot, when full to the @.
@ yan ürünü §/dk fazla: fabrikanın @'ine gider. ⇒ By-product @, §/min too much: to the factory's @.
Artan yan ürün ⇒ Leftover by-products
Artan yan ürün ve Depot dolunca taşanlar ⇒ Leftover by-products and what overflows when the Depot is full
Artan yan ürün ve Depot dolunca taşanlar buraya gelir: en çok §/dk (bir Sink §/dk alır) · § MW ⇒ Leftover by-products and what overflows when the Depot is full come here: at most §/min (one Sink takes §/min) · § MW
Artan yan ürün (@ §/dk) ve Depot dolunca taşanlar ⇒ Leftover by-products (@ §/min) and what overflows when the Depot is full
Artan yan ürün (@ §/dk, @ §/dk) ve Depot dolunca taşanlar ⇒ Leftover by-products (@ §/min, @ §/min) and what overflows when the Depot is full
Artan yan ürün (@ §/dk) ve Depot dolunca taşanlar buraya gelir: en çok §/dk (bir Sink §/dk alır) · § MW ⇒ Leftover by-products (@ §/min) and what overflows when the Depot is full come here: at most §/min (one Sink takes §/min) · § MW
Artan yan ürün (@ §/dk, @ §/dk) ve Depot dolunca taşanlar buraya gelir: en çok §/dk (bir Sink §/dk alır) · § MW ⇒ Leftover by-products (@ §/min, @ §/min) and what overflows when the Depot is full come here: at most §/min (one Sink takes §/min) · § MW
Depot ve Sink ⇒ Depot and Sink
Enerji santralleri ⇒ Power plants
Santraller ⇒ Generators
§ santral · § güç artırıcı · ortalama tüketim § GW · tek ortak şebeke ⇒ § generators · § power augmenter{s} · average use § GW · one shared grid
§ santral · ortalama tüketim § GW · tek ortak şebeke ⇒ § generators · average use § GW · one shared grid
Yeri: Fab A (yakıt istemez, her yere konur) ⇒ Place: Fab A (needs no fuel, fits anywhere)
Yeri: Fab A (yakıtın çıktığı fabrika) ⇒ Place: Fab A (the factory that makes the fuel)
Her biri § MW verir ve şebekenin toplam gücünü § artırır (@ takılmadan) · § @ (§'i araştırma) ⇒ Each gives § MW and raises the grid's total power by § (without @) · § @s (§ for research)
Altyapı ⇒ Infrastructure
Parça ⇒ Part
Elektrik ve pompa ⇒ Power and pumps
Fabrika içi ⇒ Inside the factory
(direk, asansör, bant, temel, Depot, Sink; ortalama § MW) ⇒ (poles, lifts, belts, foundations, Depot, Sink; § MW on average)
§ ayırıcı · § birleştirici ⇒ § splitters · § mergers
Birim maliyetler oyun dosyasından, adetler tahmin. Fabrika içi parçalar, örnek bir kayıttaki § makinenin makine başına ortalamasıyla hesaplandı; bant türleri de o kayıttaki karışım. Temel, fabrika alanı ÷ § m². Kule hattı fabrikaları § m aralıkla bağlar, madenlere direk hattı gider. Depolanan her eşyaya bir Uploader, bir sandık (§ stack) ve taşanı ayıran @ sayıldı; her Uploader bir @ ister: § adet, haritadan toplanır. Hepsi inşaat malzemesine dahildir. ⇒ Unit costs come from the game file, the amounts are estimates. Parts inside the factory use the average per machine of § machines in a sample save, and so does the mix of belts. Foundations = factory area ÷ § m². A tower line links the factories every § m, pole lines go to the nodes. Each stored item gets an Uploader, a container (§ stacks) and a @ for the overflow; each Uploader needs a @: § of them, collected on the map. All of it is included in the building materials.
Neyle taşınır? ⇒ How is it moved?
Madenden ve sudan ⇒ From nodes and water
Her şey bant ve boruyla: en uzun yol § km, tren ya da kamyon gerekmez. Pompa: @, her § m yokuşa bir tane. Uzunluk ve yokuş düz çizgide, aradaki tepeler dahil (tahmin). ⇒ Everything by belt and pipe: the longest way is § km, no trains or trucks needed. Pumps: @, one per § m of climb. Length and climb are along a straight line, hills on the way included (estimate).
§ bant Mk.§ ⇒ § belt{s} Mk.§
§ boru Mk.§ ⇒ § pipe{s} Mk.§
§ bant ⇒ § belt{s}
§ boru ⇒ § pipe{s}
§ pompa ⇒ § pump{s}
Boru Mk.§ ⇒ Pipe Mk.§
§×Boru Mk.§ ⇒ §×Pipe Mk.§
Düz çizgide § m tırmanır ⇒ Climbs § m along a straight line
Düz çizgide ⇒ Along a straight line
@: su hattı ve @ ister. ⇒ @: needs a water line and @.
@: @ ister. ⇒ @: needs @.
Ayırıcı (Splitter): @ ⇒ Splitter: @
Boru kavşağı: @ ⇒ Pipe junction: @
Detaylı görünüm ⇒ Detailed view
Detaylı görünüm bant bölünmesini ve ayırıcıları çizer. ⇒ The detailed view draws how the belts split and where the splitters go.
Kare = ayırıcı (Splitter), daire = boru kavşağı; §×Mk.§ = iki paralel bant, her bantta bir ayırıcı. Bantlar dolunca akış ihtiyaca göre oturur. Parantez = makine başı hız. Hesaplandı, oyunda ölçülmedi. ⇒ Square = splitter, circle = pipe junction; §×Mk.§ = two parallel belts, one splitter on each. Once the belts are full the flow settles to what is needed. In brackets = rate per machine. Calculated, not measured in game.
Düzeni sıfırla ⇒ Reset layout
Sığdır ⇒ Fit
Hattı ekrana sığdırır; ayrıntı için + ya da Ctrl+tekerlek ⇒ Fits the line to the screen; for detail use + or Ctrl+wheel
Tam ekran ⇒ Full screen
Yakınlaştır ⇒ Zoom in
Uzaklaştır ⇒ Zoom out
Yakınlaştır (Ctrl+tekerlek) ⇒ Zoom in (Ctrl+wheel)
Hiçbir makine durmasın: ⇒ Keep every machine running:
önce makineler beslenir, taşan Depot'a, onun da taşanı Sink'e gider ⇒ feed the machines first, the overflow goes to the Depot, and what the Depot cannot take to the Sink
önce makineler beslenir, taşan Depot'a gider ⇒ feed the machines first, the overflow goes to the Depot
Bölme: ⇒ Splitting:
@'da makinelere giden çıkış "Any", Depot'a giden çıkış "Overflow". Depot'un önüne bir @ daha: "Any" Depot'a, "Overflow" Sink'e. Düz Splitter dolana dek eşit böler, makineler bekler. ⇒ on the @, set the output to the machines to "Any" and the one to the Depot to "Overflow". Put another @ before the Depot: "Any" to the Depot, "Overflow" to the Sink. A plain Splitter splits evenly until full, so machines wait.
@'da makinelere giden çıkış "Any", Depot'a giden çıkış "Overflow". Bu fabrikada Sink yok: akıtılması gereken yan ürün çıkmaz, Depot dolunca makineler yalnız zincire yetecek kadar çalışır. Düz Splitter dolana dek eşit böler, makineler bekler. ⇒ on the @, set the output to the machines to "Any" and the one to the Depot to "Overflow". This factory has no Sink: it has no by-product that must flow away, and when the Depot is full the machines only run for the chain. A plain Splitter splits evenly until full, so machines wait.
Hız: ⇒ Clock speed:
kutudaki yüzdeyi virgülden sonraki dört hanesiyle gir (oyun kabul eder). Yuvarlarsan komşu hat biraz eksik kalır. ⇒ enter the percentage in the box with all four decimals (the game accepts them). If you round it, the next line runs a little short.
Turuncu kutular: ⇒ Orange boxes:
o işe özel uyarıdır (ilk kurulum, elle başlatma, zorunlu Sink, geri dönen su). Atlanırsa hat durur ya da şalter atar. ⇒ warnings for that job (first build, manual start, mandatory Sink, returning water). Skip them and the line stops or the fuse blows.
＋ şemaya ekler, ▦ Tier'ın hepsini açar ⇒ ＋ adds to the diagram, ▦ opens the whole Tier
§. işi aynı şemaya ekle ⇒ Add job § to the same diagram
§. işi şemadan çıkar ⇒ Remove job § from the diagram
Bu Tier'ın § işini tek şemada göster ⇒ Show the § jobs of this Tier in one diagram
Tier §: § iş tek şemada ⇒ Tier §: § jobs in one diagram
§. işler tek şemada ⇒ Jobs § in one diagram
§-§. işler tek şemada ⇒ Jobs §-§ in one diagram
§. iş ⇒ job §
(Tier §, §. iş) ⇒ (Tier §, job §)
Bu Tier'a kadarki bütün işler (bütün fabrikalarda) bitince en yüksek güç ihtiyacı / kurulu santral gücü ⇒ Peak power need / installed power once every job up to this Tier is done (in all factories)
Tier § adımı ⇒ Tier § step
Tier § · § makine ⇒ Tier § · § machine{s}
Kuruldu ⇒ Built
← Önceki ⇒ ← Previous
Sonraki → ⇒ Next →
Önce hazır olmalı: ⇒ Must be ready first:
Sonradan bağlanır: ⇒ Connected later:
. Sonradan bağlanır: ⇒ . Connected later:
Büyük sayılar, bant ve madenci türleri bitmiş plana göredir; o gün açık olanla başla, yenisi açılınca yükselt. ⇒ The large numbers, belt and miner types are for the finished plan; start with what is unlocked and upgrade later.
Büyük sayılar, bant ve madenci türleri bitmiş plana göredir. ⇒ The large numbers, belt and miner types are for the finished plan.
Santraller gelene dek: ⇒ Until the main generators run:
bekle ⇒ wait
, güç yetmez ⇒ , not enough power
, henüz işi yok ⇒ , nothing to do yet
yeter (§/dk) ⇒ is enough (§/min)
gelene dek ⇒ comes later; until then it burns
) gelene dek ⇒ ): until then it burns
yakar: §/dk ⇒ at §/min
§ (başta) ⇒ § (at first)
@ § (başta) ⇒ @ § (at first)
§ (dolunca) ⇒ § (when full)
İlk kurulum: ⇒ First build:
turuncu satırlardaki adet ve hız, enerji santralleri (Tier §) gelene dek yeter. Her şeyi baştan tam kurarsan § MW gerekir, eldeki § MW: şalter atar. ⇒ the counts and speeds in the orange lines are enough until the main generators run (Tier §). Building everything in full from the start needs § MW and you have § MW: the fuse blows.
turuncu satırlardaki adet ve hız, enerji santralleri (Tier §) gelene dek yeter. Her şeyi baştan tam kurarsan § GW gerekir, eldeki § MW: şalter atar. ⇒ the counts and speeds in the orange lines are enough until the main generators run (Tier §). Building everything in full from the start needs § GW and you have § MW: the fuse blows.
İlk çalıştırma: ⇒ First start:
santral yanmadan su ve maden de elektrik ister. Önce § @'ı § hızda ve madenciyi @'la çalıştır (§ MW): § santral yanar, § MW verir. Gerisini birer birer ekle; hepsi birden § MW ister, şalter atar. ⇒ water and mining need power before the generators burn. First run § @ at § and the miner on @s (§ MW): § generator lights up and gives § MW. Add the rest one by one; all at once would need § MW and blow the fuse.
¤ birbirini besler ⇒ ¤ feed each other
¤ birbirini besler; ilk @ ¤ hattından gelir, elle bir şey koyma. Bu makineleri hep önce besle, dışarıya yalnız taşanı gönder (@, "Overflow"): eşit bölersen dolması saatler sürer, planı değiştirdiysen hiç dolmayabilir. ⇒ ¤ feed each other; the first @ comes from the ¤ line, so add nothing by hand. Always feed these machines first and send only the overflow out (@, "Overflow"): with an even split filling takes hours, and in a plan you changed it may never fill.
¤ birbirini besler, kendi kendine başlamaz. Bir kez elle ¤ girişine § stack @ koy (ana planın Depot'undan al). Bu makineleri hep önce besle, dışarıya yalnız taşanı gönder (@, "Overflow"): eşit bölersen hat söner. ⇒ ¤ feed each other and do not start on their own. Once, put § stack of @ by hand into the input of ¤2 (take it from the main plan's Depot). Always feed these machines first and send only the overflow out (@, "Overflow"): with an even split the line dies.
Kaç santral: ⇒ How many generators:
o gün açık olan bant ne kadar @ getirirse o kadar ⇒ as many as the @ on the best unlocked belt can feed
Güç hepsinde yeter (soldaki ⚡). ⇒ Power is enough in each case (⚡ on the left).
Sink şart: ⇒ Sink is a must:
¤ fazlası Sink'e (§. iş) akmalı ⇒ the surplus of ¤ must flow to the Sink (job §)
¤ fazlası Sink'e akmalı ⇒ the surplus of ¤ must flow to the Sink
Tıkanırsa ¤ durur ⇒ If it backs up, production stops at ¤
Geri dönen sıvı: ⇒ Returning fluid:
¤ § m³/dk @ verir; ¤ girişine bağla ⇒ ¤ gives § m³/min of @; connect it to the input of ¤
¤ § m³/dk @ verir; kendi girişine geri bağla ⇒ ¤ gives § m³/min of @; loop it back to its own input
Aynı girişin taze @ borusuna Valve koy, tam hızda § m³/dk ver (çektiğinin yüzde § kadarı) ⇒ Put a Valve on the fresh @ pipe of that input and let § m³/min through at full speed (about §% of what it draws)
O girişe taze sıvı bağlama ⇒ Do not connect fresh fluid to that input
Taze sıvı boruyu doldurursa #§ durur ⇒ If fresh fluid fills the pipe, #§ stops
Depot dolunca durur: ⇒ Stops when the Depot is full:
¤ Sink'e giremez ⇒ The Sink refuses ¤
@ Sink'e giremez ⇒ The Sink refuses @
Depot boşalınca makine sürer; öbür eşyalar etkilenmez ⇒ The machine goes on once the Depot has room; other items are not affected
Plütonyum atığı birikince plütonyum santrali de durur: kalan § MW, en yüksek ihtiyaç § MW ⇒ When plutonium waste piles up the plutonium plant stops too: § MW remain, the peak need is § MW
Tek boruya sığmaz: ⇒ Too much for one pipe:
@ § m³/dk, bir boru en çok § taşısın ⇒ @ § m³/min, one pipe should carry at most §
¤ makinelerinin çıkışlarını birbirine bağla, sonra § boruya ayır ⇒ Join the outputs of the ¤ machines, then split them into § pipes
Tam dolu hat: ⇒ Line at its limit:
§ bant @ için ucu ucuna yeter (bant başına §/dk, sınır §) ⇒ § belts are only just enough for @ (§/min per belt, limit §)
§ bant çek ⇒ Lay § belts
@ bir bantta §/dk akar, en hızlı bant § taşır ⇒ @ moves at §/min on one belt, the fastest belt carries §
Az akarsa eksik Depot payından düşer: önce makineleri besle ⇒ With less flow the Depot gets less: feed the machines first
Şalter atmadan geçiş ⇒ Switching over without blowing the fuse
Önce bu hızlarla çalıştır: @ (#§) ⇒ First run at these speeds: @ (#§)
Önce bu hızlarla çalıştır: ⇒ First run at these speeds:
, @ (Fab B #§) ⇒ , @ (Fab B #§)
. § santrali besler (+§ MW); o an gereken § MW, eldeki § MW. ⇒ . That feeds § generators (+§ MW); at that moment you need § MW and have § MW.
Santral açtıkça bu hızları artır: her santral +§ MW. Hepsi açılınca hızlar asıl değerinde olmalı. ⇒ Raise these speeds as you switch on generators: each one adds § MW. When all are on, the speeds must be at their full values.
Sonra § kömür santralini @ bandına geçir: §/dk yakar, §/dk @ boşa çıkar. Taşanı yine Sink'e aksın. ⇒ Then move § coal generators to the @ belt: they burn §/min and free §/min of @. Let the overflow still go to the Sink.
Sonra önceki makineleri ve madencileri asıl adet ve hızına çıkar. ⇒ Then bring the earlier machines and miners up to their full count and speed.
En çok çekenleri en son aç: ⇒ Switch the biggest consumers on last:
@ (§ GW) ⇒ @ (§ GW)
@ (§ MW) ⇒ @ (§ MW)
@ santrali ⇒ @ power plant
@ santrali ve güç artırıcı ⇒ @ power plant and power augmenter
@ fabrikası ⇒ @ factory
· @ fabrikası ⇒ · @ factory
· Merkez fabrikası ⇒ · Hub factory
Merkez fabrikası ⇒ Hub factory
@ yakma ⇒ burning @
Demir ⇒ Iron
Çelik ve beton ⇒ Steel and concrete
Bakır, tel ve kablo ⇒ Copper, wire and cable
@ ve elektronik ⇒ Caterium and electronics
@ ve Ficsite ⇒ SAM and Ficsite
@ ve soğutma ⇒ Motors and cooling
Kuvars ve radyo ⇒ Quartz and radio
Alüminyum ⇒ Aluminum
Uzay Asansörü parçaları ⇒ Space Elevator parts
Kuantum ⇒ Quantum
Cephane ve ekipman ⇒ Ammo and equipment
Silah, cephane ve ekipman ⇒ Weapons, ammo and equipment
Petrol, plastik ve kauçuk ⇒ Oil, plastic and rubber
Kimya ve pil ⇒ Chemistry and batteries
Nükleer ⇒ Nuclear
Paketli sıvılar ⇒ Packaged fluids
Biyokütle ve canlı ⇒ Biomass and creatures
Su çıkarıcı ⇒ Water extractor
Kaynak ⇒ Source
Bakır ⇒ Copper
Uranyum ⇒ Uranium
Kireçtaşı ⇒ Limestone
Kömür ⇒ Coal
Kateryum ⇒ Caterium
Kükürt ⇒ Sulfur
Azot ⇒ Nitrogen
Boksit ⇒ Bauxite
Kuvars ⇒ Quartz
Petrol ⇒ Oil
Demir fabrikası ⇒ Iron factory
Bakır fabrikası ⇒ Copper factory
Alüminyum fabrikası ⇒ Aluminum factory
Uranyum fabrikası ⇒ Uranium factory
Kateryum fabrikası ⇒ Caterium factory
Kömür fabrikası ⇒ Coal factory
Azot fabrikası ⇒ Nitrogen factory
Kükürt fabrikası ⇒ Sulfur factory
Kireçtaşı fabrikası ⇒ Limestone factory
Kuvars fabrikası ⇒ Quartz factory
Petrol fabrikası ⇒ Oil factory
Boksit fabrikası ⇒ Bauxite factory
Oyun haritası ⇒ Game map
Oyun içi harita (FModel) ⇒ In-game map (FModel)
Sade (oyun içi stil) ⇒ Plain (in-game style)
Uydu (gerçekçi) ⇒ Satellite (realistic)
Harita: kaynak düğümleri ve modül yerleri ⇒ Map: resource nodes and module locations
Tekerlek: yakınlaştır · sürükle: kaydır · tıkla: bilgi ⇒ Wheel: zoom · drag: move · click: info
Bir kaynak noktasına tıklayın: tür, saflık, koordinat ve hız görünür. ⇒ Click a resource node to see its type, purity, coordinates and rate.
Modül kartında "Haritada taşı"ya basıp hücreye tıklayın. Nokta büyüklüğü saflık. Izgara § km; biyom adı yaklaşık. ⇒ Press "Move on the map" on a module card, then click a cell. Dot size = purity. Grid § km; biome names are approximate.
Haritada ara ⇒ Search the map
Ara: iron pure, X§Y§, somersloop ⇒ Search: iron pure, X§Y§, somersloop
Katmanlar ⇒ Layers
Biyomlar ⇒ Biomes
Fabrikalara yakınlaş ⇒ Zoom to the factories
Bölge seç ⇒ Select an area
Mesafe ölç ⇒ Measure distance
PNG (tüm harita) ⇒ PNG (whole map)
Fabrika yerleri ⇒ Factory locations
(tüm harita tarandı) ⇒ (whole map searched)
(tüm harita tarandı; ana planın § madeni ve § fabrika alanı hariç) ⇒ (whole map searched; without the § nodes and § factory areas of the main plan)
Haritada § m aralıklı her nokta denendi. Yer ve düğümler birlikte seçildi: ham madde uzaklığı, döşenecek hat, su uzaklığı ve yüksekliği, öbür fabrikalar, arazi pürüzü, alana düşen düğüm ve su. Ağırlıklar varsayım olduğu için § farklı ağırlık durumunda denendi; bu yerleşim en kötü durumda en iyiden en çok § geride. Sonuç tahmin. "§. en iyi yer" en az § km uzaktaki sıradaki seçenektir. ⇒ Every point on the map was tried, § m apart. Location and nodes were picked together: distance to raw material, length of belts and pipes, distance and height of water, the other factories, rough ground, nodes and water inside the area. The weights are assumptions, so § different sets were tried; in the worst case this layout is at most § behind the best. The result is an estimate. "§. best place" is the next option at least § km away.
§. en iyi yer ⇒ §. best place
Yer ⇒ Place
Yükseklik farkı ⇒ Height difference
Ham maddeye ortalama ⇒ Average to raw material
Ceza payı: ham madde / su / fabrikalar / arazi ⇒ Penalty share: raw material / water / factories / ground
Suya ⇒ To water
Su noktaları ⇒ Water points
Plan fabrikaları ve bağlantılar ⇒ Plan factories and links
Planda kullanılan: ⇒ Used by the plan:
planda kullanılıyor ⇒ used by the plan
Yalnız kullanılmayan (kurulu çıkarıcısız) ⇒ Unused only (no extractor built)
Yalnız saf düğümler ⇒ Pure nodes only
Toplanan (elle işaretlenen): ⇒ Collected (ticked by hand):
✓ Ham madde yeterli: düğümler planın tüm ihtiyacını karşılıyor (hesaplandı). ⇒ ✓ Enough raw material: the nodes cover everything the plan needs (calculated).
Ana planın madeni: ek fabrika kullanmaz ⇒ Node of the main plan: the extra factory does not use it
Ana plan, Fab A: ek fabrika buraya konmaz ⇒ Main plan, Fab A: the extra factory is not placed here
Ana plan, Fab B: ek fabrika buraya konmaz ⇒ Main plan, Fab B: the extra factory is not placed here
Ana plan, Fab C: ek fabrika buraya konmaz ⇒ Main plan, Fab C: the extra factory is not placed here
Fabrika A ⇒ Factory A
Fabrika B ⇒ Factory B
Fabrika C ⇒ Factory C
Fabrika D ⇒ Factory D
§ makine (tıkla: fabrika paneli) ⇒ § machine{s} (click: factory panel)
@ (mavi) (§/§) ⇒ @ (blue) (§/§)
Power Slug (mavi) (§/§) ⇒ Power Slug (blue) (§/§)
Power Slug (sarı) (§/§) ⇒ Power Slug (yellow) (§/§)
Power Slug (mor) (§/§) ⇒ Power Slug (purple) (§/§)
Arka plan: oyun içi harita (uydu), satisfactory.wiki.gg "Biome Map" / "Map" (Sade) (wiki içeriği CC BY-SA §.§; oyun sanatı Coffee Stain Studios). Görsel oyunun tüm harita sınırına oturtuldu; save'deki § madenci ve § toplanabilir nesnenin konumuyla karşılaştırıldı (ortanca sapma § cm, en çok § cm). Görselin kenarları düşük çözünürlüklü olabilir. ⇒ Background: in-game map (satellite), satisfactory.wiki.gg "Biome Map" / "Map" (plain) (wiki content CC BY-SA §.§; game art Coffee Stain Studios). The image is fitted to the full map bounds of the game and compared with the positions of § miners and § collectibles in a save (median offset § cm, at most § cm). The edges of the image can be low resolution.
X§Y§ · x §, y § (toplam +§) ⇒ X§Y§ · x §, y § (total +§)
toplam +§ ⇒ total +§
Adet ⇒ Count
§ m parça ⇒ § m piece
Fabrikaya: ⇒ To factory:
Elektrik: ⇒ Power:
ana planla birlikte ⇒ with the main plan
Depot, dolunca Sink ⇒ Depot, then Sink when full
+§ MW üretir ⇒ gives +§ MW
@ (§/dk) fazlası Sink'e (§. iş) akmalı ⇒ the surplus of @ (§/min) must flow to the Sink (job §)
@ (§/dk) fazlası Sink'e akmalı ⇒ the surplus of @ (§/min) must flow to the Sink
Tıkanırsa ¤ durur, ardından enerji santralleri de ⇒ If it backs up, production stops at ¤, and then the power plants too
Plan hazırlanıyor… ⇒ Preparing the plan…
Plan hazırlanıyor… Haritanın düğümleri varsayılandan farklı: bir iki dakika sürebilir, sayfa bu sırada yanıt vermez ⇒ Preparing the plan… The nodes of this map differ from the default: it can take a minute or two, and the page does not respond meanwhile
uyarı yok ⇒ no warnings
hedef yok ⇒ no target
Ek fabrika hazır: her eşyadan bir stack § dakikada. ⇒ Extra factory ready: one stack of every item in § minutes.
Site güncellendi: plan yeni sürüme göre yeniden kuruldu, ayarların duruyor. Kurmaya başladıysan sayıları yeniden karşılaştır. ⇒ The site was updated: the plan was rebuilt for the new version and your settings are kept. If you have started building, compare the numbers again.
Fabrika sayısı haritadan otomatik seçildi ⇒ Number of factories chosen automatically from the map
§ fabrika + merkez ⇒ § factories + hub
denenen en çok-fabrika değerleri ⇒ factory limits tried
§→§ fab ⇒ §→§ factories
en büyük § makine ⇒ largest § machines
sınır § makine/fabrika ⇒ limit § machines per factory
§ km/dk ⇒ § km/min
§ km/dk taşıma ⇒ § km/min of transport
faz §-§ ⇒ phases §-§
aşama başına § dk ⇒ § min per phase
§ eşya ⇒ § items
Asansör, Milestone ve MAM'ın istediği ara parçalar ⇒ elevator, Milestone and MAM parts
inşaat malzemesi hıza katılmadı, toplam adet olarak aşağıda ⇒ building materials are not part of the rates, their totals are listed below
@ § adet ⇒ § @s
en çok kazandıran § eşyaya ⇒ on the § items where they save the most
üretilemediği için çıkarıldı ⇒ removed because they cannot be made
kayıtta § üretim makinesi kurulu, § saat oynanmış; kurulu olanlar yeniden sayılmadı, Depot + envanter stoktan düşüldü ⇒ the save has § production machines and § hours of play; built machines are not counted again, Depot + inventory were subtracted
§ dk içinde ⇒ within § min
§ Uzay Asansörü parça türü ⇒ § types of Space Elevator parts
maliyetler manual ⇒ costs manual
Bu tariflerle üretilemediği için plandan çıkarıldı: ⇒ Removed from the plan because these recipes cannot make them:
Yeni plan kurulamadı: ⇒ Could not build the new plan:
Ekrandaki plan önceki haritaya ve ayarlara göre. ⇒ The plan on screen is still for the previous map and settings.
Hesaplanamadı ⇒ Could not calculate
hesaplanamadı ⇒ could not calculate
Önceki geçerli plan korunuyor ⇒ The last valid plan is kept
§ açık şematik, § açık alternatif tarif yüklendi. ⇒ Loaded § unlocked schematics and § unlocked alternate recipes.
Oyun ayarında düğümlerin türü değiştirilmiş ama yeni hali kayıttan okunamadı ⇒ The game settings change the node types, but the new ones could not be read from the save
Oyun ayarında düğümlerin saflığı değiştirilmiş ama yeni hali kayıttan okunamadı ⇒ The game settings change the node purity, but the new values could not be read from the save
Oyun ayarında düğümlerin türü ve saflığı değiştirilmiş ama yeni hali kayıttan okunamadı ⇒ The game settings change node types and purity, but the new values could not be read from the save
plan varsayılan haritaya göre kuruldu ⇒ the plan uses the default map
.sav dosyasını yeniden yükle ⇒ Load the .sav file again
Uyarı kalırsa planın madenlerini oyunla karşılaştır ⇒ If this warning stays, compare the plan's nodes with the game
Save'de Recipe Parts Cost Multiplier § ⇒ The save has Recipe Parts Cost Multiplier §
Site tarif miktarlarını normal oyuna (§) göre hesaplar ⇒ The site calculates recipe amounts for the normal game (§)
bu kayıtta tariflerin istediği malzeme farklı, plan bu haliyle uymaz ⇒ in this save the recipes need different amounts, so the plan does not fit as it is
.sav'da kurulu güç var (§ MW). ⇒ The .sav has installed power (§ MW).
Santral eklemeden önce seç: ⇒ Choose before generators are added:
Mevcutları Koru (Önemse) ⇒ Keep what exists (count it)
Önemseme (Bağımsız / Tekrardan Kur) ⇒ Ignore it (independent / build again)
Önemseme (Bağımsız kur) ⇒ Ignore it (build independently)
Bağımsız kurulumda .sav düğümlerini yine de kilitli tut ⇒ Keep the .sav nodes locked even in an independent build
.sav modu ⇒ .sav mode
Koru ⇒ Keep
§ MW kurulu sayıldı ⇒ § MW counted as installed
§ düğüm kilitli ⇒ § node{s} locked
Bağımsız ⇒ Independent
mevcut santral ve üretim sayılmadı ⇒ existing generators and production not counted
.sav düğümleri kilitli ⇒ .sav nodes locked
düğümler serbest ⇒ nodes free
Değiştir ⇒ Change
Plan § @ istiyor, oyunda en çok § kullanılabilir (haritada §, §'si araştırmaya gider) ⇒ The plan wants § @s; the game allows at most § (§ on the map, § go into research)
Bazı kartlarda @'u "takma" yap ya da üretim hızını düşür ⇒ Set @ to "none" on some cards or lower the production rate
Plan § @ istiyor ⇒ The plan wants § @s
makine § ⇒ machines §
madenci ve su § ⇒ miners and water §
santral § ⇒ generators §
paketleyici § ⇒ packagers §
Haritadaki bütün Power Slug'lar @'lu @'da çevrilse § eder ⇒ All Power Slugs on the map give § when converted in a @2 with a @1
kalan § tanesi üretilmeli (@, Tier § ve MAM araştırması) ⇒ the other § must be made (@, Tier § and MAM research)
Planda dakikada § üretiliyor ⇒ The plan makes § per minute
eksik yaklaşık § saatte tamamlanır ⇒ the rest is done in about § hours
Üretimi plana ekle (§/dk; eksik yaklaşık § saatte tamamlanır) ⇒ Add production to the plan (§/min; the rest is done in about § hours)
Slug'lar düz çevrilirse en çok § çıkar ⇒ Slugs converted the plain way give at most §
yetmesi için slug'ları § @ takılı @'da çevir (en çok §) ⇒ to have enough, convert them in a @2 with § @1 (at most §)
Kömür ve Yakıt kaynakları yetmiyor ⇒ Coal and Fuel resources are not enough
§ MW açık kaldı ⇒ § MW short
Nükleer kendiliğinden eklenmedi ⇒ Nuclear was not added automatically
istersen Nükleer Kompleks kartından aç ⇒ turn it on in the Nuclear Complex card if you like
Seçili bölgede (§ km) olmayan kaynak kullanılıyor ⇒ The plan uses resources that the selected area (§ km) does not have
Bölgeyi büyüt, ya da bu kaynak için başka bölgeden taşıma gerekir ⇒ Enlarge the area, or bring this resource from elsewhere
Altyapı ve yan ürün uyarıları. Plan bunlarla da çalışır. ⇒ Infrastructure and by-product warnings. The plan works with them.
Nasıl kullanılır ⇒ How to use it
ile büyüklüğü, elektriği ve @ sayısını ayarla; emin değilsen olduğu gibi bırak. ⇒ sets the size, the power and the number of @s; leave it as it is if unsure.
Plan hazır gelir. ⇒ The plan comes ready.
Ayarı değiştirir ya da save yüklersen kendini yeniler. ⇒ It updates itself when you change a setting or load a save.
sekmesinde işleri Tier sırasıyla kur, kurduğun kutuyu işaretle. ⇒ tab: build the jobs in Tier order and tick each box you have built.
sekmesinde fabrikaların yerini ve kullanılacak madenleri gör. ⇒ tab: see where the factories stand and which nodes they use.
Oyuna devam ediyorsan önce üstteki "Save yükle" ile save dosyanı seç: kullandığın madenler ve elindeki malzeme hesaba katılır. Tek bir eşya planlamak için aynı paneldeki "Elle hedef ekle"yi aç. ⇒ If you have a running game, first pick your save file with "Load save" at the top: your miners and stock are taken into account. To plan a single item, open "Add a manual target" in the same panel.
Dünya / save ⇒ World / save
Dosya: ⇒ File:
uzantı doğru ⇒ extension is right
.sav değil ⇒ not a .sav
Okunuyor… (büyük kayıtta birkaç saniye ve yüzlerce MB bellek kullanabilir) ⇒ Reading… (a big save can take a few seconds and hundreds of MB of memory)
Okunamadı: ⇒ Could not read:
Save ayrıntıları ⇒ Save details
save'den (gerçek) ⇒ from the save (real)
Oyun sürümü (build) ⇒ Game version (build)
Oynama süresi ⇒ Play time
§ sa § dk ⇒ § h § min
Okuma süresi / nesne ⇒ Read time / objects
Düğüm ayarları ⇒ Node settings
saflık değişmemiş ⇒ purity unchanged
hepsi pure ⇒ all pure
hepsi normal ⇒ all normal
hepsi impure ⇒ all impure
rastgele ⇒ random
artırılmış ⇒ increased
azaltılmış ⇒ decreased
tür değişmemiş ⇒ types unchanged
tür karıştırılmış ⇒ types shuffled
varsayılan ⇒ default
Oyun çarpanları ⇒ Game multipliers
güç § ⇒ power §
tarif § ⇒ recipes §
Uzay Asansörü § ⇒ Space Elevator §
Faz ⇒ Phase
şimdi §, hedef § ⇒ now §, target §
Açık alternatif tarif ⇒ Unlocked alternate recipes
Depot kademesi ⇒ Depot tier
@ (envanter + Depot) ⇒ @ (inventory + Depot)
@ / Slug (envanter + Depot) ⇒ @ / Slug (inventory + Depot)
§ shard · slug: mavi §, sarı §, mor § ⇒ § shards · slugs: blue §, yellow §, purple §
§ seçilmemiş ⇒ § unclaimed
? seçilmemiş ⇒ ? unclaimed
§ kapsül açıldı ⇒ § drop pods opened
haritaya eşlenen § ⇒ § matched to the map
Toplananlar (haritaya işlendi) ⇒ Collected (marked on the map)
yok ⇒ none
boş ⇒ empty
Kurulu üretim makinesi ⇒ Production machines built
Uzay Asansörü teslimat ⇒ Space Elevator deliveries
henüz teslim yok ⇒ nothing delivered yet
Envanter (ilk §) ⇒ Inventory (first §)
Depot stoğu ⇒ Depot stock
§ kalem ⇒ § item{s}
Plan § @ ister, sende § var ⇒ The plan needs § @s, you have §
§ eksik ⇒ § short
yeter ⇒ enough
Oyuncu konumuna en yakın toplanmamış @ (yatay, kuş uçuşu) ⇒ Nearest uncollected @s to the player (horizontal, straight line)
@ kapsülleri save'de GUID ile saklanır (oyun dosyasındaki GUID ile eşlenir) ⇒ The save stores @ drop pods by GUID (matched with the GUIDs in the game file)
§ açılmış kapsül konuma eşlenemedi ⇒ § opened pods could not be matched to a place
Açık alternatif tarifler plana otomatik uygulandı (Planlayıcı > Açık/kapalı). Kilidi açık olmayan tarifler planda önerilmez; Alt Tarifler sekmesinde kapalılar görünür. ⇒ Unlocked alternate recipes were applied to the plan automatically. Locked recipes are not suggested.
Save okunamadı ⇒ Could not read the save
Plan değişmedi ⇒ The plan has not changed
.sav dosyası değil ya da boş ⇒ not a .sav file, or empty
bu tarayıcıda Web Worker yok ⇒ this browser has no Web Worker
Save okunuyor… ⇒ Reading the save…
bilinmeyen hata ⇒ unknown error
işçi hatası ⇒ worker error
ayrıştırıcı çıktısı beklenen biçimde değil (levels yok) ⇒ the parser output has an unexpected format (no levels)
güç +§ MW ⇒ power +§ MW
güç § MW ⇒ power § MW
hammadde ⇒ raw material
su hariç) +§% ⇒ without water) +§%
su hariç) §% ⇒ without water) §%
§ adım etkilendi ⇒ § steps affected
tarifler ve fabrika yerleri sabit tutuldu ⇒ recipes and factory locations kept fixed
En iyisini yeniden ara ⇒ Search for the best again
Tarifleri, @ dağıtımını ve fabrika yerlerini baştan arar (yaklaşık yarım dakika) ⇒ Searches recipes, @ placement and factory locations from scratch (about half a minute)
tarifler sabit tutulamadı (yeni tarif/santral gerekti), serbest çözüldü ⇒ recipes could not be kept (a new recipe or generator was needed), solved freely
Tren ve durak gücü (dahil) ⇒ Train and station power (included)
Tren ve durak gücü + pompa (dahil) ⇒ Train and station power + pumps (included)
Ek santral ⇒ Extra generators
bağlantı yok ⇒ no connection
@ (paketleme) ⇒ @ (packaging)
§ tane (§/§ makineye yeter) ⇒ § each (enough for §/§ machines)
§ tane (kalmadı) ⇒ § (none left)
En çok §: makinenin tek bandı ya da borusu daha fazlasını taşımaz ⇒ At most §: the machine's single belt or pipe carries no more
§ Su/dk ⇒ § water/min
su uzak/yüksek, paketli taşınır ⇒ water is far or high, moved packaged
Paketleyici hızı yüzdesi ⇒ Packager clock speed in percent
Fabrika yok. ⇒ No factory.
(başta) ⇒ (at the start)
bu ayarda Tier § bitince § MW gerekir, kurulu § MW. ⇒ with these settings § MW are needed once Tier § is done and § MW are installed.
Önce § MW kadar ek santral kur, yoksa şalter atar. ⇒ First build extra generators for about § MW, otherwise the breaker trips.
Önce § GW kadar ek santral kur, yoksa şalter atar. ⇒ First build extra generators for about § GW, otherwise the breaker trips.
O girişe taze sıvı bağlama. ⇒ Do not connect fresh fluid to that input.
¤ birbirini besler, kendi kendine başlamaz ⇒ ¤ feed each other and do not start on their own
Bir kez elle @ (#§) girişine § stack @ koy ⇒ Once, put § stack of @2 into the input of @1 (#§1) by hand
elinde yoksa bir @'de kısa süre standart @ tarifini çalıştır ⇒ if you have none, run the standard recipe @2 in a @1 for a short time
ana planın Depot'undan al ⇒ take it from the main plan's Depot
başka yoldan bul ⇒ get it some other way
Eldeki güç yakıt zincirini başlatmaya yetmiyor: önce en az § MW kadar ek santral kur. ⇒ The power you have is not enough to start the fuel chain: first build extra generators for at least § MW.
Eldeki güç yakıt zincirini başlatmaya yetmiyor: önce en az § MW kadar @ kur. ⇒ The power you have is not enough to start the fuel chain: first build @s for at least § MW.
Eldeki güç yakıt zincirini başlatmaya yetmiyor: önce en az § GW kadar ek santral kur. ⇒ The power you have is not enough to start the fuel chain: first build extra generators for at least § GW.
Eldeki güç yakıt zincirini başlatmaya yetmiyor: önce en az § GW kadar @ kur. ⇒ The power you have is not enough to start the fuel chain: first build @s for at least § GW.
elle eklenen ⇒ added by hand
§ eşyada tüketim üretimi aşıyor ⇒ § item{s} use more than the plan makes
§ gün ⇒ § days
Bölge dışından düğüm ⇒ Nodes from outside the area
Seçilen bölgenin düğümleri yetmediği için en yakın komşu bölgeden tamamlandı. Taşıma "Tren hatları" bölümüne ve fabrika çekmecesine dahildir. ⇒ The nodes of the selected area were not enough, so the rest comes from the nearest neighbouring area. The transport is part of "Train lines" and of the factory panel.
§ düğüm, en uzağı § km ⇒ § node{s}, the farthest at § km
Ham madde yetmiyor ⇒ Not enough raw material
§/dk gerekli, seçilen bölgenin düğümleri §/dk verebilir (§/dk eksik) ⇒ §/min needed, the nodes of the selected area can give §/min (§/min short)
oyun sonu çıkarıcı ve bant seviyesinde yeter ⇒ enough with the late-game miners and belts
Bu bölgeyle yaklaşık en çok Ballistic §/dk yapılabilir (doğrusal tahmin). Çare: Ballistic hızını düşür ya da fabrika sayısı/bölge seçimini genişlet. Oyunda ölçülmedi. ⇒ With this area about §/min of Ballistic Warp Drive is possible at most (linear estimate). Lower its rate, or allow more factories or a larger area. Not measured in the game.
Haritadaki gerçek ham madde düğümlerine göre otomatik seçildi (denenen "en çok fabrika" değerleri ⇒ Chosen automatically from the real resource nodes on the map ("most factories" values tried
Az fabrika = az taşıma ama dev fabrika; çok fabrika = küçük fabrikalar ama uzun hat. ⇒ Few factories = little transport but a giant factory; many factories = small factories but long lines.
Ham maddeler bulundukları yere göre gruplandı (en çok § fabrika, Gelişmiş ayarlardan değişir). ⇒ Raw materials are grouped by location (at most § factories, change it in the advanced settings).
Ham maddeler bulundukları yere göre gruplandı (en çok sınırsız fabrika, Gelişmiş ayarlardan değişir). ⇒ Raw materials are grouped by location (no limit on factories, change it in the advanced settings).
(yerini sen seçtin) ⇒ (location chosen by you)
kayıttaki § kullanılan düğüm hariç ⇒ without the § nodes used in the save
Kayıttaki binaların üstüne fabrika konmadı. ⇒ No factory is placed on top of buildings from the save.
düğümler save'den: hepsi varsayılan gibi ⇒ nodes from the save: all as in the default map
düğümler save'den: § düğümün saflığı varsayılandan farklı ⇒ nodes from the save: the purity of § node{s} differs from the default
düğümler save'den: § düğümün saflığı ve § düğümün türü varsayılandan farklı ⇒ nodes from the save: the purity of § and the type of § nodes differ from the default
düğümler varsayılan haritadan; save'dekiler için .sav dosyasını yeniden yükle ⇒ nodes from the default map; load the .sav file again to use the ones in the save
Dikkat: § düğümün yeri kayıtla uyuşmuyor, oraları haritada kontrol et ⇒ Note: § node{s} do not match the save, check those places on the map
Tren hatları ⇒ Train lines
§ tren ⇒ § train{s}
§ km ortak ray ⇒ § km of shared rail
Duraklar tek ray ağında birleşir; her hattı ayrı döşemek § km tutardı. Her tren § lokomotif + § vagon. Ray boyu = kuş uçuşu × § tahmini; seyir süresine eğim, sinyal ve kalkış/duruş için § pay eklendi (varsayım, Gelişmiş ayarlar). Yoğun ağda gidiş ve dönüş için çift ray döşe. § m içindeki madenler bir durakta toplanır; düğümlerden durağa toplam § km bant/boru inşaat malzemesine dahildir. Ray, durak ve tren adetleri "Altyapı" listesindedir. ⇒ The stations share one rail network; laying every line separately would take § km. Each train has § locomotive + § cars. Rail length = straight line × § (estimate); § was added to the travel time for slopes, signals and starting or stopping (assumption, advanced settings). Lay double track in a busy network. Nodes within § m share one station; the § km of belts and pipes from the nodes to the stations are part of the building materials. The numbers of rails, stations and trains are in the "Infrastructure" list.
Hat ⇒ Line
Eşya ve vagon ⇒ Item and cars
Yol ⇒ Distance
Tren ⇒ Trains
Kalkış aralığı ⇒ Departure every
Durak filtresi ⇒ Station filter
Ray parçaları: eğim ve trafik ⇒ Rail sections: slope and traffic
Kot farkı oyunun arazi verisinden, düz hat boyunca (tahmin; kaya ve mağara yok). Tren aralığı: o parçadan bir yönde kaç saniyede bir tren geçtiği; sinyal bloğu bu süreden önce boşalmalı. ⇒ Height differences come from the game's terrain data along a straight line (estimate; no rocks or caves). Train interval: how often a train passes a section in one direction; the signal block must be clear before that.
Boy ⇒ Length
Kot farkı ⇒ Height difference
En dik § m ⇒ Steepest § m
Tren aralığı ⇒ Train interval
§/dk: § vagon ⇒ §/min: § car{s}
boşalt @ ⇒ unload @
yükle @ ⇒ load @
@ madeni ⇒ @ node
@ madeni § ⇒ @ node §
@ madeni durağı ⇒ @ node station
@ madeni § durağı ⇒ @ node § station
Tren ağı ⇒ Rail network
Kamyon ve drone ⇒ Trucks and drones
ray, durak, tren, direk, asansör, bant, temel, Depot, Sink; ortalama § MW ⇒ rails, stations, trains, poles, lifts, belts, foundations, Depot, Sink; average § MW
ray, durak, tren, direk, asansör, bant, temel, Depot, Sink; ortalama § GW ⇒ rails, stations, trains, poles, lifts, belts, foundations, Depot, Sink; average § GW
Ray gidiş ve dönüş için çift, her § m bir parça sayıldı. Her akış yönü iki uçta ayrı durak ister. ⇒ Rails are counted double for both directions, one piece every § m. Every flow direction needs its own station at both ends.
Köprü ayağı, ray en çok § eğimle zemini izlerken altında kalan boşluktan (§ m karo). ⇒ Bridge pillars come from the gap under the rail when it follows the ground at a slope of at most § (§ m tiles).
İstasyon sürekli § MW, platform yalnız yükleme ve boşaltmada § MW sayıldı (wiki). ⇒ A station counts as § MW all the time, a platform as § MW only while loading and unloading (wiki).
Mesafe ölçme açık: ⇒ Distance tool is on:
birinci noktaya tıklayın (düğüm veya toplanabilirin yanına tıklarsanız ona yapışır). ⇒ click the first point (it snaps to a node or collectible nearby).
ikinci noktaya tıklayın (düğüm veya toplanabilirin yanına tıklarsanız ona yapışır). ⇒ click the second point (it snaps to a node or collectible nearby).
yatay (§ km, ≈ § temel) ⇒ horizontal (§ km, ≈ § foundations)
· yükseklik farkı § m · doğrusal § m ⇒ · height difference § m · straight line § m
yatay (§ km, ≈ § temel) · yükseklik farkı § m · doğrusal § m ⇒ horizontal (§ km, ≈ § foundations) · height difference § m · straight line § m
(yükseklik: iki nokta da düğüm/toplanabilir olmalı) ⇒ (height: both points must be a node or collectible)
Kuş uçuşu; yol/ray uzunluğu değildir. ⇒ Straight line, not the length of a road or rail.
Temizle ⇒ Clear
Hücre ⇒ Cell
hücre ⇒ cell
biyom adayı yok ⇒ no biome candidate
koordinat (m): x §, y §, yükseklik § ⇒ coordinates (m): x §, y §, height §
Koordinat (m): x §, y §, yükseklik § ⇒ Coordinates (m): x §, y §, height §
Toplandı ⇒ Collected
Tür: node ⇒ Type: node
Tür: deposit ⇒ Type: deposit
Tür: well ⇒ Type: well
Tür: geyser ⇒ Type: geyser
saflık: ⇒ purity:
oyun verisi ⇒ game data
@, § saat: ⇒ @, § clock speed:
Bu tür için tek düğüm hızı hesaplanmadı (kuyu/çökelti). ⇒ No single-node rate was calculated for this type (well/deposit).
Ortak ray § km (tahmin) ⇒ Shared rail § km (estimate)
Su yüzeyi z § m (FModel, tahmin) ⇒ Water surface z § m (FModel, estimate)
Kurulu fabrika §: § makine ⇒ Built factory §: § machines
Kurulu çıkarıcı: plan bu düğümü kullanmaz ⇒ Built miner: the plan does not use this node
(haritaya tıkla) ⇒ (click the map)
📍 Bölge seç (haritaya tıkla) ⇒ 📍 Select area (click the map)
Yarıçap ⇒ Radius
Bölgeyi kaldır ⇒ Remove area
📏 Mesafe ölç (açık) ⇒ 📏 Measure distance (on)
sonuç ⇒ results
Sonuçlara git ⇒ Go to results
modülünü taşımak için bir hücreye tıklayın. ⇒ click a cell to move this module.
Kurulu fabrikalarım (save) ⇒ My factories (save)
Kurulu santraller (save) ⇒ My generators (save)
veri yok ⇒ no data
✕ Tam ekrandan çık ⇒ ✕ Leave full screen
Uzak ya da çok akışlı yollarda tren, kamyon veya drone önerildi. ⇒ Trains, trucks or drones are suggested for long or busy routes.
Her şey bant ve boruyla: en uzun yol § m, tren ya da kamyon gerekmez. ⇒ Everything by belt and pipe: the longest route is § m, no train or truck needed.
Kurulum listesi ⇒ Build list
konum yok ⇒ no location
Haritada tıkla… ⇒ Click the map…
Otomatik yere dön ⇒ Back to the automatic location
Alanın yaklaşık § kadarı su. ⇒ About § of the area is water.
Bu alanda § kaynak düğümü var, üzerine kurma. ⇒ There are § resource nodes in this area, do not build on them.
düğüm merkezinden § km uzakta en uygun yer seçildi (düzlük, uzaklık, su ve düğüm birlikte) ⇒ the best place § km from the centre of the nodes was chosen (flatness, distance, water and nodes together)
Save'de bulunanlar ⇒ Found in the save
(haritada işaretli) ⇒ (marked on the map)
Kurulu çıkarıcı: § düğüm ⇒ Built miners: § nodes
kurulu güç § MW ⇒ installed power § MW
açık alternatif §/§ ⇒ unlocked alternates §/§
§. Kurulu güç ve düğümler plana ne yapsın? ⇒ §. How should the plan treat built power and nodes?
.sav düğümlerini yine de kilitli tut ⇒ Keep the .sav nodes locked anyway
§. Alternatif tarifler ⇒ §. Alternate recipes
Save'deki açıkları kullan ⇒ Use the ones unlocked in the save
Hepsi açık varsay ⇒ Assume all are unlocked
Plan seçimlerine göre yenilendi. ⇒ The plan was updated with your choices.
Plan hazırlanıyor; seçimlerine göre hesaplanır. ⇒ The plan is being prepared with your choices.
Plan sekmesine git ⇒ Go to the Plan tab
Eşya bulunamadı. Listeden seçin. ⇒ Item not found. Pick one from the list.
Hız §'dan büyük olmalı. ⇒ The rate must be greater than §.
bant en çok Mk.§ (§/dk), boru Mk.§ (§ m³/dk), madenci Mk.§; yalnız bu Tier'da kurulabilen alternatifler. Bölge kapasitesi hâlâ Mk.§ varsayar. ⇒ belts up to Mk.§ (§/min), pipes Mk.§ (§ m³/min), miners Mk.§; only alternates that can be built in this Tier. Area capacity still assumes Mk.§.
bant en çok Mk.§ (§/dk), boru yok, madenci Mk.§; yalnız bu Tier'da kurulabilen alternatifler. Bölge kapasitesi hâlâ Mk.§ varsayar. ⇒ belts up to Mk.§ (§/min), no pipes, miners Mk.§; only alternates that can be built in this Tier. Area capacity still assumes Mk.§.
En iyi plan yeniden aranıyor… ⇒ Searching for the best plan again…
Save seçimi sıfırlandı ⇒ Save choice reset
Mevcutları Koru ⇒ Keep what exists
Önemseme ⇒ Ignore it
Düğüm kilidi değişti ⇒ Node lock changed
En iyisi yeniden arandı ⇒ Searched for the best again
@ § yerine § alındı: oyunda kullanılabilecek en çok bu kadar var. ⇒ @: § was replaced by §, the most that can be used in the game.
ağırlıklı hammadde ⇒ weighted raw material
güç (MW) ⇒ power (MW)
bina sayısı (makine + santral) ⇒ number of buildings (machines + generators)
Kilitli tarif seçimi, kilitsiz en iyiye göre ağırlıklı hammadde § fazla. ⇒ The locked recipe choice uses § more weighted raw material than the best free choice.
Kilitli tarif seçimi, kilitsiz en iyiye göre güç (MW) § fazla. ⇒ The locked recipe choice uses § more power (MW) than the best free choice.
Kilitli tarif seçimi, kilitsiz en iyiye göre bina sayısı (makine + santral) § fazla. ⇒ The locked recipe choice needs § more buildings (machines + generators) than the best free choice.
makine saat hızı § ile § arasında olmalı ⇒ machine clock speed must be between § and §
bilinmeyen eşya: ⇒ unknown item:
hız > § olmalı ⇒ rate must be > §
hedef seçili tariflerle üretilemiyor ⇒ the target cannot be made with the selected recipes
süre > § olmalı ⇒ time must be > §
geçersiz plan dosyası ⇒ not a valid plan file
açık şematik dosyası değil ⇒ not a file of unlocked schematics
geçerli plan yok ⇒ no valid plan
Kömür (Tier §-§ payı) ve petrol yetmedi, kalan güç Uranyum santraliyle karşılandı. Atık bu planın dışında kalıyor: Nükleer Kompleks kartından Sink ya da Ficsonium modunu aç. ⇒ Coal (share of Tiers §-§) and oil were not enough, the remaining power comes from Uranium plants. The waste is outside this plan: turn on Sink or Ficsonium mode in the Nuclear Complex card.
Hızlı ⇒ Fast
Dengeli ⇒ Balanced
Rahat ⇒ Relaxed
Dengeli + madenciler § ⇒ Balanced + miners at §
Dengeli + @ ⇒ Balanced + @
Dengeli + @ + madenciler § ⇒ Balanced + @ + miners at §
aşama süresi § dk ⇒ § min per phase
§ dk, madencilere @ ⇒ § min, @s in the miners
§ dk, en çok kazandıran yerlere § @ ⇒ § min, § @s where they save the most
§ dk, § @, madencilere @ ⇒ § min, § @s, @s in the miners
Senaryolar hesaplanıyor ⇒ Calculating the scenarios
hedefler üretilemiyor ⇒ the targets cannot be made
plan kurulamadı ⇒ the plan could not be built
Oyun sonu senaryoları ⇒ Late-game scenarios
(aynı hedefler, farklı seçimler; sayılar hesaplanan, güç verideki MW değerlerinden): birini seçince plan kurulur. ⇒ (same targets, different choices; numbers are calculated, power comes from the MW values in the data): pick one and the plan is built.
Senaryo ⇒ Scenario
Güç (MW) ⇒ Power (MW)
Madenci ⇒ Miners
Yapı malzemesi (adet) ⇒ Building materials (count)
Bu senaryoyu kur ⇒ Build this scenario
Madenciler gerçek düğüm saflığıyla; üretim makineleri §; yapı malzemesi yalnız makineler (bant, boru, santral yok). ⇒ Miners use the real node purity; production machines at §; building materials cover machines only (no belts, pipes or generators).
saflık hepsi pure ⇒ purity: all pure
saflık hepsi normal ⇒ purity: all normal
saflık hepsi impure ⇒ purity: all impure
saflık rastgele ⇒ purity random
saflık artırılmış ⇒ purity increased
saflık azaltılmış ⇒ purity decreased
saflık bilinmiyor ⇒ purity unknown
kapsül açıldı ⇒ drop pods opened
seçilmemiş ⇒ unclaimed
Mk.§, impure düğüm, § saat = §/dk (etiketli taban; Docs: normal düğüm § = §/dk) ⇒ Mk.§, impure node, § clock speed = §/min (labelled basis; Docs: normal node § = §/min)
Seçilen tarifler yalnız standart tariflere göre ağırlıklı hammadde bakımından § daha verimli. ⇒ The chosen recipes use § less weighted raw material than standard recipes only.
Seçilen tarifler yalnız standart tariflere göre güç (MW) bakımından § daha verimli. ⇒ The chosen recipes use § less power (MW) than standard recipes only.
Seçilen tarifler yalnız standart tariflere göre makine sayısı bakımından § daha verimli. ⇒ The chosen recipes need § fewer machines than standard recipes only.
Seçilen tarifler yalnız standart tariflere göre bina sayısı (makine + santral) bakımından § daha verimli. ⇒ The chosen recipes need § fewer buildings (machines + generators) than standard recipes only.
Kilitli tarif seçimi, kilitsiz en iyiye göre makine sayısı § fazla. ⇒ The locked recipe choice needs § more machines than the best free choice.
bölge oyun sonunda yeter (Mk.§ madenci, Mk.§ bant, §/dk), ama Tier §'de (@, bant sınırı) yetersiz ⇒ the area is enough late in the game (Mk.§ miner, Mk.§ belt, §/min), but not in Tier § (@, belt limit)
bölge Mk.§ ile bile yetmez ⇒ the area is not enough even with Mk.§
§/dk eksik kalır ⇒ §/min short
§/dk eksik ⇒ §/min short
Tier profili ⇒ Tier profile
@ Tier §'de açılır (profil Tier §); @ bu Tier'da kurulamaz. ⇒ @ unlocks in Tier § (profile Tier §); @ cannot be built in this Tier.
@: alternatif tarif hiçbir yerde açılmıyor görünüyor. ⇒ @: this alternate recipe does not seem to unlock anywhere.
@ alternatifi Tier §'den önce kurulamaz (Tier § profilinde). ⇒ The alternate @ cannot be built before Tier § (profile Tier §).
@ tarifi Tier §'de açılır (profil Tier §). ⇒ The recipe @ unlocks in Tier § (profile Tier §).
Boru hattı Tier §'te açılır (profil Tier §); sıvı/gaz taşıyan adımlar bu Tier'da kurulamaz. ⇒ Pipelines unlock in Tier § (profile Tier §); steps with fluids or gases cannot be built in this Tier.
@: su hattı ister. ⇒ @: needs a water line.
@: petrol hattı ister. ⇒ @: needs an oil line.
@: petrol hattı ve @ ister. ⇒ @: needs an oil line and @.
@: su hattı ve petrol hattı ve @ ister. ⇒ @: needs a water line, an oil line and @.
@ yan ürünü §/dk fazla. İşlenmez veya depolanmazsa fabrika tıkanır. ⇒ By-product @, §/min too much. If it is not used or stored, the factory backs up.
Makine hızı ⇒ Machine clock speed
Paketleyici hızı ⇒ Packager clock speed
Hedef hız ⇒ Target rate
Tarif ⇒ Recipe
Tarif yasaklandı ⇒ Recipe turned off
Tarif geri açıldı ⇒ Recipe turned on again
Plan yüklenemedi: ⇒ Could not load the plan:
bu dosya ana planın; "Ana plan" sayfasında yükle ⇒ this file belongs to the main plan; load it on the "Main plan" page
bu dosya ek fabrikanın; "Ek fabrika" sayfasında yükle ⇒ this file belongs to the extra factory; load it on the "Extra factory" page
bu plan daha yeni bir sürümden (§) ⇒ this plan comes from a newer version (§)
Mevcut plan değişmedi. ⇒ The current plan has not changed.
Açık şematik dosyası okunamadı: ⇒ Could not read the file of unlocked schematics:
@ (#§) birbirini besler, kendi kendine başlamaz ⇒ @ (#§) feeds itself and does not start on its own
@ Tier §'de açılır (profil Tier §): atlandı. ⇒ @ unlocks in Tier § (profile Tier §): skipped.
Yer, arazi, su ve kurulum listesi ↓ ⇒ Location, terrain, water and build list ↓
tahmin ⇒ estimate
(harita ölçümü; oyundaki koordinatla birebir doğrulanmadı) ⇒ (measured on the map; not checked one-to-one with in-game coordinates)
Yer: ⇒ Location:
Arazi (§ m kare): yükseklik farkı yaklaşık ⇒ Terrain (§ m square): height difference about
(ortalama eğim §); yer tüm harita taranarak seçildi (Plan sekmesi, "Fabrika yerleri") ⇒ (average slope §); the location was chosen by scanning the whole map (Plan tab, "Factory locations")
(ortalama eğim §) ⇒ (average slope §)
(oyunun arazi verisi, § m hücre; kaya ve mağara yok) ⇒ (the game's terrain data, § m cells; no rocks or caves)
Alan ihtiyacı (tek kat): yaklaşık ⇒ Area needed (one floor): about
, § katta § × § m ⇒ , on § floors § × § m
(makine tabanları § m²; makine boyuna § m koridor varsayımı; madenci, depo ve istasyon hariç) ⇒ (machine footprints § m²; assumes a § m aisle along the machines; without miners, storage and stations)
Madenciler ⇒ Miners
saf ⇒ pure
saf değil ⇒ impure
hız § ⇒ clock speed §
Su ⇒ Water
su § m³/dk ⇒ water § m³/min
Sudan gelen (santraller dahil, yan ürün su geri kullanılır) § m³/dk ⇒ From the water (generators included, by-product water is reused) § m³/min
en az § boru hattı ⇒ at least § pipeline{s}
en az § boru hattı, § × Pompa Mk.§ ⇒ at least § pipeline{s}, § × Pump Mk.§
paketli taşınır ⇒ moved packaged
§ + § @ ⇒ § + § @
§ kamyon ⇒ § truck{s}
§ drone ⇒ § drone{s}
dolaşan yaklaşık § boş kutu ⇒ about § empty canisters in circulation
bir kez üretilir, geri döner ⇒ made once, they come back
en yakın su § km ⇒ nearest water § km
yükseklik farkı § m ⇒ height difference § m
Makineler ⇒ Machines
saat § ⇒ clock speed §
saat § × § + § × § ⇒ clock speed § × § + § × §
@ §/makine ⇒ § @ per machine
Madenden fabrikaya taşıma ⇒ Transport from the nodes to the factory
en uzak § km ⇒ the farthest § km
Doğrudan ⇒ Direct
Durak § ⇒ Station §
§ düğüm ⇒ § node{s}
bant ×§ ⇒ belt ×§
boru ×§ ⇒ pipe ×§
kamyon ×§ ⇒ truck ×§
drone ×§ ⇒ drone ×§
tren ⇒ train
hat toplamı § m ⇒ line total § m
düğümden durağa hat § m ⇒ line from node to station § m
§ m içindeki düğümler bir durakta toplanır (varsayım); düğümden durağa her düğüm ayrı hat; uzunluk düz çizgide, aradaki tepeler dahil (tahmin). ⇒ Nodes within § m share one station (assumption); every node has its own line to the station; lengths are straight lines including the hills in between (estimate).
📍 Haritada yerini seç ⇒ 📍 Choose the location on the map
Gelen ⇒ Incoming
Giden ⇒ Outgoing
Fabrika E ⇒ Factory E
Fabrika F ⇒ Factory F
Fabrika G ⇒ Factory G
Fabrika H ⇒ Factory H
Fabrika I ⇒ Factory I
Fabrika J ⇒ Factory J
Fabrika K ⇒ Factory K
Fabrika L ⇒ Factory L
§ çıkarıcı = § Mk.§ boru (§ m³/dk) ⇒ § extractors = § Mk.§ pipe (§ m³/min)
§ çıkarıcı ⇒ § extractor{s}
Package @ (kaynakta) ⇒ Package @ (at the source)
@ (fabrikada) ⇒ @ (at the factory)
§ düğüm, hız §, § ⇒ § node{s}, clock §, §
§ düğüm, hız §, §, § ⇒ § node{s}, clock §, §, §
§ düğüm, hız §, §, § @ ⇒ § node{s}, clock §, §, § @{s}
§ düğüm, hız §, §, §, § @ ⇒ § node{s}, clock §, §, §, § @{s}
(direk, asansör, bant, temel, Depot, Sink) ⇒ (poles, lifts, belts, foundations, Depot, Sink)
(ray, durak, tren, direk, asansör, bant, temel, Depot, Sink) ⇒ (rails, stations, trains, poles, lifts, belts, foundations, Depot, Sink)
Haritada § m aralıklı her nokta denendi. Yer ve düğümler birlikte seçildi: ham madde uzaklığı, döşenecek hat, su uzaklığı ve yüksekliği, öbür fabrikalar, arazi pürüzü, alana düşen düğüm ve su. Sonuç tahmin. "§. en iyi yer" en az § km uzaktaki sıradaki seçenektir. ⇒ Every point on the map was tried, § m apart. Location and nodes were picked together: distance to raw material, length of belts and pipes, distance and height of water, the other factories, rough ground, nodes and water inside the area. The result is an estimate. "§. best place" is the next option at least § km away.
Birim maliyetler oyun dosyasından, adetler tahmin. ⇒ Unit costs come from the game file, the amounts are estimates.
Fabrika içi parçalar, örnek bir kayıttaki § makinenin makine başına ortalamasıyla hesaplandı; bant türleri de o kayıttaki karışım. ⇒ Parts inside the factory use the average per machine of § machines in a sample save, and so does the mix of belts.
Temel, fabrika alanı ÷ § m². ⇒ Foundations = factory area ÷ § m².
Kule hattı fabrikaları § m aralıkla bağlar, madenlere direk hattı gider. ⇒ A tower line links the factories every § m, pole lines go to the nodes.
Hepsi inşaat malzemesine dahildir. ⇒ All of it is part of the building materials.
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda) = § makine → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §) = § machines → § building{s}
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda, @'lu) = § makine → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §, with @) = § machines → § building{s}
Gerek: §/dk @ ÷ makine başı §/dk (§ hızda, § makinede @: ortalama) = § makine → § yapı ⇒ Need: §/min @ ÷ §/min per machine (at §, average with @s in § machines) = § machines → § building{s}
(§ MW): hız ona verilir, kuyudaki bütün çıkarıcılara uygulanır ⇒ (§ MW): it takes the clock speed, which applies to every extractor of the well
Depolanan her eşyaya bir Uploader, bir sandık (§ stack) ve taşanı ayıran @ sayıldı; her Uploader bir @ ister: § adet, haritadan toplanır. ⇒ Each stored item gets an Uploader, a container (§ stacks) and a @ for the overflow; each Uploader needs a @: § of them, collected on the map.
Haritada § m aralıklı her nokta denendi. ⇒ Every point on the map was tried, § m apart.
Yer ve düğümler birlikte seçildi: ham madde uzaklığı, döşenecek hat, su uzaklığı ve yüksekliği, öbür fabrikalar, arazi pürüzü, alana düşen düğüm ve su. ⇒ Location and nodes were picked together: distance to raw material, length of belts and pipes, distance and height of water, the other factories, rough ground, nodes and water inside the area.
Ağırlıklar varsayım olduğu için § farklı ağırlık durumunda denendi; bu yerleşim en kötü durumda en iyiden en çok § geride. ⇒ The weights are assumptions, so § different sets were tried; in the worst case this layout is at most § behind the best.
Sonuç tahmin. ⇒ The result is an estimate.
"§. en iyi yer" en az § km uzaktaki sıradaki seçenektir. ⇒ "§. best place" is the next option at least § km away.
Duraklar tek ray ağında birleşir; her hattı ayrı döşemek § km tutardı. ⇒ The stations share one rail network; laying every line separately would take § km.
Her tren § lokomotif + § vagon. ⇒ Each train has § locomotive + § cars.
Ray boyu = kuş uçuşu × § tahmini; seyir süresine eğim, sinyal ve kalkış/duruş için § pay eklendi (varsayım, Gelişmiş ayarlar). ⇒ Rail length = straight line × § (estimate); § was added to the travel time for slopes, signals and starting or stopping (assumption, advanced settings).
Yoğun ağda gidiş ve dönüş için çift ray döşe. ⇒ Lay double track in a busy network.
§ m içindeki madenler bir durakta toplanır; düğümlerden durağa toplam § km bant/boru inşaat malzemesine dahildir. ⇒ Nodes within § m share one station; the § km of belts and pipes from the nodes to the stations are part of the building materials.
Ray, durak ve tren adetleri "Altyapı" listesindedir. ⇒ The numbers of rails, stations and trains are in the "Infrastructure" list.
Kot farkı oyunun arazi verisinden, düz hat boyunca (tahmin; kaya ve mağara yok). ⇒ Height differences come from the game's terrain data along a straight line (estimate; no rocks or caves).
Tren aralığı: o parçadan bir yönde kaç saniyede bir tren geçtiği; sinyal bloğu bu süreden önce boşalmalı. ⇒ Train interval: how often a train passes a section in one direction; the signal block must be clear before that.
Ray gidiş ve dönüş için çift, her § m bir parça sayıldı. ⇒ Rails are counted double for both directions, one piece every § m.
Her akış yönü iki uçta ayrı durak ister. ⇒ Every flow direction needs its own station at both ends.
Her şey bant ve boruyla: en uzun yol § km, tren ya da kamyon gerekmez. ⇒ Everything by belt and pipe: the longest way is § km, no trains or trucks needed.
Pompa: @, her § m yokuşa bir tane. ⇒ Pumps: @, one per § m of climb.
Uzunluk ve yokuş düz çizgide, aradaki tepeler dahil (tahmin). ⇒ Length and climb are along a straight line, hills on the way included (estimate).
Montaj fabrikası ⇒ Assembly factory
Montaj fabrikası · X§Y§ ⇒ Assembly factory · X§Y§
Demir madeni ⇒ Iron mine
Bakır madeni ⇒ Copper mine
Kireçtaşı madeni ⇒ Limestone mine
Kömür madeni ⇒ Coal mine
Kateryum madeni ⇒ Caterium mine
Kuvars madeni ⇒ Quartz mine
Kükürt madeni ⇒ Sulfur mine
Alüminyum madeni ⇒ Bauxite mine
Boksit madeni ⇒ Bauxite mine
Uranyum madeni ⇒ Uranium mine
SAM madeni ⇒ SAM mine
Petrol madeni ⇒ Oil field
Azot madeni ⇒ Nitrogen wells
(tüm harita tarandı; düğümler save'den: § düğümün saflığı varsayılandan farklı; kayıttaki § kullanılan düğüm hariç) ⇒ (whole map searched; nodes from the save: the purity of § node{s} differs from the default; without the § nodes used in the save)
(tüm harita tarandı; kayıttaki § kullanılan düğüm hariç) ⇒ (whole map searched; without the § nodes used in the save)
tüm harita tarandı ⇒ whole map searched
ana planın § madeni ve § fabrika alanı hariç ⇒ without the § nodes and § factory areas of the main plan
Power Slug (mavi) § ⇒ Power Slug (blue) §
Power Slug (sarı) § ⇒ Power Slug (yellow) §
Power Slug (mor) § ⇒ Power Slug (purple) §
düğümler varsayılan haritadan ⇒ nodes from the default map
save'dekiler için .sav dosyasını yeniden yükle ⇒ load the .sav file again to use the ones in the save
X§Y§ · x §, y § (toplam −§) ⇒ X§Y§ · x §, y § (total −§)
toplam −§ ⇒ total −§
Makine ⇒ Machines
§ dk ⇒ § min
§ sn ⇒ § s
Bu plan nedir? Neden § fabrika? ⇒ What is this plan? Why § factories?
@ §/dk: § vagon ⇒ @ §/min: § car{s}
`;
  // Yalnız bu sözcüklerden oluşan parça iki dilde aynıdır
  const SAME = new Set('calculated stack HUB fab MB KB ms GUID Web Worker MW GW Mk imported z Tier Depot Sink Fab A B C D M X Y x y m km cm EN TR FICSIT Any Overflow Save Milestone MAM Splitter Merger Valve Conveyor Pole Lift Stackable Wall Outlet Basic Single Window Foundation Power Line Tower Slug Pipeline Pump Support Industrial Storage Container Uploader impure normal pure sav PNG min Pressurizer'.split(' '));
  const TABLE = new Map(), miss = new Set(), cache = new Map(), mem = new WeakMap(), P = 0xE000, TOK = '[\uE000-\uF8FF]';
  DICT.split('\n').forEach(l => { const i = l.indexOf(' ⇒ '); if (i < 0) return; const a = l.slice(0, i), b = l.slice(i + 3); TABLE.set(a, b); if (/[^:.][:.]$/.test(a) && b.endsWith(a.slice(-1)) && !TABLE.has(a.slice(0, -1))) TABLE.set(a.slice(0, -1), b.slice(0, -1)); }); // cümle ortada bölününce noktası ya da iki noktası ayraçta kalır
  let NAMES, TRN;
  function init() {
    const D = g.SFData, s = new Set();
    [D.items, D.machines, D.schematics || {}, (g.SFInfra || {}).parts || {}].forEach(o => Object.values(o).forEach(x => x && x.n && s.add(x.n)));
    (((g.SFCore || {}).world || {}).BIOMES || []).forEach(b => s.add(b[0]));
    D.recipes.forEach(r => { const n = r.n.replace(/^Alternate: /, ''); s.add(r.n).add(n).add('Alt: ' + n); });
    NAMES = new RegExp('(?<![A-Za-z])(?:' + [...s].filter(x => x.length > 2).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-z])', 'g');
    TRN = new Set([...Object.values(g.SFNames.TR), ...Object.values((g.SFInfra || {}).parts || {}).map(x => x.tr)]);
  }
  const NUM = /(%\s?)?((?:(?<=^|[\s(])-)?(?:[1-9]\d{0,2}(?:\.\d{3})+(?!\d)|\d+)(?:,\d+)?)/g, num = t => t.replace(/[.,]/g, c => c === '.' ? ',' : '.');
  const REF = `${TOK}(?: yakma)? \\(#${TOK}\\)`, REFS = new RegExp(`${REF}(?:(?:, | ve )${REF})*`, 'g'), ANY = new RegExp(TOK, 'g');
  // Yazıyı çevirir; bilinmeyen parça olduğu gibi kalır ve miss'e yazılır
  function tr(text) {
    if (!NAMES) init();
    const raw = text.replace(/\s+/g, ' '), t = raw.trim(); if (!t) return text;
    if (!cache.has(t)) cache.set(t, make(t));
    return (raw[0] === ' ' ? ' ' : '') + cache.get(t) + (raw.length > 1 && raw.endsWith(' ') ? ' ' : '');
  }
  function make(t) {
    const tok = [], put = (c, v, one) => String.fromCharCode(P + tok.push({ c, v, one }) - 1), at = c => tok[c.charCodeAt(0) - P];
    const key = s => s.replace(ANY, c => at(c).c), out = s => s.replace(ANY, c => at(c).v);
    let s = t.replace(/ \(([^()]+(?:\([^()]*\))?)\)/g, (m, x) => TRN.has(x) ? '' : m).replace(NAMES, m => put('@', m)).replace(NUM, (m, p, n) => put('§', num(n) + (p ? '%' : ''), n === '1'));
    s = s.replace(REFS, m => put('¤', out(m).replace(/([^,]+) yakma \(/g, '$1 (').replace(/ ve /g, ' and ')));
    const fill = (e, src) => { const all = { '§': [], '@': [], '¤': [] }, i = { '§': 0, '@': 0, '¤': 0 }; let last; (src.match(ANY) || []).forEach(c => all[at(c).c].push(at(c)));
      return e.replace(/([§@¤])(\d)?|\{s\}/g, (m, c, n) => { if (m === '{s}') return last && last.one ? '' : 's'; const x = all[c][n ? n - 1 : i[c]++]; if (c === '§') last = x; return x ? x.v : m; }); };
    const hit = x => { const e = TABLE.get(key(x)); return e == null ? null : fill(e, x); };
    const unit = x => x.replace(/\/dk(?!\p{L})/gu, '/min'), same = x => (x.replace(ANY, ' ').match(/\p{L}+/gu) || []).every(w => SAME.has(w));
    // Önce tam karşılık; sonra baştaki ya da sondaki işaretler atılarak; sonra en güçlü ayraçtan bölünerek
    const SEP = [/(?<![\uE000-\uF8FF])([.!?] )(?=\S)/, /([.!?] )(?=\S)/, /( · )/, /(; )/, /(: )/, /( [→←↔] )/, /( \()/, /(, )/, /( \+ )/, /( ve )/];
    const go = x => {
      const [, a, b, c] = /^([^\p{L}\uE000-\uF8FF]*)(.*?)([^\p{L}\uE000-\uF8FF]*)$/u.exec(x);
      for (const [p, y, q] of [['', x, ''], [a, b + c, ''], ['', a + b, c], [a, b, c]]) { const h = hit(y); if (h != null) return out(p) + h + out(q); }
      if (same(unit(x))) return out(unit(x));
      for (const re of SEP) { const p = x.split(re); if (p.length < 2) continue; const r = p.map((y, i) => i % 2 ? (y === ' ve ' ? ' and ' : y) : y && go(y)); if (!r.includes(null)) return r.join(''); }
      return null;
    };
    const r = go(s); if (r == null) { miss.add(key(s)); return s.split(/(?<=[^\uE000-\uF8FF][.:;] )|(?<=[.] )(?=\p{Lu})/u).map(x => go(x) || out(x)).join(''); } // araya giren hata yazısı yüzünden cümlenin geri kalanı Türkçe kalmasın
    return r;
  }
  // Sayfa: yazı düğümleri ve ipuçları yerinde değişir, ilk halleri saklanır; EN'den çıkınca geri konur
  const ATTR = ['title', 'aria-label', 'placeholder'];
  let obs = null;
  const lines = t => t.split('\n').map(tr).join('\n');
  function put(n, back) {
    const m = mem.get(n) || {}, one = (k, cur, f, set) => { const o = m[k]; if (back) { if (o && o.en === cur) set(o.tr); return; } if (cur == null || (o && o.en === cur)) return; const en = f(cur); if (en !== cur) { m[k] = { tr: cur, en }; mem.set(n, m); set(en); } };
    if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test((n.parentNode || {}).nodeName)) one('t', n.data, tr, v => { n.data = v; }); }
    else if (n.nodeType === 1) ATTR.forEach(a => one(a, n.getAttribute(a), lines, v => n.setAttribute(a, v)));
  }
  function page(root, back) { const w = document.createTreeWalker(root, 5); for (let n = root; n; n = w.nextNode()) put(n, back); }
  function on(yes) {
    const el = document.documentElement; el.lang = yes ? 'en' : 'tr';
    if (!yes) { if (obs) { obs.disconnect(); obs = null; page(el, true); } return; }
    page(el);
    if (!obs) { obs = new MutationObserver(l => l.forEach(r => r.type === 'childList' ? r.addedNodes.forEach(n => page(n)) : put(r.target))); obs.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); }
  }
  const raw = el => el ? [...el.childNodes].map(n => { const o = (mem.get(n) || {}).t; return n.nodeType !== 3 ? raw(n) : o && o.en === n.data ? o.tr : n.data; }).join('') : ''; // çevrilmemiş yazı: kayıt anahtarı olan yerlerde
  g.SFEN = { TABLE, tr, miss, page, on, raw };
  if (typeof module !== 'undefined') module.exports = g.SFEN;
})(typeof globalThis !== 'undefined' ? globalThis : this);
