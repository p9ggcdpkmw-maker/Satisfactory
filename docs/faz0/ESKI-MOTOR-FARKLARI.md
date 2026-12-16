# Eski motor karşılaştırması (Oto-Pilot ve Kokpit)

Üreten betik: `npm run compare:old`. Bu rapor **kim doğru** sorusunu cevaplamaz; yalnızca iki eski motorun aynı girdiyle ayrıştığı yerleri listeler. Nedenler yalnızca kodda gözlenen olgular olarak yazıldı, doğrulanmış değildir.
Kokpit değerleri ekranda görünen yuvarlanmış değerlerdir (MW tam sayı, saat hızı 1 ondalık).

## default-endgame-2
4 oyun sonu ürünü 2/dk, META

- ortak ürün: 70, yalnız Oto-Pilot: 0, yalnız Kokpit: 3
- oran farkı (>%0,5): 34, farklı makine: 7, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 26786.6 MW, Kokpit 23266 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 28286.2 MW (çıkarıcılar dahil), Kokpit 23268 MW

| ürün | OP oran | KK oran | OP makine | KK makine | OP adet/saat% | KK adet/saat% |
|---|---|---|---|---|---|---|
| Alclad Aluminum Sheet | 54 | 157.75 | Assembler | Assembler | 2 / 90.0 | 6 / 87.6 |
| Alumina Solution | 962.8 | 1052.11 | Refinery | Refinery | 5 / 80.2 | 5 / 87.7 |
| Aluminum Casing | 270 | 192 | Constructor | Constructor | 5 / 90.0 | 4 / 80 |
| Aluminum Ingot | 802.333333 | 789.08 | Smelter | Smelter | 27 / 99.1 | 27 / 97.4 |
| Aluminum Scrap | 1604.666667 | 1578.17 | Refinery | Refinery | 6 / 89.1 | 5 / 87.7 |
| Cable | 184 | 12.5 | Constructor | Constructor | 7 / 87.6 | 1 / 41.7 |
| Caterium Ingot | 139.074074 | 87.16 | Refinery | Refinery | 12 / 96.6 | 8 / 90.8 |
| Circuit Board | 49.666667 | 38.5 | Assembler | Assembler | 4 / 99.3 | 4 / 77 |
| Computer | 2 | 21.5 | Manufacturer | Assembler | 1 / 53.3 | 7 / 92.1 |
| Cooling System | 11 | 6 | Blender | Blender | 3 / 73.3 | 1 / 100 |
| Copper Ingot | 4377.562963 | 4331.66 | Refinery | Foundry | 117 / 99.8 | 44 / 98.4 |
| Copper Sheet | 109.266667 | 273.62 | Refinery | Refinery | 5 / 97.1 | 13 / 93.5 |

yalnız OP: -
yalnız KK: AI Limiter, Battery, Petroleum Coke

## default-endgame-2-std
aynı hedefler, STD tarifler

- ortak ürün: 67, yalnız Oto-Pilot: 0, yalnız Kokpit: 0
- oran farkı (>%0,5): 6, farklı makine: 0, aynı oran/makine ama kurulum adedi farklı: 1
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 26702.4 MW, Kokpit 26566 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 28835.4 MW (çıkarıcılar dahil), Kokpit 26568 MW

| ürün | OP oran | KK oran | OP makine | KK makine | OP adet/saat% | KK adet/saat% |
|---|---|---|---|---|---|---|
| Alumina Solution | 809 | 902.33 | Refinery | Refinery | 7 / 96.3 | 8 / 94 |
| Aluminum Ingot | 809 | 902.33 | Foundry | Foundry | 14 / 96.3 | 16 / 94 |
| Aluminum Scrap | 1213.5 | 1353.5 | Refinery | Refinery | 4 / 84.3 | 4 / 94 |
| Caterium Ingot | 205.333333 | 112 | Smelter | Smelter | 14 / 97.8 | 8 / 93.3 |
| Reanimated SAM | 410 | 386.67 | Constructor | Constructor | 14 / 97.6 | 13 / 99.1 |
| Silica | 1011.25 | 1127.92 | Constructor | Constructor | 27 / 99.9 | 31 / 97 |
| Ficsite Ingot | 23.333333 | 23.33 | Converter | Converter | 2 / 77.8 | 1 / 77.8 |

## iron-rod-2
tek ürün, küçük hedef

- ortak ürün: 2, yalnız Oto-Pilot: 0, yalnız Kokpit: 0
- oran farkı (>%0,5): 0, farklı makine: 0, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 0.4 MW, Kokpit 0 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 0.4 MW (çıkarıcılar dahil), Kokpit 0 MW

## iron-rod-100-std
tek ürün, tam sayı olmayan makine sayısı

- ortak ürün: 2, yalnız Oto-Pilot: 0, yalnız Kokpit: 0
- oran farkı (>%0,5): 0, farklı makine: 0, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 38.8 MW, Kokpit 39 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 44.5 MW (çıkarıcılar dahil), Kokpit 39 MW

## multi-shared-intermediates
çoklu hedef, ortak ara ürünler

- ortak ürün: 22, yalnız Oto-Pilot: 0, yalnız Kokpit: 0
- oran farkı (>%0,5): 0, farklı makine: 0, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 2534.4 MW, Kokpit 2533 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 2886.8 MW (çıkarıcılar dahil), Kokpit 2535 MW

## multi-shared-intermediates-meta
aynı hedefler, META

- ortak ürün: 22, yalnız Oto-Pilot: 3, yalnız Kokpit: 3
- oran farkı (>%0,5): 7, farklı makine: 3, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 1550.4 MW, Kokpit 1470 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 1712.8 MW (çıkarıcılar dahil), Kokpit 1470 MW

| ürün | OP oran | KK oran | OP makine | KK makine | OP adet/saat% | KK adet/saat% |
|---|---|---|---|---|---|---|
| Caterium Ingot | 27.641975 | 24.31 | Refinery | Refinery | 3 / 76.8 | 3 / 67.5 |
| Circuit Board | 40 | 15 | Assembler | Assembler | 4 / 80.0 | 2 / 60 |
| Copper Ingot | 210.234568 | 163.57 | Refinery | Foundry | 6 / 93.4 | 2 / 81.8 |
| Copper Sheet | 88 | 58 | Refinery | Refinery | 4 / 97.8 | 3 / 85.9 |
| Quickwire | 140 | 100 | Assembler | Assembler | 2 / 77.8 | 2 / 55.6 |
| Rubber | 79.999995 | 35 | Refinery | Refinery | 2 / 66.7 | 2 / 87.5 |
| Silica | 88 | 33 | Assembler | Assembler | 2 / 83.8 | 1 / 62.9 |
| Computer | 10 | 10 | Manufacturer | Assembler | 3 / 88.9 | 3 / 100 |
| Iron Ingot | 428.888889 | 428.89 | Smelter | Refinery | 15 / 95.3 | 7 / 94.3 |

yalnız OP: Fuel, Heavy Oil Residue, Plastic
yalnız KK: AI Limiter, Crystal Oscillator, Quartz Crystal

## huge-target
yüksek hedef

- ortak ürün: 7, yalnız Oto-Pilot: 0, yalnız Kokpit: 0
- oran farkı (>%0,5): 0, farklı makine: 0, aynı oran/makine ama kurulum adedi farklı: 0
- zincir gücü (hammadde çıkarıcılar hariç): Oto-Pilot 52560.0 MW, Kokpit 52560 MW (Kokpit görünen, yuvarlı)
- toplam güç: Oto-Pilot 58710.0 MW (çıkarıcılar dahil), Kokpit 52560 MW

## Özet

| vaka | ortak | yalnız OP | yalnız KK | oran farkı | makine farkı | adet farkı |
|---|---|---|---|---|---|---|
| default-endgame-2 | 70 | 0 | 3 | 34 | 7 | 0 |
| default-endgame-2-std | 67 | 0 | 0 | 6 | 0 | 1 |
| iron-rod-2 | 2 | 0 | 0 | 0 | 0 | 0 |
| iron-rod-100-std | 2 | 0 | 0 | 0 | 0 | 0 |
| multi-shared-intermediates | 22 | 0 | 0 | 0 | 0 | 0 |
| multi-shared-intermediates-meta | 22 | 3 | 3 | 7 | 3 | 0 |
| huge-target | 7 | 0 | 0 | 0 | 0 | 0 |

# Seçilen tarif farkı (varsayılan strateji, geçersiz kılma yok)

İki motor aynı ürün için aynı tarifi seçmiyorsa, yukarıdaki oran farklarının bilinen bir nedeni budur. Hangi seçimin "doğru" olduğu belirlenmedi.

## STD / std: 74 ortak üründen 1 tanesinde seçilen tarif farklı

| ürün | Oto-Pilot seçimi | Kokpit seçimi |
|---|---|---|
| Ficsite Ingot | std (Converter, 15/dk) | std_fing_alu (Converter, 30/dk) |

## META / meta: 74 ortak üründen 16 tanesinde seçilen tarif farklı

| ürün | Oto-Pilot seçimi | Kokpit seçimi |
|---|---|---|
| Cooling System | cool_dev (Blender, 5/dk) | std_cs (Blender, 6/dk) |
| Radio Control Unit | rcu_conn (Manufacturer, 3.75/dk) | std_rcu (Manufacturer, 2.5/dk) |
| Heat Sink | heat_exch (Assembler, 10/dk) | std_hs (Assembler, 7.5/dk) |
| Supercomputer | oc_super (Assembler, 3/dk) | ss_sc (Manufacturer, 2.4/dk) |
| Aluminum Scrap | elec_scrap (Refinery, 300/dk) | std_scrap (Refinery, 360/dk) |
| Electromagnetic Control Rod | em_conn (Assembler, 8/dk) | std_ecr (Assembler, 4/dk) |
| Computer | cat_comp (Manufacturer, 3.75/dk) | crys_comp (Assembler, 3.3333/dk) |
| High-Speed Connector | sil_hsc (Manufacturer, 3/dk) | std_hsc (Manufacturer, 3.75/dk) |
| Crystal Oscillator | std (Manufacturer, 1/dk) | ins_co (Manufacturer, 1.875/dk) |
| Plastic | rec_plastic (Refinery, 60/dk) | std_plas (Refinery, 20/dk) |
| Rubber | res_rubber (Refinery, 60/dk) | std_rub (Refinery, 20/dk) |
| Versatile Framework | std (Assembler, 5/dk) | flex_vf (Manufacturer, 7.5/dk) |
| Automated Wiring | std (Assembler, 2.5/dk) | hs_aw (Manufacturer, 7.5/dk) |
| Smart Plating | std (Assembler, 2/dk) | plas_sp (Manufacturer, 5/dk) |
| Iron Ingot | std (Smelter, 30/dk) | pure_iron (Refinery, 65/dk) |
| Copper Ingot | pure_cop (Refinery, 37.5/dk) | alloy_copper (Foundry, 100/dk) |
