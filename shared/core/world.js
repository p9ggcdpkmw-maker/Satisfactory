// Harita: kaynak düğümleri, 1,024 km ızgara hücreleri, biyom adayları, uzaklık.
// Düğüm koordinatları oyun verisinden (gerçek); biyom adı wiki ızgara tablosundan (yaklaşık, hücre düzeyi).
(function (g) {
  const N = g.SFNodes || require('../data/nodes.js');
  const D = g.SFData || require('../data/gamedata.js'), WT = g.SFWater || require('../data/water.js'), WZ = g.SFWaterZ || require('../data/water-z.js'), LS = g.SFLandscape || require('../data/landscape.js');
  // Arka plan görseli oyunun tüm harita sınırını kaplar: 5000 px = x -324698,83..425301,83 cm, y -375000..375000 cm (150 cm/px; y güneye artar). Doğrulama: save'deki 50 madenci düğüm verisine <=1 cm, 667 toplanabilir nesne verideki konuma ortanca 47 cm; düğümlerin 0/460'ı, toplanabilirlerin 18/1764'ü su maskesinde (eski hizada 40 ve 270).
  // Wiki görselindeki basılı ızgara (X0 sol kenarı px 95, Y0 güney kenarı px 4550, hücre 684,3 px) bu çerçevede metreye çevrilir; hücre adları ve biyom tablosu bu ızgaraya göredir.
  const IMG_X0_CM = -324698.83, IMG_Y0_CM = -375000, CM_PX = 150;
  const CELL_M = 684.3 * CM_PX / 100, X0_M = (IMG_X0_CM + 95 * CM_PX) / 100, Y0_M = (IMG_Y0_CM + 4550 * CM_PX) / 100; // ızgara kökü: güney-batı köşe
  // wiki.gg "World#Biome list" ızgara aralıkları [x1,y1,x2,y2]. Belirsiz (çakışan) kayıtlar dahil edilmedi: Northern Forest, Desert Canyons.
  const BIOMES = [
    ['Abyss Cliffs', 5, 1, 5, 1], ['Blue Crater', 4, 0, 4, 1], ['Crater Lakes', 2, 3, 2, 3], ['Dune Desert', 5, 3, 6, 5],
    ['Eastern Dune Forest', 3, 1, 4, 1], ['Grass Fields', 2, 0, 2, 0], ['Jungle Spires', 1, 1, 1, 1], ['Lake Forest', 3, 3, 3, 3],
    ['Maze Canyons', 4, 3, 4, 3], ['Red Bamboo Fields', 2, 2, 3, 2], ['Red Jungle', 1, 2, 2, 2], ['Rocky Desert', 0, 3, 1, 4],
    ['Snaketree Forest', 2, 1, 2, 1], ['Southern Forest', 3, 0, 3, 1], ['Spire Coast', 3, 4, 5, 5], ['Swamp', 5, 2, 5, 2],
    ['Titan Forest', 3, 2, 5, 3], ['Western Beaches', 0, 1, 0, 2], ['Western Dune Forest', 1, 1, 2, 2]
  ];
  const MULT = { impure: 0.5, normal: 1, pure: 2 };
  const cellOf = (x, y) => { const gx = Math.floor((x / 100 - X0_M) / CELL_M), gy = Math.floor((Y0_M - y / 100) / CELL_M); return { gx, gy, label: 'X' + gx + 'Y' + gy }; };
  const centerOf = (gx, gy) => ({ x: ((gx + 0.5) * CELL_M + X0_M) * 100, y: (Y0_M - (gy + 0.5) * CELL_M) * 100 });
  const biomesOf = (gx, gy) => BIOMES.filter(b => gx >= b[1] && gx <= b[3] && gy >= b[2] && gy <= b[4]).map(b => b[0]);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / 100; // metre (yatay)
  const nodes = N.nodes.map(([res, purity, type, x, y, z], i) => ({ i, res, purity, type, x, y, z, cell: cellOf(x, y) }));
  // Save'in haritası: over = kayıtta türü ya da saflığı farklı düğümler { indeks: [eşya, saflık] } (save.js nodeSet), setting = oyunun saflık ayarı. Eski sürümün sakladığı özette over yoktur; o zaman ayar tek başına uygulanır (yalnız hepsi saf/normal/bozuk). Sıcak su kaynağının saflığı ayardan etkilenmez.
  const N0 = nodes.map(n => [n.res, n.purity]), FORCE = { NPS_AllPure: 'pure', NPS_AllNormal: 'normal', NPS_AllImpure: 'impure' };
  const minable = n => n.type === 'node' || n.type === 'frackingSatellite'; // kuyu merkezine (frackingCore) ve elle toplanan yatağa çıkarıcı kurulmaz
  let mapSig = null; const setNodes = (over, setting) => { const f = FORCE[setting] || null, o = over && Object.keys(over).length ? over : null; mapSig = o ? 'save' + [...JSON.stringify(o)].reduce((a, c) => (a * 31 + c.charCodeAt()) % 1e9, 7) : f; nodes.forEach((n, i) => { [n.res, n.purity] = o && o[i] || [N0[i][0], n.type === 'geyser' ? N0[i][1] : f || N0[i][1]]; }); nodeHay = hayOf(); };
  const changed = () => { const say = k => nodes.filter((n, i) => minable(n) && [n.res, n.purity][k] !== N0[i][k]).length; return { res: say(0), purity: say(1) }; }; // varsayılan haritadan farklı düğüm sayısı (çıkarıcı kurulabilenler)
  let blocked = new Set(); // kurulu çıkarıcıların düğümleri (save): plan başka düğüm önerir; nodes dizisi indeksi
  let claimed = new Set(); // ortak düğüm havuzu: üst öncelikli hesabın (güç/inşaat/ana hedef) aldığı düğümler; yalnız alt öncelikli (nükleer) hesap sırasında kurulur
  const setBlocked = a => { blocked = new Set(a || []); }, setClaimed = a => { claimed = new Set(a || []); }, isBlocked = i => blocked.has(i) || claimed.has(i);

  const COLL = (g.SFCollect || require('../data/collectibles.js')).items.map(([type, x, y, z]) => ({ type, x, y, z, cell: cellOf(x, y) }));

  // Su: görsel maskesinden en yakın göl/deniz bloğu (doluluk >= %50). estimated: renk eşiği; 9 m derinlik ve çıkarıcı sınırı doğrulanmadı.
  const M_PER_PX = CM_PX / 100 * 5000 / WT.imgPx, WCACHE = {};
  const WSET = []; WT.rows.forEach((r, by) => { for (let bx = 0; bx < r.length; bx++) if (+r[bx] >= 5) WSET.push([(bx + 0.5) * WT.block, (by + 0.5) * WT.block]); });
  function waterNear(x, y) { // {distM, nearest:{x,y}} ; x,y oyun koordinatı (cm)
    const px = (x - IMG_X0_CM) / CM_PX * WT.imgPx / 5000, py = (y - IMG_Y0_CM) / CM_PX * WT.imgPx / 5000;
    const k = Math.round(px / 8) + ',' + Math.round(py / 8); if (WCACHE[k]) return WCACHE[k];
    let b = Infinity, bp = null; WSET.forEach(p => { const d = Math.hypot(p[0] - px, p[1] - py); if (d < b) { b = d; bp = p; } });
    return (WCACHE[k] = { distM: Math.max(0, b - WT.block / 2) * M_PER_PX, nx: bp[0] * 5000 / WT.imgPx * CM_PX + IMG_X0_CM, ny: bp[1] * 5000 / WT.imgPx * CM_PX + IMG_Y0_CM, source: 'estimated' }); // nx, ny: en yakın su bloğunun merkezi (cm)
  }
  // Su yüzeyi yüksekliği: en yakın bilinen su noktasının z'si (water-z.js: düzlem/göl/yarı saydam/okyanus merkezleri). Kıyı çizgisi yok => estimated; nokta 1,5 km'den uzaksa null.
  function waterLevel(x, y) { let b = Infinity, bp = null; WZ.pts.forEach(p => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < b) { b = d; bp = p; } }); return bp && b <= 150000 ? { zM: bp[2] / 100, refM: b / 100, kind: bp[3] } : null; }
  // Arazi ızgarası (landscape.js): 15,9 m hücrelerin en düşük (LO) ve en yüksek (HI) zemin z'si (m); arazi olmayan hücre NaN. Kaya ve mağara modelleri yok.
  const LN = LS.sub, LC = LS.cell / LN, LK = Object.keys(LS.tiles).map(k => k.split(',').map(Number)), [LX, LY] = [0, 1].map(q => Math.min(...LK.map(k => k[q])) * LN), [LW, LH] = [0, 1].map(q => (Math.max(...LK.map(k => k[q])) + 1) * LN - [LX, LY][q]);
  const LO = new Float32Array(LW * LH).fill(NaN), HI = LO.slice(), known = c => LO[c] === LO[c];
  { const b = atob(LS.grid); let p = 0; Object.values(LS.tiles).forEach(([, hi, lo], t) => { const u = (hi - lo) / 255; for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) { const c = (LK[t][1] * LN - LY + j) * LW + LK[t][0] * LN - LX + i; LO[c] = lo + b.charCodeAt(p++) * u; HI[c] = lo + b.charCodeAt(p++) * u; } }); }
  const groundCell = (x, y) => { const i = Math.floor(x / LC) - LX, j = Math.floor(y / LC) - LY, c = j * LW + i; return i >= 0 && j >= 0 && i < LW && j < LH && known(c) ? c : -1; };
  // Zemin yüksekliği (m): hücrenin orta z'si; arazi yoksa (harita kenarı) en yakın kaynak düğümünün z'si (<= 3 km).
  function groundZ(x, y) { const c = groundCell(x, y); if (c >= 0) return (LO[c] + HI[c]) / 2; let b = Infinity, bz = null; nodes.forEach(n => { const d = Math.hypot(n.x - x, n.y - y); if (d < b) { b = d; bz = n.z; } }); return b <= 300000 ? bz / 100 : null; }
  // Dikdörtgen toplamları: hücre sayısı, z, z², hücre içi fark. Herhangi bir karenin ortalaması ve yayılması dört okumayla çıkar.
  const SW = LW + 1, SUM = [() => 1, z => z, z => z * z, (z, d) => d].map(f => { const t = new Float64Array(SW * (LH + 1)); for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const c = j * LW + i; t[(j + 1) * SW + i + 1] = t[j * SW + i + 1] + t[(j + 1) * SW + i] - t[j * SW + i] + (known(c) ? f((LO[c] + HI[c]) / 2, HI[c] - LO[c]) : 0); } return t; });
  // Arazi pürüzü: (x,y) merkezli sizeM karedeki yükseklik farkı (m). spreadM = karenin genel farkı (aynı yayılmadaki düz yamacın boyu: √12 x standart sapma; tek kayalık sonucu bozmaz), roughM = spreadM + hücre içi ortalama fark, slopePct = ortalama eğim. Arazi kapsamı < %80 ise null (okyanus/boşluk).
  function roughness(x, y, sizeM) {
    const h = sizeM * 50, cl = (v, n) => Math.min(n, Math.max(0, v)), i0 = Math.floor((x - h) / LC) - LX, i1 = Math.floor((x + h) / LC) - LX + 1, j0 = Math.floor((y - h) / LC) - LY, j1 = Math.floor((y + h) / LC) - LY + 1, total = (i1 - i0) * (j1 - j0), [a, b, c, d] = [cl(i0, LW), cl(i1, LW), cl(j0, LH), cl(j1, LH)];
    const [n, z, zz, r] = SUM.map(t => t[d * SW + b] - t[c * SW + b] - t[d * SW + a] + t[c * SW + a]); if (!total || n / total < 0.8) return null;
    const spreadM = Math.sqrt(12 * Math.max(0, zz / n - (z / n) ** 2)); return { roughM: spreadM + r / n, spreadM, slopePct: r / n / (LC / 100) * 100, known: n, total };
  }
  // Su maskesi bloklarının dünya konumu (cm) ve (x,y) merkezli karedeki su oranı (0..1).
  const WPT = WSET.map(p => [p[0] * 5000 / WT.imgPx * CM_PX + IMG_X0_CM, p[1] * 5000 / WT.imgPx * CM_PX + IMG_Y0_CM]), WBLK = WT.block * 5000 / WT.imgPx * CM_PX;
  const inSq = (px, py, x, y, h) => Math.abs(px - x) <= h && Math.abs(py - y) <= h;
  const waterShare = (x, y, sizeM) => { const h = sizeM * 50; let n = 0; WPT.forEach(p => { if (inSq(p[0], p[1], x, y, h)) n++; }); return Math.min(1, n * WBLK * WBLK / (4 * h * h)); };
  const nodesIn = (x, y, sizeM) => nodes.filter(n => inSq(n.x, n.y, x, y, sizeM * 50)).length;
  // Düz yer arama: merkez çevresinde (radiusM) sizeM kare için en düşük puanlı nokta. Puan (m) = pürüz + 3 x km uzaklık + 2 x alandaki düğüm + 100 x su oranı; fabrika su kullanıyorsa (o.water) + 10 x suya km + 10 (pompa) ya da 60 (>55 m yükseklik). Arazi verisi yoksa null.
  // shortcut: ağırlıklar (3, 2, 100, 10, 60) varsayım, oyunda ayarlanmadı.
  const FCACHE = {};
  function flatSpot(cx, cy, o) {
    o = o || {}; const R = (o.radiusM || 3000) * 100, step = (o.stepM || 127) * 100, size = o.sizeM || 800, key = [cx, cy, R, step, size, o.water ? 1 : 0].map(Math.round).join(); if (key in FCACHE) return FCACHE[key]; let best = null;
    for (let dx = -R; dx <= R; dx += step) for (let dy = -R; dy <= R; dy += step) { const d = Math.hypot(dx, dy); if (d > R) continue; const x = cx + dx, y = cy + dy, q = roughness(x, y, size); if (!q) continue; let sc = q.roughM + 3 * d / 100000; if (best && sc >= best.score) continue; const nIn = nodesIn(x, y, size), w = waterShare(x, y, size); sc += 2 * nIn + 100 * w; if (o.water && (!best || sc < best.score)) { const l = waterLift(x, y, {}); sc += 10 * l.distM / 1000 + (l.verdict === 'yuksek' ? 60 : l.verdict === 'pompa' ? 10 : 0); } if (!best || sc < best.score) best = { x, y, score: sc, roughM: q.roughM, spreadM: q.spreadM, moveM: d / 100, sizeM: size, nodesIn: nIn, water: w, source: 'estimated' }; }
    return (FCACHE[key] = best);
  }
  // Su hattı sırtı: (x,y)'den en yakın suya düz çizgide, hücre hücre, zeminin en yüksek noktası (m); arazi olmayan adım atlanır. Boru bu tepeyi aşar.
  // shortcut: düz çizgi; tepenin çevresinden dolaşan daha alçak yol aranmaz.
  function ridgeZ(x, y, nx, ny) { const d = Math.hypot(nx - x, ny - y), n = Math.max(1, Math.ceil(d / LC)); let m = -Infinity, k = 0; for (let i = 0; i <= n; i++) { const c = groundCell(x + (nx - x) * i / n, y + (ny - y) * i / n); if (c >= 0) { k++; if (HI[c] > m) m = HI[c]; } } return { maxZM: k ? m : null, known: k, steps: n + 1 }; }
  // Hat uzunluğu (m): düz çizgide, aradaki tepelerin üstünden geçen en kısa hat (zemin profilinin üst örtüsü); çukurun üstünden düz geçer. Kaya, mağara ve dolaşma sayılmaz. Uçlardan birinin zemini bilinmiyorsa yatay uzaklık. Durum: estimated.
  function lineM(a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / LC)), za = groundZ(a.x, a.y), zb = groundZ(b.x, b.y), H = []; if (za == null || zb == null) return d / 100;
    for (let i = 0; i <= n; i++) { const c = i && i < n ? groundCell(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n) : -1, z = !i ? za : i === n ? zb : c >= 0 ? HI[c] : null, x = d / 100 * i / n; if (z == null) continue;
      while (H.length > 1) { const [p, q] = H.slice(-2); if ((q[0] - p[0]) * (z - p[1]) < (q[1] - p[1]) * (x - p[0])) break; H.pop(); } H.push([x, z]); }
    return H.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - H[i][0], q[1] - H[i][1]), 0);
  }
  // Düz çizgide borunun tırmandığı yükseklik (m): yol üstündeki en yüksek zemin - başlangıç zemini; arazi bilinmiyorsa null. Durum: estimated.
  function climb(a, b) { const z = groundZ(a.x, a.y), t = groundZ(b.x, b.y), r = ridgeZ(a.x, a.y, b.x, b.y).maxZM; return z == null || t == null ? null : Math.max(t, r == null ? t : r) - z; }
  // Su lojistiği (kullanıcı kuralı): birincil ölçüt YÜKSEKLİK FARKI (zemin - su), ikincil yatay uzaklık. <=10 m düz boru; 10-55 m Mk.2 pompa (N = ceil(akış/600 m³/dk), Pump Mk.2 yük 55 m); >55 m paketleme ya da fabrikayı suya yaklaştır. Durum: estimated.
  function waterLift(x, y, o) {
    o = o || {}; const w = waterNear(x, y), lv = waterLevel(w.nx, w.ny), gz = groundZ(x, y);
    if (!lv || gz == null) return { ok: false, distM: w.distM, source: 'estimated', verdict: 'bilinmiyor', note: lv ? 'zemin yüksekliği yok' : 'yakın su yüksekliği yok' };
    const rg = ridgeZ(x, y, w.nx, w.ny), top = rg.maxZM != null ? Math.max(gz, rg.maxZM) : gz, dz = top - lv.zM, v = dz <= 10 ? 'duz' : dz <= 55 ? 'pompa' : 'yuksek';
    return { ok: true, distM: w.distM, groundZM: gz, ridgeZM: rg.maxZM, ridgeKnown: rg.known + '/' + rg.steps, waterZM: lv.zM, dzM: dz, verdict: v, pumps: v === 'pompa' ? Math.max(1, Math.ceil((o.perMin || 0) / 600 - 1e-9)) : 0, refM: lv.refM, refKind: lv.kind, source: 'estimated' };
  }
  // Kaynak için bölge (hücre) listesi: düğüm sayısı, saflık dağılımı, %100 saatte Mk.3 kapasitesi (/dk, katı için).
  function sites(res, opts) {
    opts = opts || {};
    const rate = res === 'Desc_Water_C' ? 120 : (D.machines.Build_MinerMk3_C.ex.perMin);
    const by = {};
    nodes.filter(n => !blocked.has(n.i) && n.res === res && (opts.types ? opts.types.includes(n.type) : minable(n))).forEach(n => {
      const k = n.cell.label; const s = by[k] || (by[k] = { cell: n.cell, label: k, count: 0, purity: { impure: 0, normal: 0, pure: 0 }, mult: 0, x: 0, y: 0 });
      s.count++; s.purity[n.purity]++; s.mult += MULT[n.purity]; s.x += n.x; s.y += n.y;
    });
    return Object.values(by).map(s => ({ ...s, x: s.x / s.count, y: s.y / s.count, biomes: biomesOf(s.cell.gx, s.cell.gy), capacityPerMin: s.mult * rate * (opts.clock || 1) })).sort((a, b) => b.capacityPerMin - a.capacityPerMin);
  }
  const worldMax = (res, clock) => nodes.filter(n => n.res === res && n.type === 'node').reduce((s, n) => s + MULT[n.purity], 0) * D.machines.Build_MinerMk3_C.ex.perMin * (clock || 2.5);
  // Arka plan görseli (wiki.gg Biome Map, 5000 px): ızgara çizgilerinden ölçüldü. X0 sol kenarı px 95; Y0 güney kenarı py 4550; hücre 684,3 px = 1,024 km.
  const MAPIMG = { src: '../assets/harita-biyom.jpg', size: 5000, leftPx: (-324600 - IMG_X0_CM) / CM_PX, southPx: 5000, cellPx: 684.3 }; // leftPx: sınırın -324600'e göre sol kenar payı; southPx: görselin alt kenarı y=+375000
  // Arama: boşlukla ayrılmış her sözcük eşleşmeli (kaynak adı, saflık, tür, hücre X3Y1, biyom). Dönüş: düğüm ve toplanabilir dizinleri.
  const CNAME = { sloop: 'somersloop', mercer: 'mercer sphere', slug_blue: 'power slug mavi blue', slug_yellow: 'power slug sarı yellow', slug_purple: 'power slug mor purple', harddrive: 'hard drive' };
  const hay = (name, purity, type, cell) => [name, purity, type, cell.label, ...biomesOf(cell.gx, cell.gy)].join(' ').toLowerCase().split(/[\s()]+/); // sözcük başı eşleşir: "pure", "impure"i bulmaz
  const hayOf = () => nodes.map(n => hay((D.items[n.res] || { n: n.res }).n, n.purity, n.type, n.cell)); let nodeHay = hayOf();
  const collHay = COLL.map(c => hay(CNAME[c.type] || c.type, '', 'toplanabilir', c.cell));
  function search(q) {
    const toks = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return { nodes: [], coll: [], active: false };
    const ok = h => toks.every(t => h.some(w => w.startsWith(t)));
    return { nodes: nodes.map((n, i) => i).filter(i => ok(nodeHay[i])), coll: COLL.map((c, i) => i).filter(i => ok(collHay[i])), active: true };
  }
  // Mesafe: yatay (metre), yükseklik farkı ve 8 m'lik temel sayısı (1,024 km = 128 temel). a,b: {x,y,z?} cm.
  function measure(a, b) {
    const h = dist(a, b), dz = a.z != null && b.z != null ? (b.z - a.z) / 100 : null;
    return { horizontalM: h, dzM: dz, straightM: dz == null ? null : Math.hypot(h, dz), foundations: h / 8 };
  }
  // Kıtlık tablosu: kaynak başına düğüm sayısı ve toplam kapasite (/dk, Mk.3 %250; petrol 120, azot 60 taban hız); ağırlık = demir kapasitesi / kaynak kapasitesi.
  // Su bol sayılır: ağırlık 0,05 (planlayıcı varsayılanı). Bu, haritadaki üst sınırdır; oyuncunun kurduğu kapasite değildir.
  const WATER_W = 0.05, BASE_RATE = { Desc_LiquidOil_C: 120, Desc_NitrogenGas_C: 60 };
  // region: {x, y (cm), km}. Verilirse yalnız o daireye (yatay mesafe) düşen düğümler sayılır; bölgede olmayan kaynak 'missing' ve ağırlığı MISSING_W olur
  // (planlayıcı yine kullanabilir ama çok pahalı sayar). Normalleme: bölgedeki demir kapasitesi, yoksa haritadaki.
  const MISSING_W = 1000;
  function scarcity(region) {
    const mk = res => ({ res, count: 0, pure: 0, normal: 0, impure: 0, cap: 0 }), all = {}, t = {};
    nodes.forEach((n, i) => { if (!minable(n)) return; const r0 = N0[i][0]; all[r0] || (all[r0] = mk(r0)); /* varsayılan haritadaki bütün kaynaklar: save'in haritasında hiç düğümü kalmayan da listede, ağırlığı MISSING_W */
      if (region && dist(n, region) > region.km * 1000) return;
      const o = t[n.res] || (t[n.res] = mk(n.res)); o.count++; o[n.purity]++; o.cap += MULT[n.purity] * (BASE_RATE[n.res] || 240) * 2.5; });
    const gIron = Object.values(nodes.filter(n => n.res === 'Desc_OreIron_C' && n.type !== 'geyser')).reduce((s, n) => s + MULT[n.purity] * 240 * 2.5, 0);
    const iron = (t.Desc_OreIron_C && t.Desc_OreIron_C.cap) || gIron;
    return Object.keys(all).map(r => { const o = t[r] || mk(r), miss = !o.cap, mw = miss ? MISSING_W : iron / o.cap;
      return Object.assign(o, { missing: miss, weight: r === 'Desc_Water_C' ? WATER_W : mw, mapWeight: mw }); }).sort((a, b) => b.cap - a.cap);
  }
  const resourceWeights = region => Object.fromEntries(scarcity(region).map(o => [o.res, o.weight]));
  const blockKey = () => [mapSig, blocked.size, claimed.size, [...blocked].reduce((a, i) => (a * 31 + i) % 1e9, 7), [...claimed].reduce((a, i) => (a * 31 + i) % 1e9, 7)].join();
  const api = { minable, setNodes, changed, blockKey, roughness, flatSpot, waterShare, nodesIn, setBlocked, setClaimed, isBlocked, waterNear, waterLevel, groundZ, lineM, climb, waterLift, scarcity, resourceWeights, search, measure, collectibles: COLL, MAPIMG, CELL_M, X0_M, Y0_M, BIOMES, cellOf, centerOf, biomesOf, dist, nodes, sites, worldMax, MULT, bounds: { xMin: -324600, xMax: 425300, yMin: -375000, yMax: 375000 } };
  g.SFCore = g.SFCore || {}; g.SFCore.world = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
