// ============================================================================
// 6. ÇAPRAZ DENETİMLİ ÜRETİM ZİNCİRİ & KESİRLİ / SAAT HIZI MOTORU
// ============================================================================
function getActiveRecipeForItem(itemName) {
  const entry = RECIPES_MULTI[itemName];
  if (!entry) return null;
  const overrideId = state.recipeOverrides[itemName];
  if (overrideId) {
    const found = entry.recipes.find(r => r.id === overrideId);
    if (found) return found;
  }
  if (state.recipeStrategy === "STD") {
    return entry.recipes.find(r => r.isStd) || entry.recipes[entry.recipes.length - 1];
  }
  return entry.recipes.find(r => r.isMeta) || entry.recipes[0];
}

function getReadyMadeOutputsMap() {
  const outMap = {};
  FACTORY_TEMPLATES_28.forEach(tpl => {
    const count = state.selectedTemplates[tpl.id] || 0;
    if (count > 0) {
      Object.entries(tpl.outputs).forEach(([item, rate]) => {
        outMap[item] = (outMap[item] || 0) + rate * count;
      });
    }
  });
  return outMap;
}

function computeFullPlan() {
  const readyOutputs = getReadyMadeOutputsMap();
  const synergyPool = state.smartSynergy ? { ...readyOutputs } : {};

  const autoGrossDemand = {};
  const autoNetProduction = {};
  const autoSynergyCovered = {};
  const autoRawTotals = {};
  const autoExactMachines = {};
  const autoMWByMachine = {};
  const autoCeilMachines = {};
  const autoBiomeFactories = {};
  const autoBiomeRaw = {};
  const autoTransfers = [];

  BIOMES_DB.forEach(b => {
    autoBiomeFactories[b.id] = [];
    autoBiomeRaw[b.id] = {};
  });

  function resolveDemand(itemName, neededRate, consumerBiome) {
    if (neededRate <= 0.00001) return;

    if (RAW_EXTRACTORS[itemName]) {
      autoRawTotals[itemName] = (autoRawTotals[itemName] || 0) + neededRate;
      const ext = RAW_EXTRACTORS[itemName];
      const targetBiome = consumerBiome || ext.biome;
      autoBiomeRaw[targetBiome][itemName] = (autoBiomeRaw[targetBiome][itemName] || 0) + neededRate;
      return;
    }

    const recEntry = RECIPES_MULTI[itemName];
    if (!recEntry) return;

    autoGrossDemand[itemName] = (autoGrossDemand[itemName] || 0) + neededRate;

    let netToBuild = neededRate;
    if (state.smartSynergy && synergyPool[itemName] > 0) {
      const usedFromReady = Math.min(synergyPool[itemName], neededRate);
      synergyPool[itemName] -= usedFromReady;
      autoSynergyCovered[itemName] = (autoSynergyCovered[itemName] || 0) + usedFromReady;
      netToBuild -= usedFromReady;
    }

    if (netToBuild <= 0.00001) return;

    const activeRec = getActiveRecipeForItem(itemName);
    const prodBiome = recEntry.biome;

    autoNetProduction[itemName] = (autoNetProduction[itemName] || 0) + netToBuild;

    if (consumerBiome && consumerBiome !== prodBiome) {
      autoTransfers.push({ from: prodBiome, to: consumerBiome, item: itemName, rate: netToBuild });
    }

    Object.entries(activeRec.inputs).forEach(([inItem, inPerCycle]) => {
      const subDemand = (inPerCycle / activeRec.out) * netToBuild;
      resolveDemand(inItem, subDemand, prodBiome);
    });
  }

  Object.entries(state.targets).forEach(([targetItem, rate]) => {
    if (rate > 0) {
      resolveDemand(targetItem, rate, null);
    }
  });

  // Oto-Pilot net üretim satırlarından kesirli makine, kurulum adedi, saat hızı ve MW hesapla
  let autoConsumedMW = 0;
  Object.entries(autoNetProduction).forEach(([itemName, netRate]) => {
    const recEntry = RECIPES_MULTI[itemName];
    const activeRec = getActiveRecipeForItem(itemName);
    const exactMachines = netRate / activeRec.out;
    const ceilMachines = Math.ceil(exactMachines - 0.0001);
    const clockPct = (exactMachines / ceilMachines) * 100;

    autoExactMachines[activeRec.machine] = (autoExactMachines[activeRec.machine] || 0) + exactMachines;
    autoCeilMachines[activeRec.machine] = (autoCeilMachines[activeRec.machine] || 0) + ceilMachines;

    const actualClock = exactMachines / ceilMachines;
    const exactMW = ceilMachines * recipeMW(activeRec) * Math.pow(actualClock, 1.321928);
    autoConsumedMW += exactMW;
    autoMWByMachine[activeRec.machine] = (autoMWByMachine[activeRec.machine] || 0) + exactMW;

    autoBiomeFactories[recEntry.biome].push({
      key: `auto_${itemName}`,
      itemName,
      rate: netRate,
      machine: activeRec.machine,
      exactMachines,
      ceilMachines,
      clockPct,
      mw: exactMW,
      recipeName: state.lang === "tr" ? activeRec.nameTr : activeRec.nameEn,
      source: "AUTO"
    });
  });

  // Oto-Pilot hammadde çıkarıcıları
  Object.entries(autoRawTotals).forEach(([rawName, rate]) => {
    const ext = RAW_EXTRACTORS[rawName];
    const exactExt = rate / ext.rate;
    const ceilExt = Math.ceil(exactExt - 0.0001);
    autoExactMachines[ext.machine] = (autoExactMachines[ext.machine] || 0) + exactExt;
    autoCeilMachines[ext.machine] = (autoCeilMachines[ext.machine] || 0) + ceilExt;
    const extractorClock = exactExt / ceilExt;
    const extMW = ceilExt * (MACHINES_DB[ext.machine]?.mw || 30) * Math.pow(extractorClock, 1.321928);
    autoConsumedMW += extMW;
    autoMWByMachine[ext.machine] = (autoMWByMachine[ext.machine] || 0) + extMW;
  });

  // Hazır Fabrikalar (28 Şablon)
  const tplExactMachines = {};
  const tplCeilMachines = {};
  const tplRawTotals = {};
  const tplBiomeFactories = {};
  const tplBiomeRaw = {};
  let tplConsumedMW = 0;
  let tplProducedMW = 0;

  BIOMES_DB.forEach(b => {
    tplBiomeFactories[b.id] = [];
    tplBiomeRaw[b.id] = {};
  });

  FACTORY_TEMPLATES_28.forEach(tpl => {
    const count = state.selectedTemplates[tpl.id] || 0;
    if (count <= 0) return;

    const assignedBiome = state.templateBiomeOverrides[tpl.id] || tpl.biome;
    tplConsumedMW += tpl.powerMW * count;
    tplProducedMW += tpl.powerGenMW * count;

    Object.entries(tpl.machines).forEach(([mType, mQty]) => {
      tplExactMachines[mType] = (tplExactMachines[mType] || 0) + mQty * count;
      tplCeilMachines[mType] = (tplCeilMachines[mType] || 0) + mQty * count;
    });

    tplBiomeFactories[assignedBiome].push({
      key: `tpl_${tpl.id}`,
      tpl,
      count,
      assignedBiome,
      source: "TPL"
    });

    Object.entries(tpl.inputs).forEach(([inItem, inRate]) => {
      if (RAW_EXTRACTORS[inItem]) {
        const totalIn = inRate * count;
        tplRawTotals[inItem] = (tplRawTotals[inItem] || 0) + totalIn;
        tplBiomeRaw[assignedBiome][inItem] = (tplBiomeRaw[assignedBiome][inItem] || 0) + totalIn;
        const ext = RAW_EXTRACTORS[inItem];
        const exactExt = totalIn / ext.rate;
        tplExactMachines[ext.machine] = (tplExactMachines[ext.machine] || 0) + exactExt;
        tplCeilMachines[ext.machine] = (tplCeilMachines[ext.machine] || 0) + Math.ceil(exactExt - 0.0001);
      }
    });
  });

  // Birleşik Plan
  const incAuto = state.regionalSource === "BOTH" || state.regionalSource === "AUTO";
  const incTpl = state.regionalSource === "BOTH" || state.regionalSource === "TPL";

  const mergedExactMachines = {};
  const mergedCeilMachines = {};
  const mergedRaw = {};
  const mergedBiomeFactories = {};
  const mergedBiomeRaw = {};
  let totalConsumedMW = 0;
  let totalProducedMW = 0;

  BIOMES_DB.forEach(b => {
    mergedBiomeFactories[b.id] = [];
    mergedBiomeRaw[b.id] = {};
  });

  if (incAuto) {
    totalConsumedMW += autoConsumedMW;
    Object.entries(autoExactMachines).forEach(([k, v]) => mergedExactMachines[k] = (mergedExactMachines[k] || 0) + v);
    Object.entries(autoCeilMachines).forEach(([k, v]) => mergedCeilMachines[k] = (mergedCeilMachines[k] || 0) + v);
    Object.entries(autoRawTotals).forEach(([k, v]) => mergedRaw[k] = (mergedRaw[k] || 0) + v);
    BIOMES_DB.forEach(b => {
      mergedBiomeFactories[b.id].push(...autoBiomeFactories[b.id]);
      Object.entries(autoBiomeRaw[b.id]).forEach(([rk, rv]) => {
        mergedBiomeRaw[b.id][rk] = (mergedBiomeRaw[b.id][rk] || 0) + rv;
      });
    });
  }

  if (incTpl) {
    totalConsumedMW += tplConsumedMW;
    totalProducedMW += tplProducedMW;
    Object.entries(tplExactMachines).forEach(([k, v]) => mergedExactMachines[k] = (mergedExactMachines[k] || 0) + v);
    Object.entries(tplCeilMachines).forEach(([k, v]) => mergedCeilMachines[k] = (mergedCeilMachines[k] || 0) + v);
    Object.entries(tplRawTotals).forEach(([k, v]) => mergedRaw[k] = (mergedRaw[k] || 0) + v);
    BIOMES_DB.forEach(b => {
      mergedBiomeFactories[b.id].push(...tplBiomeFactories[b.id]);
      Object.entries(tplBiomeRaw[b.id]).forEach(([rk, rv]) => {
        mergedBiomeRaw[b.id][rk] = (mergedBiomeRaw[b.id][rk] || 0) + rv;
      });
    });
  }

  const mergedTransfersMap = {};
  if (incAuto) {
    autoTransfers.forEach(tr => {
      const k = `${tr.from}__${tr.to}__${tr.item}`;
      if (!mergedTransfersMap[k]) mergedTransfersMap[k] = { from: tr.from, to: tr.to, item: tr.item, rate: 0 };
      mergedTransfersMap[k].rate += tr.rate;
    });
  }

  return {
    autoGrossDemand,
    autoNetProduction,
    autoSynergyCovered,
    autoConsumedMW,
    autoExactMachines,
    autoMWByMachine,
    mergedExactMachines,
    mergedCeilMachines,
    mergedRaw,
    mergedBiomeFactories,
    mergedBiomeRaw,
    mergedTransfers: Object.values(mergedTransfersMap),
    totalConsumedMW,
    totalProducedMW
  };
}

