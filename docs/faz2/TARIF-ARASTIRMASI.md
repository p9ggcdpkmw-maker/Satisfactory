# Tarif araştırması: standart zincir ↔ en iyi alternatif zincir

Üreten: `node tools/analysis/recipe-study.cjs`. Veri: oyun verisi (`shared/data/gamedata.js`, durum `estimated`). **Oyunda ölçülmedi**; sonuçlar bu verinin hesabıdır.

## Yöntem
- Her ürün için 60/dk hedef; tek ürün, ara ürünler zincir içinde çözülür.
- Maliyet = Σ(ham kaynak/dk × ağırlık). Ağırlık = demir dünya kapasitesi ÷ kaynağın dünya kapasitesi (kıt kaynak pahalı); su 0,05 (bol). Kapasite: düğüm çarpanı × çıkarıcı hızı × %250.
- A: yalnız standart tarifler. B: tüm alternatifler açık, Converter kapalı. C: Converter da açık.
- Ek makine ve su cezalandırılmıyor (isteğin gibi); yalnız raporlanıyor.

Ağırlıklar (demir = 1): Water 0.05, Iron Ore 1.00, Limestone 1.33, Coal 2.18, Copper Ore 2.50, Crude Oil 5.69, Caterium Ore 6.14, Raw Quartz 6.82, Nitrogen Gas 7.14, Bauxite 7.49, Sulfur 8.53, SAM 9.03, Uranium 34.11.

## Sonuç özeti
- Çözülen ürün: 87. Alternatif tarif zinciri kıt kaynak maliyetini >%0,5 düşüren ürün: 85. %20'den fazla düşüren: 78. %40'tan fazla: 60.
- Converter ek olarak >%0,5 düşüren ürün: 34.

## En çok tasarruf (A → B)
| Ürün | Standart maliyet | Alternatif maliyet | Tasarruf | Katı hammadde A → B (/dk) | Su A → B | Makine A → B | Kullanılan alternatifler |
|---|---|---|---|---|---|---|---|
| Empty Canister | 256 | 30 | %88.2 | 45 → 15 | 0 → 27 | 4 → 14 | Coated Iron Canister, Pure Iron Ingot, Recycled Rubber, Diluted Fuel, Heavy Oil Residue, Recycled Plastic … |
| Packaged Water | 259 | 33 | %87.2 | 45 → 15 | 60 → 87 | 6 → 15 | Coated Iron Canister, Pure Iron Ingot, Recycled Rubber, Diluted Fuel, Heavy Oil Residue, Recycled Plastic … |
| Circuit Board | 2646 | 541 | %79.6 | 600 → 114 | 0 → 167 | 43 → 26 | Caterium Circuit Board, Pure Copper Ingot, Heavy Oil Residue, Recycled Rubber, Diluted Fuel, Recycled Plastic … |
| Computer | 19967 | 4086 | %79.5 | 4320 → 857 | 0 → 1300 | 311 → 154 | Caterium Computer, Recycled Rubber, Diluted Fuel, Pure Copper Ingot, Heavy Oil Residue, Recycled Plastic … |
| Copper Sheet | 300 | 64 | %78.7 | 120 → 24 | 0 → 76 | 11 → 7 | Steamed Copper Sheet, Pure Copper Ingot |
| Supercomputer | 155598 | 34592 | %77.8 | 32088 → 7309 | 0 → 7176 | 2306 → 1027 | Super-State Computer, Pure Aluminum Ingot, Electrode Aluminum Scrap, Pure Copper Ingot, Heavy Oil Residue, Pure Iron Ingot … |
| Plastic | 512 | 117 | %77.1 | 90 → 20 | 0 → 67 | 4 → 8 | Recycled Plastic, Diluted Fuel, Heavy Oil Residue, Recycled Rubber |
| Rubber | 512 | 117 | %77.1 | 90 → 20 | 0 → 67 | 4 → 8 | Recycled Rubber, Diluted Fuel, Heavy Oil Residue, Recycled Plastic |
| Assembly Director System | 373113 | 85636 | %77.0 | 125568 → 37092 | 0 → 27560 | 10188 → 5674 | Super-State Computer, Pure Aluminum Ingot, Electrode Aluminum Scrap, Pure Copper Ingot, Heavy Oil Residue, Coated Iron Plate … |
| Polymer Resin | 682 | 157 | %76.9 | 120 → 28 | 0 → 0 | 3 → 2 | Polymer Resin |
| Adaptive Control Unit | 108758 | 25522 | %76.5 | 46740 → 14892 | 0 → 10192 | 3903 → 2292 | Caterium Computer, Recycled Rubber, Diluted Fuel, Iron Pipe, Pure Iron Ingot, Pure Copper Ingot … |
| Wire | 75 | 18 | %75.3 | 30 → 18 | 0 → 10 | 4 → 6 | Iron Wire, Pure Iron Ingot |
| Cable | 150 | 37 | %75.3 | 60 → 36 | 0 → 21 | 9 → 12 | Iron Wire, Pure Iron Ingot |
| Heavy Modular Frame | 33334 | 8220 | %75.3 | 25200 → 6360 | 0 → 3189 | 1814 → 550 | Heavy Encased Frame, Rubber Concrete, Heavy Oil Residue, Coated Iron Plate, Coke Steel Ingot, Pure Iron Ingot … |
| Packaged Fuel | 605 | 154 | %74.6 | 106 → 36 | 14 → 87 | 10 → 14 | Diluted Packaged Fuel, Coated Iron Canister, Pure Iron Ingot, Heavy Oil Residue, Pure Copper Ingot, Steamed Copper Sheet … |
| Fuel | 512 | 131 | %74.4 | 90 → 23 | 0 → 60 | 3 → 4 | Diluted Fuel, Heavy Oil Residue |
| Reinforced Iron Plate | 720 | 202 | %71.9 | 720 → 74 | 0 → 114 | 86 → 30 | Adhered Iron Plate, Heavy Oil Residue, Coated Iron Plate, Pure Iron Ingot, Recycled Rubber, Diluted Fuel … |
| Smart Plating | 1395 | 396 | %71.6 | 1395 → 121 | 0 → 235 | 238 → 64 | Plastic Smart Plating, Copper Rotor, Pure Copper Ingot, Steamed Copper Sheet, Pure Iron Ingot, Recycled Rubber … |
| Automated Wiring | 4452 | 1285 | %71.1 | 1980 → 1249 | 0 → 714 | 240 → 257 | Iron Wire, Iron Pipe, Pure Iron Ingot |
| AI Limiter | 5918 | 1718 | %71.0 | 1320 → 370 | 0 → 483 | 102 → 57 | Plastic AI Limiter, Recycled Plastic, Diluted Fuel, Pure Copper Ingot, Heavy Oil Residue, Recycled Rubber … |
| Modular Engine | 18993 | 5560 | %70.7 | 9960 → 1924 | 0 → 2720 | 1306 → 507 | Plastic Smart Plating, Copper Rotor, Iron Wire, Pure Copper Ingot, Steamed Copper Sheet, Iron Pipe … |
| Electromagnetic Control Rod | 8104 | 2537 | %68.7 | 2490 → 1167 | 0 → 939 | 196 → 161 | Pure Copper Ingot, Heavy Oil Residue, Pure Iron Ingot, Iron Pipe, Recycled Rubber, Diluted Fuel … |
| Iron Plate | 90 | 28 | %68.5 | 90 → 18 | 0 → 16 | 7 → 10 | Coated Iron Plate, Pure Iron Ingot, Heavy Oil Residue, Recycled Rubber, Diluted Fuel, Recycled Plastic |
| Modular Frame | 1440 | 456 | %68.3 | 1440 → 194 | 0 → 177 | 195 → 83 | Pure Iron Ingot, Heavy Oil Residue, Recycled Plastic, Diluted Fuel, Recycled Rubber, Coated Iron Plate … |
| Turbo Motor | 205181 | 64989 | %68.3 | 47840 → 13251 | 6480 → 11132 | 3580 → 1731 | Turbo Electric Motor, Recycled Rubber, Diluted Fuel, Electrode Aluminum Scrap, Pure Aluminum Ingot, Pure Quartz Crystal … |
| Magnetic Field Generator | 21342 | 7338 | %65.6 | 11490 → 3260 | 0 → 1926 | 688 → 455 | Pure Copper Ingot, Heavy Oil Residue, Coated Iron Plate, Coke Steel Ingot, Pure Iron Ingot, Iron Pipe … |
| High-Speed Connector | 16521 | 5793 | %64.9 | 3216 → 1593 | 0 → 1305 | 246 → 239 | Caterium Circuit Board, Pure Copper Ingot, Heavy Oil Residue, Pure Iron Ingot, Recycled Rubber, Diluted Fuel … |
| Motor | 4264 | 1507 | %64.7 | 2910 → 691 | 0 → 625 | 361 → 145 | Electric Motor, Plastic AI Limiter, Recycled Plastic, Diluted Fuel, Iron Pipe, Pure Iron Ingot … |
| Versatile Framework | 5295 | 1920 | %63.7 | 3600 → 837 | 0 → 395 | 173 → 98 | Flexible Framework, Recycled Rubber, Diluted Fuel, Pure Iron Ingot, Heavy Oil Residue, Coated Iron Plate … |
| Rotor | 675 | 245 | %63.6 | 675 → 109 | 0 → 152 | 123 → 56 | Copper Rotor, Pure Copper Ingot, Steamed Copper Sheet, Heavy Oil Residue, Coke Steel Ingot, Steel Rod |
| Encased Industrial Beam | 3723 | 1371 | %63.2 | 2520 → 1131 | 0 → 517 | 69 → 72 | Encased Industrial Pipe, Rubber Concrete, Heavy Oil Residue, Pure Iron Ingot, Iron Pipe, Recycled Plastic … |
| Stator | 1457 | 546 | %62.5 | 780 → 531 | 0 → 304 | 54 → 63 | Iron Pipe, Pure Iron Ingot, Iron Wire |
| Thermal Propulsion Rocket | 414674 | 158166 | %61.9 | 119840 → 35269 | 13680 → 26103 | 9633 → 4298 | Heat-Fused Frame, Diluted Fuel, Electrode Aluminum Scrap, Pure Aluminum Ingot, Pure Quartz Crystal, Iron Pipe … |
| Homing Rifle Ammo | 1858 | 715 | %61.5 | 386 → 188 | 0 → 163 | 43 → 49 | Caterium Circuit Board, Steamed Copper Sheet, Pure Copper Ingot, Heavy Oil Residue, Pure Iron Ingot, Compacted Coal … |
| Quickwire | 221 | 87 | %60.6 | 36 → 20 | 0 → 17 | 3 → 6 | Fused Quickwire, Pure Caterium Ingot, Pure Copper Ingot |
| Stun Rebar | 1165 | 463 | %60.2 | 240 → 114 | 0 → 83 | 27 → 31 | Fused Quickwire, Pure Caterium Ingot, Pure Copper Ingot, Heavy Oil Residue, Coke Steel Ingot, Steel Rod |
| Copper Ingot | 150 | 61 | %59.5 | 60 → 24 | 0 → 16 | 3 → 4 | Pure Copper Ingot |
| Copper Powder | 899 | 364 | %59.5 | 360 → 144 | 0 → 96 | 15 → 14 | Pure Copper Ingot |
| Radio Control Unit | 45390 | 18897 | %58.4 | 9420 → 3148 | 1440 → 2582 | 665 → 347 | Pure Quartz Crystal, Pure Aluminum Ingot, Electrode Aluminum Scrap, Pure Copper Ingot, Heavy Oil Residue, Recycled Rubber … |
| Nuclear Pasta | 368699 | 157863 | %57.2 | 126540 → 46890 | 7380 → 29731 | 6502 → 4041 | Pure Quartz Crystal, Pure Aluminum Ingot, Electrode Aluminum Scrap, Pure Copper Ingot, Heavy Oil Residue, Coated Iron Plate … |

## En çok kullanılan alternatif tarifler (en iyi zincirde geçen ürün sayısı)
| Alternatif tarif | Kaç ürünün en iyi zincirinde | Bu ürünlerde ortalama tasarruf | En yüksek |
|---|---|---|---|
| Heavy Oil Residue | 66 | %54.2 | %88.2 |
| Pure Iron Ingot | 46 | %55.9 | %88.2 |
| Diluted Fuel | 44 | %59.7 | %88.2 |
| Pure Copper Ingot | 43 | %58.9 | %88.2 |
| Recycled Plastic | 42 | %60.0 | %88.2 |
| Recycled Rubber | 41 | %61.2 | %88.2 |
| Pure Caterium Ingot | 26 | %60.4 | %79.6 |
| Coated Iron Plate | 25 | %58.1 | %88.2 |
| Fused Quickwire | 25 | %61.5 | %79.6 |
| Iron Pipe | 25 | %56.1 | %77.8 |
| Coke Steel Ingot | 25 | %58.6 | %77.0 |
| Steel Rod | 23 | %59.9 | %77.0 |
| Sloppy Alumina | 20 | %44.5 | %77.8 |
| Steamed Copper Sheet | 19 | %60.3 | %88.2 |
| Iron Wire | 19 | %62.4 | %77.8 |
| Electrode Aluminum Scrap | 18 | %46.2 | %77.8 |
| Pure Aluminum Ingot | 17 | %47.1 | %77.8 |
| Plastic AI Limiter | 17 | %60.7 | %77.8 |
| Adhered Iron Plate | 13 | %66.7 | %77.0 |
| Caterium Circuit Board | 12 | %68.1 | %79.6 |
| Caterium Computer | 9 | %68.0 | %79.5 |
| Rubber Concrete | 9 | %63.4 | %77.0 |
| Pure Quartz Crystal | 9 | %49.4 | %68.3 |
| Compacted Coal | 9 | %35.3 | %61.5 |
| Fine Black Powder | 9 | %35.3 | %61.5 |
| Coated Iron Canister | 8 | %56.7 | %88.2 |
| Encased Industrial Pipe | 8 | %64.8 | %77.0 |
| Copper Rotor | 8 | %62.9 | %71.6 |
| Alclad Casing | 8 | %54.6 | %68.3 |
| Insulated Crystal Oscillator | 8 | %56.3 | %68.3 |
| Heavy Encased Frame | 7 | %65.0 | %77.0 |
| Electric Motor | 5 | %63.1 | %70.7 |
| Heat-Fused Frame | 4 | %56.5 | %61.9 |
| Cheap Silica | 4 | %29.4 | %52.4 |
| Classic Battery | 3 | %63.9 | %77.8 |
| Plastic Smart Plating | 3 | %68.1 | %71.6 |
| Heat Exchanger | 3 | %53.8 | %61.9 |
| Infused Uranium Cell | 3 | %37.3 | %52.4 |
| Super-State Computer | 2 | %77.4 | %77.8 |
| Turbo Electric Motor | 2 | %65.1 | %68.3 |

## Converter'ın ek kazancı (B → C)
| Ürün | B maliyet | C maliyet | Ek tasarruf | Converter tarifleri |
|---|---|---|---|---|
| Sulfuric Acid | 515 | 334 | %35.2 | Sulfur (Iron) |
| Packaged Sulfuric Acid | 545 | 364 | %33.2 | Sulfur (Iron) |
| Black Powder | 299 | 209 | %30.2 | Sulfur (Iron) |
| Smokeless Powder | 427 | 337 | %21.2 | Sulfur (Iron) |
| Cluster Nobelisk | 4303 | 3398 | %21.0 | Sulfur (Iron) |
| Nobelisk | 865 | 684 | %20.9 | Sulfur (Iron) |
| Battery | 1933 | 1585 | %18.0 | Sulfur (Iron), Bauxite (Copper) |
| Rifle Ammo | 70 | 58 | %17.3 | Sulfur (Iron) |
| Explosive Rebar | 1175 | 994 | %15.4 | Sulfur (Iron) |
| Encased Uranium Cell | 3699 | 3166 | %14.4 | Caterium Ore (Copper), Sulfur (Iron), Bauxite (Copper), Uranium Ore (Bauxite) |
| Nuke Nobelisk | 92746 | 80261 | %13.5 | Sulfur (Iron), Caterium Ore (Copper), Bauxite (Copper), Uranium Ore (Bauxite) |
| Uranium Fuel Rod | 140031 | 122250 | %12.7 | Sulfur (Iron), Bauxite (Copper), Caterium Ore (Copper), Uranium Ore (Bauxite) |
| Supercomputer | 34592 | 30962 | %10.5 | Sulfur (Iron), Bauxite (Copper), Caterium Ore (Copper) |
| Alumina Solution | 377 | 340 | %9.7 | Bauxite (Copper) |
| Aluminum Ingot | 484 | 440 | %9.1 | Bauxite (Copper) |
| Aluminum Scrap | 242 | 220 | %9.1 | Bauxite (Copper) |
| Empty Fluid Tank | 484 | 440 | %9.1 | Bauxite (Copper) |
| Packaged Alumina Solution | 407 | 370 | %9.0 | Bauxite (Copper) |
| Alclad Aluminum Sheet | 505 | 460 | %8.7 | Bauxite (Copper) |
| Aluminum Casing | 686 | 627 | %8.6 | Bauxite (Copper) |

## Standart tarifin zaten en iyi olduğu ürünler (alternatif kazancı ≤%0,5)
Reanimated SAM, Sulfuric Acid

## Çözülemeyen (standart ya da B)
Rocket Fuel, Packaged Rocket Fuel, Ionized Fuel, Dark Matter Residue, Excited Photonic Matter, Dark Matter Crystal, Superposition Oscillator, Neural-Quantum Processor, AI Expansion Server, Packaged Ionized Fuel, Ficsite Trigon, Ficsite Ingot, Time Crystal, Biochemical Sculptor, Turbofuel, Packaged Turbofuel, Compacted Coal, Liquid Biofuel, Packaged Liquid Biofuel, Encased Plutonium Cell, Non-Fissile Uranium, Plutonium Pellet, Plutonium Fuel Rod, Portable Miner, Ficsonium, Ficsonium Fuel Rod, Singularity Cell, Ballistic Warp Drive, Iodine-Infused Filter, Solid Biofuel, Alien Protein, Biomass, Power Shard, Alien DNA Capsule, Alien Power Matrix, Gas Filter, Gas Nobelisk, Fabric, Turbo Rifle Ammo

## Oyun sonu 4 hedef (2/dk her biri), hepsi birlikte
| Mod | Katı hammadde /dk | Su /dk | Kıt kaynak maliyeti | Makine | Güç MW |
|---|---|---|---|---|---|
| A standart (Converter kapalı) | çözülemedi: plan çözülemedi (infeasible): hedef seçili tariflerle üretilemiyor |
| A standart (Converter açık) | 19442 | 982 | 61227 | 1003 | 30857 |
| B alternatifler, Converter kapalı | çözülemedi: plan çözülemedi (infeasible): hedef seçili tariflerle üretilemiyor |
| C alternatifler + Converter | 7728 | 3592 | 24418 | 572 | 29834 |
