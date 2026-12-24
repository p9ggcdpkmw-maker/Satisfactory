// Üretim hatları: büyük bir fabrikayı (merkez) kendi içinde demir, çelik, bakır, elektronik... hatlarına ayırır. Her adım tam bir hattadır; hatlar arası geçiş `ins`/`outs` ile verilir.
// Hat, adımın ilk çıktısına göre seçilir; tabloda olmayan eşya en büyük girdisinin hattına yazılır. Durum: calculated (yalnız gruplama, plan sayıları değişmez).
(function (g) {
  const WATER = 'Desc_Water_C', EPS = 1e-6, SMALL = 10; // bu kadar adımı olan fabrika zaten okunur, bölünmez
  const TITLES = { demir: 'Demir', celik: 'Çelik ve beton', bakir: 'Bakır, tel ve kablo', aluminyum: 'Alüminyum', elektronik: 'Caterium ve elektronik', kuvars: 'Kuvars ve radyo', petrol: 'Petrol, plastik ve kauçuk', kimya: 'Kimya ve pil', paketleme: 'Paketli sıvılar', motor: 'Motor ve soğutma', sam: 'SAM ve Ficsite', kuantum: 'Kuantum', nukleer: 'Nükleer', asansor: 'Uzay Asansörü parçaları', cephane: 'Cephane ve ekipman', biyo: 'Biyokütle ve canlı', diger: 'Diğer', maden: 'Santral için maden, su ve gaz' };
  const LIST = {
    demir: 'OreIron IronIngot IronPlate IronRod IronScrew IronPlateReinforced ModularFrame', celik: 'SteelIngot SteelPipe SteelPlate SteelPlateReinforced Stone Cement ModularFrameHeavy ModularFrameFused',
    bakir: 'OreCopper CopperIngot CopperSheet CopperDust Wire Cable', aluminyum: 'OreBauxite AluminaSolution AluminumScrap AluminumIngot AluminumCasing AluminumPlate AluminumPlateReinforced',
    elektronik: 'OreGold GoldIngot HighSpeedWire CircuitBoard CircuitBoardHighSpeed HighSpeedConnector Computer ComputerSuper', kuvars: 'RawQuartz QuartzCrystal Silica DissolvedSilica CrystalOscillator ModularFrameLightweight',
    petrol: 'LiquidOil HeavyOilResidue PolymerResin PetroleumCoke Plastic Rubber Fabric LiquidFuel LiquidTurboFuel RocketFuel IonizedFuel CompactedCoal',
    paketleme: 'FluidCanister GasTank PackagedWater PackagedOil PackagedOilResidue Fuel TurboFuel PackagedRocketFuel PackagedIonizedFuel PackagedBiofuel PackagedAlumina PackagedSulfuricAcid PackagedNitricAcid PackagedNitrogenGas',
    kimya: 'Sulfur SulfuricAcid NitricAcid NitrogenGas Battery', motor: 'Rotor Stator Motor MotorLightweight CoolingSystem ElectromagneticControlRod',
    sam: 'SAMIngot SAMFluctuator FicsiteIngot FicsiteMesh', kuantum: 'DarkEnergy QuantumEnergy DarkMatter QuantumOscillator TemporalProcessor TimeCrystal Diamond SingularityCell AlienPowerFuel CrystalShard',
    nukleer: 'OreUranium UraniumCell NuclearFuelRod NonFissibleUranium PlutoniumPellet PlutoniumCell PlutoniumFuelRod Ficsonium FicsoniumFuelRod',
    asansor: Array.from({ length: 12 }, (_, i) => 'SpaceElevatorPart_' + (i + 1)).join(' ') + ' PressureConversionCube', cephane: 'Gunpowder GunpowderMK2 Filter HazmatFilter SpikedRebar Rebar_Stunshot Rebar_Spreadshot Rebar_Explosive CartridgeStandard CartridgeSmartProjectile CartridgeChaos NobeliskExplosive NobeliskGas NobeliskShockwave NobeliskNuke NobeliskCluster',
    biyo: 'GenericBiomass Biofuel LiquidBiofuel AlienProtein AlienDNACapsule'
  };
  const OF = {}; Object.entries(LIST).forEach(([l, s]) => s.split(' ').forEach(i => { OF['Desc_' + i + '_C'] = l; })); OF.BP_ItemDescriptorPortableMiner_C = 'cephane';
  // f: chain.build().factories[i] -> [{ id, title, steps, miners: [madenci sırası], ins: [{ item, name, rate, from, letter, src, back }], outs: [{ item, name, rate, to, n }], flow: [{ a, b, item, rate, back }], machines, powerMW }]
  // flow: hattın içindeki bütün akışlar; a: 's5' adım, 'm0' madenci, 'x0' ins[0]; b: adım.
  // tierOf(adım) verilirse hatlar Tier'a göre de bölünür (id 'celik:5'): her parça tek seferde kurulan iştir.
  // own(ham madde) -> { tier } verirse o madenci kendi işine ('maden:3') ayrılır: kömür santralinin yakıtı ve suyu, aynı fabrikanın makinelerini beklemeden kurulur. { step } verirse madenci o adımın işinde durur.
  // back (loops) verilirse geri dönen sıvı yalnız bağlandığı girişe gider ve o kadarı taze sıvıdan düşülür (ins[].back, outs[].n: veren adım).
  // join: bu id'ler tek parça olur (id 'secim'): seçilen işleri tek şemada gösterir.
  const empty = () => ({ title: null, steps: [], miners: [], ins: [], outs: [], flow: [], machines: 0, powerMW: 0 });
  function split(f, tierOf, own, back, join) {
    const needs = s => [...s.in, ...(s.water > EPS ? [{ item: WATER, name: 'Water', rate: s.water }] : [])], single = f.steps.length <= SMALL, of = {};
    const makers = (it, self) => f.steps.filter(s => s !== self && s.out.some(o => o.item === it));
    f.steps.forEach(s => { of['s' + s.n] = single ? 'tek' : OF[(s.out[0] || {}).item]; });
    f.steps.forEach(s => { if (of['s' + s.n]) return; const big = s.in.slice().sort((a, b) => b.rate - a.rate).map(x => OF[x.item] || (makers(x.item, s).map(p => of['s' + p.n]).find(Boolean))).find(Boolean); of['s' + s.n] = big || 'diger'; });
    if (tierOf) f.steps.forEach(s => { of['s' + s.n] += ':' + tierOf(s); }); const tOf = id => +(id.split(':')[1] || 0);
    // Madenci, ham maddesini en çok kullanan hatta durur (Tier'lı bölmede önce en erken Tier); öbür hatlar oradan alır.
    f.miners.forEach((m, k) => { const w = own && own(m.item); if (w) { of['m' + k] = w.step ? of['s' + w.step] : 'maden:' + w.tier; return; } const u = {}; f.steps.forEach(s => needs(s).forEach(x => { if (x.item === m.item) u[of['s' + s.n]] = (u[of['s' + s.n]] || 0) + x.rate; })); of['m' + k] = (Object.entries(u).sort((a, b) => tOf(a[0]) - tOf(b[0]) || b[1] - a[1])[0] || [single ? 'tek' : OF[m.item] || 'diger'])[0]; });
    if (join) Object.keys(of).forEach(k => { if (join.includes(of[k])) of[k] = 'secim'; });
    const L = {}, line = id => L[id] || (L[id] = Object.assign(empty(), { id, title: TITLES[id.split(':')[0]] || null }));
    f.miners.forEach((m, k) => { const l = line(of['m' + k]); l.miners.push(k); l.machines += m.count; l.powerMW += m.powerMW || 0; });
    f.steps.forEach(s => { const l = line(of['s' + s.n]); l.steps.push(s); l.machines += s.count; l.powerMW += s.powerMW; });
    const put = (a, key, o) => { const e = a.find(x => x.key === key); if (e) e.rate += o.rate; else a.push(Object.assign({ key }, o)); };
    const ret = (key, s, it) => (back || []).filter(b => b[key] === s.n && b.item === it), rates = a => a.reduce((x, y) => x + y.rate, 0);
    // Bir girdinin kaynakları (madenci, adım, başka fabrika) verdikleri miktar oranında paylaşılır. Burada yapılıp bir kısmı Depot'a ya da başka fabrikaya giden eşya ayrıca dışarıdan da geliyorsa, buradakinin yalnız burada harcanan payı (sends.own) sayılır.
    const kept = it => { const e = f.ins.some(i => i.item === it) && (f.sends || []).find(q => q.item === it), b = rates((back || []).filter(q => q.item === it)); return e ? Math.max(0, e.own - b) / Math.max(EPS, e.made - b) : 1; };
    f.steps.forEach(s => { const me = of['s' + s.n]; needs(s).forEach(x => { const bk = ret('to', s, x.item), left = x.rate - rates(bk), k0 = kept(x.item);
      const src = [...f.miners.map((m, k) => m.item === x.item && { nid: 'm' + k, tag: 'M' + (k + 1), rate: m.rate * k0 }), ...makers(x.item, s).map(p => ({ nid: 's' + p.n, tag: '#' + p.n, rate: (p.out.find(o => o.item === x.item).rate - rates(ret('from', p, x.item))) * k0 })), ...f.ins.filter(i => i.item === x.item).map(i => ({ letter: i.letter, rate: i.rate }))].filter(p => p && p.rate > EPS), tot = rates(src);
      [...src.map(p => Object.assign(p, { q: left * p.rate / tot })), ...bk.map(b => ({ nid: 's' + b.from, tag: '#' + b.from, rate: b.rate, q: b.rate, n: b.from }))].forEach(p => { if (!(p.q > EPS)) return; const from = p.nid ? of[p.nid] : null, bck = p.n != null, L1 = L[me], go = a => put(L1.flow, a + '|s' + s.n + '|' + x.item, { a, b: 's' + s.n, item: x.item, rate: p.q, back: bck });
        if (from === me) return go(p.nid); const key = x.item + '|' + (from || 'Fab ' + p.letter) + (bck ? '|' + p.n : '');
        put(L1.ins, key, { item: x.item, name: x.name, rate: p.q, from, letter: p.letter || null, back: bck }); const k = L1.ins.findIndex(q => q.key === key), e = L1.ins[k]; if (p.tag) (e.src = e.src || new Set()).add(p.tag); go('x' + k);
        if (from) put(L[from].outs, x.item + '|' + me + (bck ? '|' + p.n : ''), { item: x.item, name: x.name, rate: p.q, to: me, n: bck ? p.n : null }); }); }); });
    const ord = Object.keys(TITLES), rank = id => ord.indexOf(id.split(':')[0]); return Object.values(L).sort((a, b) => tOf(a.id) - tOf(b.id) || rank(a.id) - rank(b.id)).map(l => (l.ins.forEach(i => { i.src = [...(i.src || [])]; }), l));
  }
  // Kurulum sırası: bir adım, kendi tarifi + makinesi açılmadan VE girdileri üretilebilir olmadan kurulamaz (birden çok üretici varsa en erken olanı sayılır).
  // Dönen: tier['A5'] = Fab A #5'in en erken Tier'ı; byFac.A = Tier'lı split() parçaları sırayla. Aynı Tier'da, girdisi o Tier'daki başka hattan gelen hat sonra. Madenci Mk'sı sayılmaz (Mk.1 ile başlanabilir);
  // kuyu, petrol ve su çıkarıcısı sayılır: azot isteyen adım, azot kuyusu açılmadan (Tier 8) kurulamaz.
  // plants (chain grid.plants) verilirse her santral, yakıtını veren işin içindedir (iş.plants: [{ p, k, t }], k = fabrikasındaki sırası): kömür, suyu ve kömür santrali tek iştir. Yakıtı o Tier'da o fabrikada çıkmıyorsa kendi işi olur ('guc:8').
  // join('A', ['demir:5', 'celik:5']) = bu işler tek parçada: aralarındaki akış flow'dadır, ins ve outs yalnız öbür işlerle.
  // main = asıl (en güçlü) santral, mainTier = Tier'ı, fuel = yakıt zincirindeki adımlar ve ham maddeler, build = yapım malzemesini o Tier'da veren adımlar. İkisi de Tier'ında en öne gelir; onlarla aynı işte ya da daha önce duran öbür adımlar (wait) santral çalışınca açılır. back = loops().
  const guide = () => g.SFCore && g.SFCore.guide || require('./guide.js'), DATA = () => g.SFData || require('../data/gamedata.js'), openAt = id => { const t = guide().unlockOf(guide().bRec(id)).tier; return t == null ? 99 : t; }, openTier = id => (/^Build_MinerMk/.test(id || '') ? 0 : guide().recipeTier(guide().bRec(id || '')) || 0), PURITY = { impure: 0.5, normal: 1, pure: 2 };
  const sum = (a, f) => a.reduce((x, y) => x + f(y), 0), plantMW = p => p.count * p.clock * DATA().machines[p.gen].gen.mw, solid = i => (DATA().items[i] || {}).f === 'Solid';
  const madeAt = (item, facs, tier) => { const a = facs.flatMap(f => f.steps.filter(s => s.out.some(o => o.item === item)).map(s => tier[f.letter + s.n])); return a.length ? Math.min(...a) : 0; };
  // Yakıtın santrallere yettiği Tier: yakıtı iki tarif farklı Tier'larda yapıyorsa azı erken, gerisi geç gelir; santraller hepsi gelince kurulur.
  const fueledAt = (p, facs, tier) => { const at = (key, t) => sum(facs, f => sum(f.steps, s => (tier[f.letter + s.n] <= t ? sum(s[key].filter(x => x.item === p.fuel), x => x.rate) : 0))), ts = [...new Set(facs.flatMap(f => f.steps.filter(s => s.out.some(o => o.item === p.fuel)).map(s => tier[f.letter + s.n])))].sort((a, b) => a - b); return ts.find(t => at('out', t) - at('in', t) >= p.rate * (1 - 1e-6)) || ts.pop() || 0; };
  // Santral, kendisi açılmış ve yakıtı yettiği Tier'da kurulur; yakıt istemeyen güç artırıcı, yapım malzemesi üretilebildiğinde.
  const plantTier = (p, facs, tier) => Math.max(openTier(p.gen), ...(p.start ? [] : p.fuel ? [fueledAt(p, facs, tier)] : (DATA().machines[p.gen].cost || []).map(c => madeAt(c[0], facs, tier))));
  // Yan ürün yakan santral (start: { fuel, rate }) o yan ürün gelene dek kömür yakar: asıl santralden önce öbür kömür santralleriyle tek gruptur.
  const early = plants => plants.reduce((r, p) => { const x = Object.assign({}, p, p.start, { start: null }), o = x.fuel && r.find(q => q.gen === x.gen && q.fuel === x.fuel && q.factory === x.factory); if (o) ['count', 'rate', 'water'].forEach(k => { o[k] += x[k]; }); else r.push(x); return r; }, []);
  function stages(facs, plants) {
    const G = guide(), all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, s }))), by = {}, uses = {}, tier = {}, dig = {};
    facs.forEach(f => f.miners.forEach(m => { dig[m.item] = openTier(m.extractorId); }));
    all.forEach(x => { x.s.in.forEach(i => (uses[i.item] = uses[i.item] || []).push(x.k)); x.s.out.forEach(o => (by[o.item] = by[o.item] || []).push(x.k)); tier[x.k] = Math.max(openTier(x.s.machineId), G.recipeTier(x.s.id) || 0, x.s.water > EPS ? dig[WATER] || 0 : 0); });
    const first = (map, i) => { const a = (map[i] || []).map(k => tier[k]).concat(map === by && dig[i] != null ? [dig[i]] : []); return a.length ? Math.min(...a) : 0; };
    // supplyMW: nükleer santral (yalnız ek plan) atığını harcayan adımdan önce kurulmaz, yoksa atık birikir. Sıvı çıktı da Sink'e gitmez: onu harcayan ilk adım kurulana dek makine dolup durur (Heavy Oil Residue, Diluted Fuel'i bekler).
    for (let ch = true; ch;) { ch = false; all.forEach(x => { const t = Math.max(tier[x.k], ...x.s.in.map(i => first(by, i.item)), ...x.s.out.filter(o => x.s.supplyMW || !solid(o.item)).map(o => first(uses, o.item))); if (t > tier[x.k]) { tier[x.k] = t; ch = true; } }); }
    const burn = (plants || []).filter(p => p.fuel), main = burn.filter(p => !p.start).sort((a, b) => plantMW(b) - plantMW(a))[0] || null, mainTier = main ? plantTier(main, facs, tier) : null, fuel = { steps: new Set(), raws: new Set() }, own = {};
    if (main) for (let q = [main.fuel]; q.length;) { const i = q.pop(); if (dig[i] != null) fuel.raws.add(i); (by[i] || []).forEach(k => { if (fuel.steps.has(k)) return; fuel.steps.add(k); q.push(...all.find(x => x.k === k).s.in.map(y => y.item)); }); }
    const cost = p => (DATA().machines[p.gen].cost || []).map(c => c[0]), build = new Set(); if (main) for (let q = cost(main); q.length;) { const i = q.pop(); (by[i] || []).forEach(k => { if (build.has(k) || tier[k] !== mainTier) return; build.add(k); q.push(...all.find(x => x.k === k).s.in.map(y => y.item)); }); }
    early(burn).forEach(p => { if (dig[p.fuel] == null) return; const t = plantTier(p, facs, tier); [p.fuel, ...(p.water > EPS ? [WATER] : [])].forEach(i => { const k = i === WATER ? p.factory + i : i; if (dig[i] != null) own[k] = { tier: Math.min((own[k] || { tier: 99 }).tier, t) }; }); }); // su: yalnız santralin kendi fabrikasındaki çıkarıcı
    // O Tier'da açılan yakıt ham maddesi (azot), aynı fabrikada onu yakıt için kullanan adımın işinde durur.
    facs.forEach(f => fuel.raws.forEach(i => { const s = mainTier > 0 && dig[i] === mainTier && f.steps.find(x => fuel.steps.has(f.letter + x.n) && tier[f.letter + x.n] === mainTier && x.in.some(y => y.item === i)); if (s) own[f.letter + '|' + i] = { step: s.n }; }));
    const back = loops(facs, tier), burns = p => (p.start || p).fuel, set = (plants || []).map(p => ({ p, t: plantTier(p, facs, tier) }));
    const powName = a => { const n = [...new Set(a.filter(x => x.p.fuel).map(x => DATA().items[burns(x.p)].n.replace(/ \(.*\)$/, '')))], aug = a.some(x => !x.p.fuel); return '⚡ ' + (n.length ? n.join(' ve ') + ' santrali' + (aug ? ' ve güç artırıcı' : '') : 'Güç artırıcı'); };
    const byFac = {}, cut = {}, wait = new Set(); facs.forEach(f => { const key = s => f.letter + s.n; cut[f.letter] = ids => split(f, s => tier[key(s)], i => own[f.letter + '|' + i] || own[i === WATER ? f.letter + i : i], back.filter(b => b.letter === f.letter), ids); const left = cut[f.letter]().map(l => Object.assign(l, { tier: +(l.id.split(':')[1] || 0), title: l.title || f.name, plants: [] })), out = byFac[f.letter] = [];
      const gives = (l, i) => l.miners.some(k => f.miners[k].item === i) || l.steps.some(s => s.out.some(o => o.item === i)), own1 = t => left.find(l => l.id === 'guc:' + t) || left[left.push(Object.assign(empty(), { id: 'guc:' + t, tier: t, plants: [] })) - 1];
      set.filter(x => x.p.factory === f.letter).map((x, k) => Object.assign({ k }, x)).sort((a, b) => !a.p.fuel - !b.p.fuel).forEach(x => { (left.find(l => l.tier === x.t && (x.p.fuel ? gives(l, burns(x.p)) : l.plants.length)) || own1(x.t)).plants.push(x); });
      left.sort((a, b) => a.tier - b.tier).forEach(l => { const n = powName(l.plants); if (l.plants.length) l.title = !l.steps.some(s => !fuel.steps.has(key(s))) ? n : n + ', ' + l.title; else if (/^maden:/.test(l.id)) l.title = l.miners.map(k => f.miners[k].name.replace(/ \(.*\)$/, '')).join(' ve '); });
      const lead = l => l.plants.length || /^maden:/.test(l.id) || (main && l.tier === mainTier && (l.steps.some(s => fuel.steps.has(key(s)) || build.has(key(s))) || l.miners.some(k => fuel.raws.has(f.miners[k].item) && dig[f.miners[k].item] === mainTier)));
      const needs = (x, y) => x.ins.some(i => !i.back && i.from === y.id) || x.plants.some(q => (q.p.fuel ? [burns(q.p)] : []).concat(cost(q.p)).some(i => gives(y, i)));
      while (left.length) { const t = left[0].tier, n = left.map(x => x.tier > t ? Infinity : left.filter(y => y !== x && y.tier === t && needs(x, y)).length - (lead(x) ? 1e3 : 0)); out.push(left.splice(n.indexOf(Math.min(...n)), 1)[0]); }
      const end = out.findIndex(l => l.plants.some(x => x.p === main)); out.forEach((l, k) => { if (main && l.tier === mainTier && (k <= end || (end < 0 && lead(l)))) l.steps.forEach(s => { if (!fuel.steps.has(key(s)) && !build.has(key(s))) wait.add(key(s)); }); }); });
    const join = (letter, ids) => Object.assign(cut[letter](ids).find(l => l.id === 'secim') || empty(), { id: ids.join('+'), ids, plants: byFac[letter].filter(j => ids.includes(j.id)).flatMap(j => j.plants) });
    return { tier, byFac, join, main, mainTier, fuel, build, wait, back };
  }
  // Güç sırası. Asıl santral geç açılır; yakıt zinciri kurulana dek yalnız küçük santraller (kömür) vardır. Ondan önce kurulan her adım yalnız o günkü işe (kendi Depot payı + kurulu adımların girdisi) yetecek adet ve hızda kurulursa küçük santraller yeter.
  // o: { targets: { eşya: /dk }, peak: adım -> tepe/ortalama güç, installed: kayıttaki santral gücü (MW), extra: tren ve pompa gibi ek yük (MW), pump: onun asıl santralden önce de çalışan payı (Tier 3'ten itibaren), minerClock: en yüksek madenci hızı }
  // Dönen: tier = asıl santralin Tier'ı (0: kurulu güç zaten yeter, her şey baştan asıl hızında kurulur), first['A1'] = { n, clock } (o güne dek adet ve hız; null: iş yok), raw[ham madde] = o günkü ihtiyaç /dk, need[t] / have[t] = Tier t bitince gereken en yüksek / kurulu güç (MW),
  // fed[t] = Tier t'de yakıtı gelen ham madde (kömür) santrali sayısı: madencinin tek çıkışına o gün açık en hızlı bant takılır (Tier 3'te Mk.2, 120/dk). Asıl santralden önceki Tier'larda need ve have o günkü Miner ve bantla hesaplanır.
  // full = hepsi baştan asıl hızında kurulsaydı asıl santralden hemen önce gerekecek güç. Durum: calculated.
  // start = { frac, plants, needMW, steps: { adım: { n, clock } }, raws: { ham madde: asıl hızının payı } }: yakıt zincirini eldeki güçle ilk çalıştırma ve onun beslediği santraller; raws yalnız ilk kez o gün açılan madenler. Zincirin yeni adımları first'e de yazılır. startGap: start yoksa en kısık başlangıç için eksik güç (MW).
  function ramp(facs, S, plants, o) {
    o = o || {}; const M = DATA().machines, T = S.main ? S.mainTier : 0, tg = o.targets || {}, pk = o.peak || (() => 1), miners = facs.flatMap(f => f.miners.map(m => Object.assign({ l: f.letter }, m))), all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, l: f.letter, s, t: S.tier[f.letter + s.n], mw: s.powerMW * pk(s) }))), on = all.filter(x => x.t < T || (T && S.build.has(x.k))), at = ps => ps.map(p => ({ p, t: plantTier(p, facs, S.tier) })), late = at(plants), soon = at(early(plants)), gens = t => (t < T ? soon : late).filter(x => x.t <= t);
    // steps adımlarının ve burn santrallerinin çektiği eşya ve su; f: adım -> çalışma payı. useAt: Tier t bitince kurulu olanlar
    const useOf = (steps, burn, f) => { const n = {}, add = (i, v) => { n[i] = (n[i] || 0) + v; }, wet = (l, v) => { add(WATER, v); add(l + WATER, v); }; burn.forEach(({ p, k }) => { add(p.fuel, p.rate * k); wet(p.factory, (p.water || 0) * k); }); steps.forEach(x => { x.s.in.forEach(i => add(i.item, i.rate * f(x))); wet(x.l, (x.s.water || 0) * f(x)); }); return n; }; // su her fabrikada ayrı çıkar: toplamı WATER, fabrikanınki harf + WATER
    const burnAt = (t, run) => gens(t).filter(x => x.p.fuel).map(({ p }) => ({ p, k: run ? run(p, t) : 1 })), useAt = (t, f, run) => useOf(all.filter(x => x.t <= t), burnAt(t, run), f), dug = new Set(miners.map(m => m.item));
    // Yalnız burn santrallerine ve Depot payına yetecek çalışma: her adımın payı, makine adedi, hızı ve gücü (null: iş yok)
    const least = (steps, burn) => { const d = {}, duty = x => d[x.k], madeOf = f => { const n = {}; steps.forEach(x => x.s.out.forEach(q => { n[q.item] = (n[q.item] || 0) + q.rate * f(x); })); return n; }, cap = madeOf(() => 1), full = useOf(steps, burn, () => 1); steps.forEach(x => { d[x.k] = 0; });
      // Sıvı fazlası Sink'e gidemez: onu harcayan adım en az üretildiği kadar çalışır (Silica için çalışan Alumina Solution, Aluminum Scrap'i de çalıştırır).
      for (let ch = true, it = 0; ch && it < 1e3; it++) { ch = false; const n = useOf(steps, burn, duty), m = madeOf(duty); steps.forEach(x => { const v = Math.min(1, Math.max(0, ...x.s.out.map(q => ((n[q.item] || 0) + (tg[q.item] || 0)) / cap[q.item]), ...x.s.in.map(i => (solid(i.item) || dug.has(i.item) || !((m[i.item] || 0) > n[i.item] + EPS) ? 0 : d[x.k] + (m[i.item] - n[i.item]) / full[i.item])))); if (v > d[x.k] + 1e-11) { d[x.k] = v; ch = true; } }); } // döngüde (Recycled Rubber/Plastic) erken durma, her turda biriken açık bırakırdı
      const first = {}, mw = {}; steps.forEach(x => { const s = x.s, e = M[s.machineId].exp || 1.321929, tail = s.count > s.full ? s.clockLast * s.clock : 0, q = (s.full * s.clock + tail) * d[x.k]; mw[x.k] = 0; if (!(q > EPS)) { first[x.k] = null; return; }
        const n = Math.max(1, Math.ceil(q / s.clock - 1e-9)), clock = Math.max(0.01, q / n); first[x.k] = { n, clock }; mw[x.k] = x.mw * n * Math.pow(clock, e) / (s.full * Math.pow(s.clock, e) + Math.pow(tail, e)); }); return { duty, first, mw }; };
    const { duty, first, mw: mw1 } = least(on, burnAt(T - 1)), full = useAt(T - 1, () => 1); if (T) S.wait.forEach(k => { first[k] = null; });
    // Madenciler: ihtiyaca yeten kadar bina (asıl hızında); Sink fabrikanın ilk adımıyla (Tier 2'den itibaren)
    const dig1 = (m, n) => (m.powerMW && m.rate > EPS ? m.powerMW * Math.min(1, Math.ceil((n[m.item === WATER ? m.l + WATER : m.item] || 0) / m.rate * m.count - 1e-6) / m.count) : 0), dig = n => sum(miners, m => dig1(m, n)), sinks = t => sum(facs, f => (f.sink && t >= 2 && f.steps.some(s => S.tier[f.letter + s.n] <= t) ? f.sink.powerMW : 0)), pump = t => (t >= 3 ? o.pump || 0 : 0), need = [], have = [], fed = [];
    // Tier t'nin donanımı: açık olanların en hızlısı; spots: ham maddenin düğümleri, %100 hızda ve en çok kaç /dk verir
    const best = (re, rate, t) => Object.keys(M).filter(k => re.test(k) && openAt(k) <= t).map(k => M[k]).sort((a, b) => rate(b) - rate(a))[0], spots = (m, t) => { const belt = best(/^Build_ConveyorBeltMk/, x => x.perMin, t).perMin, d = best(/^Build_MinerMk/, x => x.ex.perMin, t); return (solid(m.item) && m.where || []).map(w => { const full = d.ex.perMin * (PURITY[w.purity] || 1); return { d, full, max: Math.min(belt, full * (o.minerClock || 2.5)) }; }).sort((a, b) => b.full - a.full); };
    const run = (p, t) => { const s = t < T ? miners.filter(m => m.item === p.fuel).flatMap(m => spots(m, t)) : []; return s.length ? Math.min(p.count, Math.max(0, Math.floor((sum(s, x => x.max) - (useAt(t, duty, () => 0)[p.fuel] || 0)) / (p.rate / p.count) + 1e-9))) / p.count : 1; };
    const digNow = (n, t) => sum(miners, m => { const s = spots(m, t); if (!s.length) return dig1(m, n); return sum(s, x => { const v = Math.min(n[m.item] || 0, x.max); n[m.item] -= v; return v > EPS ? x.d.mw * Math.pow(v / x.full, x.d.exp || 1.321929) : 0; }); });
    for (let t = 0; t <= 9; t++) { const up = gens(t), b = up.map(x => M[x.p.gen].boost && { n: x.p.count, b: M[x.p.gen].boost }).filter(Boolean);
      have[t] = (sum(up.filter(x => x.p.fuel), x => plantMW(x.p) * run(x.p, t)) + sum(all.filter(x => x.t <= t), x => x.s.supplyMW || 0) + (o.installed || 0) + sum(b, x => x.n * x.b.mw)) * (1 + sum(b, x => x.n * x.b.pct)); fed[t] = Math.round(sum(up.filter(x => solid(x.p.fuel)), x => x.p.count * run(x.p, t)));
      need[t] = t < T ? sum(all.filter(x => x.t <= t), x => mw1[x.k]) + digNow(useAt(t, duty, run), t) + sinks(t) + pump(t) : sum(all.filter(x => x.t <= t), x => x.mw) + dig(useAt(t, () => 1)) + sinks(t) + (o.extra || 0); }
    const all1 = T > 0 ? sum(on, x => x.mw) + dig(full) + sinks(T - 1) + pump(T - 1) : 0; if (T > 0 && all1 <= have[T - 1]) return ramp(facs, Object.assign({}, S, { main: null }), plants, o); // kurulu güç (save) hepsine yetiyor: azaltmaya gerek yok
    const raw = T > 0 ? useAt(T - 1, duty) : {}; let start = null, startGap = 0;
    if (T > 0) { const fuel = all.filter(x => S.fuel.steps.has(x.k)), set = on.concat(fuel.filter(x => x.t >= T)), fresh = miners.filter(m => S.fuel.raws.has(m.item) && !(raw[m.item] > EPS));
      for (const frac of [1, 0.5, 0.25, 0.1, 0.05, 0.02]) { const burn = burnAt(T - 1).concat({ p: S.main, k: frac }), x = least(set, burn), use = useOf(set, burn, x.duty), share = m => Math.min(1, (use[m.item] || 0) / m.rate);
        const needMW = sum(set, y => x.mw[y.k]) + dig(Object.assign({}, use, Object.fromEntries(fresh.map(m => [m.item, 0])))) + sum(fresh, m => (m.powerMW || 0) * Math.pow(share(m), 1.321929)) + sinks(T - 1) + pump(T - 1); startGap = Math.max(0, needMW - have[T - 1]); if (startGap > 0) continue; // eski madenciler Mk.3'e yükseltilmiş sayılır, yenileri kısık hızda
        start = { frac, plants: Math.max(1, Math.floor(frac * S.main.count)), needMW, steps: Object.fromEntries(fuel.map(y => [y.k, x.first[y.k]])), raws: Object.fromEntries(fresh.map(m => [m.item, share(m)])) }; fuel.forEach(y => { if (y.t >= T) first[y.k] = x.first[y.k]; }); break; } }
    return { tier: T, first, raw, need, have, fed, full: all1, start, startGap };
  }
  // Sıvı yan ürün geri dönüyorsa (Aluminum Scrap'in suyu), taze sıvı boruyu doldurursa yan ürünü veren makine durur. Çözüm: yan ürün tek bir adımın girişine bağlanır, o girişin taze borusu Valve ile kalan kadara sınırlanır.
  // Seçilen adım, yan ürünün hepsini alabilen ve ondan geç kurulmayan adımdır: önce yan ürünü verenin girdisini yapan (Alumina Solution), yoksa en çok çeken. tier: stages().tier
  // Dönen: [{ letter, item, rate, from, to, take, fresh }]: from, to adım numarası; take: o girişe dönen toplam, fresh: Valve ayarı (ikisi de tam hızda).
  function loops(facs, tier) {
    return facs.flatMap(f => { const T = s => (tier ? tier[f.letter + s.n] : 0), got = {}, key = (s, i) => s.n + '|' + i, useOf = (s, i) => (i === WATER ? s.water || 0 : (s.in.find(x => x.item === i) || { rate: 0 }).rate), out = [];
      f.steps.forEach(s => [...s.out.slice(1).filter(q => !solid(q.item)), ...(s.waterOut > EPS ? [{ item: WATER, rate: s.waterOut }] : [])].forEach(q => { if (!f.miners.some(m => m.item === q.item) && !f.steps.some(x => x.out[0].item === q.item)) return; // başka kaynağı yoksa dolduracak taze sıvı da yok
        const c = f.steps.filter(x => T(x) <= T(s) && useOf(x, q.item) - (got[key(x, q.item)] || 0) >= q.rate - EPS), near = x => (x === s ? 2 : x.out.some(o => s.in.some(i => i.item === o.item)) ? 1 : 0), to = c.sort((a, b) => near(b) - near(a) || useOf(b, q.item) - useOf(a, q.item))[0]; if (!to) return;
        got[key(to, q.item)] = (got[key(to, q.item)] || 0) + q.rate; out.push({ letter: f.letter, item: q.item, rate: q.rate, from: s.n, to: to.n, use: useOf(to, q.item) }); }));
      return out.map(x => ({ letter: x.letter, item: x.item, rate: x.rate, from: x.from, to: x.to, take: got[x.to + '|' + x.item], fresh: x.use - got[x.to + '|' + x.item] })); });
  }
  // Birbirini besleyen adımlar (Recycled Rubber, Recycled Plastic) ham maddeden kendi kendine başlayamaz: ilk çalıştırmada elle bir miktar konur ve döngüye giden hat hep önce beslenir (dışarı eşit bölünürse döngü söner; zaman benzetimiyle görüldü).
  // Dönen: [{ item, by, into: 'B5', steps: ['B4', 'B5'], recipe }]; by: tohumu döngünün dışından veren adım (Residual Rubber; yoksa null, elle konur), into: elle konacak makine, recipe: tohumu ham maddeden yapan standart tarif (yoksa null). Az sayıda tohum: her turda takılan adımların en çoğunu açan katı eşya.
  function seeds(facs) {
    const every = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, i: s.in.map(x => x.item), o: s.out.map(x => x.item) }))), raw = [WATER, ...facs.flatMap(f => f.miners.map(m => m.item))], out = [];
    const after = x => { const seen = new Set(), q = [x]; while (q.length) { const a = q.pop(); every.forEach(y => { if (!seen.has(y) && y.i.some(i => a.o.includes(i))) { seen.add(y); q.push(y); } }); } return seen; }, twin = x => every.filter(y => y !== x && y.o[0] === x.o[0]), aid = every.filter(x => x.o.length === 1 && twin(x).length && !after(x).has(x) && twin(x).some(y => after(y).has(y))), all = every.filter(x => !aid.includes(x)); // aid: döngüdeki bir eşyayı dışarıdan da yapanlar; onlarsız ne takılıyor, ona bakılır
    const open = extra => { const ok = new Set(raw.concat(extra)); for (let ch = true; ch;) { ch = false; all.forEach(x => { if (x.i.every(i => ok.has(i))) x.o.forEach(o => { if (!ok.has(o)) { ok.add(o); ch = true; } }); }); } return ok; };
    const reach = (a, b) => { const seen = new Set([a]), q = [a]; while (q.length) { const x = q.pop(); all.forEach(y => { if (!seen.has(y) && y.i.some(i => x.o.includes(i))) { seen.add(y); q.push(y); } }); } return seen.has(b); };
    for (;;) { const ok = open(out.map(x => x.item)), stuck = all.filter(x => !x.i.every(i => ok.has(i))), made = new Set(all.flatMap(x => x.o)), c = [...new Set(stuck.flatMap(x => x.i))].filter(i => !ok.has(i) && made.has(i) && solid(i)); if (!c.length) break;
      const give = i => aid.find(x => x.o[0] === i && x.i.every(j => ok.has(j))); // dışarıdan yapılabilen eşya önce: döngüyü o başlatır
      const item = c.map(i => [i, open(out.map(x => x.item).concat(i)).size, give(i) ? 1 : 0]).sort((a, b) => b[2] - a[2] || b[1] - a[1])[0][0], ring = all.filter(x => x.o.includes(item)).flatMap(m => all.filter(x => reach(m, x) && reach(x, m))), std = DATA().recipes.find(r => !r.alt && r.o[0][0] === item && r.i.every(([i]) => raw.includes(i)));
      const now = open(out.map(x => x.item).concat(item)), into = ring.find(x => x.i.includes(item) && x.i.every(i => ok.has(i) || i === item)) || ring.find(x => x.i.includes(item) && x.i.every(i => now.has(i))); const by = give(item); out.push({ item, by: by ? by.k : null, into: into ? into.k : null, steps: [...new Set(ring.map(x => x.k))], recipe: std ? std.n : null }); }
    return out;
  }
  // Plan oyun sonu içindir, ilk Tier'ları beslemez: milestone'ların ve Uzay Asansörü fazlarının istediği bazı eşyalar planda ancak sonraki Tier'larda üretilir. O zamana dek onları oyuncunun başlangıç üssü yapar.
  // done: save'de açılmış şematikler (yoksa boş). Dönen: [{ item, need, tier }]; need: ilk istendiği Tier, tier: planda ilk üretildiği Tier.
  function late(facs, tier, done) {
    const has = new Set(done || []), M = DATA().schematics.filter(m => m.t === 'Milestone'), top = Math.max(0, ...M.filter(m => has.has(m.id)).map(m => m.tier)), need = {}, at = {}, ask = (i, t) => { need[i] = Math.min(i in need ? need[i] : 99, t); };
    M.forEach(m => { if (!has.has(m.id)) m.cost.forEach(c => ask(c[0], m.tier)); });
    (g.SFSpaceElevator || require('../data/space-elevator.js')).PHASES.forEach(p => { const t = +(/^Tier (\d+)/.exec(p.unlocks) || [])[1]; if (t > top) Object.keys(p.cost).forEach(i => ask(i, t - 1)); }); // faz, açtığı Tier'dan önce teslim edilir
    facs.forEach(f => f.steps.forEach(s => s.out.forEach(o => { at[o.item] = Math.min(o.item in at ? at[o.item] : 99, tier[f.letter + s.n]); })));
    return Object.keys(need).filter(i => at[i] > need[i]).map(i => ({ item: i, need: need[i], tier: at[i] })).sort((a, b) => a.tier - b.tier || a.need - b.need);
  }
  const api = { split, stages, ramp, loops, seeds, late, plantTier, early, TITLES, OF };
  g.SFCore = g.SFCore || {}; g.SFCore.lines = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
