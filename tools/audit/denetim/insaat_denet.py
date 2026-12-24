# "Eşya akışı" tablosu (üretim, zincire, Depot, dolma süresi, Sink) ve "İnşaat adet" ham maliyetlerle yeniden hesaplanır
import sys
import json,re,math,collections as c
S='@DENET@/'; R='/home/user/Satisfactory/'
docs=json.loads(open(R+'veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={}
for g in docs:
    for x in g['Classes']: C[x['ClassName']]=x
pairs=lambda s:[(a,float(b)) for a,b in re.findall(r"ItemClass=[^,]*?([A-Za-z0-9_\-]+_C)['\"]*,Amount=([\d.]+)",s or '')]
RC=[x for x in C.values() if 'BP_BuildGun_C' in (x.get('mProducedIn') or '')]
byname=c.defaultdict(list)
for x in RC: byname[x['mDisplayName']].append(x)
FIX={'Build_SmelterMk1_C':'Recipe_SmelterBasicMk1_C','Build_FoundryMk1_C':'Recipe_SmelterMk1_C'}
def cost(build):
    n=C[build]['mDisplayName']; a=[x for x in RC if re.search(r"[./]Desc_"+re.escape(build[6:-2])+r"_C['\"]",x['mProduct'])] or byname[n]
    if build in FIX: a=[C[FIX[build]]]
    assert a,build
    return pairs(a[0]['mIngredients'])
liq={k for k,x in C.items() if x.get('mForm') in('RF_LIQUID','RF_GAS')}
bl=sorted([(float(C[k]['mSpeed'])/2,k) for k in C if re.match(r'Build_ConveyorBeltMk\d_C$',k)]); pl=[(300,'Build_Pipeline_C'),(600,'Build_PipelineMK2_C')]
stk={'SS_ONE':1,'SS_SMALL':50,'SS_MEDIUM':100,'SS_BIG':200,'SS_HUGE':500}
def path(it,rate,m,lines=None):
    t=pl if it in liq else bl; k=.95 if it in liq else 1; q=next((x for x in t if x[0]*k>=rate-1e-6),t[-1]); n=lines or max(1,math.ceil(rate/q[0]/k-1e-9)); # boru en çok %95 dolar
    return {i:a*math.ceil(m/2)*n for i,a in cost(q[1])}
nm={}
for k,x in C.items():
    if re.match(r'(Desc_|BP_)',k) and x.get('mDisplayName') and x.get('mForm'): nm.setdefault(x['mDisplayName'],k)
num=lambda s:float(s.split()[0].replace('.','').replace(',','.')) if re.match(r'^[\d.,]+',s) else 0
err=0
def bad(*a):
    global err; err+=1; print('HATA',*a)
for p in (sys.argv[1:] or ['ana','ek']):
    d=json.load(open(S+f'zin_{p}.json')); T=json.load(open(S+f'pd_{p}.json'))['plan']['tables']; t=next(x for x in T if 'İnşaat adet' in x['head']); prod=c.Counter(); use=c.Counter(); tot=c.Counter(); X=1.25
    def add(q,k=1):
        for i,a in (q.items() if isinstance(q,dict) else q): tot[i]+=a*k
    for f in d['factories']:
        for s in f['steps']:
            if not s['machineId'].startswith('Build_Generator'): add(cost(s['machineId']),s['count']*X)
            else: add(cost(s['machineId']),s['count']*X)
            for x in s['in']: use[x['item']]+=x['rate']
            for x in s['out']: prod[x['item']]+=x['rate']
            use['Desc_Water_C']+=s['water']; prod['Desc_Water_C']+=s['waterOut']
        for m in f['miners']:
            prod[m['item']]+=m['rate']
            if m.get('extractorId'): add(cost(m['extractorId']),m['count']*X)
            if m.get('press'): add(cost('Build_FrackingSmasher_C'),m['press']*X)
        for r in f['rawIn'] or []:
            m=next(x for x in f['miners'] if x['item']==r['item'])
        w=f['waterLift']
    for g in d['grid']['plants']:
        add([(i,a) for i,a in cost(g['gen']) if i!='Desc_WAT1_C'],g['count']*X)
        if g['fuel']: use[g['fuel']]+=g['rate']; use['Desc_Water_C']+=g['water']
    for l in d['links']:
        if l['transport']['pick'] in('bant','boru'): add(path(l['item'],l['rate'],l['transport']['distanceM']))
    if d.get('built'):   # kayıtta aynı tarifle kurulu makine yeniden kurulmaz
        cnt=c.Counter(); mach={}
        for f in d['factories']:
            for s in f['steps']: cnt[s['id']]+=s['count']; mach[s['id']]=s['machineId']
        for i,n in cnt.items(): add(cost(mach[i]),-min(n,d['built'].get(i,0))*X)
    base=dict(tot)
    for i,a in d['feed']['items'].items(): tot[i]+=a   # düğüm hatları: uzunluk ayrı denetlendi
    for r in d['infra']['rows']:
        if r['id'].startswith(('beltM','pipeM')): b=('Build_ConveyorBeltMk%s_C'%r['id'][-1]) if r['id'].startswith('belt') else ('Build_PipelineMK2_C' if r['id'][-1]=='2' else 'Build_Pipeline_C'); add(cost(b),r['count'])
        else:
            z=byname.get(r['name']); 
            if not z: bad(p,'altyapı parçası ham dosyada yok',r['name']); continue
            q=[pairs(x['mIngredients']) for x in z]; add(q[0],r['count'])
    for h in d['haulWater']: add(path('Desc_Water_C',h['rate'],h['m']))   # kıyıdan fabrikaya su boruları
    dep=c.Counter(); snk=c.Counter(); baglı=set() # baglı: fazlası Sink'e gidebilen eşyalar
    for f in d['factories']:
        for x in f['sends']: dep[x['item']]+=x['depot']; snk[x['item']]+=x['overToSink']; x.get('sink') and baglı.add(x['item'])
        for x in f.get('packSteps') or []: add(cost(x['machineId']),x['count']*X)
    tgt={re.sub(r' \(.*\)$','',r[0]) for r in T[0]['rows']}; seen=set(); wat=c.Counter()
    for r in t['rows']:
        n=re.sub(r' \((?!Mk).*\)$','',r[0]); k=nm.get(n)
        if not k: bad(p,'ad yok',r[0]); continue
        seen.add(k); pr=prod[k]; us=min(use[k],pr); dp=max(0,pr-use[k]); keep=dep[k]>1e-6 or snk[k]<dp-1e-6 # tablo zincirin listesini izler (2026-12-24)
        if abs(num(r[1])-pr)>.0051: bad(p,n,'üretim',r[1],pr)
        if abs(num(r[2])-us)>.0051: bad(p,n,'zincire',r[2],us)
        if not snk[k]>.0051 and abs(num(r[3])-(dp if keep else 0))>.0051: bad(p,n,'Depot',r[3],dp,keep)
        if abs(num(r[3])-dep[k])>.0051: bad(p,n,'Depot sütunu şemadan farklı',r[3],round(dep[k],3))
        hep=num(r[6]) if r[6]!='-' and '(dolunca)' not in r[6] or '(hep)' in r[6] else 0
        if abs(hep-snk[k])>.0051: bad(p,n,'Sink sütunu şemadan farklı',r[6],round(snk[k],3))
        want=tot[k]; got=num(r[4]); wat[k]=got-want
        if abs(got-want)>1: print('  inşaat farkı',p,n,'yazan',got,'hesap',round(want,1),'fark',round(got-want,1))
        if dp>1e-6 and keep:
            s=stk[C[k]['mStackSize']]; m=re.match(r'bulut ([\d.,]+) (dk|saat|gün), sandık ([\d.,]+) (dk|saat|gün)',r[5]); u={'dk':1,'saat':60,'gün':1440}
            if not m: bad(p,n,'süre yazısı',r[5]); continue
            for v,b,z in((m[1],m[2],s*5/dp),(m[3],m[4],s*48/dp)):
                q=float(v.replace('.','').replace(',','.'))*u[b]
                if abs(q-z)>.51*u[b]*(1 if b=='dk' else .011): bad(p,n,'dolma süresi',r[5],z)
        if dp>.0051 and k in baglı and (float(C[k].get('mResourceSinkPoints') or 0)>0 or k=='Desc_AlienDNACapsule_C') and abs(num(r[6])-dp)>.0051: bad(p,n,'Sink',r[6],dp)
        if k in liq and num(r[3])>0: bad(p,n,'sıvı Depot')
    miss=[C[k]['mDisplayName'] for k,v in tot.items() if v>1 and k not in seen]; print(p,'tabloda olmayan malzeme:',miss)
    w=[f['waterLift'] for f in d['factories'] if f['waterLift']]; print(p,'su',[(x['pipes'],round(x['distM'])) for x in w])
print('hata',err)
