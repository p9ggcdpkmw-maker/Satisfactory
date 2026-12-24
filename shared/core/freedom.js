// Özgürlük katmanı: kullanıcı kararları (kilit, yasak, "bende var", modül reddi/taşıma, tamamlanan adımlar) tek durumda;
// hesap her değişiklikte yeniden yapılır, fark (ChangeSet) döner. Hesap hatasında önceki geçerli plan korunur.
(function (g) {
  const C = g.SFCore || {};
  const P = C.planner || require('./planner.js'), MC = C.machine || require('./machine.js'), WD = C.world || require('./world.js'), M = C.modules || require('./modules.js'), SI = C.sites || require('./sites.js'), LG = C.logistics || require('./logistics.js'), TR = C.tier || require('./tier.js'), OV = C.overflow || require('./overflow.js'), R = C.roadmap || require('./roadmap.js');
  const D = g.SFData || require('../data/gamedata.js'), SCHEMA = 1, KEY = 'sf_planner_state_v1'; // eski uygulamaların anahtarlarından ayrı
  const AUG = 'Build_AlienPowerBuilding_C', BOOST = D.machines[AUG].boost; // Alien Power Augmenter: şebeke toplamı = (santraller + 500·n) · (1 + 0,1·n), yakıtsız (Docs + wiki)
  const blank = () => ({ schemaVersion: SCHEMA, targets: [], objective: 'scarce', weights: {}, region: null, collected: {}, standardOnly: false, locks: {}, forbid: [], have: {}, unlockedAlt: null,
    unlockedSchematics: null, node: { purity: 'pure', clock: 1 }, clock: 1, clocks: {}, powerMult: 1, generators: {}, reserve: 0.2, facNames: {}, powerBasis: 'peak', saveMode: null, saveInfo: null, keepLocks: true, supplyCap: null, genClock: 1, coalMax: 32, aug: 0, fuelInPlan: true, fuelGen: 'auto', budget: { mode: 'proportional', order: [] }, scenarios: {}, sloops: {}, sloopUser: {}, built: {}, facDone: {}, depot: {}, elevator: { phases: [], delivered: {} }, combined: false, groups: [], maxFactories: 0, siteCap: 1.5, minerClock: 1, playerTier: 0, tierProfile: null, nuclear: { mode: 'off', plants: 1 }, beltPct: 100, depotExtra: {}, depotWhere: 'hub', placement: {}, rejected: [], done: [], notes: '' });
  const migrate = s => { // n -> n+1 saf fonksiyonlar; bilinmeyen/yeni sürüm reddedilir, veri değişmez
    if (!s || typeof s !== 'object') throw new Error('geçersiz plan dosyası');
    if (s.schemaVersion > SCHEMA) throw new Error('bu plan daha yeni bir sürümden (' + s.schemaVersion + ')');
    return Object.assign(blank(), JSON.parse(JSON.stringify(s)), { schemaVersion: SCHEMA });
  };

  let slKey = '', slVal = null, slSite = null; // son yerleşim önbelleği (plan değişmedikçe yeniden hesaplanmaz)
  let site = null; // son yerleşimin yerleri; compute(state, { site }) ile geri verilirse aynı tariflerde yeniden aranmaz
  function siteLayout(plan, st, keep) {
    const key = JSON.stringify([st.groups, st.maxFactories, st.siteCap, st.waterMaxKm, st.minerClock, st.minerClocks, st.beltPct, st.tierProfile, st.region, WD.blockKey(), plan.raw.map(r => [r.item, Math.round(r.rate)]), plan.rows.map(r => [r.id, Math.round(r.exact * 100)]), st.depotWhere === 'factory', keep ? keep.sig : '']);
    if (key !== slKey) { slVal = SI.layout(plan, { groups: st.groups, maxFactories: st.maxFactories, capFactor: st.siteCap, waterMaxKm: st.waterMaxKm, minerClock: st.minerClock, minerClocks: st.minerClocks, region: st.region, noHub: st.depotWhere === 'factory', site: keep }); site = slVal.site; delete slVal.site; slKey = key; slSite = site; } site = slSite;
    return JSON.parse(JSON.stringify(slVal)); // relocate sonucu değiştirir; önbellek bozulmasın
  }
  // "Tier'ımı önemse" (allOpen === false) ve save yokken: yalnız oyuncunun Tier'ında kurulabilen alternatifler (girdileri ve makinesi açık; türetilmiş, oyunda doğrulanmadı).
  const altsByTier = pt => { const G = C.guide || require('./guide.js'); return D.recipes.filter(r => { if (!r.alt) return false; const a = G.altTier(r.id); return a.ok && a.buildTier <= pt; }).map(r => r.id); };
  // Pik MW: değişken güçlü satırlar (Converter, Particle Accelerator, Quantum Encoder) en yüksek çekişte; diğerleri sabit. Ortalama = (min+max)/2 olduğundan oran max/ortalama.
  const peakMW = plan => plan.totals.powerMW + plan.rows.reduce((s, r) => { if (!r.powerVariable) return s; const lo = r.powerRange[0], hi = r.powerRange[1], avg = (lo + hi) / 2; return s + (avg > 0 ? r.powerMW * (hi / avg - 1) : 0); }, 0);
  const ownMW = plan => plan.rows.reduce((s, r) => { const x = D.machines[r.machine].gen; return x ? s + r.exact * x.mw : s; }, 0); // planın içindeki santrallerin verdiği güç (yalnız ek plan: data/ek.js yakma satırları)
  // Oyunda makine %1'in altında çalışmaz: daha yavaş gereken satır gerçekte plandan çok malzeme çeker, hattın gerisi eksik kalır. O satırın (tek alıcısı üzerinden) beslediği hedef, makine tam %1 olacak kadar büyütülür; fazlası Depot'a gider.
  const atLeast1pct = (plan, tg) => plan.rows.filter(r => r.exact < 0.01 * (1 - 1e-6)).reduce((hit, r) => { let x = r; for (let k = 0; k < 9 && x && !(x.outputs[0].item in tg); k++) { const u = plan.rows.filter(q => q.inputs.some(y => y.item === x.outputs[0].item)); x = u.length === 1 ? u[0] : null; }
    if (!x || !(x.outputs[0].item in tg)) return hit; tg[x.outputs[0].item] += (0.01 / r.exact - 1) * x.outputs[0].rate; return true; }, false);
  const GEN_ORDER = ['Build_GeneratorCoal_C', 'Build_GeneratorFuel_C', 'Build_GeneratorNuclear_C']; // otomatik sıra: Kömür (yalnız Tier 1-2 makinelerin payı) -> Petrolden Yakıt -> Uranyum (son çare; atık planın dışında, uyarı çıkar)
  const oilPerFuel = (() => { const r = D.recipes.find(x => !x.alt && x.o.some(([i]) => i === 'Desc_LiquidFuel_C') && x.i.some(([i]) => i === 'Desc_LiquidOil_C')); return r ? r.i.find(([i]) => i === 'Desc_LiquidOil_C')[1] / r.o.find(([i]) => i === 'Desc_LiquidFuel_C')[1] : 1.5; })(); // standart Fuel tarifi (60 petrol -> 40 yakıt)
  // Tarif seçme amaçları tek ölçünün ağırlıklarıdır: m bina, p tepe güç, q ağırlıklı hammadde; c: hız seçiminde gücün payı (0 = hep en yüksek hız), top: amacın hız sınırı.
  const AIM = { best: { m: 1, p: 1, q: 1e-3, c: 1 }, machines: { m: 1, p: 0.01, q: 1e-5, c: 0 }, power: { m: 0.01, p: 1, q: 1e-5, c: 1, top: 1 }, raw: { m: 1e-3, p: 1e-3, q: 1, c: 1 } }; AIM.scarce = AIM.raw;
  function compute(state, opt) {
    const keep = opt && opt.site || null; site = null;
    const st = migrate(state); LG.setDerate((st.beltPct || 100) / 100); const tl = st.tierProfile != null ? TR.limits(st.tierProfile) : null; LG.setCap(tl); // Tier profili: bant/boru/madenci sınırı (null = sınırsız)
    if (!st.targets.length) return { ok: false, error: 'hedef yok' };
    const aim = AIM[st.objective] || AIM.best;
    // 'best' (varsayılan): bina sayısı en az. Gücün payı, onu karşılayan santralin ve yakıt hattının binası (hazır planda yakıt hattı santral sayısının ~%14'ü); hammadde yalnız eşitlik bozar.
    // Tarifler hazır plandan seçilir (prefer); hazır planda olmayan tarif ancak iki kat ucuzsa ya da başka yol yoksa girer: ayar değişince plan baştan kurulmaz. Az kazandıran alternatif burada elenmez.
    const augN = st.aug > 0 && st.fuelInPlan && (st.tierProfile == null || st.tierProfile >= (C.guide || require('./guide.js')).buildTier(AUG)) ? Math.floor(st.aug) : 0, augK = 1 + BOOST.pct * augN;
    const RP = g.SFReady !== undefined ? g.SFReady : require('../data/hazir-plan.js'), pMW = 1.14 * (1 + st.reserve) / augK / (250 * (st.genClock || 1)), mix = { m: aim.m, p: aim.p * pMW, q: aim.q, c: aim.c * pMW }; let prefer = st.objective === 'best' && RP && RP.recipes ? new Set(RP.recipes) : null;
    const node = Object.assign({}, st.node, tl ? { mk: tl.minerMk } : null, st.minerClock ? { clock: st.minerClock } : null);
    // Birbirini besleyen tarifler (Recycled Rubber, Recycled Plastic) elle bir stack konmadan başlayamaz. Sink'e gidecek bir yan ürün o eşyaya çevrilebiliyorsa (Polymer Resin, Residual Rubber ile) bir makinelik hat eklenir: döngü kendi başlar, durursa toparlar.
    // least: { tarif: makine eşdeğeri }, hazır planda verilir. pl: least'siz plan, run: aynı hesabı least ile yeniler. Yalnız atığı yiyecek kadar: başka bir eşyanın fazlası büyürse hat yarıya indirilir.
    let least = opt && opt.least || null; const starter = (pl, run) => { if (least || !pl.ok) return pl; least = {}; const LN = C.lines || require('./lines.js'), WATER = 'Desc_Water_C', spare = Object.fromEntries(pl.surplus.map(s => [s.item, s.rate])), no = new Set(st.forbid);
      const stuck = add => LN.seeds([{ letter: '', miners: pl.raw, steps: pl.rows.concat(add).map((r, n) => ({ n, in: r.inputs, out: r.outputs })) }]).filter(x => !x.by).map(x => x.item);
      stuck([]).forEach(item => { const r = !(st.locks || {})[item] && D.recipes.find(x => !x.alt && !no.has(x.id) && x.o.length === 1 && x.o[0][0] === item && x.i.some(([i]) => i !== WATER) && x.i.every(([i]) => i === WATER || spare[i] > 0) && !stuck([{ inputs: x.i.map(([i]) => ({ item: i })), outputs: [{ item }] }]).includes(item));
        if (r) least[r.id] = Math.min(MC.maxClock(r, 0, st.clock || 1), ...r.i.filter(([i]) => i !== WATER).map(([i, a]) => 0.9 * spare[i] * r.t / 60 / a)); });
      for (let k = 0; k < 5; k++) { Object.keys(least).forEach(i => { if (least[i] < 0.05) delete least[i]; }); if (!Object.keys(least).length) break; // %5'ten yavaş makine kurdurmaya değmez
        const p = run(); if (p.ok && p.surplus.every(s => s.rate <= (spare[s.item] || 0) + 1e-6)) return p; Object.keys(least).forEach(i => { least[i] /= 2; }); }
      least = {}; return pl; };
    const base = () => ({ targets: st.targets, objective: 'best', aim: st.objective, mix, prefer, weights: st.objective === 'raw' ? st.weights : Object.assign(WD.resourceWeights(st.region), st.weights), standardOnly: st.standardOnly, locks: st.locks, forbid: st.forbid, node, powerMult: st.powerMult, clock: aim.top ? Math.min(aim.top, st.clock || 1) : st.clock, clocks: prefer && RP.clocks ? Object.assign({}, RP.clocks, st.clocks) : st.clocks, least, minerClocks: st.minerClocks, evenClock: st.evenClock, lastOver: st.lastOver, sloops: st.sloops, altMinGain: st.altMinGain, burdenW: st.burdenW,
      unlockedAlt: Array.isArray(st.unlockedAlt) ? st.unlockedAlt : st.tierProfile != null ? altsByTier(st.tierProfile) : st.allOpen ? null : (st.allOpen === false && st.playerTier != null ? altsByTier(st.playerTier) : null), explain: false });
    if (st.objective === 'machines' && RP && RP.recipes) { // hazır planın tarifleri tam sayı makineyle seçildi: LP'nin kendi seçiminden az makine verebilir, ikisi de denenir
      const n = set => { prefer = set; const p = P.plan(Object.assign(base(), { have: Object.assign({}, st.have) })); return p.ok ? p.totals.machines : Infinity; }, a = n(null), b = n(new Set(RP.recipes)); if (a <= b) prefer = null; }
    const solve = (extra, planOnly) => { // planOnly: yerleşim aranmaz (santral yakıtı eklenince plan zaten değişecek)
      const tg = {}; st.targets.concat(extra).forEach(t => { tg[t.item] = (tg[t.item] || 0) + t.rate; });
      let have = Object.assign({}, st.have), plan, res;
      for (let pass = 0; pass < 3; pass++) {
        for (let k = 0; k < 3; k++) { plan = P.plan(Object.assign(base(), { targets: Object.entries(tg).map(([item, rate]) => ({ item, rate })), have })); if (!plan.ok || st.exact || !atLeast1pct(plan, tg)) break; } // exact: hedefler aynen kalsın (nükleer atık döngüsü)
        if (!plan.ok) return { plan };
        if (planOnly && !st.rejected.length) return { plan, res: null, have };
        res = st.maxFactories > 0 ? siteLayout(plan, st, keep) : M.split(plan, { combined: st.combined, region: st.region, groups: st.groups });
        const rej = res.modules.filter(m => st.rejected.includes(m.id));
        if (!rej.length) break;
        // reddedilen modül dışarıdan (zaten var) sağlanır: ihracatı "bende var" olur
        const add = {}; res.links.filter(l => st.rejected.includes(l.from) && !st.rejected.includes(l.to)).forEach(l => (add[l.item] = (add[l.item] || 0) + l.rate));
        const next = Object.assign({}, st.have); Object.entries(add).forEach(([i, r]) => (next[i] = Math.max(next[i] || 0, r)));
        if (JSON.stringify(next) === JSON.stringify(have)) break; have = next;
      }
      return { plan, res, have };
    };
    // Santral yakıtı: makine gücü -> santral adedi -> yakıt (+su) hedefi -> yeniden hesap; adet değişmeyene dek (en çok 5 tur).
    let extra = [], out = solve(extra, st.fuelInPlan);
    if (!out.plan.ok) return out.plan;
    let fuels = [], fuelGap = 0, needsSaveChoice = false, fuelNotes = [];
    const sv = st.saveInfo, askSave = !!(sv && sv.installedMW > 0 && st.saveMode == null), installed = sv && st.saveMode === 'keep' ? sv.installedMW : 0;
    if (st.fuelInPlan && askSave) needsSaveChoice = true; // .sav'da kurulu güç var: kullanıcıya sorulmadan santral eklenmez
    else if (st.fuelInPlan) {
      const gc = st.genClock || 1, manual = st.fuelGen && st.fuelGen !== 'auto', sc = Object.fromEntries(WD.scarcity(st.region).map(o => [o.res, o.cap])), capOf = it => (st.supplyCap && st.supplyCap[it] != null ? st.supplyCap[it] : sc[it] || 0);
      const rawUse = it => out.plan.raw.filter(r => r.item === it).reduce((a, r) => a + r.rate, 0), G = C.guide || require('./guide.js');
      // aşama: santral tipi + karşılayabileceği en çok MW (kaynak kapasitesi - ana planın kullandığı); manuel seçimde tek aşama, sınırsız
      const t12Share = (() => { const tot = out.plan.totals.powerMW || 1; return out.plan.rows.filter(r => { const t = G.unlockOf(G.bRec(r.machine || '')).tier; return t == null || t <= 2; }).reduce((a, r) => a + r.powerMW, 0) / tot; })();
      // Yakıtın petrol karşılığı planın kendi tariflerinden ölçülür (Diluted Fuel ile ~0,4; standart tarif 1,5): sabit 1,5 petrol dururken nükleere geçiriyordu.
      const oilRate = it => { const p = P.plan(Object.assign(base(), { targets: st.targets.concat({ item: it, rate: 1000 }), have: Object.assign({}, st.have) })), d = p.ok ? (p.raw.filter(r => r.item === 'Desc_LiquidOil_C').reduce((a, r) => a + r.rate, 0) - rawUse('Desc_LiquidOil_C')) / 1000 : 0; return !p.ok ? null : d > 0.01 ? d : 0; };
      // Yakıt Santrali: Rocket Fuel (üretilebildiği Tier'dan sonra ve açık tariflerle yapılabiliyorsa: Compacted Coal yalnız alternatif), santral başına en az yakıt ve en az bina; yoksa düz Yakıt.
      const rocket = (st.tierProfile == null || st.tierProfile >= G.altTier('Recipe_RocketFuel_C').buildTier) ? oilRate('Desc_RocketFuel_C') : null, fuelItem = rocket != null ? 'Desc_RocketFuel_C' : 'Desc_LiquidFuel_C', fuelOil = rocket != null ? rocket : oilRate('Desc_LiquidFuel_C') || oilPerFuel;
      const stages = (manual ? [st.fuelGen] : GEN_ORDER).map(gid => {
        const gen = D.machines[gid], coal = gid === 'Build_GeneratorCoal_C', f = D.genFuel.find(x => x.gen === gid && (gid !== 'Build_GeneratorFuel_C' || x.fuel === fuelItem)); if (!gen || !gen.gen || !f) return null;
        if (!manual && st.tierProfile != null) { const t = G.unlockOf(G.bRec(gid)).tier; if (t != null && t > st.tierProfile) { fuelNotes.push(`${gen.n} Tier ${t}'de açılır (profil Tier ${st.tierProfile}): atlandı.`); return null; } }
        const raw = coal ? 'Desc_Coal_C' : gid === 'Build_GeneratorFuel_C' ? 'Desc_LiquidOil_C' : null, per = raw === 'Desc_LiquidOil_C' ? f.perMin * fuelOil : f.perMin;
        const rawCap = manual || !raw || !per ? Infinity : Math.max(0, capOf(raw) - rawUse(raw)) / per * gen.gen.mw;
        // Kömür yalnız Tier 1-2 makinelerin güç payını besler (pay = o satırların MW'ı / toplam MW); sonrası Yakıt, o da yetmezse Uranyum
        const coalShare = !manual && coal ? t12Share : 1; return { gid, gen, f, rawCap, coalShare, gc };
      }).filter(Boolean);
      // Kömür gücü en çok coalMax santralin %100 hızdaki gücü kadar (kullanıcı kararı: ilk etap için 32; hız arttıkça adet düşer, %250'de 13), kalan güç Yakıttan. Yakıt santrali henüz açık değilse sınır uygulanmaz, yoksa güç açıkta kalır.
      const coalS = stages.find(x => x.gid === 'Build_GeneratorCoal_C'); if (coalS && !manual && st.coalMax != null && stages.some(x => x !== coalS)) coalS.rawCap = Math.min(coalS.rawCap, st.coalMax * coalS.gen.gen.mw);
      if (stages.length) {
        const alloc = need => { let left = need; const r = []; for (const sg of stages) { if (left <= 1e-9) break; const mw = Math.min(left, sg.rawCap, need * sg.coalShare); if (mw > 1e-9) { r.push({ sg, n: Math.max(1, Math.ceil(mw / (sg.gen.gen.mw * sg.gc) - 1e-9)), mw }); left -= mw; } } return { r, gap: Math.max(0, left) }; };
        const ext = al => { const e = []; al.r.forEach(({ sg, n }) => { e.push({ item: sg.f.fuel, rate: n * sg.f.perMin * sg.gc }); if (sg.f.water) e.push({ item: 'Desc_Water_C', rate: n * sg.f.water * sg.gc }); }); return e; };
        const tgOf = e => { const tg = {}; st.targets.concat(e).forEach(t => { tg[t.item] = (tg[t.item] || 0) + t.rate; }); return Object.entries(tg).map(([item, rate]) => ({ item, rate })); };
        const needOf = pl => Math.max(0, ((st.powerBasis === 'avg' ? pl.totals.powerMW : peakMW(pl)) + (st.extraMW || 0)) * // extraMW: LP dışındaki tüketim (su paketleme makineleri)
          (1 + st.reserve) / augK - BOOST.mw * augN - installed - ownMW(pl));
        // Santral adedi yakıt hattını, o da gücü değiştirir. Yetmediği görülen adede geri dönülmez: 57 yetmez (58 ister), 58'in hattı daha az güç çektiği için 57 yeter görünür ve hesap eksik tarafta kalabilirdi.
        const cap = a => a.r.reduce((m, { sg, n }) => m + n * sg.gen.gen.mw * sg.gc, 0), low = new Set(); let al = alloc(needOf(out.plan));
        for (let k = 0; k < 9 && al.r.length; k++) { // yalnız LP (yerleşim yok): hızlı
          const run = () => P.plan(Object.assign(base(), { targets: tgOf(ext(al)), have: Object.assign({}, st.have) })); const p2 = starter(run(), run); if (!p2.ok) { al = { r: [], gap: needOf(out.plan) }; break; }
          const a2 = alloc(needOf(p2)), d = cap(a2) - cap(al); if (Math.abs(d) < 1e-6 || d < 0 && low.has(cap(a2))) break; if (d > 0) low.add(cap(al)); al = a2;
        }
        if (!al.r.length) fuelGap = al.gap; // hiç santral konamadı: açık kırmızı uyarı olarak çıkar
        else for (let k = 0; k < 4; k++) { // son çözümün kendi gücüyle de sınanır (%1 kuralı hedefleri, dolayısıyla gücü büyütebilir)
          const o2 = solve(ext(al)); if (!o2.plan.ok) { if (!k) fuelGap = needOf(out.plan); break; }
          out = o2; fuels = al.r.map(({ sg, n }) => ({ gen: sg.gid, count: n, fuel: sg.f.fuel, clock: sg.gc, rate: n * sg.f.perMin * sg.gc, water: sg.f.water ? n * sg.f.water * sg.gc : 0 }));
          const a2 = alloc(needOf(out.plan)); fuelGap = a2.gap; if (cap(a2) <= cap(al) + 1e-6) break; al = a2;
        }
        // Rocket Fuel'in yan ürünü Compacted Coal Sink'e atılmaz: kömür santrallerinin ona yeten kadarı onu yakar. Güç aynı kalır, o kadar az kömür çıkar. start: yan ürün gelene dek yaktığı. Merkezsiz kurulumda kömür ile yan ürün ayrı fabrikalara düşebilir: orada uygulanmaz.
        const cp = st.hub !== false && fuels.find(x => x.gen === 'Build_GeneratorCoal_C'), per = f => f.perMin * cp.clock, fit = f => { const s = out.plan.surplus.find(x => x.item === f.fuel); return s ? Math.min(cp.count, Math.floor(s.rate / per(f) + 1e-9)) : 0; }, by = cp && D.genFuel.find(f => f.gen === cp.gen && f.fuel !== cp.fuel && fit(f) > 0);
        if (by) { const n = fit(by), part = (k, fuel, q) => Object.assign({}, cp, { count: k, fuel, rate: k * q, water: cp.water * k / cp.count }), coal1 = cp.rate / cp.count;
          const next = fuels.flatMap(x => (x !== cp ? [x] : [part(cp.count - n, cp.fuel, coal1), Object.assign(part(n, by.fuel, per(by)), { start: { fuel: cp.fuel, rate: n * coal1 } })].filter(p => p.count > 0)));
          const o2 = solve(next.flatMap(x => [{ item: x.fuel, rate: x.rate }].concat(x.water ? { item: 'Desc_Water_C', rate: x.water } : []))); if (o2.plan.ok && needOf(o2.plan) <= cap(al) + 1e-6) { out = o2; fuels = next; } }
        if (fuels.some(x => x.gen === 'Build_GeneratorNuclear_C') && !manual) fuelNotes.push('Kömür (Tier 1-2 payı) ve petrol yetmedi, kalan güç Uranyum santraliyle karşılandı. Atık bu planın dışında kalıyor: Nükleer Kompleks kartından Sink ya da Ficsonium modunu aç.');
      }
    }
    const fuel = fuels[0] || null; if (!fuel && (starter(out.plan, () => solve(extra, true).plan) !== out.plan || !out.res)) out = solve(extra); // santral eklenmedi
    let { plan, res, have } = out;
    OV.depotWhere(plan, res, st.depotExtra, st.depotWhere);
    M.relocate(res, st.placement);
    const unlocked = st.unlockedSchematics ? new Set(st.unlockedSchematics) : null;
    const roadmap = R.build(plan, res, { unlocked });
    roadmap.steps.forEach(s => (s.done = st.done.includes(s.id)));
    return { ok: true, state: st, plan, modules: res, roadmap, have, fuel, fuels, aug: needsSaveChoice ? 0 : augN, fuelGapMW: fuelGap, fuelNotes, needsSaveChoice, site, powerBasisMW: st.powerBasis === 'avg' ? plan.totals.powerMW : peakMW(plan) };
  }
  const summary = c => ({ powerMW: c.plan.totals.powerMW, machines: c.plan.totals.machines, raw: Object.fromEntries(c.plan.raw.map(r => [r.item, r.rate])), rows: Object.fromEntries(c.plan.rows.map(r => [r.id, r.exact])) });
  function diff(a, b) {
    const A = summary(a), B = summary(b), ch = { powerMW: B.powerMW - A.powerMW, machines: B.machines - A.machines, raw: {}, rows: {} };
    for (const k of new Set([...Object.keys(A.raw), ...Object.keys(B.raw)])) { const d = (B.raw[k] || 0) - (A.raw[k] || 0); if (Math.abs(d) > 1e-6) ch.raw[k] = d; }
    for (const k of new Set([...Object.keys(A.rows), ...Object.keys(B.rows)])) { const d = (B.rows[k] || 0) - (A.rows[k] || 0); if (Math.abs(d) > 1e-6) ch.rows[k] = { from: A.rows[k] || 0, to: B.rows[k] || 0 }; }
    return ch;
  }
  // Durumu değiştir, yeniden hesapla, farkı ver. Hata olursa eski sonuç ve eski durum korunur.
  function change(current, patch) {
    const prevState = current.state, next = migrate(Object.assign({}, prevState, typeof patch === 'function' ? patch(JSON.parse(JSON.stringify(prevState))) : patch));
    try { const c = compute(next); if (!c.ok) return { ok: false, error: c.error, kept: current }; return { ok: true, result: c, changes: diff(current, c) }; }
    catch (e) { return { ok: false, error: String(e.message || e), kept: current }; }
  }
  // Açık şematik/tarif listesi (tools/save/extract-unlocks.cjs çıktısı) -> durum. Standart tarifler her zaman planlanabilir (yol haritasında "açık değil" görünür);
  // alternatifler yalnız açık olanlarla sınırlanır.
  function applyUnlocks(state, u) {
    if (!u || u.format !== 'SatisfactoryUnlocks') throw new Error('açık şematik dosyası değil');
    const D = (g.SFData || require('../data/gamedata.js')), sch = new Set(u.schematics || []), alt = new Set(u.recipes || []);
    D.schematics.filter(x => x.t === 'Alternate' && sch.has(x.id)).forEach(x => x.rec.forEach(r => alt.add(r)));
    const st = migrate(state); st.unlockedSchematics = [...sch]; st.unlockedAlt = D.recipes.filter(r => r.alt && alt.has(r.id)).map(r => r.id);
    return st;
  }
  const exportState = st => JSON.stringify(migrate(st), null, 1);
  const importState = txt => migrate(JSON.parse(txt));
  const save = (st, store) => store.setItem(KEY, exportState(st));
  const load = store => { const t = store.getItem(KEY); return t ? importState(t) : null; };
  const api = { peakMW, ownMW, applyUnlocks, SCHEMA, KEY, blank, migrate, compute, change, diff, exportState, importState, save, load };
  g.SFCore = g.SFCore || {}; g.SFCore.freedom = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
