// Fabrika zinciri: coğrafyadan bağımsız, Tier sırasıyla. Her fabrika bir ham madde ailesidir (demir, bakır, kireçtaşı, kömür, petrol...).
// Kural: bir tarif, girdilerinin ulaştığı en geç ailenin fabrikasına konur; böylece her fabrika yalnız ÖNCEKİ fabrikalardan girdi alır (döngü yok).
// Merkez yok: her fabrika ürününü Depot'a yükler ya da sonraki fabrikaya yollar.
// shortcut: aile sırası ham maddenin ilk kullanıldığı standart tarifin Tier'ından (oyunda doğrulanmadı); konum/mesafe hesaba katılmaz.
(function (g) {
  const C = g.SFCore || {}, D = g.SFData || require('../data/gamedata.js'), G = C.guide || require('./guide.js'), LG = C.logistics || require('./logistics.js'), W = C.world || require('./world.js'), FP = (g.SFFootprint || require('../data/footprint.js')).size;
  const SINK = { mw: 30, itemsPerMin: 1200 }; // AWESOME Sink (manual; overflow.js ile aynı)
  const WATER = 'Desc_Water_C', EPS = 1e-6, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const MINERS = ['Build_MinerMk1_C', 'Build_MinerMk2_C', 'Build_MinerMk3_C'];

  // Tek kat alan: makine tabanı + boyuna AISLE_M koridor. shortcut: koridor 16 m (2 temel: bant, ayırıcı, yürüme) varsayım; gerçek yerleşim çizilmez.
  const AISLE_M = 16;
  function areaOf(list) { let net = 0, gross = 0; const missing = []; list.forEach(([id, n]) => { const d = FP[id]; if (!d) { if (n > 0) missing.push(id); return; } net += n * d[0] * d[1]; gross += n * d[0] * (d[1] + AISLE_M); }); return { netM2: net, grossM2: gross, sideM: Math.sqrt(gross), aisleM: AISLE_M, missing }; }

  let plKey = '', plVal = null;
  function build(plan, o) {
    o = o || {}; const nm = o.nm || (i => (D.items[i] ? D.items[i].n : i)), depotSet = new Set(o.depotItems || ((plan.opts && plan.opts.targets) || []).map(t => t.item));
    const rows = plan.rows, raws = plan.raw.filter(e => e.item !== WATER), isRaw = new Set(raws.map(e => e.item));
    const order = raws.map(e => e.item).sort((a, b) => G.rawTier(a) - G.rawTier(b) || a.localeCompare(b)), idx = Object.fromEntries(order.map((r, i) => [r, i]));
    const prodOf = {}; rows.forEach(r => r.outputs.forEach(x => { (prodOf[x.item] = prodOf[x.item] || []).push([r, x.rate]); }));
    // her satırın dolaylı ham madde ataları (en sabit noktaya kadar)
    const anc = {}; rows.forEach(r => { anc[r.id] = new Set(r.inputs.filter(i => isRaw.has(i.item)).map(i => idx[i.item])); });
    for (let ch = true, n = 0; ch && n < 50; n++) { ch = false; rows.forEach(r => r.inputs.forEach(i => i.item !== WATER && (prodOf[i.item] || []).forEach(([p]) => anc[p.id].forEach(a => { if (!anc[r.id].has(a)) { anc[r.id].add(a); ch = true; } })))); }
    const base = r => (anc[r.id].size ? Math.max(...anc[r.id]) : 0), usedBy = {}; // usedBy: eşya -> onu tüketen satırlar
    rows.forEach(c => c.inputs.forEach(i => { (usedBy[i.item] = usedBy[i.item] || []).push(c); }));
    // Hacim artıran tarif (çıktı hızı > girdi hızı: Vida, Tel) tüketicinin fabrikasına konur; fabrikalar arası daha sıkı girdi taşınır.
    const vol = r => sum(r.outputs.filter(x => x.item !== WATER), x => x.rate) > sum(r.inputs.filter(i => i.item !== WATER), i => i.rate) * (1 + EPS), memo = {};
    const lvl = (r, seen) => { if (memo[r.id] != null) return memo[r.id]; seen = seen || new Set(); seen.add(r.id); let L = base(r);
      if (vol(r)) { const cs = r.outputs.flatMap(x => usedBy[x.item] || []).filter(c => c !== r && !seen.has(c.id)); if (cs.length) L = Math.max(L, Math.min(...cs.map(c => lvl(c, seen)))); } seen.delete(r.id); return (memo[r.id] = L); };
    let facs = order.map((item, i) => ({ lv: [i], raws: [item], rows: rows.filter(r => lvl(r) === i) }));
    if (!facs.length) facs = [{ lv: [0], raws: [], rows: rows.slice() }]; else facs[0].rows.push(...rows.filter(r => !order.length));
    // Merkez + uydu (o.hub): sıvı/gaz hammaddeden (ham petrol, azot) türeyen ve başka girdi gerektirmeyen tarifler o hammaddenin YANINDA işlenir (akışkan taşımak zor); geri kalan her şey tek merkez fabrikada toplanır. Yer = düğümlerin ağırlık merkezi çevresindeki en düz alan (aşağıda, world.flatSpot); haritada elle düzeltilebilir.
    const fluidRaw = r => D.items[r] && (D.items[r].f === 'Liquid' || D.items[r].f === 'Gas');
    if (o.hub && order.some(r => !fluidRaw(r)) && order.some(fluidRaw)) {
      const sat = {}; rows.forEach(r => { const a = [...anc[r.id]].map(i => order[i]); if (a.length && a.every(fluidRaw)) { const h = a.reduce((m, x) => idx[x] > idx[m] ? x : m); (sat[h] = sat[h] || []).push(r); } });
      // Kendi uydusu olmayan akışkan hammadde (azot): onu doğrudan tüketen tarifler kuyunun yanına gider, ama yalnız bu, merkezle kuyu arasındaki hat sayısını azaltıyorsa (gidip gelen malzeme + yine de merkeze giden gaz < gazın tamamını taşıyan boru). Başka akışkan da gerektiren tarif (su hariç) merkezde kalır.
      const rawRate = h => (plan.raw.find(e => e.item === h) || { rate: 0 }).rate, lanesAt = (h, l) => { const net = {}; l.forEach(r => { r.inputs.forEach(i => { if (i.item !== WATER) net[i.item] = (net[i.item] || 0) - i.rate; }); r.outputs.forEach(x => { if (x.item !== WATER) net[x.item] = (net[x.item] || 0) + x.rate; }); }); net[h] = (net[h] || 0) + rawRate(h); return sum(Object.entries(net).filter(([, v]) => Math.abs(v) > EPS), ([i, v]) => LG.linesFor(fluidRaw(i), Math.abs(v))); }; // tarifler kuyunun yanında olsa araya döşenecek hat
      const fluid = i => i !== WATER && fluidRaw(i), taken = new Set(Object.values(sat).flat());
      order.filter(r => fluidRaw(r) && !sat[r]).forEach(h => { const l = rows.filter(r => !taken.has(r) && r.inputs.some(i => i.item === h) && !r.inputs.some(i => i.item !== h && fluid(i.item)) && !r.outputs.some(x => fluid(x.item))); if (l.length && lanesAt(h, l) < LG.linesFor(true, rawRate(h))) { sat[h] = l; l.forEach(r => taken.add(r)); } });
      // Uyduda suyu yalnız katıdan katı yapan tarifler istiyorsa (ör. reçineden kumaş) onlar merkeze geçer: uyduya su getirmek gerekmez, katı girdi öbür yüklerle taşınır.
      Object.keys(sat).forEach(h => { const wet = sat[h].filter(r => r.inputs.some(i => i.item === WATER)), dry = sat[h].filter(r => !wet.includes(r)), used = new Set(dry.flatMap(r => r.inputs.map(i => i.item))), solid = x => D.items[x.item].f === 'Solid';
        if (dry.length && wet.every(r => r.inputs.every(i => i.item === WATER || solid(i)) && r.outputs.every(x => solid(x) && !used.has(x.item)))) sat[h] = dry; });
      // En fazla fabrika (merkez hariç): sınırı aşan en küçük uydular merkeze katılır.
      const satW = r => sum(sat[r], x => x.stack.machines), cap = o.oneSite ? 0 : o.maxFactories > 0 ? o.maxFactories : 8; Object.keys(sat).sort((a, b) => satW(b) - satW(a)).slice(cap).forEach(r => { delete sat[r]; });
      const sats = order.filter(r => fluidRaw(r) && sat[r]), satSet = new Set(sats), satRows = new Set(sats.flatMap(r => sat[r]));
      facs = [{ lv: order.filter(r => !satSet.has(r)).map(r => idx[r]), raws: order.filter(r => !satSet.has(r)), rows: rows.filter(r => !satRows.has(r)), title: o.hubTitle || 'Merkez fabrikası' }, ...sats.map(r => ({ lv: [idx[r]], raws: [r], rows: sat[r] }))];
    }
    const wt = f => sum(f.rows, r => r.stack.machines) + sum(f.raws, i => (plan.raw.find(e => e.item === i) || { stack: { machines: 0 } }).stack.machines);
    const merge = i => { const a = facs[i], b = facs[i + 1]; facs.splice(i, 2, { lv: a.lv.concat(b.lv), raws: a.raws.concat(b.raws), rows: a.rows.concat(b.rows) }); };
    const maxF = o.maxFactories > 0 ? o.maxFactories : 8, minM = o.minMachines == null ? 8 : o.minMachines;
    for (;;) {
      if (facs.length < 2 || o.hub) break;
      const small = facs.map((f, i) => [wt(f), i]).filter(([w]) => w < minM).sort((a, b) => a[0] - b[0])[0];
      if (facs.length > maxF) { let bi = 0, bw = Infinity; for (let i = 0; i < facs.length - 1; i++) { const w = wt(facs[i]) + wt(facs[i + 1]); if (w < bw) { bw = w; bi = i; } } merge(bi); continue; }
      if (small) { const i = small[1], j = i === 0 ? 0 : i === facs.length - 1 ? i - 1 : wt(facs[i - 1]) <= wt(facs[i + 1]) ? i - 1 : i; merge(j); continue; }
      break;
    }
    const letter = i => String.fromCharCode(65 + (o.letter0 || 0) + i), facOfRow = {}, facOfRaw = {};
    facs.forEach((f, i) => { f.i = i; f.letter = letter(i); f.rows.forEach(r => { facOfRow[r.id] = i; }); f.raws.forEach(r => { facOfRaw[r] = i; }); });
    // akışlar: f -> g, eşya
    const flow = {}, add = (f, t, item, v) => { if (v < EPS) return; const k = f + '|' + t + '|' + item; flow[k] = (flow[k] || 0) + v; };
    rows.forEach(c => c.inputs.forEach(i => {
      if (i.item === WATER) return; const t = facOfRow[c.id];
      if (isRaw.has(i.item)) return add(facOfRaw[i.item], t, i.item, i.rate);
      const ps = prodOf[i.item] || [], tot = sum(ps, p => p[1]) || 1; ps.forEach(([p, q]) => add(facOfRow[p.id], t, i.item, i.rate * q / tot)); // kendi çıkışını yiyen tarif (Encased Uranium Cell'in asidi) de kendi fabrikasına yazılır
    }));
    const prod = facs.map(() => ({})); rows.forEach(r => r.outputs.forEach(x => { if (x.item !== WATER) prod[facOfRow[r.id]][x.item] = (prod[facOfRow[r.id]][x.item] || 0) + x.rate; }));
    raws.forEach(e => { prod[facOfRaw[e.item]][e.item] = (prod[facOfRaw[e.item]][e.item] || 0) + e.rate; });
    const fl = Object.entries(flow).map(([k, v]) => { const [f, t, item] = k.split('|'); return { f: +f, t: +t, item, rate: v }; });
    // su: her fabrika kendi kullanımı kadar çıkarır; santralin suyu santralin durduğu fabrikaya yazılır
    // o.aug: Alien Power Augmenter adedi; yakıtsız çalışır, ilk fabrikaya (merkez) konur
    const gens = (o.fuel ? (o.fuels && o.fuels.length ? o.fuels : [o.fuel]) : []).concat(o.aug > 0 ? { gen: 'Build_AlienPowerBuilding_C', count: o.aug, clock: 1, fuel: null, rate: 0, water: 0 } : []), facOfFuel = f => f == null ? 0 : facOfRaw[f] != null ? facOfRaw[f] : (prodOf[f] || []).length ? facOfRow[prodOf[f][0][0].id] : facs.length - 1, plantWater = i => sum(gens.filter(x => facOfFuel(x.fuel) === i), x => x.water || 0);
    const wUse = facs.map((f, i) => Math.max(0, sum(f.rows, r => sum(r.inputs.filter(x => x.item === WATER), x => x.rate) - sum(r.outputs.filter(x => x.item === WATER), x => x.rate)) + plantWater(i))) /* yan ürün su aynı fabrikada geri kullanılır */, wTot = sum(wUse, x => x), wRaw = plan.raw.find(e => e.item === WATER);
    // Tüm haritada yer seçimi (o.place): fabrika yerleri ve düğümler birlikte (placement.js). Sonuç, girdisi değişmedikçe önbellekten gelir.
    let PL = null; if (o.place && o.hub) {
      const pf = facs.map((f, i) => ({ letter: letter(i), raws: f.raws.map(item => plan.raw.find(e => e.item === item)), water: wRaw && wTot > 0 ? wRaw.rate * wUse[i] / wTot : 0, fixed: (o.posOverride && o.posOverride[letter(i)]) || null,
        sizeM: Math.max(254, Math.ceil(areaOf([...f.rows.map(r => [r.machine, r.stack.machines]), ...gens.filter(x => facOfFuel(x.fuel) === i).map(x => [x.gen, x.count])]).sideM)) }));
      const key = JSON.stringify([pf.map(f => [f.raws.map(e => [e.item, e.extractor, Math.round(e.rate)]), Math.round(f.water), f.fixed, f.sizeM]), fl.map(x => [x.f, x.t, x.item, Math.round(x.rate)]), o.minerClock, o.minerClocks, W.blockKey(), !!o.quick, (o.occupied || []).length, o.areas, LG.belts().length, LG.pipes().length]);
      if (key !== plKey) { plVal = (C.placement || require('./placement.js')).place(pf, fl, o); plKey = key; } PL = plVal; }
    const nodesFor = PL ? PL.nodes : o.nodes || {}, SH = C.shards || require('./shards.js'), MC = C.machine || require('./machine.js'), perSh = SH.per, pm = (plan.opts || {}).powerMult || 1; // pm: oyun modunun güç çarpanı
    const out = facs.map((f, i) => {
      const miners = f.raws.map(item => plan.raw.find(e => e.item === item)).map(e => {
        const base = D.machines[e.extractor] && D.machines[e.extractor].ex ? D.machines[e.extractor].ex.perMin : 0, opts = MINERS.includes(e.extractor) && base ? MINERS.map(id => ({ id, name: D.machines[id].n, count: Math.ceil(e.rate / (e.perExtractor * D.machines[id].ex.perMin / base) - 1e-9) })).reverse() : [];
        // Gerçek düğüm listesi varsa adet, güç ve Power Shard ondan gelir (düğüm başına bir çıkarıcı, kendi saflığı ve saatiyle); yoksa planın saf düğüm varsayımı kalır.
        const where = nodesFor[e.item] || null, md = D.machines[e.extractor] || {}, real = where && where.length && base ? where : null, missing = real ? Math.max(0, e.rate - sum(real, n => W.MULT[n.purity] * base * n.clock)) : 0;
        const wells = real && e.extractor === 'Build_FrackingExtractor_C' ? (C.sites || require('./sites.js')).wellsOf(real) : null; // kuyu başına bir Pressurizer: hız, güç ve Power Shard onda
        return { item: e.item, name: nm(e.item), rate: e.rate, extractor: e.extractorName, extractorId: e.extractor, count: real ? real.length + Math.ceil(missing / e.perExtractor - 1e-6) : e.stack.machines, press: wells ? wells.length : e.extractor === 'Build_FrackingExtractor_C' ? Math.ceil(e.stack.machines / 6) : 0, shards: wells ? sum(wells, w => w.shards) : real ? sum(real, n => perSh(n.clock)) + Math.ceil(missing / e.perExtractor - 1e-6) * perSh(e.clock || 1) : e.extractor === 'Build_FrackingExtractor_C' ? 0 : SH.mach(e.stack, e.clock || 1), perExtractor: e.perExtractor, options: opts, basis: e.basis, powerMW: wells ? pm * sum(wells, w => w.powerMW) : real && md.mw ? pm * sum(real, n => md.mw * Math.pow(n.clock, md.exp || 1.321929)) + (e.rate ? e.powerMW * missing / e.rate : 0) : e.powerMW, where }; // where: gerçek düğümler [{x,y,z,purity,clock}] (sites.layout nodeList)
      });
      if (wRaw && wUse[i] > EPS && wTot > 0) { const u = wRaw.rate * wUse[i] / wTot, wm = D.machines[wRaw.extractor], ck = wRaw.clock || 1, ev = MC.stackEven(u * ck / wRaw.perExtractor, ck, wm.mw * pm, wm.exp); /* her fabrikanın çıkarıcıları kendi aralarında aynı hızda */ miners.push({ item: WATER, name: nm(WATER), rate: u, extractor: wRaw.extractorName, extractorId: wRaw.extractor, count: ev.stack.machines, shards: SH.mach(ev.stack, ev.each), perExtractor: wRaw.perExtractor, options: [], basis: wRaw.basis, powerMW: ev.powerMW }); }
      // Elle toplanan girdi (o.hand; plana stoktan girer): makinesi olmayan, 0 adetlik bir sandık. Böylece onu yiyen hatta ve şemada kaynağı görünür.
      (o.hand || []).forEach(it => { const rate = sum(f.rows, r => sum(r.inputs.filter(x => x.item === it), x => x.rate)); if (rate > EPS) miners.push({ item: it, name: nm(it), rate, hand: true, extractor: 'Elle toplanır', extractorId: null, count: 0, press: 0, shards: 0, perExtractor: 0, options: [], basis: '', powerMW: 0, where: null }); });
      // adım sırası: aynı fabrikadaki üreticiler önce
      const inF = new Set(f.rows.map(r => r.id)), depth = {}; f.rows.forEach(r => { depth[r.id] = 0; });
      for (let ch = true, n = 0; ch && n < f.rows.length + 2; n++) { ch = false; f.rows.forEach(r => r.inputs.forEach(x => (prodOf[x.item] || []).forEach(([p]) => { if (p !== r && inF.has(p.id) && depth[r.id] < depth[p.id] + 1) { depth[r.id] = depth[p.id] + 1; ch = true; } }))); }
      const steps = f.rows.slice().sort((a, b) => depth[a.id] - depth[b.id] || a.name.localeCompare(b.name)).map((r, k) => ({ n: k + 1, id: r.id, recipe: r.name, alt: !!r.alt, machine: r.machineName, machineId: r.machine, count: r.stack.machines, full: r.stack.full, clockLast: r.stack.clockLast, clock: r.clock, in: r.inputs.filter(x => x.item !== WATER).map(x => ({ item: x.item, name: nm(x.item), rate: x.rate })), supplyMW: D.machines[r.machine].gen ? r.exact * D.machines[r.machine].gen.mw : 0, water: sum(r.inputs.filter(x => x.item === WATER), x => x.rate), waterOut: sum(r.outputs.filter(x => x.item === WATER), x => x.rate), out: r.outputs.filter(x => x.item !== WATER).map(x => ({ item: x.item, name: nm(x.item), rate: x.rate })), powerMW: r.powerMW }));
      // gönderilen: eşya -> hedefler
      const sends = Object.keys(prod[i]).map(item => {
        const to = fl.filter(x => x.f === i && x.item === item && x.t !== i).map(x => ({ to: x.t, letter: letter(x.t), rate: x.rate })), own = sum(fl.filter(x => x.f === i && x.t === i && x.item === item), x => x.rate), sent = sum(to, x => x.rate), burn = sum(gens.filter(x => x.fuel === item && facOfFuel(item) === i), x => x.rate), rest = prod[i][item] - own - sent - burn; // burn: bu fabrikadaki santrallerin yaktığı
        const dep0 = rest > EPS && depotSet.has(item) && D.items[item] && D.items[item].f === 'Solid' ? rest : 0, set = (o.sinkItems || []).includes(item) ? 0 : (o.depotRates && o.depotRates[item]), dep = dep0 > EPS && set != null && set >= 0 ? Math.min(set, dep0) : dep0, pts = (D.items[item] || {}).s || 0, over = rest > EPS && !depotSet.has(item) && (D.items[item] || {}).f === 'Solid' && pts > 0 ? rest : 0, n = pts > 0 ? Math.ceil((dep0 + over) / SINK.itemsPerMin - 1e-9) : 0, cap = ((g.SFStacks || require('../data/stacks.js')).stacks[item] || 100) * 5;
        // Depot: elle belirlenen hız (varsayılan = artanın hepsi), Uploader başına en çok 240/dk, eşya başı 5 stack. Depot dolunca (ve elle ayrılan fazla) çıkış tıkanmasın: Akıllı Ayırıcı'nın taşan çıkışı ayrı bantla AWESOME Sink'e. Puansız eşya Sink'e gidemez. Depolanmayan katı yan ürün (over) doğrudan Sink'e.
        return { item, name: nm(item), made: prod[i][item], own, to, burn, sink: n ? { count: n, mw: n * SINK.mw * pm } : null, sinkBlocked: dep0 > EPS && !(pts > 0), depot: dep, depotMax: dep0, overToSink: dep0 - dep + over, uploaders: dep > EPS ? Math.ceil(dep / 240 - 1e-9) : 0, depotCap: cap, fillMin: dep > EPS ? cap / dep : null, left: rest > EPS && !(dep0 + over > EPS) ? rest : 0, line: !!(o.lineItems && o.lineItems.includes(item)) }; // line: sandık hattın üstünde (önce sandık dolar, sonra hat sürer); ayrı pay üretilmez
      }).filter(s => s.to.length || s.burn > EPS || s.depot > EPS || s.overToSink > EPS || s.left > EPS || s.line).sort((a, b) => (b.to.length > 0) - (a.to.length > 0) || b.made - a.made);
      const ins = fl.filter(x => x.t === i && x.f !== i).map(x => ({ item: x.item, name: nm(x.item), from: x.f, letter: letter(x.f), rate: x.rate })).sort((a, b) => a.from - b.from);
      // Fabrika içi bölme: gelen akış kaç banta (sıvıda boruya) bölünür, her hat kaç tüketici makineyi besler. Durum: calculated.
      ins.forEach(x => { const fl = D.items[x.item] && (D.items[x.item].f === 'Liquid' || D.items[x.item].f === 'Gas'), cons = sum(steps.filter(s => s.in.some(i => i.item === x.item)), s => s.count);
        if (cons > 0) { const lines = LG.linesFor(!!fl, x.rate); x.feed = { fluid: !!fl, lines, machines: cons, perLine: Math.ceil(cons / lines) }; } });
      // Fabrikanın ortak Sink'i, yalnız akıtılmazsa makine durduran bir şey varsa kurulur: depolanmayan fazla ya da ikinci ürünü de olan tarifin Depot'a giden ürünü. Tek ürünlü makine Depot dolunca yalnız zincir kadar çalışır, Sink istemez.
      // Kurulduysa Depot'tan taşanlar da aynı bantta buraya gelir (hepsi taşsa bile yeter); boştayken güç çekmez, burada tam gücü sayılır.
      const pair = new Set(steps.filter(s => s.out.length > 1).flatMap(s => s.out.map(x => x.item))); if (!sends.some(s => s.sink && (s.overToSink > EPS || s.depot > EPS && pair.has(s.item)))) sends.forEach(s => { s.sink = null; });
      const toSink = sum(sends, s => (s.sink ? Math.max(s.depotMax, s.overToSink) : 0)), sinkN = Math.ceil(toSink / SINK.itemsPerMin - 1e-9), sink = sinkN ? { count: sinkN, perMin: toSink, byProducts: sends.filter(s => s.sink && !(s.depotMax > EPS)).map(s => ({ item: s.item, name: s.name, rate: s.overToSink })), powerMW: sinkN * SINK.mw * pm } : null;
      const machines = sum(steps, s => s.count) + sum(miners, m => m.count + (m.press || 0)) + sinkN, powerMW = sum(steps, s => s.powerMW) + sum(miners, m => m.powerMW || 0) + sinkN * SINK.mw * pm;
      const names = f.raws.map(r => nm(r).replace(/ \(.*\)$/, ''));
      // Fabrika inşaat malzemesi: makine ve madenci yapım maliyeti x adet (bant, boru, direk dahil değil; santral aşağıda eklenir). Durum: calculated.
      const materials = {}; [...steps.map(s => [s.machineId, s.count]), ...miners.map(m => [m.extractorId, m.count]), ...miners.filter(m => m.press).map(m => ['Build_FrackingSmasher_C', m.press]), ...(sink ? [['Build_ResourceSink_C', sink.count]] : [])].forEach(([id, n]) => ((D.machines[id] || {}).cost || []).forEach(([it, a]) => { materials[it] = (materials[it] || 0) + a * n; }));
      return { i, letter: letter(i), materials, name: f.title || (names.length ? names.join(' + ') : 'Montaj') + ' fabrikası', hub: !!f.title, miners, steps, sends, ins, sink, machines, powerMW };
    });
    // Tek ortak şebeke: her fabrika kendi enerjisini yapmaz. Santraller yakıtın bulunduğu fabrikaya konur (ham madde ya da üreten satırın fabrikası), güç hattı oradan "Gelen"e gider.
    // o.fuel = freedom.compute().fuel; o.noSloopMW = Somersloop'suz toplam MW (verilirse artış ayrı satır).
    // Her santral kendi yakıtının çıktığı fabrikada (akaryakıt santrali petrol uydusunda, kömür santrali kömürün fabrikasında).
    const grid = { consumptionMW: plan.totals.powerMW, plants: gens.map(x => ({ factory: letter(facOfFuel(x.fuel)), gen: x.gen, count: x.count, clock: x.clock, fuel: x.fuel, rate: x.rate, water: x.water, start: x.start })), sloopExtraMW: o.noSloopMW != null ? plan.totals.powerMW - o.noSloopMW : 0 };
    // Santral yapım maliyeti santralin fabrikasının malzemesine eklenir (direk/boru/su çıkarıcı hâlâ dahil değil).
    gens.forEach(x => ((D.machines[x.gen] || {}).cost || []).forEach(([it, q]) => { const m = out[facOfFuel(x.fuel)].materials; m[it] = (m[it] || 0) + q * x.count; }));
    // Taşıma: fabrika konumu = madenci düğümlerinin ortalaması (where, cm). Konumsuz fabrika (montaj) için bağlı fabrikaların ortalaması. Konum yoksa transport null.
    const wn = n => ((W.MULT || {})[n.purity] || 1) * (n.clock || 1), cen = out.map(f => { const w = f.miners.flatMap(m => m.where || []); return w.length ? { x: sum(w, n => n.x * wn(n)) / sum(w, wn), y: sum(w, n => n.y * wn(n)) / sum(w, wn) } : null; }); // düğümün çıkışıyla ağırlıklı merkez
    const pos = cen.map((c, i) => (o.posOverride && o.posOverride[letter(i)]) || (PL && PL.pos[i]) || c || (() => { const nb = fl.filter(x => (x.f === i || x.t === i) && x.f !== x.t).map(x => cen[x.f === i ? x.t : x.f]).filter(Boolean); return nb.length ? { x: sum(nb, n => n.x) / nb.length, y: sum(nb, n => n.y) / nb.length } : null; })());
    // Paketleme gereği (aşağıda makineye çevrilir): alan hesabı da kullandığı için ayrı fonksiyon.
    const packOf = w => w && (w.verdict === 'yuksek' || (w.distM || 0) / 1000 > 2 * (o.waterMaxKm || 2)) ? { packagers: Math.ceil(w.perMin / (60 * (o.packClock || 1)) - 1e-9), unpackagers: Math.ceil(w.perMin / (120 * (o.packClock || 1)) - 1e-9), perMin: w.perMin, why: w.verdict === 'yuksek' ? 'yükseklik farkı >55 m' : 'su çok uzak (> 2 x ' + (o.waterMaxKm || 2) + ' km)', status: 'estimated' } : null;
    const waterOf = f => (f.miners.find(m => m.item === WATER) || { rate: 0 }).rate; // sudan gelen miktar = çıkarıcıların verdiği
    const liftOf = (f, p) => { const use = waterOf(f); return use > 0 && p ? Object.assign({ perMin: use, pipes: LG.linesFor(true, use) }, W.waterLift(p.x, p.y, { perMin: use })) : null; };
    const areaAt = (f, p) => { const wp = packOf(liftOf(f, p)); return areaOf([...f.steps.map(s => [s.machineId, s.count]), ...grid.plants.filter(x => x.factory === f.letter).map(x => [x.gen, x.count]), ...(wp ? [['Build_Packager_C', wp.packagers + wp.unpackagers]] : [])]); };
    // Merkez/uydu yeri: düğüm merkezi çevresinde (merkez 3 km, uydu 1,5 km) fabrikanın kendi alanı kadar kare için en uygun yer. Taşıma ve su kararından ÖNCE seçilir; elle verilen yer değişmez. Yer değişince paketleme (ve alan) değişebildiği için iki tur.
    out.forEach((f, i) => { if (!o.hub || !pos[i]) return; const manual = o.posOverride && o.posOverride[letter(i)], p0 = pos[i];
      if (PL && !manual) f.site = { global: PL.info[i], auto: true }; else if (!manual && !o.noTerrain) for (let n = 0, size = 0; n < 2; n++) { const need = Math.max(254, Math.ceil(areaAt(f, pos[i]).sideM)); if (need <= size) break; size = need; const sp = W.flatSpot(p0.x, p0.y, { radiusM: f.hub ? 3000 : 1500, sizeM: size, water: waterOf(f) > 0 }); if (!sp) break; pos[i] = { x: sp.x, y: sp.y }; f.site = { fromCentroidM: sp.moveM, auto: true }; }
      const size = Math.max(254, Math.ceil(areaAt(f, pos[i]).sideM)), q = W.roughness(pos[i].x, pos[i].y, size); f.site = q ? Object.assign({ auto: false }, f.site, { roughM: q.roughM, slopePct: q.slopePct, sizeM: size, nodesIn: W.nodesIn(pos[i].x, pos[i].y, size), water: W.waterShare(pos[i].x, pos[i].y, size) }) : null; });
    out.forEach((f, i) => { f.area = areaAt(f, pos[i]); });
    // Su: fabrikada su kullanan adım varsa konumundan en yakın suya yükseklik farkı (zemin - su) ve boru/pompa kararı (world.waterLift, estimated).
    out.forEach((f, i) => { f.waterLift = liftOf(f, pos[i]); });
    // Paketleme: su çok yüksekte (>55 m) ya da en yakın su, eşik (varsayım: 2 x waterMaxKm) kadar uzaksa Packager/Unpackager + taşıma. Hızlar Recipe_PackagedWater (2 su/2 sn = 60/dk) ve UnpackageWater (2 su/1 sn = 120/dk). Boş şişe dönüşü ve taşıma ayrı hesaplanmaz.
    out.forEach(f => { const w = packOf(f.waterLift); f.waterPack = w; if (!w) return;
      // Kutu döngüsü: dolu kutu gider, Unpackager'ın boş kutusu aynı araçla döner (tüketilmez). Dolaşan kutu = hız x gidiş-dönüş; bantta süre bilinmediğinden null. Bir kez üretilir, malzemeye eklenir.
      const rec = LG.recommend({ item: 'Desc_PackagedWater_C', rate: w.perMin, distanceM: f.waterLift.distM }), op = rec.options.find(x => x.mode === rec.pick); w.transport = { pick: rec.pick, count: op.count, distanceM: f.waterLift.distM }; w.canisters = op.roundTripSec ? Math.ceil(w.perMin * op.roundTripSec / 60) : null;
      if (w.canisters) f.materials.Desc_FluidCanister_C = (f.materials.Desc_FluidCanister_C || 0) + w.canisters; });
    // Paketleme makineleri fabrikanın makine/güç/malzemesine girer (Packager hem paketler hem açar; Build_Packager_C). Santral boyutu buna göre YENİDEN hesaplanmaz (küçük pay).
    out.forEach(f => { const wp = f.waterPack; if (!wp) return; const pk = D.machines.Build_Packager_C, mk = (n, recipe, rate) => ({ machineId: 'Build_Packager_C', machine: pk.n, recipe, count: n, rate, powerMW: n * pk.mw * pm });
      f.packSteps = [mk(wp.packagers, 'Package Water (kaynakta)', wp.perMin), mk(wp.unpackagers, 'Unpackage Water (fabrikada)', wp.perMin)].filter(x => x.count > 0); f.packSteps.forEach(x => { x.powerMW *= Math.pow(o.packClock || 1, pk.exp || 1.3219); x.clock = o.packClock || 1; });
      const n = wp.packagers + wp.unpackagers; f.machines += n; f.powerMW += f.packSteps.reduce((a, x) => a + x.powerMW, 0); (pk.cost || []).forEach(([it, a]) => { f.materials[it] = (f.materials[it] || 0) + a * n; }); });
    // Su dışındaki sıvı borusu (petrol, Fuel) düz çizgide tırmanıyorsa pompa sayısı; gaz pompa istemez.
    const lift = (item, a, b, pick, n) => { const m = pick === 'boru' && (D.items[item] || {}).f === 'Liquid' ? W.climb(a, b) : 0, p = (C.infra || require('./infra.js')).pumps(m, n || 1); return p ? { riseM: m, pumps: p } : {}; };
    const RAIL_K = 1.25; // shortcut: arazi verisi yok; ray uzunluğu = yatay mesafe x ~1,2-1,3 tahmini, tüm akışlar ayrı tren (ortak ray rotası için sinyal gerekir)
    const trans = x => { const a = pos[x.f], b = pos[x.t]; if (!a || !b) return null; const d = W.lineM(a, b), link = { item: x.item, rate: x.rate, distanceM: d }, rec = LG.recommend(link);
      return Object.assign({ distanceM: d, pick: rec.pick, why: rec.why, options: rec.options, split: LG.split(link), railM: rec.pick === 'train' ? d * RAIL_K : 0, status: rec.status }, lift(x.item, a, b, rec.pick, (rec.options.find(q => q.mode === rec.pick) || {}).count)); };
    // "Neden bu yer" (düğüm sayısı/saflık, en büyük gelen akış) ve darboğaz uyarıları (tek hat yetmez, çıkarıcı eksik, konum yok). Durum: calculated.
    const BELT = Math.max(...LG.belts().map(b => b.perMin), 1);
    out.forEach((f, i) => { const w = f.miners.flatMap(m => m.where || []), big = f.ins.slice().sort((a, b) => b.rate - a.rate)[0];
      f.why = f.miners.length ? `Ham madde (${f.miners.filter(m => m.item !== WATER && !m.hand).map(m => m.name).join(', ') || 'su'}) burada çıkarılıyor${w.length ? `: ${w.length} düğüm (${w.filter(n => n.purity === 'pure').length} saf)` : ''}; ham madde ailesine göre yer, Tier sırasıyla.` : 'Ham maddesi başka fabrikalardan gelir; en büyük girdisinin yanına kurulur.'; if (big && !f.miners.length) f.why += ` En büyük girdi: ${big.name} ${Math.round(big.rate)}/dk (Fabrika ${big.letter}).`; });
    const warnings = [];
    fl.filter(x => x.f !== x.t && !(D.items[x.item] && D.items[x.item].f !== 'Solid') && x.rate > BELT).forEach(x => warnings.push({ type: 'cok-hat', text: `${letter(x.f)} → ${letter(x.t)}: ${nm(x.item)} ${Math.round(x.rate)}/dk tek banta (${Math.round(BELT)}/dk) sığmaz: en az ${Math.ceil(x.rate / BELT - 1e-9)} paralel hat ya da tren.` }));
    const links = fl.filter(x => x.f !== x.t).map(x => ({ from: letter(x.f), to: letter(x.t), item: x.item, rate: x.rate, transport: trans(x) }));
    // İki ayrı stok: Depot'tan banda/makineye çekilemez; sends[].depot oyuncu stoğu (ayrı üretim kapasitesi), sends[].to[] fabrikaya giden akış. Her to[] aracı ve alıcı fabrikanın tampon sandığını (48 slot x stack, estimated) taşır.
    const ST = g.SFStacks || require('../data/stacks.js'), SLOTS = 48;
    out.forEach(f => f.sends.forEach(s => s.to.forEach(t => { const l = links.find(x => x.from === f.letter && x.to === t.letter && x.item === s.item), cap = SLOTS * ((ST.stacks || {})[s.item] || 100); t.transport = l ? l.transport : null; t.buffer = { items: cap, minutes: cap / t.rate }; })));
    // Madenden fabrikaya: 500 m içindeki düğümler bir maden durağında toplanır (VARSAYIM yarıçap; tek durak düğüm başına km'lerce bant isterdi), taşıma durak başına seçilir.
    // Düğüm -> durak (ya da bant/boru seçildiyse düğüm -> fabrika) hattı `feed`te sayılır: düğüm başına ayrı hat, düz çizgide tepeleri aşarak (world.lineM). Durum: estimated.
    const feed = { m: 0, items: {} }, dM = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / 100, mid = a => ({ x: sum(a, n => n.x) / a.length, y: sum(a, n => n.y) / a.length });
    const cluster = ns => { const C = ns.map(n => [n]); for (;;) { let b = null; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const d = dM(mid(C[i]), mid(C[j])); if (d <= 500 && (!b || d < b.d)) b = { i, j, d }; } if (!b) return C; C[b.i] = C[b.i].concat(C.splice(b.j, 1)[0]); } };
    out.forEach((f, i) => { f.rawIn = pos[i] ? f.miners.filter(m => m.item !== WATER && m.where && m.where.length).map(m => { const w = n => W.MULT[n.purity] * (n.clock || 1), wT = sum(m.where, w), ds = m.where.map(n => W.lineM(n, pos[i]));
      const stations = cluster(m.where).map(ns => { const c = mid(ns), rate = m.rate * sum(ns, w) / wT, distM = W.lineM(c, pos[i]), rec = LG.recommend({ item: m.item, rate, distanceM: distM }), op = (rec.options || []).find(x => x.mode === rec.pick); return Object.assign({ x: c.x, y: c.y, ns, nodes: ns.length, rate, distM, pick: rec.pick, count: op && op.count || null, why: rec.why }, lift(m.item, c, pos[i], rec.pick, op && op.count)); });
      if (stations.some(s => s.pick === 'train')) stations.forEach(s => { if (s.pick === 'truck' || s.pick === 'drone') { s.pick = 'train'; s.count = null; } }); // zaten tren varsa küçük durak da trene bağlanır
      stations.forEach(s => { const direct = s.pick === 'bant' || s.pick === 'boru', to = direct ? pos[i] : s; s.feedM = sum(s.ns, n => W.lineM(n, to)); s.ns.forEach(n => { const pc = LG.pathCost(m.item, m.rate * w(n) / wT, W.lineM(n, to)); if (pc && pc.pieces) Object.entries(pc.items).forEach(([k, q]) => { feed.items[k] = (feed.items[k] || 0) + q; }); }); feed.m += s.feedM; });
      const big = stations.slice().sort((a, b) => b.rate - a.rate)[0]; return { item: m.item, name: m.name, rate: m.rate, nodes: ds.length, avgM: sum(ds, d => d) / ds.length, maxM: Math.max(...ds), pick: big.pick, count: big.count, why: big.why, stations }; }) : []; });
    // Ortak tren ağı: treni seçilen fabrika bağlantıları + madenden gelen ham maddeler; zaten tren geçen iki fabrika arasındaki küçük akışlar (drone/kamyon) aynı trene biner.
    const pts = {}, rf = [], key = l => [l.from, l.to].sort().join('|'), onRail = new Set(links.filter(l => l.transport && l.transport.pick === 'train').map(key));
    out.forEach((f, i) => { if (pos[i]) pts[f.letter] = pos[i]; }); links.forEach(l => { if (onRail.has(key(l))) rf.push({ from: l.from, to: l.to, item: l.item, rate: l.rate }); });
    out.forEach(f => f.rawIn.forEach(x => { const tr = x.stations.filter(s => s.pick === 'train'); tr.forEach((s, k) => { const id = 'maden:' + x.item + (tr.length > 1 ? ':' + (k + 1) : ''); s.id = id; pts[id] = { x: s.x, y: s.y }; rf.push({ from: id, to: f.letter, item: x.item, rate: s.rate }); }); }));
    const rail = Object.assign(LG.railNet(pts, rf, { margin: o.railMargin }), { points: pts });
    // Parça boyunca zemin (100 m adım): en alçak-en yüksek farkı ve en dik 500 m. Köprü/tünel yüksekliği değil. Durum: estimated.
    rail.edges.forEach(e => { const a = pts[e.a], b = pts[e.b], d = dM(a, b), n = Math.max(1, Math.ceil(d / 100)), w = Math.min(5, n), z = Array.from({ length: n + 1 }, (_, i) => W.groundZ(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)), ok = z.filter(v => v != null); e.riseM = ok.length ? Math.max(...ok) - Math.min(...ok) : null; e.grade = Math.max(0, ...z.slice(w).map((v, i) => v == null || z[i] == null ? 0 : Math.abs(v - z[i]) / Math.max(1, d * w / n))); });
    out.forEach((f, i) => { f.pos = pos[i] || null; }); // dünya konumu (cm), haritada fabrika pini ve bağlantı çizgisi için
    // Bant/boru parça adedi: yalnız taşıması bant/boru seçilen bağlantılar (2 m parça); direk, destek, yükseltici, araç yolu dahil değil. Durum: calculated.
    const parts = {}; links.forEach(l => { const t = l.transport, op = t && (t.options || []).find(x => x.mode === t.pick); if (op && op.cost) { const e = parts[op.cost.tier] || (parts[op.cost.tier] = { n: 0, pieces: 0 }); e.n++; e.pieces += op.cost.pieces; } });
    const infra = (C.infra || require('./infra.js')).build({ rail, links, feed, factories: out }); infra.mw *= pm; infra.peakMW *= pm; // ray, durak, tren, direk, temel... adet ve malzemesi + tren elektriği (tahmin)
    return { warnings, grid, rail, feed, infra, placement: PL, factories: out, links, parts, order: out.map(f => f.letter + ' ' + f.name) };
  }
  const api = { build, areaOf };
  g.SFCore = g.SFCore || {}; g.SFCore.chain = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
