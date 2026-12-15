// ============================================================================
// 11. MAKİNE, HAMMADDE, GÜÇ & TARİF DOĞRULAMA RENDER
// ============================================================================
function setAuditFilter(f) {
  currentAuditFilter = f;
  renderAuditSection();
}

function renderAuditSection() {
  const t = UI_TEXT[state.lang];
  const q = (document.getElementById("audit-search-input").value || "").toLowerCase().trim();

  ["ALL", "AUTO", "MANUAL"].forEach(f => {
    const btn = document.getElementById(`audit-filter-${f.toLowerCase()}`);
    if (currentAuditFilter === f) {
      btn.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-ficsit-orange text-ficsit-bg cursor-pointer";
    } else if (f === "AUTO") {
      btn.className = "px-3 py-1.5 rounded-lg text-xs font-bold bg-ficsit-bg text-ficsit-emerald border border-ficsit-emerald/40 cursor-pointer";
    } else if (f === "MANUAL") {
      btn.className = "px-3 py-1.5 rounded-lg text-xs font-bold bg-ficsit-bg text-ficsit-purple border border-ficsit-purple/40 cursor-pointer";
    } else {
      btn.className = "px-3 py-1.5 rounded-lg text-xs font-bold bg-ficsit-bg text-slate-300 border border-ficsit-border cursor-pointer";
    }
  });

  const cards = [];

  // 1. Otomasyon Tarifleri
  if (currentAuditFilter === "ALL" || currentAuditFilter === "AUTO") {
    Object.entries(RECIPES_MULTI).forEach(([itemName, entry]) => {
      entry.recipes.forEach(r => {
        const rName = state.lang === "tr" ? r.nameTr : r.nameEn;
        const hay = `${itemName} ${fmtItem(itemName)} ${rName} ${r.machine}`.toLowerCase();
        if (q && !hay.includes(q)) return;

        const inStr = Object.entries(r.inputs).length === 0
          ? (state.lang === "tr" ? "Girdisiz" : "None")
          : Object.entries(r.inputs).map(([ik, iv]) => `${iv}${t.unitPerMin} ${fmtItem(ik)}`).join(" + ");

        cards.push(`
          <div class="bg-ficsit-bg border border-ficsit-border rounded-xl p-3 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-ficsit-emerald/15 text-ficsit-emerald border border-ficsit-emerald/30">${t.autoTag}</span>
              <span class="font-mono text-[10px] text-ficsit-cyan">${fmtMachine(r.machine)} (${recipeMW(r)} MW)</span>
            </div>
            <div class="text-xs font-extrabold text-white">${fmtItem(itemName)} → <span class="text-ficsit-amber font-mono">${r.out}${t.unitPerMin}</span></div>
            <div class="text-[11px] text-slate-300 font-medium">${rName}</div>
            <div class="text-[10px] font-mono text-slate-400">⬅ ${inStr}</div>
          </div>
        `);
      });
    });
  }

  // 2. Otomasyonsuz / Keşif / Ekipman Atölyesi Eşyaları
  if (currentAuditFilter === "ALL" || currentAuditFilter === "MANUAL") {
    NON_AUTOMATED_ITEMS.forEach(item => {
      const cat = state.lang === "tr" ? item.catTr : item.catEn;
      const how = state.lang === "tr" ? item.howTr : item.howEn;
      const hay = `${item.id} ${fmtItem(item.id)} ${cat} ${how}`.toLowerCase();
      if (q && !hay.includes(q)) return;

      cards.push(`
        <div class="bg-ficsit-bg border border-ficsit-purple/40 rounded-xl p-3 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-ficsit-purple/20 text-ficsit-purple border border-ficsit-purple/40">${t.manualTag}</span>
            <span class="text-[10px] font-semibold text-slate-400">${cat}</span>
          </div>
          <div class="text-xs font-extrabold text-white">${fmtItem(item.id)}</div>
          <div class="text-[11px] text-slate-300 leading-relaxed">${how}</div>
        </div>
      `);
    });
  }

  document.getElementById("audit-list-grid").innerHTML = cards.slice(0, 60).join("");
}

function renderAnalyticsTab(plan) {
  const t = UI_TEXT[state.lang];
  const netMW = plan.totalProducedMW - plan.totalConsumedMW;
  const isDeficit = netMW < 0;
  const deficitMW = Math.abs(Math.min(0, netMW));
  const rCount = Math.ceil(deficitMW / 60000);
  const nCount = Math.ceil(deficitMW / 50000);

  document.getElementById("analytics-power-card").innerHTML = `
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-base sm:text-lg font-extrabold text-white">⚡ ${state.lang === "tr" ? "Şebeke Güç Dengesi & Santral Önerisi" : "Grid Power Balance & Power Plant Recommendation"}</h2>
        <p class="text-xs text-slate-400 mt-0.5">${state.lang === "tr" ? "Tüm aktif fabrikaların toplam tüketimi ile enerji santrallerinin üretimi karşılaştırılır." : "Compares total consumption of active plants against power plant generation."}</p>
      </div>
      <div class="flex flex-wrap gap-3 text-xs">
        <div class="bg-ficsit-bg border border-ficsit-border rounded-xl px-4 py-2">
          <span class="text-slate-400 block">${t.powerProdLbl}</span>
          <strong class="font-mono text-base text-ficsit-emerald">+${Math.round(plan.totalProducedMW).toLocaleString()} MW</strong>
        </div>
        <div class="bg-ficsit-bg border border-ficsit-border rounded-xl px-4 py-2">
          <span class="text-slate-400 block">${t.powerConsLbl}</span>
          <strong class="font-mono text-base text-ficsit-amber">-${plan.totalConsumedMW.toFixed(1)} MW</strong>
        </div>
        <div class="bg-ficsit-bg border ${isDeficit ? 'border-ficsit-red' : 'border-ficsit-emerald'} rounded-xl px-4 py-2">
          <span class="text-slate-400 block">${t.powerNetLbl}</span>
          <strong class="font-mono text-base ${isDeficit ? 'text-ficsit-red' : 'text-ficsit-emerald'}">
            ${netMW >= 0 ? '+' : ''}${netMW.toFixed(1)} MW
          </strong>
        </div>
      </div>
    </div>
    <div class="mt-4 ${isDeficit ? 'bg-ficsit-red/15 border-l-4 border-ficsit-red' : 'bg-ficsit-emerald/15 border-l-4 border-ficsit-emerald'} rounded-r-xl p-3 text-xs text-slate-200 font-semibold">
      ${isDeficit ? t.powerDeficitWarn(Math.round(deficitMW).toLocaleString(), rCount, nCount) : t.powerSafeMsg}
    </div>
  `;

  // Makine Tablosu (Kesirli + Kurulacak Adet)
  const machineEntries = Object.entries(plan.mergedCeilMachines).sort((a, b) => b[1] - a[1]);
  const totalMachines = machineEntries.reduce((s, [_, c]) => s + c, 0);
  document.getElementById("ui-ana-machines-badge").textContent = `${totalMachines.toLocaleString()} ${state.lang === "tr" ? "Makine" : "Machines"}`;

  const tbody = document.getElementById("analytics-machines-tbody");
  if (machineEntries.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-slate-500">${state.lang === "tr" ? "Henüz aktif makine bulunmuyor." : "No active machines yet."}</td></tr>`;
  } else {
    tbody.innerHTML = machineEntries.map(([mKey, ceilCount]) => {
      const exactCount = plan.mergedExactMachines[mKey] || ceilCount;
      const unitMW = MACHINES_DB[mKey]?.mw || 15;
      const autoEx = plan.autoExactMachines?.[mKey] || 0;
      const rowMW = (plan.autoMWByMachine?.[mKey] || 0) + Math.max(0, exactCount - autoEx) * unitMW; // otomatik kısım tarife özgü güç, şablon kısmı makine ortalaması
      return `
        <tr class="hover:bg-ficsit-bg/70">
          <td class="py-2.5 px-2 font-bold text-white">${fmtMachine(mKey)}</td>
          <td class="py-2.5 px-2 text-right font-mono text-slate-400">${exactCount.toFixed(2)}</td>
          <td class="py-2.5 px-2 text-right font-mono font-extrabold text-ficsit-cyan">${ceilCount.toLocaleString()}x</td>
          <td class="py-2.5 px-2 text-right font-mono text-ficsit-amber">${rowMW.toFixed(1)} MW</td>
        </tr>
      `;
    }).join("");
  }

  // Dünya Haritası Kaynak Kapasitesi
  let maxWorldPct = 0;
  document.getElementById("analytics-resources-grid").innerHTML = Object.entries(WORLD_MAX_CAPS).map(([rKey, info]) => {
    const used = plan.mergedRaw[rKey] || 0;
    const pct = Math.min(100, (used / info.max) * 100);
    if (rKey !== "Water" && pct > maxWorldPct) maxWorldPct = pct;
    const isOver = used > info.max;
    const unit = state.lang === "tr" ? info.unit : info.unitEn;
    return `
      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-bold text-slate-200">${fmtItem(rKey)}</span>
          <span class="font-mono ${isOver ? 'text-ficsit-red font-extrabold' : 'text-slate-300'}">
            ${used.toFixed(1)} / ${info.max.toLocaleString()}${unit} (%${pct.toFixed(2)})
          </span>
        </div>
        <div class="w-full h-2.5 bg-ficsit-bg rounded-full overflow-hidden border border-ficsit-border">
          <div class="h-full transition-all duration-300" style="width: ${pct}%; background-color: ${isOver ? '#ef4444' : info.color}"></div>
        </div>
      </div>
    `;
  }).join("");

  renderAuditSection();
  return { totalMachines, maxWorldPct };
}

