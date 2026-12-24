#!/usr/bin/env python3
"""Ek fabrikanın (planner/index.html?plan=ek) en az binalı tarif kümesini bulur; sonuç tools/hazir-plan.cjs ile shared/data/ek-plan.js dosyasına gömülür.

  pip install highspy numpy
  python3 tools/ek-plan.py <çıktı.json> [saniye]                                       (4 çekirdekte yaklaşık 40 saniyede kanıtlı en iyi)
  NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <çıktı.json> --ek

Amaç: bina sayısı (Quantum Encoder, Particle Accelerator ve Converter motorun WEIGHT katsayısıyla) + üretim hattı başına 2. Alternatif tarif, güç ve ham madde yalnız eşitlik bozar.
Kısıtlar: her eşyanın dengesi (fazlası yalnız Sink'e gidebilen katıda olur, uranyum ve plütonyum atığının tamamı harcanır); kendi santralleri tepe gücün %20 üstünü karşılar.
Somersloop yok (hepsi ana planda). Çözüm bu modelin içinde en iyidir; madencide normal saflık varsayılır, taşıma mesafesi hesaba girmez.
"""
import json, os, subprocess, sys
import numpy as np, highspy as H

INF, ROOT = H.kHighsInf, os.path.dirname(os.path.abspath(__file__))
M = json.loads(subprocess.run(['node', os.path.join(ROOT, 'ek-plan-model.cjs')], capture_output=True, text=True, check=True).stdout)
LINE, ALT, MW, RAWQ, RESERVE, TOP = 2.0, 0.05, 0.0002, 0.001, 1.2, 2.5
EXTRA_MW = 150.0  # modelin saymadığı tüketim payı
want = {t['item']: t['rate'] for t in M['targets']}

# Ham maddeden ve elle toplanandan üretilebilen tarifler
ok, R = {r['item'] for r in M['raws']}, M['recipes']
while True:
    new = {i for r in R if all(i in ok for i, _ in r['i']) for i, _ in r['o']} - ok
    if not new: break
    ok |= new
R = [r for r in R if all(i in ok for i, _ in r['i'])]

col, names, rows, bal, power = [], [], [], {i: [] for i in M['items']}, []


def var(lo, hi, cost, integer, name):
    col.append((lo, hi, cost, integer)); names.append(name)
    return len(col) - 1


def draw(x, n, p, base, e, rate, top):
    """p >= n makinenin x/rate toplam hızdaki gücü: dışbükey eğrinin teğetleri."""
    for a in ([.02, .05, .1, .25, .35, .45, .55, .65, .8, .95, 1.1, 1.3, 1.5, 1.75, 2, 2.25, 2.5] if base >= 200 else [.05, .2, .5, 1, 1.5, 2, 2.5]):
        if a <= top * 1.0001 or a <= .25: rows.append((-INF, 0, [(x, base * e * a ** (e - 1) / rate), (n, -base * (e - 1) * a ** e), (p, -1)]))


for r in R:  # y: hat var mı, n: makine, x: %100 hızda makine eşdeğeri
    y, n, x = var(0, 1, LINE + (ALT if r['alt'] else 0), True, ('y', r['id'])), var(0, 8, r['w'], True, ('n', r['id'])), var(0, 20, 0, False, ('x', r['id']))
    rows += [(-INF, 0, [(x, 1), (n, -r['cap'])]), (-INF, 0, [(n, 1), (y, -8)]), (-INF, 0, [(x, 1), (y, -20)]), (-INF, 0, [(y, 1), (n, -1)])]
    if r['gen']: power.append((x, r['gen']))
    elif r['mw'] > 0: p = var(0, INF, MW, False, ('p', r['id'])); draw(x, n, p, r['mw'], r['exp'], 1, r['cap']); power.append((p, -RESERVE * r['peak'] / r['mw']))
    for i, a in r['i']: bal[i].append((x, -a))
    for i, a in r['o']: bal[i].append((x, a))
for e in M['raws']:
    i = e['item']
    if e.get('hand'): bal[i].append((var(0, 1e4, 0, False, ('h', i)), 1)); continue
    q = e['rate'] / (2 if e['rate'] == 480 else 1)  # Miner Mk.3: normal saflık
    y, n = var(0, 1, LINE, True, ('y', i)), var(0, 20, 1.0 + (1.0 if i == 'Desc_NitrogenGas_C' else 0), True, ('n', i))  # azot kuyusu: + Pressurizer
    x, p = var(0, 1e4, 0 if i == 'Desc_Water_C' else RAWQ, False, ('x', i)), var(0, INF, MW, False, ('p', i))
    rows += [(-INF, 0, [(x, 1 / q), (n, -TOP)]), (-INF, 0, [(n, 1), (y, -20)])]; draw(x, n, p, e['mw'], e['exp'], q, TOP); power.append((p, -RESERVE)); bal[i].append((x, 1))
sink, surplus = var(0, 9, 1.0, True, ('sink',)), []
for i, cs in bal.items():
    if not cs: continue
    if M['items'][i]['f'] == 'Solid' and M['items'][i]['s'] > 0: z = var(0, INF, 0, False, ('sur', i)); surplus.append((z, 1)); cs = cs + [(z, -1)]
    rows.append((want.get(i, 0), want.get(i, 0), cs))
rows.append((-INF, 0, surplus + [(sink, -1200)])); power.append((sink, -30 * RESERVE)); rows.append((RESERVE * EXTRA_MW, INF, power))

L, C = H.HighsLp(), list(zip(*col))
L.num_col_, L.num_row_ = len(col), len(rows)
L.col_lower_, L.col_upper_, L.col_cost_ = (np.array(z, float) for z in C[:3])
L.row_lower_, L.row_upper_ = np.array([r[0] for r in rows], float), np.array([r[1] for r in rows], float)
start, index, value = [0], [], []
for *_, cs in rows:
    d = {}
    for j, v in cs: d[j] = d.get(j, 0) + v
    index += d.keys(); value += d.values(); start.append(len(index))
A = L.a_matrix_; A.format_, A.start_, A.index_, A.value_ = H.MatrixFormat.kRowwise, np.array(start), np.array(index), np.array(value, float)
L.integrality_ = [H.HighsVarType.kInteger if i else H.HighsVarType.kContinuous for i in C[3]]
h = H.Highs()
for o, v in dict(log_to_console=False, time_limit=float(sys.argv[2]) if len(sys.argv) > 2 else 600.0, mip_rel_gap=1e-4).items(): h.setOptionValue(o, v)
h.passModel(L); h.run()

info, val, by = h.getInfo(), dict(zip(names, h.getSolution().col_value)), {r['id']: r for r in R}
out = [dict(id=k[1], name=by[k[1]]['name'] if k[1] in by else M['items'][k[1]]['n'], n=round(v), x=val['x', k[1]], c=val['x', k[1]] / round(v), cap=by[k[1]]['cap'] if k[1] in by else TOP, k=0) for k, v in val.items() if k[0] == 'n' and v > .5]
json.dump(dict(obj=info.objective_function_value, bound=info.mip_dual_bound, rows=out), open(sys.argv[1], 'w'), indent=1)
print(h.modelStatusToString(h.getModelStatus()), 'maliyet %.3f, alt sınır %.3f, bina %d (+ %d Sink), hat %d' % (info.objective_function_value, info.mip_dual_bound, sum(r['n'] for r in out), round(val['sink',]), len(out)))
