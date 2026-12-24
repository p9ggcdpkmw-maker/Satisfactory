#!/usr/bin/env python3
"""En az binalı oyun sonu planını arar; sonuç tools/hazir-plan.cjs ile shared/data/hazir-plan.js dosyasına gömülür.

  pip install highspy numpy
  python3 tools/en-iyi-plan.py <çıktı> <dakika> [önceki çıktı.pkl ...]     (gömülü plandan başlar; 30 dakika yeterli: çekirdek başına 10 dakikalık tavlamalar)
  NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <çıktı>.json <güç artırıcı adedi>

Amaç: bina sayısı (Quantum Encoder, Particle Accelerator ve Converter motorun WEIGHT katsayısıyla) + üretim hattı başına 2. Alternatif tarif, güç ve ham madde yalnız eşitlik bozar.
Yöntem: benzetimli tavlama (tarif kümesi, Somersloop dağılımı, hat başına makine sınırı, yakıt). Her denemede akış LP ile bulunur, maliyet yukarı yuvarlanmış gerçek makine
sayısıyla hesaplanır; bulunanlar HiGHS tam sayı modeliyle cilalanır. Güç artırıcı (Alien Power Augmenter) adedi de aranır.
Kurulum sırasındaki güce burada bakılmaz: Rocket Fuel'den (Tier 8) önce 13 kömür santrali yetmeyen aday, gömüldükten sonra tests/core-lines.test.js'ye takılır; o zaman .pkl'deki sıradaki aday alınır.
Sonuç bulunan en iyidir, kanıtlanmış en iyi değildir (alt sınır gevşek). Nükleer kullanıcı kararıyla, jeotermal ve yakıtlı artırıcı daha pahalı çıktığı için yoktur.
"""
import json, math, os, pickle, random, re, subprocess, sys, time
from multiprocessing import Pool
import numpy as np, highspy as H

INF, ROOT = H.kHighsInf, os.path.dirname(os.path.abspath(__file__))
M = json.loads(subprocess.run(['node', os.path.join(ROOT, 'en-iyi-plan-model.cjs')], capture_output=True, text=True, check=True).stdout)
SLOOPS, LINE, ALT, MW, RAWQ, RESERVE, COAL, GEN, TOP = 104, 2.0, 0.05, 0.0002, 0.001, 1.2, 13, 1.01, 2.5  # COAL: kömür santrali (sabit, hepsi TOP hızında); TOP: en yüksek hız (%250); GEN: Fuel-Powered Generator katsayısı
EXTRA_MW = 505.0   # LP dışındaki tüketim: Pressurizer, uydu Sink'leri, gerçek düğüm hızları, varsa tren (sayfanın hesapladığı değere göre)
WASTE = 0.002      # Sink'e giden 1 eşya/dk: bina sayısı eşitse az atan plan kazanır (yüzlerce eşya bile 1 binadan ucuz)
MW_COST = 0.0026   # 1 MW'ın santral + yakıt hattı karşılığı (bina); yalnız LP yönlendirmesi ve makine hızı seçimi için
# Seçilen düğümlerin %100 hızda ortalama verimi (/dk; saflık karışımı) ve çıkarıcı katsayısı
NODE = dict(Desc_OreIron_C=366, Desc_OreCopper_C=314, Desc_Stone_C=328, Desc_Coal_C=322, Desc_OreGold_C=353, Desc_RawQuartz_C=360, Desc_Sulfur_C=360, Desc_OreBauxite_C=360, Desc_SAM_C=320, Desc_LiquidOil_C=168, Desc_Water_C=120, Desc_NitrogenGas_C=103)
MINER = dict(Desc_LiquidOil_C=1.01, Desc_Water_C=1.0, Desc_NitrogenGas_C=1.0)  # ötekiler Miner Mk.3: 1,07
RAWS = [e for e in M['raws'] if e['item'] in NODE]
for e in RAWS: e['rate'] = NODE[e['item']]; e['w'] = MINER.get(e['item'], 1.07)
WANT = {}
for t in M['targets']: WANT[t['item']] = WANT.get(t['item'], 0) + t['rate']
WANT['Desc_Coal_C'] = WANT.get('Desc_Coal_C', 0) + 15 * TOP * COAL; WANT['Desc_Water_C'] = WANT.get('Desc_Water_C', 0) + 45 * TOP * COAL
CC = [(f['fuel'], f['rate'] * TOP) for f in M['coal'] if f['fuel'] == 'Desc_CompactedCoal_C']  # Rocket Fuel'in yan ürününü yakan kömür santrali: o kadar az Coal çıkar
SOLID = {i: v['f'] == 'Solid' and v['s'] > 0 for i, v in M['items'].items()}  # Sink'e gidebilen eşya; öteki (sıvı, gaz, puansız) fazla kalamaz
belt = lambda i: 1200.0 if M['items'][i]['f'] == 'Solid' else 570.0  # sıvı: shared/core/machine.js port (Mk.2 borunun %95'i)


def useful():
    """Ham maddeden üretilebilen ve bir hedefe ya da yakıta varan tarifler."""
    ok, R = set(NODE), M['recipes']
    while True:
        new = {i for r in R if all(i in ok for i, _ in r['i']) for i, _ in r['o']} - ok
        if not new: break
        ok |= new
    R = [r for r in R if all(i in ok for i, _ in r['i'])]; need = set(WANT) | {f['fuel'] for f in M['fuels']}
    while True:
        new = {i for r in R if any(o in need for o, _ in r['o']) for i, _ in r['i']} - need
        if not new: return [r for r in R if any(o in need for o, _ in r['o'])]
        need |= new


REC = useful(); RID = {r['id']: r for r in REC}; PROD = {}
for r in REC:
    for i, _ in r['o']: PROD.setdefault(i, []).append(r['id'])
PROD_ALL = lambda i: [RID[r] for r in PROD.get(i, [])]
LOOP = {o: [r['id'] for r in PROD_ALL(o) if any(i == p for i, _ in r['i'])] for o, p in (('Desc_Rubber_C', 'Desc_Plastic_C'), ('Desc_Plastic_C', 'Desc_Rubber_C'))}; SEED = 'Recipe_ResidualRubber_C'  # Recycled Rubber ile Recycled Plastic birbirini besler; tohumu atık Polymer Resin'den bir Residual Rubber makinesi verir (motorun kuralı)
boost = lambda r, k: 1 + (k / r['slots'] if k else 0)
def cap(r, k):  # makine başına en yüksek hız: %250 ya da bant/boru sınırı
    f = boost(r, k); return min([TOP] + [belt(i) / a for i, a in r['i']] + [belt(i) / (a * f) for i, a in r['o']])
grid = lambda N: 1 + 0.1 * N
budget = lambda N: SLOOPS - (10 * N + 1 if N else 0)
conf = lambda v: {(nm[1], nm[2]) for nm, x in v.items() if nm[0] == 'n' and nm[1] in RID and x > 0.5}
recs = lambda v: frozenset(r for r, _ in conf(v))


class Mod:
    """Tam sayı modeli (makine sayısı tam, güç eğrisi teğetlerle alttan). allow: izinli (tarif, yuva) çiftleri; fix: makine sayısı aralığı."""
    def __init__(s, N, allow, fix):
        s.N, s.col, s.nm, s.rows, s.g, s.raw, s.gen = N, [], [], [], [], [], []; bal = {i: [] for i in M['items']}; pw, sl = [], []
        def var(lb, ub, cost, integer, name): s.col.append([lb, ub, cost, integer]); s.nm.append(name); return len(s.col) - 1
        def power(x, n, p, base, e, rate, top):  # p >= base * n * (x / n / rate) ** e
            for a in ([.25, .35, .45, .55, .65, .8, .95, 1.1, 1.3, 1.5, 1.75, 2, 2.25, 2.5] if base >= 200 else [.25, .6, 1, 1.5, 2, 2.5]):
                if a <= top * 1.0001 or a <= .25: s.rows.append((-INF, 0, [(x, base * e * a ** (e - 1) / rate), (n, -base * (e - 1) * a ** e), (p, -1)]))
        for r in REC:
            ks = [k for k in range(r['slots'] + 1) if (r['id'], k) in allow]
            if not ks: continue
            y = var(0, 1, LINE + (ALT if r['alt'] else 0), True, ('y', r['id'])); ns, xs, zs = [], [], []
            for k in ks:
                f, c = boost(r, k), cap(r, k); base = r['mw'] * f ** r['sexp']; top = min(80, budget(N) // k) if k else 80
                n = var(0, top, r['w'], True, ('n', r['id'], k)); x = var(0, 300, 0, False, ('x', r['id'], k)); p = var(0, INF, MW, False, ('p', r['id'], k))
                s.rows += [(-INF, 0, [(x, 1), (n, -c)]), (-INF, 0, [(n, 1), (y, -top)])]; power(x, n, p, base, r['exp'], 1, c)
                if k: sl.append((n, k)); z = var(0, 1, 0, True, ('z', r['id'], k)); s.rows.append((-INF, 0, [(n, 1), (z, -top)])); zs.append((z, 1))
                ns.append((n, -1)); xs.append((x, 1)); pw.append((p, -RESERVE * r['peak'] / r['mw'])); s.g.append((r, k, n, x, p))
                for i, a in r['i']: bal[i].append((x, -a))
                for i, a in r['o']: bal[i].append((x, a * f))
            s.rows += [(-INF, 0, xs + [(y, -300)]), (-INF, 0, [(y, 1)] + ns)]
            if len(zs) > 1: s.rows.append((-INF, 0, zs + [(y, -1)]))  # tarif başına tek yuva düzeni (kartta tek seçim); kalanı Somersloop'suz olabilir
        for e in RAWS:
            i, q = e['item'], e['rate']; y = var(0, 1, LINE, True, ('y', i)); n = var(0, INF, e['w'], True, ('n', i, 0)); x = var(0, 1e5, 0 if i == 'Desc_Water_C' else RAWQ, False, ('x', i, 0)); p = var(0, INF, MW, False, ('p', i, 0))
            s.rows += [(-INF, 0, [(x, 1 / q), (n, -TOP)]), (-INF, 0, [(x, 1), (y, -1e5)])]; power(x, n, p, e['mw'], e['exp'], q, TOP); bal[i].append((x, 1)); pw.append((p, -RESERVE)); s.raw.append((e, n, x, p))
        s.fg = var(0, INF, GEN, True, ('fg',))
        for f in M['fuels']: x = var(0, INF, 0, False, ('gen', f['fuel'])); s.gen.append((f, x)); pw.append((x, f['mw'] * grid(N))); bal[f['fuel']].append((x, -f['rate']))
        for i, q in CC:
            if bal.get(i): n = var(0, COAL, 0, True, ('cc', i)); bal[i].append((n, -q)); bal['Desc_Coal_C'].append((n, 15 * TOP))
        ys = {nm[1]: j for j, nm in enumerate(s.nm) if nm[0] == 'y'}; a, b = ([ys[r] for r in LOOP[o] if r in ys] for o in LOOP); sd = [j for j, nm in enumerate(s.nm) if nm[0] == 'n' and nm[1] == SEED]
        for p in a:
            for q in b: s.rows.append((-1, INF, [(j, 1) for j in sd] + [(p, -1), (q, -1)]))
        s.rows.append((0, 0, [(x, 1) for _, x in s.gen] + [(s.fg, -TOP)])); s.sk = var(0, INF, 1.0, True, ('sink',)); so = []  # santral, yük az olsa da tam yakar
        for i, cs in bal.items():
            if not cs:
                if WANT.get(i): raise ValueError('üretilemez ' + i)
                continue
            if SOLID[i]: z = var(0, INF, WASTE, False, ('sur', i)); so.append((z, 1)); cs = cs + [(z, -1)]
            s.rows.append((WANT.get(i, 0), WANT.get(i, 0), cs))
        s.rows.append((-INF, 0, so + [(s.sk, -1200)])); pw.append((s.sk, -30 * RESERVE)); s.rows.append((RESERVE * EXTRA_MW - (75 * TOP * COAL + 500 * N) * grid(N), INF, pw))
        if sl: s.rows.append((-INF, budget(N), sl))
        for j, nm in enumerate(s.nm):
            if nm in fix: s.col[j][:2] = fix[nm]

    def solve(s, t, start, seed):
        n = len(s.col); L = H.HighsLp(); L.num_col_, L.num_row_ = n, len(s.rows); C = list(zip(*s.col)); L.col_lower_, L.col_upper_, L.col_cost_ = (np.array(z, float) for z in C[:3])
        L.row_lower_ = np.array([r[0] for r in s.rows], float); L.row_upper_ = np.array([r[1] for r in s.rows], float); st, ix, va = [0], [], []
        for *_, cs in s.rows:
            d = {}
            for j, v in cs: d[j] = d.get(j, 0) + v
            ix += d.keys(); va += d.values(); st.append(len(ix))
        A = L.a_matrix_; A.format_, A.start_, A.index_, A.value_ = H.MatrixFormat.kRowwise, np.array(st), np.array(ix), np.array(va, float)
        L.integrality_ = [H.HighsVarType.kInteger if i else H.HighsVarType.kContinuous for i in C[3]]
        h = H.Highs(); js = [j for j in range(n) if s.col[j][3]]
        for o, v in dict(output_flag=False, time_limit=float(t), mip_rel_gap=0.0003, threads=1, random_seed=seed).items(): h.setOptionValue(o, v)
        h.passModel(L); val = lambda nm: (1.0 if start.get(('n', nm[1], nm[2]), 0) > 0.5 else 0.0) if nm[0] == 'z' else round(start.get(nm, 0.0)) + (1.0 if nm == ('fg',) else 0.0)
        h.setSolution(len(js), np.array(js, dtype=np.int32), np.array([val(s.nm[j]) for j in js], float)); h.run(); inf = h.getInfo()
        if inf.primal_solution_status != 2: return 1e9, None
        v = h.getSolution().col_value; return inf.objective_function_value + s.N, {nm: v[j] for j, nm in enumerate(s.nm) if abs(v[j]) > 1e-12}


def polish(kind, N, v, seed, size, t):
    """E: aynı düzen, yalnız sayılar; K: aynı tarifler, bütün Somersloop düzenleri; N: rastgele bir komşuluğun tarifleri de serbest."""
    rnd = random.Random(seed); cf = conf(v); used = {r for r, _ in cf}; free = set()
    if kind == 'K': free = set(used)
    if kind == 'N':
        items = [i for r in sorted(used) for i, _ in RID[r]['o']]; q = [rnd.choice(items)]; F = set(q)
        while len(F) < size:
            if not q: q = [rnd.choice(items)]; F.add(q[0])
            i = q.pop(rnd.randrange(len(q))); nb = [j for r in PROD.get(i, []) if r in used or rnd.random() < 0.35 for j, _ in RID[r]['i'] + RID[r]['o']] + [j for r in sorted(used) if any(z == i for z, _ in RID[r]['i']) for j, _ in RID[r]['o']]
            rnd.shuffle(nb); add = [j for j in dict.fromkeys(nb[:4]) if j not in F]; F.update(add); q += add
        free = {r for i in F for r in PROD.get(i, [])}
    allow = {(r, k) for r in free for k in range(5)} | cf | ({(r, 0) for r in used} if kind == 'N' else set()); fix = {}
    for r, k in allow:
        if r not in free: n = round(v.get(('n', r, k), 0)); fix[('n', r, k)] = (n, n + 1) if kind == 'E' else (max(0, int(n * 0.6) - 1), int(n * 1.4) + 2)
    if SEED not in used: allow |= {(SEED, 0)}; fix[('n', SEED, 0)] = (0, 2)
    try: return Mod(N, allow, fix).solve(t, v, seed)
    except ValueError: return 1e9, None


class Anneal:
    """Durum: (eşya -> ana tarif, tarif -> yuva sayısı, ek tarifler, yakıt, tarif -> (en çok makine, kalanı Somersloop'suz aynı tarif mi))."""
    def __init__(s, N, seed):
        s.N, s.rnd, s.pen, s.on, s.G0 = N, random.Random(seed), 1.0, {}, None; s.items = list(M['items']); s.ii = {i: q for q, i in enumerate(s.items)}; s.mI = m = len(s.items); s.cols, s.cid, C = [], {}, []
        for r in REC:
            for k in range(r['slots'] + 1):
                f = boost(r, k); s.cid[(r['id'], k)] = len(s.cols); s.cols.append((r, k)); C.append((cap(r, k), r['w'], LINE + (ALT if r['alt'] else 0), r['mw'] * f ** r['sexp'], r['exp'], r['peak'] / r['mw'], f, k))
        s.cm, s.W, s.F, s.mwb, s.E, s.pk, s.f, s.K = C = np.array(C).T; s.J, s.R, s.G = J, R, G = len(s.cols), len(RAWS), len(M['fuels']); s.n = n = J + R + G + 2 * m + 1  # son sütun: Compacted Coal yakan kömür santrali
        s.rr, s.rW, s.rmw, s.rE = (np.array([e[k] for e in RAWS], float) for k in ('rate', 'w', 'mw', 'exp')); s.rq = np.array([0 if e['item'] == 'Desc_Water_C' else RAWQ for e in RAWS]); s.solid = np.array([SOLID[i] for i in s.items]); want = np.array([WANT.get(i, 0.0) for i in s.items])
        cost = np.concatenate([s.W / s.cm + MW_COST * RESERVE * s.pk * s.mwb * s.cm ** (s.E - 1) + 0.3 * s.F / s.cm, s.rW / (s.rr * TOP) + s.rq + MW_COST * RESERVE * s.rmw * TOP ** (s.rE - 1) / s.rr, np.full(G, GEN / TOP), np.where(s.solid, 1 / 1200 + WASTE, 3.0), np.full(m, 60.0), [0.0]])
        st, ix, va = [0], [], []; col = lambda d: (ix.extend(d.keys()), va.extend(d.values()), st.append(len(ix)))
        for r, k in s.cols:
            d = {}
            for i, a in r['i']: d[s.ii[i]] = d.get(s.ii[i], 0) - a
            for i, a in r['o']: d[s.ii[i]] = d.get(s.ii[i], 0) + a * boost(r, k)
            col(d)
        for e in RAWS: col({s.ii[e['item']]: 1})
        for f in M['fuels']: col({s.ii[f['fuel']]: -f['rate'], m: 1})
        for sg in (-1, 1):
            for q in range(m): col({q: sg})
        col({s.ii[i]: v for f, q in CC if f in s.ii for i, v in ((f, -q), ('Desc_Coal_C', 15 * TOP))})
        L = H.HighsLp(); L.num_col_, L.num_row_, L.col_cost_, L.col_lower_ = n, m + 1, cost, np.zeros(n); L.col_upper_ = np.concatenate([np.zeros(J), np.full(R, INF), np.zeros(G), np.full(2 * m, INF), [float(COAL)]]); L.row_lower_ = L.row_upper_ = np.append(want, 0.0)
        A = L.a_matrix_; A.format_, A.start_, A.index_, A.value_ = H.MatrixFormat.kColwise, np.array(st), np.array(ix), np.array(va, float); s.h = h = H.Highs()
        for o, v in dict(output_flag=False, threads=1, presolve='off', solver='simplex').items(): h.setOptionValue(o, v)
        h.passModel(L); raw = {s.ii[e['item']] for e in RAWS}; s.raw = raw; s.pr = {s.ii[i]: rs for i, rs in PROD.items()}; s.pit = [q for q in s.pr if q not in raw]
        for j in [*range(J), *range(J + R, J + R + G)]: h.changeColBounds(j, 0.0, INF)  # bütün tarifler açıkken gölge fiyatlar: tarif seçme olasılıkları
        s.setG(140.0); h.run(); y = np.abs(np.array(h.getSolution().row_dual)); d = np.array(h.getSolution().col_dual); s.w = {}
        for q in s.pit: s.w[q] = [math.exp(-min(30, max(0, d[s.cid[(r, 0)]]) / max(sum(max(1e-3, y[s.ii[i]]) * a for i, a in RID[r]['o']), 1e-6) / 0.15)) for r in s.pr[q]]
        for j in [*range(J), *range(J + R, J + R + G)]: h.changeColBounds(j, 0.0, 0.0)

    def setG(s, G): s.h.changeRowBounds(s.mI, G, G); s.G0 = G
    def pick(s, q): o = s.w[q]; t = sum(o); return s.rnd.choices(s.pr[q], [x + 0.02 * t for x in o])[0]

    def cost(s, st):
        """Bir durumun gerçek maliyeti: akış LP ile, makineler yukarı yuvarlanır, santral güce göre sayılır."""
        prim, kof, ext, fu, lim = st; J, R, G, m = s.J, s.R, s.G, s.mI; on = {J + R + fu: INF}
        for r in set(prim.values()) | ext:
            j = s.cid[(r, kof.get(r, 0))]; on[j] = INF
            if r in lim:
                on[j] = lim[r][0] * s.cm[j]
                if lim[r][1] and kof.get(r, 0): on[s.cid[(r, 0)]] = INF
        act = set(prim.values()) | ext; js = s.cid[(SEED, 0)]; on = {j: (0.0, b) for j, b in on.items()}
        if all(act & set(l) for l in LOOP.values()): on[js] = (TOP, max(TOP, on.get(js, (0, 0))[1]))
        for j in s.on:
            if j not in on: s.h.changeColBounds(j, 0.0, 0.0)
        for j, b in on.items():
            if s.on.get(j) != b: s.h.changeColBounds(j, *b)
        s.on = on; s.h.run()
        if s.h.getModelStatus() != H.HighsModelStatus.kOptimal: s.h.clearSolver(); s.h.run()
        v = np.array(s.h.getSolution().col_value); u = np.nonzero(v[:J] > 1e-6)[0]; x = v[u]; n = np.maximum(1, np.ceil(x / s.cm[u] - 1e-6)); W, mb, E, pk = s.W[u], s.mwb[u], s.E[u], s.pk[u]
        p = n * mb * (x / n) ** E; slow = (s.K[u] == 0) & (mb >= 200)
        for _ in range(3):  # çok güç çeken makineyi yavaşlatıp bir makine eklemek santralden ucuzsa
            k = n + slow; q = k * mb * (x / k) ** E; g = (W * (k - n) + MW_COST * RESERVE * pk * (q - p)) < -1e-9; n = np.where(g, k, n); p = np.where(g, q, p)
        xr = np.maximum(v[J:J + R], 0); ur = xr > 1e-6; nr = np.where(ur, np.ceil(xr / (s.rr * TOP) - 1e-6), 0); pr = np.where(ur, s.rmw * nr * (xr / np.maximum(nr, 1) / s.rr) ** s.rE, 0).sum()
        sur = v[J + R + G:J + R + G + m]; so = sur[s.solid].sum(); sk = math.ceil(so / 1200 - 1e-9) if so > 1e-6 else 0; bad = 3.0 * sur[~s.solid].sum() + 60 * v[J + R + G + m:J + R + G + 2 * m].sum(); gx = grid(s.N)
        need = max(0.0, (RESERVE * ((p * pk).sum() + pr + EXTRA_MW + 30 * sk) - (75 * TOP * COAL + 500 * s.N) * gx) / (250 * gx)); fg = math.ceil(need / TOP - 1e-9); over = max(0.0, float((n * s.K[u]).sum()) - budget(s.N)); s.last = dict(u=u, x=x, n=n, need=need, xr=xr, nr=nr, sk=sk, fg=fg)
        ids = [s.cols[j][0]['id'] for j in u]; dup = sum(s.F[j] for a, j in enumerate(u) if ids[a] in ids[:a])  # aynı tarifin iki düzeni tek hat sayılır
        return (W * n).sum() + s.F[u].sum() - dup + (s.rW * nr).sum() + LINE * ur.sum() + (s.rq * xr).sum() + MW * (p.sum() + pr) + GEN * fg + sk + WASTE * so + s.N + bad + s.pen * over + 0.45 * (fg * TOP - s.G0), over < 1e-9 and bad < 1e-3

    def exact(s, st):  # santral ihtiyacı kendi yakıtını da üretene dek
        for _ in range(12):
            c, ok = s.cost(st)
            if abs(s.last['fg'] * TOP - s.G0) < 1e-6: break
            s.setG(s.last['fg'] * TOP)  # santraller tam hızda yakar (motor da böyle sayar)
        return c, ok

    def vec(s, st):  # Mod değişken adlarıyla
        s.exact(st); l = s.last; v = {('gen', M['fuels'][st[3]]['fuel']): l['fg'] * TOP, ('fg',): float(l['fg']), ('sink',): float(l['sk'])}
        for nm, x, n in [*((s.cols[j], x, n) for j, x, n in zip(l['u'], l['x'], l['n'])), *((e['item'], x, n) for e, x, n in zip(RAWS, l['xr'], l['nr']) if x > 1e-6)]:
            i, k = (nm, 0) if isinstance(nm, str) else (nm[0]['id'], nm[1]); v[('x', i, k)] = float(x); v[('n', i, k)] = float(n); v[('y', i)] = 1.0
        return v

    def start(s, v):
        xs, kof, lim, prim, ext = {}, {}, {}, {}, set()
        for r, k in conf(v): xs.setdefault(r, []).append((v.get(('x', r, k), 1e-6), k))
        for r, l in xs.items():
            kof[r] = max(k for _, k in l)
            if len(l) > 1: lim[r] = (max(1, round(v[('n', r, kof[r])])), True)
        for q in s.pit:
            i = s.items[q]; us = sorted((r for r in s.pr[q] if r in xs), key=lambda r: -sum(x for x, _ in xs[r]) * dict(RID[r]['o'])[i])
            if not us: prim[q] = s.pick(q); continue
            prim[q] = us[0]; ext |= set(us[1:])
            for r in us:  # tam kapasitede çalışan ortak üretici: makine sınırı
                x, k = xs[r][0]; c = x / s.cm[s.cid[(r, k)]]
                if len(us) > 1 and len(xs[r]) == 1 and r not in lim and abs(c - round(c)) < 1e-3 and round(c) >= 1: lim[r] = (round(c), False)
        ext |= set(xs) - set(prim.values()); gens = [v.get(('gen', f['fuel']), 0) for f in M['fuels']]
        return prim, kof, ext, gens.index(max(gens)), lim

    def move(s, st, used, made):
        R = s.rnd; prim, kof, ext, fu, lim = dict(st[0]), dict(st[1]), set(st[2]), st[3], dict(st[4]); u = R.random(); ur = [s.cols[j][0]['id'] for j in used]
        if u < 0.42:  # bir eşyanın tarifini değiştir; yeni girdilerin tariflerini de olasılıkla seç
            q = R.choice([z for z in made if z in s.pr and z not in s.raw]); c = [r for r in s.pr[q] if r != prim[q]]
            if not c: return None
            r = R.choice(c) if R.random() < 0.5 else s.pick(q)
            if r == prim[q]: return None
            prim[q] = r; kof[r] = 0 if R.random() < 0.4 else R.randint(0, RID[r]['slots']); ext.discard(r); stack = [(s.ii[i], 0) for i, _ in RID[r]['i']]
            while stack:
                z, d = stack.pop()
                if z in made or z in s.raw or z not in prim: continue
                if R.random() < 0.7: prim[z] = s.pick(z); kof[prim[z]] = kof.get(prim[z], 0) if R.random() < 0.5 else R.randint(0, RID[prim[z]]['slots'])
                if d < 3: stack += [(s.ii[i], d + 1) for i, _ in RID[prim[z]]['i']]
        elif u < 0.70:  # bir tarifin Somersloop sayısı
            r = R.choice(ur); m, k = RID[r]['slots'], kof.get(r, 0)
            if not m: return None
            kof[r] = min(m, max(0, k + R.choice([-1, 1]))) if R.random() < 0.5 else R.randint(0, m)
            if kof[r] == k: return None
        elif u < 0.86:  # Somersloop'u bir tariften ötekine taşı
            a = [r for r in ur if kof.get(r, 0) > 0]; b = [r for r in ur if kof.get(r, 0) < RID[r]['slots']]
            if not a or not b: return None
            x, y = R.choice(a), R.choice(b)
            if x == y: return None
            kof[x] = R.randint(0, kof[x] - 1); kof[y] = R.randint(kof.get(y, 0) + 1, RID[y]['slots'])
        elif u < 0.93:  # ortak üretim: bir hattın makine sayısını sınırla, kalanını Somersloop'suz makine ya da başka tarif yapsın
            nn = {}
            for r, n in zip(ur, s.last_n): nn[r] = nn.get(r, 0) + n
            if lim and R.random() < 0.45:
                r = R.choice(sorted(lim)); n, mix = lim.pop(r)
                if R.random() >= 0.5: lim[r] = (max(1, n + R.choice([-1, 1])), mix)
            else:
                c = [r for r in ur if r not in lim and nn[r] >= 2]
                if not c: return None
                r = R.choice(c); n = R.randint(1, int(nn[r]) - 1) if R.random() < 0.5 else int(nn[r]) - 1
                if kof.get(r, 0) == 0 and R.random() < 0.6: kof[r] = R.randint(1, RID[r]['slots']) if RID[r]['slots'] else 0
                if kof.get(r, 0) and R.random() < 0.7: lim[r] = (n, True)
                else:
                    a = [z for i, _ in RID[r]['o'] for z in PROD.get(i, []) if z != r]
                    if not a: return None
                    b = R.choice(a); ext.add(b); lim[r] = (n, False); kof[b] = kof.get(b, 0) if b in ur else R.randint(0, RID[b]['slots']) if R.random() < 0.5 else 0
        elif u < 0.965:  # ek tarif ekle ya da çıkar
            if ext and R.random() < 0.5: ext.discard(R.choice(sorted(ext)))
            else:
                q = R.choice(list(made)); c = [r for r in s.pr.get(q, []) if r != prim.get(q)]
                if not c: return None
                r = R.choice(c); ext.add(r); kof[r] = R.randint(0, RID[r]['slots']) if R.random() < 0.5 else 0
        elif u < 0.99:  # ana tarifi, bu eşyayı zaten yan ürün veren kullanılan bir tarife bağla
            q = R.choice(list(made)); c = [r for r in s.pr.get(q, []) if r in ur and r != prim.get(q)]
            if not c: return None
            prim[q] = R.choice(c)
        else: fu = R.randrange(s.G)
        ac = set(prim.values()) | ext; return prim, kof, ext, fu, {r: z for r, z in lim.items() if r in ac}

    def used(s): s.last_n = s.last['n']; return s.last['u'], {s.ii[i] for j in s.last['u'] for i, _ in s.cols[j][0]['o']}

    def run(s, v, sec, T0, T1=0.2):
        st = s.start(v); s.setG(140.0); c, ok = s.exact(st); best = (c, s.vec(st)) if ok else (1e9, None); us = s.used(); t0 = time.time()
        while (el := (time.time() - t0) / sec) < 1:
            T = T0 * (T1 / T0) ** el; s.pen = 1.0 + 3.0 * el; z = s.move(st, *us)
            if z is None: continue
            d, ok = s.cost(z)
            if d >= c and s.rnd.random() >= math.exp((c - d) / T): continue
            if abs(s.last['fg'] * TOP - s.G0) > 1e-6 or d < best[0] - 1e-6: d, ok = s.exact(z)
            if d < c or s.rnd.random() < math.exp((c - d) / T):
                st, c, us = z, d, s.used()
                if ok and d < best[0] - 1e-6: best = (d, s.vec(st))
        return best


def work(a):
    N, v, seed, sec, T0, top = a; best = Anneal(N, seed).run(v, sec, T0)
    if best[1] is None: return N, best
    best = polish('E', N, best[1], seed, 0, 12)
    if best[1] is not None and best[0] < top + 3:
        for kind, size, t in (('K', 0, 25), ('N', 10, 12), ('N', 16, 14)): best = min(best, polish(kind, N, best[1], seed + size, size, t), key=lambda z: z[0])
    return N, best


def embedded():
    """Gömülü planın düzeni (makine sayıları yok): yalnız başlangıç durumu için."""
    R = json.loads(re.search(r'const R = (\{.*?\n\});', open(os.path.join(ROOT, '../shared/data/hazir-plan.js'), encoding='utf8').read(), re.S).group(1)); v = {}
    for r in R['recipes']:
        k = R['sloops'].get(r, 0); d = isinstance(k, dict)
        if r in RID: v[('n', r, k['k'] if d else k)] = float(k['n'] if d else 1)
        if r in RID and d: v[('n', r, 0)] = 1.0
    fu = [f for f in M['fuels'] if any(i == f['fuel'] for r in R['recipes'] if r in RID for i, _ in RID[r]['o'])]
    if fu: v[('gen', min(fu, key=lambda f: f['rate'])['fuel'])] = 1.0  # planın yaptığı en verimli yakıt
    return R['aug'], v


def report(N, ob, v):
    rows = []
    for r, k in sorted(conf(v)): n, x = v[('n', r, k)], v.get(('x', r, k), 0.0); rows.append(dict(id=r, name=RID[r]['name'], k=k, n=round(n), x=x, c=x / n, cap=cap(RID[r], k)))
    q = lambda f: round(sum(x for nm, x in v.items() if f(nm))); return dict(obj=ob, aug=N, rows=rows, mach=q(lambda m: m[0] == 'n' and m[1] in RID), ext=q(lambda m: m[0] == 'n' and m[1] in NODE), fuel=q(lambda m: m[0] == 'fg'), coal=COAL, sink=q(lambda m: m[0] == 'sink'), lines=len(recs(v)))


if __name__ == '__main__':
    name, T = sys.argv[1], float(sys.argv[2]) * 60; P = os.cpu_count() or 1; pool = Pool(P); t0 = time.time(); seed = int(t0) % 1000003; rnd = random.Random(seed); el = []; SEC = min(600.0, T / 3)
    def add(N, ob, v):  # benzer tarif kümelerinden yalnız en iyisi tutulur
        if v is None: return
        r = recs(v); near = [e for e in el if len(recs(e[2]) ^ r) <= 4]
        if near and ob >= min(e[0] for e in near) - 1e-3: return
        for e in near: el.remove(e)
        el.append((ob, N, v)); el.sort(key=lambda e: e[0]); del el[10:]
    for f in sys.argv[3:]:
        for ob, N, v in pickle.load(open(f, 'rb'))[:4]: add(N, *polish('E', N, v, 7, 0, 15))
    N, v = embedded(); a = Anneal(N, 1); st = a.start(v); a.setG(140.0); c, ok = a.exact(st); add(N, c if ok else c + 100, a.vec(st)); print('başlangıç', [(round(e[0], 2), e[1]) for e in el], flush=True)
    def nxt():
        global seed; seed += 1; e = el[0] if rnd.random() < 0.35 else rnd.choice(el); N = e[1] if rnd.random() < 0.8 else max(0, min(5, e[1] + rnd.choice([-1, 1]))); T0 = rnd.choice([0.6, 1.0, 1.6, 2.5, 4.0])
        return pool.apply_async(work, ((N, e[2], seed, SEC, T0, el[0][0]),))
    run = [nxt() for _ in range(P)]
    while run:
        for a in [a for a in run if a.ready()]:
            N, (ob, v) = a.get(); add(N, ob, v); run.remove(a); print(f'{time.time() - t0:.0f} s  {ob:.2f} ({N} artırıcı)  en iyi {el[0][0]:.2f} ({el[0][1]})', flush=True)
            pickle.dump(el, open(name + '.pkl', 'wb')); json.dump(report(el[0][1], el[0][0], el[0][2]), open(name + '.json', 'w'))
            if time.time() - t0 + SEC < T: run.append(nxt())
        time.sleep(0.2)
    r = report(el[0][1], el[0][0], el[0][2]); print({k: v for k, v in r.items() if k != 'rows'})
