# Kayıt dosyası (.sav) raporu

Kaynak: kullanıcının tek otomatik kaydı (dosya adı ve oturum adı [gizlendi]). Oyun sürümü (kullanıcı bildirimi): 1.2.5.3.
Ayrıştırıcı: `@etothepii/satisfactory-file-parser` 4.1.2, repo dışında geçici klasörde kuruldu; repoya bağımlılık eklenmedi.
Aşağıdakiler **dosyadan okundu**; hangilerinin kontrol edildiği §10'da. §5'teki ada göre gruplama için §10'daki düzeltmeye bakın.

## 1. Ayrıştırma
- **Çalıştı**, hata yok. Dosya 5.126.299 bayt; süre yaklaşık 3,2 sn; ayrıştırma sonrası RSS 556 MB, heap 361 MB (`--max-old-space-size=8192`, Node v26.13.1). Tepe bellek ölçülmedi.
- Tarayıcı içinde çalıştırma denenmedi.

## 2. Başlık
| Alan | Değer |
|---|---|
| saveHeaderType / saveVersion | 14 / 60 |
| buildVersion | 588266 |
| mapName | Persistent_Level |
| mapOptions | 3 anahtar: `ClientIdentity`, `FallbackAccountNames`, `PlayerInfoSnapshot`. **Değerleri kişisel veri** (oyuncu kimliği ve adı, kodlanmış), yazılmadı. Oyun ayarı içermiyor |
| isModdedSave | 0 (hayır) |
| creativeModeEnabled | false |

**Gizlilik uyarısı (planlayıcı için):** `mapOptions`, `sessionName`, `saveName`, `saveIdentifier` alanları saklanmamalı, dışa aktarılmamalı.

## 3. Gövde
3021 seviye, 69.192 nesne, 227 farklı `typePath`. En sık 40 (sınıf adı):

| Sınıf | Sayı |
|---|---:|
| FGFactoryConnectionComponent | 22538 |
| FGInventoryComponent | 4623 |
| FGPipeConnectionComponent | 3462 |
| FGConveyorChainActor | 3257 |
| FGPowerConnectionComponent | 2462 |
| Build_PowerLine_C | 2302 |
| BP_ResourceDeposit_C | 2029 |
| BP_CreatureSpawner_C | 1848 |
| BP_BerryBush_C | 1747 |
| FGPowerInfoComponent | 1604 |
| Build_ConveyorBeltMk5_C | 1527 |
| Build_ConveyorLiftMk1_C | 1283 |
| Build_ConveyorBeltMk1_C | 1270 |
| Build_StandaloneWidgetSign_SmallVeryWide_C | 1154 |
| FGFactoryLegsComponent | 1122 |
| BP_NutBush_C | 1116 |
| Build_ConveyorPole_C | 1106 |
| BP_Shroom_01_C | 966 |
| Build_ConveyorAttachmentSplitter_C | 911 |
| Build_PowerPoleMk1_C | 668 |
| FGBlueprintProxy | 643 |
| Build_ConveyorAttachmentMerger_C | 624 |
| Build_ConveyorBeltMk4_C | 616 |
| Build_PipelineMK2_NoIndicator_C | 600 |
| Build_ConveyorBeltMk3_C | 565 |
| BP_SporeFlower_C | 531 |
| FGPipeConnectionFactory | 476 |
| Build_ConveyorPoleStackable_C | 473 |
| BP_ResourceNode_C | 459 |
| Build_PowerPoleWall_C | 362 |
| Build_Pipeline_NoIndicator_C | 347 |
| Char_CrabHatcher_C | 260 |
| BP_Crystal_C | 258 |
| Build_ConveyorLiftMk5_C | 247 |
| Build_FoundationPassthrough_Lift_C | 240 |
| Build_VehiclePath_Universal_C | 239 |
| Build_VehiclePathNode_Default_C | 232 |
| Build_SmelterMk1_C | 200 |
| Build_ConstructorMk1_C | 187 |
| Build_PipelineJunction_T_C | 182 |

## 4. Oyun ayarları
| Nesne | Alan | Değer |
|---|---|---|
| BP_GameState_C | `mNodePuritySettings` | `ENodePuritySettings::NPS_AllPure` |
| BP_GameState_C | `mNodeRandomizationSeed` | 1601691001 |
| BP_ResourceNode_C (459) | `mPurityOverride` | hepsi `RP_Pure` |
| BP_FrackingSatellite_C (118) | `mPurityOverride` | hepsi `RP_Pure` |

- **Bulundu:** düğüm saflığı ayarı ve rastgeleleştirme tohumu.
- **Bulunamadı:** tarif maliyeti / güç tüketimi çarpanı alanı, rastgeleleştirme modu alanı. `FGGameRulesSubsystem` içinde yalnız `mHasInitialized` var. Varsayılan değerlerin yazılmaması mümkün (çıkarım, doğrulanmadı); planlayıcı bunları `UNKNOWN` saymalı veya kullanıcıya sormalı.
- Planlayıcıya etkisi: bu dünyada düğümlerin hepsi saf; Miner Mk.3 %100 = 480/dk tabanı bu kayıt için geçerli görünüyor (düğüm çarpanı ×2 kabulüyle).
- Rastgeleleştirme açıksa sabit dünya düğüm verisi (tür/konum) bu kayda uymayabilir; kontrol edilmeli.

## 5. Toplanabilirler
- `levels[*].collectables`: 2010 kayıt, 1995 benzersiz ad. Her kayıt yalnız `levelName` + `pathName` (nesne adı) taşıyor; sınıf, addan çıkarılır.
- `destroyedActorsMap`: yalnız `Persistent_Level`'da, 18 kayıt (14 DropPod, 4 Ship adlı); `collectables` ile ortak ad yok. Toplanabilir sayarken ikisi birleştirilmeli (çıkarım).
- `unresolvedWorldSaveData`: 143 kayıt, hepsi `BP_MercerShrine_C`, hepsi `collectables` içinde de var.

Ada göre gruplama (**alt sınır / tahmin**; bazı adlarda `_C` yok, WAT1/WAT2 ayrılamıyor):

| Grup | Benzersiz ad |
|---|---:|
| Somersloop (`BP_WAT1_C…`, kesin ad) | 19 |
| Mercer Sphere (`BP_WAT2_C…`, kesin ad) | 65 |
| WAT (1 mi 2 mi ayrılamadı) | 152 |
| Power Slug mk1 / mk2 / mk3 | 285 / 129 / 79 |
| MercerShrine | 170 |
| DropPod / Ship adlı | 51 / 62 |
| Bitki (mantar, çalı, spor) | 366 |
| Yerden eşya (`FGItemPickup_Spawnable`) | 354 |
| Enkaz | 262 |
| Diğer | 1 |

Örnek 20 ad: `BP_Ship_C_UAID_…`, `BP_WAT122_3`, `BP_WAT2_C_UAID_…`, `BP_Crystal90`, `BP_WAT64`, `BP_Shroom_01_C_UAID_…`, `BP_Crystal_mk38_52`, `BP_Crystal_C_64`, `BP_Crystal_mk3_C_25`, `BP_Shroom_1359`, `FGItemPickup_Spawnable_397`, `BP_WAT2_C_16`, `BP_WAT1_C_5`, `BP_Shroom_474`, `BP_Crystal_mk33_18`, `BP_MercerShrine_C_UAID_…`, `BP_Crystal44`, `BP_Crystal_mk2_C_UAID_…`, `BP_DebrisActor_02_C_58`, `BP_CrashSiteDebris4_2`.

**Hard Drive için daha iyi kaynak:** `FGScannableSubsystem.mLootedDropPods` = **65** (GUID). `mDestroyedPickups` = 1084 GUID (sınıf bilgisi yok).
`collectables` = "dünyadan kaldırıldı" anlamında görünüyor; oyunla karşılaştırılmadan doğrulanmış sayılmaz.

## 6. İlerleme ve alternatif tarifler
| Nesne / alan | İçerik |
|---|---|
| BP_SchematicManager_C `mPurchasedSchematics` | 326: Milestone 37, MAM 96, Alternate **42**, Tutorial 6, ResourceSink 67, Custom 77, HardDrive 1 (tür `Docs.json` `mType`) |
| FGRecipeManager `mAvailableRecipes` | 771 tarif; adında `Alternate` geçen 44 |
| BP_ResearchManager_C | `mUnlockedResearchTrees` 10; `mUnclaimedHardDriveData` **20** (her birinde 2 seçenek); `mLastUsedHardDriveID` 62 |
| BP_GamePhaseManager_C | şimdiki `GP_Project_Assembly_Phase_3`, hedef `Phase_4` |
| mLastActiveSchematic | `Schematic_8-5_C` |

- 42 alternatif şematiğin 40'ı tarif açıyor (kalan 2'si envanter yuvası türünden olmalı: çıkarım); 40 tarifin **40'ı da** `mAvailableRecipes` içinde. Docs'ta toplam 109 `EST_Alternate`.
- Tutarlılık ipucu: 42 alınan + 20 bekleyen = 62 = `mLastUsedHardDriveID`; yağmalanan pod 65. Fark 3'ün analiz edilmemiş sürücü olması mümkün (doğrulanmadı).
- Örnek: `Schematic_Alternate_Screw_C`, `…_ReinforcedIronPlate1_C`, `…_Wire1_C`, `…_SteelPipe_Iron_C`, `…_Rotor_C`, `…_HeavyOilResidue_C`, `…_WetConcrete_C`, `…_Plastic1_C`.

## 7. Depot ve envanter (yapı)
- Dimensional Depot: `FGCentralStorageSubsystem.mStoredItems`, 90 farklı kalem (`ItemClass` + `Amount`; miktarlar yazılmadı).
- Oyuncu: `Char_Player` bileşenleri `inventory` (78 yuva, 39 dolu; `mNumTotalInventorySlots`=78), `ArmSlot` 6, `BackSlot`/`LegsSlot`/`HeadSlot`/`BodySlot` 1'er, `TrashSlot`, `UploadInventory` 5 yuva (boş).
- Kayıtta 1 oyuncu karakteri. Toplam `FGInventoryComponent` 4623.

## 8. Yapı örneği
`Build_ConstructorMk1_C`: 187 adet, hepsinde tarif var. Alanlar: `mCurrentRecipe`, `mCurrentPotential` (saat hızı), `mPendingPotential`, `mCurrentProductionBoost` (Somersloop), `transform.translation` (cm).
`mCurrentPotential` 155 makinede **yazılı değil** (varsayılan %100 sayılır: çıkarım). En yüksek değer 2,5 (3 makine).

Oyunda kontrol için (harita koordinatı ≈ cm/100): X 1072, Y −546, Z 174 civarında yan yana üç Constructor: `Recipe_Snow_C`, `Recipe_XmasBow_C`, `Recipe_XmasBranch_C`; saat %250, production boost 2 (x2 çıktı).

## 9. İki kayıt karşılaştırması
**Yapılmadı:** elde tek kayıt var. Nesne kimliği kararlılığı doğrulanmadı.

## 10. Kullanıcı kontrolü (sonuçlar)

### Oyun içinde doğrulandı (kullanıcı bildirimi)
- Düğüm saflığı: hepsi saf (§4 ile uyuşuyor).
- Demir plaka Constructor'ı: 20 plaka/dk, 4 MW. Tarif maliyeti ve güç çarpanı bu dünyada varsayılan görünüyor.
- §8'deki Constructor: saat %250, Somersloop takılı.
- Seçim bekleyen Hard Drive: 20 (`mUnclaimedHardDriveData` = 20 ile aynı).
- Cast Screws, Wet Concrete, Heavy Oil Residue alternatifleri makinede seçilebiliyor (açık tarif okumasıyla uyuşuyor).

### Üçüncü taraf araçla karşılaştırma (oyun içi değil)
Kullanıcı aynı kaydı bir harita aracına (ekran görüntüsünden Satisfactory Calculator olduğu anlaşılıyor; çıkarım) yükleyip toplanan/toplam sayılarını bildirdi:

| Kalem | Araç (toplanan/toplam) | Bu rapor | Sonuç |
|---|---|---|---|
| Hard Drive | 65/118 | `mLootedDropPods` = 65 | **aynı** |
| Somersloop | 66/106 | WAT1+WAT2+ayrılamayan = 236 | toplam 237'ye karşı 236 (fark 1); tür bazında ada bakarak ayrılamıyor |
| Mercer Sphere | 171/298 | (yukarıdaki toplam içinde) | |
| Power Slug mavi / sarı / mor | 231/596, 160/389, 101/257 (toplam 492) | ada göre 285/129/79 (toplam 493) | toplam yakın (fark 1), **tür dağılımı yanlış** |

**Düzeltme (§5):** nesne adından Power Slug seviyesi ve WAT türü çıkarılamaz. §5'teki mk1/mk2/mk3 dağılımı kullanılmamalı. Planlayıcı için nesne adı → tür eşlemesi dünya verisinden (harita/umap) gelmeli. Farkın nedeni (1'er adet) bulunmadı.

### Henüz doğrulanmadı
- Açılmış alternatif tariflerin toplam sayısı (40): yalnız üç örnek kontrol edildi, tamamı sayılmadı.
- İki kayıt arasında nesne kimliği kararlılığı (§9).
