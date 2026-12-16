# Docs.json raporu (oyun verisi ↔ uygulama)

Üretici: `tools/gamedata/analyze-docs.cjs` (yeniden çalıştırılabilir, hiçbir dosyayı değiştirmez).
Kaynak: kullanıcının kurulumundaki `CommunityResources/Docs/en-US.json`. Kullanıcının bildirdiği oyun sürümü: 1.2.5.3 (Steam).
Aşağıdaki sayılar **dosyadan okunmuştur**; oyun içinde ölçülmemiştir. Uygulamada hiçbir şey düzeltilmedi.

## 1. Biçim

- Boyut 10646550 bayt; kodlama UTF-16 LE + BOM.
- Üst yapı: 114 elemanlı dizi; her eleman `{NativeClass, Classes[]}`. Toplam 2868 sınıf.
- Alan değerleri çoğunlukla metindir (`"4.000000"`); tarif girdi/çıktıları Unreal metin biçiminde; bazı alanlar (`mFuel`, `mUnlocks`, `mSchematicDependencies`) iç içe dizi.
- Sıvı/gaz miktarları 1000 kat (litre) yazılı; m³ için 1000'e bölünür.
- Oyun sürümü / derleme numarası alanı: **dosyada bulunamadı**. Sürüm dosyadan kanıtlanamaz, ayrıca kaydedilmeli.

| NativeClass | Sınıf sayısı |
|---|---:|
| FGResourceDescriptor | 13 |
| FGItemDescriptor | 122 |
| FGBuildableWallLightweight | 73 |
| FGRecipe | 872 |
| FGConsumableEquipment | 2 |
| FGEquipmentStunSpear | 3 |
| FGEquipmentDescriptor | 17 |
| FGCustomizationRecipe | 106 |
| FGObjectScanner | 1 |
| FGItemDescriptorBiomass | 16 |
| FGConsumableDescriptor | 5 |
| FGBuildable | 16 |
| FGBuildingDescriptor | 547 |
| FGVehiclePathSegment | 5 |
| FGAmmoTypeProjectile | 13 |
| FGBuildableRailroadTrack | 1 |
| FGBuildableBeam | 8 |
| FGWeapon | 2 |
| FGAmmoTypeSpreadshot | 1 |
| FGAmmoTypeInstantHit | 2 |
| FGGasMask | 1 |
| FGSuitBase | 1 |
| FGJetPack | 1 |
| FGChargedWeapon | 1 |
| FGBuildableTradingPost | 1 |
| FGBuildablePoleConveyor | 1 |
| FGBuildablePoleBase | 1 |
| FGBuildableConveyorBelt | 6 |
| FGBuildablePowerPole | 11 |
| FGBuildableWire | 2 |
| FGSchematic | 574 |
| FGBuildableStair | 2 |
| FGBuildableWalkwayLightweight | 10 |
| FGBuildableWalkway | 1 |
| FGBuildableWall | 3 |
| FGBuildablePillarLightweight | 9 |
| FGBuildableFactory | 3 |
| FGBuildableGeneratorFuel | 3 |
| FGBuildableStorage | 5 |
| FGBuildableResourceExtractor | 4 |
| FGPortableMinerDispenser | 1 |
| FGBuildableManufacturer | 8 |
| FGBuildableSpaceElevator | 1 |
| FGBuildableCornerWall | 12 |
| FGBuildableDoor | 10 |
| FGBuildableFoundationLightweight | 153 |
| FGBuildableRampLightweight | 78 |
| FGBuildableLadder | 1 |
| FGBuildablePipeReservoir | 2 |
| FGBuildablePipelinePump | 3 |
| FGBuildablePoleStackable | 3 |
| FGBuildablePolePipe | 2 |
| FGBuildablePassthrough | 2 |
| FGPipeHyperStart | 1 |
| FGBuildablePipeHyperJunction | 2 |
| FGBuildablePipeHyper | 1 |
| FGBuildablePipelineJunction | 2 |
| FGBuildableWaterPump | 1 |
| FGBuildableResourceSink | 1 |
| FGBuildableResourceSinkShop | 1 |
| FGBuildablePipeline | 4 |
| FGItemDescriptorNuclearFuel | 3 |
| FGBuildableDroneStation | 1 |
| FGGolfCartDispenser | 2 |
| FGVehicleDescriptor | 8 |
| FGBuildableLightSource | 2 |
| FGBuildableFloodlight | 2 |
| FGBuildableStackableShelf | 1 |
| FGBuildableCornerWallLightweight | 24 |
| FGBuildableElevatorFloorStop | 1 |
| FGBuildableElevator | 1 |
| FGBuildableLightsControlPanel | 1 |
| FGBuildableWidgetSign | 10 |
| FGBuildablePassthroughPipeHyper | 1 |
| FGBuildableBarrierCorner | 1 |
| FGBuildableConveyorMonitor | 1 |
| FGBuildableFactoryBuilding | 3 |
| FGBuildableManufacturerVariablePower | 3 |
| FGBuildableConveyorLift | 6 |
| FGPowerShardDescriptor | 2 |
| FGBuildableFrackingExtractor | 1 |
| FGBuildableFrackingActivator | 1 |
| FGBuildableGeneratorNuclear | 1 |
| FGChainsaw | 1 |
| FGBuildableSnowDispenser | 1 |
| FGBuildableSnowCannon | 1 |
| FGBuildableFactorySimpleProducer | 1 |
| FGBuildableMergerPriority | 1 |
| FGBuildableRadarTower | 1 |
| FGParachute | 1 |
| FGBuildableGeneratorGeoThermal | 1 |
| FGBuildableSplitterSmart | 2 |
| FGBuildablePriorityPowerSwitch | 1 |
| FGJumpingStilts | 1 |
| FGBuildableCircuitSwitch | 1 |
| FGEquipmentZipline | 1 |
| FGBuildablePowerBooster | 1 |
| FGCentralStorageContainer | 1 |
| FGItemDescriptorPowerBoosterFuel | 1 |
| FGBuildablePortal | 1 |
| FGBuildablePortalSatellite | 1 |
| FGBuildableBlueprintDesigner | 3 |
| FGHoverPack | 1 |
| FGBuildableRailroadSignal | 2 |
| FGBuildableRailroadAttachment | 1 |
| FGBuildableRailroadStation | 1 |
| FGBuildableTrainPlatformCargo | 2 |
| FGBuildableTrainPlatformEmpty | 2 |
| FGBuildableDockingStation | 2 |
| FGBuildablePowerStorage | 1 |
| FGBuildableJumppad | 1 |
| FGBuildableMAM | 1 |
| FGBuildableAttachmentMerger | 1 |
| FGBuildableAttachmentSplitter | 1 |

## 2. Tarif karşılaştırması

- `FGRecipe`: 872. Makinede üretilen: **291** (etkinlik/FICSMAS işaretli 12); yalnız elle (tezgâh/atölye): 26; build gun: 550; diğer/üreticisiz: 5.
- Uygulama (`shared/recipes.js`): **203** kayıt, bunlardan 1 tanesi birebir tekrar; karşılaştırılan 202.
- Eşleme: ürün + makine + girdi adları; karşılaştırılan: dakikadaki oran (miktar×60/süre), yan ürün, güç. Tolerans 0,01 veya %0,1.
- Güç: sabit makinede `mPowerConsumption`; değişken güçlüde `sabit + çarpan/2` (aralık: sabit … sabit+çarpan).

| Grup | Sayı |
|---|---:|
| Tam eşleşen | 199 |
| Sayı farkı olan | 0 |
| Yalnız ürün yerleşimi farkı (oranlar aynı, ana ürün adı farklı) | 1 |
| Uygulamada olup oyunda eşi bulunmayan | 2 |
| Oyunda olup uygulamada olmayan | 91 |

### Sayı farkları (uygulama → oyun, /dk)

- (yok)

### Uygulamada tekrarlanan tarifler

- Alt: Turbo Electric Motor → Turbo Motor (Manufacturer): kimlikler `tp_tm` ve `te_tm`

Not (çıkarım): `tp_tm` kimliği "Turbo Pressure Motor" için düşünülmüş ama Turbo Electric Motor verisi tekrarlanmış olabilir; oyundaki "Turbo Pressure Motor" uygulamada yok.

### Eşya adı farkları (uygulama → oyun; karşılaştırmada eşlendi, sayı farkı sayılmadı)

- Screw → Screws
- Non-fissile Uranium → Non-Fissile Uranium
- Synthetic Power Shard → Power Shard

### Yalnız ürün yerleşimi farkı

- Alt: Diluted Packaged Fuel → Fuel (Refinery) ↔ Alternate: Diluted Packaged Fuel → Packaged Fuel [`Recipe_Alternate_DilutedPackagedFuel_C`]

### Uygulamada olup oyunda eşi bulunmayan

- Reactor Output (0.2 Rod/min = 10 Waste/min) → Uranium Waste (Nuclear Power Plant): {"Uranium Fuel Rod":0.2,"Water":240} → 10/dk, -2500 MW
- Reactor Output (0.1 Rod/min = 1 Waste/min) → Plutonium Waste (Nuclear Power Plant): {"Plutonium Fuel Rod":0.1,"Water":240} → 1/dk, -2500 MW

### Oyunda olup uygulamada olmayan

- Biomass (Leaves) (Constructor)
- Biomass (Wood) (Constructor)
- Iron Rebar (Constructor)
- Nobelisk (Assembler)
- Packaged Nitric Acid (Packager)
- Unpackage Nitric Acid (Packager)
- Coal (Iron) (Converter)
- Coal (Limestone) (Converter)
- Copper Ore (Quartz) (Converter)
- Iron Ore (Limestone) (Converter)
- Raw Quartz (Coal) (Converter)
- Bauxite (Copper) (Converter)
- Nitrogen Gas (Bauxite) (Converter)
- Raw Quartz (Bauxite) (Converter)
- Caterium Ore (Copper) (Converter)
- Caterium Ore (Quartz) (Converter)
- Nitrogen Gas (Caterium) (Converter)
- Bauxite (Caterium) (Converter)
- Copper Ore (Sulfur) (Converter)
- Limestone (Sulfur) (Converter)
- Sulfur (Coal) (Converter)
- Sulfur (Iron) (Converter)
- Uranium Ore (Bauxite) (Converter)
- Unpackage Rocket Fuel (Packager)
- Packaged Ionized Fuel (Packager)
- Unpackage Ionized Fuel (Packager)
- Packaged Nitrogen Gas (Packager)
- Unpackage Nitrogen Gas (Packager)
- Packaged Alumina Solution (Packager)
- Unpackage Alumina Solution (Packager)
- Packaged Fuel (Packager)
- Unpackage Fuel (Packager)
- Unpackage Turbofuel (Packager)
- Liquid Biofuel (Refinery)
- Packaged Liquid Biofuel (Packager)
- Unpackage Liquid Biofuel (Packager)
- Packaged Oil (Packager)
- Unpackage Oil (Packager)
- Packaged Heavy Oil Residue (Packager)
- Unpackage Heavy Oil Residue (Packager)
- Unpackage Water (Packager)
- Alternate: Charcoal (Constructor)
- Alternate: Biocoal (Constructor)
- Fabric (Assembler)
- Solid Biofuel (Constructor)
- Turbo Rifle Ammo (Blender)
- Turbo Rifle Ammo (Manufacturer)
- Homing Rifle Ammo (Assembler)
- Stun Rebar (Assembler)
- Shatter Rebar (Assembler)
- Explosive Rebar (Manufacturer)
- Iodine-Infused Filter (Manufacturer)
- Pulse Nobelisk (Assembler)
- Gas Nobelisk (Assembler)
- Cluster Nobelisk (Assembler)
- Gas Filter (Manufacturer)
- Rifle Ammo (Assembler)
- FICSMAS Wreath (Assembler) [etkinlik]
- Snowball (Constructor) [etkinlik]
- FICSMAS Wonder Star (Assembler) [etkinlik]
- Copper FICSMAS Ornament (Foundry) [etkinlik]
- Iron FICSMAS Ornament (Foundry) [etkinlik]
- FICSMAS Ornament Bundle (Assembler) [etkinlik]
- Red FICSMAS Ornament (Smelter) [etkinlik]
- Blue FICSMAS Ornament (Smelter) [etkinlik]
- FICSMAS Actual Snow (Constructor) [etkinlik]
- FICSMAS Tree Branch (Constructor) [etkinlik]
- FICSMAS Bow (Constructor) [etkinlik]
- Candy Cane (Constructor) [etkinlik]
- Nuke Nobelisk (Manufacturer)
- Power Shard (5) (Constructor)
- Power Shard (2) (Constructor)
- Power Shard (1) (Constructor)
- Alternate: Polyester Fabric (Refinery)
- Biomass (Mycelia) (Constructor)
- Stinger Protein (Constructor)
- Hatcher Protein (Constructor)
- Alien DNA Capsule (Constructor)
- Biomass (Alien Protein) (Constructor)
- Spitter Protein (Constructor)
- Hog Protein (Constructor)
- Packaged Sulfuric Acid (Packager)
- Unpackage Sulfuric Acid (Packager)
- Alternate: Distilled Silica (Blender)
- Alternate: Quartz Purification (Refinery)
- Alternate: Turbo Pressure Motor (Manufacturer)
- Alternate: Automated Miner (Assembler)
- Alternate: Petroleum Diamonds (Particle Accelerator)
- Sweet Fireworks (Assembler)
- Fancy Fireworks (Assembler)
- Sparkly Fireworks (Assembler)

### Tarif adı yazımı farklı olanlar

Eşleşen tariflerden 7 tanesinde Kokpit'teki İngilizce ad, oyundaki tarif adından farklı (`Alt:`/`Standard:` öneki sayılmadı):

- Standard: Iron Rod (15→15) ↔ Iron Rod
- Standard: Screw ↔ Screws
- Alt: Cast Screw ↔ Alternate: Cast Screws
- Alt: Steel Screw ↔ Alternate: Steel Screws
- Alt: Diluted Fuel (Blender) ↔ Alternate: Diluted Fuel
- Standard: Ficsonium (Zero-Waste) ↔ Ficsonium
- Standard: Diamonds (Coal) ↔ Diamonds

## 3. Bilinen hataların dayanağı

### KB-02 Miner

| Makine | mExtractCycleTime (sn) | mItemsPerCycle | Güç MW | Normal düğüm %100 /dk | mPowerConsumptionExponent |
|---|---:|---:|---:|---:|---:|
| Mk.1 | 1 | 1 | 5 | 60 | 1.321929 |
| Mk.2 | 0.5 | 1 | 15 | 120 | 1.321929 |
| Mk.3 | 0.25 | 1 | 45 | 240 | 1.321929 |

Mk.3 için hesap: normal düğüm %100 = 240/dk. Saflık çarpanları (saf ×2) ve %250 üst sınırı **Docs'ta yok**; bunlar kabul edilirse saf %100 = 480, normal %250 = 600, saf %250 = 1200. Yani uygulamadaki 480 "saf, %100", HANDOFF'taki 600 "normal, %250" tabanıdır (hesap; düğüm çarpanı doğrulanmadı).

### KB-03 `diluted_pfuel`

- Oyunda: Alternate: Diluted Packaged Fuel (Refinery): Heavy Oil Residue 30 + Packaged Water 60 → Packaged Fuel 60 /dk. Ürün sınıfı `Desc_Fuel_C` = "Packaged Fuel" (sıvı yakıt ayrı sınıf: `Desc_LiquidFuel_C` = "Fuel").
- Ayrı tarif: Alternate: Diluted Fuel (Blender): Heavy Oil Residue 50 + Water 100 → Fuel 100 /dk.
- Sonuç: KB-03'teki beklenti (ürün Packaged Fuel) oyun verisiyle **uyuşuyor**.

### N-05 Jeneratör güç eğrisi

| Jeneratör | mPowerProduction MW | mPowerConsumptionExponent | mSupplementalToPowerRatio |
|---|---:|---:|---:|
| Biomass Burner | 30 | 1.600000 | 0 |
| Coal-Powered Generator | 75 | 1.600000 | 10 |
| Fuel-Powered Generator | 250 | 1.600000 | 0 |
| Nuclear Power Plant | 2500 | 1.600000 | 1.6 |
| Geothermal Generator | 0 (değişken: sabit 0, çarpan 200) | 1.600000 | — |

Dosyada jeneratörlerde de `mPowerConsumptionExponent` = 1,6 alanı var. Docs, bu alanın **üretim** çıktısının saat hızıyla ölçeklenmesinde kullanılıp kullanılmadığını söylemez. 1.0 sonrası çıktının doğrusal olduğu yönündeki bilgi Docs'tan doğrulanamaz; oyun içi ölçüm gerekir. Docs'un kesin gösterdiği: uygulamadaki tüketim üssü 1,321928 jeneratör kaydındaki değer (1,6) değildir.

### N-18 Güç üssü

`mPowerConsumptionExponent` alanı olan binalarda görülen değerler (bina sayısı):

- 1.600000: 42 bina
- 1.321929: 20 bina

Üretim makinesi ve çıkarıcılar 1,321929 kullanıyor (log2(2,5) = 1,3219281, 6 haneye yuvarlı). Koddaki 1,321928 ile fark etkisizdir.

### N-10 Santral çıktıları (%100, hesap: MW×60 / enerji)

| Jeneratör | MW | Yakıt | Yakıt /dk | Atık |
|---|---:|---|---:|---|
| Biomass Burner | 30 | Leaves | 120 | — |
| Biomass Burner | 30 | Wood | 18 | — |
| Biomass Burner | 30 | Mycelia | 90 | — |
| Biomass Burner | 30 | Biomass | 10 | — |
| Biomass Burner | 30 | Solid Biofuel | 4 | — |
| Biomass Burner | 30 | Packaged Liquid Biofuel | 2.4 | — |
| Coal-Powered Generator | 75 | Coal | 15 | — |
| Coal-Powered Generator | 75 | Compacted Coal | 7.1429 | — |
| Coal-Powered Generator | 75 | Petroleum Coke | 25 | — |
| Fuel-Powered Generator | 250 | Fuel | 20 | — |
| Fuel-Powered Generator | 250 | Turbofuel | 7.5 | — |
| Fuel-Powered Generator | 250 | Liquid Biofuel | 20 | — |
| Fuel-Powered Generator | 250 | Rocket Fuel | 4.1667 | — |
| Fuel-Powered Generator | 250 | Ionized Fuel | 3 | — |
| Nuclear Power Plant | 2500 | Uranium Fuel Rod | 0.2 | Uranium Waste 10/dk |
| Nuclear Power Plant | 2500 | Plutonium Fuel Rod | 0.1 | Plutonium Waste 1/dk |
| Nuclear Power Plant | 2500 | Ficsonium Fuel Rod | 1 | — |

Uygulamadaki iki reaktör atığı kaydıyla karşılaştırma: Uranium 0,2 çubuk/dk → 10 atık/dk, Plutonium 0,1 çubuk/dk → 1 atık/dk, su 240 m³/dk (2500 MW × 60 × 1,6 / 1000); **üçü de uyuşuyor**. Bu iki kayıt Docs'ta `FGRecipe` olmadığı için "eşi bulunmayan" listesinde görünür.

Tek santralin çıktısı Docs'ta var (Fuel 250 MW, Nuclear 2500 MW). Şablonlardaki toplam sabitler (+60.000 / +50.000 MW, +75 GW) oyun verisi değil, plan tercihidir; **Docs'ta yok**.

### Limestone dünya limiti

**Docs'ta yok** (düğüm yerleşimi harita verisidir).

## 4. Ek veri envanteri (yer ve sayı)

| Veri | Sınıf (NativeClass) | Alan | Sayı |
|---|---|---|---:|
| Bant hızı | FGBuildableConveyorBelt / ConveyorLift | mSpeed (dakikada = mSpeed/2) | 6 + 6 |
| Boru kapasitesi | FGBuildablePipeline | mFlowLimit (m³/sn) | 4 |
| Pompa / tampon | FGBuildablePipelinePump, FGBuildablePipeReservoir | güç, mStorageCapacity | 3 + 2 |
| Stack boyutu | eşya tanımlayıcıları | mStackSize (SS_* enum), mCachedStackSize | 750 |
| Sink puanı | eşya tanımlayıcıları | mResourceSinkPoints | 191 |
| Depot Uploader | FGCentralStorageContainer | mInventorySizeX/Y | 1 |
| Depot yükseltmeleri | FGSchematic.mUnlocks | BP_UnlockCentralStorageUploadSpeed_C (mUploadSpeedPercentageDecrease) | 4 |
| | | BP_UnlockCentralStorageItemLimit_C (mItemStackLimitIncrease) | 4 |
| | | BP_UnlockCentralStorageUploadSlots_C (mNumSlotsToUnlock) | 1 |
| Space Elevator | FGBuildableSpaceElevator; parça eşyaları `Desc_SpaceElevatorPart_*` | — | 12 parça |
| Space Elevator aşama gereksinimleri | **Docs'ta bulunamadı** (aşama bağımlılığı: BP_GamePhaseReachedDependency_C, 1 adet) | — | 0 |
| Schematic EST_Custom | FGSchematic | mType, mTechTier, mCost, mUnlocks | 93 |
| Schematic EST_Tutorial | FGSchematic | mType, mTechTier, mCost, mUnlocks | 6 |
| Schematic EST_ResourceSink | FGSchematic | mType, mTechTier, mCost, mUnlocks | 173 |
| Schematic EST_MAM | FGSchematic | mType, mTechTier, mCost, mUnlocks | 120 |
| Schematic EST_Milestone | FGSchematic | mType, mTechTier, mCost, mUnlocks | 42 |
| Schematic EST_HardDrive | FGSchematic | mType, mTechTier, mCost, mUnlocks | 1 |
| Schematic EST_Customization | FGSchematic | mType, mTechTier, mCost, mUnlocks | 30 |
| Schematic EST_Alternate | FGSchematic | mType, mTechTier, mCost, mUnlocks | 109 |
| Tarif açma | FGSchematic.mUnlocks | BP_UnlockRecipe_C.mRecipes | 399 |
| Önkoşullar | FGSchematic.mSchematicDependencies | BP_SchematicPurchasedDependency_C | 269 |
| Power Shard / Somersloop | FGPowerShardDescriptor | mExtraPotential, mExtraProductionBoost, mPowerShardType | 2 |
| Somersloop yuvaları | üretim binaları | mProductionShardSlotSize, mProductionShardBoostMultiplier, mProductionBoostPowerConsumptionExponent | 62 bina kaydı |
| Power Augmenter | FGBuildablePowerBooster | mBaseBoostPercentage | 1 |

Depot'un temel yükleme hızı ve temel stack sınırı bu dosyada ayrı bir alan olarak bulunamadı; yalnız yükseltme farkları var.

## 5. Test (`npm test`)

Kullanıcının Windows bilgisayarında, Node v26.13.1: çalışıyor. Sonuç bu raporu üreten oturumda elle kaydedildi: 47 test, 45 geçti, 0 kaldı, 0 atlandı, 2 todo (KB-01 ve KB-03 beklenen sonuçları; çıktıda hata dökümü görünür, paketi bozmaz).
