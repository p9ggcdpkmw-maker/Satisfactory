# Planlayıcının bütün oyun verisi (yalnız planda kullanılan değil) ham dosyayla karşılaştırılır
import json,re,subprocess,collections as c
R='/home/user/Satisfactory/'
docs=json.loads(open(R+'veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={}
for g in docs:
    for x in g['Classes']: C[x['ClassName']]=dict(x,_n=g['NativeClass'].split('.')[-1].strip("'"))
D=json.loads(subprocess.run(['node','-e',"const D=require('/home/user/Satisfactory/shared/data/gamedata.js'),S=require('/home/user/Satisfactory/shared/data/stacks.js');console.log(JSON.stringify({D,S}))"],capture_output=True,text=True).stdout); ST=D['S']['stacks']; D=D['D']
err=c.Counter()
def bad(k,*a):
    err[k]+=1
    if err[k]<=12: print('FARK',k,*a)
form={'RF_INVALID':'Invalid','RF_SOLID':'Solid','RF_LIQUID':'Liquid','RF_GAS':'Gas'}; ss={'SS_ONE':1,'SS_SMALL':50,'SS_MEDIUM':100,'SS_BIG':200,'SS_HUGE':500,'SS_FLUID':None}
pairs=lambda s:[(a,float(b)) for a,b in re.findall(r"ItemClass=[^,]*?([A-Za-z0-9_\-]+_C)['\"]*,Amount=([\d.]+)",s or '')]
for k,i in D['items'].items():
    x=C.get(k)
    if not x: bad('eşya ham dosyada yok',k,i['n']); continue
    if form.get(x.get('mForm'))!=i['f']: bad('eşya hali',k,x.get('mForm'),i['f'])
    if int(x.get('mResourceSinkPoints') or 0)!=i['s']: bad('Sink puanı',k,i['n'],x.get('mResourceSinkPoints'),i['s'])
    if abs(float(x.get('mEnergyValue') or 0)-i['e'])>1e-3*max(1,i['e']): bad('enerji',k,x.get('mEnergyValue'),i['e'])
    if i['f']=='Solid':
        w=ss.get(x.get('mStackSize'))
        if k not in ST: bad('yığın verisi yok',k,i['n'],w,'etkinlik' if i.get('fic') else '')
        elif ST[k]!=w: bad('yığın',k,i['n'],w,ST[k])
liqs={k for k,x in C.items() if x.get('mForm') in('RF_LIQUID','RF_GAS')}
used=0
for r in D['recipes']:
    x=C.get(r['id'])
    if not x: bad('tarif ham dosyada yok',r['id'],r['n']); continue
    used+=1
    if x['mDisplayName']!=r['n']: bad('tarif adı',r['id'],x['mDisplayName'],r['n'])
    if abs(float(x['mManufactoringDuration'])-r['t'])>1e-6: bad('tarif süresi',r['id'],x['mManufactoringDuration'],r['t'])
    q=lambda l:sorted((a,round(b/(1000 if a in liqs else 1),6)) for a,b in pairs(l))
    if q(x['mIngredients'])!=sorted((a,round(b,6)) for a,b in r['i']): bad('tarif girdisi',r['id'],q(x['mIngredients']),r['i'])
    if q(x['mProduct'])!=sorted((a,round(b,6)) for a,b in r['o']): bad('tarif çıktısı',r['id'],q(x['mProduct']),r['o'])
    if r['m'] not in x['mProducedIn']: bad('tarif makinesi',r['id'],x['mProducedIn'],r['m'])
    if float(x.get('mVariablePowerConsumptionConstant',0))!=(r.get('pf') or 0) and C[r['m']]['_n'].find('VariablePower')>=0: bad('değişken güç',r['id'],x.get('mVariablePowerConsumptionConstant'),r.get('pf'))
    if float(x.get('mVariablePowerConsumptionFactor',1))!=(r.get('px') if r.get('px') is not None else 1) and C[r['m']]['_n'].find('VariablePower')>=0: bad('değişken güç çarpanı',r['id'],x.get('mVariablePowerConsumptionFactor'),r.get('px'))
mach={r['m'] for r in D['recipes']}
for k,x in C.items(): # planda olmayan makine tarifi
    if x['_n']=='FGRecipe' and any(m in x['mProducedIn'] for m in mach) and k not in {r['id'] for r in D['recipes']}: bad('ham dosyada olan tarif planda yok',k,x['mDisplayName'],x.get('mRelevantEvents'))
bld=lambda m:m
for k,m in D['machines'].items():
    x=C.get(k)
    if not x: bad('makine ham dosyada yok',k); continue
    if abs(float(x.get('mPowerConsumption') or 0)-(m['mw'] or 0))>1e-6 and m['kind']!='generator' and 'VariablePower' not in x['_n']: bad('makine gücü',k,x.get('mPowerConsumption'),m['mw'])
    if m.get('exp') and abs(float(x.get('mPowerConsumptionExponent') or 0)-m['exp'])>1e-6: bad('güç üssü',k,x.get('mPowerConsumptionExponent'),m['exp'])
    if m['kind']=='production' and int(float(x.get('mProductionShardSlotSize') or 0))!=m['sloops']: bad('Somersloop yuvası',k,x.get('mProductionShardSlotSize'),m['sloops'])
    if m.get('sexp') and abs(float(x.get('mProductionBoostPowerConsumptionExponent') or 0)-m['sexp'])>1e-6: bad('Somersloop güç üssü',k,x.get('mProductionBoostPowerConsumptionExponent'),m['sexp'])
    if m['kind']=='generator' and abs(float(x.get('mPowerProduction') or 0)-m['gen']['mw'])>1e-6 and 'GeoThermal' not in k: bad('santral gücü',k,x.get('mPowerProduction'),m['gen']['mw'])
    if m['kind']=='belt' and abs(float(x['mSpeed'])/2-m['perMin'])>1e-6: bad('bant hızı',k,x['mSpeed'],m['perMin'])
    if m['kind']=='pipe' and abs(float(x['mFlowLimit'])*60-m['perMin'])>1e-6: bad('boru',k,x['mFlowLimit'],m['perMin'])
    if m.get('ex') and 'mItemsPerCycle' not in x: print('   çıkarma alanı yok',k,m['ex'])
    elif m.get('ex'):
        n=float(x['mItemsPerCycle'])/float(x['mExtractCycleTime'])*60; n/=1000 if ('LIQUID' in x['mAllowedResourceForms'] or 'GAS' in x['mAllowedResourceForms']) else 1
        if abs(n-m['ex']['perMin'])>1e-6: bad('çıkarma hızı',k,n,m['ex']['perMin'])
    # yapım maliyeti
    rb=[y for y in C.values() if y['_n']=='FGRecipe' and 'BP_BuildGun_C' in y['mProducedIn'] and re.search(r"\.Desc_"+re.escape(k[6:-2])+r"_C['\"]",y['mProduct'])]
    if m.get('cost') is not None and rb:
        a=sorted(pairs(rb[0]['mIngredients'])); b=sorted((i,float(q)) for i,q in m['cost'])
        if a!=b: bad('yapım maliyeti',k,a,b)
    elif m.get('cost'): bad('yapım tarifi bulunamadı',k,m['cost'])
for f in D['genFuel']:
    g=C[f['gen']]; mw=float(g['mPowerProduction']); e=float(C[f['fuel']]['mEnergyValue'])*(1000 if f['fuel'] in liqs else 1)
    if e<=0: bad('yakıt enerjisi yok',f); continue
    per=mw*60/e
    if abs(per-f['perMin'])>1e-4*per: bad('yakıt hızı',f['gen'],f['fuel'],per,f['perMin'])
    sup=float(g.get('mSupplementalToPowerRatio') or 0)*mw*60/1000
    if abs(sup-(f.get('water') or 0))>1e-3 and sup: bad('santral suyu',f['gen'],sup,f.get('water'))
print('tarif',used,'eşya',len(D['items']),'makine',len(D['machines']),'yakıt',len(D['genFuel']),'fark',dict(err))
