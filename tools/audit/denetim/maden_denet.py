# Madenler: zincir dökümündeki her düğüm ham dosyadaki verimle, iki bağımsız düğüm listesiyle ve sayfadaki gerekle tutuyor mu
import json,re,math,sys
S='@DENET@/'; R='/home/user/Satisfactory/'
docs=json.loads(open(R+'veri-ham/oyun/en-US.json','rb').read().decode('utf-16'))
C={}
for g in docs:
    for c in g['Classes']: C[c['ClassName']]=c
def num(c,k): return float(C[c][k])
def base(c): # normal saflık, %100, dakikada
    cyc=num(c,'mExtractCycleTime'); n=num(c,'mItemsPerCycle'); liq='RF_LIQUID' in C[c].get('mAllowedResourceForms','') or 'RF_GAS' in C[c].get('mAllowedResourceForms','')
    return n/cyc*60/(1000 if liq else 1)
t=open(R+'shared/data/nodes.js',encoding='utf-8').read(); N=json.loads(t[t.index('g.SFNodes=')+10:t.rindex('}')+1].rsplit('};',1)[0]+'}') if False else None
m=re.search(r'g\.SFNodes=(\{.*?\});',t,re.S); N=json.loads(m.group(1))['nodes']
st=json.load(open(R+'veri-ham/satisfactorytools/nodes.json'))['resourceNodes']
mul={'impure':.5,'normal':1,'pure':2}; used={}; err=0
def bad(*a):
    global err; err+=1; print('HATA',*a)
print('ham verim',{c:base(c) for c in('Build_MinerMk3_C','Build_OilPump_C','Build_WaterPump_C','Build_FrackingExtractor_C')},'MW',{c:num(c,'mPowerConsumption') for c in('Build_MinerMk3_C','Build_OilPump_C','Build_WaterPump_C','Build_FrackingSmasher_C')},'üs',num('Build_MinerMk3_C','mPowerConsumptionExponent'))
sh=lambda c: 0 if c<=1+1e-9 else math.ceil((c-1)/.5-1e-9)
tot={}
for p in (sys.argv[1:] or ['ana','ek']):
    if p.startswith('r_'): used.clear() # her yapay harita kendi başına
    kar=json.load(open(S+f'karis_{p[2:].split('-')[0]}.json')) if p.startswith('r_') else None # yapay save haritası
    allpure=p.startswith('v_') # kayıt: ENodePuritySettings::NPS_AllPure (dosyadan bağımsız okundu)
    d=json.load(open(S+f'zin_{p}.json')); raw={r['item']:0 for r in d['plan']['raw']}
    for r in d['plan']['raw']: raw[r['item']]+=r['rate']
    got={}
    for f in d['factories']:
        for m in f['miners']:
            if m.get('hand'): print(p,'elle toplanan',m['item'],round(m['rate'],3)); continue
            e=m['extractorId']; got[m['item']]=got.get(m['item'],0)+m['rate']; exp=num('Build_MinerMk3_C','mPowerConsumptionExponent')
            if e=='Build_WaterPump_C':
                cl=m['rate']/m['count']/base(e); mw=m['count']*num(e,'mPowerConsumption')*cl**exp; s=m['count']*sh(cl)
                if cl>2.5+1e-9: bad(p,m['item'],'saat',cl)
            else:
                out=0;mw=0;s=0
                for w in m['where']:
                    i=w['i']; n=N[i] if not kar else [kar[i][4],kar[i][5]]+N[i][2:]
                    if i in used: bad(p,'düğüm iki kez',i,used[i])
                    used[i]=(p,f['letter'],m['item'])
                    if n[0]!=m['item'] or ('pure' if allpure else n[1])!=w['purity'] or abs(n[3]-w['x'])>1 or abs(n[4]-w['y'])>1: bad(p,'düğüm uyuşmuyor',i,n,w)
                    if w['clock']>2.5+1e-9: bad('saat',w)
                    out+=base(e)*mul[w['purity']]*w['clock']
                    if e!='Build_FrackingExtractor_C': mw+=num(e,'mPowerConsumption')*w['clock']**exp; s+=sh(w['clock'])
                if e=='Build_FrackingExtractor_C':
                    cl={round(w['clock'],9) for w in m['where']}
                    if len(cl)!=1: bad('kuyu saatleri farklı',cl)
                    c=cl.pop(); mw=m['press']*num('Build_FrackingSmasher_C','mPowerConsumption')*c**exp; s=m['press']*sh(c)
                if abs(out-m['rate'])>.01: bad(p,m['item'],'verim',out,'yazan',m['rate'])
            mw*=(json.load(open(S+f'dok_{p}.json')) or {}).get('power') or 1   # save'in güç çarpanı
            if abs(mw-m['powerMW'])>.02: bad(p,m['item'],'MW',mw,'yazan',m['powerMW'])
            if s!=m['shards']: bad(p,m['item'],'shard',s,'yazan',m['shards'])
            tot[p]=tot.get(p,0)+s
    for it,r in raw.items():
        if abs(got.get(it,0)-r)>.01 and it!='Desc_Water_C': bad(p,'hammadde',it,'gereken',r,'çıkan',got.get(it))
    print(p,'madenci Power Shard',tot[p],'su',got.get('Desc_Water_C'),'plan ham su',raw.get('Desc_Water_C'))
print('kullanılan düğüm',len(used),'hata',err); print(json.dumps(st if isinstance(st,list) else {k:(v[:1] if isinstance(v,list) else v) for k,v in list(st.items())[:3]})[:700])
