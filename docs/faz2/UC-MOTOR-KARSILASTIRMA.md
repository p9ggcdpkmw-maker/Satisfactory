# Çekirdek ↔ eski Oto-Pilot karşılaştırması (STD vakaları)

Üreten: `node tests/tools/compare-core.js`. **Kim doğru sorusunu cevaplamaz.** Çekirdek: standart tarifler, Converter tarifleri kapalı (mümkünse), amaç en az hammadde, dengeli saat hızı (`evenClock`: tüm makineler aynı hızda, eski Oto-Pilot gibi). META vakaları karşılaştırılamaz (META tanımı eski motorlara özgü).

## default-endgame-2-std
aynı hedefler, STD tarifler

- ortak ürün 67, yalnız Oto-Pilot 0, yalnız çekirdek 1
- oran farkı 7, makine adedi (kesirli) farkı 8, hammadde farkı 8
- Converter: AÇIK (hedef Converter olmadan üretilemiyor)
- toplam güç: Oto-Pilot 28835.4 MW, çekirdek 30140.7 MW (fark 1305.32 MW)
- **Eski motorun tarifleri çekirdeğe kilitlenirse** (74 tarif eşlendi, 0 eşlenemedi): oran farkı 3, toplam güç 30266.4 MW (Oto-Pilot 28835.4 MW)

| ürün | OP oran | çekirdek oran | OP kesirli makine | çekirdek kesirli makine |
|---|---|---|---|---|
| Alumina Solution | 809 | 902.3333 | 6.741667 | 7.5194 |
| Aluminum Ingot | 809 | 902.3333 | 13.483333 | 15.0389 |
| Aluminum Scrap | 1213.5 | 1353.5000 | 3.370833 | 3.7597 |
| Caterium Ingot | 205.333333 | 112.0000 | 13.688889 | 7.4667 |
| Dark Matter Residue | 680 | 430.0000 | 6.8 | 4.3000 |
| Reanimated SAM | 410 | 356.6667 | 13.666667 | 11.8889 |
| Silica | 1011.25 | 751.9444 | 26.966667 | 20.0519 |
| Ficsite Ingot | 23.333333 | 23.3333 | 1.555556 | 0.7778 |

hammadde farkı: Bauxite OP 809.00 / çekirdek 902.33; Caterium Ore OP 616.00 / çekirdek 336.00; Coal OP 4382.50 / çekirdek 4429.17; Limestone OP 1140.00 / çekirdek 0.00; Raw Quartz OP 936.75 / çekirdek 781.17; SAM OP 1640.00 / çekirdek 1426.67; Water OP 1293.50 / çekirdek 982.33; Sulfur OP 0.00 / çekirdek 190.00

yalnız OP: -
yalnız çekirdek: Limestone

## iron-rod-2
tek ürün, küçük hedef

- ortak ürün 2, yalnız Oto-Pilot 0, yalnız çekirdek 0
- oran farkı 0, makine adedi (kesirli) farkı 0, hammadde farkı 0
- Converter: kapalı
- toplam güç: Oto-Pilot 0.4 MW, çekirdek 0.4 MW (fark -0.00 MW)
- **Eski motorun tarifleri çekirdeğe kilitlenirse** (74 tarif eşlendi, 0 eşlenemedi): oran farkı 0, toplam güç 0.4 MW (Oto-Pilot 0.4 MW)

## iron-rod-100-std
tek ürün, tam sayı olmayan makine sayısı

- ortak ürün 2, yalnız Oto-Pilot 0, yalnız çekirdek 0
- oran farkı 0, makine adedi (kesirli) farkı 0, hammadde farkı 0
- Converter: kapalı
- toplam güç: Oto-Pilot 44.5 MW, çekirdek 44.5 MW (fark -0.00 MW)
- **Eski motorun tarifleri çekirdeğe kilitlenirse** (74 tarif eşlendi, 0 eşlenemedi): oran farkı 0, toplam güç 44.5 MW (Oto-Pilot 44.5 MW)

## multi-shared-intermediates
çoklu hedef, ortak ara ürünler

- ortak ürün 22, yalnız Oto-Pilot 0, yalnız çekirdek 0
- oran farkı 0, makine adedi (kesirli) farkı 0, hammadde farkı 0
- Converter: kapalı
- toplam güç: Oto-Pilot 2886.8 MW, çekirdek 2886.8 MW (fark -0.00 MW)
- **Eski motorun tarifleri çekirdeğe kilitlenirse** (74 tarif eşlendi, 0 eşlenemedi): oran farkı 0, toplam güç 2886.8 MW (Oto-Pilot 2886.8 MW)

## huge-target
yüksek hedef

- ortak ürün 7, yalnız Oto-Pilot 0, yalnız çekirdek 0
- oran farkı 0, makine adedi (kesirli) farkı 0, hammadde farkı 0
- Converter: kapalı
- toplam güç: Oto-Pilot 58710.0 MW, çekirdek 58710.0 MW (fark 0.00 MW)
- **Eski motorun tarifleri çekirdeğe kilitlenirse** (74 tarif eşlendi, 0 eşlenemedi): oran farkı 0, toplam güç 58710.0 MW (Oto-Pilot 58710.0 MW)

## Özet

| vaka | ortak | yalnız OP | yalnız çekirdek | oran farkı | makine farkı | hammadde farkı | OP MW | çekirdek MW |
|---|---|---|---|---|---|---|---|---|
| default-endgame-2-std | 67 | 0 | 1 | 7 | 8 | 8 | 28835.4 | 30140.7 |
| iron-rod-2 | 2 | 0 | 0 | 0 | 0 | 0 | 0.4 | 0.4 |
| iron-rod-100-std | 2 | 0 | 0 | 0 | 0 | 0 | 44.5 | 44.5 |
| multi-shared-intermediates | 22 | 0 | 0 | 0 | 0 | 0 | 2886.8 | 2886.8 |
| huge-target | 7 | 0 | 0 | 0 | 0 | 0 | 58710.0 | 58710.0 |
