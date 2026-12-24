# Çıktı tablosu: "N adet ÷ D dk" sayıları ham dosyadaki Milestone, MAM ve (wiki) Asansör toplamıyla; hedef hız, üretilen ve "nerede" sütunları
import sys
import json,re,collections as c
S='@DENET@/'; R='/home/user/Satisfactory/'
docs=json.loads(open(R+'veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={x['ClassName']:x for g in docs for x in g['Classes']}
nm={x.get('mDisplayName'):k for k,x in C.items() if k.startswith(('Desc_','BP_')) and x.get('mDisplayName')}
cost=lambda s:[(m[0].split('.')[-1],int(m[1])) for m in re.findall(r"ItemClass=[^,]*?([A-Za-z0-9_.\-/]+_C)['\"]*,Amount=(\d+)",s or '')]
mil=c.Counter(); mam=c.Counter(); kinds=c.Counter()
for k,x in C.items():
    t=x.get('mType'); 
    if t in('EST_Milestone','EST_Tutorial','EST_MAM'):
        kinds[t]+=1
        for i,n in cost(x.get('mCost')): (mam if t=='EST_MAM' else mil)[i]+=n
print(dict(kinds))
se=c.Counter() # wiki, kullanıcı doğruladı: Asansör fazları
t=open(R+'shared/data/space-elevator.js',encoding='utf-8').read()
import subprocess
ph=json.loads(subprocess.run(['node','-e',"const S=require('/home/user/Satisfactory/shared/data/space-elevator.js');console.log(JSON.stringify([1,2,3,4,5].map(p=>S.cost(p,1))))"],capture_output=True,text=True).stdout)
for p in ph:
    for i,n in p.items(): se[i]+=n
err=0
def bad(*a):
    global err; err+=1; print('HATA',*a)
num=lambda s: float(s.replace('.','').replace(',','.')) if re.match(r'^[\d.,]+$',s) else None
for p in (sys.argv[1:] or ['ana','ek']):
    d=json.load(open(S+f'pd_{p}.json')); t=d['plan']['tables'][0]; seen=set()
    for r in t['rows']:
        n=re.sub(r' \(.*\)$','',r[0]); k=nm.get(n) or nm.get(r[0]);
        if not k: bad(p,'ad bulunamadı',r[0]); continue
        seen.add(k); m=re.match(r'(?:(.*): )?([\d.]+) adet ÷ (\d+) dk',r[2])
        if not m: print('   not',p,n,r[2]); continue
        q=int(m[2].replace('.','')); dk=int(m[3]); want=mil[k]+se[k]; src='Milestone+Asansör'
        if not want: want=mam[k]; src='MAM'
        if not want and k in ('Desc_Filter_C','Desc_HazmatFilter_C'): want=50; src='sarf malzemesi (bir stack)'
        if not p.startswith('ek') and want!=q: bad(p,n,'yazan',q,src,want,'(Milestone',mil[k],'Asansör',se[k],'MAM',mam[k],')')
        tgt=num(r[1])
        if abs(q/dk-tgt)>.0051: bad(p,n,'hedef hız',q/dk,tgt)
        if num(r[3])<tgt-1e-9: bad(p,n,'üretilen < hedef',r[1],r[3])
        if p.startswith('ek'): print('  ek',n,q,dk,'| Milestone+Asansör',mil[k]+se[k],'MAM',mam[k])
    if not p.startswith('ek'):
        for k,n in (mil+se).items():
            if k not in seen: print('  tabloda yok:',C.get(k,{}).get('mDisplayName',k),n)
        for k,n in mam.items():
            if k not in seen and not (mil+se)[k]: print('  MAM ister, ana tabloda yok:',C.get(k,{}).get('mDisplayName',k),n)
print('hata',err)
