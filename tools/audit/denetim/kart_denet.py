# Ekranda yazanı (sema_*.json) ham oyun dosyasıyla karşılaştırır. python3 -I kart_denet.py sema_ana.json
import json,re,sys,math
G=json.loads(open('/home/user/Satisfactory/veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={c['ClassName']:c for g in G for c in g['Classes']}
R=[c for g in G if 'FGRecipe' in g['NativeClass'] for c in g['Classes']]
amt=lambda s:[(re.search(r'\.([A-Za-z0-9_]+_C)',a).group(1),float(b)) for a,b in re.findall(r'ItemClass="([^"]*)",Amount=([0-9.]+)',s)]
fluid=lambda i:C.get(i,{}).get('mForm','') in('RF_LIQUID','RF_GAS'); nm=lambda i:C.get(i,{}).get('mDisplayName',i)
BY={}
for r in R:
    if 'Build_' in r['mProducedIn']: BY[r['ClassName']]=r
num=lambda s:float(s.replace('.','').replace(',','.'))
d=json.load(open(sys.argv[1]))
try: PM=(json.load(open(sys.argv[1].replace('sema_','dok_'))) or {}).get('power') or 1   # save'in güç çarpanı
except OSError: PM=1
err=[]; steps={}; tot={}; allm=0; shards=0; MWs=0
def clocks(t,cnt):
    m=re.search(r'^(\d+) × %([\d.,]+) \+ (\d+) × %([\d.,]+)$',t,re.M)
    if m: return [num(m[2])/100]*int(m[1])+[num(m[4])/100]*int(m[3])
    m=re.findall(r'^%([\d.,]+)$',t,re.M)
    return [num(m[0])/100]*cnt if m else None
VAR=('Build_HadronCollider_C','Build_QuantumEncoder_C','Build_Converter_C')
for f in d:
    L=f['fac'][0] if f['fac'] else f['jobs'][0]['id'][0]
    for j in f['jobs']:
        E=j['edges']; bx={b['id']:b for b in j['box']}
        for b in j['box']:
            t=b['t']; key=b['key']
            if key.startswith('s:'):
                rid=key[2:]; m=re.match(r'([\d.]+)× (.+)\n(.+)\n',t); cnt=int(m[1].replace('.','')); mach=m[2]; rname=m[3]
                cl=clocks(t,cnt)
                if cl is None: err.append((L,b['id'],'hız okunamadı',t[:200])); continue
                if len(cl)!=cnt: err.append((L,b['id'],'adet hız uyuşmaz',cnt,len(cl)))
                if rid.startswith('Yak_'):
                    steps[(L,b['id'])]=dict(rid=rid,cnt=cnt,cl=cl,t=t,job=j['id']); allm+=cnt; shards+=sum(max(0,math.ceil((c-1)/.5-1e-6)) for c in cl); continue
                r=BY[rid]; 
                if rname.replace('Alt: ','Alternate: ')!=r['mDisplayName']: err.append((L,b['id'],'tarif adı',rname,r['mDisplayName']))
                bid=re.findall(r'(Build_[A-Za-z0-9]+_C)',r['mProducedIn'])[0]
                if C[bid]['mDisplayName']!=mach: err.append((L,b['id'],'makine adı',mach,C[bid]['mDisplayName']))
                s=re.search(r'(?:(\d+) makineye )?(\d) Somersloop tak',t); k=int(s[2]) if s else 0; kn=(int(s[1]) if s and s[1] else cnt) if k else 0
                bo=float(C[bid]['mProductionShardBoostMultiplier']); fac=1+k*bo; 
                if s and fac>2+1e-9: err.append((L,b['id'],'somersloop fazla'))
                dur=float(r['mManufactoringDuration']); ex=float(C[bid]['mPowerConsumptionExponent'])
                base=float(C[bid]['mPowerConsumption']); vc,vf=float(r['mVariablePowerConsumptionConstant']),float(r['mVariablePowerConsumptionFactor']); avg=(vc+vf/2) if bid in VAR else base
                run=sum(cl); boosted=run if kn==cnt or not k else None
                # sıra: Somersloop'lu makineler önce (tam hızlılar)
                cs=cl; fs=[fac if i<kn else 1 for i in range(cnt)] if k else [1]*cnt
                mw=PM*sum(avg*fx**2*c**ex for c,fx in zip(cs,fs)); MWs+=mw
                out={i:sum(c*fx for c,fx in zip(cs,fs))*a/(1000 if fluid(i) else 1)*60/dur for i,a in amt(r['mProduct'])}; inn={i:run*a/(1000 if fluid(i) else 1)*60/dur for i,a in amt(r['mIngredients'])}
                if set(cl)=={.01} and inn: # oyunun alt sınırı %1: daha az iş varsa makine bekler, kart yapılan işi yazar
                    i0,v0=max(inn.items(),key=lambda x:x[1]); q=min(1,sum(e['rate'] for e in E if e['b']==b['id'] and e['it']==i0)/v0); inn={i:v*q for i,v in inn.items()}; out={i:v*q for i,v in out.items()}; MWs-=mw; mw=PM*avg*fac**2*cnt*(.01*q)**ex; MWs+=mw
                pm=re.search(r'^\+?([\d.,]+) (MW|GW)$',t,re.M); shown=num(pm[1])*(1000 if pm[2]=='GW' else 1)
                if abs(shown-mw)>(51 if pm[2]=='GW' else .0051 if mw<1 else .0501 if mw<1000 else .51): err.append((L,b['id'],r['mDisplayName'],'MW',shown,round(mw,2)))
                steps[(L,b['id'])]=dict(rid=rid,cnt=cnt,cl=cl,k=k,kn=kn,out=out,inn=inn,t=t,job=j['id'],mw=mw,bid=bid); allm+=cnt; shards+=sum(max(0,math.ceil((c-1)/.5-1e-6)) for c in cl)
                # girişler: oklar
                for i,v in inn.items():
                    got=sum(e['rate'] for e in E if e['b']==b['id'] and e['it']==i)
                    if abs(got-v)>max(.002*v,.02): err.append((L,j['head'],b['id'],r['mDisplayName'],'giriş',nm(i),'gereken',round(v,3),'oklar',round(got,3)))
                for e in E:
                    if e['b']==b['id'] and e['it'] not in inn: err.append((L,b['id'],'fazladan giriş',nm(e['it'])))
                for i,v in out.items():
                    line=[x for x in t.split('\n') if x.startswith('→ '+nm(i)+':')]; txt=re.sub(r' ?\(Tier \d+, \d+\. iş\)','',line[0].split(':',1)[1]) if line else ''
                    o0=re.search(r'bu işte ([\d.]+(?:,\d+)?), ',txt); txt=txt.replace(o0[0],'') if o0 else txt; o1=sum(e['rate'] for e in E if e['a']==b['id'] and e['it']==i and e['b'][0] in 'sg' and 'start' not in e) # okla da görünen pay
                    if txt and abs((num(o0[1]) if o0 else 0)-o1)>.051: err.append((L,j['head'],b['id'],'bu işte',nm(i),o0 and o0[1],'oklar',round(o1,3)))
                    parts=[num(x) for x in re.findall(r'(?<![A-Za-z0-9.])(\d[\d.]*(?:,\d+)?)(?= \(|,(?: |$)|$)',txt.strip())]
                    e2=sum(e['rate'] for e in E if e['a']==b['id'] and e['it']==i and e['b']!='k0') # Sink oku, yazıdaki Depot/Sink payının devamıdır
                    ek0=[e['rate'] for e in E if e['a']==b['id'] and e['it']==i and e['b']=='k0']
                    if ek0 and (not parts or sum(ek0)-parts[-1]>.11): err.append((L,j['head'],b['id'],'Sink oku',nm(i),ek0,'yazan',txt))
                    steps[(L,b['id'])].setdefault('say',{})[i]=(v,e2,parts,txt)
                    if abs(sum(parts)+e2-v)>max(.004*v,.11*max(1,len(parts))): err.append((L,j['head'],b['id'],r['mDisplayName'],'çıkış',nm(i),'üretilen',round(v,3),'oklar',round(e2,3),'yazan',txt))
            elif key.startswith('m:') and (h:=re.search(r'^.+ ([\d.,]+)/dk$',t,re.M)) and (z:=re.search(r'^→ [^:]+: (.*)$',t,re.M)): # madencinin yazdığı paylar toplamına eşit
                q=[num(x) for x in re.findall(r'(?<![A-Za-z0-9.])(\d[\d.]*(?:,\d+)?)(?= \(|,(?: |$)|$)',re.sub(r' ?\(Tier \d+, \d+\. iş\)','',z[1]).strip())]
                if abs(sum(q)-num(h[1]))>.0051*(len(q)+1): err.append((L,j['head'],b['id'],'maden payları',h[1],q))
        for e in E:
            if (b0:=re.match(r'^([\d.,]+) \(başta\)$',e['lab'])): # asıl yakıt gelene dek: kesikli ok, hattı yazılmaz
                if abs(num(b0[1])-e['rate'])>.051: err.append((L,j['head'],'başlangıç yakıtı',e['lab'],e['rate']))
                continue
            m=re.match(r'^([\d.,]+) · (?:(\d+)×)?(Boru )?Mk\.(\d)( ↩)?$',e['lab'])
            if not m: err.append((L,j['head'],'etiket',e['lab'])); continue
            cap={'1':285,'2':570}[m[4]] if m[3] else {'1':60,'2':120,'3':270,'4':480,'5':780,'6':1200}[m[4]]
            if bool(m[3])!=fluid(e['it']): err.append((L,j['head'],'boru/bant',e['lab'],nm(e['it'])))
            if e['rate']>cap*int(m[2] or 1)+1e-6: err.append((L,j['head'],'kapasite',e['lab'],e['rate']))
            if abs(num(m[1])-e['rate'])>.051: err.append((L,j['head'],'etiket sayısı',e['lab'],e['rate']))
print('hata',len(err)); [print(' ',e) for e in err[:60]]
print('makine (madenci ve Sink hariç)',allm,'Power Shard (makineler)',shards,'MW',round(MWs,1))
json.dump({f'{a}|{b}':{k:v for k,v in s.items() if k!='t'} for (a,b),s in steps.items()},open(sys.argv[1].replace('.json','_adim.json'),'w'),ensure_ascii=False)
