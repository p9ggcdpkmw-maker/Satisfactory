# Bağımsız denetim: planı motoru ve gamedata.js'i kullanmadan, oyunun kendi Docs dosyasıyla yeniden hesaplar. Hata, eksik ya da sıvı fazlası varsa çıkış kodu 1.
# python3 -I tools/audit/plan-denet.py <plan-dok çıktısı.json> [en-US.json yolu]
import json, re, sys, pathlib
DOCS = sys.argv[2] if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parents[2] / 'veri-ham/oyun/en-US.json'
G = json.loads(open(DOCS, 'rb').read().decode('utf-16')); C = {c['ClassName']: c for g in G for c in g['Classes']}; R = {c['ClassName']: c for g in G if 'FGRecipe' in g['NativeClass'] for c in g['Classes']}
P = json.load(open(sys.argv[1])); PM = P.get('power') or 1; bal = {}; err = []; mw = pk = own = slo = mach = 0; worst = (0, '')
amt = lambda s: [(re.search(r'\.([A-Za-z0-9_]+_C)', a).group(1), float(b)) for a, b in re.findall(r'ItemClass="([^"]*)",Amount=([0-9.]+)', s)]
fluid = lambda i: C.get(i, {}).get('mForm', '') in ('RF_LIQUID', 'RF_GAS'); nm = lambda i: C.get(i, {}).get('mDisplayName', i)
def add(i, v): bal[i] = bal.get(i, 0) + v
NUC = C['Build_GeneratorNuclear_C']; ROD = {f['mFuelClass']: f for f in NUC['mFuel']}
for r in P['rows']:
    n, c, k, kn, x = r['n'], r['clock'], r['k'], r['kn'], r['exact']; mach += n
    if not 0.01 - 1e-9 <= c <= 2.5 + 1e-9: err.append(('hız', r['id'], c))
    if r['id'].startswith('Yak_'):  # ek plan: nükleer çubuk yakma bir satırdır
        rod = [q for q in ROD if ('Plutonium' in q) == (r['id'] == 'Yak_Plutonyum') and 'Ficsonium' not in q][0]; w = float(NUC['mPowerProduction']) * x; q = w * 60 / float(C[rod]['mEnergyValue'])
        add(rod, -q); add(ROD[rod]['mByproduct'], q * float(ROD[rod]['mByproductAmount'])); add('Desc_Water_C', -float(NUC['mSupplementalToPowerRatio']) * w * 60 / 1000); own += w; continue
    q, b = R[r['id']], C[r['m']]; d = float(q['mManufactoringDuration']); e = float(b['mPowerConsumptionExponent']); f = 1 + k * float(b['mProductionShardBoostMultiplier'])
    if r['m'] not in q['mProducedIn']: err.append(('makine', r['id'], r['m']))
    if k > (1 if r['m'] == 'Build_SmelterMk1_C' else int(b['mProductionShardSlotSize'])): err.append(('Somersloop yuvası', r['id'], k))  # Smelter'ın yuvası Docs'ta 0 yazar, oyunda 1
    base = float(b['mPowerConsumption']); vc, vf = float(q['mVariablePowerConsumptionConstant']), float(q['mVariablePowerConsumptionFactor'])
    avg, top = (vc + vf / 2, vc + vf) if r['m'] in ('Build_HadronCollider_C', 'Build_QuantumEncoder_C', 'Build_Converter_C') else (base, base)
    # Karışık satır: önce Somersloop'lu makineler, sonra normaller; her grup dolu makineler + bir kısmi makine
    mixed = 0 < kn < n; sx = x * (r['om'] - 1) / (f - 1) if mixed else x; tot = 0
    for part, cnt, fm in ([(sx, kn, f), (x - sx, n - kn, 1)] if mixed else [(x, n, f if kn else 1)]):
        for j in range(cnt):
            y = min(c, max(0, part - j * c)) if mixed else c if j < cnt - 1 else part - j * c; tot += y; mw += PM * avg * fm ** 2 * y ** e; pk += PM * top * fm ** 2 * y ** e  # son makine kalanı yapar (eşit dağılımda o da c)
            if y > 2.5 + 1e-9: err.append(('hız', r['id'], y))
            for s, L in ((-1, amt(q['mIngredients'])), (fm, amt(q['mProduct']))):
                for i, a in L:
                    per = a / (1000 if fluid(i) else 1) * 60 / d * y * abs(s); add(i, per if s > 0 else -per); worst = max(worst, (per / (600 if fluid(i) else 1200), nm(r['m']) + ': ' + nm(i)))
                    if fluid(i) and per > 570.001: err.append(('boru %95 sınırı', nm(r['m']), nm(i), per))
    if abs(tot - x) > 1e-6: err.append(('toplam hız', r['id'], tot, x))
    slo += k * kn
if worst[0] > 1 + 1e-6: err.append(('giriş/çıkış sınırı', worst))
for x in P['raw']: add(x['item'], x['rate']); mw += x['mw']; pk += x['mw']; mach += x['n']
for x in P['hand']: add(x['item'], x['rate'])
gen = 0
for f in P['fuels']:
    g = C[f['gen']]; w = float(g['mPowerProduction']) * f['clock'] * f['count']; q = w * 60 / float(C[f['fuel']]['mEnergyValue']) / (1000 if fluid(f['fuel']) else 1); gen += w; add(f['fuel'], -q)
    if abs(q - f['rate']) > 0.01 * q: err.append(('yakıt hızı', f['fuel'], q, f['rate']))
    if f.get('water'): add('Desc_Water_C', -float(g['mSupplementalToPowerRatio']) * w * 60 / 1000)
for t in P['targets']: add(t['item'], -t['rate'])
N = P['aug']; grid = (gen + own + P.get('installed', 0) + 500 * N) * (1 + 0.1 * N); need = (pk + P['extraMW']) * (1 + P['reserve'])
if grid < need - 1 and not P.get('ask'): err.append(('güç yetmiyor', grid, need))
if abs(mw - P['mw']) > 1 or abs(pk - P['peak']) > 1: err.append(('motorun gücü farklı', mw, P['mw'], pk, P['peak']))
short = {nm(i): round(v, 3) for i, v in bal.items() if v < -0.005}; wet = {nm(i): round(v, 3) for i, v in bal.items() if fluid(i) and v > 0.02}; waste = {nm(i): round(v, 3) for i, v in bal.items() if 'Waste_C' in i and abs(v) > 0.005}
print('hata', err, '\neksik', short, '| sıvı fazlası', wet, '| nükleer atık', waste, "\nSink'e giden fazla", {nm(i): round(v, 2) for i, v in bal.items() if v > 0.02 and not fluid(i)})
print(f"{len(P['targets'])} hedef, {mach} makine ve madenci, Somersloop {slo} + artırıcı {11 * N}, ortalama {mw:.0f} MW, tepe {pk:.0f} MW, şebeke {grid:.0f} / gereken {need:.0f} MW, en dolu giriş/çıkış %{worst[0] * 100:.1f} ({worst[1]})")
sys.exit(1 if err or short or wet or waste else 0)
