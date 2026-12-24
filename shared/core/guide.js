// Kurulum rehberi: modülleri A, B, C... harflendirir, harita yönünü söyler ("sağ üst"), her bağlantı için "A'dan B'ye şunu şununla taşı" cümlesi üretir.
// Yön: ızgara hücresinden (X0-X6, Y0-Y5; Y büyüdükçe kuzey/üst). Taşıma önerisi logistics.recommend'den; araç sonuçları tahmindir.
(function (g) {
  const D = g.SFData || require('../data/gamedata.js');
  const MODE = { bant: 'bant', boru: 'boru hattı', truck: 'kamyon', train: 'tren', drone: 'drone' };
  const GX = 7, GY = 6; // shortcut: harita ızgarası sabit (wiki ızgarası X0-X6, Y0-Y5)
  const third = (v, n, lo, mid, hi) => { const f = (v + 0.5) / n; return f < 0.37 ? lo : f > 0.63 ? hi : mid; };
  function direction(cell) {
    const m = /^X(\d+)Y(\d+)$/.exec(cell || ''); if (!m) return 'bilinmiyor';
    const h = third(+m[1], GX, 'sol', 'orta', 'sağ'), v = third(+m[2], GY, 'alt', 'orta', 'üst');
    return h === 'orta' && v === 'orta' ? 'harita ortası' : [h, v].filter(x => x !== 'orta').join(' ');
  }
  // Kilit açılışı: tarif/bina için en düşük Milestone Tier (Tutorial/Custom = 0). Tier'ı olmayanlar (MAM, Hard Drive alternatifi) ayrı etiketlenir.
  const UNL = {}; D.schematics.forEach(sc => sc.rec.forEach(r => {
    const t = sc.tier != null && /^(Milestone|Custom)$/.test(sc.t) ? sc.tier : (sc.t === 'Tutorial' || sc.t === 'Custom') ? 0 : null, o = UNL[r] || (UNL[r] = { tier: null, kind: null });
    if (t != null) { if (o.tier == null || t < o.tier) { o.tier = t; o.sch = sc.id; o.schN = sc.n; } } else if (!o.kind) { o.kindSch = sc.id; o.kind = sc.t === 'MAM' ? 'MAM' : sc.t === 'HardDrive' || sc.t === 'Alternate' ? 'Hard Drive/alternatif' : sc.t; };
  }));
  D.schematics.forEach(sc => { if (sc.t === 'MAM') sc.rec.forEach(r => { const o = UNL[r], x = o.sch && D.schematics.find(y => y.id === o.sch); if (x && x.t === 'Custom' && o.tier > 0) Object.assign(o, { tier: null, kind: 'MAM', kindSch: sc.id }); }); }); // MAM'da araştırılmadıysa sonraki bir Milestone kendiliğinden verir (Caterium Ingot): asıl yol MAM'dır
  const BR = { Build_SmelterMk1_C: 'Recipe_SmelterBasicMk1_C', Build_FoundryMk1_C: 'Recipe_SmelterMk1_C' }; // oyun dosyasında bu ikisinin yapım tarifi adı kaymış; öbür binaların hepsi kurala uyar (ham dosyayla denetlendi)
  const unlockOf = id => UNL[id] || { tier: null, kind: 'bilinmiyor' }, bRec = b => BR[b] || 'Recipe_' + b.replace(/^Build_/, '');
  // Tarifin en erken Tier'ı, oyun dosyasındaki açılış kurallarının kapanışı (oyunda ölçülmedi): Milestone ve Tier'lı Custom kendi Tier'ı, Tutorial 0; MAM en az 1 (MAM'ı Tier 1 açar) ve araştırmanın istediği eşyalar yapılabilir olmalı;
  // Hard Drive alternatifi en az 1 ve önkoşul araştırmaları bitmiş olmalı. Eşya, bir tarifi, o tarifin makinesi ve bütün girdileri açıkken yapılabilir; hiçbir tarifin vermediği eşya (ham madde, Hard Drive, canlı artığı) toplanır.
  let OPEN = null; const recipeTier = id => { if (OPEN) return OPEN[id]; OPEN = {}; const st = {}, it = {}, RAWS = ((g.SFCore && g.SFCore.planner) || require('./planner.js')).RAW, made = new Set(D.recipes.flatMap(r => r.o.map(o => o[0]))), alt = new Set(D.recipes.filter(r => r.alt).map(r => r.id)), at = (o, k) => (k in o ? o[k] : 99), has = i => (RAWS[i] || !made.has(i) ? 0 : at(it, i));
    for (let ch = true; ch;) { ch = false; const put = (o, k, v) => { if (v < at(o, k)) { o[k] = v; ch = true; } };
      D.schematics.forEach(s => { const d = Math.max(s.rec.some(r => alt.has(r)) ? 1 : 0, ...s.dep.map(x => at(st, x))), v = s.t === 'Milestone' || s.t === 'Custom' ? Math.max(d, s.tier || 0) : s.t === 'Tutorial' ? 0 : s.t === 'MAM' ? Math.max(1, d, ...s.cost.map(c => has(c[0]))) : s.t === 'Alternate' ? d : 99; put(st, s.id, v); s.rec.forEach(r => put(OPEN, r, v)); });
      D.recipes.forEach(r => { const v = Math.max(at(OPEN, r.id), at(OPEN, bRec(r.m)), ...r.i.map(([i]) => has(i))); r.o.forEach(([i]) => put(it, i, v)); }); }
    return OPEN[id]; };
  // Hard Drive alternatifinin en erken açılışı (türetilir, oyunda doğrulanmadı): önkoşul araştırmaları bitmiş, tarifin makinesi ve her girdisinin standart tarifi açılmış olmalı
  // (wiki: Electric Motor "Hard Drive taraması, Tier 8 Nuclear Power sonrası"; Rigor Motor "MAM Quartz + Tier 4" ile uyuşuyor). Dönüş {tier, mam, ok}; ok=false: hiçbir yerde açılmıyor.
  // Tarifin en erken yolu: Milestone (Tier), Docs'ta 'Custom' ama Tier'lı (Schematic_7-1-1 gibi Tier milestone'u), Tutorial/Custom (0) ya da MAM araştırması (MAM Tier 1'den erişilir, ayrıca işaretlenir).
  // Hard Drive alternatifleri hariç. Tier daha düşükse o yol seçilir (eşitse MAM olmayan).
  const route = {}; D.schematics.forEach(sc => { if (sc.t === 'Alternate' || sc.t === 'HardDrive') return;
    const x = sc.t === 'MAM' ? { tier: 1, mam: true } : sc.tier != null && (sc.t === 'Milestone' || sc.t === 'Custom') ? { tier: sc.tier, mam: false } : sc.t === 'Tutorial' || sc.t === 'Custom' ? { tier: 0, mam: false } : null; if (!x) return;
    sc.rec.forEach(r => { const o = route[r]; if (!o || x.tier < o.tier || (x.tier === o.tier && o.mam && !x.mam)) route[r] = x; }); });
  const stdRoute = {}; D.recipes.forEach(r => { if (r.alt || !route[r.id]) return; r.o.forEach(([i]) => { const o = stdRoute[i], x = route[r.id]; if (!o || x.tier < o.tier || (x.tier === o.tier && o.mam && !x.mam)) stdRoute[i] = x; }); });
  const ALT = {}, altTier = id => {
    if (ALT[id]) return ALT[id];
    const r = D.recipes.find(x => x.id === id); if (!r) return (ALT[id] = { tier: null, mam: false, ok: false });
    const RAWS = ((g.SFCore && g.SFCore.planner) || require('./planner.js')).RAW, mr = route[bRec(r.m)], own = recipeTier(id), ok = own < 99; let tier = ok ? own : 0, mam = false;
    r.i.forEach(([i]) => { const x = !RAWS[i] && stdRoute[i]; if (x) { tier = Math.max(tier, x.tier); mam = mam || x.mam; } });
    // tier = Hard Drive taramasının görünme eşiği (önkoşul araştırmaları ve girdilerin açılışı; wiki kuralıyla uyuşuyor), buildTier = makine de açık olunca gerçekten kurulabilir
    return (ALT[id] = { tier, mam, ok, buildTier: Math.max(tier, mr ? mr.tier : 0) });
  };
  // Binanın kurulabildiği en erken Tier: yapım malzemelerinin standart tarifleri açık olmalı (MAM araştırması gereken bina için; türetilir, oyunda doğrulanmadı).
  const buildTier = id => Math.max(0, ...D.machines[id].cost.map(([i]) => (stdRoute[i] || { tier: 0 }).tier));
  // Ham maddenin ilk kullanıldığı standart tarifin Tier'ı (fabrika sırası için)
  const rawTierMemo = {}, rawTier = item => { if (rawTierMemo[item] != null) return rawTierMemo[item]; let t = 99; D.recipes.forEach(r => { if (r.alt || !route[r.id] || !r.i.some(([i]) => i === item)) return; t = Math.min(t, route[r.id].tier); }); return (rawTierMemo[item] = t); };
  const nameOf = i => (D.items[i] ? D.items[i].n : i);

  // Enerji takvimi: Tier Tier eklenen yük (kümülatif MW) ve o Tier'da açık santrallerden öneri: Fuel, yoksa Kömür (%100 hızda), yoksa Biomass; Nükleer yalnız plan nükleer yakıt üretiyorsa.
  // Yakıt santrali, plan Rocket Fuel üretiyorsa ve o Tier'da üretilebiliyorsa onu yakar; öncesinde düz Yakıt.
  const GENS = ['Build_GeneratorBiomass_Automated_C', 'Build_GeneratorCoal_C', 'Build_GeneratorFuel_C', 'Build_GeneratorNuclear_C'];
  function powerTimeline(res, info, nm, reserve, gclk) {
    const k = 1 + (reserve || 0), gc = Math.min(2.5, Math.max(1, gclk || 1)), gsh = Math.ceil((gc - 1) / 0.5 - 1e-9); // santral hızı: Power Shard'lı jeneratör, güç ve yakıt hızla doğrusal
    const byTier = {}; res.modules.forEach(m => info[m.id].stages.forEach(st => { byTier[st.tier] = (byTier[st.tier] || 0) + (st.mw || 0); }));
    const fuelHome = {}; res.modules.forEach(m => (m.extractors || []).forEach(e => { fuelHome[e.item] = fuelHome[e.item] || m.id; }));
    const makes = i => res.modules.some(m => (m.rows || []).some(r => r.outputs.some(o => o.item === i))), rocket = makes('Desc_RocketFuel_C') ? altTier('Recipe_RocketFuel_C').buildTier : Infinity, nuke = makes('Desc_NuclearFuelRod_C');
    let cum = 0; const rows = [];
    Object.keys(byTier).map(Number).sort((a, b) => a - b).forEach(tier => {
      cum += byTier[tier];
      const avail = GENS.filter(id => D.machines[id] && D.machines[id].gen && unlockOf(bRec(id)).tier != null && unlockOf(bRec(id)).tier <= tier);
      const pick = nuke && avail.includes('Build_GeneratorNuclear_C') ? 'Build_GeneratorNuclear_C' : ['Build_GeneratorFuel_C', 'Build_GeneratorCoal_C', 'Build_GeneratorBiomass_Automated_C'].find(id => avail.includes(id));
      const opt = id => { const m = D.machines[id], f = D.genFuel.find(x => x.gen === id && (id !== 'Build_GeneratorFuel_C' || tier < rocket || x.fuel === 'Desc_RocketFuel_C')), n = Math.ceil(cum * k / (m.gen.mw * gc) - 1e-9); return { id, name: m.n, count: n, mwEach: m.gen.mw * gc, clock: gc, shards: n * gsh, fuel: f ? nm(f.fuel) : '', fuelPerMin: f ? n * f.perMin * gc : 0, water: f && f.water ? n * f.water * gc : 0, home: f ? fuelHome[f.fuel] || null : null }; };
      rows.push({ tier, addMW: byTier[tier], cumMW: cum, needMW: cum * k, pick: pick ? opt(pick) : null, options: avail.map(opt) });
    });
    return rows;
  }
  function build(res, nm, unlockedList, playerTier, reserve, genClock) {
    const unlocked = unlockedList ? new Set(unlockedList) : null; // save'den açık şematikler (varsa)
    nm = nm || nameOf;
    const mods = res.modules, letters = {};
    // gereken en yüksek Tier ve aşamalar: satırlar tarif ve makinenin açıldığı Tier'a göre
    const info = {}; mods.forEach(m => {
      const stages = {}, stIds = {}, special = new Set(), stMW = {}, stMiles = {}; let need = 0;
      const add = (label, ids, mw, key) => { const u = ids.map(unlockOf), top = u.filter(x => x.tier != null).sort((a, b) => b.tier - a.tier)[0], open = top ? (top.tier === 0 ? true : unlocked ? unlocked.has(top.sch) : playerTier != null ? top.tier <= playerTier : null) : null; if (top && top.tier > 0) (stMiles[top.tier] = stMiles[top.tier] || {})[top.sch] = { id: top.sch, n: top.schN, tier: top.tier, open }; if (top && top.tier > 0) label += ' [' + top.schN + (open == null ? '' : open ? ' ✓ açık' : ' ✗ kapalı') + ']'; num = u.filter(x => x.tier != null).map(x => x.tier), t = num.length ? Math.max(...num) : 0; u.filter(x => x.tier == null).forEach(x => special.add(x.kind)); const sp = u.find(x => x.tier == null && x.kindSch); if (sp) label += ' ⚠ ' + sp.kind + (unlocked ? (unlocked.has(sp.kindSch) ? ' ✓ açık' : ' ✗ kapalı') + ' (kapalıysa standart tarif)' : ' gerekir (yoksa standart tarif)'); (stages[t] = stages[t] || []).push(label); (stIds[t] = stIds[t] || []).push(key); stMW[t] = (stMW[t] || 0) + (mw || 0); need = Math.max(need, t); };
      m.rows.forEach(r => add(r.name + ' (' + r.machineName + ')', [r.id, bRec(r.machine)], r.powerMW, 'r:' + r.id));
      (m.extractors || []).forEach(e => add(e.name + ' (' + e.extractorName + ')', [bRec(e.extractor)], e.powerMW, 'raw:' + e.item));
      info[m.id] = { start: Object.keys(stages).map(Number).sort((a, b) => a - b)[0] || 0, need, special: [...special], stages: Object.keys(stages).map(Number).sort((a, b) => a - b).map(t => ({ tier: t, items: stages[t], ids: stIds[t], mw: stMW[t], miles: Object.values(stMiles[t] || {}) })) };
    });

    // kurulum sırası (harf): en erken başlanabilen (ilk aşamanın Tier'ı küçük) önce; eşitse tamamlanması daha erken olan, sonra küçük olan; merkez (M) her zaman sonda
    const fac = mods.filter(m => m.id !== 'hub').sort((a, b) => info[a.id].start - info[b.id].start || info[a.id].need - info[b.id].need || a.machines - b.machines); // ilk başlanabilen önce
    fac.forEach((m, i) => { letters[m.id] = String.fromCharCode(65 + i); }); letters.hub = 'M';
    const kind = m => (m.id === 'hub' ? 'Merkez' : m.id.startsWith('mine:') ? 'Maden noktası' : 'Fabrika');
    const label = m => `${kind(m)} ${letters[m.id]}` + (NAMES[m.id] ? `: ${NAMES[m.id]}` : ''); // elle verilen ad harfin yanına eklenir
    // Gereken bant seviyesi henüz açık değilse "kullan" denmez: açılış Tier'ı ve şimdilik açık en iyi bantla kaç hat gerektiği yazılır.
    const beltOpen = id => { const u = unlockOf(bRec(id)); return u.tier == null ? false : u.tier === 0 ? true : unlocked ? unlocked.has(u.sch) : u.tier <= (playerTier || 0); };
    const beltNote = (id, rate) => {
      if (beltOpen(id)) return '';
      const u = unlockOf(bRec(id)), have = Object.keys(D.machines).filter(k => D.machines[k].kind === 'belt' && beltOpen(k)).sort((a, b) => D.machines[b].perMin - D.machines[a].perMin)[0];
      return ` ${D.machines[id].n} henüz açık değil (Tier ${u.tier}, ${u.schN}); açılana dek ${have ? D.machines[have].n + ' ile ' + Math.ceil(rate / D.machines[have].perMin - 1e-9) + ' hat' : 'bant yok'}.`;
    };
    const sentence = l => {
      const t = l.transport, o = (t.options || []).find(x => x.mode === t.pick) || {}, km = l.distanceM != null ? Math.round(l.distanceM / 100) / 10 : null;
      const cnt = o.count > 1 ? ` (${o.count} ${t.pick === 'bant' ? 'hat' : 'adet'})` : '';
      const bn = t.pick === 'bant' && o.belt ? beltNote(o.belt, l.rate) : '';
      return { from: l.from, to: l.to, item: l.item, rate: l.rate, km, mode: t.pick, status: t.status, text: `${nm(l.item)} ${Math.round(l.rate * 10) / 10}/dk: ${MODE[t.pick] || t.pick}${cnt} ile${km != null ? ', ' + km + ' km' : ''}. ${t.why || ''}${bn}`.trim() };
    };
    const out = mods.map(m => {
      const p = m.placement || {}, cell = p.cell, ins = res.links.filter(l => l.to === m.id).map(sentence), outs = res.links.filter(l => l.from === m.id).map(sentence);
      const raws = (m.extractors || []).map(e => nm(e.item));
      const inf = info[m.id];
      return { start: inf.start, need: inf.need, special: inf.special, stages: inf.stages, id: m.id, letter: letters[m.id], kind: kind(m), label: label(m), cell, direction: direction(cell), biomes: p.biomes || [], raws, machines: m.machines, powerMW: m.powerMW, why: p.why || '', ins, outs, rows: m.rows.length,
        where: `harita üzerinde ${direction(cell)} (${cell || '?'}${p.biomes && p.biomes.length ? ', ' + p.biomes.join('/') : ''})` };
    });
    out.forEach(o => { o.outs.forEach(s => { s.toLabel = label(mods.find(m => m.id === s.to) || { id: s.to }); }); o.ins.forEach(s => { s.fromLabel = label(mods.find(m => m.id === s.from) || { id: s.from }); }); });
    out.sort((a, b) => (a.id === 'hub') - (b.id === 'hub') || a.letter.localeCompare(b.letter));
    // Kurulum programı: Tier Tier adımlar. Her adımda önce açılması gereken Milestone'lar (maliyetiyle), sonra o an kurulabilecek yapılar ve eklenen MW.
    // Açık/kapalı: save'den açık şematikler varsa onlara, yoksa oyuncunun söylediği Tier'a (playerTier) göre. İkisi de yoksa hepsi kapalı sayılır.
    const SCH = Object.fromEntries(D.schematics.map(x => [x.id, x]));
    const prog = {}; mods.forEach(m => info[m.id].stages.forEach(st => {
      const p = prog[st.tier] || (prog[st.tier] = { tier: st.tier, miles: {}, builds: [], mw: 0 });
      st.miles.forEach(x => { p.miles[x.id] = x; }); p.builds.push({ module: letters[m.id] ? label(m) : m.id, id: m.id, items: st.items, ids: st.ids, mw: st.mw || 0 }); p.mw += st.mw || 0;
    }));
    const program = Object.keys(prog).map(Number).sort((a, b) => a - b).map(t => {
      const p = prog[t], miles = Object.values(p.miles).map(x => ({ ...x, cost: ((SCH[x.id] || {}).cost || []).map(([i, a]) => ({ item: i, name: nm(i), amount: a })) })), toUnlock = miles.filter(x => x.open !== true);
      return { tier: t, milestones: miles, toUnlock, ready: toUnlock.length === 0, builds: p.builds.sort((a, b) => a.module.localeCompare(b.module)), mw: p.mw };
    });
    const pt = powerTimeline(res, info, nm, reserve, genClock), lab = id => (letters[id] ? label(mods.find(m => m.id === id)) : null);
    pt.forEach(r => { if (r.pick && r.pick.home) r.pick.homeLabel = lab(r.pick.home); });
    pt.forEach(r => { const st = program.find(x => x.tier === r.tier); if (st) st.power = r; });
    return { letters, modules: out, power: pt, program };
  }
  let NAMES = {}; const setNames = o => { NAMES = o || {}; };
  // Kurulum listesi (bir fabrika/maden noktası): yer (oyun dünyası, metre; hücre), madenciler (düğüm başına koordinat, Mk, saat), makineler (adet, saat %, Somersloop), bağlantılar.
  // Koordinatlar haritadan ölçülür (cm/100); oyunun kendi koordinat göstergesiyle birebir doğrulanmadı, "estimated".
  const pct = x => String(Math.ceil(x * 1e6 - 1e-3) / 1e4).replace('.', ','), mt = v => Math.round(v / 100); // hız 4 ondalığa (oyunun kabul ettiği en ince ayar) yukarı yuvarlanır: girilen hız ihtiyacın altında kalmaz, komşu hattın malını da yemez
  // Oyunda girilecek makine hızı: n makine, full tanesi tam hızda (c), varsa sonuncusu last × c
  const clockText = (n, full, last, c) => { const at = x => '%' + pct(Math.max(0.01, x)); return n <= 1 ? at((full ? 1 : last) * c) : full >= n ? at(c) : `${full} × ${at(c)} + 1 × ${at(last * c)}`; }; // oyunda en az hız %1; son makinenin fazlası taşan yola gider
  function installList(m, g, nm) {
    nm = nm || (x => x); const pl = m.placement, lines = [];
    (m.extractors || []).forEach(e => { if (e.item === 'Desc_Water_C') return; (e.nodeList || []).forEach(n => lines.push({ kind: 'madenci', text: `${e.extractorName} × 1 · ${nm(e.item)} · düğüm x ${mt(n.x)} m, y ${mt(n.y)} m, z ${mt(n.z)} m (${n.purity}) · saat %${pct(n.clock)}` })); if (!(e.nodeList || []).length) lines.push({ kind: 'madenci', text: `${e.extractorName} × ${e.stack ? e.stack.machines : '?'} · ${nm(e.item)} (düğüm konumu yok)` }); });
    m.rows.forEach(r => { const s = r.stack, c = r.clock || 1, sl = r.sloops ? ` · Somersloop ${r.sloops}/makine, ${r.sloopN} makinede (toplam ${r.sloops * r.sloopN})` : '';
      lines.push({ kind: 'makine', text: `${r.machineName} × ${s.machines} · ${r.name} · saat ${clockText(s.machines, s.full, s.clockLast, c)}${sl}${r.shards ? ` · Power Shard ${r.shards}/makine` : ''}` }); });
    const conn = (a, dirIn) => a.map(s => `${nm(s.item)} ${Math.round(s.rate * 10) / 10}/dk ${dirIn ? '← ' + s.fromLabel : '→ ' + s.toLabel}: ${s.mode}${s.km != null ? ', ' + s.km + ' km' : ''}`);
    return { pos: pl ? { x: mt(pl.x), y: mt(pl.y), cell: pl.cell } : null, lines, ins: conn(g.ins || [], true), outs: conn(g.outs || [], false) };
  }
  const api = { setNames, pct, clockText, installList, build, direction, unlockOf, bRec, recipeTier, altTier, buildTier, rawTier };
  g.SFCore = g.SFCore || {}; g.SFCore.guide = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
