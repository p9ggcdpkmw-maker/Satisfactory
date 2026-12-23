// İşletme katmanı: Depot stok akışı, Uzay Asansörü ilerlemesi, kurulu fabrika denetimi, senaryo karşılaştırma.
// Oyun içi sayı UYDURMAZ: aşama gereksinimleri ve yükleme hızı Docs'ta yok, kullanıcı girer (durum: manual).
(function (g) {
  const C = g.SFCore || {};
  const F = C.freedom || require('./freedom.js');
  const EPS = 1e-9;

  // Depot: stock {item: adet}, net {item: +/-/dk} (fazla +, açık -), limit {item: üst sınır} (kullanıcı girer, yoksa sınırsız).
  function depot(stock, net, minutes, limit) {
    limit = limit || {};
    const out = {};
    for (const i of new Set([...Object.keys(stock || {}), ...Object.keys(net || {})])) {
      const s0 = (stock || {})[i] || 0, r = (net || {})[i] || 0, cap = limit[i] == null ? Infinity : limit[i];
      const raw = s0 + r * minutes, end = Math.min(cap, Math.max(0, raw));
      out[i] = { start: s0, rate: r, end, emptyAtMin: r < -EPS ? s0 / -r : null, fullAtMin: r > EPS && cap < Infinity ? Math.max(0, (cap - s0) / r) : null,
        shortage: raw < 0 ? -raw : 0, wasted: raw > cap ? raw - cap : 0, status: 'calculated' };
    }
    return out;
  }

  // Uzay Asansörü: phases [{name, parts:{item:adet}}] kullanıcı girer; delivered {item:adet}; ratePerMin {item:/dk} plan üretimi.
  function elevator(phases, delivered, ratePerMin) {
    delivered = delivered || {}; ratePerMin = ratePerMin || {};
    if (!Array.isArray(phases) || !phases.length) return { ok: false, error: 'aşama gereksinimleri yok: Docs\'ta bulunamadı, elle girilmeli', status: 'unknown' };
    const pool = Object.assign({}, delivered);
    const res = phases.map(p => {
      const rem = {}; let etaMin = 0, done = true;
      for (const [i, need] of Object.entries(p.parts)) {
        const have = Math.min(need, pool[i] || 0); pool[i] = (pool[i] || 0) - have;
        const left = need - have; rem[i] = left;
        if (left > EPS) { done = false; const r = ratePerMin[i] || 0; etaMin = Math.max(etaMin, r > EPS ? left / r : Infinity); }
      }
      return { name: p.name, done, remaining: rem, etaMin: done ? 0 : etaMin, status: 'manual' };
    });
    return { ok: true, phases: res, current: res.findIndex(p => !p.done), status: 'manual' };
  }

  // Denetim: built {tarifId: kurulu makine adedi}. Sertifika yalnız tam sayı makine yeterliyse; yanlış tarif ayrı gösterilir.
  function audit(plan, built) {
    built = built || {};
    const rows = plan.rows.map(r => {
      const have = built[r.id] || 0, need = r.stack.machines, ratio = have * (r.clock || 1) / r.exact;
      const verdict = have >= need ? 'Certified' : (have > 0 && ratio >= 0.9) ? 'Warning' : 'Failed';
      return { id: r.id, name: r.name, need, have, ratio, verdict, note: verdict === 'Certified' ? (have > need ? `${have - need} fazla makine` : '') : `${need - have} makine eksik` };
    });
    const known = new Set(plan.rows.map(r => r.id));
    const unplanned = Object.keys(built).filter(i => !known.has(i) && built[i] > 0).map(id => ({ id, have: built[id], verdict: 'Warning', note: 'planda yok' }));
    const verdict = rows.some(r => r.verdict === 'Failed') ? 'Failed' : (rows.some(r => r.verdict === 'Warning') || unplanned.length) ? 'Warning' : 'Certified';
    return { verdict, rows, unplanned, status: 'calculated', scope: 'yalnız makine adedi (bağlantı/bant denetimi yok)' };
  }

  // Senaryo: temel durum + yama listesi → her biri için özet ve temele göre fark. Hata veren senaryo atlanır, nedeni yazılır.
  function scenarios(state, variants) {
    const base = F.compute(state);
    if (!base.ok) return { ok: false, error: base.error };
    const out = Object.entries(variants).map(([name, patch]) => {
      const r = F.change(base, patch);
      return r.ok ? { name, ok: true, powerMW: r.result.plan.totals.powerMW, machines: r.result.plan.totals.machines, changes: r.changes } : { name, ok: false, error: r.error };
    });
    return { ok: true, base: { powerMW: base.plan.totals.powerMW, machines: base.plan.totals.machines }, scenarios: out };
  }

  // Formül izi: bir plan satırının sayıları nasıl çıktı (tarif süresi, makine başına hız, adet, güç). Her adım {label, formula, value, status}.
  function trace(plan, row) {
    const D = g.SFData || require('../data/gamedata.js'), MC = C.machine || require('./machine.js'), r = D.recipes.find(x => x.id === row.id);
    if (!r) return [];
    const k = 60 / r.t, am = { outMult: row.outMult || 1, powerMult: MC.boost(r.m, row.sloops || 0).powerMult }, mix = row.sloops && row.sloopN < row.stack.machines ? ` (${row.sloopN} makinede; çarpan ortalama)` : '', out = r.o[0], per = out[1] * k * am.outMult, p = MC.recipePower(r), st = plan.status;
    const f = n => +n.toFixed(4);
    return [
      { label: 'Tarif', formula: `${r.t} sn çevrim → dakikada ${f(k)} çevrim`, value: f(k), status: D.meta.status },
      { label: 'Makine başına çıktı', formula: `${out[1]} × ${f(k)}${am.outMult !== 1 ? ` × Somersloop ${f(am.outMult)}${mix}` : ''}`, value: f(per), status: D.meta.status },
      { label: 'Makine adedi (kesirli)', formula: `${f(row.outputs[0].rate)}/dk ÷ ${f(per)}/dk (planlayıcı doğrusal programdan seçti)`, value: f(row.exact), status: 'calculated' },
      { label: 'Fiziksel yapı', formula: `${row.stack.full} tam + ${row.stack.frac ? 'kalan %' + f(row.stack.frac * 100) + ' saat hızında 1' : '0'} (saat %${f(row.clock * 100)})`, value: row.stack.machines, status: 'calculated' },
      { label: 'Güç', formula: `${f(p.avg)} MW${p.variable ? ' (ortalama, değişken güç)' : ''} × güç çarpanı ${plan.opts.powerMult}${am.powerMult !== 1 ? ` × Somersloop ${am.powerMult}${mix}` : ''}, kısmi makine ∝ saat^${f(MC.EXP_PROD)}`, value: f(row.powerMW), status: p.variable ? 'estimated' : st }
    ];
  }

  // Kayıtlı senaryolar: durum anlık görüntüleri; her biri yeniden hesaplanıp özetlenir (hata veren atlanır, nedeni yazılır).
  function compareSaved(saved) {
    return Object.entries(saved || {}).map(([name, st]) => {
      try { const c = F.compute(st); return c.ok ? { name, ok: true, powerMW: c.plan.totals.powerMW, machines: c.plan.totals.machines, raw: Object.fromEntries(c.plan.raw.map(r => [r.item, r.rate])) } : { name, ok: false, error: c.error }; }
      catch (e) { return { name, ok: false, error: String(e.message || e) }; }
    });
  }

  // Tarif önerisi: bir ürünün her tarif seçeneği (o tarif ZORLANARAK) aynı hızda planlanır; amaç ağırlıklarıyla maliyet karşılaştırılır.
  // Öneri = en ucuz seçenek; kullanıcı istediğini seçebilir, seçilenin önerilene farkı gösterilir. Tier rozeti yalnız bilgi (SFTiers), kural değil.
  function recommend(state, item, rate) {
    const D = g.SFData || require('../data/gamedata.js'), WD = C.world || require('./world.js'), T = (g.SFTiers || require('../data/tiers.js')).tiers;
    const wts = state.objective === 'scarce' || state.objective === 'best' ? Object.assign(WD.resourceWeights(state.region), state.weights || {}) : Object.assign({ Desc_Water_C: 0.05 }, state.weights || {});
    const cands = D.recipes.filter(r => r.o[0][0] === item && D.machines[r.m].kind === 'production' && !(state.standardOnly && r.alt) && !(state.forbid || []).includes(r.id) && (!r.alt || !state.unlockedAlt || state.unlockedAlt.includes(r.id)));
    const opts = [], wcost = raw => raw.reduce((x, o) => x + (wts[o.item] == null ? 1 : wts[o.item]) * o.rate, 0), ctx = state.targets && state.targets.length;
    cands.forEach(r => {
      const lock = Object.assign({}, state.locks, { [item]: r.id });
      const c = F.compute(Object.assign({}, state, { targets: [{ item, rate }], locks: lock, have: {}, rejected: [] }));
      if (!c.ok) return;
      const raw = c.plan.raw;
      const o = { id: r.id, name: r.n, alt: !!r.alt, tier: r.alt ? T[r.n.replace(/^Alternate: /, '')] || null : null, cost: wcost(raw), solid: raw.filter(x => x.item !== 'Desc_Water_C').reduce((x, y) => x + y.rate, 0), water: (raw.find(x => x.item === 'Desc_Water_C') || { rate: 0 }).rate, machines: c.plan.totals.machines, powerMW: c.plan.totals.powerMW, planCost: null };
      if (ctx) { const full = F.compute(Object.assign({}, state, { locks: lock })); if (full.ok) { o.planCost = wcost(full.plan.raw); o.planSolid = full.plan.raw.filter(x => x.item !== 'Desc_Water_C').reduce((x, y) => x + y.rate, 0); o.planMachines = full.plan.totals.machines; o.planPowerMW = full.plan.totals.powerMW; } }
      opts.push(o);
    });
    // Öneri bağlamı: gerçek hedefler varsa TÜM PLANIN maliyeti (seçilen oyun sonu eşyalarına göre), yoksa ürünün tek başına maliyeti. Tek başına sütunları ayrıca kalır.
    const useCtx = ctx && opts.length && opts.every(o => o.planCost != null), key = o => (useCtx ? o.planCost : o.cost);
    opts.sort((a, b) => key(a) - key(b));
    const best = opts[0], alone = opts.reduce((m, o) => (o.cost < m.cost ? o : m), opts[0] || { cost: 0 });
    opts.forEach(o => { o.best = o === best; o.bestAlone = o === alone; o.vsBestPct = best && key(best) > 0 ? (key(o) / key(best) - 1) * 100 : 0; o.vsAlonePct = alone && alone.cost > 0 ? (o.cost / alone.cost - 1) * 100 : 0; });
    return { item, rate, context: useCtx ? 'plan' : 'alone', bestId: best ? best.id : null, options: opts, status: 'calculated' };
  }

  // "Şu alternatif tarifi aç" önerisi: save'den açık alternatifler biliniyorsa (state.unlockedAlt dizi), hepsi açık olsaydı planın kullanacağı KAPALI
  // alternatifleri bulur; her birinin tek başına açılması halinde amaç ağırlıklı hammadde maliyeti ne kadar düşer hesaplar. Kullanıcı reddederse
  // (state.forbid'e eklenir) öneri kalkar ve plan tarifsiz yeniden hesaplanır. Durum: calculated (hesap; oyunda ölçülmedi).
  function suggestUnlocks(state, opts) {
    opts = opts || {};
    const D = g.SFData || require('../data/gamedata.js'), WD = C.world || require('./world.js');
    if (!Array.isArray(state.unlockedAlt)) return { ok: false, error: 'açık tarif listesi yok (save okunmadı)', status: 'unknown', items: [] };
    const wts = state.objective === 'scarce' || state.objective === 'best' ? Object.assign(WD.resourceWeights(state.region), state.weights || {}) : Object.assign({ Desc_Water_C: 0.05 }, state.weights || {});
    const wcost = raw => raw.reduce((x, o) => x + (wts[o.item] == null ? 1 : wts[o.item]) * o.rate, 0);
    const base = F.compute(state);
    if (!base.ok) return { ok: false, error: base.error, status: 'calculated', items: [] };
    const open = new Set(state.unlockedAlt), c0 = wcost(base.plan.raw);
    const all = F.compute(Object.assign({}, state, { unlockedAlt: null }));
    if (!all.ok) return { ok: true, base: { cost: c0 }, items: [], status: 'calculated' };
    const cand = all.plan.rows.filter(r => r.alt && !open.has(r.id) && !(state.forbid || []).includes(r.id)).map(r => r.id);
    const R = Object.fromEntries(D.recipes.map(r => [r.id, r]));
    const items = [];
    cand.forEach(id => {
      const c = F.compute(Object.assign({}, state, { unlockedAlt: [...open, id] }));
      if (!c.ok) return;
      const c1 = wcost(c.plan.raw), pct = c0 > 0 ? (1 - c1 / c0) * 100 : 0;
      if (pct < (opts.minPct == null ? 0.5 : opts.minPct)) return;
      const sch = D.schematics.find(x => x.t === 'Alternate' && x.rec.includes(id));
      items.push({ id, name: R[id].n, schematic: sch ? sch.id : null, savingPct: pct, machinesDelta: c.plan.totals.machines - base.plan.totals.machines, powerDeltaMW: c.plan.totals.powerMW - base.plan.totals.powerMW, status: 'calculated' });
    });
    items.sort((a, b) => b.savingPct - a.savingPct);
    return { ok: true, base: { cost: c0, machines: base.plan.totals.machines, powerMW: base.plan.totals.powerMW }, items, status: 'calculated' };
  }

  // Bağlantı denetimi (save'den, SFCore.network ile çıkarılan b.net): port bağlı mı, girdi eşyası bağlı üreticilerden/dış kaynaktan gelebiliyor mu,
  // ilk bant/boru hızı yeter mi. Ayırıcı/birleştirici mantığı yorumlanmaz ("ulaşılabilir" = bağlı bir yol var). Durum: calculated.
  function connections(buildings) {
    const D = g.SFData || require('../data/gamedata.js'), R = Object.fromEntries(D.recipes.map(r => [r.id, r]));
    const solid = i => D.items[i] && D.items[i].f === 'Solid';
    const res = { machines: 0, certified: 0, warning: 0, failed: 0, skipped: 0, findings: [], status: 'calculated', scope: 'yerel bağlantı: port, tedarik zinciri (bağlı üreticiler), ilk bant/boru hızı' };
    buildings.forEach((b, bi) => {
      const r = R[b.recipe]; if (!r || !b.net) { res.skipped++; return; }
      res.machines++;
      const f = []; const add = (sev, text) => f.push({ sev, text });
      const k = 60 / r.t * (b.clock || 1);
      [['item', true], ['item', false], ['fluid', true], ['fluid', false]].forEach(([kind, isIn]) => {
        const list = (isIn ? r.i : r.o).filter(([i]) => (kind === 'item') === solid(i)), ports = b.net[kind][isIn ? 'in' : 'out'], conn = ports.filter(p => p.connected);
        if (!list.length) return;
        const what = (kind === 'item' ? 'bant' : 'boru') + (isIn ? ' girişi' : ' çıkışı');
        if (conn.length < list.length) add('Failed', `${list.length - conn.length} ${what} bağlı değil (${list.length} gerekli, ${conn.length} bağlı)`);
        if (isIn && conn.length) {
          const prod = new Set(), ext = conn.some(p => p.ext.length);
          conn.forEach(p => p.from.forEach(j => { const rr = R[buildings[j].recipe]; if (rr) rr.o.forEach(([i]) => prod.add(i)); }));
          list.forEach(([i]) => { if (!ext && !prod.has(i)) add('Failed', `${D.items[i].n} için bağlı üretici veya dış kaynak bulunamadı (bant ucu boş olabilir)`); });
        }
        if (conn.length) {
          const top = Math.max(...conn.map(p => (p.beltMax == null ? Infinity : p.beltMax))), need = Math.max(...list.map(([, a]) => a * k * (isIn ? 1 : (b.boost || 1))));
          if (top < need - 1e-6) add('Warning', `${what}: bant/boru ${top}/dk, gereken ${Math.round(need * 10) / 10}/dk`);
        }
      });
      const sev = f.some(x => x.sev === 'Failed') ? 'Failed' : f.length ? 'Warning' : 'Certified';
      res[sev === 'Failed' ? 'failed' : sev === 'Warning' ? 'warning' : 'certified']++;
      f.forEach(x => res.findings.push({ machine: b.machine, recipe: b.recipe, index: bi, sev: x.sev, text: x.text, x: b.x, y: b.y }));
    });
    return res;
  }

  // Alternatif/standart karşılaştırması: aynı hedefler yalnız standart tarifle. Durum: calculated.
  function altCompare(state) {
    const a = F.compute(state), b = F.compute(Object.assign({}, state, { standardOnly: true }));
    if (!a.ok || !b.ok) return { ok: false, error: (a.ok ? b : a).error };
    return { ok: true, status: 'calculated', withAlt: { machines: a.plan.totals.machines, powerMW: a.plan.totals.powerMW }, std: { machines: b.plan.totals.machines, powerMW: b.plan.totals.powerMW } };
  }
  // Canlı yeniden hesap: tarifler SABİT (mevcut plandaki her satırın tarifi kilitlenir), yalnız hedef hızlar değişir.
  // changes: {eşya: yeniHız}. Dönüş: result (yeni hesap), diff {machines:{makine adı: ±adet}, powerMW, raw:{eşya: ±/dk}}, affected (hedef olmayan, makine sayısı değişen eşyalar).
  function rescale(state, cur, changes) {
    const D = g.SFData || require('../data/gamedata.js'), keep = new Set(cur.plan.rows.map(r => r.id)); // plandaki tarifler dışındakilerin hepsi yasak: tarif seti sabit (aynı eşyaya birden çok tarif olabilir, kilit yetmez)
    const forbid = D.recipes.map(r => r.id).filter(id => !keep.has(id));
    const targets = state.targets.map(t => (changes[t.item] != null ? { item: t.item, rate: changes[t.item] } : t));
    const res = F.compute(Object.assign({}, state, { targets, forbid }));
    if (!res.ok) return { ok: false, error: res.error };
    const old = Object.fromEntries(cur.plan.rows.map(r => [r.id, r])), machines = {}, affected = [], raw = {};
    res.plan.rows.forEach(r => { const o = old[r.id], d = r.stack.machines - (o ? o.stack.machines : 0); if (d) { machines[r.machineName] = (machines[r.machineName] || 0) + d; if (!(r.outputs[0].item in changes)) affected.push(r.outputs[0].item); } });
    const rw = Object.fromEntries(cur.plan.raw.map(e => [e.item, e.rate])); res.plan.raw.forEach(e => { const d = e.rate - (rw[e.item] || 0); if (Math.abs(d) > 1e-6) raw[e.item] = d; });
    return { ok: true, result: res, status: 'calculated', diff: { machines, powerMW: res.plan.totals.powerMW - cur.plan.totals.powerMW, raw }, affected };
  }
  // Değer sırasıyla dağıtım: önce kullanıcının seçtikleri, kalan bütçe en değerli eşyadan (Sink puanı) başlayarak tam yuva. sloopAuto'nun başlangıç noktalarından biri.
  // user: {tarifId: yuva | {k: yuva, n: makine}}; 0 = takma. Kullanıcı seçimi bütçeyi değil yalnız oyundaki üst sınırı (CAP) aşamaz.
  function sloopAlloc(plan, budget, user) {
    const D = g.SFData || require('../data/gamedata.js'), SH = C.shards || require('./shards.js'), out = {}; let used = 0; user = user || {};
    const put = (r, k, max, lim) => { const m = SH.sloopMach(r, k), n = Math.min(m, max, Math.floor((lim - used) / k)); if (n > 0) { used += n * k; out[r.id] = { k, n }; } return n === m; };
    plan.rows.forEach(r => { const v = user[r.id], k = v && typeof v === 'object' ? v.k : v; if (k > 0 && put(r, k, typeof v === 'object' ? v.n : Infinity, SH.CAP.sloops) && typeof v !== 'object') out[r.id] = k; });
    const val = r => (D.items[r.outputs[0].item] || {}).s || 0;
    plan.rows.filter(r => user[r.id] == null && D.machines[r.machine].sloops && val(r) > 0).sort((a, b) => val(b) - val(a) || a.id.localeCompare(b.id)).forEach(r => { put(r, D.machines[r.machine].sloops, Infinity, Math.min(budget, SH.CAP.sloops)); });
    return out;
  }
  // En iyi dağıtım (sloops.js) aranır, plan gerçekten çözülür, yeni planla yeniden aranır; gerçek toplamları (makine, güç, hammadde) en düşük olan tutulur.
  // opts: plan (eldeki plan, ilk çözümü atlar), fixed (kullanıcı seçimleri), seed (değer sırası yerine bu dağıtımdan başla; bütçeye sığmazsa boştan aranır), rounds, kicks (arama uzunluğu).
  // local: yalnız kullanıcının değişikliği işlenir, seed'deki öteki seçimler yerinde kalır (kart değişikliği).
  // Dönüş: {sloops, used, steps: [{id, item, slots, machines, sloops}] (yalnız otomatik seçilenler, değer sırasıyla), result}.
  function sloopAuto(state, budget, opts) {
    opts = opts || {}; const D = g.SFData || require('../data/gamedata.js'), SH = C.shards || require('./shards.js'), SL = C.sloops || require('./sloops.js'), fixed = opts.fixed || {}, run = opts.run || (sl => F.compute(Object.assign({}, state, { sloops: sl })));
    const first = opts.plan ? { ok: true, plan: opts.plan } : run({}); if (!first.ok) return { ok: false, error: first.error };
    const t0 = first.plan.totals, bal = first.plan.opts && first.plan.opts.objective === 'best', MC = C.machine || require('./machine.js'), PL = C.planner || require('./planner.js');
    const score = c => { const t = c.plan.totals; if (bal) return t.machines + c.plan.rows.reduce((a, r) => a + ((MC.WEIGHT[r.machine] || 1) - 1) * r.stack.machines, 0) + PL.mixOf(c.plan.opts).p * F.peakMW(c.plan); // 'best': bina sayısı (makine + gücün santral karşılığı)
      return t.machines / t0.machines + t.powerMW / t0.powerMW + (t0.rawCost > 0 ? t.rawCost / t0.rawCost : 1); };
    let cur = first, sloops = {}, seeds = null, win = null, last = null;
    for (let k = 0; k < (opts.local ? 1 : opts.rounds || 3); k++) {
      const mine = sloopAlloc(cur.plan, 0, fixed), fx = {}; cur.plan.rows.forEach(r => { if (fixed[r.id] != null) { const v = mine[r.id]; fx[r.id] = !v ? { k: 0, n: 0 } : typeof v === 'object' ? v : { k: v, n: SL.ALL }; } });
      const lim = Math.min(budget, SH.CAP.sloops), next = SL.best(cur.plan, lim, fx, seeds || (opts.seed ? [opts.seed, {}] : [{}, sloopAlloc(cur.plan, lim, fixed)]), opts.kicks, opts.local).sloops; Object.assign(next, mine);
      const key = JSON.stringify(Object.entries(next).sort()); if (key === last) break; last = key;
      const c = run(next); if (!c.ok) break; cur = c; seeds = [next]; const s = score(c); if (!win || s < win.s - 1e-9) win = { s, c, sloops: next };
    }
    if (win) { cur = win.c; sloops = win.sloops; } else cur = first;
    const steps = cur.plan.rows.filter(r => r.sloops && fixed[r.id] == null).map(r => ({ id: r.id, item: r.outputs[0].item, slots: r.sloops, machines: r.sloopN, sloops: SH.sloopsOf(r) })).sort((a, b) => (D.items[b.item].s || 0) - (D.items[a.item].s || 0));
    return { ok: true, sloops, used: SH.sloopsUsed(cur.plan), steps, result: cur, status: 'calculated' };
  }
  // Yerleşime duyarlı tarif seçimi: LP tek başına hangi fabrikaya düşeceğini bilmez (Coated Iron Plate gibi petrol girdili alternatif, demir ürünlerini petrol fabrikasına iter).
  // Açgözlü: plandaki her alternatifi (en büyük topK) yasaklayıp yeniden çözer; fabrikalar arası toplam akış >= minDrop düşüyor ve makine artışı <= maxMach ise en iyisini yasakla.
  // Kullanıcı kilitleri (state.locks) ve yasakları korunur; sonuç öneridir (forbid listesi), state'i değiştirmez. Durum: calculated.
  function placeAware(state, o) {
    o = o || {}; const run = o.run || F.compute, Ch = C.chain || require('./chain.js'), topK = o.topK || 8, maxSteps = o.maxSteps || 3, minDrop = o.minDrop == null ? 0.1 : o.minDrop, maxMach = o.maxMach == null ? 0.1 : o.maxMach;
    const cross = c => Ch.build(c.plan, { maxFactories: state.maxFactories }).links.reduce((a, l) => a + l.rate, 0), forbid = [], steps = [];
    let cur = run(state); if (!cur.ok || !cur.plan) return { ok: false, forbid, steps };
    let curX = cross(cur); const startX = curX, startM = cur.plan.totals.machines;
    for (let it = 0; it < maxSteps; it++) {
      const cand = cur.plan.rows.filter(r => r.alt && (state.locks || {})[r.outputs[0].item] !== r.id).sort((a, b) => b.stack.machines - a.stack.machines).slice(0, topK); let best = null;
      for (const r of cand) {
        const c = run(Object.assign({}, state, { forbid: (state.forbid || []).concat(forbid, r.id) })); if (!c.ok || !c.plan) continue;
        const x = cross(c), dm = (c.plan.totals.machines - cur.plan.totals.machines) / Math.max(cur.plan.totals.machines, 1), drop = (curX - x) / Math.max(curX, 1e-9);
        if (drop >= minDrop && dm <= maxMach && (!best || drop > best.drop)) best = { id: r.id, name: r.name, drop, dm, c, x };
      }
      if (!best) break; forbid.push(best.id); steps.push({ id: best.id, name: best.name, crossDropPct: best.drop * 100, machDeltaPct: best.dm * 100 }); cur = best.c; curX = best.x;
    }
    return { ok: true, forbid, steps, result: cur, crossBefore: startX, crossAfter: curX, machinesBefore: startM, machinesAfter: cur.plan.totals.machines, status: 'calculated' };
  }
  const api = { placeAware, sloopAlloc, sloopAuto, rescale, altCompare, recommend, trace, compareSaved, depot, elevator, audit, scenarios, suggestUnlocks, connections };
  g.SFCore = g.SFCore || {}; g.SFCore.ops = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
