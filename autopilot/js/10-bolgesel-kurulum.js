// ============================================================================
// 10. ŞUNU ŞURAYA KUR (BÖLGESEL KURULUM & LOJİSTİK REHBERİ) RENDER
// ============================================================================
function setRegionalSource(src) {
  state.regionalSource = src;
  saveState();
  renderAll();
}

function toggleStepDone(taskKey) {
  if (state.completedSteps[taskKey]) delete state.completedSteps[taskKey];
  else state.completedSteps[taskKey] = true;
  saveState();
  renderAll();
}

function renderRegionalTab(plan) {
  const t = UI_TEXT[state.lang];
  const grid = document.getElementById("regional-biomes-grid");

  let totalSteps = 0;
  let doneSteps = 0;

  grid.innerHTML = BIOMES_DB.map(biome => {
    const facs = plan.mergedBiomeFactories[biome.id] || [];
    const raws = Object.entries(plan.mergedBiomeRaw[biome.id] || {});
    const outbound = plan.mergedTransfers.filter(tr => tr.from === biome.id);
    const inbound = plan.mergedTransfers.filter(tr => tr.to === biome.id);

    facs.forEach(f => {
      totalSteps++;
      if (state.completedSteps[f.key]) doneSteps++;
    });

    const facHtml = facs.length === 0
      ? `<div class="text-xs text-slate-500 italic py-2">${t.regNoFac}</div>`
      : facs.map(f => {
          const checked = !!state.completedSteps[f.key];
          let titleLine = "";
          let subLine = "";
          let badgeRight = "";

          if (f.source === "AUTO") {
            titleLine = `${fmtItem(f.itemName)} (${f.rate.toFixed(2)}${t.unitPerMin})`;
            subLine = `${f.exactMachines.toFixed(2)} → ${f.ceilMachines}x ${fmtMachine(f.machine)} (@ %${f.clockPct.toFixed(1)}) • ${f.recipeName}`;
            badgeRight = `${f.mw.toFixed(1)} MW`;
          } else {
            const tplTitle = state.lang === "tr" ? f.tpl.titleTr : f.tpl.titleEn;
            const outSummary = Object.entries(f.tpl.outputs).map(([k, v]) => `${v * f.count}${t.unitPerMin} ${fmtItem(k)}`).join(", ");
            titleLine = `${f.count}x ${tplTitle.replace(/^\d+\.\s*/, '')}`;
            subLine = outSummary;
            badgeRight = f.tpl.powerGenMW > 0 ? `+${(f.tpl.powerGenMW * f.count).toLocaleString()} MW` : `${f.tpl.powerMW * f.count} MW`;
          }

          return `
            <div onclick="toggleStepDone('${f.key}')" class="p-2.5 rounded-xl border ${checked ? 'bg-ficsit-emerald/10 border-ficsit-emerald/50' : 'bg-ficsit-bg border-ficsit-border hover:border-ficsit-orange'} flex items-start justify-between gap-2.5 cursor-pointer transition">
              <div class="flex items-start gap-2.5">
                <input type="checkbox" ${checked ? 'checked' : ''} class="mt-0.5 w-4 h-4 accent-ficsit-emerald cursor-pointer" onclick="event.stopPropagation(); toggleStepDone('${f.key}')">
                <div>
                  <div class="text-xs font-extrabold ${checked ? 'line-through text-slate-400' : 'text-white'}">${titleLine}</div>
                  <div class="text-[11px] text-slate-400">${subLine}</div>
                </div>
              </div>
              <div class="text-right shrink-0">
                <span class="font-mono text-[11px] font-bold text-ficsit-amber block">${badgeRight}</span>
                <span class="text-[10px] font-bold ${f.source === 'AUTO' ? 'text-ficsit-cyan' : 'text-ficsit-purple'}">
                  ${f.source === 'AUTO' ? 'Oto-Pilot' : (state.lang === 'tr' ? 'Hazır Şablon' : 'Template')}
                </span>
              </div>
            </div>
          `;
        }).join("");

    const rawHtml = raws.length === 0
      ? `<span class="text-xs text-slate-500">${t.regNoRaw}</span>`
      : raws.map(([rk, rv]) => {
          const ext = RAW_EXTRACTORS[rk] || { machine: "Miner Mk.3", rate: 480 };
          const mCount = Math.ceil((rv / ext.rate) - 0.0001);
          return `
            <span class="inline-flex items-center gap-1.5 bg-ficsit-bg border border-ficsit-border rounded-lg px-2.5 py-1 text-[11px]">
              <strong class="text-ficsit-cyan">${rv.toFixed(1)}${t.unitPerMin} ${fmtItem(rk)}</strong>
              <span class="text-slate-400">(${mCount}x ${fmtMachine(ext.machine)})</span>
            </span>
          `;
        }).join(" ");

    const transferLines = [
      ...outbound.map(tr => {
        const vehicle = tr.rate > 250 ? (state.lang === "tr" ? "🚂 Tren" : "🚂 Train") : (state.lang === "tr" ? "🚁 Drone" : "🚁 Drone");
        return `
          <div class="flex items-center justify-between text-[11px] bg-ficsit-bg border border-ficsit-purple/40 rounded-lg px-2.5 py-1.5">
            <span class="text-ficsit-purple font-bold">${vehicle} → ${fmtBiome(tr.to)}</span>
            <span class="font-mono text-white font-bold">${tr.rate.toFixed(2)}${t.unitPerMin} ${fmtItem(tr.item)}</span>
          </div>
        `;
      }),
      ...inbound.map(tr => {
        const vehicle = tr.rate > 250 ? (state.lang === "tr" ? "🚂 Tren" : "🚂 Train") : (state.lang === "tr" ? "🚁 Drone" : "🚁 Drone");
        return `
          <div class="flex items-center justify-between text-[11px] bg-ficsit-bg border border-ficsit-cyan/30 rounded-lg px-2.5 py-1.5">
            <span class="text-ficsit-cyan font-bold">⬅ ${vehicle} (${fmtBiome(tr.from)})</span>
            <span class="font-mono text-slate-200 font-bold">${tr.rate.toFixed(2)}${t.unitPerMin} ${fmtItem(tr.item)}</span>
          </div>
        `;
      })
    ];

    const transferHtml = transferLines.length === 0
      ? `<span class="text-xs text-slate-500">${t.regNoTransfer}</span>`
      : transferLines.join("");

    const badge = state.lang === "tr" ? biome.badgeTr : biome.badgeEn;
    const why = state.lang === "tr" ? biome.whyTr : biome.whyEn;

    return `
      <div class="bg-ficsit-card border-t-4 ${biome.color} border-x border-b border-ficsit-border rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-extrabold text-white">📍 ${fmtBiome(biome.id)}</h3>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-ficsit-elevated text-slate-200 border border-ficsit-border">${badge}</span>
          </div>

          <div class="bg-ficsit-bg/90 border border-ficsit-border rounded-xl p-2.5 text-xs text-slate-300">
            <strong class="text-ficsit-emerald">💡 ${state.lang === "tr" ? "Neden En Mantıklı Konum:" : "Why Optimal Location:"}</strong> ${why}
          </div>

          <div>
            <div class="text-[11px] font-extrabold text-ficsit-amber uppercase tracking-wider mb-1.5">
              ${t.regStep1} (${facs.length})
            </div>
            <div class="space-y-1.5 max-h-60 overflow-y-auto pr-1">${facHtml}</div>
          </div>

          <div>
            <div class="text-[11px] font-extrabold text-ficsit-cyan uppercase tracking-wider mb-1.5">
              ${t.regStep2}
            </div>
            <div class="flex flex-wrap gap-1.5">${rawHtml}</div>
          </div>
        </div>

        <div class="pt-3 border-t border-ficsit-border">
          <div class="text-[11px] font-extrabold text-ficsit-purple uppercase tracking-wider mb-1.5">
            ${t.regStep3}
          </div>
          <div class="space-y-1.5">${transferHtml}</div>
        </div>
      </div>
    `;
  }).join("");

  const pct = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);
  document.getElementById("ui-reg-progress-val").textContent = `${doneSteps} / ${totalSteps} (%${pct})`;
  document.getElementById("ui-reg-progress-bar").style.width = `${pct}%`;
}

