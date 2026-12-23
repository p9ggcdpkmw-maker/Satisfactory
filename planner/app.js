// Planlayıcı arayüzü: hesap yok, yalnızca shared/core (SFCore) sonuçlarını gösterir ve kullanıcı kararlarını duruma yazar.
(function () {
  const D = SFData, C = SFCore, F = C.freedom, W = C.world;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = (typeof localStorage !== 'undefined' && localStorage.getItem('sf-lang')) || 'both';
  const L = n => SFNames.label(n, lang), nm = id => L(D.items[id] ? D.items[id].n : id);
  // plan satırlarındaki eşya/makine adlarını seçili dile çevir (anahtarlar .item/.id/.machine, ad yalnız görüntü)
  function relabel(p) { const f = o => { o.name = L(o.name); }; p.rows.forEach(r => { r.machineName = L(r.machineName); r.inputs.forEach(f); r.outputs.forEach(f); }); p.raw.forEach(o => { f(o); o.extractorName = L(o.extractorName); }); (p.fromStock || []).forEach(f); (p.surplus || []).forEach(f); }
  const f1 = n => (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  const f3 = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 3 });
  const PICKS = [['Desc_SpaceElevatorPart_1_C'], ['Desc_SpaceElevatorPart_2_C'], ['Desc_SpaceElevatorPart_3_C'], ['Desc_SpaceElevatorPart_4_C'], ['Desc_SpaceElevatorPart_5_C'], ['Desc_SpaceElevatorPart_6_C'], ['Desc_SpaceElevatorPart_7_C'], ['Desc_SpaceElevatorPart_8_C'], ['Desc_SpaceElevatorPart_9_C'], ['Desc_SpaceElevatorPart_10_C'], ['Desc_SpaceElevatorPart_11_C'], ['Desc_SpaceElevatorPart_12_C'], ['Desc_ComputerSuper_C'], ['Desc_MotorLightweight_C'], ['Desc_ModularFrameHeavy_C'], ['Desc_ModularFrameFused_C']];
  const RES_COLOR = { Desc_OreIron_C: '#d9825b', Desc_OreCopper_C: '#e8a84c', Desc_Stone_C: '#bdb7a9', Desc_Coal_C: '#6b7280', Desc_OreGold_C: '#facc15', Desc_RawQuartz_C: '#f472b6', Desc_Sulfur_C: '#eab308', Desc_OreBauxite_C: '#ef4444', Desc_OreUranium_C: '#34d399', Desc_SAM_C: '#c084fc', Desc_LiquidOil_C: '#a855f7', Desc_Water_C: '#38bdf8', Desc_NitrogenGas_C: '#7dd3fc', Desc_GeothermalEnergy_C: '#fb7185' };
  const MAPS = 800; const COLLS = [['sloop', 'Somersloop', '#ff7043'], ['mercer', 'Mercer Sphere', '#cfd8dc'], ['slug_blue', 'Power Slug (mavi)', '#4aa3ff'], ['slug_yellow', 'Power Slug (sarı)', '#ffd60a'], ['slug_purple', 'Power Slug (mor)', '#b266ff'], ['harddrive', 'Hard Drive', '#7cffb2']];
  const collOn = new Set(['sloop']); // ötekiler Katmanlar'dan açılır: hepsi birden fabrika ve rayları örtüyordu
  let selColl = -1;
  let flowLabels = true, flowHist = [], flowFut = [], flowPos = (() => { try { return JSON.parse(localStorage.getItem('sf-flowpos')) || {}; } catch (e) { return {}; } })(), nodeDrag = null, flowMoved = false, flowSel = null, flowT = { x: 0, y: 0, k: 1, auto: true }, recOpen = {}, recCache = {}, mapQ = '', encQ = '', lastAnalysis = null, saveInfo = null, measuring = false, mpts = [], picking = false;
  let facOpen = false, ovL = window.innerWidth > 860, ovR = false, altFromSave = null, mapPure = false, mapUnused = false, mapBld = true, mapChain = true, mapWater = false, mapPlants = false, mapImg = true, mapKind = 'oyun', mapView = { x: 0, y: 0, w: MAPS, h: MAPS }, selNode = -1, dragged = false;
  let placePick = [], simple = localStorage.getItem('sf-simple') !== '0';
  let placing = '', state = F.blank(), cur = null, tab = 'zincir', moveMod = '', mapRes = new Set(Object.keys(RES_COLOR).filter(k => k !== 'Desc_Water_C' && k !== 'Desc_GeothermalEnergy_C')), explainTimer = null, explaining = 0;

  // ---- veri/biçim ----
  const producible = [...new Set(D.recipes.filter(r => !r.o.some(([i]) => D.items[i].fic) && D.machines[r.m].kind === 'production').map(r => r.o[0][0]))].sort((a, b) => nm(a).localeCompare(nm(b)));
  $('itemList').innerHTML = producible.map(i => `<option value="${esc(nm(i))}">`).join('');
  $('qPick').innerHTML += PICKS.map(([id]) => `<option value="${id}">${esc(nm(id))}</option>`).join('');
  const sloopBud = () => C.shards.sloopBudget($('qSloop').value);
  const minerRate = () => 240 * ({ pure: 2, normal: 1, impure: 0.5 }[state.node.purity]) * state.node.clock;
  $('dataStatus').textContent = `${D.meta.status} · ${D.meta.claimedGameVersion} (kaynak ve çapraz denetim: shared/data/KAYNAKLAR.md)`;

  // ---- durum <-> form ----
  function readForm() {
    state.objective = $('oObj').value; state.standardOnly = $('oStd').checked; if (!state.unlockedSchematics) state.unlockedAlt = $('oAlt').value === 'none' ? [] : null;
    state.node = { purity: $('oPur').value, clock: Math.min(2.5, Math.max(0.01, (+$('oClk').value || 100) / 100)) };
    state.powerMult = Math.min(5, Math.max(0.25, +$('oPow').value || 1)); state.clock = Math.min(2.5, Math.max(0.01, (+$('oMClk').value || 100) / 100)); state.evenClock = $('oEven').checked; state.lastOver = $('oLast').checked; state.hub = $('oHub').checked; state.combined = $('oComb').checked;
  }
  function writeForm() {
    $('unlockInfo').textContent = state.unlockedSchematics ? `${state.unlockedSchematics.length} açık şematik, ${state.unlockedAlt ? state.unlockedAlt.length : 0} açık alternatif tarif yüklendi.` : 'Save okunmadı: açık/kapalı durumu bilinmiyor.';
    $('oObj').value = state.objective; $('oStd').checked = state.standardOnly; $('oAlt').value = state.unlockedAlt && state.unlockedAlt.length === 0 ? 'none' : 'all'; $('oAlt').disabled = !!(state.unlockedSchematics);
    $('oEven').checked = !!state.evenClock; $('oLast').checked = !!state.lastOver; $('oHub').checked = state.hub !== false; $('oPur').value = state.node.purity; $('oClk').value = Math.round(state.node.clock * 100); $('oPow').value = state.powerMult; $('oMClk').value = Math.round(state.clock * 100); $('oComb').checked = state.combined;
  }
  function persist() { try { F.save(state, localStorage); } catch (e) { /* özel mod */ } }

  // ---- hesap ----
  function recalc(note) {
    applySaveLocks(); readForm(); recCache = {}; if (!inChange) { effectHtml = ''; hl = new Set(); }
    const warn = $('warn'); warn.innerHTML = '';
    if (!state.targets.length) { cur = null; $('minerBasis').textContent = '-'; view(); return; }
    try {
      const lk = lockIds; let c = lk ? F.compute(Object.assign({}, state, { forbid: (state.forbid || []).concat(D.recipes.map(r => r.id).filter(id => !lk.has(id) && !(state.forbid || []).includes(id))) })) : null; // lk: hız değişiminde plandaki tarifler sabit (ops.rescale ile aynı yöntem)
      if (!c || !c.ok) { if (lk) { locked = false; lockMiss = true; } c = F.compute(state); } // sabit tarifle çözülemezse (örn. santral yakıtı Kömür -> Nükleer) serbest çöz, notta yaz
      if (!c.ok) throw new Error(c.error || 'hesaplanamadı');
      // Planın görmediği güç (su paketleme + madencilerin gerçek düğüm saatleri + trenler ve duraklar) varsa santralleri bir kez daha boyutla
      const extra = ch => (state.powerBasis === 'avg' ? ch.infra.mw : ch.infra.peakMW) + ch.factories.reduce((a, f) => a + (f.packSteps || []).reduce((s, x) => s + x.powerMW, 0) + f.miners.reduce((s, m) => s + (m.powerMW || 0), 0), 0) - cur.plan.raw.reduce((a, r) => a + (r.powerMW || 0), 0);
      cur = c; for (let k = 0, used = 0; k < 4; k++) { // ilk tur hızlı yer seçimi; sonra son yerleşimin gücü santrallere sığana dek (yeni santral yeni yakıt akışı demek)
        const mw = extra(buildChain(undefined, k === 0)); if (k && mw <= used + 1) break; used = Math.max(mw, 0) * 1.03; /* %3 pay: her tur ~5 sn, çoğu plan tek düzeltmede oturur */ const c2 = F.compute(Object.assign({}, state, { extraMW: used })); if (!c2.ok) break; c = c2; c.state = state; cur = c; }
      relabel(c.plan); cur = c; syncNodes(); lastAnalysis = new Date(); persist();
    } catch (e) { warn.innerHTML = `<div class="err">Hesaplanamadı: ${esc(e.message)}. Önceki geçerli plan korunuyor.</div>`; }
    $('minerBasis').textContent = `Mk.3, ${state.node.purity} düğüm, %${Math.round(state.node.clock * 100)} saat = ${f1(minerRate())}/dk (etiketli taban; Docs: normal düğüm %100 = 240/dk)`;
    view();
    clearTimeout(explainTimer); const my = ++explaining;
    explainTimer = setTimeout(() => { if (!cur || my !== explaining) return; try { C.planner.explainPlan(cur.plan); } catch (e) { /* sessiz */ } if (my === explaining) { view(); showWarnings(); } }, 30);
  }
  function showWarnings() {
    if (!cur) return; const p = cur.plan, red = [], yel = [], gray = [];
    // Renkler: kırmızı = plan çalışmaz (eksik kaynak), sarı = çalışır ama varsayım/verimsiz/altyapı uyarısı, gri = bilgi.
    if (p.vsStandardPct > 0.05) gray.push(`<div class="info">Seçilen tarifler yalnız standart tariflere göre ${esc(p.objectiveLabel)} bakımından %${f1(p.vsStandardPct)} daha verimli.</div>`);
    if (cur.needsSaveChoice) yel.push(`<div class="warnl"><b>.sav'da kurulu güç var (${f1(state.saveInfo.installedMW)} MW).</b> Santral eklemeden önce seç: <button data-savemode="keep">Mevcutları Koru (Önemse)</button> <button data-savemode="ignore">Önemseme (Bağımsız / Tekrardan Kur)</button> <label><input type="checkbox" id="keepLocks"${state.keepLocks ? ' checked' : ''}> Bağımsız kurulumda .sav düğümlerini yine de kilitli tut</label></div>`);
    else if (state.saveInfo && state.saveMode) gray.push(`<div class="info">.sav modu: ${state.saveMode === 'keep' ? 'Koru: ' + f1(state.saveInfo.installedMW) + ' MW kurulu sayıldı, ' + state.saveInfo.usedNodes.length + ' düğüm kilitli' : 'Bağımsız: mevcut santral ve üretim sayılmadı' + (state.keepLocks ? ', .sav düğümleri kilitli' : ', düğümler serbest')}. <button data-savemode="">Değiştir</button></div>`);
    { const SC = C.shards.CAP, u = C.shards.sloopsUsed(p), int = v => v.toLocaleString('tr-TR'); if (u > SC.sloops) red.push(`<div class="err">Plan ${int(u)} Somersloop istiyor, oyunda en çok ${SC.sloops} kullanılabilir (haritada ${SC.sloopsMap}, 2'si araştırmaya gider). Bazı kartlarda Somersloop'u "takma" yap ya da üretim hızını düşür.</div>`);
      if (cur.modules) { const s = C.shards.total(p, buildChain(), state.genClock), where = `makine ${int(s.machines)}, madenci ve su ${int(s.miners)}, santral ${int(s.plants)}${s.pack ? ', paketleyici ' + int(s.pack) : ''}`;
        const SY = 'Desc_CrystalShard_C', syn = (state.targets.find(t => t.item === SY) || {}).rate || 0, miss = s.total - SC.shardsSloop;
        if (miss > 0) yel.push(`<div class="warnl">Plan ${int(s.total)} Power Shard istiyor (${where}). Haritadaki bütün Power Slug'lar Somersloop'lu Constructor'da çevrilse ${int(SC.shardsSloop)} eder; kalan ${int(miss)} tanesi üretilmeli (Synthetic Power Shard, Tier 9 ve MAM araştırması). ${syn ? `Planda dakikada ${f1(syn)} üretiliyor: eksik yaklaşık ${f1(miss / syn / 60)} saatte tamamlanır.` : `<button type="button" data-synshard>Üretimi plana ekle (5/dk; eksik yaklaşık ${f1(miss / 300)} saatte tamamlanır)</button>`}</div>`);
        else if (s.total > SC.shards) yel.push(`<div class="warnl">Plan ${int(s.total)} Power Shard istiyor (${where}). Slug'lar düz çevrilirse en çok ${int(SC.shards)} çıkar; yetmesi için slug'ları 1 Somersloop takılı Constructor'da çevir (en çok ${int(SC.shardsSloop)}).</div>`); } }
    if (cur.fuelGapMW > 0.5) red.push(`<div class="err">Kömür ve Yakıt kaynakları yetmiyor: ${f1(cur.fuelGapMW)} MW açık kaldı. Nükleer kendiliğinden eklenmedi; istersen Nükleer Kompleks kartından aç.</div>`);
    (cur.fuelNotes || []).forEach(x => gray.push(`<div class="info">${esc(x)}</div>`));
    if (state.tierProfile != null) C.tier.audit(p, state.tierProfile).forEach(x => red.push(`<div class="err">Tier profili: ${esc(x)}</div>`));
    if (state.tierProfile != null && cur.modules) cur.modules.modules.forEach(m => (m.extractors || []).filter(e => e.short > 1e-6).forEach(e => red.push(`<div class="err">${esc(nm(e.item))}: bölge ${e.rate <= e.lateCap ? `oyun sonunda yeter (Mk.3 madenci, Mk.6 bant, ${f1(e.lateCap)}/dk), ama Tier ${state.tierProfile}'de (${esc(e.extractorName || '')}, bant sınırı) yetersiz: ${f1(e.short)}/dk eksik kalır` : `Mk.3 ile bile yetmez: ${f1(e.short)}/dk eksik`}.</div>`)));
    if (state.region) { const miss = W.scarcity(state.region).filter(o => o.missing && p.raw.some(r => r.item === o.res)).map(o => nm(o.res)); if (miss.length) red.push(`<div class="err">Seçili bölgede (${f1(state.region.km)} km) olmayan kaynak kullanılıyor: ${esc(miss.join(', '))}. Bölgeyi büyüt, ya da bu kaynak için başka bölgeden taşıma gerekir.</div>`); }
    p.warnings.filter(x => x.type === 'verimsiz-secim').forEach(x => yel.push(`<div class="warnl">${esc(x.text)}</div>`));
    const rest = p.warnings.filter(x => x.type !== 'verimsiz-secim');
    if (!cur.roadmap.unlockedKnown) gray.push('<div class="info">Hangi tariflerin/binaların açık olduğu bilinmiyor (save okunmadı): yol haritasındaki kilit durumları "bilinmiyor" görünür.</div>');
    $('warn').innerHTML = effectHtml + red.join('') + yel.join('') + (rest.length + gray.length ? `<details class="wpop"><summary>${rest.length ? `⚠ ${rest.length} uyarı` : ''}${rest.length && gray.length ? ' · ' : ''}${gray.length ? `ℹ ${gray.length} not` : ''}</summary><div class="wlist">${rest.length ? '<p>Altyapı ve yan ürün uyarıları. Plan bunlarla da çalışır.</p>' : ''}${rest.map(x => `<div>${esc(x.text)}</div>`).join('')}${gray.join('')}</div></details>` : '');
  }

  // ---- sekmeler ----
  // 15 maddelik menü. Gerçek içerik: real. Veri bekleyenler (save/oyun dosyası): soon. Eski sekme kimlikleri (plan, hammadde, moduller, harita, tasima, yol, isletme, kaynak) aynı.
  const NAV = [['ana', 'Ana Panel', '⌂'], ['plan', 'Üretim Planlayıcı', '⚙'], ['zincir', 'Fabrika Zinciri', '⛓'], ['rehber', 'Kurulum Rehberi', '✦'], ['fabrika', 'Fabrika Paneli', '▨'], ['moduller', 'Fabrika Genel Bakış', '▦'], ['akis', 'Üretim Akışı', '⇉', 1], ['harita', 'Dünya Haritası', '◍'], ['yerlesim', 'Fabrika Yerleşimi', '▣', 1], ['tasima', 'Lojistik Ağı', '⇄'],
    ['ansiklopedi', 'Tarif Ansiklopedisi', '☰'], ['alt', 'Alternatif Tarifler', '✦'], ['harddrive', 'Hard Drive', '◈'], ['isletme', 'Enerji ve İşletme', '⚡'], ['hammadde', 'Kaynak Analizi', '◉'], ['yol', 'Araştırmalar / Yol haritası', '✎'], ['kayit', 'Kayıtlar ve Planlar', '▤'], ['kaynak', 'Ayarlar ve Kaynak', '☼']];
  const NOPLAN = new Set(['ana', 'harita', 'akis', 'yerlesim', 'ansiklopedi', 'alt', 'harddrive', 'kayit', 'kaynak']); // hedef olmadan da açılan sekmeler
  // Sadeleştirme: 4 ana sekme (Plan = Fabrika Zinciri, Harita, Malzemeler = Kurulum Rehberi, Ayarlar), kalanı "⋯ Gelişmiş" menüsünde (hiçbiri silinmedi).
  const MAIN = { zincir: 'Plan', sema: 'Yapım şeması', harita: 'Harita' }; // 'liste' (sade telefon listesi) Plan'daki düğmeyle açılır
  // yalnız iki sekme; diğer görünümler kodda duruyor ama menüde yok
  function renderTabs() { const btn = ([k, t, ic, soon0]) => { const soon = k === 'akis' ? !cur : k === 'yerlesim' ? !saveData : soon0, mn = MAIN[k]; return `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}${soon ? ' soon' : ''}" data-tab="${k}"><span class="ic" aria-hidden="true">${ic}</span>${mn || t}${soon ? '<span class="badge">veri bekliyor</span>' : ''}</button>`; };
    $('tabs').innerHTML = Object.keys(MAIN).map(k => btn(NAV.find(n => n[0] === k) || [k, MAIN[k], '⇢'])).join(''); document.body.dataset.tab = tab; }
  let advOpen = false;
  const soonBox = (title, why, needs) => `<div class="soonbox"><h3>${esc(title)} <span class="tag">henüz yok</span></h3><p>${esc(why)}</p><p class="note"><b>Gereken:</b> ${esc(needs)}</p><p class="note">Bu bölüm çalışıyormuş gibi gösterilmez; veri geldiğinde buraya eklenecek.</p></div>`;
  let rendering = false, again = false; // innerHTML değişince odaktaki girdi blur/change tetikler: iç içe çizimi sıraya al
  function view() {
    C.guide.setNames(state.facNames); // elle fabrika adları
    if (rendering) { again = true; return; } rendering = true;
    try { viewNow(); } finally { rendering = false; } if (again) { again = false; view(); }
  }
  const gcolor = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h},70%,62%)`; };
  // Yapım şeması: kutular mutlak konumlu; sürüklenir, konum localStorage'da (sf-gpos) kalır; yakınlaştırma sf-gzoom; "kuruldu" işareti sf-built
  let gZoom = +localStorage.getItem('sf-gzoom') || null, zNow = 1; // gZoom null = ekrana sığdır; zNow = o an çizilen oran
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* özel mod */ } };
  const sema = Object.assign({ f: 'A', l: null, det: false }, lsGet('sf-sema', {})); // Yapım şemasında açık fabrika, iş ve görünüm
  function mountGraphs() {
    const saved = lsGet('sf-gpos', {}), built = lsGet('sf-built', {});
    document.querySelectorAll('.graph').forEach(root => {
      const g = root.querySelector('.gin'), sc = root.querySelector('.gsc'), fl = g.dataset.fl, pl = g.dataset.pl, edges = JSON.parse(g.dataset.edges || '[]'), nodes = [...g.querySelectorAll('.gn')], pos = {}, dt = root.classList.contains('det'), W = 240, GX = dt ? 165 : 90, GY = 18, PAD = 16, cols = [];
      nodes.forEach(n => { n.style.left = '0px'; n.style.top = '0px'; (cols[+n.dataset.col] = cols[+n.dataset.col] || []).push(n); const k = fl + '|' + n.dataset.key; if ('xo'.includes(n.dataset.nid[0])) return; n.insertAdjacentHTML('afterbegin', `<label class="bt" title="Kuruldu"><input type="checkbox" data-bk="${esc(k)}"${built[k] ? ' checked' : ''}></label>`); n.classList.toggle('built', !!built[k]); });
      const idx = {}; cols.forEach(c => c && c.forEach((n, i) => { idx[n.dataset.nid] = i; }));
      const bary = n => { const ps = edges.filter(e => e.b === n.dataset.nid).map(e => idx[e.a]).filter(v => v != null); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : idx[n.dataset.nid]; };
      for (let pass = 0; pass < 3; pass++) cols.forEach((c, ci) => { if (!c) return; if (ci > 0) c.sort((a, b) => bary(a) - bary(b)); c.forEach((n, i) => { idx[n.dataset.nid] = i; }); });
      // Yerleşim: sütunlar tek uzun sıra yerine alt alta bantlara bölünür; bant sayısı, hattı bu ekranda en büyük gösteren seçenektir (yükseklik için %80'in altına inmez, sayfa aşağı kayar). Sütun atlayan ve bantlar arası oklar kutuların altından değil, bantların altındaki boş kanaldan geçer.
      let drag = false; const cs = cols.filter(Boolean), at = {}, LANE = 8, SL = dt ? 110 : 40, SR = dt ? 90 : 40; cs.forEach((c, i) => c.forEach(n => { at[n.dataset.nid] = i; })); const colH = cs.map(c => c.reduce((a, n) => a + n.offsetHeight + GY, -GY)), room = () => [root.clientWidth - 26, innerHeight - Math.min(root.getBoundingClientRect().top + scrollY, 420) - 30];
      const lay = k => { const bands = Math.ceil(cs.length / k), bOf = id => Math.floor(at[id] / k), far = edges.filter(e => bOf(e.a) !== bOf(e.b) || at[e.b] !== at[e.a] + 1), top = [], chan = []; let y = PAD; for (let b = 0; b < bands; b++) { top[b] = y; y += Math.max(...colH.slice(b * k, b * k + k)); chan[b] = y + 14; const n = far.filter(e => bOf(e.a) === b).length; y += n ? 22 + n * LANE : 0; if (b < bands - 1) y += 26; }
        return { k, bands, bOf, far, top, chan, mx: PAD * 2 + Math.min(k, cs.length) * (W + GX) - GX + (far.length ? SL + SR : 0), my: y + PAD }; };
      const [rw, rh] = room(), LY = Array.from({ length: Math.max(1, cs.length - 1) }, (_, i) => lay(cs.length - i)).map(l => ({ l, z: Math.min(1, rw / l.mx, Math.max(rh / l.my, 0.8)) })).reduce((a, b) => (b.z > a.z + 0.03 ? b : a)).l;
      cs.forEach((c, i) => { let y = LY.top[Math.floor(i / LY.k)]; c.forEach(n => { const s = saved[pl + '|' + n.dataset.key]; pos[n.dataset.nid] = s ? { x: s.x, y: s.y, own: true } : { x: PAD + (LY.far.length ? SL : 0) + (i % LY.k) * (W + GX), y }; y += n.offsetHeight + GY; }); });
      { const used = {}; LY.far.forEach(e => { const b = LY.bOf(e.a); used[b] = (used[b] || 0) + 1; e.lane = LY.chan[b] + used[b] * LANE; e.vx = (used[b] % 5) * 6; }); }
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'gedges'); g.prepend(svg);
      const by = Object.fromEntries(nodes.map(n => [n.dataset.nid, n]));
      const place = () => { let mx = 0, my = 0; nodes.forEach(n => { const p = pos[n.dataset.nid]; n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; mx = Math.max(mx, p.x + W); my = Math.max(my, p.y + n.offsetHeight); }); LY.far.forEach(e => { my = Math.max(my, e.lane); }); mx += PAD + (LY.far.length ? SR : 0); my += PAD; g.style.width = mx + 'px'; g.style.height = my + 'px'; if (!drag) { const r = room(); zNow = gZoom || Math.min(1, r[0] / mx, Math.max(r[1] / my, 0.8)); // yükseklik yetmezse küçültmek yerine sayfa aşağı kayar
         zNow = Math.max(gZoom ? 0.4 : 0.25, zNow); const zv = document.querySelector('.gzv'); if (zv) zv.textContent = '%' + Math.round(zNow * 100); } g.style.transform = `scale(${zNow})`; sc.style.width = mx * zNow + 'px'; sc.style.height = my * zNow + 'px'; svg.setAttribute('width', mx); svg.setAttribute('height', my); };
      // Oklar: her girdi kutuya ayrı noktadan girer. Detayda bir çıkış birden çok yere gidiyorsa ayırıcı zinciri çizilir (ayırıcı 3 çıkışlı: iki hedef + sıradaki ayırıcı).
      const draw = () => { const h = id => by[id].offsetHeight, ok = edges.filter(e => pos[e.a] && pos[e.b]), into = {}, from = {}, curve = (x1, y1, x2, y2) => { const dx = Math.max(30, Math.abs(x2 - x1) / 2); return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; }; let out = '';
        ok.forEach(e => { (into[e.b] = into[e.b] || []).push(e); const k = e.a + '|' + e.it; (from[k] = from[k] || []).push(e); });
        Object.entries(into).forEach(([b, es]) => es.sort((p, q) => pos[p.a].y - pos[q.a].y).forEach((e, i) => { e.y2 = pos[b].y + h(b) * (i + 1) / (es.length + 1); }));
        const one = {}; Object.values(from).forEach(es => { const { a, it, fl } = es[0], c = gcolor(it), ks = Object.keys(from).filter(k => k.startsWith(a + '|')), i = one[a] = (one[a] == null ? -1 : one[a]) + 1, x1 = pos[a].x + W, y1 = pos[a].y + h(a) * (i + 1) / (ks.length + 1), far = e => e.lane && !pos[e.a].own && !pos[e.b].own, duct = (e, x, y) => { const L = e.lane, a1 = x + 12 + e.vx, b1 = pos[e.b].x - (dt ? 104 : 14) + (dt ? e.vx : -e.vx), x2 = pos[e.b].x, s1 = L > y ? 1 : -1, s2 = e.y2 > L ? 1 : -1, h = b1 > a1 ? 1 : -1, r = Math.min(6, Math.abs(b1 - a1) / 2, Math.abs(L - y) / 2, Math.abs(e.y2 - L) / 2); return `M${x},${y} H${a1 - r} Q${a1},${y} ${a1},${y + s1 * r} V${L - s1 * r} Q${a1},${L} ${a1 + h * r},${L} H${b1 - h * r} Q${b1},${L} ${b1},${L + s2 * r} V${e.y2 - s2 * r} Q${b1},${e.y2} ${b1 + r},${e.y2} H${x2}`; }, path = (e, x, y) => `<g class="edge" data-a="${esc(a)}" data-b="${esc(e.b)}"><path d="${far(e) ? duct(e, x, y) : curve(x, y, pos[e.b].x, e.y2)}" fill="none" stroke="${c}" stroke-width="2" marker-end="url(#arw)"/><text x="${dt ? pos[e.b].x - 12 : (x + pos[e.b].x) / 2}" y="${dt ? e.y2 - 5 : far(e) ? e.lane - 4 : (y + e.y2) / 2 - 4}" fill="${c}" font-size="${dt ? 13 : 11}" text-anchor="${dt ? 'end' : 'middle'}" paint-order="stroke" stroke="#0d131b" stroke-width="3">${esc(dt ? e.lab : nm(it).replace(/ \(.*\)$/, '') + ' ' + e.lab)}</text></g>`;
          es.sort((p, q) => p.y2 - q.y2); if (!dt || es.length < 2) { es.forEach(e => { out += path(e, x1, y1); }); return; }
          const N = Math.max(1, Math.ceil((es.length - 1) / 2)), sx = x1 + 22 + i * 24, R = 8; let k = 0; for (let n = 0; n < N; n++) { const sy = y1 + n * 30, last = n === N - 1; out += `<path d="${n ? `M${sx},${sy - 30 + R} L${sx},${sy - R}` : `M${x1},${y1} L${sx - R},${y1}`}" stroke="${c}" stroke-width="4" fill="none"/>`; es.slice(k, last ? undefined : k + 2).forEach(e => { out += path(e, sx + R, sy); }); k += 2;
            out += `<g class="split" data-a="${esc(a)}">${fl ? `<circle cx="${sx}" cy="${sy}" r="${R}" fill="#0d131b" stroke="${c}" stroke-width="2"/>` : `<rect x="${sx - R}" y="${sy - R}" width="${2 * R}" height="${2 * R}" rx="3" fill="#0d131b" stroke="${c}" stroke-width="2"/><path d="M${sx - 4},${sy} h8 M${sx + 1},${sy - 3} l3,3 l-3,3" stroke="${c}" stroke-width="1.5" fill="none"/>`}<title>${fl ? 'Boru kavşağı' : 'Ayırıcı (Splitter)'}: ${esc(nm(it))}</title></g>`; } });
        svg.innerHTML = '<defs><marker id="arw" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#9fb0c3"/></marker></defs>' + out; };
      place(); draw(); let raf = 0; const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); draw(); }); };
      g.addEventListener('pointerdown', e => { const n = e.target.closest('.gn'); if (!n || e.target.closest('summary,input,select,button,label,.edp,a')) return; e.preventDefault(); n.setPointerCapture(e.pointerId); const p = pos[n.dataset.nid]; p.own = true; const sx = e.clientX, sy = e.clientY, ox = p.x, oy = p.y; n.classList.add('drag'); drag = true;
        const mv = ev => { p.x = Math.max(0, ox + (ev.clientX - sx) / zNow); p.y = Math.max(0, oy + (ev.clientY - sy) / zNow); redraw(); };
        const up = () => { n.removeEventListener('pointermove', mv); n.removeEventListener('pointerup', up); n.classList.remove('drag'); drag = false; const s2 = lsGet('sf-gpos', {}); s2[pl + '|' + n.dataset.key] = { x: Math.round(p.x), y: Math.round(p.y) }; lsSet('sf-gpos', s2); }; n.addEventListener('pointermove', mv); n.addEventListener('pointerup', up); });
      g.addEventListener('mouseover', e => { const n = e.target.closest('.gn'); const id = n && n.dataset.nid; g.classList.toggle('f', !!id); nodes.forEach(x => x.classList.remove('rel')); g.querySelectorAll('.edge').forEach(x => { const on = id && (x.dataset.a === id || x.dataset.b === id); x.classList.toggle('on', !!on); if (on) { by[x.dataset.a].classList.add('rel'); by[x.dataset.b].classList.add('rel'); } }); });
      g.addEventListener('mouseleave', () => { g.classList.remove('f'); nodes.forEach(x => x.classList.remove('rel')); });
      g.addEventListener('change', e => { const c = e.target.closest('input[data-bk]'); if (!c) return; const b2 = lsGet('sf-built', {}); if (c.checked) b2[c.dataset.bk] = 1; else delete b2[c.dataset.bk]; lsSet('sf-built', b2); c.closest('.gn').classList.toggle('built', c.checked); document.querySelectorAll('.jobs [data-jk]').forEach(j => { const k = j.dataset.jk.split('~').filter(Boolean), d = k.filter(x => b2[x]).length; j.querySelector('small').textContent = d + '/' + k.length; j.classList.toggle('ok', k.length > 0 && d === k.length); }); });
      root.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zNow + (e.deltaY < 0 ? 0.1 : -0.1)); }, { passive: false });
    });
    const jl = document.querySelector('.jobs'), jo = jl && jl.querySelector('.on'); if (jo) jl.scrollTop = jo.offsetTop - jl.clientHeight / 2; }
  function mountCards() {
    const ord = lsGet('sf-corder', {});
    document.querySelectorAll('.facsec').forEach(sec => { const grid = sec.querySelector('.mgrid'), fl = ((sec.querySelector('.fh h3') || {}).textContent || '') + (sec.querySelector('.lnh') ? ' hatlar' : ''); if (!grid) return;
      const saved = ord[fl]; if (saved) { const cards = [...grid.children], rank = c => { const i = saved.indexOf(c.dataset.ck); return i < 0 ? 1e6 : i; }; cards.slice().sort((a, b) => rank(a) - rank(b)).forEach(c => grid.appendChild(c)); }
      const save = () => { const o2 = lsGet('sf-corder', {}); o2[fl] = [...grid.children].map(c => c.dataset.ck); lsSet('sf-corder', o2); }; let drag = null;
      grid.addEventListener('pointerdown', e => { const gp = e.target.closest('.grip'); if (gp) gp.closest('.mcard').draggable = true; });
      grid.addEventListener('dragstart', e => { drag = e.target.closest('.mcard'); if (!drag) return; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.dataset.ck || ''); } catch (x) { /* eski tarayıcı */ } drag.classList.add('dragging'); });
      grid.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); const t = e.target.closest('.mcard'); if (!t || t === drag) return; const r = t.getBoundingClientRect(), after = (e.clientX - r.left) > r.width / 2 && (e.clientY - r.top) > -1; grid.insertBefore(drag, after ? t.nextSibling : t); });
      grid.addEventListener('dragend', () => { if (drag) { drag.classList.remove('dragging'); drag.draggable = false; drag = null; save(); } });
    }); }
  function setZoom(z) { gZoom = z == null ? null : Math.min(1.6, Math.max(0.4, Math.round(z * 10) / 10)); try { if (gZoom) localStorage.setItem('sf-gzoom', gZoom); else localStorage.removeItem('sf-gzoom'); } catch (e) { /* özel mod */ } if (tab === 'sema') view(); }
  document.addEventListener('fullscreenchange', () => { if (tab === 'sema') view(); });
  window.addEventListener('resize', () => { if (tab === 'sema') view(); });
  function viewNow() {
    renderTabs(); renderTargets();
    const v = $('view'), fn = { ana: vHome, plan: vPlan, hammadde: vRaw, zincir: vPlanCards, sema: vSema, liste: vListe, zincirx: vChain, rehber: vGuide, fabrika: vFab, moduller: vMods, harita: vMap, tasima: vLinks, yol: vRoad, isletme: vOps, kaynak: vSrc, akis: vAkis, yerlesim: vYerlesim, ansiklopedi: vEnc, alt: vAlt, harddrive: vHd, kayit: vRec }[tab];
    if (!cur && !NOPLAN.has(tab)) v.innerHTML = `<div class="start"><h2>Nasıl kullanılır</h2><ol>
      <li><b>Soldaki 4 soruyu yanıtla.</b> Emin değilsen olduğu gibi bırak.</li>
      <li><b>"Oyun sonu planını kur"a bas.</b> Bütün harita taranır; yarım dakika kadar sürebilir.</li>
      <li><b>Yapım şeması</b> sekmesinde işleri Tier sırasıyla kur, kurduğun kutuyu işaretle.</li>
      <li><b>Harita</b> sekmesinde fabrikaların yerini ve kullanılacak madenleri gör.</li></ol>
      <p class="muted">Oyuna devam ediyorsan önce Harita sekmesinden save dosyanı yükle: kullandığın madenler ve elindeki malzeme hesaba katılır. Tek bir eşya planlamak için soldaki "Elle hedef ekle"yi aç.</p></div>`; else v.innerHTML = fn();
    renderStatus(); renderBottom();
    if (tab === 'sema') mountGraphs();
    if (tab === 'zincir') mountCards();
    if (tab === 'harita') bindMap();
    if (tab === 'isletme') refreshIdb();
  }

  // ---- plansız çalışan bölümler ----
  const COLLN = () => W.collectibles; const collKey = c => c.type + ':' + Math.round(c.x) + ',' + Math.round(c.y);
  const collStat = k => { const all = COLLN().filter(c => c.type === k); return { total: all.length, got: all.filter(c => state.collected[collKey(c)]).length }; };
  function renderStatus() {
    const t = cur && cur.plan.totals, tg = state.targets.reduce((x, y) => x + y.rate, 0), rawSolid = cur ? cur.plan.raw.filter(r => r.item !== 'Desc_Water_C').reduce((x, r) => x + r.rate, 0) : 0;
    const chip = (lab, val, kind) => val == null ? '' : `<div class="chip"><span>${lab}</span><b>${val}</b>${kind ? `<i>${kind}</i>` : ''}</div>`;
    $('statusbar').innerHTML = chip('Dünya / save', saveInfo ? esc(saveInfo.name) : null) + chip('Plan üretim hedefi', cur ? f1(tg) + ' /dk' : null, 'hesaplanan') + chip('Plan hammadde (katı)', cur ? f1(rawSolid) + ' /dk' : null, 'hesaplanan')
      + chip('Plan gücü', cur ? f1(t.powerMW) + ' MW' : null, 'hesaplanan') + chip('Planlı modül', cur ? cur.modules.modules.length : null, 'hesaplanan') + chip('Son analiz', lastAnalysis ? lastAnalysis.toLocaleTimeString('tr-TR') : null);
  }
  function renderBottom() {
    const bp = (h, b) => `<div class="bpanel"><h4>${h}</h4>${b}</div>`, none = '<span class="muted">hedef yok</span>';
    let raw = none, chain = none, warn = none, powr = none;
    if (cur) {
      const p = cur.plan, rs = p.raw.filter(r => r.item !== 'Desc_Water_C'), tot = rs.reduce((x, r) => x + r.rate, 0) || 1;
      raw = rs.slice(0, 5).map(r => `<div class="bar1"><span style="width:7em">${esc(r.name)}</span><span class="t"><i style="width:${(r.rate / tot * 100).toFixed(0)}%"></i></span><span>${f1(r.rate / tot * 100)}%</span></div>`).join('');
      chain = `<div>${state.targets.map(t => esc(nm(t.item)) + ' ' + f1(t.rate) + '/dk').join(', ')}</div><div class="muted">${p.rows.length} tarif satırı · ${p.totals.machines} yapı · ${cur.modules.modules.length} modül</div>`;
      const ws = p.warnings || []; warn = ws.length ? ws.slice(0, 3).map(x => `<div>${esc(x.text || x.type)}</div>`).join('') : '<span class="real">uyarı yok</span>';
      const mm = cur.modules.modules.filter(m => m.powerMW > 0).sort((a, b) => b.powerMW - a.powerMW).slice(0, 4), mx = Math.max(1, ...mm.map(m => m.powerMW));
      powr = `<div><b>${f1(p.totals.powerMW)} MW</b> <span class="tag est">hesaplanan</span></div>` + mm.map(m => `<div class="bar1"><span style="width:7em">${esc(m.name.replace(' modülü', ''))}</span><span class="t"><i style="width:${(m.powerMW / mx * 100).toFixed(0)}%"></i></span><span>${f1(m.powerMW)}</span></div>`).join('');
    }
    const altUsed = cur ? cur.plan.rows.filter(r => r.alt).length : null, altTotal = D.recipes.filter(r => r.alt).length, hd = collStat('harddrive');
    $('bottom').innerHTML = bp('Üretim zinciri özeti', chain) + bp('Kaynak dağılımı (katı, plan)', raw) + bp('Güç (plan, modül başına MW)', powr) + bp('Uyarılar', warn)
      + bp('Alternatif tarifler', `<div>Planda kullanılan: <b>${altUsed == null ? '–' : altUsed}</b> / ${altTotal}</div><div class="muted">Açık olanlar: bilinmiyor (save yüklenmedi)</div>`)
      + bp('Hard Drive', `<div>Toplanan (elle işaretlenen): <b>${hd.got}</b> / ${hd.total}</div><div class="bar1"><span class="t"><i style="width:${hd.total ? (hd.got / hd.total * 100).toFixed(0) : 0}%"></i></span></div><div class="muted">Save yüklenince otomatik dolacak</div>`);
  }
  function vHome() {
    const types = COLLS.map(([k, t, col]) => { const s = collStat(k); return `<div class="chip"><span lang="en">${esc(t)}</span><b>${s.got} / ${s.total}</b></div>`; }).join('');
    return `<h3>Ana Panel</h3>${cur ? `<p><b>${cur.plan.totals.machines}</b> yapı · <b>${f1(cur.plan.totals.powerMW)}</b> MW <span class="tag est">hesaplanan</span> · ${cur.modules.modules.length} modül. Ayrıntı için soldaki bölümleri kullan.</p>` : '<p class="muted">Henüz hedef yok. Sağdaki panelden bir oyun sonu eşyası seç; plan otomatik hesaplanır. Haritayı ve tarifleri hedefsiz de gezebilirsin.</p>'}
      <h3>Toplanabilirler ${saveData ? '<span class="tag ok">save\'den + elle</span>' : '(elle işaretlenen) <span class="tag">save yüklenince otomatik</span>'}</h3><div class="statusbar" style="padding:0">${types}</div>
      <h3>Save dosyası</h3>${saveBox()}
      <p class="note adv">Sayıların durumu: <span class="real">gerçek</span> (save'den okunan; şu an yok), <span class="calc">hesaplanan</span> (oyun verisinden hesap), <span class="unk">bilinmiyor</span>. Hiçbir sayı oyunda ölçülmedi.</p>`;
  }
  const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  let saveData = null, saveWorker = null;
  const ITEM = id => nm(id);
  function saveBox() {
    const sd = saveData, busy = saveInfo && saveInfo.busy;
    return `<div class="drop" id="saveDrop"><p><b>.sav dosyasını buraya bırak</b> ya da <label class="filebtn" style="display:inline-block">Dosya seç<input id="saveFile" type="file" accept=".sav"></label></p>
      <p class="note">Dosya tarayıcı dışına gönderilmez ve değiştirilmez; yalnız okunur (Web Worker). Oturum/kayıt adı ve kimlik bilgisi kaydedilmez.</p>
      ${saveInfo ? `<p>Dosya: <b>${esc(saveInfo.name)}</b> · ${fmtSize(saveInfo.size)} · ${saveInfo.ok ? '<span class="tag ok">uzantı doğru</span>' : '<span class="tag err">.sav değil</span>'}</p>` : '<p class="muted">Henüz dosya seçilmedi.</p>'}
      ${busy ? '<p class="tag est" style="display:block">Okunuyor… (büyük kayıtta birkaç saniye ve yüzlerce MB bellek kullanabilir)</p>' : ''}
      ${saveInfo && saveInfo.error ? `<p class="err">Okunamadı: ${esc(saveInfo.error)}</p>` : ''}
      ${sd ? `<details><summary class="muted">Save ayrıntıları</summary>${saveSummary(sd)}</details>` : ''}</div>`;
  }
  function saveSummary({ ex, sum, ms }) {
    const row = (k, v, st) => `<tr><td>${k}</td><td class="n">${v}</td><td><span class="tag ${st === 'real' ? 'ok' : 'est'}">${st === 'real' ? 'save\'den (gerçek)' : 'hesaplanan'}</span></td></tr>`;
    const top = Object.entries(ex.player ? ex.player.inventory : {}).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([i, n]) => esc(ITEM(i)) + ' ' + n).join(', ');
    const near = ex.player ? C.save.nearestUncollected(SFCollect.items, state.collected, 'sloop', ex.player, 3) : [];
    const need = cur ? cur.plan.rows.reduce((a, r) => a + (r.sloops || 0) * r.stack.machines, 0) : 0, have = sum.sloops.inventory + sum.sloops.depot;
    return `<table><tbody>
      ${row('Oyun sürümü (build)', ex.build == null ? 'bilinmiyor' : ex.build, 'real')}${row('Oynama süresi', ex.playSeconds == null ? 'bilinmiyor' : Math.floor(ex.playSeconds / 3600) + ' sa ' + Math.floor(ex.playSeconds % 3600 / 60) + ' dk', 'real')}${row('Okuma süresi / nesne', Math.round(ms) + ' ms · ' + ex.objectCount, 'real')}
      ${row('Düğüm saflığı ayarı', ex.nodePurity || 'bilinmiyor', 'real')}
      ${row('Faz', ex.phase ? `şimdi ${ex.phase.current}, hedef ${ex.phase.target}` : 'bilinmiyor', 'real')}
      ${row('Açık alternatif tarif', `${sum.altOpen.length} / ${sum.altOpen.length + sum.altClosed.length}`, 'real')}
      ${row('Depot kademesi', `${sum.depot.uploadPerMin}/dk · ${sum.depot.stacks} stack`, 'calc')}
      ${row('Somersloop (envanter + Depot)', `${sum.sloops.inventory} + ${sum.sloops.depot}`, 'real')}
      ${row('Power Shard / Slug (envanter + Depot)', `${sum.shards.have} shard · slug: mavi ${sum.shards.slugs.Desc_Crystal_C}, sarı ${sum.shards.slugs.Desc_Crystal_mk2_C}, mor ${sum.shards.slugs.Desc_Crystal_mk3_C}`, 'real')}
      ${row('Hard Drive', `${ex.unclaimedHardDrives == null ? '?' : ex.unclaimedHardDrives} seçilmemiş · ${ex.lootedDropPods == null ? '?' : ex.lootedDropPods} kapsül açıldı · haritaya eşlenen ${sum.collectedByType.harddrive || 0}`, 'real')}
      ${row('Toplananlar (haritaya işlendi)', Object.entries(sum.collectedByType).map(([k, n]) => esc(k) + ' ' + n).join(', ') || 'yok', 'real')}
      ${row('Kurulu üretim makinesi', Object.entries(ex.machineCounts).map(([m, n]) => esc(L(D.machines[m] ? D.machines[m].n : m)) + ' ' + n).join(', ') || 'yok', 'real')}
      ${row('Uzay Asansörü teslimat', ex.elevatorDelivered ? (Object.keys(ex.elevatorDelivered).length ? Object.entries(ex.elevatorDelivered).map(([i, n]) => esc(ITEM(i)) + ' ' + n).join(', ') : 'henüz teslim yok') : 'bilinmiyor', 'real')}
      ${row('Envanter (ilk 8)', top || 'boş', 'real')}
      ${row('Depot stoğu', Object.keys(ex.depotStock).length + ' kalem', 'real')}
    </tbody></table>
    ${cur ? `<p>Plan ${need} Somersloop ister, sende ${have} var${need > have ? ` → <b>${need - have} eksik</b>` : ' → yeter'}.</p>` : ''}
    ${near.length ? `<p class="note">Oyuncu konumuna en yakın toplanmamış Somersloop (yatay, kuş uçuşu): ${near.map(n => f1(n.dKm) + ' km').join(', ')}. Hard Drive kapsülleri save'de GUID ile saklanır (oyun dosyasındaki GUID ile eşlenir); ${Math.max(0, ex.lootedDropPods - (sum.collectedByType.harddrive || 0))} açılmış kapsül konuma eşlenemedi.</p>` : ''}
    <p class="note adv">Açık alternatif tarifler plana otomatik uygulandı (Planlayıcı > Açık/kapalı). Kilidi açık olmayan tarifler planda önerilmez; Alt Tarifler sekmesinde kapalılar görünür.</p>`;
  }
  let showInt = false;
  function intPanel(p) {
    if (!showInt) return `<p><button type="button" data-intlayout="1">Tam sayı makine yerleşimini göster (hepsi %100, fazlası Sink'e + Depot)</button></p>`;
    const Lx = C.integer.layout(p);
    if (!Lx.ok) return `<p class="err">Tam sayı yerleşim hesaplanamadı: ${esc(Lx.error)}</p>`;
    const dp = saveData ? saveData.sum.depot : { uploadPerMin: 240, stacks: 5 }, dpSrc = saveData ? 'save\'den (mevcut yükseltme)' : 'varsayım: tam yükseltilmiş Depot (240/dk, 5 stack)';
    const flows = Object.fromEntries(Lx.surplus.filter(s => s.sinkable).map(s => [s.item, s.rate])), dm = C.depotmode.plan(flows, dp, saveData ? saveData.ex.depotStock : {});
    return `<h3>Tam sayı makine yerleşimi <span class="tag est">hesaplanan</span> <button type="button" data-intlayout="0">gizle</button></h3>
      <p><b>${Lx.totals.machines}</b> yapı · <b>${f1(Lx.totals.powerMW)}</b> MW (kesirli plan: ${p.totals.machines} yapı, ${f1(p.totals.powerMW)} MW). Her makine %100; fazla üretim Sink'e gider (${Lx.sink.count} Sink · ${f1(Lx.sink.itemsPerMin)} eşya/dk · ${f1(Lx.sink.pointsPerMin)} puan/dk · ${f1(Lx.sink.mw)} MW; Sink 30 MW, 1200/dk <span class="tag">manual</span>).</p>
      ${Lx.warnings.map(w => `<div class="note">${esc(w.text)}</div>`).join('')}
      <table><thead><tr><th>Tarif</th><th>Makine</th><th class="n">Gereken</th><th class="n">Kurulacak (%100)</th><th class="n">Fazla makine</th></tr></thead><tbody>${Lx.rows.map(r => `<tr><td>${esc(L(r.name))}</td><td>${esc(L(r.machineName))}</td><td class="n">${f3(r.exact)}</td><td class="n">${r.machines}</td><td class="n">${r.extraMachines}</td></tr>`).join('')}</tbody></table>
      <h3>Depot modu: fazlayı Depot'a yükle <span class="tag est">hesaplanan</span></h3>
      <p class="note">Yükleme hızı ${dp.uploadPerMin}/dk · ${dp.stacks} stack (${dpSrc}). Docs'ta Depot'tan makineye çeken bina yok; Depot yalnız Build Gun/el işçiliğinde kullanılır.</p>
      ${dm.rows.length ? `<table><thead><tr><th>Eşya</th><th class="n">/dk</th><th class="n">Yükleyici</th><th class="n">Kapasite</th><th class="n">Dolma (dk)</th></tr></thead><tbody>${dm.rows.map(r => `<tr><td>${esc(L(r.name))}</td><td class="n">${f1(r.rate)}</td><td class="n">${r.uploaders}</td><td class="n">${r.capacity}</td><td class="n">${r.fullInMin == null ? '-' : f1(r.fullInMin)}</td></tr>`).join('')}</tbody></table><p>Toplam ${dm.uploaders} Dimensional Depot Uploader (Sink yerine Depot kullanılırsa).</p>` : '<p class="note">Yüklenecek katı fazla yok.</p>'}`;
  }
  function onSaveFile(f) {
    if (!f) return;
    saveInfo = { name: f.name, size: f.size, ok: /\.sav$/i.test(f.name) && f.size > 0, busy: false }; saveData = null;
    if (!saveInfo.ok) return view();
    if (typeof Worker === 'undefined') { saveInfo.error = 'Bu tarayıcıda Web Worker yok'; return view(); }
    saveInfo.busy = true; view();
    f.arrayBuffer().then(buf => {
      if (saveWorker) saveWorker.terminate();
      saveWorker = new Worker('save-worker.js');
      saveWorker.onmessage = e => {
        saveInfo.busy = false; saveWorker.terminate(); saveWorker = null;
        if (!e.data.ok) { saveInfo.error = e.data.error || 'bilinmeyen hata'; return view(); }
        const ex = e.data.ex, sum = C.save.summarize(ex, D, SFCollect, SFDepot); state.saveInfo = { installedMW: sum.installedMW || 0, usedNodes: sum.usedNodes || [], purity: ex.nodePurity || null, bld: (ex.buildings || []).filter(b => b.x != null).map(b => ({ x: b.x, y: b.y })) }; state.saveMode = null; applySaveLocks(); // kurulu düğümler hemen kilitlenir (plan boştaki en iyi düğümlere bakar); santral sorusu ayrıca sorulur
        saveData = { ex, sum, ms: e.data.ms }; { const sl = ex.sloops ? (ex.sloops.inventory || 0) + (ex.sloops.depot || 0) : 0; if ($('qSloop')) $('qSloop').value = C.shards.sloopBudget(sl); } // Somersloop bütçesi: save'de elde duran (envanter + Depot) adet
        try { state = F.applyUnlocks(state, { format: 'SatisfactoryUnlocks', schematics: ex.schematics, recipes: ex.recipes }); altFromSave = state.unlockedAlt; } catch (err) { saveInfo.error = String(err.message || err); }
        ovL = true;
        Object.assign(state.collected, sum.collected);
        writeForm(); recalc();
      };
      saveWorker.onerror = e => { saveInfo.busy = false; saveInfo.error = (e && e.message) || 'işçi hatası'; saveWorker = null; view(); };
      saveWorker.postMessage({ buf }, [buf]);
    }, err => { saveInfo.busy = false; saveInfo.error = String(err.message || err); view(); });
  }
  function vAkis() {
    if (!saveData) return soonBox('Üretim Akışı', 'Save dosyasındaki makinelerden ve tariflerinden kurulu fabrikanın gerçek zincirini çıkaracak.', '.sav dosyası: Ana Panel > Save dosyası.');
    const by = {};
    saveData.ex.buildings.forEach(b => { const k = b.recipe; const o = by[k] || (by[k] = { recipe: k, machine: b.machine, n: 0, sc: 0, boost: 0, sl: 0 }); o.n++; o.sc += b.clock; if (b.boost > 1) o.sl++; });
    const R = Object.fromEntries(D.recipes.map(r => [r.id, r]));
    const rows = Object.values(by).sort((a, b) => b.n - a.n).map(o => { const r = R[o.recipe], k = r ? 60 / r.t : 0, eff = o.sc; return `<tr><td>${esc(L(r ? r.n : o.recipe))}</td><td>${esc(L(D.machines[o.machine] ? D.machines[o.machine].n : o.machine))}</td><td class="n">${o.n}</td><td class="n">${f1(o.sc / o.n * 100)}%</td><td class="n">${o.sl || 0}</td><td>${r ? r.o.map(([i, n]) => esc(nm(i)) + ' ' + f1(n * k * eff)).join('<br>') : '?'}</td></tr>`; }).join('');
    const cn = saveData.ex.hasNet ? C.ops.connections(saveData.ex.buildings) : null;
    const cnHtml = cn ? `<h3>Bağlantı denetimi <span class="tag est">hesaplanan</span></h3><p><b>${cn.machines}</b> makine: <span class="tag ok">${cn.certified} sağlam</span> <span class="tag est">${cn.warning} uyarı</span> <span class="tag err">${cn.failed} sorunlu</span></p><p class="note adv">Kapsam: ${esc(cn.scope)}. Ayırıcı/birleştirici mantığı ve bant üzerindeki gerçek akış yorumlanmaz; "bulunamadı" bant ucunun boş olduğunu gösterebilir. Hız yalnız bağlı ilk bant/borudan okunur.</p>
      ${cn.findings.length ? `<table><thead><tr><th>Makine</th><th>Tarif</th><th>Sorun</th><th>Konum (m)</th></tr></thead><tbody>${cn.findings.slice(0, 60).map(f => `<tr><td>${esc(L(D.machines[f.machine] ? D.machines[f.machine].n : f.machine))}</td><td>${esc(L((D.recipes.find(r => r.id === f.recipe) || { n: f.recipe }).n))}</td><td><span class="tag ${f.sev === 'Failed' ? 'err' : 'est'}">${f.sev === 'Failed' ? 'sorunlu' : 'uyarı'}</span> ${esc(f.text)}</td><td class="n">${Math.round(f.x / 100)}, ${Math.round(f.y / 100)}</td></tr>`).join('')}</tbody></table>${cn.findings.length > 60 ? `<p class="note">İlk 60 bulgu gösterildi (${cn.findings.length}).</p>` : ''}` : '<p class="note">Bulgu yok.</p>'}` : '';
    return `<h3>Üretim Akışı (save'den) <span class="tag ok">gerçek yapı, hesaplanan hız</span></h3><p class="note adv">Dakikadaki çıktı = tarif hızı × saat hızı toplamı; makinenin gerçekten çalışıp çalışmadığı (girdi bekleme) kayıtta ölçülmez. Canlı akış yok.</p>
      <table><thead><tr><th>Tarif</th><th>Makine</th><th class="n">Adet</th><th class="n">Ort. saat</th><th class="n">Sloop'lu</th><th>Üretim /dk (üst sınır)</th></tr></thead><tbody>${rows}</tbody></table>${cnHtml}`;
  }
  function vYerlesim() {
    if (!saveData) return soonBox('Fabrika Yerleşimi', 'Save\'deki gerçek bina konumlarını fabrika kümeleri olarak gösterecek.', '.sav dosyası: Ana Panel > Save dosyası.');
    const b = saveData.ex.buildings.filter(x => x.x != null), bd = W.bounds, S = 600, sx = x => (x - bd.xMin) / (bd.xMax - bd.xMin) * S, sy = y => (y - bd.yMin) / (bd.yMax - bd.yMin) * S;
    const dots = b.map(x => `<circle cx="${sx(x.x).toFixed(1)}" cy="${sy(x.y).toFixed(1)}" r="1.6" fill="#F28C28" opacity=".7"/>`).join('');
    const pl = saveData.ex.player && saveData.ex.player.x != null ? `<circle cx="${sx(saveData.ex.player.x).toFixed(1)}" cy="${sy(saveData.ex.player.y).toFixed(1)}" r="5" fill="#4ad" stroke="#fff"/>` : '';
    return `<h3>Fabrika Yerleşimi (save'den) <span class="tag ok">gerçek konum</span></h3><p class="note adv">${b.length} üretim makinesi, yatay konum. Mavi nokta: oyuncu. Fabrika kümeleme yok; yalnız dağılım.</p>
      <svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:640px;background:#171A1D;border:1px solid #333" role="img" aria-label="Üretim makinelerinin harita üzerindeki konumları"><image href="../assets/harita-uydu.jpg" width="${S}" height="${S}" preserveAspectRatio="none" opacity=".6"/>${dots}${pl}</svg>`;
  }
  function vEnc() {
    const q = encQ.toLowerCase().trim(), rows = D.recipes.filter(r => D.machines[r.m].kind === 'production' && (!q || (r.n + ' ' + L(D.machines[r.m].n) + ' ' + r.i.concat(r.o).map(x => nm(x[0])).join(' ')).toLowerCase().includes(q)));
    const per = r => r.t ? 60 / r.t : 0, io = a => a.map(([i, n]) => `${esc(nm(i))} ${f1(n * per({ t: 0 }) || 0)}`).join('');
    return `<h3>Tarif Ansiklopedisi</h3><div class="row"><label for="encQ">Ara (tarif, makine, eşya)</label><input id="encQ" type="search" value="${esc(encQ)}" placeholder="örn. Computer, Refinery, Wire"></div><p class="note adv">${rows.length} / ${D.recipes.filter(r => D.machines[r.m].kind === 'production').length} tarif · değerler dakikada (%100 hız) · <span class="tag est">calculated</span></p>
      <table><thead><tr><th>Tarif</th><th>Makine</th><th class="n">Süre (sn)</th><th>Girdi /dk</th><th>Çıktı /dk</th><th></th></tr></thead><tbody>${rows.slice(0, 300).map(r => { const k = 60 / r.t; return `<tr><td>${esc(L(r.n))}</td><td>${esc(L(D.machines[r.m].n))}</td><td class="n">${f1(r.t)}</td><td>${r.i.map(([i, n]) => esc(nm(i)) + ' ' + f1(n * k)).join('<br>') || '–'}</td><td>${r.o.map(([i, n]) => esc(nm(i)) + ' ' + f1(n * k)).join('<br>')}</td><td>${r.alt ? '<span class="tag alt">alternatif</span>' + tierTag(r.n) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  }
  function vAlt() {
    const std = {}; D.recipes.filter(r => !r.alt && D.machines[r.m].kind === 'production').forEach(r => (std[r.o[0][0]] = std[r.o[0][0]] || r));
    const alts = D.recipes.filter(r => r.alt && D.machines[r.m].kind === 'production'), ord = { S: 0, A: 1, B: 2, Skip: 4 }, tr = r => ord[SFTiers.tiers[r.n.replace(/^Alternate: /, '')]] ?? 3;
    const unl = state.unlockedAlt, ratio = r => r.i.reduce((x, y) => x + y[1], 0) / (r.o.reduce((x, y) => x + y[1], 0) || 1);
    alts.sort((a, b) => tr(a) - tr(b) || a.n.localeCompare(b.n));
    const sg = cur && Array.isArray(state.unlockedAlt) ? C.ops.suggestUnlocks(state) : null;
    const sgHtml = sg && sg.ok ? `<h3>Açılması önerilenler <span class="tag est">hesaplanan</span></h3>${sg.items.length ? `<p class="note">Bu tarifler save'de KAPALI; açılırsa mevcut hedeflerin hammadde maliyeti düşer (tek tek açılma varsayımı). Reddedersen plan o tarifsiz kalır.</p><table><thead><tr><th>Tarif</th><th>Açan şematik</th><th class="n">Maliyet</th><th class="n">Yapı</th><th class="n">MW</th><th></th></tr></thead><tbody>${sg.items.slice(0, 8).map(x => `<tr><td>${esc(L(x.name))}</td><td class="muted">${esc(x.schematic || '?')}</td><td class="n">-%${f1(x.savingPct)}</td><td class="n">${x.machinesDelta > 0 ? '+' : ''}${x.machinesDelta}</td><td class="n">${x.powerDeltaMW > 0 ? '+' : ''}${f1(x.powerDeltaMW)}</td><td><button type="button" data-rejalt="${esc(x.id)}">Reddet</button></td></tr>`).join('')}</tbody></table>` : '<p class="note">Kapalı hiçbir alternatif planı belirgin iyileştirmiyor.</p>'}` : '';
    return `${sgHtml}<h3>Alternatif Tarifler</h3><p class="note adv">${alts.length} alternatif tarif. Açık/kapalı durumu: ${unl ? 'yüklenen save listesinden' : '<b>bilinmiyor</b> (save yüklenmedi)'}. "Girdi/çıktı" yalnız bu adımın adet oranıdır, zincirin tamamını göstermez; zincir karşılaştırması için Üretim Planlayıcı'da "tarif seçenekleri". Topluluk rozeti yalnız bilgi.</p>
      <table><thead><tr><th>Tarif</th><th>Makine</th><th>Topluluk</th><th class="n">Girdi/çıktı</th><th class="n">Standart</th><th>Açık mı</th></tr></thead><tbody>${alts.map(r => { const sd = std[r.o[0][0]]; return `<tr><td>${esc(r.n.replace(/^Alternate: /, ''))}<div class="muted">${esc(nm(r.o[0][0]))}</div></td><td>${esc(L(D.machines[r.m].n))}</td><td>${tierTag(r.n) || '–'}</td><td class="n">${f3(ratio(r))}</td><td class="n">${sd ? f3(ratio(sd)) : '–'}</td><td>${unl ? (unl.includes(r.id) ? '<span class="tag ok">açık</span>' : '<span class="tag">kapalı</span>') : '<span class="tag">bilinmiyor</span>'}</td></tr>`; }).join('')}</tbody></table>`;
  }
  function vHd() {
    const s = collStat('harddrive');
    const ex = saveData && saveData.ex, sm = saveData && saveData.sum;
    const altTxt = sm ? sm.altOpen.length + ' / ' + (sm.altOpen.length + sm.altClosed.length) : 'bilinmiyor (save yok)', pods = ex && ex.lootedDropPods != null ? ex.lootedDropPods + ' kapsül açıldı · ' + (ex.unclaimedHardDrives == null ? '?' : ex.unclaimedHardDrives) + ' seçilmemiş' : 'bilinmiyor (save yok)';
    return `<h3>Hard Drive ${saveData ? '<span class="tag ok">save\'den</span>' : ''}</h3><div class="statusbar" style="padding:0"><div class="chip"><span>Toplanan ${saveData ? '(save + elle)' : '(elle işaretlenen)'}</span><b>${s.got} / ${s.total}</b></div><div class="chip ${sm ? '' : 'unk'}"><span>Açılmış alternatif tarif</span><b>${altTxt}</b></div><div class="chip ${ex ? '' : 'unk'}"><span>Kapsül</span><b>${pods}</b></div></div>
      <p>${saveData ? 'Save okundu: toplananlar ve açık tarifler save\'den geldi.' : 'Haritada Hard Drive işaretlerine tıklayıp "Toplandı" diyebilirsin; save yüklenince otomatik dolacak. Açık tarifler save olmadan bilinmez, uydurulmuyor.'}</p><button type="button" data-goto="harita">Haritaya git</button>`;
  }
  function vRec() {
    return `<h3>Kayıtlar ve Planlar</h3>${saveBox()}<h3>Plan dosyası</h3><p><button type="button" data-act="export">⬇ Planı dışa aktar (JSON)</button> <button type="button" data-act="import">⬆ Plan yükle (JSON)</button> <button type="button" data-goto="isletme">Kayıtlı senaryolar ve tarayıcı kayıtları</button></p>
      <p class="note adv">Dünya profilleri ve save sürümü karşılaştırma: save ayrıştırıcı bağlanınca eklenecek (henüz yok).</p>`;
  }
  const stackTxt = (s, c) => { c = c || 1; return s.frac ? `${s.full} × %${f1(c * 100)} + 1 × %${f1(s.frac * c * 100)}` : `${s.full} × %${f1(c * 100)}`; };

  function alts(item) { return D.recipes.filter(r => r.o[0][0] === item && D.machines[r.m].kind === 'production' && !r.o.some(([i]) => D.items[i].fic)); }
  const TIERC = { S: 'ok', A: 'ok', B: 'est', Skip: '' };
  const tierTag = n => { const t = SFTiers.tiers[String(n).replace(/^Alternate: /, '')]; return t ? `<span class="tag ${TIERC[t] || ''}" title="Topluluk listesi (xgamingserver, bilgi amaçlı, kural değil)">topluluk: ${t}</span>` : ''; };
  const recOf = (item, rate) => { const k = item + '|' + rate.toFixed(3); return recCache[k] || (recCache[k] = C.ops.recommend(state, item, rate)); };
  function recBadge(r, main, locked) { // öneri rozeti: kilitli değilse "öneri", kilitliyse önerilene göre fark
    if (!locked) return `<span class="tag ok" title="Planlayıcı bu tarifi amaç ağırlıklarına göre seçti">öneri</span>${tierTag(r.name)}`;
    const rec = recOf(main, r.outputs[0].rate), me = rec.options.find(o => o.id === locked), best = rec.options[0];
    if (!me || !best) return tierTag(r.name);
    if (me.best || me.vsBestPct < 0.05) return `<span class="tag ok">senin seçimin = öneri</span>${tierTag(r.name)}`;
    return `<span class="tag est" title="${esc(best.name)} önerilir">önerilenden %${f1(me.vsBestPct)} pahalı (${esc(best.name.replace(/^Alternate: /, ''))})</span>${tierTag(r.name)}`;
  }
  function recPanel(main, rate) {
    const rec = recOpen[main] && recOf(main, rate); if (!rec) return '';
    const cur = state.locks[main], ctx = rec.context === 'plan';
    return `<div class="card"><b>Tarif seçenekleri: ${esc(nm(main))} ${f1(rate)}/dk</b> <span class="muted">${ctx ? 'Öneri TÜM PLANA göre: her seçenek bu ürüne zorlanıp seçili hedeflerin tamamı yeniden planlandı. "Tek başına" sütunları ürünü yalnız başına planlar.' : 'Hedef yok: yalnız ürün tek başına planlandı.'} Maliyet = amaç ağırlıklı hammadde (<i>calculated</i>).</span>
      <table><thead><tr><th>Tarif</th><th>Topluluk</th>${ctx ? '<th class="n">Tüm plan maliyeti</th><th class="n">Öneriye göre</th><th class="n">Tüm plan yapı</th><th class="n">Tüm plan MW</th>' : ''}<th class="n">Tek başına maliyet</th><th class="n">Tek başına katı ham /dk</th><th class="n">Su /dk</th><th class="n">Yapı</th><th></th></tr></thead><tbody>${rec.options.map(o => `<tr><td>${esc(o.name)}${o.best ? ' <span class="tag ok">öneri</span>' : ''}${o.bestAlone && !o.best ? ' <span class="tag">tek başına en iyi</span>' : ''}${cur === o.id ? ' <span class="tag">kilitli</span>' : ''}</td><td>${tierTag(o.name) || '–'}</td>${ctx ? `<td class="n">${f1(o.planCost)}</td><td class="n">${o.best ? '–' : '+%' + f1(o.vsBestPct)}</td><td class="n">${o.planMachines}</td><td class="n">${f1(o.planPowerMW)}</td>` : ''}<td class="n">${f1(o.cost)}${!ctx || o.bestAlone ? '' : ' <span class="muted">(+%' + f1(o.vsAlonePct) + ')</span>'}</td><td class="n">${f1(o.solid)}</td><td class="n">${f1(o.water)}</td><td class="n">${o.machines}</td><td><button type="button" data-pick="${o.id}" data-pitem="${main}">Bunu seç</button></td></tr>`).join('')}</tbody></table>
      <p class="note adv">İstediğin tarifi seçebilirsin, en pahalısını bile; seçince kilitlenir, "kilitleri kaldır" ile öneriye dönersin.</p></div>`;
  }
  // Akış şeması: sol=kaynaklar, sağ=hedef; kutu=makine grubu (adet, saat), ok=eşya ve /dk (hesaplanan, ölçülmemiş)
  // şema altı özet: güç, yapı, alternatif tarif sayısı (hesaplanan; sürücü sayısı kesin değil, bazı alternatifler milestone/MAM ile açılır)
  function flowStat() {
    const p = cur.plan, t = p.totals, alt = p.rows.filter(r => r.alt).length;
    return `<div class="flowstat"><span><b>${f1(t.powerMW)}</b> MW</span><span><b>${t.machines}</b> yapı</span><span><b>${p.rows.length}</b> tarif</span><span class="${alt ? 'warnalt' : ''}"><b>${alt}</b> alternatif tarif açılmalı${alt ? ' (çoğu Hard Drive araştırması)' : ''}</span><span class="tag est">hesaplanan</span></div>`;
  }
  // Tüm haritayı (zoom'dan bağımsız) PNG indirir: yakınlaştırmayı geçici sıfırlar, görselleri veri URL'sine gömer (canvas kirlenmesin).
  async function mapPng() {
    const keep = mapView; mapView = { x: 0, y: 0, w: MAPS, h: MAPS }; view(); const sv = document.querySelector('svg.map'); if (!sv) { mapView = keep; view(); return; }
    const c = sv.cloneNode(true); mapView = keep; view();
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink'); c.setAttribute('width', 2400); c.setAttribute('height', 2400); c.removeAttribute('role');
    const toData = async u => { const r = await fetch(u), b = await r.blob(); return new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); };
    const cache = {}; for (const im of c.querySelectorAll('image')) { const h = im.getAttribute('href'); if (!h || h.startsWith('data:')) continue; try { im.setAttribute('href', cache[h] || (cache[h] = await toData(h))); } catch (e) { im.remove(); } }
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' })), img = new Image();
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 2400; cv.getContext('2d').drawImage(img, 0, 0, 2400, 2400); URL.revokeObjectURL(url); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'harita.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }); };
    img.src = url;
  }
  function flowPng() {
    const sv = document.querySelector('#flowbox svg'), gg = $('fg'); if (!sv || !gg) return; const bb = gg.getBBox(), pad = 20, w = Math.ceil(bb.width + 2 * pad), h = Math.ceil(bb.height + 2 * pad), c = sv.cloneNode(true), cg = c.querySelector('#fg');
    cg.setAttribute('transform', `translate(${pad - bb.x} ${pad - bb.y})`); c.setAttribute('width', w); c.setAttribute('height', h); c.setAttribute('viewBox', `0 0 ${w} ${h}`); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('font-family', 'sans-serif');
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = '.fe path{stroke-opacity:.55}.fe text{display:none}.fe.big text{display:block}.nolab .fe text{display:none!important}'; c.insertBefore(st, c.firstChild);
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); bg.setAttribute('width', w); bg.setAttribute('height', h); bg.setAttribute('fill', '#111'); c.insertBefore(bg, st.nextSibling);
    if (!flowLabels) c.setAttribute('class', 'nolab');
    const img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const x = cv.getContext('2d'); x.scale(2, 2); x.drawImage(img, 0, 0); URL.revokeObjectURL(url); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'uretim-semasi.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }); };
    img.src = url;
  }
  let flowOnly = ''; // yalnız bu hedefi besleyen düğümler (boş = hepsi)
  const focusSet = g => { const f = flowOnly && SFCore.diagram.focus(g, flowOnly); return f ? new Set(f.nodes.map(n => n.id)) : null; };
  const focusBar = () => state.targets.length > 1 ? `<div class="focusbar" role="group" aria-label="Hedefe odaklan"><span class="muted">Göster:</span><button type="button" data-focus="" class="${flowOnly && state.targets.some(t => t.item === flowOnly) ? '' : 'on'}">Hepsi</button>${state.targets.map(t => `<button type="button" data-focus="${t.item}" class="${flowOnly === t.item ? 'on' : ''}">${esc(nm(t.item))}</button>`).join('')}</div>` : '';
  let lastSub = null; // son çizilen şema modül şemasıysa sürükleme yeniden çiziminde de o kullanılır (tüm plana dönmesin)
  function flowSvg(sub) { // sub: {plan, targets} verilirse yalnız o modülün şeması (konum/odak ayarları yok sayılır)
    lastSub = sub || null;
    let g = sub ? SFCore.diagram.build(sub.plan, sub.targets) : SFCore.diagram.build(cur.plan, state.targets);
    const fo = sub ? null : flowOnly && SFCore.diagram.focus(g, flowOnly); // paylı görünüm: ortak fabrikanın yalnız seçili hedefe giden kısmı
    if (fo) { g = fo; const byc = {}; g.nodes.forEach(n => (byc[n.col] = byc[n.col] || []).push(n)); Object.values(byc).forEach(a => a.sort((x, y) => x.row - y.row).forEach((n, i) => (n.row = i))); }
    const NW = 210, NH = 78, CX = 300, RY = 112, COL = { raw: '#5b7a99', stock: '#8a7a3a', rec: '#3a4a56', out: '#2f7d4f', sur: '#6b4a4a' };
    const pos = n => (sub ? null : flowPos[n.id]) || { x: 20 + n.col * CX, y: 44 + n.row * RY }, W = 40 + Math.max(g.cols * CX, ...g.nodes.map(n => pos(n).x + NW + 20)), H = 64 + Math.max(g.nodes.length ? Math.max(...g.nodes.map(n => n.row + 1)) * RY : 0, ...g.nodes.map(n => pos(n).y - 44 + NH));
    if (flowT.auto) { const fs = !!document.fullscreenElement, cw = Math.max(300, (fs ? innerWidth : $('view').clientWidth || 900) - 70), k = Math.min(1, cw / W, (fs ? innerHeight - 40 : 520) / H); flowT = { x: 0, y: 0, k, auto: true }; }
    const mx = Math.max(...g.edges.map(e => e.rate), 1), byId = {}; g.nodes.forEach(n => (byId[n.id] = n));
    // bağlantı noktalarını kutu kenarında dağıt (üst üste binmeyi azaltır)
    const slot = (key, other) => { const m = {}; g.edges.forEach(e => (m[e[key]] = m[e[key]] || []).push(e)); Object.keys(m).forEach(id => { m[id].sort((x, y) => byId[x[other]].row - byId[y[other]].row).forEach((e, i, arr) => (e[key + 'Y'] = pos(byId[id]).y + (arr.length === 1 ? NH / 2 : 10 + i * (NH - 20) / (arr.length - 1)))); }); };
    slot('from', 'to'); slot('to', 'from');
    const rates = g.edges.map(e => e.rate).sort((a, b) => a - b), bigT = rates[Math.floor(rates.length * 0.7)] || 0;
    const ed = g.edges.map(e => { const a = pos(byId[e.from]), b = pos(byId[e.to]), x1 = a.x + NW, y1 = e.fromY, x2 = b.x, y2 = e.toY, dx = Math.max(60, Math.abs(x2 - x1) / 2), lw = 1 + 3 * Math.sqrt(e.rate / mx);
      return `<g class="fe${e.rate >= bigT ? ' big' : ''}${flowSel && (e.from === flowSel || e.to === flowSel) ? ' hl' : ''}" data-from="${e.from}" data-to="${e.to}"><path d="M${x1} ${y1}C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}" fill="none" stroke="#F28C28" stroke-width="${lw.toFixed(1)}" ${e.back ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#ah)"><title>${esc(byId[e.from].title)} → ${esc(byId[e.to].title)}: ${esc(e.name)} ${f1(e.rate)}/dk</title></path></g>`; }).join('');
    const edl = g.edges.map(e => { const b = pos(byId[e.to]), x2 = b.x, y2 = e.toY; return `<g class="fe${e.rate >= bigT ? ' big' : ''}${flowSel && (e.from === flowSel || e.to === flowSel) ? ' hl' : ''}" data-from="${e.from}" data-to="${e.to}"><text x="${x2 - 8}" y="${y2 - 3}" text-anchor="end" font-size="10" fill="#ddd" paint-order="stroke" stroke="#171A1D" stroke-width="3">${esc(e.name)} ${f1(e.rate)}</text></g>`; }).join(''); // etiketler kutuların üstünde çizilir (kutular örtmesin)
    const hd = Array.from({ length: g.cols }, (_, c) => `<text x="${20 + c * CX}" y="28" font-size="11" letter-spacing="1" fill="#9aa7b0">${c === 0 ? 'HAMMADDE' : c === g.cols - 1 ? 'HEDEF' : 'AŞAMA ' + c}</text>`).join('');
    const nd = g.nodes.map(n => { const q = pos(n); return `<g class="fn${flowSel === n.id ? ' sel' : ''}" data-fn="${n.id}" style="cursor:pointer"><rect x="${q.x}" y="${q.y}" width="${NW}" height="${NH}" rx="4" fill="${COL[n.kind]}" stroke="#F28C28" stroke-opacity=".5"/><text x="${q.x + 8}" y="${q.y + 20}" font-size="13" font-weight="700" fill="#fff">${esc(n.title.length > 27 ? n.title.slice(0, 26) + '…' : n.title)}<title>${esc(n.title)}</title></text><text x="${q.x + 8}" y="${q.y + 38}" font-size="12" fill="#ffd9a8">${esc(n.sub.length > 33 ? n.sub.slice(0, 32) + '…' : n.sub)}<title>${esc(n.sub)}</title></text>${n.clockTxt ? `<text x="${q.x + 8}" y="${q.y + 54}" font-size="11" fill="#fff">${esc(n.clockTxt)}</text>` : ''}${n.recipe ? `<text x="${q.x + 8}" y="${q.y + 70}" font-size="10" fill="#cfd8dc">${esc(n.recipe.slice(0, 34))}${n.alt ? ' ★' : ''}</text>` : ''}</g>`; }).join('');
    return `<details open class="flowdet"><summary><b>${sub ? esc(sub.title) : 'Üretim akış şeması'}</b> <span class="muted">(ok = eşya ve /dk; kutu = makine adedi · saat; kesikli ok = geri dönen yan ürün; hesaplanan değerler)</span></summary>${sub ? '' : focusBar()}<div id="flowbox" class="${flowLabels ? '' : 'nolab'}" style="display:flex;overflow:hidden;background:#111;border:1px solid #333"><div class="flowtools" role="toolbar" aria-label="Şema araçları"><button type="button" data-flowundo ${flowHist.length ? '' : 'disabled'} title="Geri al" aria-label="Geri al">↶</button><button type="button" data-flowredo ${flowFut.length ? '' : 'disabled'} title="Yinele" aria-label="Yinele">↷</button><button type="button" data-flowfit title="Sığdır" aria-label="Sığdır">⤢</button><button type="button" data-flowfs title="Tam ekran" aria-label="Tam ekran">⛶</button><button type="button" data-flowlab class="${flowLabels ? 'on' : ''}" aria-pressed="${flowLabels}" title="Ok etiketleri" aria-label="Ok etiketlerini göster veya gizle">Aa</button><button type="button" data-flowreset title="Düzeni sıfırla" aria-label="Düzeni sıfırla">⟲</button><button type="button" data-flowpng title="PNG indir" aria-label="PNG indir">⬇</button></div><div class="flowcanvas"><svg width="100%" height="${Math.round(document.fullscreenElement ? innerHeight - 20 : Math.min(560, Math.max(260, H * flowT.k + 20)))}" role="img" aria-label="Üretim akış şeması"><defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#F28C28"/></marker></defs><g id="fg" class="${flowSel ? 'hasSel' : ''}" transform="translate(${flowT.x} ${flowT.y}) scale(${flowT.k})">${hd}${ed}${nd}${edl}</g></svg></div></div>${flowStat()}<div class="muted">Kutuyu sürükle: taşı · boşluğu sürükle: kaydır · tekerlek: yakınlaştır · kutuya tık: okları vurgula · çift tık: sığdır</div></details>`;
  }

  let guideSel = '';
  const DIRN = { bant: 'bant', boru: 'boru hattı', truck: 'kamyon', train: 'tren', drone: 'drone' };
  const grp = (arr, key) => { const m = {}; arr.forEach(s => (m[s[key]] = m[s[key]] || []).push(s)); return Object.values(m); }; // bağlantıları karşı uca göre grupla
  function linkGroups(arr, fromLbl, toLbl, otherKey) {
    return `<ul>${grp(arr, otherKey).map(g => { const a = g[0], modes = [...new Set(g.map(x => DIRN[x.mode] || x.mode))].join(' / '), km = g.reduce((x, y) => Math.max(x, y.km || 0), 0);
      return `<li>${esc(fromLbl(a))} → ${esc(toLbl(a))}: <b>${g.length} eşya</b> (${modes}; ${km} km) <details><summary class="muted">hangi eşya, ne kadar, neyle</summary><ul>${g.map(x => `<li>${esc(x.text)}</li>`).join('')}</ul></details></li>`; }).join('')}</ul>`;
  }
  const saveProd = sd => { const o = {}; if (!sd || !sd.buildings) return o; const R = vRecById(); sd.buildings.forEach(b => { const r = b.recipe && R[b.recipe]; if (!r || !r.t) return; r.o.forEach(([i, a]) => { o[i] = (o[i] || 0) + a * 60 / r.t * (b.clock || 1); }); }); return o; }; // save'deki kurulu makinelerin tarif çıktısı /dk (saat hızı dahil, Somersloop hariç)
  let _rid = null; const vRecById = () => _rid || (_rid = Object.fromEntries(D.recipes.map(r => [r.id, r])));
  function haveCard() {
    if (!saveData) return '';
    const sp = saveProd(saveData.ex), made = {}; cur.plan.rows.forEach(r => r.outputs.forEach(o => { made[o.item] = (made[o.item] || 0) + o.rate; }));
    const items = Object.keys(sp).filter(i => sp[i] >= 0.5 && (made[i] || (state.have || {})[i])).sort((a, b) => sp[b] - sp[a]);
    if (!items.length) return '';
    const on = i => (state.have || {})[i] > 0;
    return `<details><summary><b>Save'deki fabrikalarım plana katılsın mı?</b> <span class="muted">${items.filter(on).length}/${items.length} eşya sayılıyor (sayılan eşya plandan düşer, üretimi senin fabrikandan gelir)</span></summary>
      <p><button type="button" data-haveall="1">Hepsini say</button> <button type="button" data-haveall="0">Hiçbirini sayma</button></p>
      <table><thead><tr><th>Eşya</th><th class="n">Save'de üretim /dk</th><th class="n">Plan istiyor /dk</th><th>Say</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(nm(i))}</td><td class="n">${f1(sp[i])}</td><td class="n">${made[i] ? f1(made[i]) : '-'}</td><td><input type="checkbox" data-have="${i}" ${on(i) ? 'checked' : ''} aria-label="${esc(nm(i))} save'deki fabrikamdan gelsin"></td></tr>`).join('')}</tbody></table>
      <p class="note">Save'deki tarif çıktısı ve makine hızına göre hesaplandı (Somersloop hariç). Bu üretimin başka işlere gittiğini bilemem: sayarsan hepsinin plana ayrıldığı varsayılır.</p></details>`;
  }
  // Yapım şeması: bir fabrikanın makineleri sırayla, soldan sağa kutu zinciri; altında tek satırlık adımlar ("15 makine kur, şu hızda, şu tarifi seç, çıkanı şuraya gönder"). Girdi/çıktı hızları "Ayrıntı" altında.
  const clockTr = t => { const p = (t || '1×%100').split(' + ').map(x => { const m = x.match(/^(\d+)×%(.+)$/); return m ? { n: +m[1], c: m[2] } : null; }).filter(Boolean); return p.length === 1 ? '%' + p[0].c.replace('.', ',') : p.map(x => x.n + ' makine %' + x.c.replace('.', ',')).join(' + '); };
  const splitSub = sub => { const m = String(sub || '').match(/^(.*) ×(\d+)$/); return m ? { name: L(m[1]), n: +m[2] } : { name: L(sub || ''), n: 1 }; };
  function buildCard(b, G, open) {
    const m = cur.modules.modules.find(x => x.id === b.id); if (!m) return '';
    const D0 = SFCore.diagram.build({ raw: m.extractors || [], rows: m.rows, fromStock: [], surplus: [] }, []), want = new Set(b.ids || []);
    const nodes = D0.nodes.filter(n => n.kind === 'raw' || n.kind === 'rec').sort((a, c) => a.col - c.col || a.row - c.row), mine = nodes.filter(n => want.has(n.id)), num = {}; mine.forEach((n, k) => { num[n.id] = k + 1; });
    if (!mine.length) return '';
    const rowOf = id => m.rows.find(r => 'r:' + r.id === id), lab = id => (G.letters[id] ? (id === 'hub' ? 'Merkez' : id.startsWith('mine:') ? 'Maden noktası' : 'Fabrika') + ' ' + G.letters[id] : id);
    const exOf = n => (m.extractors || []).find(x => 'raw:' + x.item === n.id), nodesOf = e => e && e.nodes ? Object.values(e.nodes).reduce((a, x) => a + x, 0) : 0;
    const rawInfo = n => { const e = exOf(n), nn = nodesOf(e), sb = splitSub(n.sub); if (!e || !nn) return { head: `${sb.n} × ${esc(sb.name)}`, extra: e && e.extractor !== 'Build_WaterPump_C' && !/Water|Oil|Extractor/.test(sb.name) ? `hız %${Math.round((e.nodeClock || state.minerClock || 1) * 100)}` : '' }; const ex = Math.max(0, e.stack.machines - nn); return { head: `${nn} × ${esc(sb.name)}`, extra: `hız %${Math.round((e.nodeClock || 1) * 100)}${e.shards ? ' (' + e.shards + ' Power Shard)' : ''}${e.short > 0.5 ? `; yerel düğümler yetmiyor: ${ex} madenci daha ve ${f1(e.short)}/dk başka bölgeden gelmeli` : ''}` }; };
    const cols = {}; mine.forEach(n => (cols[n.col] = cols[n.col] || []).push(n));
    const chain = Object.keys(cols).map(Number).sort((a, c) => a - c).map(c => `<div class="bcol">${cols[c].map(n => { const sb = splitSub(n.sub), ri = n.kind === 'raw' ? rawInfo(n) : null; return `<div class="bbox ${n.kind}"><span class="bnum">${num[n.id]}</span><b>${ri ? ri.head : sb.n + ' × ' + esc(sb.name)}</b><span>${esc(L(n.title))}</span>${n.kind === 'rec' ? `<span>hız ${esc(clockTr(n.clockTxt))}</span>` : ri && ri.extra ? `<span>${esc(ri.extra.split(';')[0])}</span>` : ''}</div>`; }).join('')}</div>`).join('<div class="barrow" aria-hidden="true">➜</div>');
    const steps = mine.map(n => {
      const sb = splitSub(n.sub);
      if (n.kind === 'raw') { const ri = rawInfo(n); return `<li value="${num[n.id]}"><b>${ri.head}</b> kur${ri.extra ? ', ' + esc(ri.extra) : ''}; <b>${esc(L(n.title))}</b> çıkar.</li>`; }
      const r = rowOf(n.id); if (!r) return '';
      const dest = r.outputs.flatMap(o => { const ed = D0.edges.filter(x => x.from === n.id && x.item === o.item).map(x => num[x.to] ? num[x.to] + '. adım (' + splitSub(D0.nodes.find(y => y.id === x.to).sub).name + ')' : 'bu fabrikanın başka aşamasındaki makine'), ln = (cur.modules.links || []).filter(l => l.from === m.id && l.item === o.item).map(l => lab(l.to)); return ed.concat(ln); });
      const ins = r.inputs.map(o => { const ed = D0.edges.filter(x => x.to === n.id && x.item === o.item), from = ed.length ? ed.map(x => num[x.from] ? num[x.from] + '. adım' : 'bu fabrikanın başka aşaması').join(' + ') : ((cur.modules.links || []).filter(l => l.to === m.id && l.item === o.item).map(l => lab(l.from)).join(' + ') || 'dışarıdan'); return `${esc(L(o.name))} ${f1(o.rate)}/dk <span class="muted">← ${esc(from)}</span>`; }).join('; ');
      const outs = r.outputs.map(o => `${esc(L(o.name))} ${f1(o.rate)}/dk`).join('; ');
      return `<li value="${num[n.id]}"><b>${sb.n} × ${esc(sb.name)}</b> kur, hızı <b>${esc(clockTr(n.clockTxt))}</b> yap, tarif: <b>${esc(L(n.recipe))}</b>${n.alt ? ' <span class="tag est" title="Hard Drive araştırmasıyla açılır; açık değilse standart tarifle kur">alternatif</span>' : ''}. Çıkanı ${dest.length ? '<b>' + esc([...new Set(dest)].join(', ')) + '</b>' : 'depoya / fazla'} yolla.<details class="bdet"><summary class="muted">ayrıntı</summary><div>Girdi: ${ins || '-'}</div><div>Çıktı: ${outs}</div></details></li>`;
    }).join('');
    return `<div class="bcard"><div class="bhead"><b>${esc(b.module)}</b> <span class="muted">+${f1(b.mw)} MW</span> ${open ? '' : `<button type="button" data-fac="${esc(b.id)}" class="bopen">Fabrika paneli ▸</button>`}</div><div class="bchain">${chain}</div><ol class="bsteps">${steps}</ol></div>`;
  }
  let facSel = '';
  // Fabrika zinciri: Tier sırasıyla fabrikalar; her kutuda madenciler, adım adım makineler, gönderilen ve gelen.
  // Satır içi değişiklik: planı yeniden hesaplar, etkiyi yazar ("makine 4 -> 2, güç +2,1 MW, hammadde -%50") ve değişen adımları vurgular (hl).
  let hl = new Set(), effectHtml = '', inChange = false, lockIds = null, locked = false, lockMiss = false;
  function change(fn, note, keep) {
    const before = cur; fn(); inChange = true; lockIds = keep && before ? new Set(before.plan.rows.map(r => r.id)) : null; locked = !!lockIds; lockMiss = false; try { recalc(); } finally { inChange = false; lockIds = null; }
    if (!before || !cur || before === cur) return;
    const old = Object.fromEntries(before.plan.rows.map(r => [r.id, r.stack.machines])); hl = new Set();
    cur.plan.rows.forEach(r => { if (old[r.id] !== r.stack.machines) hl.add(r.id); }); Object.keys(old).forEach(id => { if (!cur.plan.rows.some(r => r.id === id)) hl.add(id); });
    const a = before.plan.totals, b = cur.plan.totals, dm = b.machines - a.machines, dp = b.powerMW - a.powerMW, dr = a.rawCost > 0 ? (b.rawCost / a.rawCost - 1) * 100 : 0, sg = x => (x >= 0 ? '+' : '') + f1(x);
    effectHtml = `<div class="note">${note ? esc(note) + ': ' : ''}makine ${a.machines} → ${b.machines} (${dm >= 0 ? '+' : ''}${dm}), güç ${sg(dp)} MW, hammadde ${sg(dr)}% · ${hl.size} adım etkilendi <span class="tag est">calculated</span>${locked ? ' · <span class="muted">tarifler sabit</span> <button type="button" data-reselect>Tarifleri yeniden seç</button>' : lockMiss ? ' · <span class="muted">tarifler sabit tutulamadı (yeni tarif/santral gerekti), serbest çözüldü</span>' : ''}</div>`; $('warn').innerHTML = effectHtml; view();
  }
  // Adım kutusu satır içi ayarlar: hedef hızı, tarif, Somersloop, "bu eşyayı üretme". Değişiklik tüm zinciri yeniden hesaplar (recalc); etki satırı #warn'da (ops.rescale farkı).
  function stepCtl(s) {
    const main = s.out[0] && s.out[0].item, tg = state.targets.find(t => t.item === main), rec = D.recipes.find(r => r.id === s.id), mach = rec && D.machines[rec.m], slots = mach && mach.sloops || 0;
    const alts = main ? D.recipes.filter(r => r.o[0][0] === main && D.machines[r.m].kind === 'production' && !(state.forbid || []).includes(r.id)) : [];
    const sl = state.sloopUser && state.sloopUser[s.id] != null ? String(state.sloopUser[s.id]) : '', ck = (state.clocks || {})[s.id] || 0, open = Array.isArray(state.unlockedAlt) ? new Set(state.unlockedAlt) : null, ids = esc(s.id);
    const am = k => { const b = C.machine.boost(rec.m, k); return `çıktı ×${b.outMult}, aynı çıktı için girdi ve makine ~1/${b.outMult}, güç/makine ×${f1(b.powerMult)}`; };
    return `<details class="stepctl"><summary class="muted">ayarlar</summary>
      ${tg ? `<label>Hedef hız <button type="button" data-tstep="${esc(main)}" data-dir="-1" aria-label="azalt">−</button><input type="number" min="0" step="any" data-trate="${esc(main)}" value="${f1(Math.round(tg.rate * 10) / 10)}" style="width:5.5em"><button type="button" data-tstep="${esc(main)}" data-dir="1" aria-label="artır">+</button>/dk</label> ` : ''}
      ${alts.length > 1 ? `<label>Tarif <select data-lock="${esc(main)}"><option value="">otomatik</option>${alts.map(r => `<option value="${esc(r.id)}"${state.locks[main] === r.id ? ' selected' : ''}>${esc(r.n.replace(/^Alternate: /, 'Alt: '))}${r.alt && open && !open.has(r.id) ? ' (Hard Drive gerekir)' : ''}</option>`).join('')}</select></label> ` : ''}
      <label>Makine hızı <select data-clk="${ids}">${[0, 1, 1.5, 2, 2.5].map(k => `<option value="${k}"${k === ck ? ' selected' : ''}>${k ? '%' + k * 100 : 'genel'}</option>`).join('')}</select></label>
      ${slots ? `<label>Somersloop <select data-sloopr="${ids}"><option value=""${sl === '' ? ' selected' : ''}>otomatik</option>${Array.from({ length: slots + 1 }, (_, k) => `<option value="${k}"${sl === String(k) ? ' selected' : ''}>${k ? 'tak ' + k + '/' + slots : 'takma'}</option>`).join('')}</select></label> <span class="muted">${esc(am(slots))}</span> ` : ''}
      <button type="button" data-forbid="${ids}">Bu tarifi üretme</button></details>`;
  }
  const mimg = id => (id ? `<img src="../assets/ikon/makine/${esc(id)}.png" alt="" width="24" height="24" style="vertical-align:middle" onerror="this.remove()"> ` : ''); // wiki.gg, CC BY-SA; yoksa gizlenir
  const VN = { bant: 'bant', boru: 'boru', truck: 'kamyon', train: 'tren', drone: 'drone' };
  // Yer seçicinin (tüm harita) seçtiği düğümler modüllerdeki madenci satırlarına yazılır: malzeme, düğüm havuzu ve eski görünümler aynı düğümleri kullanır.
  function syncNodes() { const ch = buildChain(), P = ch.placement; if (!P || !cur.modules) return; const by = Object.fromEntries(ch.factories.flatMap(f => f.miners.map(m => [m.item, m])));
    cur.modules.modules.forEach(m => (m.extractors || []).forEach(e => { const x = by[e.item]; if (!P.nodes[e.item] || !x) return; m.machines += x.count - e.stack.machines; m.powerMW += x.powerMW - e.powerMW; Object.assign(e, { nodeList: P.nodes[e.item], short: P.short[e.item], shards: x.shards, powerMW: x.powerMW, stack: Object.assign({}, e.stack, { machines: x.count }) }); })); }
  const buildChain = (noSloopMW, quick) => C.chain.build(cur.plan, { place: true, quick, minerClock: state.minerClock, minerClocks: state.minerClocks, occupied: (state.saveInfo && state.saveInfo.bld) || [], nm, railMargin: state.railMargin, noSloopMW, maxFactories: state.maxFactories, hub: state.hub !== false, posOverride: state.facPos, waterMaxKm: state.waterMaxKm, packClock: state.packClock, depotRates: state.depotRates, depotItems: (state.targets || []).map(t => t.item).concat(Object.keys(state.depotExtra || {})), fuel: cur.fuel, fuels: cur.fuels, nodes: Object.fromEntries(((cur.modules && cur.modules.modules) || []).flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList])) });
  // Plan sekmesi: oyun sonu planı, fabrika başına makine kartları (görsel, adet, çalışma %, Somersloop seçimi). Eski ayrıntılı Fabrika Zinciri görünümü vChain kodda duruyor.
  function planCtx() {
    const hasSl = Object.keys(state.sloops || {}).length || Object.keys(state.sloopUser || {}).some(k => state.sloopUser[k] > 0);
    if (hasSl && cur.noSloop === undefined) { const c0 = C.freedom.compute(Object.assign({}, state, { sloops: {}, sloopUser: {} })); cur.noSloop = c0.ok ? { mw: c0.plan.totals.powerMW, fuel: c0.fuel } : null; }
    const ch = buildChain(hasSl && cur.noSloop ? cur.noSloop.mw : undefined), FS = ch.factories, gr = ch.grid, t = cur.plan.totals, r1 = n => f1(Math.round(n * 10) / 10), nameOf = x => x.replace(/ \(.*\)$/, '');
    const G = C.guide.build(cur.modules, nm, state.unlockedSchematics, state.playerTier || 0, state.reserve, state.genClock), idOf = f => 'fac:' + f.letter;
    const clk = s => s.count <= 1 ? `%${Math.round((s.full ? 1 : s.clockLast) * 100)}` : s.full >= s.count ? '%100' : `${s.full} × %100` + (s.clockLast > 0.005 ? ' + 1 × %' + Math.round(s.clockLast * 100) : '');
    const used = C.shards.sloopsUsed(cur.plan), SC = C.shards.CAP;
    const img = id => `<img src="../assets/ikon/makine/${esc(id)}.png" alt="" onerror="this.style.visibility='hidden'">`;
    const plantTxt = p => `${p.count} × ${esc((D.machines[p.gen] || {}).n || p.gen)}`, pw = F.peakMW ? F.peakMW(cur.plan) : t.powerMW;
    const tot = { machines: FS.reduce((a, f) => a + f.machines, 0), mw: FS.reduce((a, f) => a + f.powerMW, 0) + ch.infra.mw, shards: C.shards.total(cur.plan, ch, state.genClock).total }, gw = v => v >= 10000 ? (Math.round(v / 100) / 10).toLocaleString('tr-TR') + ' GW' : Math.round(v).toLocaleString('tr-TR') + ' MW', int = v => Math.round(v).toLocaleString('tr-TR');
    const sum = [['Makine ve madenci', int(tot.machines)], ['Ortalama güç', gw(tot.mw)], ['En yüksek güç', gw(tot.mw + pw - t.powerMW + ch.infra.peakMW - ch.infra.mw)], ...(ch.infra.mw ? [['Tren ve durak gücü (dahil)', gw(ch.infra.mw)]] : []), ...(tot.shards ? [['Power Shard', `${int(tot.shards)} / ${int(tot.shards > SC.shards ? SC.shardsSloop : SC.shards)}`]] : []), ['Fabrika', FS.length], ['Somersloop', used + ' / ' + SC.sloops], ...(hasSl && cur.noSloop ? [['Somersloop net güç', (t.powerMW - cur.noSloop.mw >= 0 ? '+' : '') + f1(t.powerMW - cur.noSloop.mw) + ' MW']] : []), ['Santral', gr.plants.length ? int(gr.plants.reduce((a, p) => a + p.count, 0)) : '–']].map(([k, v]) => `<div class="sc"><b>${v}</b><span>${k}</span></div>`).join('');
    // Bağlantı etiketleri: her kutuya numara (M1.. madenci, #1.. makine); "← nereden" ve "→ nereye" aynı fabrika içinde numarayla, dışarıyla fabrika harfiyle
    const lbl = {}; FS.forEach(f => { f.miners.forEach((m, k) => { lbl[f.letter + 'm' + k] = 'M' + (k + 1); }); f.steps.forEach(s => { lbl[f.letter + 's' + s.n] = '#' + s.n; }); });
    const links = (f, self) => { const src = it => [...f.miners.map((m, k) => m.item === it && !(self.m === k) ? 'M' + (k + 1) : null), ...f.steps.map(s => s !== self.s && s.out.some(o => o.item === it) ? '#' + s.n : null), ...f.ins.filter(x => x.item === it).map(x => 'Fab ' + x.letter)].filter(Boolean),
        dst = it => [...f.steps.map(s => s !== self.s && (s.in.some(o => o.item === it) || (it === 'Desc_Water_C' && s.water > 0)) ? '#' + s.n : null), ...(it === 'Desc_Water_C' && f.packSteps ? ['Packager (paketleme)'] : []), ...((f.sends.find(x => x.item === it) || { to: [] }).to.map(x => 'Fab ' + x.letter)), ...(((f.sends.find(x => x.item === it) || {}).depot || 0) > 0 ? ['Depot'] : []), ...(((f.sends.find(x => x.item === it) || {}).overToSink || 0) > 0 ? ['Sink'] : [])].filter(Boolean);
      const ins = self.s ? [...self.s.in.map(x => [x.item, x.name]), ...(self.s.water ? [['Desc_Water_C', 'Su']] : [])] : [], outs = self.s ? self.s.out.map(x => [x.item, x.name]) : [[self.mi.item, self.mi.name]];
      const line = (arrow, list, fn) => list.map(([it, n]) => { const l = fn(it); return `<div class="lk${l.some(x => /^(Fab |Depot|Sink)/.test(x)) ? ' ext' : ''}"><b>${arrow}</b> ${esc(nameOf(nm(n)))}: ${l.length ? l.join(', ') : '<span class="err">bağlantı yok</span>'}</div>`; }).join('');
      return line('←', ins, src) + line('→', outs, dst); };
    // Üretim hatları (core/lines.js): merkez kendi içinde demir, çelik, bakır... hatlarına ayrılır; küçük fabrika tek hattır (title null)
    const LN = Object.fromEntries(FS.map(f => [f.letter, C.lines.split(f)])), ST = C.lines.stages(FS), det = sema.det, hatA = (f, id) => `<a href="#sema" data-hat="${f.letter}:${id}">${esc(C.lines.TITLES[id.split(':')[0]] || `Tier ${id.split(':')[1]} adımı`)}</a>`;
    // Şema kutusu: makine sayısı, hemen altında hız ve Somersloop ayarı, sonra durum etiketleri
    const cbox = b => `<div class="cn${b.sloop ? ' sloop' : ''}"><div class="ch">${img(b.img)}<div><div class="q"><b>${int(b.count)}×</b> ${esc(nameOf(b.name))}</div><div class="cr" title="${esc(b.why || '')}">${esc(b.sub)}</div></div>${b.n ? `<span class="nb">${b.n}</span>` : ''}</div>${b.ctl ? `<div class="ctl">${b.ctl}</div>` : ''}<div class="bch">${b.chips.filter(Boolean).map((x, i) => `<span class="clk${i ? ' k2' : ''}">${x}</span>`).join('')}</div>${b.io || ''}</div>`;
    // Bir akışın bant/boru karşılığı: { n: paralel hat, mk }
    const lane = (it, rate) => { const fl = (D.items[it] || {}).f !== 'Solid', a = fl ? C.logistics.pipes() : C.logistics.belts(), b = a.find(x => x.perMin >= rate - 1e-6) || a[a.length - 1]; return b ? { fl, n: Math.max(1, Math.ceil(rate / b.perMin - 1e-9)), mk: 'Mk.' + (b.name.match(/Mk\.(\d)/) || [0, 1])[1] } : { fl, n: 1, mk: '' }; };
    // Detaylı kutu: her eşyanın toplam ve makine başı hızı; makineler yan yana dizilince (manifold) kaç ayırıcı ve birleştirici gerekir
    const ioOf = s => { const li = (d, x) => `<div class="io"><i style="background:${gcolor(x.item)}"></i>${d} ${esc(nameOf(nm(x.name)))} <b>${r1(x.rate)}</b><span title="makine başı">(${r1(x.rate / s.count)}/mk)</span></div>`, cnt = a => a.filter(x => (D.items[x.item] || {}).f === 'Solid').reduce((q, x) => q + Math.max(0, s.count - lane(x.item, x.rate).n), 0), a = cnt(s.in), b = cnt(s.out);
      return `${s.in.map(x => li('←', x)).join('')}${s.water ? li('←', { item: 'Desc_Water_C', name: 'Su', rate: s.water }) : ''}${s.out.map(x => li('→', x)).join('')}${a + b ? `<div class="io mf">${a} ayırıcı · ${b} birleştirici</div>` : ''}`; };
    const MORE = '<button type="button" class="cdet" data-cdet aria-expanded="false">Ayrıntı</button>';
    const card = (s, f, compact, l) => { const rec = D.recipes.find(r => r.id === s.id), slots = rec ? (D.machines[rec.m].sloops || 0) : 0, row = cur.plan.rows.find(r => r.id === s.id) || {}, u = state.sloopUser && state.sloopUser[s.id] != null ? String(state.sloopUser[s.id]) : '';
      const sl = slots ? `<div class="sl">Somersloop <select data-sloopr="${esc(s.id)}" aria-label="Somersloop"><option value=""${u === '' ? ' selected' : ''}>otomatik${row.sloops ? ' (' + row.sloops + '/' + slots + ')' : ''}</option>${Array.from({ length: slots + 1 }, (_, k) => { const ft = row.id ? C.shards.sloopFit(cur.plan, row, k) : { ok: true }; return `<option value="${k}"${u === String(k) ? ' selected' : ''}${ft.ok || u === String(k) ? '' : ' disabled'}>${k ? k + '/' + slots + (ft.need ? ` (${ft.need} adet${ft.ok ? '' : ', yetmez'})` : '') : 'takma'}</option>`; }).join('')}</select>${row.sloops ? '<span>× ' + s.count + ' makine</span>' : ''}</div>` : '';
      const o0 = (s.out[0] || { rate: 0 }), per0 = row.exact ? o0.rate / row.exact : 0, whyN = row.exact ? `Gerek: ${f1(o0.rate)}/dk ${nameOf(nm(o0.name))} ÷ makine başı ${f1(per0)}/dk (%100 hızda) = ${f1(row.exact)} makine${(state.clocks || {})[s.id] ? ' ÷ hız %' + Math.round(state.clocks[s.id] * 100) : ''} → ${s.count} yapı` : '';
      const ck = (state.clocks || {})[s.id], hz = `<div class="sl">Makine hızı % <input type="number" min="1" max="250" step="1" data-clkp="${esc(s.id)}" value="${ck ? Math.round(ck * 100) : ''}" placeholder="100" aria-label="Makine hızı yüzdesi" style="width:5em"></div>`;
      if (compact) return cbox({ img: s.machineId, n: '#' + s.n, count: s.count, name: s.machine, sub: s.recipe.replace(/^Alternate: /, 'Alt: '), why: whyN, ctl: hz + sl, sloop: row.sloops, chips: [clk(s), 'Tier ' + ST.tier[f.letter + s.n], gw(s.powerMW), row.sloops ? `Sloop ${row.sloops}/${slots}` : ''], io: det ? ioOf(s) : outTo(f, l, s.out) });
      return `<div class="mcard${row.sloops ? ' sloop' : ''}" data-ck="s:${esc(s.id)}"><span class="grip" title="Sürükleyip yerini değiştir">⠿</span>${img(s.machineId)}<div><div><span class="nb">#${s.n}</span><span class="cnt">${s.count}×</span><span class="clk">${clk(s)}</span></div><div class="mn">${esc(s.machine)}</div></div>
        <div class="rc"><b>${esc(s.recipe.replace(/^Alternate: /, 'Alt: '))}</b><br>${s.out.map(x => r1(x.rate) + '/dk ' + esc(nameOf(x.name))).join(' + ')} · ${r1(s.powerMW)} MW<div class="why2">${s.in.map(x => r1(x.rate) + ' ' + esc(nameOf(x.name))).join(' + ')}${s.water ? ' + ' + r1(s.water) + ' Su' : ''} → ${s.out.map(x => r1(x.rate) + ' ' + esc(nameOf(x.name))).join(' + ')}<br>${esc(whyN)}</div></div>${links(f, { s })}${hz}${sl}${MORE}</div>`; };
    const mcard = (m, k, f, compact, l) => { const mc = m.item ? `<div class="sl">${m.item === 'Desc_Water_C' ? 'Çıkarıcı' : 'Madenci'} hızı % <input type="number" min="1" max="250" step="1" data-mclk="${esc(m.item)}" value="${(state.minerClocks || {})[m.item] ? Math.round(state.minerClocks[m.item] * 100) : ''}" placeholder="${m.where && m.where.length ? 'oto' : 100}" title="Boş: madenciler düğüme göre otomatik hızlandırılır" aria-label="Madenci hızı yüzdesi" style="width:5em"></div>` : '';
      if (compact) return cbox({ img: m.extractorId, n: 'M' + (k + 1), count: m.count, name: m.extractor, sub: `${nameOf(nm(m.item || m.name))} ${r1(m.rate)}/dk`, ctl: mc, chips: [m.shards ? m.shards + ' Power Shard' : '', gw(m.powerMW || 0)], io: det ? '' : outTo(f, l, [{ item: m.item, name: m.name }]) });
      return `<div class="mcard" data-ck="m:${esc(m.item || k)}"><span class="grip" title="Sürükleyip yerini değiştir">⠿</span>${img(m.extractorId)}<div><div><span class="nb">M${k + 1}</span><span class="cnt">${m.count}×</span></div><div class="mn">${esc(m.extractor)}</div></div><div class="rc">${r1(m.rate)}/dk ${esc(nameOf(nm(m.item || m.name)))}${m.item === 'Desc_Water_C' ? (n => `<div class="why2">${n} çıkarıcı = 1 Mk.2 boru (600 m³/dk): ${Math.floor(m.count / n)} tam boru${m.count % n ? ` + ${m.count % n} çıkarıcı` : ''}</div>`)(Math.max(1, Math.floor(600 / m.perExtractor + 1e-6))) : m.where && m.where.length ? `<div class="why2">${m.where.length} düğüm, hız ${[...new Set(m.where.map(n => '%' + Math.round((n.clock || 1) * 100)))].slice(0, 3).join(', ')}${m.shards ? `, ${m.shards} Power Shard` : ''}</div>` : ''}</div>${links(f, { m: k, mi: m })}${mc}${MORE}</div>`; };
    const pclk = `<div class="sl">Makine hızı % <input type="number" min="1" max="250" step="1" data-pclk value="${state.packClock ? Math.round(state.packClock * 100) : ''}" placeholder="100" aria-label="Paketleyici hızı yüzdesi" style="width:5em"></div>`, gclk = `<div class="sl">Santral hızı % (hepsi) <input type="number" min="1" max="250" step="1" data-gclk value="${state.genClock && state.genClock !== 1 ? Math.round(state.genClock * 100) : ''}" placeholder="100" aria-label="Santral hızı yüzdesi" style="width:5em"></div>`;
    const pkcard = (p, compact) => compact ? cbox({ img: p.machineId, count: p.count, name: p.machine, sub: `${p.recipe} · ${r1(p.rate)} Su/dk`, ctl: pclk, chips: ['%' + Math.round((p.clock || 1) * 100)] }) : `<div class="mcard" data-ck="p:${esc(p.recipe)}"><span class="grip" title="Sürükleyip yerini değiştir">⠿</span>${img(p.machineId)}<div><div><span class="cnt">${p.count}×</span><span class="clk">%100</span></div><div class="mn">${esc(p.machine)}</div></div><div class="rc"><b>${esc(p.recipe)}</b><br>${r1(p.rate)} Su/dk · ${r1(p.powerMW)} MW · su uzak/yüksek, paketli taşınır</div>${pclk}</div>`;
    const pcc = p => cbox({ img: p.gen, count: p.count, name: (D.machines[p.gen] || {}).n || p.gen, sub: `${nameOf(nm(p.fuel))} ${r1(p.rate)}/dk${p.water ? ` · su ${r1(p.water)}/dk` : ''}`, ctl: gclk, chips: ['%' + Math.round((state.genClock || 1) * 100)] });
    const pcard = p => `<div class="mcard plant" data-ck="g:${esc(p.gen)}"><span class="grip" title="Sürükleyip yerini değiştir">⠿</span>${img(p.gen)}<div><div><span class="cnt">${p.count}×</span></div><div class="mn">${esc(L((D.machines[p.gen] || {}).n || p.gen))}</div></div><div class="rc">${esc(nameOf(nm(p.fuel)))} ${r1(p.rate)}/dk${p.water ? ' · su ' + r1(p.water) + ' m³/dk' : ''}</div>${gclk}</div>`;
    // Kutunun altı: çıktının bu hattın dışına gittiği yerler (hat içi bağlantı okla görünür)
    const outTo = (f, l, outs) => outs.map(o => { const sd = f.sends.find(x => x.item === o.item) || { to: [] }, d = [...l.outs.filter(x => x.item === o.item).map(x => `${hatA(f, x.to)} ${r1(x.rate)}`), ...sd.to.map(x => 'Fab ' + x.letter), ...(sd.depot > 0 ? ['Depot'] : []), ...(sd.overToSink > 0 ? ['Sink'] : [])]; return d.length ? `<div class="lk ext"><b>→</b> ${esc(nameOf(nm(o.name)))}: ${d.join(', ')}</div>` : ''; }).join('');
    // Şema: bir hattın kutuları sütunlara (derinlik) dizilir; hattın dışından gelen her girdi "geliş", detayda dışarı giden her akış "gidiş" kutusudur. Oklar mountGraphs'ta çizilir.
    const graphOf = (f, l, extra) => { const WATER = 'Desc_Water_C', depth = {}, edges = [], box = {};
      l.miners.forEach(k => { depth['m' + k] = 0; box['m' + k] = ['m:' + f.miners[k].item, mcard(f.miners[k], k, f, true, l)]; }); l.steps.forEach(s => { depth['s' + s.n] = 1; box['s' + s.n] = ['s:' + s.id, card(s, f, true, l)]; });
      const made = (s, it) => (s.out.find(o => o.item === it) || { rate: 0 }).rate, prod = (it, selfId) => [...l.miners.map(k => f.miners[k].item === it && ['m' + k, f.miners[k].rate]), ...l.steps.map(s => 's' + s.n !== selfId && made(s, it) > 0 && ['s' + s.n, made(s, it)]), ...l.ins.map((x, k) => x.item === it && x.users.includes(selfId) && ['x' + k, x.full])].filter(Boolean);
      const edge = (a, b, it, rate) => { const q = lane(it, rate); edges.push({ a, b, it, rate, fl: q.fl, lab: `${r1(rate)} · ${q.n > 1 ? q.n + '×' : ''}${q.fl ? 'Boru ' : ''}${q.mk}` }); };
      l.steps.forEach(s => { const id = 's' + s.n; [...s.in, ...(s.water ? [{ item: WATER, rate: s.water }] : [])].forEach(x => { const ps = prod(x.item, id), tot = ps.reduce((q, p) => q + p[1], 0) || 1; ps.forEach(([p, w]) => edge(p, id, x.item, x.rate * w / tot)); }); });
      for (let i = 0; i < l.steps.length + 1; i++) edges.forEach(({ a, b }) => { if (a[0] !== 'x' && depth[b] < depth[a] + 1 && depth[a] < l.steps.length + 1) depth[b] = depth[a] + 1; });
      l.ins.forEach((x, k) => { depth['x' + k] = Math.min(...x.users.map(u => depth[u])) - 1; box['x' + k] = [`x:${x.item}:${x.from || x.letter}`, `<div class="pin"><b>${esc(nameOf(nm(x.name)))}</b> ${r1(x.rate)}/dk<br><span>← ${x.item === WATER && x.from ? `<a href="#sema" data-hat="${f.letter}:${x.from}">Su çıkarıcı</a> ${x.src.join(', ')}` : x.from ? `${hatA(f, x.from)} ${x.src.join(', ')}` : 'Fab ' + esc(x.letter)}</span></div>`]; });
      if (det) { const items = {}; [...l.miners.map(k => ['m' + k, f.miners[k].item, f.miners[k].rate]), ...l.steps.flatMap(s => s.out.map(o => ['s' + s.n, o.item, o.rate]))].forEach(([id, it, q]) => (items[it] = items[it] || []).push([id, q]));
        Object.entries(items).forEach(([it, ps]) => { const sd = f.sends.find(x => x.item === it) || { to: [] }, sh = ps.reduce((q, p) => q + p[1], 0) / (sd.made || 1), dep = (sd.depot || 0) + (sd.overToSink || 0); // aynı eşyayı başka hat da üretiyorsa dışarı giden, paya göre
          [...l.outs.filter(x => x.item === it).map(x => [hatA(f, x.to), x.rate, x.to]), ...sd.to.map(x => ['Fab ' + x.letter, x.rate * sh, 'F' + x.letter]), ...(dep > 0 ? [[sd.sinkBlocked ? 'Depot' : sd.depot > 0 ? 'Depot, dolunca Sink' : 'Sink', dep * sh, 'dep']] : [])].forEach(([t, q, key], k) => { const id = `o${it}${k}`, tot = ps.reduce((a, p) => a + p[1], 0) || 1; depth[id] = Math.max(...ps.map(p => depth[p[0]])) + 1;
            box[id] = [`o:${it}:${key}`, `<div class="pin out"><b>${esc(nameOf(nm(it)))}</b> ${r1(q)}/dk<br><span>→ ${t}</span></div>`]; ps.forEach(([p, w]) => edge(p, id, it, q * w / tot)); }); }); }
      const maxd = Math.max(0, ...Object.values(depth)), gn = (nid, key, col, h) => `<div class="gn" data-nid="${esc(nid)}" data-key="${esc(key)}" data-col="${col}">${h}</div>`;
      return `<div class="graph${det ? ' det' : ''}"><div class="gsc"><div class="gin" data-fl="${esc(f.letter)}" data-pl="${esc(f.letter + '/' + l.id + (det ? '#d' : ''))}" data-edges="${esc(JSON.stringify(edges))}">${Object.keys(depth).map(id => gn(id, box[id][0], depth[id], box[id][1])).join('')}${extra ? extra.pk.map((x, k) => gn('p' + k, 'p:' + k, maxd + 1, pkcard(x, true))).join('') + extra.pl.map((x, k) => gn('g' + k, 'g:' + k, maxd + 1, pcc(x))).join('') : ''}</div></div></div>`; };
    // Yapım şeması: solda fabrikanın Tier Tier kurulum sırası, sağda seçilen işin hattı (tek hat, ekrana sığar)
    const semaOf = () => { const f = FS.find(x => x.letter === sema.f) || FS[0]; if (!f) return '<p class="muted">Fabrika yok.</p>'; const ls = LN[f.letter], one = !ls[0] || !ls[0].title, extra = { pk: f.packSteps || [], pl: gr.plants.filter(p => p.factory === f.letter) }, blank = { id: 'guc', title: '⚡ Santral ve paketleme', tier: 0, steps: [], miners: [], ins: [], outs: [] };
      const jobs = ST.byFac[f.letter].slice(); if (!one && extra.pk.length + extra.pl.length) { const t = Math.max(0, ...extra.pl.map(p => C.guide.unlockOf(C.guide.bRec(p.gen)).tier || 0), ...jobs.slice(0, 1).map(j => j.tier)), at = jobs.findIndex(j => j.tier >= t); jobs.splice(at < 0 ? jobs.length : at, 0, Object.assign(blank, { tier: t })); }
      if (!jobs.length) jobs.push(blank);
      const at = Math.max(0, jobs.findIndex(j => j.id === sema.l)), job = jobs[at], built = lsGet('sf-built', {}), keys = j => j.id === 'guc' ? [...extra.pk.map((_, k) => 'p:' + k), ...extra.pl.map((_, k) => 'g:' + k)] : [...j.miners.map(k => 'm:' + f.miners[k].item), ...j.steps.map(s => 's:' + s.id)];
      const pos = id => jobs.findIndex(j => j.id === id), src = [...new Set(job.ins.map(x => x.from || 'F' + x.letter))], ln = id => id[0] === 'F' ? 'Fab ' + id.slice(1) : `${hatA(f, id)} (${pos(id) + 1}. iş)`, before = src.filter(x => x[0] === 'F' || pos(x) < at), after = src.filter(x => x[0] !== 'F' && pos(x) > at);
      const go = (k, t) => jobs[k] ? `<button type="button" data-hat="${f.letter}:${jobs[k].id}">${t}</button>` : `<button type="button" disabled>${t}</button>`;
      return `<div class="vt" role="group" aria-label="Fabrika">${FS.map(x => `<button type="button" data-hat="${x.letter}:" class="${x === f ? 'on' : ''}">Fab ${x.letter} · ${esc((state.facNames || {})[idOf(x)] || x.name.replace(' fabrikası', ''))} <small>${int(x.machines)} makine</small></button>`).join('')}</div>
      <div class="semag"><aside class="jobs" aria-label="Kurulum sırası"><h4>Kurulum sırası</h4>${jobs.map((j, k) => { const ks = keys(j), dn = ks.filter(x => built[f.letter + '|' + x]).length; return `${!k || jobs[k - 1].tier !== j.tier ? `<div class="jt">Tier ${j.tier}</div>` : ''}<button type="button" data-hat="${f.letter}:${j.id}" data-jk="${esc(ks.map(x => f.letter + '|' + x).join('~'))}" class="${k === at ? 'on' : ''}${ks.length && dn === ks.length ? ' ok' : ''}"${k === at ? ' aria-current="step"' : ''}><span class="jn">${k + 1}</span><span>${esc(j.title)}<em>${esc(j.steps.map(s => nameOf(nm(s.out[0].name))).join(', '))}</em></span><small>${dn}/${ks.length}</small></button>`; }).join('')}</aside>
      <section class="hat" data-line="${esc(f.letter + ':' + job.id)}"><div class="hh"><h4>${at + 1}. ${esc(job.title)} <span class="muted">Tier ${job.tier}${job.machines ? ` · ${int(job.machines)} makine` : ''}</span></h4><span class="hn">${go(at - 1, '← Önceki')}${go(at + 1, 'Sonraki →')}</span></div>
      <p class="muted">${before.length ? `Önce hazır olmalı: ${before.map(ln).join(', ')}. ` : ''}${after.length ? `Sonradan bağlanır: ${after.map(ln).join(', ')}. ` : ''}Sayılar bitmiş plana göredir.</p>${graphOf(f, job, (one ? at === jobs.length - 1 : job.id === 'guc') ? extra : null)}</section></div>`; };
    const secOf = (f, noBtn) => { const id = idOf(f), nmv = (state.facNames || {})[id] || '';
      return `<section class="facsec" id="sec-${f.letter}"><div class="fh"><h3>Fabrika ${f.letter}</h3><input data-fid="${esc(id)}" type="text" maxlength="40" value="${esc(nmv)}" placeholder="${esc(f.name.replace(' fabrikası', ''))}" aria-label="Fabrika adı"> <span class="muted">${int(f.machines)} makine · ${gw(f.powerMW)}</span> ${noBtn ? '' : `<button type="button" data-fac="${esc(id)}">📍 Haritada göster</button>`}</div>
        ${`<div class="mgrid">${LN[f.letter].map(l => `${l.title ? `<h4 class="lnh" data-ck="h:${l.id}">${esc(l.title)} <span class="muted">${l.steps.length} adım · ${int(l.machines)} makine</span></h4>` : ''}${l.miners.map(k => mcard(f.miners[k], k, f)).join('')}${l.steps.map(s => card(s, f)).join('')}`).join('')}${(f.packSteps || []).map(x => pkcard(x)).join('')}${noBtn ? gr.plants.filter(p => p.factory === f.letter).map(pcard).join('') : ''}</div>`}</section>`; };
    // Plan sekmesinde santraller fabrikalardan ayrı bölümde; çekmece ve şemada fabrikasının içinde kalır.
    const power = gr.plants.length ? `<section class="facsec powsec" id="sec-guc"><div class="fh"><h3>⚡ Enerji santralleri</h3><span class="muted">${gr.plants.reduce((a, p) => a + p.count, 0)} santral · ortalama tüketim ${gw(tot.mw)} · tek ortak şebeke</span></div><div class="mgrid">${gr.plants.map(p => pcard(p).replace(/<\/div>$/, `<div class="lk ext">Yeri: Fab ${p.factory} (yakıtın çıktığı fabrika)</div></div>`)).join('')}</div></section>` : '';
    return { FS, G, idOf, secOf, semaOf, sum, power, tot, gw, int, rail: ch.rail, feed: ch.feed, infra: ch.infra, placement: ch.placement, plants: gr.plants, LN };
  }
  function planOut(c) {
    const P = cur.plan, tg = (state.targets || []), sz = {}; (state.sizing || []).forEach(r => { sz[r.item] = r; });
    const net = {}, prodIn = {}; P.rows.forEach(r => { r.outputs.forEach(o => { net[o.item] = (net[o.item] || 0) + o.rate; }); r.inputs.forEach(o => { net[o.item] = (net[o.item] || 0) - o.rate; }); }); P.raw.forEach(r => { net[r.item] = (net[r.item] || 0) + r.rate; });
    const bad = Object.entries(net).filter(([i, v]) => v < -1e-6 * Math.max(1, Math.abs(v)) - 1e-6).length, where = it => c.FS.flatMap(f => f.steps.filter(s => s.out.some(o => o.item === it)).map(s => `Fab ${f.letter} #${s.n}`));
    const rows = tg.slice().sort((a, b) => b.rate - a.rate).map(t => { const g = net[t.item] || 0, ok = g >= t.rate * 0.999 - 1e-9, z = sz[t.item], why = z ? `${z.kind === 'çapa' ? '' : esc(z.stage) + ': '}${z.q.toLocaleString('tr-TR')} adet ÷ ${Math.round(z.q / z.rate)} dk` : 'elle eklenen';
      return `<tr><td>${esc(nm(t.item))}</td><td class="n">${f1(t.rate)}</td><td class="muted">${why}</td><td class="n">${f1(g)}</td><td>${where(t.item).slice(0, 4).join(', ') || '-'}</td><td>${ok ? '✓' : '<span class="err">✗</span>'}</td></tr>`; }).join('');
    const okN = tg.filter(t => (net[t.item] || 0) >= t.rate * 0.999 - 1e-9).length;
    return `<details class="why"><summary><b>Çıkış eşyaları ve doğrulama</b> <span class="${okN === tg.length && !bad ? '' : 'err'}">${okN}/${tg.length} hedef karşılanıyor${bad ? `, ${bad} eşyada tüketim üretimi aşıyor` : ', hiçbir eşyada tüketim üretimi aşmıyor'}</span></summary>
      <p class="muted">Hedef hız = oyunun istediği toplam adet ÷ süre. Süreyi Ballistic Warp Drive hızı belirler (Gelişmiş ayarlar). "Planın ürettiği" = tüm makinelerin çıktısı − diğer makinelerin tüketimi + ham madde. Bu, planın kendi içinde tutarlılık kontrolüdür (hesaplandı), oyunda ölçülmedi. Fazlası Depot'a gider.</p>
      <div class="outtab"><table><thead><tr><th>Eşya</th><th class="n">Hedef /dk</th><th>Hedef nereden</th><th class="n">Planın ürettiği /dk</th><th>Nerede üretiliyor</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }
  // Eşya akışı: her eşya için toplam üretim = zincire (başka makinelere) + Depot'a net; inşaat malzemesi toplamı ayrı sütun. "Oyunda kontrol ettim" işareti tarayıcıda kalır (sf-chk).
  function planFlow(c) {
    const P = cur.plan, prod = {}, use = {}, bt = state.buildTotals || {}, chk = lsGet('sf-chk', {});
    P.rows.forEach(r => { r.outputs.forEach(o => { prod[o.item] = (prod[o.item] || 0) + o.rate; }); r.inputs.forEach(o => { use[o.item] = (use[o.item] || 0) + o.rate; }); }); P.raw.forEach(r => { prod[r.item] = (prod[r.item] || 0) + r.rate; });
    const gp = ((buildChain() || {}).grid || {}).plants || []; gp.forEach(q => { use[q.fuel] = (use[q.fuel] || 0) + q.rate; if (q.water) use.Desc_Water_C = (use.Desc_Water_C || 0) + q.water; }); // santral yakıt ve su tüketimi
    const where = it => { const w = c.FS.flatMap(f => [...f.miners.filter(m => m.item === it).map((m, k) => `Fab ${f.letter} M${f.miners.indexOf(m) + 1}`), ...f.steps.filter(s => s.out.some(o => o.item === it)).map(s => `Fab ${f.letter} #${s.n}`)]); return w.slice(0, 3).join(', ') || '-'; };
    const items = [...new Set([...Object.keys(prod), ...Object.keys(bt)])].filter(i => (prod[i] || 0) > 1e-6 || bt[i]).sort((a, b) => ((prod[b] || 0) - (use[b] || 0)) - ((prod[a] || 0) - (use[a] || 0)));
    const fuelSet = new Set([...D.genFuel.map(x => x.fuel), 'Desc_Water_C']), ST = window.SFStacks || { stacks: {} }, tgs = new Set((state.targets || []).filter(t => t.rate > 0).map(t => t.item)), dur = m => m < 120 ? Math.round(m) + ' dk' : m < 2880 ? f1(m / 60) + ' saat' : f1(m / 1440) + ' gün';
    const rows = items.map(i => { const pr = prod[i] || 0, us = Math.min(use[i] || 0, pr), dp = Math.max(0, pr - (use[i] || 0)), on = !!chk[i], keep = tgs.has(i) || !!bt[i], man = keep && tgs.has(i) && (state.depotRates || {})[i] != null ? Math.min(dp, state.depotRates[i]) : null, dep = man != null ? man : dp, cap = ((ST.stacks || {})[i] || 100) * (48 + 5);
      const plant = false, tip = dp < 1e-6 ? '-' : keep ? 'Splitter → Depot → Sink' : 'Splitter → Sink', stk = (ST.stacks || {})[i] || 100, fill = dep < 1e-6 || !keep ? '-' : 'bulut ' + dur(stk * 5 / dep) + ', sandık ' + dur(stk * 48 / dep) + ' (toplam ' + dur(cap / dep) + ')', snk = dp < 1e-6 || plant ? '-' : !keep ? f1(dp) : dp - dep > 1e-6 ? `${f1(dp - dep)} (hep), ${f1(dp)} (dolunca)` : f1(dp) + ' (dolunca)';
      return `<tr class="${on ? 'chkd' : ''}"><td>${esc(nm(i))}</td><td class="n">${f1(pr)}</td><td class="n">${f1(us)}</td><td class="n">${dp > 1e-6 && keep ? '<b>' + f1(dep) + '</b>' + (tgs.has(i) ? `<br><input type="number" min="0" step="any" max="${dp}" data-deprate="${esc(i)}" value="${man != null ? man : ''}" placeholder="hepsi" aria-label="Depot hızı /dk, elle" style="width:5em">` : '') : '-'}</td><td class="n">${bt[i] ? Math.round(bt[i]).toLocaleString('tr-TR') : '-'}</td><td class="n dur">${fill}</td><td class="n">${snk}</td><td class="muted flowout">${esc(tip)}</td><td>${esc(where(i))}</td><td><label class="chkl"><input type="checkbox" data-chk="${esc(i)}" ${on ? 'checked' : ''}> oyunda baktım</label></td></tr>`; }).join('');
    return `<details class="why"><summary><b>Eşya akışı: üretim = zincire + Depot'a</b> <span class="muted">(${items.length} eşya, inşaat malzemeleri dahil)</span></summary>
      <p class="muted">Üretim/dk = bu eşyanın tüm makinelerdeki toplam çıktısı. Zincire = başka makinelerin girdisi. Depot'a = depolanacak eşyalarda (hedef veya inşaatta gereken) artan miktar; kutuya sayı yazarsan o kadarı Depot'a, kalanı doğrudan Sink'e gider. Depo dolma süresi: Splitter'ın Depot çıkışı önce bulut sandığı (5 stack) doldurur, dolunca normal sandığı (48 stack); ikisi de dolunca Splitter'ın gidecek yeri kalmaz ve aynı miktar Sink'e gider. "Çıkış düzeni" okla sırayı gösterir: Splitter önce sonraki makineyi besler, taşan sıradaki yere gider. Süre = stack boyutu (oyun verisinden) × stack sayısı ÷ Depot'a hızı. Depolanmayacak eşyada artan doğrudan Sink'e gider. İnşaat adet = oyun boyunca makineleri kurmak için gereken toplam adet. Enerji santrallerinin yakıt ve su tüketimi "zincire" sütununa dahildir. Sayılar hesaplandı, oyunda ölçülmedi: "oyunda baktım" kutusunu bir sayıyı oyunla karşılaştırınca işaretle.</p>
      <div class="outtab"><table><thead><tr><th>Eşya</th><th class="n">Üretim /dk</th><th class="n">Zincire /dk</th><th class="n">Depot'a /dk</th><th class="n">İnşaat adet</th><th class="n">Depo dolma süresi</th><th class="n">Sink'e /dk</th><th>Çıkış düzeni</th><th>Nerede üretiliyor</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }
  // Ham madde kapasite kontrolü: seçilen bölgenin düğümleri (madenci hızı, bant sınırı) planın ihtiyacını karşılıyor mu
  function planCap() {
    const bad = ((cur.modules || {}).modules || []).flatMap(m => (m.extractors || []).filter(e => e.short > 1e-6 && e.item !== 'Desc_Water_C'));
    const anc = Math.max(0, +(document.getElementById('qAnchor') || {}).value || 0);
    const farL = ((cur.modules || {}).modules || []).flatMap(m => (m.extractors || []).filter(e => (e.nodeList || []).some(n => n.far > 0)).map(e => ({ e, k: e.nodeList.filter(n => n.far > 0).length, km: Math.max(...e.nodeList.map(n => n.far || 0)) / 100000 }))), farBox = farL.length ? `<details class="why"><summary><b>Bölge dışından düğüm</b> <span class="muted">(${farL.length} ham madde)</span></summary><p class="muted">Seçilen bölgenin düğümleri yetmediği için en yakın komşu bölgeden tamamlandı. Taşıma "Tren hatları" bölümüne ve fabrika çekmecesine dahildir.</p><ul>${farL.map(x => `<li>${esc(nm(x.e.item))}: ${x.k} düğüm, en uzağı ${f1(x.km)} km</li>`).join('')}</ul></details>` : '';
    return farBox + (bad.length ? `<div class="card"><b class="err">Ham madde yetmiyor</b><ul>${bad.map(e => `<li>${esc(nm(e.item))}: ${f1(e.rate)}/dk gerekli, seçilen bölgenin düğümleri ${f1(e.rate - e.short)}/dk verebilir (${f1(e.short)}/dk eksik)${e.rate <= e.lateCap ? '; oyun sonu çıkarıcı ve bant seviyesinde yeter' : ''}</li>`).join('')}</ul><p class="muted">Bu bölgeyle yaklaşık en çok Ballistic ${f1(anc * Math.min(...bad.map(e => (e.rate - e.short) / e.rate)))}/dk yapılabilir (doğrusal tahmin). Çare: Ballistic hızını düşür ya da fabrika sayısı/bölge seçimini genişlet. Oyunda ölçülmedi.</p></div>` : `<p class="okline">✓ Ham madde yeterli: düğümler planın tüm ihtiyacını karşılıyor (hesaplandı).</p>`);
  }
  // Kurulum sırası: üretim bağımlılığına göre seviye seviye (ham madde -> son ürün); her seviyede, tüketici makineleri henüz kurulmamış eşyalar Depot/Sink'e gider
  function planOrder(c) {
    const prods = {}, nodes = []; c.FS.forEach(f => { f.miners.forEach((m, k) => { const n = { id: f.letter + 'm' + k, label: 'M' + (k + 1), f: f.letter, ins: [], outs: [{ item: m.item, rate: m.rate || 0 }] }; nodes.push(n); }); f.steps.forEach(st => nodes.push({ id: f.letter + 's' + st.n, label: '#' + st.n + ' ' + st.machine + ' ×' + st.count, f: f.letter, ins: st.in.map(o => o.item).concat(st.water > 0 ? ['Desc_Water_C'] : []), outs: st.out.map(o => ({ item: o.item, rate: o.rate })) })); });
    nodes.forEach(n => n.outs.forEach(o => { (prods[o.item] = prods[o.item] || []).push(n); })); nodes.forEach(n => { n.d = 0; });
    for (let it = 0; it < nodes.length; it++) { let ch = false; nodes.forEach(n => { const d = 1 + Math.max(-1, ...n.ins.map(i => Math.max(-1, ...(prods[i] || []).filter(q => q !== n).map(q => q.d)))); if (n.ins.length && d > n.d) { n.d = d; ch = true; } }); if (!ch) break; }
    const lv = {}; nodes.forEach(n => { (lv[n.d] = lv[n.d] || []).push(n); }); const cons = {}; nodes.forEach(n => n.ins.forEach(i => { cons[i] = Math.min(cons[i] == null ? 1e9 : cons[i], n.d); }));
    // Yürüyüş: her adımda, son bulunulan fabrikaya en yakın olan önce.
    const posF = Object.fromEntries(c.FS.map(f => [f.letter, f.pos])), km = (a, b) => posF[a] && posF[b] ? Math.hypot(posF[a].x - posF[b].x, posF[a].y - posF[b].y) / 100000 : 0; let at = c.FS[0] ? c.FS[0].letter : '', walk = 0;
    const route = ls => { const left = ls.slice(), r = []; while (left.length) { left.sort((a, b) => km(at, a) - km(at, b)); const n = left.shift(), d = km(at, n); walk += d; r.push([n, d]); at = n; } return r; };
    const steps = Object.keys(lv).map(Number).sort((a, b) => a - b).map(d => { const byF = {}; lv[d].forEach(n => { (byF[n.f] = byF[n.f] || []).push(n.label); });
      const early = {}; lv[d].forEach(n => n.outs.forEach(o => { if (o.item !== 'Desc_Water_C' && (cons[o.item] == null || cons[o.item] > d)) early[o.item] = (early[o.item] || 0) + o.rate; }));
      const ex = Object.entries(early).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([i, r]) => `${esc(nm(i))} ${f1(r)}/dk`).join(', ');
      return `<li><b>Adım ${d + 1}:</b> ${route(Object.keys(byF)).map(([l, d]) => `${d > 0.05 ? `<span class="muted">(${f1(d)} km git)</span> ` : ''}Fab ${l}: ${esc(byF[l].join(', '))}`).join(' · ')}${ex ? `<div class="muted">Bu adımdan sonra tüketici makinesi henüz yok, ürettikleri Depot'a (dolunca Sink'e) gider: ${ex}</div>` : ''}</li>`; });
    return `<details class="why"><summary><b>Kurulum sırası</b> <span class="muted">(${steps.length} adım: ham maddeden son ürüne)</span></summary><p class="muted">Bağımlılığa göre dizildi: bir makine, girdisini üreten makinelerden sonra gelir. Aynı adımda birden çok fabrika varsa bulunduğun yere en yakın olan önce yazılır. Fabrikalar arası toplam yol yaklaşık ${f1(walk)} km (kuş uçuşu).</p><ol>${steps.join('')}</ol></details>`;
  }
  function planWhy(c) {
    const tg = state.targets || [], fr = +$('qElevFrom').value || 1, t = cur.plan.totals, af = state.autoFac;
    const list = tg.slice().sort((a, b) => b.rate - a.rate).map(x => `<li>${esc(nm(x.item))}: ${f1(x.rate)}/dk</li>`).join('');
    return `<details class="why"><summary><b>Bu plan nedir? Neden ${c.FS.length} fabrika?</b></summary>
      <p><b>Ne üretir:</b> ${tg.length} eşyayı (Faz ${fr} ile Faz 5 arası asansör teslimleri, Tier 9 varsayımı) sürekli akışla üretir; her eşyanın hızı ve süresi "Çıkış eşyaları" tablosundadır. Fazlalık Depot'a (hızı elle ayarlanır) ya da AWESOME Sink'e gider. Sonunda elinde: ${c.int(c.tot.machines)} makine ve madenci, ${c.gw(c.tot.mw)} ortalama güç ve bu liste olur.</p>
      <p><b>Neden ${c.FS.length} fabrika:</b> ${c.FS[0] && c.FS[0].hub ? 'Katı malzemeler tek merkezde toplanır; ham petrol ve azot gibi akışkanlar taşınması zor olduğu için kaynağının yanında işlenir. Merkez kendi içinde üretim hatlarına (demir, çelik, bakır, elektronik...) ayrılır; her hattın ayrı şeması vardır. Gelişmiş ayarlardaki "Merkez + uydu" kutusu kapatılırsa ham madde ailesine göre bölünür.' : af ? `Haritadaki gerçek ham madde düğümlerine göre otomatik seçildi (denenen "en çok fabrika" değerleri: ${af.tried.map(x => `${x.K} → ${x.factories} fabrika, ${Math.round(x.km)} km/dk taşıma`).join('; ')}). Az fabrika = az taşıma ama dev fabrika; çok fabrika = küçük fabrikalar ama uzun hat.` : `Ham maddeler bulundukları yere göre gruplandı (en çok ${state.maxFactories || 'sınırsız'} fabrika, Gelişmiş ayarlardan değişir).`} Her fabrika kendi yakınındaki madenleri kullanır, gerisini diğer fabrikalardan alır (kutudaki "Fab B" gibi etiketler).</p>
      <p><b>Kutuları okuma:</b> #1, #2 makine numarasıdır; "← girdi: #3" o malzemenin hangi kutudan geldiğini, "→ çıktı: #5, Fab B, Depot" nereye gittiğini gösterir. M1 madenci kutusudur.</p>
      <details><summary>Hedef listesi (${tg.length})</summary><ul>${list}</ul></details></details>`;
  }
  function vSema() { const c = planCtx(); return `<div class="semawrap"><div class="gtool"><button type="button" data-gz="-" title="Uzaklaştır">−</button><span class="gzv">%${Math.round((gZoom || 1) * 100)}</span><button type="button" data-gz="+" title="Yakınlaştır (Ctrl+tekerlek)">+</button><button type="button" data-greset>⟲ Düzeni sıfırla</button><button type="button" data-gfit title="Hattı ekrana sığdırır; ayrıntı için + ya da Ctrl+tekerlek">↔ Sığdır</button><button type="button" data-gfull>${document.fullscreenElement ? '✕ Tam ekrandan çık' : '⛶ Tam ekran'}</button><button type="button" data-det aria-pressed="${sema.det}" class="${sema.det ? 'on' : ''}">🔍 Detaylı görünüm</button><span class="muted">${sema.det ? 'Kare = ayırıcı (Splitter), daire = boru kavşağı; 2×Mk.6 = iki paralel bant, her bantta bir ayırıcı. Bantlar dolunca akış ihtiyaca göre oturur. Parantez = makine başı hız. Hesaplandı, oyunda ölçülmedi.' : 'Detaylı görünüm bant bölünmesini ve ayırıcıları çizer.'}</span></div>${c.semaOf()}</div>`; }
  $('view').addEventListener('click', e => { const z = e.target.closest('[data-gz]'); if (z) { setZoom(zNow + (z.dataset.gz === '+' ? 0.1 : -0.1)); return; } if (e.target.closest('[data-creset]')) { try { localStorage.removeItem('sf-corder'); } catch (x) { /* özel mod */ } view(); return; } if (e.target.closest('[data-greset]')) { try { localStorage.removeItem('sf-gpos'); } catch (x) { /* özel mod */ } view(); return; } if (e.target.closest('[data-gfit]')) { setZoom(null); return; } if (e.target.closest('[data-det]')) { sema.det = !sema.det; lsSet('sf-sema', sema); view(); return; } { const h = e.target.closest('[data-hat]'); if (h) { e.preventDefault(); const v = h.dataset.hat; sema.f = v[0]; sema.l = v.slice(2) || null; lsSet('sf-sema', sema); view(); return; } } if (e.target.closest('[data-gfull]')) { if (document.fullscreenElement) document.exitFullscreen(); else $('view').requestFullscreen().catch(() => {}); } });
  const ptName = (c, k) => k.startsWith('maden:') ? (p => nm(p[1]) + ' madeni' + (p[2] ? ' ' + p[2] : ''))(k.split(':')) : 'Fab ' + k;
  // Yer seçimi (chain.placement): her fabrika için seçilen nokta, ceza dökümü ve ikinci en iyi yer
  function planSites(c) {
    const p = c.placement; if (!p) return ''; const si = state.saveInfo, lock = si && !(state.saveMode === 'ignore' && !state.keepLocks), m = v => Math.round(v / 100).toLocaleString('tr-TR');
    const rows = c.FS.map((f, i) => { const x = p.info[i], w = f.waterLift, man = state.facPos && state.facPos[f.letter], sum = x.raw + x.water + x.link + x.terrain || 1, pc = v => '%' + Math.round(v / sum * 100), km = f.rawIn.reduce((a, r) => a + r.avgM * r.rate, 0) / (f.rawIn.reduce((a, r) => a + r.rate, 0) || 1);
      return `<tr data-site="${f.letter}"><td><b>Fab ${f.letter}</b> · ${esc((state.facNames || {})[c.idOf(f)] || f.name)}${man ? ' <span class="muted">(yerini sen seçtin)</span>' : ''}</td><td>${esc(x.cell)} · x ${m(p.pos[i].x)} m, y ${m(p.pos[i].y)} m</td><td class="n">${f1(km / 1000)} km</td><td class="n">${w ? f1(w.distM / 1000) + ' km' : '-'}</td><td class="n">${f.site ? Math.round(f.site.roughM) + ' m' : '-'}</td><td class="n">${pc(x.raw)} / ${pc(x.water)} / ${pc(x.link)} / ${pc(x.terrain)}</td><td>${x.second ? `${esc(x.second.cell)} · x ${m(x.second.x)} m, y ${m(x.second.y)} m (toplam +%${f1(x.second.dPct)})` : '-'}</td></tr>`; }).join('');
    return `<details class="why" id="yerler"><summary><b>Fabrika yerleri</b> <span class="muted">(tüm harita tarandı${lock ? `; kayıttaki ${si.usedNodes.length} kullanılan düğüm hariç` : ''})</span></summary><p class="muted">Haritada 254 m aralıklı her nokta denendi. Yer ve düğümler birlikte seçildi: ham madde uzaklığı, döşenecek hat, su uzaklığı ve yüksekliği, öbür fabrikalar, arazi pürüzü, alana düşen düğüm ve su. ${p.worst != null ? `Ağırlıklar varsayım olduğu için ${p.scenarios} farklı ağırlık durumunda denendi; bu yerleşim en kötü durumda en iyiden en çok %${f1(p.worst * 100)} geride. ` : ''}Sonuç tahmin.${si && si.bld ? ' Kayıttaki binaların üstüne fabrika konmadı.' : ''}${si && si.purity && si.purity !== 'NPS_Default' ? ` Kayıttaki düğüm saflığı ayarı: ${esc(si.purity)}${C.world.setPurity(si.purity) ? ', hesaba katıldı' : ', düğüm bazında bilinmediği için uygulanamadı'}.` : ''} "2. en iyi yer" en az 1 km uzaktaki sıradaki seçenektir.</p><div class="outtab"><table><thead><tr><th>Fabrika</th><th>Yer</th><th class="n">Ham maddeye ortalama</th><th class="n">Suya</th><th class="n">Yükseklik farkı</th><th class="n">Ceza payı: ham madde / su / fabrikalar / arazi</th><th>2. en iyi yer</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }
  // Altyapı listesi (chain.infra): adetler tahmin, birim maliyet oyun dosyasından
  function planInfra(c) {
    const x = c.infra; if (!x || !x.rows.length) return ''; const T = { ray: 'Tren ağı', yol: 'Kamyon ve drone', guc: 'Elektrik ve pompa', ic: 'Fabrika içi' };
    return `<details class="why" id="infra"><summary><b>Altyapı</b> <span class="muted">(ray, durak, tren, direk, asansör, bant, temel; ortalama ${c.gw(x.mw)})</span></summary><p class="muted">Birim maliyetler oyun dosyasından, adetler tahmin. Ray gidiş ve dönüş için çift, her 12 m bir parça sayıldı. Her akış yönü iki uçta ayrı durak ister. Fabrika içi parçalar, örnek bir kayıttaki ${SFInfra.sampleMachines} makinenin makine başına ortalamasıyla hesaplandı; bant türleri de o kayıttaki karışım. Temel, fabrika alanı ÷ 64 m². Köprü ayağı, ray en çok %15 eğimle zemini izlerken altında kalan boşluktan (127 m karo). Kule hattı fabrikaları 300 m aralıkla bağlar, madenlere direk hattı gider. İstasyon sürekli 50 MW, platform yalnız yükleme ve boşaltmada 50 MW sayıldı (wiki). Hepsi inşaat malzemesine dahildir.</p>
      <div class="infg">${Object.keys(T).map(k => { const r = x.rows.filter(y => y.group === k); return r.length ? `<div><h4>${T[k]}</h4><div class="outtab"><table><thead><tr><th>Parça</th><th class="n">Adet</th></tr></thead><tbody>${r.map(y => `<tr data-infra="${esc(y.id)}"><td>${esc(y.unit ? L(y.name) : lang === 'en' ? y.name : lang === 'tr' ? y.tr : `${y.name} (${y.tr})`)}${y.unit ? ` <span class="muted">(${esc(y.unit)})</span>` : ''}</td><td class="n">${c.int(y.count)}</td></tr>`).join('')}</tbody></table></div></div>` : ''; }).join('')}</div></details>`;
  }
  // Ortak tren ağı (chain.rail): hat, vagon, tren sayısı, kalkış aralığı ve durak filtresi
  function planRail(c) {
    const r = c.rail; if (!r || !r.lines.length) return ''; const dk = s => s < 120 ? Math.round(s) + ' sn' : f1(s / 60) + ' dk';
    const rows = r.lines.map(l => { const at = k => { const up = l.items.filter(i => i.from === k), dn = l.items.filter(i => i.to === k); return `<b>${esc(ptName(c, k))}</b>: ${[dn.length ? 'boşalt ' + dn.map(i => esc(nm(i.item))).join(', ') : '', up.length ? 'yükle ' + up.map(i => esc(nm(i.item))).join(', ') : ''].filter(Boolean).join('; ')}`; };
      return `<tr><td>${esc(ptName(c, l.a))} ↔ ${esc(ptName(c, l.b))}</td><td>${l.items.map(i => `${esc(nm(i.item))} ${f1(i.rate)}/dk: ${i.cars} vagon`).join('<br>')}</td><td class="n">${f1(l.distanceM / 1000)} km</td><td class="n">${l.trains}</td><td class="n">${dk(l.everySec)}</td><td>${at(l.a)}<br>${at(l.b)}</td></tr>`; }).join('');
    return `<details class="why"><summary><b>Tren hatları</b> <span class="muted">(${r.trains} tren, ${f1(r.railM / 1000)} km ortak ray)</span></summary><p class="muted">Duraklar tek ray ağında birleşir; her hattı ayrı döşemek ${f1(r.separateM / 1000)} km tutardı. Her tren 1 lokomotif + 4 vagon. Ray boyu = kuş uçuşu × 1,25 tahmini; seyir süresine eğim, sinyal ve kalkış/duruş için %${Math.round(r.margin * 100)} pay eklendi (varsayım, Gelişmiş ayarlar). Yoğun ağda gidiş ve dönüş için çift ray döşe. 500 m içindeki madenler bir durakta toplanır; düğümlerden durağa toplam ${f1(c.feed.m / 1000)} km bant/boru inşaat malzemesine dahildir. Ray, durak ve tren adetleri "Altyapı" listesindedir.</p>
      <div class="outtab"><table><thead><tr><th>Hat</th><th>Eşya ve vagon</th><th class="n">Yol</th><th class="n">Tren</th><th class="n">Kalkış aralığı</th><th>Durak filtresi</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h4>Ray parçaları: eğim ve trafik</h4><p class="muted">Kot farkı 127 m'lik arazi karolarından (tahmin). Tren aralığı: o parçadan bir yönde kaç saniyede bir tren geçtiği; sinyal bloğu bu süreden önce boşalmalı.</p>
      <div class="outtab"><table><thead><tr><th>Parça</th><th class="n">Boy</th><th class="n">Kot farkı</th><th class="n">En dik 500 m</th><th class="n">Tren aralığı</th></tr></thead><tbody>${r.edges.slice().sort((x, y) => (x.everySec || 1e9) - (y.everySec || 1e9)).map(e => `<tr data-seg><td>${esc(ptName(c, e.a))} ↔ ${esc(ptName(c, e.b))}</td><td class="n">${f1(e.m / 1000)} km</td><td class="n">${e.riseM == null ? 'bilinmiyor' : Math.round(e.riseM) + ' m'}</td><td class="n">%${Math.round(e.grade * 100)}</td><td class="n">${e.everySec ? dk(e.everySec) : '-'}</td></tr>`).join('')}</tbody></table></div></details>`;
  }
  // Telefon için sade liste: tablo ve şema yok; "yaptım" işareti Yapım şemasıyla ortak (sf-built)
  function vListe() {
    const c = planCtx(), b = lsGet('sf-built', {}), n2 = x => x.replace(/ \(.*\)$/, ''), row = (k, h) => `<li><label class="chkl"><input type="checkbox" data-lbk="${esc(k)}"${b[k] ? ' checked' : ''}> <span>${h}</span></label></li>`;
    return `<div class="sade"><p><button type="button" data-liste="0">← Plana dön</button> <button type="button" data-print>🖨 Yazdır / PDF</button></p>${c.FS.map(f => `<details open><summary><b>Fabrika ${f.letter} · ${esc((state.facNames || {})[c.idOf(f)] || f.name)}</b> <span class="muted">${f.machines} makine</span></summary><ul>${c.LN[f.letter].map(l => `${l.title ? `<li class="lnh"><b>${esc(l.title)}</b></li>` : ''}${l.miners.map(k => f.miners[k]).map(m => row(f.letter + '|m:' + m.item, `<b>${m.count}×</b> ${esc(n2(m.extractor))}: ${esc(nm(m.item))}`)).join('')}${l.steps.map(s => row(f.letter + '|s:' + s.id, `#${s.n} <b>${s.count}×</b> ${esc(n2(s.machine))}: ${esc(n2(s.recipe).replace(/^Alternate: /, 'Alt: '))} → ${s.out.map(o => f1(o.rate) + '/dk ' + esc(nm(o.item))).join(' + ')}`)).join('')}`).join('')}${c.plants.filter(p => p.factory === f.letter).map((p, k) => row(f.letter + '|g:' + k, `<b>${p.count}×</b> ${esc((D.machines[p.gen] || {}).n || p.gen)}: ${esc(nm(p.fuel))} ${f1(p.rate)}/dk`)).join('')}</ul></details>`).join('')}</div>`;
  }
  function vPlanCards() { const c = planCtx(); return `<div class="sumstrip">${c.sum}</div><nav class="jump" aria-label="Fabrikaya git">${c.FS.map(f => `<a href="#sec-${f.letter}">Fab ${f.letter} · ${esc((state.facNames || {})[c.idOf(f)] || f.name.replace(' fabrikası', ''))}</a>`).join('')}${c.power ? '<a href="#sec-guc">⚡ Santraller</a>' : ''}</nav>${planWhy(c)}${planOut(c)}${planCap()}${planFlow(c)}${planSites(c)}${planRail(c)}${planInfra(c)}${planOrder(c)}<div class="gtool"><button type="button" data-liste="1">📱 Sade liste</button><button type="button" data-creset>⟲ Kart düzenini sıfırla</button> <button type="button" data-cmore aria-pressed="${document.body.classList.contains('cmore')}">Kart ayrıntıları</button><span class="muted">Kartları ⠿ tutamacından sürükleyip istediğin sıraya koyabilirsin.</span></div>${c.FS.map(f => c.secOf(f)).join('') || '<p class="muted">Fabrika yok.</p>'}${c.power}`; }
  function vChain() {
    const hasSl = Object.keys(state.sloops || {}).length || Object.keys(state.sloopUser || {}).some(k => state.sloopUser[k] > 0);
    if (hasSl && cur.noSloop === undefined) { const c0 = C.freedom.compute(Object.assign({}, state, { sloops: {}, sloopUser: {} })); cur.noSloop = c0.ok ? { mw: c0.plan.totals.powerMW, fuel: c0.fuel } : null; } // Somersloop'suz karşılaştırma (hesaplandı), plan başına bir kez
    const ch = buildChain(hasSl && cur.noSloop ? cur.noSloop.mw : undefined), F = ch.factories, r1 = n => f1(Math.round(n * 10) / 10), name = x => esc(x.replace(/ \(.*\)$/, ''));
    const clk = s => s.count <= 1 ? `%${Math.round((s.full ? 1 : s.clockLast) * 100)}` : s.full >= s.count ? '%100' : `${s.full} × %100` + (s.clockLast > 0.005 ? ` + 1 × %${Math.round(s.clockLast * 100)}` : '');
    let snapNew = false; F.forEach(f => { if (state.facDone[f.name] === true) { state.facDone[f.name] = Object.fromEntries(f.steps.map(x => [x.id, x.count])); snapNew = true; } }); if (snapNew) persist(); // 'kurdum' anındaki makine adetleri; sonraki hız değişiminde yalnız fark gösterilir
    const addOf = f => { const sn = state.facDone[f.name]; return sn && typeof sn === 'object' ? f.steps.map(x => ({ x, d: x.count - (sn[x.id] || 0) })).filter(o => o.d !== 0) : []; };
    const doneN = F.filter(f => state.facDone[f.name]).length, doneM = F.filter(f => state.facDone[f.name]).reduce((a, f) => a + f.machines, 0), allM = F.reduce((a, f) => a + f.machines, 0), progress = `<p><progress max="${allM}" value="${doneM}" aria-label="Kurulum ilerlemesi"></progress> ${doneN}/${F.length} fabrika kuruldu · ${doneM}/${allM} makine (%${allM ? Math.round(doneM / allM * 100) : 0})</p>`;
    const inv = saveData ? stockOf(saveData.ex) : null, matBox = f => { const rows = Object.entries(f.materials).sort((a, b) => b[1] - a[1]); if (!rows.length) return ''; return `<details><summary class="muted">Yapım malzemesi (makineler; bant, boru, direk, santral hariç)${inv ? ' · envanter + Depot ile' : ''}</summary><ul>${rows.map(([i, n]) => `<li>${esc(nm(i))}: ${Math.round(n)}${inv ? ` <span class="${(inv[i] || 0) >= n ? 'ok' : 'err'}">(${Math.round(inv[i] || 0)} var${(inv[i] || 0) >= n ? '' : ', ' + Math.round(n - (inv[i] || 0)) + ' eksik'})</span>` : ''}</li>`).join('')}</ul></details>`; };
    const waterBox = f => { const w = f.waterLift; if (!w) return ''; if (!w.ok) return `<p class="muted">Su: ${r1(w.perMin)} m³/dk; yükseklik farkı hesaplanamadı (${esc(w.note || '')}); en yakın su ${(w.distM / 1000).toFixed(1)} km.</p>`; const adv = { duz: 'düz boru yeter (≤10 m)', pompa: `${w.pumps} × Pompa Mk.2 (10-55 m yük)`, yuksek: 'yükseklik fazla (>55 m): paketleme (Packager/tren) ya da fabrikayı suya yaklaştır' }[w.verdict]; const wp = f.waterPack ? ` <b>Paketleme:</b> ${f.waterPack.packagers} Packager (kaynakta) + ${f.waterPack.unpackagers} Unpackager (fabrikada), ${esc(f.waterPack.why)}; paketli su kamyon/trenle taşınır, boş şişe geri döner.` : ''; return `<p class="${w.verdict === 'yuksek' ? 'err' : 'muted'}"><b>Su:</b> ${r1(w.perMin)} m³/dk · en yakın su ${(w.distM / 1000).toFixed(1)} km · ${w.ridgeZM != null ? `hat üstü tepe ${r1(w.ridgeZM)} m (karo verisi ${esc(w.ridgeKnown)} adım), ` : ''}tepe/zemin − su = ${r1(w.dzM)} m → ${adv} <span class="tag est">tahmin</span> <span class="muted">(su yüksekliği en yakın su noktasından, zemin en yakın düğümden; kıyı çizgisi/arazi verisi yok)</span>${wp}</p>`; };
    const need = f => f.steps.reduce((a, x) => a + (x.full != null ? x.full + (x.clockLast || 0) : x.count), 0) >= 0 ? f.steps.map(x => [x.id, x.full != null ? x.full + (x.clockLast || 0) : x.count]) : [];
    const hr = saveData ? haveRec(saveData.ex) : null, saveOk = f => hr && f.steps.length && need(f).every(([id, n]) => (hr[id] || 0) >= n - 0.01);
    const next = F.find(f => !state.facDone[f.name]), ordering = `<details open><summary><b>Kurulum sırası</b> <span class="muted">(ham madde ailesinin açıldığı Tier'a göre; her fabrika yalnız öncekilerden girdi alır)</span></summary><ol>${F.map(f => `<li>${state.facDone[f.name] ? '<s>' : ''}Fabrika ${f.letter} · ${esc(f.name)}: ${f.machines} makine${hr && saveOk(f) ? ' <span class="tag ok">save\'de kurulu görünüyor</span>' : ''}${state.facDone[f.name] ? '</s>' : ''}</li>`).join('')}</ol>${hr ? `<button type="button" data-autodone>Save'den "kurdum" işaretle</button> ` : ''}<span class="muted">Fabrika içi sıra: önce madenler ve gelen hatlar, sonra kartın numaralı adımları.</span></details>`;
    const todayBox = next ? `<div class="card"><b>Bugün ne kuruyorum?</b> Fabrika ${next.letter} · ${esc(next.name)}: ${next.machines} makine, ${r1(next.powerMW)} MW. ${esc(next.why || '')}${inv ? (() => { const miss = Object.entries(next.materials).filter(([i, n]) => (inv[i] || 0) < n).map(([i, n]) => `${esc(nm(i))} ${Math.round(n - (inv[i] || 0))}`); return miss.length ? ` <span class="err">Eksik malzeme: ${miss.slice(0, 6).join(', ')}${miss.length > 6 ? '…' : ''}</span>` : ' <span class="ok">Malzeme envanterde var.</span>'; })() : ''}</div>` : '<div class="card"><b>Bugün ne kuruyorum?</b> Tüm fabrikalar kuruldu olarak işaretli.</div>';
    const demo = saveData && saveData.ex.buildings && hr ? (() => { const depth = {}; F.forEach((f, fi) => f.steps.forEach(x => { depth[x.id] = fi * 1000 + x.n; })); const rows = Object.keys(hr).filter(id => depth[id] == null).concat(Object.keys(hr).filter(id => depth[id] != null).sort((a, b) => depth[b] - depth[a])); return rows.length ? `<details><summary><b>Yıkma sırası</b> <span class="muted">(yeni plan çalışınca eski kurulu hatlar; planda olmayan tarifler önce, sonra son aşamadan başa)</span></summary><ol>${rows.slice(0, 40).map(id => `<li>${esc(((D.recipes.find(r => r.id === id) || { n: id }).n))} · ${f1(hr[id])} makine eşdeğeri${depth[id] == null ? ' (planda yok)' : ''}</li>`).join('')}</ol>${rows.length > 40 ? `<p class="muted">+${rows.length - 40} tarif daha</p>` : ''}</details>` : ''; })() : '';
    const warnBox = ch.warnings.length ? `<div class="note">${ch.warnings.map(w => `<div><span class="tag est">darboğaz</span> ${esc(w.text)}</div>`).join('')}</div>` : '';
    const gr = ch.grid, gc = state.genClock || 1, plantTxt = p => `${p.count} × ${esc((D.machines[p.gen] || {}).n || p.gen)} (${name(nm(p.fuel))} ${r1(p.rate)}/dk${p.water ? ', su ' + r1(p.water) + ' m³/dk' : ''}) · Fabrika ${p.factory}`;
    const slBox = gr.sloopExtraMW > 0.05 ? (() => { const ns = cur.noSloop && cur.noSloop.fuel, ex = gr.plants[0] && ns ? gr.plants[0].count - ns.count : 0; return `<div>Somersloop: <b>+${r1(gr.sloopExtraMW)} MW</b>${ex > 0 ? `, <b>+${ex} santral</b> (${gr.plants[0].count} yerine ${ns.count} olurdu)` : ''} <span class="tag est">calculated</span> <span class="muted">(oyunda ölçülmedi: çıktı çarpanı² varsayımı)</span></div>`; })() : '';
    // Tier takvimi (Rehber'deki guide.power ile aynı hesap): hangi Tier'da kaç MW, hangi santral.
    const powerSched = () => { if (!cur.modules) return ''; const pw = C.guide.build(cur.modules, nm, state.unlockedSchematics, state.playerTier || 0, state.reserve, state.genClock).power; return pw.length ? `<details><summary>Enerji takvimi (Tier Tier)</summary><table><thead><tr><th>Tier</th><th class="n">Pay dahil MW</th><th>Önerilen santral</th></tr></thead><tbody>${pw.map(r => `<tr><td>${r.tier}</td><td class="n">${r1(r.needMW)}</td><td>${r.pick ? r.pick.count + ' × ' + esc(L(r.pick.name)) : '-'}</td></tr>`).join('')}</tbody></table></details>` : ''; };
    const linkParts = () => { const rows = Object.entries(ch.parts || {}); return rows.length ? `<details><summary>Bant/boru parça adedi</summary><table><thead><tr><th>Tür</th><th class="n">Bağlantı</th><th class="n">Parça (2 m)</th></tr></thead><tbody>${rows.map(([k, e]) => `<tr><td>${esc(k)}</td><td class="n">${e.n}</td><td class="n">${e.pieces}</td></tr>`).join('')}</tbody></table><p class="note">Direk, destek, yükseltici ve tren/kamyon/drone yolu dahil değil. <span class="tag est">calculated</span></p></details>` : ''; };
    const gridBox = `<div class="card"><b>Enerji (tek şebeke)</b> Tüketim ${r1(gr.consumptionMW)} MW${state.reserve ? ' (+%' + Math.round(state.reserve * 100) + ' yedek)' : ''}.${gr.plants.length ? ' Santral: ' + gr.plants.map(plantTxt).join('; ') + '.' : ' Santral yakıtı planda değil (Ayarlar).'} Güç hattı santralin fabrikasından diğer fabrikalara gider. ${slBox}${powerSched()}${linkParts()}</div>`;
    const strip = F.map(f => `<b>${f.letter}</b> ${name(f.name.replace(' fabrikası', ''))}`).join(' → ');
    const links = ch.links.reduce((o, l) => { const k = l.from + '→' + l.to; (o[k] = o[k] || []).push(`${name(nm(l.item))} ${r1(l.rate)}`); return o; }, {});
    const tlines = ch.links.filter(l => l.transport).map(l => { const t = l.transport, o = t.options.find(x => x.mode === t.pick), sp = t.split; return `<li>${esc(l.from + '→' + l.to)} ${name(nm(l.item))} ${r1(l.rate)}/dk, ${(t.distanceM / 1000).toFixed(1)} km: <b>${o ? o.count : '?'} ${VN[t.pick]}</b>${sp ? ` <span class="muted">(ya da ${sp.belts} bant + ${sp.rest.count} ${VN[sp.rest.mode]})</span>` : ''}${t.railM ? `, ray ~${(t.railM / 1000).toFixed(1)} km (tahmin)` : ''} <span class="tag est">${esc(t.status)}</span></li>`; }).join('');
    return `<p class="note">Fabrikalar oyundaki ilerleme sırasıyla (ham madde ailesinin açıldığı Tier). Her fabrika yalnız öncekilerden girdi alır; merkez yok, ürünler Depot'a yüklenir. Sayılar hesaplanmıştır (oyunda ölçülmedi); düğümler saf, saat %100 varsayıldı.</p>
      <p class="chstrip">${strip}</p>
      ${progress}
      <button type="button" data-print class="noprint">🖨 Yazdır / PDF</button>
      ${todayBox}${gridBox}${warnBox}${ordering}${demo}
      ${tlines ? `<details><summary><b>Taşıma</b> <span class="muted">(düğüm konumundan kuş uçuşu; her akış ayrı hat/tren)</span></summary><ul>${tlines}</ul>${ch.links.some(l => l.transport && l.transport.pick === 'train') ? '<p class="note">Her akış kendi treni; rotası çakışan raylar ortak kullanılır, ortak hatta sinyal gerekir (sinyal ve çizelge hesaba katılmadı).</p>' : ''}</details>` : ''}
      ${Object.keys(links).length ? `<p class="muted chlinks">${Object.entries(links).map(([k, v]) => `<b>${esc(k)}</b>: ${v.join(', ')}`).join(' · ')}</p>` : ''}
      ${F.map(f => { const ad = addOf(f); f.add = ad; return ''; }).join('')}${F.map(f => `<div class="bcard chcard"><div class="bhead"><label><input type="checkbox" data-facdone="${esc(f.name)}" ${state.facDone[f.name] ? 'checked' : ''}> kurdum</label> <b>Fabrika ${f.letter} · ${esc(f.name)}</b> <span class="muted">${f.machines} makine · ${r1(f.powerMW)} MW</span><br><span class="muted">Neden bu yer: ${esc(f.why || '')}</span>${f.add.length ? `<br><b class="chadd">Kurulu fabrikaya yalnız eklenecek:</b> ${f.add.map(o => `${o.d > 0 ? '+' + o.d : '−' + (-o.d) + ' fazla'} ${esc(o.x.machine)} (${esc(o.x.recipe.replace(/^Alternate: /, 'Alt: '))})`).join(', ')}` : ''}</div>
        ${f.ins.length || gr.plants.length ? `<div class="chbox"><b>Gelen</b><ul>${f.ins.map(x => `<li>${r1(x.rate)}/dk ${name(x.name)} ← Fabrika ${x.letter}${x.feed ? ` <span class="muted">(${x.feed.lines} ${x.feed.fluid ? 'boruya' : 'banta'} böl, her hat ~${x.feed.perLine} makineyi besler)</span>` : ''}</li>`).join('')}${gr.plants.length && gr.plants[0].factory !== f.letter ? `<li>⚡ güç hattı ← Fabrika ${gr.plants[0].factory} (${r1(f.powerMW)} MW)</li>` : ''}</ul></div>` : ''}
        ${gr.plants.filter(p => p.factory === f.letter).map(p => `<div class="chbox"><b>⚡ Enerji santrali</b><ul><li>${plantTxt(p)}; tüm şebekeye ${r1(gr.consumptionMW)} MW verir</li></ul></div>`).join('')}
        ${f.miners.length ? `<div class="chbox"><b>1. Madenler</b><ul>${f.miners.map(m => `<li>${r1(m.rate)}/dk ${name(m.name)}: ${mimg(m.extractorId)}<b>${m.count} × ${esc(m.extractor)}</b>${m.options.length ? ` <span class="muted">(Mk.3 yoksa ${m.options.slice(1).map(o => o.count + ' × ' + esc(o.name)).join(' ya da ')})</span>` : ''}${m.where ? `<br><span class="muted">nerede: ${m.where.slice(0, 6).map(n => (n.purity === 'pure' ? 'saf' : n.purity === 'normal' ? 'normal' : 'bozuk') + ' (' + Math.round(n.x / 100) + ', ' + Math.round(n.y / 100) + ' m)').join('; ')}${m.where.length > 6 ? '; +' + (m.where.length - 6) + ' düğüm' : ''}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
        <div class="chbox"><b>${f.miners.length ? '2' : '1'}. Üretim adımları</b><ol>${f.steps.map(s => `<li${hl.has(s.id) ? ' class="chg"' : ''}>${mimg(s.machineId)}<b>${s.count} × ${esc(s.machine)}</b> (${clk(s)}) · ${esc(s.recipe.replace(/^Alternate: /, 'Alternatif: '))}<br><span class="muted">${s.in.map(x => r1(x.rate) + ' ' + name(x.name)).join(' + ')}${s.water ? ' + ' + r1(s.water) + ' Su' : ''} → ${s.out.map(x => r1(x.rate) + ' ' + name(x.name)).join(' + ')}</span>${stepCtl(s)}</li>`).join('')}</ol></div>
        ${matBox(f)}${waterBox(f)}
        <p class="muted chfoot"><b>Toplam:</b> ${f.machines} makine · ${r1(f.powerMW)} MW · <b>girdi:</b> ${f.ins.length ? f.ins.map(x => `${r1(x.rate)} ${name(x.name)} ← ${x.letter}`).join(', ') : 'yalnız kendi madenleri'} · <b>çıkış:</b> ${f.sends.length ? f.sends.map(x => `${name(x.name)} ${[...x.to.map(t => '→ ' + t.letter), x.depot > 1e-6 ? '→ Depot' : '', x.left > 1e-6 ? '(artan)' : ''].filter(Boolean).join(' ')}`).join(', ') : '-'}</p>
        ${f.sends.length ? `<div class="chbox"><b>Gönderilen / depolanan</b><ul>${f.sends.map(x => `<li>${name(x.name)}: ${[...x.to.map(t => `Fabrika ${t.letter}'ye ${r1(t.rate)}/dk${t.transport ? ', ' + esc(t.transport.pick) + (((t.transport.options || []).find(o => o.mode === t.transport.pick) || {}).count ? ' x' + t.transport.options.find(o => o.mode === t.transport.pick).count : '') : ''}, tampon sandık ${Math.round(t.buffer.items)} adet (~${r1(t.buffer.minutes)} dk)`), x.depotMax > 1e-6 ? `<b>Depot'a <input type="number" min="0" step="any" data-deprate="${esc(x.item)}" value="${Math.round(x.depot * 100) / 100}" style="width:5.5em" aria-label="${esc(x.name)} Depot hızı /dk">/dk</b> (en çok ${r1(x.depotMax)}; ${x.uploaders} Uploader (240/dk), eşya başı 5 stack = ${x.depotCap} adet${x.fillMin ? `, ~${r1(x.fillMin)} dk'da dolar` : ''}; fabrikada depolanır: sandık + Uploader${x.overToSink > 1e-6 ? `; ${r1(x.overToSink)}/dk baştan Sink'e` : ''}${x.sink ? `; Depot dolunca taşan: Akıllı Ayırıcı'nın taşan çıkışı → ayrı bantla ${x.sink.count} AWESOME Sink, ${x.sink.mw} MW` : x.sinkBlocked ? '; bu eşya Sink\'e gidemez, Depot dolunca hat tıkanır' : ''})` : '', x.left > 1e-6 ? `artan ${r1(x.left)}/dk (sıvı/yakıt)` : ''].filter(Boolean).join(', ')}</li>`).join('')}</ul></div>` : ''}</div>`).join('')}`;
  }
  function vFab() {
    const res = cur.modules, G = C.guide.build(res, nm, state.unlockedSchematics, state.playerTier || 0, state.reserve, state.genClock), mods = G.modules, sel = mods.find(g => g.id === facSel) || mods[0];
    const m = res.modules.find(x => x.id === sel.id), ids = (m.rows.map(r => 'r:' + r.id)).concat((m.extractors || []).map(e => 'raw:' + e.item));
    const title = `${sel.label}${sel.raws.length ? ' (' + sel.raws.map(x => L(x).replace(/ \(.*\)$/, '')).join(', ') + ')' : ' (montaj)'}`;
    return `<div class="facbar">${mods.map(g => `<button type="button" data-fac="${esc(g.id)}" class="${g.id === sel.id ? 'on' : ''}">${esc(g.label)}</button>`).join(' ')}</div>
      <p class="note">${esc(sel.where)}.${sel.ins.length ? ' Dışarıdan gelen: ' + esc([...new Set(sel.ins.map(x => L(nm(x.item)).replace(/ \(.*\)$/, '') + ' ← ' + x.fromLabel))].join(', ')) + '.' : ''} Kutular soldan sağa akışı gösterir; numaralar adımlara karşılık gelir.</p>${buildCard({ id: sel.id, module: title, mw: m.powerMW, ids }, G, true)}
      ${setupCard(m, sel)}
      <p><button type="button" data-guide="${esc(sel.id)}" data-gotoguide="1">Ayrıntılı akış şeması (Rehber)</button></p>`;
  }
  function setupCard(m, sel, noName) {
    const il = C.guide.installList(m, sel, nm), li = k => il.lines.filter(x => x.kind === k).map(x => `<li>${esc(x.text)}</li>`).join('');
    return `<div class="card"><h3>Kurulum listesi</h3>${noName ? '' : `<p><label>Fabrika adı <input id="facName" data-fid="${esc(sel.id)}" type="text" maxlength="40" value="${esc((state.facNames || {})[sel.id] || '')}" placeholder="örn. Demir Bakır Fabrikası" style="width:16em"></label></p>`}
      <p>Yer: ${il.pos ? `<b>x ${il.pos.x} m, y ${il.pos.y} m</b> · hücre ${esc(il.pos.cell)}` : 'konum yok'} <span class="tag est">tahmin</span> <span class="muted">(harita ölçümü; oyundaki koordinatla birebir doğrulanmadı)</span></p>
      ${li('madenci') ? `<h4>Madenciler</h4><ol>${li('madenci')}</ol>` : ''}<h4>Makineler</h4><ol>${li('makine')}</ol>
      ${il.ins.length ? `<h4>Gelen</h4><ul>${il.ins.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${il.outs.length ? `<h4>Giden</h4><ul>${il.outs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  function vGuide() {
    const res = cur.modules, G = C.guide.build(res, nm, state.unlockedSchematics, state.playerTier || 0, state.reserve, state.genClock), by = Object.fromEntries(res.modules.map(m => [m.id, m]));
    const sel = G.modules.find(g => g.id === guideSel) || null;
    const neutral = !Object.keys(state.sloops || {}).length && (state.clock || 1) === 1 && (state.powerMult || 1) === 1, sumMW = r => r.modules.reduce((a, m) => a + m.powerMW, 0), sumN = r => r.modules.reduce((a, m) => a + m.machines, 0);
    let pw = { mw: sumMW(res), n: sumN(res) };
    const mi = res.modules.flatMap(m => (m.extractors || []).filter(e => e.item !== 'Desc_Water_C')), shardN = mi.reduce((a, e) => a + (e.shards || 0), 0) + res.modules.reduce((a, m) => a + m.rows.reduce((b, r) => b + (r.shards || 0) * r.stack.machines, 0), 0);
    if (!neutral) { const c2 = F.compute(Object.assign({}, state, { sloops: {}, clock: 1, powerMult: 1 })); if (c2.ok) pw = { mw: sumMW(c2.modules), n: sumN(c2.modules) }; } // Somersloop/saat hızı/güç çarpanı olmadan
    const head = `<p>${G.modules.filter(g => g.kind !== 'Merkez').length} yer + merkez. Bir yere tıklayınca şeması ve bağlantıları açılır. <span class="tag est">calculated / tahmin</span></p><p><b>Toplam: ${pw.n} makine (madenci dahil), ${f1(pw.mw)} MW</b> (${f1(pw.mw / 1000)} GW; makineler %100 saat hızında, Somersloop yok; madenciler seçilen hızda). Madenci (su hariç): ${mi.reduce((a, e) => a + e.stack.machines, 0)} adet gerçek düğüm saflığıyla, Power Shard: ${shardN}. %${Math.round((state.reserve || 0) * 100)} yedek payla ${f1(pw.mw * (1 + (state.reserve || 0)))} MW. <span class="tag ok">calculated</span></p>`;
    const szT = state.sizing && state.sizing.length ? `<details><summary><b>Üretim hızları nereden geliyor?</b> <span class="muted">(eşya başına en büyük aşama ÷ süre: Asansör/Milestone ${state.sizingMin || 120} dk)</span></summary><table><thead><tr><th>Eşya</th><th>En büyük aşama</th><th class="n">Toplam adet</th><th class="n">Süre (dk)</th><th class="n">Hız /dk</th><th>Depolama</th></tr></thead><tbody>${state.sizing.map(r => `<tr><td>${esc(nm(r.item))}</td><td>${esc(r.stage)}</td><td class="n"><input type="number" min="0" step="any" data-szq="${r.item}" value="${Math.round(r.q * 100) / 100}" style="width:6em" aria-label="${esc(nm(r.item))} toplam adet"></td><td class="n"><input type="number" min="0" step="any" data-szm="${r.item}" value="${Math.round(r.q / r.rate * 10) / 10}" style="width:5em" aria-label="${esc(nm(r.item))} süre dk"></td><td class="n">${f1(r.rate)} <button type="button" data-szapply="${r.item}">Uygula</button></td><td>${r.needsStorage ? 'ayrıca depolama gerekir' : 'ayrıca depolama gerekmez'}</td></tr>`).join('')}</tbody></table><p class="note">Aşamalar ardışık sayıldı, fabrika en büyük aşamaya göre boyutlanır. İnşaat: yalnız planlanan makineler (bant, boru, santral ve direk dahil değil) + senin ekstra payın. <span class="tag est">calculated</span></p></details>` : '';
    const btT = state.buildTotals && Object.keys(state.buildTotals).length ? `<details><summary><b>İnşaat malzemesi (toplam adet)</b> <span class="muted">dakikaya bölünmedi; oyun boyunca üretilip harcanır${saveData ? ', save\'de kurulu makineler düşüldü' : ''}</span></summary><table><thead><tr><th>Eşya</th><th class="n">Toplam adet</th></tr></thead><tbody>${Object.entries(state.buildTotals).sort((a, b) => b[1] - a[1]).map(([i, n]) => `<tr><td>${esc(nm(i))}</td><td class="n">${f1(n)}</td></tr>`).join('')}</tbody></table><p class="note">Makineler, santraller ve bant/boru bağlantıları (${Object.keys(state.logiTotals || {}).length ? 'bu toplamda bant/boru: ' + Object.entries(state.logiTotals).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([i, n]) => esc(nm(i)) + ' ' + f1(n)).join(', ') : 'bant/boru bağlantısı yok'}); altyapı listesi de dahildir (tahmin). Üretim hızına eklenmedi.</p></details>` : '';
    let firstLocked = true;
    const prg = `<h3>Kurulum programı <span class="muted">(oyundaki durumuna göre)</span></h3>
      <p><label>Oyundaki durumum <select id="pTier">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(t => `<option value="${t}"${(state.playerTier || 0) === t ? ' selected' : ''}>Tier ${t} Milestone'larına kadar açık</option>`).join('')}</select></label> ${state.unlockedSchematics ? `<span class="tag ok">save yüklü: açık şematikler save'den okunuyor, bu seçim yok sayılır</span>` : '<span class="muted">Save yüklersen açık şematikler kendiliğinden okunur.</span>'}</p>
      <ol>${G.program.map(p => { const next = !p.ready && firstLocked; if (!p.ready) firstLocked = false;
        return `<li><b>Tier ${p.tier}</b> · +${f1(p.mw)} MW · ${p.ready ? '<span class="tag ok">şimdi kurulabilir</span>' : next ? '<span class="tag err">sıradaki: önce Milestone aç</span>' : '<span class="tag">sonra</span>'}
          ${p.toUnlock.length ? `<div class="note">Önce aç: ${p.toUnlock.map(x => esc(x.n) + ' (' + x.cost.map(c => c.amount + ' ' + esc(L(c.name))).join(', ') + ')').join(' · ')}</div>` : ''}
          ${p.power && p.power.pick ? `<div class="note">Enerji: toplam ${f1(p.power.cumMW)} MW → ${esc(L(p.power.pick.name))} × ${p.power.pick.count}</div>` : ''}
          ${p.builds.map(b => buildCard(b, G) || `<div class="bcard"><b>${esc(b.module)}</b> (+${f1(b.mw)} MW): ${b.items.map(x => esc(L(x))).join(', ')}</div>`).join('')}</li>`; }).join('')}</ol>`;
    const pwr = G.power.length ? `<details open><summary><b>Enerji takvimi</b> <span class="muted">(kurulacak makinelerin toplam gücü + %${Math.round((state.reserve || 0) * 100)} yedek pay; Tier Tier, o Tier'da açık santrallerden öneri)</span></summary><table><thead><tr><th>Tier</th><th class="n">Eklenen MW</th><th class="n">Makine toplamı MW</th><th class="n">Pay dahil MW</th><th>Önerilen santral</th><th class="n">Adet</th><th>Yakıt /dk (su)</th><th>Nereye kur</th></tr></thead><tbody>${G.power.map(r => `<tr><td>${r.tier}</td><td class="n">${f1(r.addMW)}</td><td class="n">${f1(r.cumMW)}</td><td class="n">${f1(r.needMW)}</td><td>${r.pick ? esc(L(r.pick.name)) : '-'}</td><td class="n">${r.pick ? r.pick.count + (r.pick.shards ? ` (%${Math.round(r.pick.clock * 100)} hız, ${r.pick.shards} shard)` : '') : '-'}</td><td>${r.pick ? esc(L(r.pick.fuel)) + ' ' + f1(r.pick.fuelPerMin) + (r.pick.water ? ' (+su ' + f1(r.pick.water) + ')' : '') : '-'}</td><td>${r.pick ? esc(r.pick.homeLabel || 'yakıt planda üretilmiyor: ayrı kurulmalı') : '-'}</td></tr>`).join('')}</tbody></table><p class="note">${cur.fuel ? `Santral yakıtı plana dahil: ${cur.fuel.count} × ${esc(L(D.machines[cur.fuel.gen].n))} için ${esc(nm(cur.fuel.fuel))} ${f1(cur.fuel.rate)}/dk${cur.fuel.water ? ' + su ' + f1(cur.fuel.water) + '/dk' : ''} fabrikalarda üretiliyor; santralleri önce kur (tablodaki Tier kademeleri bu santralin kendi yakıt fabrikası gücünü de içerir).` : 'Santral yakıtı plandaki hammaddeye dahil değil: ayrıca çıkarılmalı.'} Önerilen santral kuralı: 2500 MW üstü ve Nükleer açıksa Nükleer, yoksa Fuel, Kömür, Biomass (manual). Nükleer atık hesaba katılmadı. Önce santrali kur, sonra o Tier'ın fabrikasını aç: yük ancak santral yetiyorsa çalışır. <span class="tag est">calculated</span></p></details>` : '';
    const list = G.modules.map(g => `<div class="card" style="${sel && sel.id === g.id ? 'outline:2px solid #F28C28' : ''}"><h3><button type="button" data-guide="${esc(g.id)}">${esc(g.label)}</button> ${g.raws.length ? '· ' + esc(g.raws.join(' + ')) : ''}</h3>
      <p><b>${esc(g.where)}</b>. ${g.machines} makine · ${f1(g.powerMW)} MW.${g.kind !== 'Merkez' ? ` <span class="tag est">Tier ${g.start}'de başla, Tier ${g.need}'de tamamla</span>` : ''}</p><p class="note">${esc(g.why)}</p>
      ${g.outs.length ? linkGroups(g.outs, () => g.label, a => a.toLabel, 'to') : ''}</div>`).join('');
    if (!sel) return head + szT + haveCard() + btT + prg + pwr + `<div class="cards">${list}</div>`;
    const m = by[sel.id], inc = {}, outg = {};
    sel.ins.forEach(s => { const k = s.item; (inc[k] = inc[k] || { item: k, rate: 0, names: [] }); inc[k].rate += s.rate; inc[k].names.push(s.fromLabel + ' (' + (DIRN[s.mode] || s.mode) + ')'); });
    sel.outs.forEach(s => { const k = s.item; (outg[k] = outg[k] || { item: k, rate: 0, names: [] }); outg[k].rate += s.rate; outg[k].names.push(s.toLabel + ' (' + (DIRN[s.mode] || s.mode) + ')'); });
    const sub = { title: sel.label + ' şeması', plan: { ...cur.plan, rows: m.rows, raw: m.extractors || [], fromStock: Object.values(inc).map(x => ({ item: x.item, name: nm(x.item), rate: x.rate, sub: 'gelir: ' + x.names.join(', ') })), surplus: [] }, targets: Object.values(outg).map(x => ({ item: x.item, name: nm(x.item), rate: x.rate, sub: 'gider: ' + x.names.join(', ') })) };
    const mach = m.rows.map(r => `<tr><td>${esc(L(r.name))}</td><td>${esc(L(r.machineName))}</td><td class="n">${r.stack.machines}</td><td class="n">${f1(r.exact)}</td></tr>`).join('');
    return head + `<p><button type="button" data-guide="">← Tüm yerler</button></p><h3>${esc(sel.label)}: ${esc(sel.where)}</h3><p class="note">${esc(sel.why)}</p>
      ${flowSvg(sub)}
      ${sel.ins.length ? `<h4>Buraya gelenler</h4>${linkGroups(sel.ins, a => a.fromLabel, () => sel.label, 'from')}` : ''}
      ${sel.outs.length ? `<h4>Buradan gidenler</h4>${linkGroups(sel.outs, () => sel.label, a => a.toLabel, 'to')}` : ''}
      ${m.depotExtra ? `<p>Depot'a bırakılan: ${Object.entries(m.depotExtra).map(([i, r]) => esc(nm(i)) + ' ' + f1(r) + '/dk').join(', ')}</p>` : ''}${m.surplus && m.surplus.sinks ? `<p>Fazla üretim ${f1(m.surplus.solidPerMin)}/dk: ${m.surplus.sinks} Sink.</p>` : ''}
      <h4>Kurulum aşamaları (oyundaki ilerlemene göre)</h4><ol>${sel.stages.map(st => `<li><b>Tier ${st.tier}</b>${st.tier === sel.start ? ' (buradan başla)' : ''} · +${f1(st.mw || 0)} MW: ${st.items.map(x => esc(L(x))).join(', ')}</li>`).join('')}</ol>${sel.special.length ? `<p class="note">Tier'ı olmayan açılışlar: ${esc(sel.special.join(', '))} (MAM araştırması ya da Hard Drive alternatifi; bu tarifler yerine standart tarif kullanılabilir).</p>` : ''}
      <h4>Kurulacak makineler</h4><table><thead><tr><th>Tarif</th><th>Makine</th><th class="n">Adet</th><th class="n">Tam (kesirli)</th></tr></thead><tbody>${mach}</tbody></table>`;
  }
  function shardLine() {
    const n = C.shards.need(cur.plan); if (!n.total) return '';
    const sh = saveData && saveData.sum.shards, c = sh ? C.shards.check(n.total, sh) : null;
    const verdict = !c ? ' <span class="muted">(save yüklenirse eldekiyle karşılaştırılır)</span>' : ` · sende ${c.have}${c.slugShards ? `, slug'lardan +${c.slugShards} (Constructor'a Somersloop koyarsan +${c.slugShardsSloop})` : ''} → ${c.ok ? 'yeter' : c.okSlugs ? "slug'ları çevirirsen yeter" : c.okSloop ? 'slug + Somersloop ile yeter' : `<b>${n.total - c.have - c.slugShardsSloop} eksik</b> (Somersloop'lu bile)`}`;
    return `<p>Power Shard: <b>${n.total}</b> gerekir${verdict}</p><details class="adv"><summary class="muted">shard nerede gerekiyor?</summary>${n.parts.map(x => `<div>${esc(x.label)}: ${x.shards}</div>`).join('')}</details>`;
  }
  function vPlan() {
    const p = cur.plan, t = p.totals, fs = focusSet(SFCore.diagram.build(p, state.targets));
    const rows = p.rows.filter(r => !fs || fs.has('r:' + r.id)).map(r => {
      const main = r.outputs[0].item, opts = alts(main), locked = state.locks[main];
      const sel = opts.length > 1 ? `<select data-lock="${main}" aria-label="${esc(nm(main))} tarifi"><option value="">Otomatik (en iyi)</option>${opts.map(o => `<option value="${o.id}" ${locked === o.id ? 'selected' : ''}>${esc(o.n)} (${esc(L(D.machines[o.m].n))})</option>`).join('')}</select>` : '';
      return `<tr><td>${esc(nm(main))}</td><td>${esc(L(r.name))}${r.alt ? '<span class="tag alt">alternatif</span>' : ''}${locked ? '<span class="tag">kilitli</span>' : ''}${opts.length > 1 ? recBadge(r, main, locked) : ''}${opts.length > 1 ? ` <button type="button" data-rec="${main}" data-rate="${r.outputs[0].rate}">${recOpen[main] ? 'seçenekleri gizle' : 'tarif seçenekleri'}</button>` : ''}${recOpen[main] ? recPanel(main, r.outputs[0].rate) : ''}<div class="muted adv">${esc(r.reason || (explaining ? 'gerekçe hesaplanıyor…' : ''))}</div><details class="trace adv"><summary>nasıl hesaplandı?</summary>${C.ops.trace(p, r).map(x => `<div><b>${esc(x.label)}:</b> ${esc(x.formula)} = <b>${f3(x.value)}</b> <span class="tag ${x.status === 'estimated' ? 'est' : 'ok'}">${esc(x.status)}</span></div>`).join('')}</details>${sel}</td>
      <td>${esc(r.machineName)}</td><td class="n">${f3(r.exact)}<div class="muted adv">${stackTxt(r.stack, r.clock)} = ${r.stack.machines} yapı</div></td><td class="n">${f1(r.powerMW)}${r.powerVariable ? '<span class="tag est">ort.</span>' : ''}</td>
      <td>${r.inputs.map(i => `${esc(i.name)} ${f1(i.rate)}`).join('<br>')}</td><td>${r.outputs.map(i => `${esc(i.name)} ${f1(i.rate)}`).join('<br>')}</td>
      <td><button type="button" data-forbid="${r.id}">Yasakla</button></td></tr>`;
    }).join('');
    return `${flowSvg()}<p><b>${t.machines}</b> yapı · <b>${f1(t.powerMW)}</b> MW <span class="tag est">${esc(p.status)}</span> · amaç: ${esc(p.objectiveLabel)} · <label>Santral boyutu <select id="pwBasis" aria-label="Santral boyutlandırma esası"><option value="peak"${state.powerBasis !== 'avg' ? ' selected' : ''}>Pik MW (güvenli)</option><option value="avg"${state.powerBasis === 'avg' ? ' selected' : ''}>Ortalama + pay (batarya destekli)</option></select></label> · <label>Tier profili <select id="tierSel" aria-label="Tier profili"><option value="">Sınırsız</option>${C.tier.PROFILES.map(x => `<option value="${x.tier}"${state.tierProfile === x.tier ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>${state.tierProfile != null ? tierNote() : ''} · <button type="button" id="abBtn" aria-pressed="${abOn}">${abOn ? 'A/B karşılaştırmayı kapat' : 'A/B karşılaştır (alternatif × Somersloop)'}</button> · <button type="button" id="placeAw" title="Fabrikalar arası akışı azaltan alternatifleri bulur; ~15 sn sürebilir">yerleşime göre sadeleştir</button> <span id="placeAwOut"></span>${state.forbid.length ? ` · <button type="button" id="clrForbid">${state.forbid.length} yasağı kaldır</button>` : ''}${Object.keys(state.locks).length ? ` · <button type="button" id="clrLocks">kilitleri kaldır</button>` : ''}</p>${abOn ? abPanel() : ''}${nucPanel()}
    <table><thead><tr><th>Ürün</th><th>Tarif ve neden</th><th>Makine</th><th class="n">Adet</th><th class="n">MW</th><th>Girdi /dk</th><th>Çıktı /dk</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    ${shardLine()}
    ${intPanel(p)}
    ${p.surplus.length ? `<h3>Yan ürün fazlası</h3><p>${p.surplus.map(s => `${esc(s.name)} ${f1(s.rate)}/dk`).join(', ')}</p>` : ''}
    ${p.fromStock.length ? `<h3>Eldeki stoktan</h3><p>${p.fromStock.map(s => `${esc(s.name)} ${f1(s.rate)}/dk`).join(', ')}</p>` : ''}`;
  }
  function vRaw() {
    return `<table><thead><tr><th>Hammadde</th><th class="n">/dk</th><th>Çıkarıcı</th><th class="n">Adet</th><th class="n">MW</th><th class="adv">En iyi bölgeler (hücre · biyom adayı · kapasite)</th></tr></thead><tbody>${cur.plan.raw.map(r => {
      const s = W.sites(r.item, { clock: state.node.clock }).slice(0, 3);
      return `<tr><td>${esc(r.name)}</td><td class="n">${f1(r.rate)}</td><td>${esc(r.extractorName)}<div class="muted adv">${esc(r.basis || '')}${r.note ? '<br>' + esc(r.note) : ''}</div></td><td class="n">${f3(r.stack.exact)}<div class="muted">${stackTxt(r.stack, state.node.clock)}</div></td><td class="n">${f1(r.powerMW)}</td>
      <td class="adv">${s.map(x => `${x.label} · ${esc(x.biomes.join('/') || 'biyom adayı yok')} · ${f1(x.capacityPerMin)}/dk (${x.count} düğüm)`).join('<br>')}</td></tr>`;
    }).join('')}</tbody></table><p class="note adv">Biyom adı wiki ızgara tablosundan, hücre düzeyinde yaklaşık; düğüm koordinatları ve sayıları oyun verisinden.</p>`;
  }
  const FAMN = i => (C.modules.FAM[i] || i).replace(/ \(.*\)$/, '');
  function modTools() { // kullanıcı grupları + en fazla fabrika sayısı
    const raws = cur.plan.raw.map(r => r.item).filter(i => i !== 'Desc_Water_C'), opt = x => raws.map(i => `<option value="${i}" ${x === i ? 'selected' : ''}>${esc(FAMN(i))}</option>`).join('');
    return `<div class="card"><b>Fabrika gruplama</b> <span class="muted adv">Hammaddeleri tek bölgede birleştir (ör. demir + bakır). Otomatik kural, toplam taşıma yükünü (ham madde dahil) en az artıran çifti birleştirir; senin grupların korunur.</span>
      <div class="acts"><label>En fazla fabrika (merkez hariç; 0 = eski kural: hammadde ailesine göre) <input type="number" id="maxFac" min="0" max="20" step="1" value="${state.maxFactories || 0}" style="width:4em"></label> <label>Fabrika makine tavanı (ortalamanın katı; büyük = az fabrikaya yığar) <input type="number" id="siteCap" min="1" max="10" step="0.5" value="${state.siteCap || 1.5}" style="width:4em"></label> <label>Suya en çok km (boru, tercih) <input type="number" id="waterMaxKm" min="0.5" max="20" step="0.5" value="${state.waterMaxKm || 2}" style="width:4em"></label> <label>Alternatif tarif eşiği % (altında kazanç sağlayan elenir; 0 = hepsi) <input type="number" id="altMinGain" min="0" max="100" step="1" value="${Math.round((state.altMinGain == null ? 0.1 : state.altMinGain) * 100)}" style="width:4em"></label> ${[['Tarif', 0], ['Makine türü', 1], ['Hammadde türü', 2]].map(([n, i]) => `<label>Külfet: ${n} <input type="number" data-bw="${i}" min="0" max="20" step="0.5" value="${(state.burdenW || [1, 2, 3])[i]}" style="width:3.5em"></label>`).join(' ')} <label>Bant verimi % (100 = Docs 1200/dk; 98 ≈ 1180/dk) <input type="number" id="beltPct" min="50" max="100" step="1" value="${state.beltPct || 100}" style="width:4em"></label></div>
      <div class="acts"><select id="gA" style="width:auto" aria-label="Birinci hammadde">${opt()}</select> + <select id="gB" style="width:auto" aria-label="İkinci hammadde">${opt(raws[1])}</select> <button type="button" data-gadd>Aynı bölgede olsun</button>
      ${(state.groups || []).map((g, i) => `<span class="tag">${esc(g.map(FAMN).join(' + '))} <button type="button" data-grm="${i}" aria-label="Grubu kaldır">✕</button></span>`).join(' ')}</div></div>`;
  }
  function depotBlock() { // Depot'a ayrılan ekstra üretim: yükleyiciler seçilen yerde (merkez ya da üreten fabrika)
    const mods = cur.modules.modules.filter(m => m.depotExtra); if (!mods.length) return '';
    const dp = saveData ? saveData.sum.depot : { uploadPerMin: 240, stacks: 5 }, st = saveData ? saveData.ex.depotStock : {};
    const where = `<label>Depot yükleyicileri <select id="depotWhere"><option value="hub"${state.depotWhere !== 'factory' ? ' selected' : ''}>merkezde</option><option value="factory"${state.depotWhere === 'factory' ? ' selected' : ''}>üretildiği fabrikada</option></select></label>`;
    return `<div class="card"><b>Depot'a ayrılan üretim</b> <span class="tag est">hesaplanan</span> ${where} <span class="muted">${saveData ? 'Depot kademesi save\'den' : 'varsayım: tam yükseltilmiş Depot (240/dk, 5 stack)'}</span></div>` + mods.map(m => {
      const dm = C.depotmode.plan(m.depotExtra, dp, st);
      return `<div class="card"><b>${esc(m.id === 'hub' ? 'Merkez' : m.name)}: Depot'a bırakılan</b> <span class="muted">toplam ${dm.uploaders} yükleyici</span>
      <table><thead><tr><th>Eşya</th><th class="n">/dk</th><th class="n">Yükleyici</th><th class="n">Depot kapasitesi</th><th class="n">Dolma (saat)</th></tr></thead><tbody>${dm.rows.map(r => `<tr><td>${esc(nm(r.item))}</td><td class="n">${f1(r.rate)}</td><td class="n">${r.uploaders}</td><td class="n">${r.capacity}</td><td class="n">${r.fullInMin == null ? '-' : f1(r.fullInMin / 60)}</td></tr>`).join('')}</tbody></table></div>`;
    }).join('');
  }
  function setupSummary() { // tek bakışta: nerede, kaç makine, güç, nereye ne taşınıyor ve neyle, Depot, fazla
    const ms = cur.modules.modules, lk = cur.modules.links;
    return `<table><thead><tr><th>Yer</th><th>Hücre</th><th class="n">Makine</th><th class="n">MW</th><th>Gönderir</th><th>Depot</th><th>Fazla → Sink</th></tr></thead><tbody>${ms.map(m => {
      const out = lk.filter(l => l.from === m.id).map(l => `${esc(nm(l.item))} ${f1(l.rate)}/dk → ${esc((cur.modules.modules.find(x => x.id === l.to) || {}).name || l.to)} (${l.distanceM != null ? f1(l.distanceM / 1000) + ' km' : '?'}, ${esc(l.transport.pick)})`).join('<br>');
      const dpt = m.depotExtra ? Object.entries(m.depotExtra).map(([i, r]) => esc(nm(i)) + ' ' + f1(r) + '/dk').join('<br>') : '-';
      return `<tr><td>${esc(m.name)}</td><td>${esc(m.placement ? m.placement.cell : '-')}</td><td class="n">${m.machines}</td><td class="n">${f1(m.powerMW)}</td><td>${out || '-'}</td><td>${dpt}</td><td>${m.surplus && m.surplus.sinks ? m.surplus.sinks + ' Sink' : '-'}</td></tr>`;
    }).join('')}</tbody></table>`;
  }
  function vMods() {
    const rej = state.rejected, ld = cur.modules.load, gain = ld && ld.kmPerMinNaive > 0 ? (1 - ld.kmPerMin / ld.kmPerMinNaive) * 100 : 0;
    try { C.overflow.assign(cur.plan, cur.modules.modules, saveData ? saveData.sum.depot : { uploadPerMin: 240, stacks: 5 }, saveData ? saveData.ex.depotStock : {}); } catch (e) { /* fazla üretim satırı yoksa kart yine görünür */ }
    const bad = cur.modules.links.filter(l => !l.transport.options.some(o => o.feasible)), nf = cur.modules.modules.filter(m => m.id !== 'hub' && !m.id.startsWith('mine:')).length;
    return `<p><b>${nf}</b> fabrika + merkez (montaj${Object.keys(state.depotExtra || {}).length ? ' + Depot' : ''}) · ${cur.modules.links.length} bağlantı ${bad.length ? `<span class="tag err">${bad.length} bağlantıda uygun taşıma yok (darboğaz)</span>` : '<span class="tag ok">her bağlantıda yeterli taşıma seçeneği var</span>'}</p>${modTools()}<h3>Kurulum özeti</h3>${setupSummary()}${depotBlock()}${ld && ld.kmPerMinNaive > 0 ? `<p class="info adv">Toplam taşıma yükü (akış /dk × yatay mesafe km): ${f1(ld.kmPerMin)}; her modülü en yüksek kapasiteli bölgeye koymakla ${f1(ld.kmPerMinNaive)} ${gain >= 0 ? `(öneri %${f1(gain)} düşürüyor)` : `(öneri %${f1(-gain)} artırıyor: dengeli ve kaynağa yakın fabrikalar için taşıma pahasına)`}. Yalnız yatay mesafe; arazi ve gerçek taşıma bedeli hesaba katılmadı. <span class="tag est">calculated</span></p>` : ''}<div class="cards">${cur.modules.modules.map(m => {
      const pl = m.placement, off = rej.includes(m.id);
      return `<div class="card" style="${off ? 'opacity:.55' : ''}"><h3>${esc(m.id === 'hub' && Object.keys(state.depotExtra || {}).length ? 'Merkez (montaj + Depot)' : m.name)} ${off ? '<span class="tag">reddedildi / bende var</span>' : ''}</h3>
      <div>${m.machines} yapı · ${f1(m.powerMW)} MW</div>
      ${m.hauls && m.hauls.length ? `<div class="muted">Taşınan ham madde: ${m.hauls.map(h => esc(FAMN(h.item)) + ' ' + Math.round(h.rate) + '/dk (≈ ' + f1(h.km) + ' km)').join(', ')}</div>` : ''}${pl ? `<div>Yer: <b>${esc(pl.cell)}</b> ${esc((pl.biomes || []).join(', ') || '(biyom adayı yok)')} ${pl.manual ? '<span class="tag">elle</span>' : '<span class="tag est">öneri</span>'}<div class="muted adv">${esc(pl.why)}</div></div>` : ''}
      <ul>${m.rows.map(r => `<li>${esc(r.name)} × ${f3(r.exact)} (${esc(r.machineName)})</li>`).join('')}${(m.extractors || []).map(e => `<li>${esc(e.extractorName)} × ${f3(e.stack.exact)} → ${esc(e.name)}</li>`).join('')}${m.alternatives && m.alternatives.length ? `<li class="adv">Alternatif yer: ${m.alternatives.map(a => esc(a.cell) + ' (' + (a.dPct >= 0 ? '+' : '') + f1(a.dPct) + '% taşıma yükü, su ' + a.water + ' km)').join(' · ')}. Bu yer seçildi çünkü toplam taşıma yükü en düşük; arazi ve yükseklik hesaba katılmadı.</li>` : ''}${m.headroom && m.headroom.length ? `<li class="adv">Genişleme payı (%250 hızda): ${m.headroom.map(h => esc(nm(h.item)) + ' +' + h.spare + '/dk').join(', ')}</li>` : ''}${m.water ? `<li>Su: ${f1(m.water.perMin)} m³/dk · çıkarıcı %100'de ${m.water.extractors100} / %250'de ${m.water.extractors250} · Mk.2 boru ${m.water.pipes} hat · en yakın göl/deniz ≈ ${m.water.distKm} km <span class="tag est">tahmin</span></li>` : ''}${m.surplus && m.surplus.solidPerMin > 0 ? `<li>Fazla üretim ${f1(m.surplus.solidPerMin)}/dk: önce Depot (${m.surplus.items.reduce((a, r) => a + r.uploaders, 0)} yükleyici), dolunca taşan Sink'e → ${m.surplus.sinks} Sink (${m.surplus.sinkMW} MW)</li>` : ''}${m.surplus && m.surplus.blocked.length ? `<li class="err">Sink'e gidemeyen fazla: ${m.surplus.blocked.map(b => esc(L(b.name)) + ' ' + f1(b.rate) + '/dk').join(', ')} (sıvı/gaz ya da puansız: tüketici veya depolama gerekir, yoksa hat tıkanır)</li>` : ''}</ul>
      <div class="acts"><button type="button" data-reject="${m.id}">${off ? 'Geri al' : 'Kurmayacağım / bende var'}</button><button type="button" data-move="${m.id}">Haritada taşı</button></div></div>`;
    }).join('')}</div>`;
  }


  function measureInfo() {
    if (!measuring && mpts.length < 2) return '';
    if (mpts.length < 2) return `<p class="note"><b>Mesafe ölçme açık:</b> ${mpts.length ? 'ikinci' : 'birinci'} noktaya tıklayın (düğüm veya toplanabilirin yanına tıklarsanız ona yapışır).</p>`;
    const m = W.measure(mpts[0], mpts[1]), c = x => x.label ? esc(x.label) : `x ${f1(x.x / 100)}, y ${f1(x.y / 100)}`;
    return `<div class="card"><b>${f1(m.horizontalM)} m</b> yatay (${f3(m.horizontalM / 1000)} km, ≈ ${f1(m.foundations)} temel) ${m.dzM != null ? `· yükseklik farkı ${f1(m.dzM)} m · doğrusal ${f1(m.straightM)} m` : '<span class="muted">(yükseklik: iki nokta da düğüm/toplanabilir olmalı)</span>'}<div class="muted">${c(mpts[0])} → ${c(mpts[1])}. Kuş uçuşu; yol/ray uzunluğu değildir.</div> <button type="button" data-measure-clear>Temizle</button></div>`;
  }
  function pickPoint(svg, e, exact) { // tıklanan noktayı dünya koordinatına çevir; yakındaki düğüm/toplanabilir/modüle yapış
    const p = svgPt(svg, e), B = W.bounds, thr = 10 / p.r.width * mapView.w;
    const toW = (px, py) => ({ x: B.xMin + px / MAPS * (B.xMax - B.xMin), y: B.yMin + py / MAPS * (B.yMax - B.yMin) });
    const sxy = o => [(o.x - B.xMin) / (B.xMax - B.xMin) * MAPS, (o.y - B.yMin) / (B.yMax - B.yMin) * MAPS];
    if (exact) return toW(p.x, p.y); // fabrika yerleştirme: düğüme yapışma
    let best = null, bd = thr;
    const tryO = (o, label) => { const [a, b] = sxy(o), d = Math.hypot(a - p.x, b - p.y); if (d < bd) { bd = d; best = { x: o.x, y: o.y, z: o.z, label }; } };
    W.nodes.forEach(n => { if (mapRes.has(n.res) && n.type !== 'geyser') tryO(n, `${nm(n.res)} (${n.purity})`); });
    W.collectibles.forEach(c => { if (collOn.has(c.type)) tryO(c, (COLLS.find(x => x[0] === c.type) || [0, c.type])[1]); });
    curMods().modules.forEach(m => { if (m.placement) tryO(m.placement, m.name); });
    return best || toW(p.x, p.y);
  }

  function fitResults() {
    const sr = W.search(mapQ), B = W.bounds, pts = sr.nodes.map(i => W.nodes[i]).concat(sr.coll.map(i => W.collectibles[i])); if (!pts.length) return;
    const xs = pts.map(o => (o.x - B.xMin) / (B.xMax - B.xMin) * MAPS), ys = pts.map(o => (o.y - B.yMin) / (B.yMax - B.yMin) * MAPS);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.min(MAPS, Math.max(MAPS / 16, Math.max(x1 - x0, y1 - y0) * 1.3 + 20));
    mapView = { w, h: w, x: Math.min(MAPS - w, Math.max(0, (x0 + x1) / 2 - w / 2)), y: Math.min(MAPS - w, Math.max(0, (y0 + y1) / 2 - w / 2)) }; view();
  }
  // Bilgi kartı sağ panelin sonunda: panel kapalıysa aç, karta kaydır
  function showInfo() { ovR = true; view(); const a = document.querySelector('.mapside'); if (a) a.scrollTop = a.scrollHeight; }
  function nodeInfo() {
    const cc = W.collectibles[selColl];
    if (cc) { const ct = COLLS.find(x => x[0] === cc.type), bi = W.biomesOf(cc.cell.gx, cc.cell.gy); return `<div class="card"><h3>${esc(ct ? ct[1] : cc.type)}</h3><div>Hücre <b>${esc(cc.cell.label)}</b> (${esc(bi.join(', ') || 'biyom adayı yok')}) · koordinat (m): x ${f1(cc.x / 100)}, y ${f1(cc.y / 100)}, yükseklik ${f1(cc.z / 100)} <span class="tag est">${esc(SFCollect.meta.status)}</span></div><label><input type="checkbox" data-got="${selColl}" ${state.collected[collKey(cc)] ? 'checked' : ''}> Toplandı</label></div>`; }
    const n = W.nodes[selNode]; if (!n) return '<p class="note">Bir kaynak noktasına tıklayın: tür, saflık, koordinat ve hız görünür.</p>';
    const c = n.cell, bi = W.biomesOf(c.gx, c.gy), solid = n.type === 'node' || n.type === 'deposit';
    const rate = n.type === 'node' ? W.MULT[n.purity] * D.machines.Build_MinerMk3_C.ex.perMin * state.node.clock : null;
    return `<div class="card"><h3>${esc(nm(n.res))}</h3><div>Tür: ${esc(n.type)} · saflık: <b>${esc(n.purity)}</b> · hücre <b>${esc(c.label)}</b> (${esc(bi.join(', ') || 'biyom adayı yok')})</div>
      <div>Koordinat (m): x ${f1(n.x / 100)}, y ${f1(n.y / 100)}, yükseklik ${f1(n.z / 100)} <span class="tag ok">oyun verisi</span></div>
      ${rate != null ? `<div>Mk.3 miner, %${Math.round(state.node.clock * 100)} saat: <b>${f1(rate)}/dk</b> <span class="tag est">tahmin</span></div>` : solid ? '' : '<div class="muted">Bu tür için tek düğüm hızı hesaplanmadı (kuyu/çökelti).</div>'}</div>`;
  }
  function zoomMap(f, cx, cy) { // cx,cy: SVG koordinatı (varsayılan merkez)
    const v = mapView, nw = Math.min(MAPS, Math.max(MAPS / 16, v.w * f)), k = nw / v.w; cx = cx == null ? v.x + v.w / 2 : cx; cy = cy == null ? v.y + v.h / 2 : cy;
    mapView = { w: nw, h: nw, x: Math.min(MAPS - nw, Math.max(0, cx - (cx - v.x) * k)), y: Math.min(MAPS - nw, Math.max(0, cy - (cy - v.y) * k)) }; view();
  }
  const svgPt = (svg, e) => { const r = svg.getBoundingClientRect(); return { x: mapView.x + (e.clientX - r.left) / r.width * mapView.w, y: mapView.y + (e.clientY - r.top) / r.height * mapView.h, r }; };
  function vMap() {
    const sr = W.search(mapQ); sr.nodeSet = new Set(sr.nodes); sr.collSet = new Set(sr.coll);
    const B = W.bounds, S = 800, sx = x => (x - B.xMin) / (B.xMax - B.xMin) * S, sy = y => (y - B.yMin) / (B.yMax - B.yMin) * S;
    const cell = W.CELL_M * 100; let g = '';
    for (let a = 0; a <= 8; a++) { const x = sx(W.X0_M * 100 + a * cell); g += `<line x1="${x}" y1="0" x2="${x}" y2="${S}" stroke="#1d2e3e"/>`; }
    for (let b = 0; b <= 8; b++) { const y = sy(W.Y0_M * 100 - b * cell); g += `<line x1="0" y1="${y}" x2="${S}" y2="${y}" stroke="#1d2e3e"/>`; }
    const MI = W.MAPIMG, k = cell / MI.cellPx; // cm / px
    if (mapImg) g += `<image href="${mapKind === 'sade' ? '../assets/harita-sade.jpg' : mapKind === 'oyun' ? '../assets/harita-oyun.jpg' : mapKind === 'uydu' ? '../assets/harita-uydu.jpg' : MI.src}" x="${sx(-324600 - MI.leftPx * k)}" y="${sy(375000 - MI.southPx * k)}" width="${MI.size * k / (B.xMax - B.xMin) * S}" height="${MI.size * k / (B.yMax - B.yMin) * S}" opacity=".75" preserveAspectRatio="none"/>`;
    W.collectibles.forEach((c, ci) => { if (!collOn.has(c.type)) return; const col = (COLLS.find(x => x[0] === c.type) || [0, 0, '#fff'])[2], x = sx(c.x), y = sy(c.y), r = 3.4 * Math.max(0.45, Math.sqrt(mapView.w / MAPS)) * (ci === selColl ? 1.6 : 1);
      const got = state.collected[collKey(c)], act = sr.active && sr.collSet.has(ci); g += `<g data-c="${ci}" opacity="${sr.active ? (act ? 1 : 0.12) : (got ? 0.4 : 1)}" style="cursor:pointer">${SFIcons.glyph(c.type, x, y, r * 1.05, got ? '#777' : col, act ? 'stroke="#fff"' : '')}<title>${esc((COLLS.find(z => z[0] === c.type) || [0, c.type])[1])}</title></g>`; });
    if (state.region) { const R = state.region, rr = R.km * 100000 / (B.xMax - B.xMin) * S; g += `<circle cx="${sx(R.x)}" cy="${sy(R.y)}" r="${rr}" fill="rgba(255,214,10,.08)" stroke="#ffd60a" stroke-width="${2 * mapView.w / MAPS}" stroke-dasharray="${8 * mapView.w / MAPS} ${5 * mapView.w / MAPS}" pointer-events="none"/><circle cx="${sx(R.x)}" cy="${sy(R.y)}" r="${3 * mapView.w / MAPS}" fill="#ffd60a" pointer-events="none"/>`; }
    if (mpts.length) {
      mpts.forEach(q => (g += `<circle cx="${sx(q.x)}" cy="${sy(q.y)}" r="${4 * Math.max(0.5, Math.sqrt(mapView.w / MAPS))}" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${sx(q.x)}" cy="${sy(q.y)}" r="1.5" fill="#fff"/>`));
      if (mpts.length === 2) { const a = mpts[0], b = mpts[1]; g += `<line x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="#fff" stroke-width="${1.5 * mapView.w / MAPS}" stroke-dasharray="${6 * mapView.w / MAPS} ${4 * mapView.w / MAPS}"/>`; }
    }
    let cellsTop = '';
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
      const c = W.centerOf(a, b), h = cell * S / 750000, x0 = Math.max(0, sx(c.x) - h / 2), y0 = Math.max(0, sy(c.y) - h / 2), x1 = Math.min(S, sx(c.x) + h / 2), y1 = Math.min(S, sy(c.y) + h / 2);
      if (x1 <= x0 || y1 <= y0) continue; // hücrenin haritayla kesişimi yok
      g += `<text x="${x0 + 3}" y="${y0 + 12}" fill="#3b566b" font-size="10">X${a}Y${b}</text>`;
      cellsTop += `<rect data-cell="X${a}Y${b}" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="transparent" style="cursor:crosshair;pointer-events:${moveMod ? 'all' : 'none'}"><title>X${a}Y${b} ${esc(W.biomesOf(a, b).join(', '))}</title></rect>`;
    }
    const chM = cur && cur.plan ? buildChain() : null;
    if (mapChain && chM) { const ch = chM, k = Math.max(0.5, Math.sqrt(mapView.w / MAPS)), col = { bant: '#ffd166', boru: '#5ec8ff', truck: '#ff9f43', train: '#c792ea', drone: '#7bed9f' }, byL = Object.fromEntries(ch.factories.map(f => [f.letter, f]));
      ch.links.forEach(l => { const a = byL[l.from] && byL[l.from].pos, b = byL[l.to] && byL[l.to].pos, t = l.transport; if (!a || !b || !t) return; const o = (t.options || []).find(x => x.mode === t.pick);
        g += `<line x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="${col[t.pick] || '#fff'}" stroke-width="${2 * k}" stroke-opacity=".85" stroke-dasharray="${5 * k} ${3 * k}"><title>${esc(nm(l.item))} ${f1(l.rate)}/dk: ${esc(VN[t.pick] || t.pick)}${o && o.count ? ' x' + o.count : ''}, ${f1(t.distanceM / 1000)} km</title></line>`; });
    }
    if (mapChain && chM && chM.rail) { const k = Math.max(0.5, Math.sqrt(mapView.w / MAPS)), P2 = chM.rail.points; chM.rail.edges.forEach(e => { const a = P2[e.a], b = P2[e.b]; g += `<line data-rail x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="#c792ea" stroke-width="${4 * k}" stroke-opacity=".5"><title>Ortak ray ${f1(e.m / 1000)} km (tahmin)</title></line>`; }); Object.keys(P2).filter(i => i.startsWith('maden:')).forEach(i => { g += `<rect data-mst x="${sx(P2[i].x) - 4 * k}" y="${sy(P2[i].y) - 4 * k}" width="${8 * k}" height="${8 * k}" fill="#c792ea" stroke="#0a1017" stroke-width="${1.5 * k}"><title>${esc(ptName(null, i))} durağı</title></rect>`; }); }
    if (mapPlants && saveData) (saveData.ex.generators || []).filter(q => q.x != null).forEach(q => { const rr = 4 * Math.max(0.5, Math.sqrt(mapView.w / MAPS)); g += `<image href="../assets/ikon/makine/${esc(q.machine)}.png" x="${sx(q.x) - rr}" y="${sy(q.y) - rr}" width="${rr * 2}" height="${rr * 2}" data-plant><title>${esc((D.machines[q.machine] || {}).n || q.machine)} %${Math.round(q.clock * 100)}</title></image>`; });
    if (mapWater && window.SFWaterZ) window.SFWaterZ.pts.forEach(q => { g += `<circle cx="${sx(q[0])}" cy="${sy(q[1])}" r="${3 * Math.max(0.5, Math.sqrt(mapView.w / MAPS))}" fill="#3aa7ff" fill-opacity=".75" stroke="#fff" stroke-width=".5"><title>Su yüzeyi z ${Math.round(q[2] / 100)} m (FModel, tahmin)</title></circle>`; });
    if (saveData && saveData.ex.buildings && mapBld) C.save.clusters(saveData.ex.buildings).forEach((c, ci) => { const x = sx(c.x), y = sy(c.y), r = (6 + Math.min(10, Math.sqrt(c.n))) * Math.max(0.5, Math.sqrt(mapView.w / MAPS)), top = Object.entries(c.machines).sort((a, b) => b[1] - a[1])[0][0], hue = [...top].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360;
      g += `<g><circle cx="${x}" cy="${y}" r="${r}" fill="hsl(${hue} 70% 45% / .75)" stroke="#fff" stroke-width="1.2"/><image href="../assets/ikon/makine/${esc(top)}.png" x="${x - r * 0.6}" y="${y - r * 0.6}" width="${r * 1.2}" height="${r * 1.2}" data-mach="${esc(top)}"/><text x="${x + r * 0.55}" y="${y - r * 0.55}" text-anchor="middle" font-size="${Math.max(7, r * 0.7)}" fill="#fff" stroke="#000" stroke-width=".4">${ci + 1}</text><title>Kurulu fabrika ${ci + 1}: ${c.n} makine (${esc(Object.entries(c.machines).map(([m, n]) => ((D.machines[m] || {}).n || m) + ' ' + n).join(', '))})</title></g>`; });
    const zk = mapView.w / MAPS, inPlan = new Set(); if (mapChain && chM) chM.factories.forEach(f => f.miners.forEach(m => (m.where || []).forEach(q => inPlan.add(q.x + ',' + q.y)))); // planın kullandığı düğümler: büyük ve parlak, üstte; ötekiler soluk
    const mine = n => inPlan.has(n.x + ',' + n.y); W.nodes.map((n, ni) => [n, ni]).sort((a, b) => mine(a[0]) - mine(b[0])).forEach(([n, ni]) => { if (!mapRes.has(n.res) || n.type === 'geyser' || (mapPure && n.purity !== 'pure') || (mapUnused && W.isBlocked(ni))) return;
      if (W.isBlocked(ni)) g += `<circle cx="${sx(n.x)}" cy="${sy(n.y)}" r="${5 * Math.max(0.35, Math.sqrt(zk))}" fill="none" stroke="#ff4d4d" stroke-width="${1.4 * Math.max(0.4, Math.sqrt(zk))}"><title>Kurulu çıkarıcı: plan bu düğümü kullanmaz</title></circle>`; const r = (n.purity === 'pure' ? 3.2 : n.purity === 'normal' ? 2.5 : 1.8) * Math.max(0.35, Math.sqrt(zk)), sel = ni === selNode;
      const hit = sr.active && sr.nodeSet.has(ni), use = mine(n), rr = (sel ? r * 2 : hit ? r * 1.5 : use ? Math.max(r, 2.8 * Math.max(0.35, Math.sqrt(zk))) * 1.7 : r) * 1.15; g += `${use ? `<circle data-use cx="${sx(n.x)}" cy="${sy(n.y)}" r="${rr * 1.25}" fill="#0a1017" fill-opacity=".7" stroke="${RES_COLOR[n.res] || '#fff'}" stroke-width="${1.6 * Math.max(0.35, Math.sqrt(zk))}"/>` : ''}`; g += `<g data-n="${ni}" opacity="${sr.active ? (hit ? 1 : 0.12) : inPlan.size && !use && !sel ? 0.3 : 1}" style="cursor:pointer">${SFIcons.glyph(n.res, sx(n.x), sy(n.y), rr, RES_COLOR[n.res] || '#fff', sel || hit ? 'stroke="#fff"' : '')}<title>${esc(nm(n.res))} · ${esc(n.purity)}${use ? ' · planda kullanılıyor' : ''}</title></g>`; });
    // Tek pin kümesi: Plan sekmesindeki fabrikalarla aynı (harf, ad, makine sayısı); tıklayınca fabrika çekmecesi
    const lab = []; if (chM) chM.factories.forEach(f => { if (!f.pos) return;
      const x = sx(f.pos.x), y = sy(f.pos.y), k = Math.max(0.6, Math.sqrt(mapView.w / MAPS)), fz = 12 * k, r = 11 * k, done = state.facDone && state.facDone[f.name], id = 'fac:' + f.letter, ic = f.miners.filter(m => m.item !== 'Desc_Water_C').slice(0, 3);
      const label = `${f.letter} · ${(state.facNames || {})[id] || f.name.replace(' fabrikası', '')}`, tw = label.length * fz * 0.6; let ly = y + 4; while (lab.some(q => Math.abs(q.y - ly) < fz * 1.1 && x + r + 4 < q.x + q.w && q.x < x + r + 4 + tw)) ly += fz * 1.15; lab.push({ x: x + r + 4, y: ly, w: tw });
      g += `<g data-fac="${esc(id)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r}" fill="${done ? '#2f8a5b' : '#0b1b24'}" stroke="#fff" stroke-width="${1.5 * k}"/><text x="${x}" y="${y + r * 0.38}" text-anchor="middle" font-size="${r * 1.1}" font-weight="700" fill="#fff">${esc(f.letter)}</text>${ic.map((m, j) => SFIcons.glyph(m.item, x + r + 6 * k + j * 14 * k, y - r - 4 * k, 6 * k, RES_COLOR[m.item] || '#fff')).join('')}<text x="${x + r + 4}" y="${ly}" fill="#fff" font-size="${fz}" font-weight="700" paint-order="stroke" stroke="#000" stroke-width="3">${esc(label)}</text><title>Fabrika ${esc(f.letter)}: ${esc(f.name)}, ${f.machines} makine${done ? ' (kuruldu)' : ''} (tıkla: fabrika paneli)</title></g>`; });
    const legend = Object.keys(RES_COLOR).filter(k => k !== 'Desc_GeothermalEnergy_C').map(k => `<label><input type="checkbox" data-res="${k}" ${mapRes.has(k) ? 'checked' : ''}><svg width="14" height="14" viewBox="-8 -8 16 16" aria-hidden="true">${SFIcons.glyph(k, 0, 0, 6.5, RES_COLOR[k])}</svg>${esc(nm(k))}</label>`).join('');
    return `<div class="mapwrap" id="mapwrap"><div class="mapmain"><div class="mapbar"><button type="button" data-ov="L" class="${ovL ? 'on' : ''}">💾 Save</button> <button type="button" data-ov="R" class="${ovR ? 'on' : ''}">☰ Katmanlar</button> <button type="button" data-mapfull aria-pressed="${!!document.fullscreenElement}">${document.fullscreenElement ? '✕ Tam ekrandan çık' : '⛶ Tam ekran'}</button> <span id="mapXY" class="muted" aria-live="off"></span> <button type="button" data-zoom="in" aria-label="Yakınlaştır">＋</button><button type="button" data-zoom="out" aria-label="Uzaklaştır">－</button><button type="button" data-zoom="reset">Sıfırla</button> <button type="button" data-mappng>⬇ PNG (tüm harita)</button> <button type="button" data-region class="${picking ? 'on' : ''}" aria-pressed="${picking}">📍 Bölge seç${picking ? ' (haritaya tıkla)' : ''}</button>${state.region ? ` <label>Yarıçap <input id="regKm" type="number" min="0.2" max="12" step="0.1" value="${+state.region.km.toFixed(1)}" style="width:4.5em"> km</label> <button type="button" data-region-clear>Bölgeyi kaldır</button>` : ''} <button type="button" data-measure class="${measuring ? 'on' : ''}" aria-pressed="${measuring}">📏 Mesafe ölç${measuring ? ' (açık)' : ''}</button> <input id="mapQ" type="search" value="${esc(mapQ)}" placeholder="Ara: iron pure, X3Y1, dune desert, somersloop" aria-label="Haritada ara" style="width:22em">${sr.active ? ` <b>${sr.nodes.length + sr.coll.length}</b> sonuç <button type="button" data-mapfit>Sonuçlara git</button>` : ''}<span class="muted hint"> Tekerlek: yakınlaştır · sürükle: kaydır · tıkla: bilgi</span></div>${measureInfo()}
    <svg class="map" viewBox="${mapView.x} ${mapView.y} ${mapView.w} ${mapView.h}" role="img" aria-label="Harita: kaynak düğümleri ve modül yerleri">${g}${cellsTop}</svg><p class="note">Arka plan: oyun içi harita (uydu), satisfactory.wiki.gg "Biome Map" / "Map" (Sade) (wiki içeriği CC BY-SA 4.0; oyun sanatı Coffee Stain Studios). Görsel oyunun tüm harita sınırına oturtuldu; save\'deki 50 madenci ve 667 toplanabilir nesnenin konumuyla karşılaştırıldı (ortanca sapma 47 cm, en çok 161 cm). Görselin kenarları düşük çözünürlüklü olabilir.</p></div><aside class="mapside" style="${ovR ? '' : 'display:none'}"><p class="note">${moveMod ? `<b>"${esc(moveMod)}" modülünü taşımak için bir hücreye tıklayın.</b>` : 'Modül kartında "Haritada taşı"ya basıp hücreye tıklayın.'} Nokta büyüklüğü saflık. Izgara 1,024 km; biyom adı yaklaşık.</p>
    <div class="legend"><label><input type="checkbox" data-mapflt="pure" ${mapPure ? 'checked' : ''}>Yalnız saf düğümler</label><label><input type="checkbox" data-mapflt="unused" ${mapUnused ? 'checked' : ''}>Yalnız kullanılmayan (kurulu çıkarıcısız)</label>${saveData && saveData.ex.buildings ? `<label><input type="checkbox" data-mapflt="bld" ${mapBld ? 'checked' : ''}>Kurulu fabrikalarım (save)</label>` : ''} ${saveData ? `<label><input type="checkbox" data-mapplants ${mapPlants ? 'checked' : ''}>Kurulu santraller (save)</label> ` : ''}${cur ? `<label><input type="checkbox" data-mapchain ${mapChain ? 'checked' : ''}>Plan fabrikaları ve bağlantılar</label> ` : ''}<label><input type="checkbox" data-mapwater ${mapWater ? 'checked' : ''}>Su noktaları</label> <label><input type="checkbox" data-mapimg ${mapImg ? 'checked' : ''}>Oyun haritası</label> <select data-mapkind><option value="oyun" ${mapKind === 'oyun' ? 'selected' : ''}>Oyun içi harita (FModel)</option><option value="biyom" ${mapKind === 'biyom' ? 'selected' : ''}>Biyomlar</option><option value="uydu" ${mapKind === 'uydu' ? 'selected' : ''}>Uydu (gerçekçi)</option><option value="sade" ${mapKind === 'sade' ? 'selected' : ''}>Sade (oyun içi stil)</option></select>${legend}</div>
    <div class="legend">${COLLS.map(([k, t, col]) => { const n = W.collectibles.filter(c => c.type === k).length; return `<label><input type="checkbox" data-coll="${k}" ${collOn.has(k) ? 'checked' : ''} ${n ? '' : 'disabled'}><svg width="14" height="14" viewBox="-8 -8 16 16" aria-hidden="true">${SFIcons.glyph(k, 0, 0, 6.5, col)}</svg>${esc(t)} (${n ? collStat(k).got + '/' + n : 'veri yok'})</label>`; }).join('')}</div>
${nodeInfo()}</aside>${ovL ? `<div class="mapov left"><button type="button" class="xbtn" data-ov="L" aria-label="Kapat">✕</button><h4>Save dosyası</h4>${saveAsk()}${saveBox()}</div>` : ''}${facOpen && cur ? `<div class="mapov drawer"><button type="button" class="xbtn" data-facclose aria-label="Kapat">✕</button>${facDrawer()}</div>` : ''}</div>`;
  }
  // Fabrika kurulum listesi: Plan sekmesindeki fabrikayla (chain) aynı kaynaktan; guide modül bölümlemesi KULLANILMAZ (harf/içerik uyuşmazlığı vardı)
  function setupChain(f) {
    const r1 = n => f1(Math.round(n * 10) / 10), m1 = v => Math.round(v / 100), pct = v => Math.round(v * 100), li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
    const miners = f.miners.filter(m => m.item !== 'Desc_Water_C').flatMap(m => (m.where && m.where.length ? [{ head: `${nm(m.item)}: ${m.count} × ${m.extractor}`, sub: m.where.map(n => `x ${m1(n.x)}, y ${m1(n.y)}, z ${m1(n.z)} m · ${{ pure: 'saf', normal: 'normal', impure: 'saf değil' }[n.purity] || n.purity} · hız %${pct(n.clock || 1)}`) }] : [`${m.extractor} × ${m.count} · ${nm(m.item)}`]));
    const water = f.miners.filter(m => m.item === 'Desc_Water_C').map(m => `${m.extractor} × ${m.count} · su ${r1(m.rate)} m³/dk`), wl = f.waterLift, wp = f.waterPack;
    if (wl) water.push(`Sudan gelen (santraller dahil, yan ürün su geri kullanılır) ${r1(wl.perMin)} m³/dk: ${wp ? `paketli taşınır, ${wp.packagers} + ${wp.unpackagers} Packager, ${wp.transport.count} ${VN[wp.transport.pick]}${wp.canisters ? `, dolaşan yaklaşık ${wp.canisters} boş kutu (bir kez üretilir, geri döner)` : ''}` : `en az ${wl.pipes} boru hattı${wl.pumps ? `, ${wl.pumps} × Pompa Mk.2` : ''}`}; en yakın su ${f1(wl.distM / 1000)} km${wl.ok ? `, yükseklik farkı ${Math.round(wl.dzM)} m` : ''} (tahmin)`);
    const mach = f.steps.map(s => { const row = cur.plan.rows.find(r => r.id === s.id) || {}, ck = (state.clocks || {})[s.id] || 1, c1 = s.count <= 1 ? `%${pct((s.full ? 1 : s.clockLast) * ck)}` : s.full >= s.count ? `%${pct(ck)}` : `${s.full} × %${pct(ck)} + 1 × %${pct(s.clockLast * ck)}`; return `#${s.n} ${s.machine} × ${s.count} · ${s.recipe} · saat ${c1}${row.sloops ? ` · Somersloop ${row.sloops}/makine` : ''}`; });
    const pk = (f.packSteps || []).map(x => `${x.machine} × ${x.count} · ${x.recipe}`);
    const ins = f.ins.map(x => `${nm(x.item)} ${r1(x.rate)}/dk ← Fabrika ${x.letter}`), outs = f.sends.flatMap(x => [...x.to.map(t => `${nm(x.item)} ${r1(t.rate)}/dk → Fabrika ${t.letter}`), ...(x.depot > 0 ? [`${nm(x.item)} ${r1(x.depot)}/dk → Depot`] : []), ...(x.overToSink > 0 ? [`${nm(x.item)} ${r1(x.overToSink)}/dk → Sink`] : [])]);
    return `<div class="card"><h3>Kurulum listesi</h3><p>Yer: ${f.pos ? `<b>x ${m1(f.pos.x)} m, y ${m1(f.pos.y)} m</b>` : 'konum yok'} <span class="tag est">tahmin</span> <span class="muted">(harita ölçümü; oyundaki koordinatla birebir doğrulanmadı)</span></p>
      ${f.site ? `<p>Arazi (${f.site.sizeM} m kare): yükseklik farkı yaklaşık <b>${Math.round(f.site.roughM)} m</b> (karolar arası ${Math.round(f.site.spreadM)} m)${f.site.global ? '; yer tüm harita taranarak seçildi (Plan sekmesi, "Fabrika yerleri")' : f.site.auto ? `; düğüm merkezinden ${f1(f.site.fromCentroidM / 1000)} km uzakta en uygun yer seçildi (düzlük, uzaklık, su ve düğüm birlikte)` : ''} <span class="tag est">tahmin</span> <span class="muted">(127 m karo, yalnız ortalama/en az/en çok yükseklik; gerçek eğim değil)</span>${f.site.nodesIn ? `<br>Bu alanda ${f.site.nodesIn} kaynak düğümü var, üzerine kurma.` : ''}${f.site.water > 0.02 ? `<br>Alanın yaklaşık %${Math.round(f.site.water * 100)} kadarı su.` : ''}</p>` : ''}
      ${f.area && f.area.grossM2 > 0 ? `<p>Alan ihtiyacı (tek kat): yaklaşık <b>${Math.round(f.area.sideM)} × ${Math.round(f.area.sideM)} m</b>, 4 katta ${Math.round(f.area.sideM / 2)} × ${Math.round(f.area.sideM / 2)} m <span class="tag est">tahmin</span> <span class="muted">(makine tabanları ${Math.round(f.area.netM2)} m²; makine boyuna ${f.area.aisleM} m koridor varsayımı; madenci, depo ve istasyon hariç)</span></p>` : ''}
      ${miners.length ? `<h4>Madenciler</h4><ul>${miners.map(m => m.head ? `<li><details><summary>${esc(m.head)}</summary><ol>${li(m.sub)}</ol></details></li>` : `<li>${esc(m)}</li>`).join('')}</ul>` : ''}${water.length ? `<h4>Su</h4><ul>${li(water)}</ul>` : ''}<h4>Makineler</h4><ol>${li(mach)}</ol>${pk.length ? `<h4>Paketleme</h4><ul>${li(pk)}</ul>` : ''}
      ${f.rawIn && f.rawIn.length ? `<h4>Madenden fabrikaya taşıma</h4><ul>${f.rawIn.map(x => `<li>${esc(nm(x.item))} ${r1(x.rate)}/dk: ${x.nodes} düğüm, en uzak ${f1(x.maxM / 1000)} km<ul>${x.stations.map((s, k) => `<li>${s.pick === 'bant' || s.pick === 'boru' ? 'Doğrudan' : 'Durak ' + (k + 1)}: ${s.nodes} düğüm, ${r1(s.rate)}/dk, x ${Math.round(s.x / 100)}, y ${Math.round(s.y / 100)} m, ${f1(s.distM / 1000)} km, ${esc(VN[s.pick] || s.pick)}${s.pick !== 'train' && s.count ? ' ×' + s.count : ''}; ${s.pick === 'bant' || s.pick === 'boru' ? 'hat toplamı' : 'düğümden durağa hat'} ${Math.round(s.feedM)} m</li>`).join('')}</ul></li>`).join('')}</ul><p class="muted">500 m içindeki düğümler bir durakta toplanır (varsayım); düğümden durağa her düğüm ayrı hat, kuş uçuşu. Hesaplandı.</p>` : ''}
      <p><button type="button" data-placefac="${esc(f.letter)}">${placing === f.letter ? 'Haritada tıkla…' : '📍 Haritada yerini seç'}</button>${state.facPos && state.facPos[f.letter] ? ' <button type="button" data-unplacefac="' + esc(f.letter) + '">Otomatik yere dön</button>' : ''}</p>
      ${ins.length ? `<h4>Gelen</h4><ul>${li(ins)}</ul>` : ''}${outs.length ? `<h4>Giden</h4><ul>${li(outs)}</ul>` : ''}</div>`;
  }
  function facDrawer() {
    const c = planCtx(), f = c.FS.find(x => c.idOf(x) === facSel) || c.FS[0]; if (!f) return '<p class="muted">Fabrika yok.</p>';
    return `<div class="facbar">${c.FS.map(x => `<button type="button" data-fac="${esc(c.idOf(x))}" class="${x === f ? 'on' : ''}">${x.letter}</button>`).join(' ')} <a class="tosetup" href="#kurulum">Yer, arazi, su ve kurulum listesi ↓</a></div>${c.secOf(f, true)}<div id="kurulum">${setupChain(f)}</div>`;
  }
  function saveAsk() {
    if (!saveData) return '';
    const si = state.saveInfo || {}, sum = saveData.sum, on = (c, t) => `<button type="button" class="${c ? 'on' : ''}" ${t}`;
    return `<div class="askq"><b>Save'de bulunanlar</b> (haritada işaretli)<br>Kurulu çıkarıcı: ${(si.usedNodes || []).length} düğüm · kurulu güç ${f1(si.installedMW || 0)} MW · açık alternatif ${sum.altOpen.length}/${sum.altOpen.length + sum.altClosed.length} · Somersloop ${sum.sloops.inventory + sum.sloops.depot}</div>
      <div class="askq"><b>1. Kurulu güç ve düğümler plana ne yapsın?</b><div class="qa">${on(state.saveMode === 'keep', 'data-savemode="keep">Mevcutları Koru (Önemse)')}</button>${on(state.saveMode === 'ignore', 'data-savemode="ignore">Önemseme (Bağımsız kur)')}</button></div>${state.saveMode === 'ignore' ? `<label><input type="checkbox" id="keepLocks"${state.keepLocks ? ' checked' : ''}> .sav düğümlerini yine de kilitli tut</label>` : ''}</div>
      <div class="askq"><b>2. Alternatif tarifler</b><div class="qa">${on(state.unlockedAlt != null, 'data-altmode="save">Save\'deki açıkları kullan')}</button>${on(state.unlockedAlt == null, 'data-altmode="all">Hepsi açık varsay')}</button></div></div>
      <div class="askq">${cur ? 'Plan seçimlerine göre yenilendi.' : 'Plan sekmesinden oyun sonu planını kur; seçimlerine göre hesaplanır.'} <button type="button" data-goto="zincir">Plan sekmesine git</button></div>`;
  }
  function vLinks() {
    if (!cur.modules.links.length) return '<p class="muted">Modüller arası taşıma yok (tek modül).</p>';
    const name = id => (cur.modules.modules.find(m => m.id === id) || {}).name;
    const L = cur.modules.links, cnt = {};
    L.forEach(l => { cnt[l.transport.pick] = (cnt[l.transport.pick] || 0) + 1; });
    const sum = `<div class="card"><b>${L.length} bağlantı:</b> ${Object.entries(cnt).map(([k, n]) => n + ' ' + esc(k)).join(', ')}</div>`;
    const opt = o => `${esc(o.mode)}: ${o.feasible ? esc(o.detail) : 'yetmez'}${o.mode === 'bant' || o.mode === 'boru' ? (o.cost && o.cost.lines ? ` · ${o.cost.lines} hat, ${o.cost.pieces} parça: ${Object.entries(o.cost.items).map(([i, n]) => nm(i) + ' ' + n).join(', ')}` : '') : ` ×${o.count}`}`;
    return `${sum}<table><thead><tr><th>Bağlantı</th><th>Eşya</th><th class="n">/dk</th><th class="n">Mesafe</th><th>Öneri</th></tr></thead><tbody>${L.map(l => `<tr><td>${esc(name(l.from))} → ${esc(name(l.to))}</td><td>${esc(l.name)}</td><td class="n">${f1(l.rate)}</td><td class="n">${Math.round(l.distanceM)} m</td>
      <td><b>${esc(l.transport.pick)}</b> <span class="tag ${l.transport.status === 'estimated' ? 'est' : 'ok'}">${l.transport.status === 'estimated' ? 'tahmin' : 'hesap'}</span><details><summary class="muted">neden / seçenekler</summary><div class="muted">${esc(l.transport.why)}</div>${l.transport.options.map(opt).join('<br>')}</details></td></tr>`).join('')}</tbody></table>
      <p class="note adv">Araç sonuçları tahmindir (yükleme süresi, yol/ray uzunluğu bilinmez; değerler wiki.gg). Bant ve boru hızları oyun verisinden.</p>`;
  }
  function vRoad() {
    const s = cur.roadmap.steps;
    return `<p>${s.filter(x => x.done).length}/${s.length} adım tamam · en yüksek gereken tier: <b>${cur.roadmap.tierMax || '-'}</b></p>` + s.map(x => {
      const pw = x.options ? `<table><thead><tr><th>Santral</th><th class="n">Adet</th><th>Yakıt (her biri /dk)</th></tr></thead><tbody>${x.options.map(o => `<tr><td>${esc(o.name)} (${o.mwEach} MW)</td><td class="n">${o.count}</td><td>${o.fuels.map(f => `${esc(f.fuel)} ${f1(f.perGenPerMin)}`).join(', ') || '-'}</td></tr>`).join('')}</tbody></table>` : '';
      const needs = (x.needs || []).map(n => `<li>${n.kind === 'bina' ? 'Bina' : 'Tarif'}: ${esc(n.label)} → ${n.schematic ? `${esc(n.schematic.name)} (${esc(n.how)}${n.schematic.tier ? ', Tier ' + n.schematic.tier : ''})` : 'şematik bulunamadı'} ${n.unlocked === true ? '<span class="tag ok">açık</span>' : n.unlocked === false ? '<span class="tag alt">açık değil</span>' : '<span class="tag">durum bilinmiyor</span>'}${n.schematic && n.schematic.deps.length ? `<div class="muted">önkoşul: ${n.schematic.deps.map(d => esc(d.name)).join(', ')}</div>` : ''}</li>`).join('');
      const cost = (x.buildCost || []).slice(0, 8).map(c => `${esc(c.item)} ${c.amount}`).join(', ');
      return `<div class="step ${x.done ? 'done' : ''}"><h3><label><input type="checkbox" data-done="${x.id}" ${x.done ? 'checked' : ''}> ${x.n}. ${esc(x.title)}</label></h3>
        ${x.machines ? `<div>${Object.entries(x.machines).map(([k, v]) => `${esc(k)} × ${v}`).join(', ')} · ${f1(x.powerMW)} MW${x.place ? ` · yer: ${esc(x.place.cell)} ${esc((x.place.biomes || []).join(', '))}` : ''}</div>` : ''}${x.text ? `<div>${esc(x.text)}</div>` : ''}${pw}
        ${needs ? `<ul>${needs}</ul>` : ''}${cost ? `<div class="muted">İnşaat maliyeti (yalnız makineler, bant/boru/direk hariç): ${cost}${x.buildCost.length > 8 ? '…' : ''}</div>` : ''}</div>`;
    }).join('');
  }

  // ---- İşletme: Somersloop, denetim, Depot, Uzay Asansörü, senaryo ----
  const num = v => { const n = +v; return n >= 0 && isFinite(n) ? n : 0; };
  function savedHtml(p) {
    const list = C.ops.compareSaved(state.scenarios); if (!list.length) return '<p class="muted">Kayıtlı senaryo yok. Hedefleri ve seçenekleri ayarlayıp kaydedin, sonra değiştirip karşılaştırın.</p>';
    return `<table><thead><tr><th>Ad</th><th class="n">Yapı</th><th class="n">MW</th><th></th></tr></thead><tbody>${list.map(s => s.ok ? `<tr><td>${esc(s.name)}</td><td class="n">${s.machines} (${s.machines - p.totals.machines >= 0 ? '+' : ''}${s.machines - p.totals.machines})</td><td class="n">${f1(s.powerMW)} (${s.powerMW - p.totals.powerMW >= 0 ? '+' : ''}${f1(s.powerMW - p.totals.powerMW)})</td><td><button type="button" data-scload="${esc(s.name)}">Yükle</button> <button type="button" data-scdel="${esc(s.name)}">Sil</button></td></tr>` : `<tr><td>${esc(s.name)}</td><td colspan="2">hesaplanamadı: ${esc(s.error)}</td><td><button type="button" data-scdel="${esc(s.name)}">Sil</button></td></tr>`).join('')}</tbody></table><p class="note adv">Parantez: şu anki plana göre fark.</p>`;
  }
  const GENS = ['Build_GeneratorBiomass_Automated_C', 'Build_GeneratorCoal_C', 'Build_GeneratorFuel_C', 'Build_GeneratorNuclear_C', 'Build_GeneratorGeoThermal_C'];
  function vPowerBudget() {
    const B = C.budget, pb = B.powerBalance(cur.modules, state.generators, state.reserve), verd = ok => `<span class="tag ${ok ? 'ok' : 'err'}">${ok ? 'karşılanıyor' : 'AÇIK'}</span>`;
    const pr = pb.rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${f1(r.demandMW)}</td><td><select data-gen="${esc(r.module)}" aria-label="${esc(r.name)} santrali">${GENS.map(g => `<option value="${g}" ${g === r.gen ? 'selected' : ''}>${esc(L(D.machines[g].n))}</option>`).join('')}</select></td><td class="n">${r.count}</td><td class="n">${f1(r.supplyMW)}</td><td class="n">${f1(r.surplusMW)} ${verd(r.surplusMW >= 0)}</td><td>${r.fuelName ? esc(r.fuelName) + ' ' + f1(r.fuelPerMin) + '/dk' : '-'}${r.waterPerMin ? ', su ' + f1(r.waterPerMin) + '/dk' : ''}</td></tr>`).join('');
    const facts = [{ name: 'Mevcut plan', raw: Object.fromEntries(cur.plan.raw.map(r => [r.item, r.rate])) }].concat(C.ops.compareSaved(state.scenarios).filter(x => x.ok).map(x => ({ name: x.name, raw: x.raw })));
    const al = B.allocate(facts, state.node.clock, { mode: state.budget.mode, order: state.budget.order });
    const br = al.budget.map(b => `<tr><td>${esc(b.name)}</td><td class="n">${f1(b.used)}</td><td class="n">${b.cap == null ? 'bilinmiyor' : f1(b.cap)}</td><td class="n">${b.pct == null ? '-' : f1(b.pct) + '%'} ${b.over ? '<span class="tag err">AŞILDI</span>' : ''}</td></tr>`).join('');
    return `<h3>Güç dengesi (modül başına)</h3><p><label>Yedek kapasite % <input type="number" min="0" max="500" id="pwReserve" value="${Math.round(state.reserve * 100)}" style="width:4.5em"></label> · toplam talep ${f1(pb.totalDemandMW)} MW, kurulacak üretim ${f1(pb.totalSupplyMW)} MW</p>
      <table><thead><tr><th>Modül</th><th class="n">Talep MW</th><th>Santral</th><th class="n">Adet</th><th class="n">Üretim MW</th><th class="n">Fazla MW</th><th>Yakıt</th></tr></thead><tbody>${pr}</tbody></table><p class="note">${esc(pb.note)}</p>
      <h3>Küresel kaynak bütçesi (${facts.length} fabrika: mevcut plan + kayıtlı senaryolar)</h3>
      <p><label>Taşma kuralı <select id="bMode"><option value="proportional" ${state.budget.mode === 'proportional' ? 'selected' : ''}>Orantılı</option><option value="priority" ${state.budget.mode === 'priority' ? 'selected' : ''}>Öncelik sırası</option></select></label> <label>Sıra (virgülle) <input id="bOrder" value="${esc(state.budget.order.join(', '))}" placeholder="Mevcut plan, senaryo adı" style="width:18em"></label></p>
      <table><thead><tr><th>Kaynak</th><th class="n">Toplam istek /dk</th><th class="n">Dünya kapasitesi /dk</th><th class="n">Kullanım</th></tr></thead><tbody>${br}</tbody></table>
      ${al.why.length ? `<details open><summary>${al.why.length} dağıtım kararı (gerekçeli)</summary>${al.why.map(w => `<div>${esc(w)}</div>`).join('')}</details>` : '<p class="muted">Hiçbir kaynak dünya kapasitesini aşmıyor.</p>'}
      <p class="note adv">Kapasite: düğüm çarpanları toplamı × Mk.3 hızı × seçili çıkarıcı saati (tahmin). Su ve petrol/gaz kuyusu için kapasite hesaplanmadı.</p>
      <h3>Tarayıcı kayıtları (${esc(C.store.backend())})</h3><p><input id="idbName" placeholder="kayıt adı" aria-label="kayıt adı"> <button type="button" id="idbSave">Planı tarayıcıya kaydet</button></p><div id="idbList" class="muted">yükleniyor…</div>`;
  }
  async function refreshIdb() {
    const el = $('idbList'); if (!el) return; const l = await C.store.list();
    el.innerHTML = l.length ? `<table><tbody>${l.map(r => `<tr><td>${esc(r.name)}</td><td>${new Date(r.savedAt).toLocaleString('tr-TR')}</td><td><button type="button" data-idbload="${esc(r.name)}">Yükle</button> <button type="button" data-idbdel="${esc(r.name)}">Sil</button></td></tr>`).join('')}</tbody></table>` : 'Kayıt yok.';
  }
  function vOps() {
    const O = C.ops, p = cur.plan, verd = { Certified: 'ok', Warning: 'est', Failed: 'err' }, vtr = { Certified: 'Uygun', Warning: 'Uyarı', Failed: 'Eksik' };
    const machs = [...new Set(p.rows.map(r => r.machine))].filter(m => D.machines[m].sloops);
    const sl = machs.map(m => `<label>${esc(L(D.machines[m].n))} (0..${D.machines[m].sloops}) <input type="number" min="0" max="${D.machines[m].sloops}" data-sloop="${m}" value="${state.sloops[m] || 0}" style="width:4em"></label>`).join(' ');
    const au = O.audit(p, state.built);
    const auRows = au.rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${r.need}</td><td class="n"><input type="number" min="0" data-built="${r.id}" value="${state.built[r.id] || 0}" style="width:4em"></td><td><span class="tag ${verd[r.verdict]}">${vtr[r.verdict]}</span> ${esc(r.note)}</td></tr>`).join('');
    const items = [...new Set(p.rows.flatMap(r => r.outputs.map(o => o.item)))];
    const dep = state.depot, net = {}; items.forEach(i => { const d = dep[i] || {}; net[i] = (p.rows.reduce((s, r) => s + r.outputs.filter(o => o.item === i).reduce((a, o) => a + o.rate, 0), 0) - p.rows.reduce((s, r) => s + r.inputs.filter(o => o.item === i).reduce((a, o) => a + o.rate, 0), 0)) - num(d.draw); });
    const dr = O.depot(Object.fromEntries(items.map(i => [i, num((dep[i] || {}).stock)])), net, 60);
    const depRows = items.map(i => `<tr><td>${esc(nm(i))}</td><td class="n"><input type="number" min="0" data-dstock="${i}" value="${num((dep[i] || {}).stock)}" style="width:6em"></td><td class="n"><input type="number" min="0" data-ddraw="${i}" value="${num((dep[i] || {}).draw)}" style="width:5em"></td><td class="n">${f1(net[i])}</td><td class="n">${f1(dr[i].end)}</td></tr>`).join('');
    const el = O.elevator(state.elevator.phases, state.elevator.delivered, Object.fromEntries(items.map(i => [i, net[i]])));
    const elHtml = el.ok ? `<ul>${el.phases.map((x, k) => `<li>${esc(x.name)}: ${x.done ? 'tamam' : `eksik ${esc(Object.entries(x.remaining).filter(([, v]) => v > 0).map(([i, v]) => nm(i) + ' ' + f1(v)).join(', '))}, tahmini ${isFinite(x.etaMin) ? f1(x.etaMin) + ' dk' : 'bu plan üretmiyor'}`}${k === el.current ? ' ◀' : ''}</li>`).join('')}</ul>` : `<p class="muted">${esc(el.error)}</p>`;
    const sc = O.scenarios(state, { 'Yalnız standart tarifler': { standardOnly: true }, 'Amaç: en az güç': { objective: 'power' }, 'Amaç: en az makine': { objective: 'machines' } });
    const scRows = sc.ok ? sc.scenarios.map(s => s.ok ? `<tr><td>${esc(s.name)}</td><td class="n">${s.machines} (${s.machines - sc.base.machines >= 0 ? '+' : ''}${s.machines - sc.base.machines})</td><td class="n">${f1(s.powerMW)} (${s.powerMW - sc.base.powerMW >= 0 ? '+' : ''}${f1(s.powerMW - sc.base.powerMW)})</td></tr>` : `<tr><td>${esc(s.name)}</td><td colspan="2">${esc(s.error)}</td></tr>`).join('') : '';
    return `<h3>Somersloop</h3><p>${sl || 'Planda yuvalı makine yok.'}</p><p class="note adv">Çıktı ×(1+dolu/yuva), güç ×(1+dolu/yuva)². Girdi aynı. Durum: estimated (oyun içi ölçülmedi). Power Shard: saat hızı %${Math.round(state.clock * 100)} için ${C.machine.boost(machs[0] || 'Build_ConstructorMk1_C', 0, state.clock).shards} shard/makine.</p>
      <h3>Kurulu fabrika denetimi: <span class="tag ${verd[au.verdict]}">${vtr[au.verdict]}</span></h3>
      <table><thead><tr><th>Tarif</th><th class="n">Gerekli</th><th class="n">Kurulu</th><th>Sonuç</th></tr></thead><tbody>${auRows}</tbody></table><p class="note adv">${esc(au.scope)}.</p>
      <h3>Depot (60 dk sonrası)</h3><table><thead><tr><th>Eşya</th><th class="n">Stok</th><th class="n">Çekim /dk</th><th class="n">Net /dk</th><th class="n">60 dk sonra</th></tr></thead><tbody>${depRows}</tbody></table><p class="note">Depot yükleme hızı ve kapasite sınırı oyun verisinde bulunmadı; sınır girilmedi.</p>
      <h3>Uzay Asansörü</h3>${elHtml}<p class="note">Aşama gereksinimleri Docs'ta yok. JSON girin: <code>{"phases":[{"name":"1","parts":{"Desc_SpaceElevatorPart_1_C":50}}],"delivered":{}}</code></p>
      <textarea id="elJson" rows="3" style="width:100%" aria-label="Uzay Asansörü JSON">${esc(JSON.stringify(state.elevator))}</textarea>
      <h3>Kayıtlı senaryolar</h3><p><input id="scName" placeholder="senaryo adı" aria-label="senaryo adı"> <button type="button" id="scSave">Mevcut durumu kaydet</button></p>${savedHtml(p)}
      ${vPowerBudget()}
      <h3>Hazır senaryolar (mevcut plana göre)</h3><table><thead><tr><th>Senaryo</th><th class="n">Yapı</th><th class="n">MW</th></tr></thead><tbody>${scRows}</tbody></table>`;
  }
  function vScarcity() {
    const on = state.objective === 'scarce', reg = state.region, tbl = W.scarcity(reg).map(o => { const ov = state.weights[o.res], w = ov != null ? ov : o.weight;
      return `<tr><td>${esc((D.items[o.res] || { n: o.res }).n)}</td><td class="n">${o.count}${o.missing ? ' (yok)' : ''}</td><td class="n">${o.pure}/${o.normal}/${o.impure}</td><td class="n">${o.cap.toFixed(0)}</td><td class="n">${f1(o.mapWeight)}</td><td class="n"><input type="number" step="0.01" min="0" data-w="${o.res}" value="${+(+w).toFixed(2)}" style="width:5em" aria-label="${esc((D.items[o.res] || { n: o.res }).n)} ağırlığı"></td></tr>`; }).join('');
    return `<h3>Kaynak kıtlığı ve ağırlıkları</h3><p class="note">${reg ? `<b>Bölge modu açık:</b> yalnız merkezi x ${f1(reg.x / 100)}, y ${f1(reg.y / 100)} m olan ${f1(reg.km)} km yarıçaplı daire sayılır (Harita sekmesinden değiştir). Bölgede olmayan kaynağın ağırlığı 1000. ` : ''}Ağırlık = demir kapasitesi ÷ kaynak kapasitesi (${reg ? 'bölgedeki' : 'haritadaki tüm'} düğümler, Mk.3 %250). Büyük sayı = nadir. Su bol sayılır (0,05). ${on ? 'Amaç "en az kıt kaynak": plan bu ağırlıklarla seçilir.' : 'Şu an amaç eşit ağırlık; ağırlıklar yalnızca "en az kıt kaynak" amacında kullanılır.'} Bu, haritadaki üst sınırdır, kurduğun kapasite değil; sayılar oyunda ölçülmedi (<i>calculated</i>).</p>
      <table><thead><tr><th>Kaynak</th><th class="n">Düğüm</th><th class="n">Saf/Normal/Kirli</th><th class="n">Kapasite /dk</th><th class="n">Haritadan</th><th class="n">Kullanılan</th></tr></thead><tbody>${tbl}</tbody></table>
      <p><button type="button" id="wReset"${Object.keys(state.weights).length ? '' : ' disabled'}>Ağırlıkları haritaya döndür</button></p>`;
  }
  const curMods = () => (cur ? cur.modules : { modules: [], links: [] });
  function vSrc() {
    const m = cur ? cur.plan.meta : { gameVersion: D.meta.claimedGameVersion, dataStatus: D.meta.status };
    const forb = (state.forbid || []).length ? `<h3>Üretilmeyen tarifler</h3><ul>${state.forbid.map(id => `<li>${esc((D.recipes.find(r => r.id === id) || { n: id }).n)} <button type="button" data-unforbid="${esc(id)}">kaldır</button></li>`).join('')}</ul>` : '<p class="muted">Üretilmeyen tarif yok (adım kutusundaki "Bu tarifi üretme" ile eklenir; sistem kendiliğinden yasaklamaz).</p>';
    return `${forb}<p>Oyun sürümü etiketi: <b>${esc(m.gameVersion)}</b> · veri durumu: <b>${esc(m.dataStatus)}</b></p><p class="note">${esc(D.meta.source)}</p><p class="note">${esc(D.meta.crossCheck)}</p>
      <p class="note">Hiçbir sayı "doğrulandı" değildir: durumlar <i>calculated</i> (oyun verisinden hesap) ve <i>estimated</i> (tahmin: araç süreleri, kaynak kuyusu gücü, değişken güç ortalaması). Doğrulama için oyun içi ölçüm gerekir.</p>
      <p class="note">Düğüm verisi: ${esc(SFNodes.meta.source)}</p>${vScarcity()}`;
  }

  function renderTargets() {
    $('targets').innerHTML = state.targets.map((t, i) => `<li><span>${esc(nm(t.item))} · ${f1(t.rate)}/dk</span><button type="button" data-rm="${i}" aria-label="${esc(nm(t.item))} hedefini kaldır">✕</button></li>`).join('');
  }

  // ---- olaylar ----
  function addTarget() {
    const rate = +$('qRate').value; let id = $('qPick').value;
    if (!id) { const n = $('qItem').value.trim().toLowerCase(); const hit = producible.filter(i => nm(i).toLowerCase() === n || D.items[i].n.toLowerCase() === n), part = producible.filter(i => nm(i).toLowerCase().includes(n)); id = hit[0] || (part.length === 1 ? part[0] : ''); }
    if (!id) { $('warn').innerHTML = '<div class="err">Eşya bulunamadı. Listeden seçin.</div>'; return; }
    if (!(rate > 0)) { $('warn').innerHTML = '<div class="err">Hız 0\'dan büyük olmalı.</div>'; return; }
    const ex = state.targets.find(t => t.item === id); if (ex) ex.rate = rate; else state.targets.push({ item: id, rate });
    $('qPick').value = ''; $('qItem').value = ''; if (tab === 'ana') tab = 'plan'; recalc();
  }
  $('btnAdd').onclick = addTarget;
  const stockOf = sd => { const o = Object.assign({}, sd ? sd.depotStock : {}); if (sd && sd.player) Object.entries(sd.player.inventory || {}).forEach(([i, n]) => { o[i] = (o[i] || 0) + n; }); return o; }; // Depot + oyuncu envanteri
  // Boyutlandırma tabanı. Tier 9 varsayımı: ilerleme yok sayılır (faz 1'den, tüm Milestone'lar, hiçbir şey teslim edilmemiş); save'deki stok ve kurulu makineler yine düşer.
  const szBase = (sd, from, pt, stageMin) => { const all = $('qAllOpen').checked; state.allOpen = all; return { fromPhase: all ? 1 : from, mult: +$('qElevMult').value || 1, delivered: all || !sd ? {} : sd.elevatorDelivered || {}, stageMin, buildMin: 600, overrides: state.sizingOv || {}, unlocked: all ? null : state.unlockedSchematics, playerTier: all ? -1 : pt, milestones: $('qMile').checked, depotStock: stockOf(sd), totalMode: $('qTotal').checked, anchor: { item: 'Desc_SpaceElevatorPart_11_C', rate: Math.max(0, +$('qAnchor').value || 0) } }; };
  const elevPlan = full => {
    if (full) $('staleNote').hidden = true;
    const sd = saveData && saveData.ex, pt = state.playerTier || 0, from = sd && sd.phase && sd.phase.target ? sd.phase.target : Math.max(+$('qElevFrom').value, !sd && pt ? (pt <= 2 ? 1 : pt <= 4 ? 2 : pt <= 6 ? 3 : pt <= 8 ? 4 : 5) : 1);
    if (sd && sd.phase && sd.phase.target) $('qElevFrom').value = Math.min(5, from);
    try {
      const r = C.endgame.remaining({ fromPhase: from, mult: +$('qElevMult').value || 1, delivered: sd ? sd.elevatorDelivered || {} : {}, horizonMin: +$('qElevMin').value || 180 });
      const e = full ? 1 : 0;
      if (full) { // aşama aşama boyutlandırma: eşya başına en büyük aşamanın hızı + Depot dolumu (5 stack)
        const base = szBase(sd, from, pt, +$('qElevMin').value || 340);
        const feas = t => F.compute(Object.assign({}, state, { targets: t, maxFactories: 0, depotExtra: {} }));
        const fit = b2 => { // seçili tariflerle üretilemeyen hedefleri ayıkla (örn. kilidi açık alternatifsiz üretilemeyen eşya) ve bildir
          let z = C.endgame.sizing(b2), c = feas(z.targets);
          for (let k = 0; k < 3 && !c.ok; k++) { const bad = z.targets.filter(t => !feas([t]).ok).map(t => t.item); if (!bad.length) break; b2.exclude = [...new Set([...(b2.exclude || []), ...bad])]; z = C.endgame.sizing(b2); c = feas(z.targets); }
          return { z, c };
        };
        const { z: sz, c: c1 } = fit(base);
        const fin = base;
        // İnşaat malzemesi üretim hızına girmez: oyun boyunca birikir, toplam adet olarak gösterilir (kurulum süresi tahmin edilemez).
        state.buildTotals = null;
        if (c1.ok) { const bc = C.endgame.buildCosts(c1.plan, Math.max(0, +$('qBuildX').value || 0), sd ? sd.machineCounts : null, haveRec(sd)), tot = {}; Object.values(bc).forEach(o => Object.entries(o).forEach(([i, n]) => { tot[i] = (tot[i] || 0) + n; })); state.buildTotals = tot; r.machines1 = c1.plan.totals.machines; }
        { const bud = sloopBud(), pk = c1.ok && bud ? sloopIter(c1.plan, bud, sl => F.compute(Object.assign({}, state, { targets: sz.targets.map(t => ({ item: t.item, rate: t.rate })), depotExtra: sz.depotExtra, maxFactories: 0, sloops: sl }))) : null; if (pk) { state.sloops = pk.sloops; r.sloopPick = pk; } else if (bud === 0) state.sloops = {}; }
        r.dropped = fin.exclude;
        state.targets = sz.targets.map(t => ({ item: t.item, rate: t.rate })); state.depotWhere = $('qDepotWhere').value; state.depotExtra = sz.depotExtra; state.sizing = sz.rows; state.sizingMin = sz.stageMin; 
        r.sizingCount = sz.rows.length;
      } else {
        state.targets = r.targets.map(t => ({ item: t.item, rate: t.rate })); state.depotExtra = {}; state.sizing = null;
      }
      if (full) { state.maxFactories = Math.max(0, Math.floor(+$('qMaxFac').value || 0)); if ($('qAutoFac').checked) { const a = C.sites.autoK(F.compute(Object.assign({}, state, { maxFactories: 0, sloops: {} })).plan, { capFactor: state.siteCap, minerClock: state.minerClock, region: state.region, groups: state.groups }, +$('qMaxPer').value); state.maxFactories = a.K; state.autoFac = a; } state.minerClock = +$('qMinerClock').value || 1; state.railMargin = Math.max(0, +$('qRailPay').value || 0) / 100; state.coalMax = Math.max(0, Math.floor(+$('qCoalMax').value || 0)); state.genClock = +$('qGenClock').value || 1; state.fuelInPlan = !!$('qFuelGen').value; if ($('qFuelGen').value) state.fuelGen = $('qFuelGen').value; tab = 'zincir'; } else if (tab === 'ana') tab = 'plan';
      recalc();
      // Yerleşim gücü eklenince makine sayısı artıp Somersloop bütçesi aşılabilir: son seçilen tariften başlayarak geri al
      if (full && cur && r.sloopPick) for (const x of r.sloopPick.rows.slice().reverse()) { if (C.shards.sloopsUsed(cur.plan) <= sloopBud()) break; state.sloops = Object.assign({}, state.sloops); delete state.sloops[x.id]; recalc(); }
      if (full && cur && cur.modules) { const md = cur.modules.modules, bc = C.endgame.buildCosts({ rows: md.flatMap(m => m.rows), raw: md.flatMap(m => m.extractors || []) }, Math.max(0, +$('qBuildX').value || 0), sd ? sd.machineCounts : null, haveRec(sd)), tot = {}; Object.values(bc).forEach(o => Object.entries(o).forEach(([i, n]) => { tot[i] = (tot[i] || 0) + n; })); const ch = buildChain(); ch.grid.plants.forEach(p => ((D.machines[p.gen] || {}).cost || []).forEach(([i, a]) => { tot[i] = (tot[i] || 0) + a * p.count * (1 + Math.max(0, +$('qBuildX').value || 0) / 100); })); state.logiTotals = logiMat(ch); Object.entries(ch.feed.items).forEach(([i, n]) => { state.logiTotals[i] = (state.logiTotals[i] || 0) + n; }); [state.logiTotals, ch.infra.items].forEach(o => Object.entries(o).forEach(([k, n]) => { tot[k] = (tot[k] || 0) + n; })); state.buildTotals = tot; } // gerçek düğüm/saat hızına göre madenci sayısıyla
      $('warn').innerHTML = `<div class="note">${full && state.autoFac && $('qAutoFac').checked ? `Fabrika sayısı haritadan otomatik seçildi: ${(cur && cur.modules ? cur.modules.modules.filter(m => m.id !== 'hub').length : '?')} fabrika + merkez (denenen en çok-fabrika değerleri: ${state.autoFac.tried.map(t => `${t.K}→${t.factories} fab, ${Math.round(t.km)} km/dk, en büyük ${t.maxMachines} makine`).join('; ')}; sınır ${state.autoFac.limit} makine/fabrika). ` : ''}Hedefler: faz ${r.fromPhase}-${r.toPhase}, ${full ? `aşama başına ${r.horizonMin} dk, ${r.sizingCount} eşya (Asansör + Milestone); ${r.machines1 || '?'} makine (inşaat malzemesi hıza katılmadı, toplam adet olarak aşağıda)${r.sloopPick ? `; Somersloop en çok ${r.sloopPick.used} adet, en pahalı ${r.sloopPick.rows.length} tarife: ${r.sloopPick.rows.slice(0, 4).map(x => esc(nm(x.item))).join(', ')}…` : ''}${sd && sd.playSeconds ? ` (kayıtta ${Object.values(sd.machineCounts).reduce((a, b) => a + b, 0)} üretim makinesi kurulu, ${Math.round(sd.playSeconds / 3600)} saat oynanmış; kurulu olanlar yeniden sayılmadı, Depot + envanter stoktan düşüldü)` : ''}${r.dropped && r.dropped.length ? '; üretilemediği için çıkarıldı: ' + r.dropped.map(i => esc(nm(i))).join(', ') : ''}` : `${r.horizonMin} dk içinde, ${Object.keys(r.remaining).length} Uzay Asansörü parça türü`} (maliyetler manual).</div>`;
    } catch (err) { $('warn').innerHTML = `<div class="err">${esc(err.message)}</div>`; }
  };
  // Oyun sonu senaryoları: aynı hedefler için hazır seçenekler ayrı ayrı hesaplanır, kullanıcı karşılaştırıp birini uygular.
  // Santral inşaat malzemesi: Rehber'in son Tier'daki önerdiği santralden (adet x yapım maliyeti); bant, boru, direk hesaba katılmaz.
  // Save'deki kurulu makineler tarife göre (kurulu sayı x saat = makine eşdeğeri).
  const haveRec = sd => { if (!sd || !sd.buildings) return null; const o = {}; sd.buildings.forEach(b => { if (b.recipe) o[b.recipe] = (o[b.recipe] || 0) + (b.clock || 1); }); return o; };
  // Somersloop yuvaları makine sayısını düşürür, bu yüzden ilk seçim bütçeyi doldurmaz: bütçe aşılmadan, kalan yuvaları yeniden dağıtır (en çok 3 tur).
  // Somersloop'u sistem seçer (ops.sloopAuto: aday satıra tak, planı yeniden çöz, kazanç/maliyet); plan eski imza için korunur.
  // A/B: aynı hedefin dört ayarı (alternatif tarifler açık/kapalı x Somersloop yok/var). Plan değişince (abOn açıkken) otomatik yeniden hesaplanır.
  const tierNote = () => { const l = C.tier.limits(state.tierProfile); return ` <span class="muted">bant en çok Mk.${l.beltMk} (${l.beltPerMin}/dk), boru ${l.pipeMk ? 'Mk.' + l.pipeMk + ' (' + l.pipePerMin + ' m³/dk)' : 'yok'}, madenci Mk.${l.minerMk}; yalnız bu Tier'da kurulabilen alternatifler. Bölge kapasitesi hâlâ Mk.3 varsayar.</span>`; };
  // Opsiyonel nükleer / plütonyum / Ficsonium kompleksi: ana fabrikalardan ayrı plan (shared/core/nuclear.js). Hesap 1-2 sn sürer: 250 ms debounce, sonuç önbellekte.
  const applySaveLocks = () => { C.world.setPurity(state.saveInfo && state.saveInfo.purity); C.world.setBlocked(state.saveInfo && !(state.saveMode === 'ignore' && !state.keepLocks) ? state.saveInfo.usedNodes : []); };
  let nucCache = null, nucTimer = null;
  const nucKey = () => JSON.stringify([claimedNodes(), state.nuclear, state.tierProfile, state.genClock, state.standardOnly, state.unlockedAlt, state.have, state.waterMaxKm, state.minerClock, state.region]);
  const claimedNodes = () => ((cur && cur.modules && cur.modules.modules) || []).flatMap(m => m.extractors || []).flatMap(e => (e.nodeList || []).map(n => n.i)).filter(i => i != null).sort((a, b) => a - b); // ortak düğüm havuzu: ana plan önce, nükleer artanı alır
  function nucPanel() {
    const nu = state.nuclear || { mode: 'off', plants: 1 }, sel = `<select id="nucMode" aria-label="Nükleer atık modu">${C.nuclear.MODES.map(m => `<option value="${m.id}"${nu.mode === m.id ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}</select>`;
    const head = `<b>Nükleer / Plütonyum döngüsü</b> <span class="muted">(isteğe bağlı, ana fabrikalardan ayrı; güç ihtiyacı olmasa da kurulabilir)</span> · Atık: ${sel}${nu.mode === 'off' ? '' : ` · Uranyum santrali <input id="nucPlants" type="number" min="1" max="50" step="1" value="${nu.plants}" style="width:4.5em" aria-label="Uranyum santrali adedi">`}`;
    if (nu.mode === 'off') return `<div class="card">${head}</div>`;
    const key = nucKey(); if (!nucCache || nucCache.key !== key) { clearTimeout(nucTimer); nucTimer = setTimeout(() => { nucCache = { key, r: C.nuclear.build(state, Object.assign({}, nu, { claimed: claimedNodes() })) }; if (state.nuclear && state.nuclear.mode !== 'off') view(); }, 250); if (!nucCache) return `<div class="card">${head}<p class="muted">hesaplanıyor…</p></div>`; }
    const r = nucCache.r, stale = nucCache.key !== key; if (!r.ok) return `<div class="card">${head}<p class="err">${esc(r.error || 'hesaplanamadı')}</p></div>`;
    const nodes = Object.fromEntries(((r.res.modules && r.res.modules.modules) || []).flatMap(m => m.extractors || []).filter(e => e.nodeList).map(e => [e.item, e.nodeList]));
    const ch = C.chain.build(r.plan, { nm, maxFactories: 1, waterMaxKm: state.waterMaxKm, nodes, depotItems: r.sinkItems, sinkItems: r.sinkItems }), fac = ch.factories[0], w = r.plan.raw.find(x => x.item === 'Desc_Water_C'), sk = fac && fac.sends.find(x => x.sink && r.sinkItems.includes(x.item)), wl = fac && fac.waterLift, wp = fac && fac.waterPack;
    const row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`, pl = r.plants;
    const warns = r.warnings.map(x => `<div class="err">${esc(x)}</div>`).join('');
    return `<div class="card">${head}${stale ? ' <span class="muted">güncelleniyor…</span>' : ''} <span class="tag est">hesaplanan</span>${warns}
      <table><tbody>${row('Santral', `${pl.uranium} Uranyum${pl.plutonium ? ' + ' + pl.plutonium + ' Plütonyum' : ''}${pl.ficsonium ? ' + ' + pl.ficsonium + ' Ficsonium' : ''} (toplam ${pl.total}; kısmi yükte saat altı çalışır)`)}
        ${row('Yakıt çubuğu /dk', `Uranyum ${f3(r.rods.uranium)} · Plütonyum ${f3(r.rods.plutonium)}${r.rods.ficsonium ? ' · Ficsonium ' + f3(r.rods.ficsonium) : ''}`)}
        ${row('Uranyum Atığı /dk', `üretilen ${f1(r.waste.uranium.made)} → tüketilen ${f1(r.waste.uranium.used)}`)}
        ${r.mode === 'ficsonium' ? row('Plütonyum Atığı /dk', `üretilen ${f1(r.waste.plutonium.made)} → Ficsonium'a tüketilen ${f1(r.waste.plutonium.used)}`) : row('Plütonyum çubukları', sk ? `${f3(sk.overToSink)}/dk AWESOME Sink'e (${sk.sink.count} Sink, ${sk.sink.mw} MW)` : 'Sink yok')}
        ${row('Güç', `üretim ${f1(r.mwGen)} MW − tesis tüketimi ${f1(r.mwUse)} MW = net ${f1(r.mwNet)} MW`)}
        ${row('Su', `${f1(r.water)} m³/dk${w ? ` (toplam çekim ${f1(w.rate)}; ${w.stack.machines} Water Extractor, ${f1(w.powerMW)} MW)` : ''}${wl && wl.ok ? `; en yakın su ${(wl.distM / 1000).toFixed(1)} km, fark ${f1(wl.dzM)} m → ${esc({ duz: 'düz boru', pompa: wl.pumps + ' pompa', yuksek: 'yüksek: paketleme' }[wl.verdict])}${wp ? ` (${wp.packagers} Packager + ${wp.unpackagers} Unpackager)` : ''}` : ''}`)}
        ${row('Somersloop', 'Santrallere takılamaz (Docs: yuva yok); yalnız destekleyen üretim makinelerine, A/B ve Somersloop bütçesindeki gibi')}
      </tbody></table>
      <details><summary>${r.plan.rows.length} tarif, ${r.plan.totals.machines} makine</summary><ul>${r.plan.rows.map(x => `<li>${esc(L(x.name))}${x.alt ? ' (alt.)' : ''}: ${x.stack.machines} × ${esc(L(x.machineName))}</li>`).join('')}</ul></details></div>`;
  }
  let abOn = false, abCache = null;
  function abCompute() {
    const bud = sloopBud(), key = JSON.stringify([state, bud]); if (abCache && abCache.key === key) return abCache;
    const waterOf = pl => { const w = pl.raw.find(r => r.item === 'Desc_Water_C'); return w ? { rate: w.rate, pumps: w.stack.machines, mw: w.powerMW } : { rate: 0, pumps: 0, mw: 0 }; }, cells = {}, sumRaw = pl => pl.raw.reduce((t, r) => t + r.rate, 0), cell = (c, sloops, used) => c.ok ? { ok: true, machines: c.plan.totals.machines, powerMW: c.plan.totals.powerMW, rows: c.plan.rows.length, alts: c.plan.rows.filter(r => r.alt).length, raw: sumRaw(c.plan), water: waterOf(c.plan), sloops, used: used || 0 } : { ok: false, error: c.error };
    [['alt', false], ['std', true]].forEach(([nmk, std]) => {
      const mk = sl => F.compute(Object.assign({}, state, { standardOnly: std, sloops: sl })), c0 = mk({}); cells[nmk + ',no'] = cell(c0, {});
      if (bud > 0) { if (c0.ok) { const pk = sloopIter(c0.plan, bud, mk); cells[nmk + ',sl'] = cell(mk(pk.sloops), pk.sloops, pk.used); } else cells[nmk + ',sl'] = cell(c0, {}); }
    });
    return (abCache = { key, bud, cells });
  }
  let abTimer = null;
  // Debounce: panel açıkken her değişiklikte dört planı hemen hesaplamaz; 200 ms sessizlikten sonra hesaplar, o ana kadar son tabloyu "güncelleniyor" notuyla gösterir.
  const abKey = () => JSON.stringify([state, sloopBud()]);
  function abPanel() {
    if (!cur) return ''; if (!abCache || abCache.key !== abKey()) { clearTimeout(abTimer); abTimer = setTimeout(() => { if (abOn && cur) { abCompute(); view(); } }, 200); if (!abCache) return '<div class="card muted">A/B hesaplanıyor…</div>'; }
    const stale = abCache.key !== abKey(), r = abCache, cur0 = (state.standardOnly ? 'std' : 'alt') + ',' + (Object.keys(state.sloops || {}).length ? 'sl' : 'no');
    const row = (k, lab) => { const c = r.cells[k]; if (!c) return ''; return c.ok ? `<tr${k === cur0 ? ' class="hl"' : ''}><td>${lab}${k === cur0 ? ' <span class="tag">şu an</span>' : ''}</td><td class="n">${c.machines}</td><td class="n">${f1(c.powerMW)}</td><td class="n">${c.rows} (${c.alts} alt.)</td><td class="n">${f1(c.raw)}</td><td class="n">${f1(c.water.rate)}</td><td class="n">${c.water.pumps} (${f1(c.water.mw)} MW)</td><td class="n">${c.used || '-'}</td><td>${k === cur0 ? '' : `<button type="button" data-ab="${k}">Bunu seç</button>`}</td></tr>` : `<tr><td>${lab}</td><td colspan="8" class="muted">${esc(c.error || 'hesaplanamadı')}</td></tr>`; };
    return `<div class="card"><b>A/B: aynı hedef, dört ayar</b> <span class="tag est">hesaplanan</span>${stale ? ' <span class="muted">güncelleniyor…</span>' : ''} <span class="muted">Seçince plan o ayara göre yeniden kurulur; sonra hedef ya da ayar değişse de tablo kendini günceller.${r.bud ? '' : ' Somersloop satırları için Somersloop bütçesi (sağ panel) girin.'}</span><table><thead><tr><th>Ayar</th><th class="n">Yapı</th><th class="n">MW</th><th class="n">Tarif</th><th class="n">Ham madde /dk</th><th class="n">Su m³/dk</th><th class="n">Su çıkarıcı (Water Extractor, adet · güç)</th><th class="n">Somersloop</th><th></th></tr></thead><tbody>${row('alt,no', 'Alternatifler açık, Somersloop yok')}${row('alt,sl', 'Alternatifler açık, Somersloop var')}${row('std,no', 'Yalnız standart tarifler, Somersloop yok')}${row('std,sl', 'Yalnız standart tarifler, Somersloop var')}</tbody></table></div>`;
  }
  const sloopIter = (plan, bud, mk) => { const r = C.ops.sloopAuto(state, bud, { run: mk, maxSteps: 6, fixed: state.sloopUser }); return { sloops: r.sloops, used: r.used, rows: r.steps }; };
  const logiMat = mods => { const o = {}; ((mods && mods.links) || []).forEach(l => { const t = l.transport, op = t && (t.options || []).find(x => x.mode === t.pick); if (op && op.cost && op.cost.items) Object.entries(op.cost.items).forEach(([k, n]) => { o[k] = (o[k] || 0) + n; }); }); return o; }; // yalnız bant/boru seçilen bağlantılar; tren/kamyon/drone yolu yok
  const genBuild = (res, tot, k) => { try { const pw = C.guide.build(res, null, state.unlockedSchematics, state.playerTier || 0, state.reserve, state.genClock).power, last = pw[pw.length - 1], m = last && last.pick && D.machines[last.pick.id]; if (m && m.cost) m.cost.forEach(([i, a]) => { tot[i] = (tot[i] || 0) + a * last.pick.count * k; }); } catch (e) { /* Rehber kurulamazsa santral eklenmez */ } return tot; };
  const autoK = plan => $('qAutoFac').checked ? C.sites.autoK(plan, { capFactor: state.siteCap, region: state.region, groups: state.groups }, +$('qMaxPer').value).K : Math.max(0, Math.floor(+$('qMaxFac').value || 0));
  const SCEN = [
    { n: 'Hızlı', d: 'aşama süresi 120 dk', min: 120, sl: 0, mc: 1 },
    { n: 'Dengeli', d: '340 dk', min: 340, sl: 0, mc: 1 },
    { n: 'Dengeli + madenciler %250', d: '340 dk, madencilere Power Shard', min: 340, sl: 0, mc: 2.5 },
    { n: 'Dengeli + Somersloop', d: '340 dk, en pahalı eşyalara 64 Somersloop', min: 340, sl: 64, mc: 1 },
    { n: 'Dengeli + Somersloop + madenciler %250', d: '340 dk, 64 Somersloop, madencilere Power Shard', min: 340, sl: 64, mc: 2.5 },
    { n: 'Rahat', d: '480 dk', min: 480, sl: 0, mc: 1 }];
  const scenRun = sc => {
    const sd = saveData && saveData.ex, pt = state.playerTier || 0, from = sd && sd.phase && sd.phase.target ? sd.phase.target : Math.max(+$('qElevFrom').value, !sd && pt ? (pt <= 2 ? 1 : pt <= 4 ? 2 : pt <= 6 ? 3 : pt <= 8 ? 4 : 5) : 1);
    const b = Object.assign(szBase(sd, from, pt, sc.min), { anchor: null }); // senaryolar kendi süresiyle kıyaslanır, çapa devre dışı
    const feas = t => F.compute(Object.assign({}, state, { targets: t, maxFactories: 0, depotExtra: {}, sloops: {} }));
    let z = C.endgame.sizing(b), c1 = feas(z.targets);
    for (let k = 0; k < 3 && !c1.ok; k++) { const bad = z.targets.filter(t => !feas([t]).ok).map(t => t.item); if (!bad.length) break; b.exclude = [...new Set([...(b.exclude || []), ...bad])]; z = C.endgame.sizing(b); c1 = feas(z.targets); }
    if (!c1.ok) return { err: 'hedefler üretilemiyor' };
    const K = autoK(c1.plan), mk = sl => F.compute(Object.assign({}, state, { targets: z.targets.map(t => ({ item: t.item, rate: t.rate })), depotExtra: z.depotExtra, maxFactories: K, minerClock: sc.mc, sloops: sl }));
    let c = mk({}); if (sc.sl > 0 && c.ok) c = mk(sloopIter(c1.plan, sc.sl, mk).sloops);
    if (!c.ok) return { err: 'plan kurulamadı' };
    const md = c.modules.modules, ex = md.flatMap(m => m.extractors || []), ore = ex.filter(e => e.item !== 'Desc_Water_C'), bc = C.endgame.buildCosts({ rows: md.flatMap(m => m.rows), raw: ex }, Math.max(0, +$('qBuildX').value || 0), sd ? sd.machineCounts : null, haveRec(sd));
    return { machines: md.reduce((a, m) => a + m.machines, 0), mw: md.reduce((a, m) => a + m.powerMW, 0), miners: ore.reduce((a, e) => a + e.stack.machines, 0), shards: ore.reduce((a, e) => a + (e.shards || 0), 0), sloops: md.reduce((a, m) => a + m.rows.reduce((b2, r) => b2 + (r.sloops || 0) * r.stack.machines, 0), 0), build: Object.values(bc).reduce((a, o) => a + Object.values(o).reduce((x, y) => x + y, 0), 0) + Object.values(genBuild(c.modules, {}, 1 + Math.max(0, +$('qBuildX').value || 0) / 100)).reduce((x, y) => x + y, 0) + Object.values(logiMat(c.modules)).reduce((x, y) => x + y, 0) };
  };
  const showScenarios = () => {
    const out = []; let i = 0;
    const step = () => {
      if (i < SCEN.length) { $('warn').innerHTML = `<div class="note">Senaryolar hesaplanıyor: ${i + 1}/${SCEN.length} (${esc(SCEN[i].n)})…</div>`; setTimeout(() => { try { out.push(scenRun(SCEN[i])); } catch (err) { out.push({ err: err.message }); } i++; step(); }, 20); return; }
      const f0 = v => Math.round(v).toLocaleString('tr-TR');
      $('warn').innerHTML = `<div class="note"><b>Oyun sonu senaryoları</b> (aynı hedefler, farklı seçimler; sayılar hesaplanan, güç verideki MW değerlerinden): birini seçince plan kurulur.<table><thead><tr><th>Senaryo</th><th class="n">Makine</th><th class="n">Güç (MW)</th><th class="n">Madenci</th><th class="n">Somersloop</th><th class="n">Power Shard</th><th class="n">Yapı malzemesi (adet)</th><th></th></tr></thead><tbody>${SCEN.map((sc, k) => { const r = out[k]; return r.err ? `<tr><td>${esc(sc.n)}</td><td colspan="7">${esc(r.err)}</td></tr>` : `<tr><td><b>${esc(sc.n)}</b><br><span class="muted">${esc(sc.d)}</span></td><td class="n">${f0(r.machines)}</td><td class="n">${f0(r.mw)}</td><td class="n">${r.miners}</td><td class="n">${r.sloops}</td><td class="n">${r.shards}</td><td class="n">${f0(r.build)}</td><td><button type="button" data-scen="${k}">Bu senaryoyu kur</button></td></tr>`; }).join('')}</tbody></table><span class="muted">Madenciler gerçek düğüm saflığıyla; üretim makineleri %100; yapı malzemesi yalnız makineler (bant, boru, santral yok).</span></div>`;
    };
    step();
  };
  // Plan kartı ayrıntısı: hesap ve bağlantı satırları tek kartta ya da hepsinde açılır (tercih kaydedilir)
  document.body.classList.toggle('cmore', !!lsGet('sf-cmore', 0));
  $('view').addEventListener('click', e => { const b = e.target.closest('[data-cdet]'), a = e.target.closest('[data-cmore]'); if (b) b.setAttribute('aria-expanded', b.closest('.mcard').classList.toggle('open')); if (a) { const on = document.body.classList.toggle('cmore'); a.setAttribute('aria-pressed', on); lsSet('sf-cmore', on ? 1 : 0); } });
  $('warn').addEventListener('click', e => { if (e.target.closest('[data-synshard]')) { change(() => { state.targets = state.targets.concat({ item: 'Desc_CrystalShard_C', rate: 5 }); }, 'Synthetic Power Shard'); return; } if (e.target.closest('[data-reselect]')) { change(() => {}, 'Tarifler yeniden seçildi'); return; } const b = e.target.closest('[data-scen]'); if (!b) return; const sc = SCEN[+b.dataset.scen]; $('qElevMin').value = sc.min; $('qSloop').value = sc.sl; $('qMinerClock').value = String(sc.mc); elevPlan(true); });
  const SHC = C.shards.CAP; { const q = $('qSloop'); q.max = SHC.sloops; q.previousElementSibling.querySelector('.hint').textContent = `En çok ${SHC.sloops} (haritada ${SHC.sloopsMap} var, 2'si araştırmaya gider). Üretimi en pahalı eşyalara takılır; 0 = hiç kullanma.`;
    q.addEventListener('change', () => { const v = +q.value; q.value = sloopBud(); if (v > SHC.sloops) $('warn').innerHTML = `<div class="warnl">Somersloop ${esc(v)} yerine ${SHC.sloops} alındı: oyunda kullanılabilecek en çok bu kadar var.</div>`; }); }
  // Sol panel: şu an etkisi olmayan ayar soluk görünür; düğmeyle uygulanan ayar değişince not çıkar.
  const panelState = () => { const on = id => $(id).checked, anc = +$('qAnchor').value > 0, off = { qElevFrom: on('qAllOpen'), qCoalMax: $('qFuelGen').value !== 'auto', qMaxPer: !on('qAutoFac'), qMaxFac: on('qAutoFac'), qElevMin: anc, qTotal: anc, oAlt: on('oStd'), oComb: state.maxFactories > 0 };
    Object.entries(off).forEach(([id, x]) => document.querySelector(`[data-set="${id}"]`).classList.toggle('na', !!x)); };
  document.querySelector('.panel').addEventListener('change', e => { if (/^q(?!Pick|Item|Rate)/.test(e.target.id) && cur) $('staleNote').hidden = false; panelState(); });
  panelState();
  $('btnElev').onclick = () => elevPlan(false); $('btnScen').onclick = showScenarios; $('btnEnd').onclick = () => { const wait = saveInfo && saveInfo.busy; $('warn').innerHTML = `<div class="note">${wait ? 'Önce kayıt okunuyor, sonra plan kurulacak…' : 'Plan hesaplanıyor…'}</div>`; setTimeout(wait ? $('btnEnd').onclick : () => elevPlan(true), wait ? 300 : 30); }; // tek plan: Gelişmiş ayarlardaki süre/Somersloop/madenci hızıyla; 6 senaryoluk karşılaştırma ayrı düğmede
  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('advnav')) advOpen = e.target.open; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && facOpen && !document.fullscreenElement) { facOpen = false; view(); } });
  document.addEventListener('mousemove', e => { const sv = e.target.closest && e.target.closest('svg.map'), o = $('mapXY'); if (!sv || !o) return; const r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal, B = W.bounds, f = (e.clientX - r.left) / r.width, h = (e.clientY - r.top) / r.height; const x = B.xMin + (vb.x + f * vb.width) / MAPS * (B.xMax - B.xMin), y = B.yMin + (vb.y + h * vb.height) / MAPS * (B.yMax - B.yMin); o.textContent = `x ${Math.round(x / 100)} m, y ${Math.round(y / 100)} m`; });
  $('qItem').onkeydown = e => { if (e.key === 'Enter') addTarget(); };
  $('qPick').onchange = () => { $('qItem').value = ''; };
  ['oObj', 'oStd', 'oAlt', 'oPur', 'oClk', 'oMClk', 'oPow', 'oEven', 'oLast', 'oHub', 'oComb'].forEach(id => $(id).addEventListener('change', () => recalc()));
  $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; view(); } };
  $('targets').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { state.targets.splice(+b.dataset.rm, 1); recalc(); } };
  $('view').addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'nucMode' || t.id === 'nucPlants') { const cur2 = state.nuclear || { mode: 'off', plants: 1 }; state.nuclear = { mode: t.id === 'nucMode' ? t.value : cur2.mode, plants: t.id === 'nucPlants' ? Math.min(50, Math.max(1, Math.floor(+t.value || 1))) : cur2.plants }; persist(); view(); return; }
    if (t.dataset.fid !== undefined) { state.facNames = Object.assign({}, state.facNames, { [t.dataset.fid]: t.value.trim().slice(0, 40) }); if (!t.value.trim()) delete state.facNames[t.dataset.fid]; persist(); view(); return; }
    if (t.id === 'pwBasis') { change(() => { state.powerBasis = t.value; }, 'Santral esası değişti'); return; }
    if (t.id === 'keepLocks') { state.keepLocks = t.checked; applySaveLocks(); change(() => {}, 'Düğüm kilidi değişti'); return; }
    if (t.id === 'tierSel') { change(() => { state.tierProfile = t.value === '' ? null : +t.value; }, 'Tier profili değişti'); return; }
    if (t.id === 'pTier') { state.playerTier = +t.value; recalc(); view(); }
    if (t.id === 'depotWhere') { state.depotWhere = t.value; recalc(); }
    if (t.id === 'waterMaxKm') { state.waterMaxKm = Math.min(20, Math.max(0.5, num(t.value) || 2)); recalc(); }
    if (t.id === 'siteCap') { state.siteCap = Math.min(10, Math.max(1, num(t.value) || 1.5)); recalc(); }
    if (t.dataset.deprate !== undefined) { const r = Object.assign({}, state.depotRates); if (t.value === '') delete r[t.dataset.deprate]; else r[t.dataset.deprate] = num(t.value); state.depotRates = r; persist(); view(); return; }
    if (t.dataset.bw !== undefined) { const w = (state.burdenW || [1, 2, 3]).slice(); w[+t.dataset.bw] = Math.min(20, Math.max(0, num(t.value))); state.burdenW = w; recalc(); }
    if (t.id === 'altMinGain') { state.altMinGain = Math.min(100, Math.max(0, num(t.value) || 0)) / 100; recalc(); }
    if (t.id === 'beltPct') { state.beltPct = Math.min(100, Math.max(50, Math.round(num(t.value)) || 100)); recalc(); }
    if (t.id === 'maxFac') { state.maxFactories = Math.max(0, Math.floor(num(t.value))); recalc(); }
    else if (t.dataset.lock !== undefined) { change(() => { if (t.value) state.locks[t.dataset.lock] = t.value; else delete state.locks[t.dataset.lock]; }, 'Tarif'); }
    else if (t.dataset.done) { state.done = t.checked ? state.done.concat(t.dataset.done) : state.done.filter(x => x !== t.dataset.done); persist(); cur.roadmap.steps.forEach(s => (s.done = state.done.includes(s.id))); view(); }
    else if (t.dataset.have) { const sp = saveProd(saveData && saveData.ex); state.have = Object.assign({}, state.have); if (t.checked) state.have[t.dataset.have] = sp[t.dataset.have]; else delete state.have[t.dataset.have]; recalc(); }
    else if (t.dataset.trate) { const it = t.dataset.trate, old = state.targets.find(x => x.item === it); if (old) change(() => { old.rate = Math.max(0, num(t.value)); }, 'Hedef hız', true); }
    else if (t.dataset.pclk !== undefined) { change(() => { const k = Math.min(250, Math.max(0, +t.value || 0)) / 100; state.packClock = k > 0 ? k : undefined; }, 'Paketleyici hızı'); } else if (t.dataset.gclk !== undefined) { change(() => { const k = Math.min(250, Math.max(0, +t.value || 0)) / 100; state.genClock = k > 0 ? k : 1; }, 'Santral hızı'); } else if (t.dataset.mclk !== undefined) { change(() => { const k = Math.min(250, Math.max(0, +t.value || 0)) / 100; state.minerClocks = Object.assign({}, state.minerClocks); if (k > 0) state.minerClocks[t.dataset.mclk] = k; else delete state.minerClocks[t.dataset.mclk]; }, 'Madenci hızı'); } else if (t.dataset.clkp !== undefined) { change(() => { const k = Math.min(250, Math.max(0, +t.value || 0)) / 100; state.clocks = Object.assign({}, state.clocks); if (k > 0) state.clocks[t.dataset.clkp] = k; else delete state.clocks[t.dataset.clkp]; }, 'Makine hızı'); }
    else if (t.dataset.clk !== undefined) { change(() => { const k = +t.value; state.clocks = Object.assign({}, state.clocks); if (k > 0) state.clocks[t.dataset.clk] = k; else delete state.clocks[t.dataset.clk]; }, 'Makine hızı'); }
    else if (t.dataset.sloopr) { change(() => { state.sloops = Object.assign({}, state.sloops); state.sloopUser = Object.assign({}, state.sloopUser); const id = t.dataset.sloopr; if (t.value === '') { delete state.sloopUser[id]; delete state.sloops[id]; } else { const v = Math.floor(num(t.value)); state.sloopUser[id] = v; if (v > 0) state.sloops[id] = v; else delete state.sloops[id]; } }, 'Somersloop'); }
    else if (t.dataset.sloop) { state.sloops[t.dataset.sloop] = Math.min(D.machines[t.dataset.sloop].sloops, Math.floor(num(t.value))); recalc(); }
    else if (t.dataset.built) { state.built[t.dataset.built] = Math.floor(num(t.value)); persist(); view(); }
    else if (t.dataset.dstock || t.dataset.ddraw) { const i = t.dataset.dstock || t.dataset.ddraw; state.depot[i] = Object.assign({}, state.depot[i], { [t.dataset.dstock ? 'stock' : 'draw']: num(t.value) }); persist(); view(); }
    else if (t.id === 'elJson') { try { const j = JSON.parse(t.value); if (!Array.isArray(j.phases)) throw new Error('phases dizi olmalı'); state.elevator = { phases: j.phases, delivered: j.delivered || {} }; persist(); view(); } catch (err) { $('warn').innerHTML = `<div class="err">Asansör JSON'u geçersiz: ${esc(err.message)}</div>`; } }
    else if (t.dataset.gen) { state.generators[t.dataset.gen] = { gen: t.value }; persist(); view(); }
    else if (t.id === 'pwReserve') { state.reserve = Math.min(5, num(t.value) / 100); persist(); view(); }
    else if (t.id === 'bMode') { state.budget.mode = t.value; persist(); view(); }
    else if (t.id === 'encQ') { encQ = t.value; view(); const q = $('encQ'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
    else if (t.id === 'saveFile') { onSaveFile(t.files[0]); }
    else if (t.dataset.got !== undefined) { const c = W.collectibles[+t.dataset.got]; if (c) { t.checked ? (state.collected[collKey(c)] = true) : delete state.collected[collKey(c)]; persist(); view(); } }
    else if (t.id === 'mapQ') { mapQ = t.value; view(); const q = $('mapQ'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
    else if (t.id === 'bOrder') { state.budget.order = t.value.split(',').map(x => x.trim()).filter(Boolean); persist(); view(); }
    else if (t.dataset.coll) { t.checked ? collOn.add(t.dataset.coll) : collOn.delete(t.dataset.coll); view(); }
    else if (t.dataset.mapimg !== undefined) { mapImg = t.checked; view(); }
    else if (t.dataset.mapkind !== undefined) { mapKind = t.value; view(); }
    else if (t.id === 'regKm') { state.region.km = Math.min(12, Math.max(0.2, num(t.value) || 2)); recalc(); }
    else if (t.dataset.w) { const o = W.scarcity(state.region).find(x => x.res === t.dataset.w), v = Math.max(0, num(t.value)); if (Math.abs(v - o.weight) < 1e-9) delete state.weights[t.dataset.w]; else state.weights[t.dataset.w] = v; recalc(); }
    else if (t.dataset.lbk !== undefined) { const b2 = lsGet('sf-built', {}); if (t.checked) b2[t.dataset.lbk] = 1; else delete b2[t.dataset.lbk]; lsSet('sf-built', b2); }
    else if (t.dataset.facdone !== undefined) { state.facDone = Object.assign({}, state.facDone); if (t.checked) state.facDone[t.dataset.facdone] = true; else delete state.facDone[t.dataset.facdone]; persist(); view(); }
    else if (t.dataset.mapplants !== undefined) { mapPlants = t.checked; view(); }
    else if (t.dataset.mapchain !== undefined) { mapChain = t.checked; view(); }
    else if (t.dataset.chk !== undefined) { const o = lsGet('sf-chk', {}); if (t.checked) o[t.dataset.chk] = 1; else delete o[t.dataset.chk]; lsSet('sf-chk', o); t.closest('tr').classList.toggle('chkd', t.checked); }
    else if (t.dataset.mapwater !== undefined) { mapWater = t.checked; view(); }
    else if (t.dataset.mapflt) { if (t.dataset.mapflt === 'pure') mapPure = t.checked; else if (t.dataset.mapflt === 'bld') mapBld = t.checked; else mapUnused = t.checked; view(); }
    else if (t.dataset.res) { t.checked ? mapRes.add(t.dataset.res) : mapRes.delete(t.dataset.res); view(); }
  });
  $('view').addEventListener('click', e => {
    if (dragged) { dragged = false; return; }
    if (placing) { const ps = e.target.closest('svg.map'); if (ps) { const q = pickPoint(ps, e, true); state.facPos = Object.assign({}, state.facPos, { [placing]: { x: q.x, y: q.y } }); placing = ''; recalc(); return; } }
    const pf = e.target.closest('[data-placefac]'); if (pf) { placing = pf.dataset.placefac; facOpen = false; tab = 'harita'; view(); return; }
    const uf = e.target.closest('[data-unplacefac]'); if (uf) { const o = Object.assign({}, state.facPos); delete o[uf.dataset.unplacefac]; state.facPos = o; recalc(); return; }
    const rsvg = e.target.closest('svg.map'); if (picking && rsvg && !moveMod) { const q = pickPoint(rsvg, e); state.region = { x: q.x, y: q.y, km: state.region ? state.region.km : 2 }; picking = false; recalc(); return; }
    if (e.target.closest('[data-region]')) { picking = !picking; if (picking) { measuring = false; mpts = []; } view(); return; }
    if (e.target.closest('[data-region-clear]')) { state.region = null; recalc(); return; }
    const msvg = e.target.closest('svg.map'); if (measuring && msvg && !moveMod) { if (mpts.length >= 2) mpts = []; mpts.push(pickPoint(msvg, e)); view(); return; }
    const nd = e.target.closest('[data-n]'); if (nd) { selNode = +nd.dataset.n; selColl = -1; showInfo(); return; }
    const cd = e.target.closest('[data-c]'); if (cd) { selColl = +cd.dataset.c; selNode = -1; showInfo(); return; }
    if (flowMoved) { flowMoved = false; return; }
    const fnode = e.target.closest('g[data-fn]'); if (fnode || e.target.closest('svg[aria-label="Üretim akış şeması"]')) { flowSel = fnode && fnode.dataset.fn !== flowSel ? fnode.dataset.fn : null; const gg = $('fg'); if (gg) { gg.classList.toggle('hasSel', !!flowSel); gg.querySelectorAll('.fe').forEach(x => x.classList.toggle('hl', !!flowSel && (x.dataset.from === flowSel || x.dataset.to === flowSel))); gg.querySelectorAll('.fn').forEach(x => x.classList.toggle('sel', x.dataset.fn === flowSel)); } return; }
    if (e.target.closest('[data-flowundo]')) { if (flowHist.length) { flowFut.push(JSON.stringify(flowPos)); flowPos = JSON.parse(flowHist.pop()); localStorage.setItem('sf-flowpos', JSON.stringify(flowPos)); view(); } return; }
    if (e.target.closest('[data-flowredo]')) { if (flowFut.length) { flowHist.push(JSON.stringify(flowPos)); flowPos = JSON.parse(flowFut.pop()); localStorage.setItem('sf-flowpos', JSON.stringify(flowPos)); view(); } return; }
    const fc = e.target.closest('[data-fac]'); if (fc && !picking && !measuring && !moveMod && !placing) { facSel = fc.dataset.fac; facOpen = true; tab = 'harita'; view(); return; }
    const gg0 = e.target.closest('[data-gotoguide]'); if (gg0) { guideSel = gg0.dataset.guide; tab = 'rehber'; flowT.auto = true; view(); return; }
    const gu = e.target.closest('[data-guide]'); if (gu) { guideSel = gu.dataset.guide; flowT.auto = true; view(); return; }
    const fo = e.target.closest('[data-focus]'); if (fo) { flowOnly = fo.dataset.focus; flowT.auto = true; view(); return; }
    if (e.target.closest('[data-flowlab]')) { flowLabels = !flowLabels; view(); return; }
    if (e.target.closest('[data-flowpng]')) { flowPng(); return; }
    if (e.target.closest('[data-flowreset]')) { flowHist.push(JSON.stringify(flowPos)); flowFut = []; flowPos = {}; localStorage.removeItem('sf-flowpos'); flowT.auto = true; view(); return; }
    if (e.target.closest('[data-flowfs]')) { const fb = $('view'); if (fb && fb.requestFullscreen) { flowT.auto = true; fb.requestFullscreen().catch(() => {}); } return; }
    if (e.target.closest('[data-flowfit]')) { flowT.auto = true; view(); return; }
    const ha = e.target.closest('[data-haveall]'); if (ha) { const sp = saveProd(saveData && saveData.ex); state.have = {}; if (ha.dataset.haveall === '1') cur.plan.rows.forEach(r => r.outputs.forEach(o => { if (sp[o.item] >= 0.5) state.have[o.item] = sp[o.item]; })); recalc(); return; }
    const gt = e.target.closest('[data-goto]'); if (gt) { tab = gt.dataset.goto; view(); return; }
    const ac = e.target.closest('[data-act]'); if (ac) { $(ac.dataset.act === 'export' ? 'btnExport' : 'fileImport').click(); return; }
    if (e.target.id === 'wReset') { state.weights = {}; recalc(); return; }
    const ms = e.target.closest('[data-measure]'); if (ms) { measuring = !measuring; if (measuring) picking = false; if (!measuring) mpts = []; view(); return; }
    if (e.target.closest('[data-measure-clear]')) { mpts = []; view(); return; }
    const fit = e.target.closest('[data-mapfit]'); if (fit) { fitResults(); return; }
    const z = e.target.closest('[data-zoom]'); if (z) { z.dataset.zoom === 'reset' ? (mapView = { x: 0, y: 0, w: MAPS, h: MAPS }, view()) : zoomMap(z.dataset.zoom === 'in' ? 0.7 : 1.4); return; }
    const b = e.target.closest('button'), c = e.target.closest('[data-cell]');
    if (b && b.dataset.liste !== undefined) { tab = b.dataset.liste === '1' ? 'liste' : 'zincir'; view(); window.scrollTo(0, 0); return; }
    if (b && b.dataset.print !== undefined) { window.print(); return; }
    if (b && b.dataset.autodone !== undefined) { const ch2 = C.chain.build(cur.plan, { nm, maxFactories: state.maxFactories }), hr2 = haveRec(saveData.ex); state.facDone = Object.assign({}, state.facDone); ch2.factories.forEach(f => { if (f.steps.length && f.steps.every(x => (hr2[x.id] || 0) >= (x.full != null ? x.full + (x.clockLast || 0) : x.count) - 0.01)) state.facDone[f.name] = true; }); persist(); view(); return; }
    if (b && b.dataset.mappng !== undefined) { mapPng(); return; }
    if (b && b.dataset.mapfull !== undefined) { const v = $('view'); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); return; }
    if (b && b.dataset.ov !== undefined) { if (b.dataset.ov === 'L') ovL = !ovL; else ovR = !ovR; view(); return; }
    if (b && b.dataset.facclose !== undefined) { facOpen = false; view(); return; }
    if (b && b.dataset.altmode) { const all = b.dataset.altmode === 'all'; change(() => { $('qAllOpen').checked = all; state.allOpen = all; state.unlockedAlt = all ? null : altFromSave; }, 'Alternatif tarifler'); return; }
    if (b && b.dataset.rec) { recOpen[b.dataset.rec] = !recOpen[b.dataset.rec]; view(); return; }
    if (b && b.dataset.intlayout !== undefined) { showInt = b.dataset.intlayout === '1'; view(); return; }
    if (b && b.dataset.szapply) { // hedef eşya: toplam adet + süre, hız = adet/süre
      const it = b.dataset.szapply, row = state.sizing.find(r => r.item === it), q = num($('view').querySelector(`[data-szq="${it}"]`).value), m = num($('view').querySelector(`[data-szm="${it}"]`).value);
      if (row && q > 0 && m > 0) { state.sizingOv = Object.assign({}, state.sizingOv, { [it]: { qty: q, min: m } }); Object.assign(row, { q, rate: q / m, stage: 'kullanıcı', kind: 'kullanıcı', needsStorage: q > row.depotCap }); const tg = state.targets.find(x => x.item === it); if (tg) tg.rate = q / m; else state.targets.push({ item: it, rate: q / m }); recalc(); }
      return; }
    if (b && b.dataset.rejalt) { if (!state.forbid.includes(b.dataset.rejalt)) state.forbid.push(b.dataset.rejalt); recalc(); return; }
    if (b && b.dataset.pick) { state.locks[b.dataset.pitem] = b.dataset.pick; recalc(); return; }
    if (b && b.id === 'placeAw') { const o = $('placeAwOut'); o.textContent = 'hesaplanıyor...'; setTimeout(() => { const r = C.ops.placeAware(state); placePick = r.ok ? r.forbid : []; o.innerHTML = !r.ok ? esc(r.error || 'plan çözülemedi') : r.steps.length ? `${r.steps.map(x => esc(x.name.replace(/^Alternate: /, ''))).join(', ')} yasaklanırsa: fabrikalar arası akış ${Math.round(r.crossBefore)} → ${Math.round(r.crossAfter)}/dk, makine ${r.machinesBefore} → ${r.machinesAfter} <button type="button" id="placeApply">uygula</button>` : 'öneri yok: alternatifler yerleşimi bozmuyor'; }, 20); return; }
    if (b && b.id === 'placeApply') { change(() => { placePick.forEach(i => state.forbid.includes(i) || state.forbid.push(i)); }, 'Yerleşime göre tarifler yasaklandı'); return; }
    if (b && b.id === 'abBtn') { abOn = !abOn; view(); return; }
    if (b && b.dataset.savemode !== undefined) { change(() => { state.saveMode = b.dataset.savemode || null; applySaveLocks(); }, '.sav modu: ' + (b.dataset.savemode || 'sıfırlandı')); return; }
    if (b && b.dataset.ab !== undefined) { const [std, sl] = b.dataset.ab.split(','), c = abCache && abCache.cells[b.dataset.ab]; if (!c) return; change(() => { state.standardOnly = std === 'std'; state.sloops = sl === 'sl' ? c.sloops : {}; }, 'A/B seçimi uygulandı'); return; }
    if (b && b.dataset.tstep) { const it = b.dataset.tstep, tg = state.targets.find(x => x.item === it); if (tg) { const d = Math.max(0.1, Math.round(tg.rate * 0.1 * 10) / 10); change(() => { tg.rate = Math.max(0, Math.round((tg.rate + (+b.dataset.dir) * d) * 100) / 100); }, 'Hedef hız', true); } return; }
    if (b && b.dataset.unforbid) { change(() => { state.forbid = state.forbid.filter(x => x !== b.dataset.unforbid); }, 'Tarif geri açıldı'); return; }
    if (b && b.dataset.forbid) { change(() => { state.forbid.push(b.dataset.forbid); }, 'Tarif yasaklandı'); }
    else if (b && b.id === 'scSave') { const n = $('scName').value.trim(); if (!n) { $('warn').innerHTML = '<div class="err">Senaryo adı girin.</div>'; return; } const snap = JSON.parse(JSON.stringify(state)); snap.scenarios = {}; state.scenarios[n] = snap; persist(); view(); }
    else if (b && b.dataset.scload) { const snap = state.scenarios[b.dataset.scload]; if (snap) { const keep = state.scenarios; state = F.migrate(Object.assign({}, snap, { scenarios: keep })); writeForm(); recalc(); tab = 'isletme'; view(); } }
    else if (b && b.dataset.scdel) { delete state.scenarios[b.dataset.scdel]; persist(); view(); }
    else if (b && b.id === 'idbSave') { const n = $('idbName').value.trim(); if (!n) { $('warn').innerHTML = '<div class="err">Kayıt adı girin.</div>'; return; } C.store.put(n, state).then(refreshIdb, err => ($('warn').innerHTML = `<div class="err">Kaydedilemedi: ${esc(err && err.message)}</div>`)); }
    else if (b && b.dataset.idbload) { C.store.get(b.dataset.idbload).then(d => { if (!d) return; state = F.migrate(d); writeForm(); recalc(); tab = 'isletme'; view(); }, err => ($('warn').innerHTML = `<div class="err">Yüklenemedi: ${esc(err && err.message)}</div>`)); }
    else if (b && b.dataset.idbdel) { C.store.del(b.dataset.idbdel).then(refreshIdb); }
    else if (b && b.id === 'clrForbid') { state.forbid = []; recalc(); }
    else if (b && b.id === 'clrLocks') { state.locks = {}; recalc(); }
    else if (b && b.dataset.reject) { const id = b.dataset.reject; state.rejected = state.rejected.includes(id) ? state.rejected.filter(x => x !== id) : state.rejected.concat(id); recalc(); }
    else if (b && b.dataset.move) { moveMod = b.dataset.move; tab = 'harita'; view(); }
    else if (b && b.dataset.gadd !== undefined) { const a = $('gA').value, c = $('gB').value; if (a === c) return; const u = new Set([a, c]); state.groups = (state.groups || []).filter(g => { const hit = g.some(x => u.has(x)); if (hit) g.forEach(x => u.add(x)); return !hit; }).concat([[...u]]); recalc(); }
    else if (b && b.dataset.grm !== undefined) { state.groups.splice(+b.dataset.grm, 1); recalc(); }
    else if (c && moveMod) { state.placement[moveMod] = c.dataset.cell; moveMod = ''; recalc(); }
  });
  function bindMap() { /* olaylar $('view') üzerinde delege edilir */ }
  $('view').addEventListener('wheel', e => { const svg = e.target.closest('svg.map'); if (!svg) return; e.preventDefault(); const p = svgPt(svg, e); zoomMap(e.deltaY < 0 ? 0.8 : 1.25, p.x, p.y); }, { passive: false });
  let drag = null;
  $('view').addEventListener('pointerdown', e => { const svg = e.target.closest('svg.map'); if (!svg || moveMod) return; drag = { sx: e.clientX, sy: e.clientY, v: Object.assign({}, mapView), svg }; dragged = false; });
  window.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (Math.abs(dx) + Math.abs(dy) > 5) dragged = true; if (!dragged) return;
    const r = drag.svg.getBoundingClientRect(), v = drag.v;
    mapView = { w: v.w, h: v.h, x: Math.min(MAPS - v.w, Math.max(0, v.x - dx / r.width * v.w)), y: Math.min(MAPS - v.h, Math.max(0, v.y - dy / r.height * v.h)) };
    drag.svg.setAttribute('viewBox', `${mapView.x} ${mapView.y} ${mapView.w} ${mapView.h}`);
  });
  window.addEventListener('pointerup', () => { drag = null; });
  { // akış şeması: tekerlek yakınlaştırma, sürükleyerek kaydırma
    const V = $('view'); let drag = null; const setT = () => { const g = $('fg'); if (g) g.setAttribute('transform', `translate(${flowT.x} ${flowT.y}) scale(${flowT.k})`); };
    V.addEventListener('wheel', e => { const sv = e.target.closest('svg[aria-label="Üretim akış şeması"]'); if (!sv) return; e.preventDefault(); const r = sv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, k0 = flowT.k, k1 = Math.min(3, Math.max(0.3, k0 * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); flowT.auto = false; flowT.x = px - (px - flowT.x) * k1 / k0; flowT.y = py - (py - flowT.y) * k1 / k0; flowT.k = k1; setT(); }, { passive: false });
    V.addEventListener('mousedown', e => { const gn = e.target.closest('g.fn'); if (gn) { const r = gn.querySelector('rect'); nodeDrag = { snap: JSON.stringify(flowPos), id: gn.dataset.fn, ox: +r.getAttribute('x'), oy: +r.getAttribute('y'), sx: e.clientX, sy: e.clientY, moved: false }; return; }
      if (e.target.closest('svg[aria-label="Üretim akış şeması"]')) drag = { x: e.clientX - flowT.x, y: e.clientY - flowT.y, sx: e.clientX, sy: e.clientY, moved: false }; });
    window.addEventListener('mousemove', e => {
      if (nodeDrag) { if (!nodeDrag.moved && Math.abs(e.clientX - nodeDrag.sx) + Math.abs(e.clientY - nodeDrag.sy) < 4) return; nodeDrag.moved = true; flowMoved = true; flowT.auto = false; flowPos[nodeDrag.id] = { x: nodeDrag.ox + (e.clientX - nodeDrag.sx) / flowT.k, y: nodeDrag.oy + (e.clientY - nodeDrag.sy) / flowT.k };
        if (!nodeDrag.raf) nodeDrag.raf = requestAnimationFrame(() => { if (!nodeDrag) return; nodeDrag.raf = 0; const t = document.createElement('div'); t.innerHTML = flowSvg(lastSub); const ng = t.querySelector('#fg'), og = $('fg'); if (ng && og) og.innerHTML = ng.innerHTML; }); return; }
      if (!drag) return; if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 4 && !drag.moved) return; drag.moved = true; flowMoved = true; flowT.auto = false; flowT.x = e.clientX - drag.x; flowT.y = e.clientY - drag.y; setT(); });
    window.addEventListener('mouseup', () => { drag = null; if (nodeDrag && nodeDrag.moved) { flowHist.push(nodeDrag.snap); if (flowHist.length > 50) flowHist.shift(); flowFut = []; setTimeout(() => { flowMoved = false; }, 0); view(); try { localStorage.setItem('sf-flowpos', JSON.stringify(flowPos)); } catch (e) { /* kota */ } } nodeDrag = null; });
    V.addEventListener('dblclick', e => { const m = e.target.closest('svg.map'); if (m && !measuring && !picking) { const q = svgPt(m, e); zoomMap(0.5, q.x, q.y); } });
    V.addEventListener('dblclick', e => { if (e.target.closest('svg[aria-label="Üretim akış şeması"]')) { flowT.auto = true; view(); } });
  }
  document.addEventListener('fullscreenchange', () => { // tam ekranda kutuyu yeniden çizme (çıkar); yerinde sığdır
    flowT.auto = true; if (tab === 'harita') { view(); return; } if (!cur) return; if (!document.fullscreenElement) { view(); return; }
    const sv = document.querySelector('#flowbox svg'), gg = $('fg'); if (!sv || !gg) return; const bb = gg.getBBox(), k = Math.min(1, (innerWidth - 70) / (bb.width + 40), (innerHeight - 40) / (bb.height + 40));
    flowT = { x: 0, y: 0, k, auto: true }; sv.setAttribute('height', innerHeight - 20); gg.setAttribute('transform', `scale(${k})`); });
  $('langBar').onclick = e => { const b = e.target.closest('[data-lang]'); if (!b) return; lang = b.dataset.lang; localStorage.setItem('sf-lang', lang); recCache = {}; syncLang(); recalc(); };
  const syncSimple = () => { document.body.classList.toggle('simple', simple); $('btnSimple').textContent = simple ? '☰ Basit görünüm' : '☷ Ayrıntılı görünüm'; $('btnSimple').setAttribute('aria-pressed', String(!simple)); };
  $('btnSimple').onclick = () => { simple = !simple; localStorage.setItem('sf-simple', simple ? '1' : '0'); syncSimple(); }; syncSimple();
  const syncLang = () => document.querySelectorAll('#langBar [data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang)); syncLang();
  $('btnExport').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([F.exportState(state)], { type: 'application/json' })); a.download = 'Satisfactory_Planlayici_Plan.json'; a.click(); URL.revokeObjectURL(a.href); };
  $('fileImport').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { state = F.importState(await f.text()); writeForm(); recalc(); } catch (err) { $('warn').innerHTML = `<div class="err">Plan yüklenemedi: ${esc(err.message)}. Mevcut plan değişmedi.</div>`; } e.target.value = ''; };
  $('fileUnlock').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { state = F.applyUnlocks(state, JSON.parse(await f.text())); writeForm(); recalc(); } catch (err) { $('warn').innerHTML = `<div class="err">Açık şematik dosyası okunamadı: ${esc(err.message)}.</div>`; } e.target.value = ''; };
  let resetT = null; // iki tıklama: confirm() gömülü önizlemelerde sessizce engellenebildiği için sayfa içi onay
  $('btnReset').onclick = () => { const b = $('btnReset'); if (resetT) { clearTimeout(resetT); try { localStorage.clear(); } catch (e) { /* özel mod */ } location.reload(); return; } b.textContent = '⚠ Emin misin? Tekrar tıkla'; resetT = setTimeout(() => { resetT = null; b.textContent = '⟲ Sıfırla'; }, 5000); };
  window.__plannerExport = () => F.exportState(state);

  try { const s = F.load(localStorage); if (s) state = s; } catch (e) { /* bozuk kayıt: boş başla */ }
  writeForm(); recalc();
})();
