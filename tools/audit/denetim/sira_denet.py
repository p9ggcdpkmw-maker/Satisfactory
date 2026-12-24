# Kurulum sırası: her işin girdisini veren iş daha önce (ya da aynı işte); santral, yakıtını ve suyunu verenlerden sonra; Sink, tıkanacak makineden önce
import sys
import json,re
S='@DENET@/'; err=0
def bad(*a):
    global err; err+=1; print('HATA',*a)
for p in (sys.argv[1:] or ['ana','ek']):
    z=json.load(open(S+f'zin_{p}.json')); sema=json.load(open(S+f'sema_{p}.json')); F={f['letter']:f for f in z['factories']}
    pos={}; tiers={}; titles={}
    for x in sema:
        f=x['fac'].split(':')[0]
        for j,jb in enumerate(x['jobs']):
            t=int(re.search(r'Tier (\d+)',jb['head']).group(1)); tiers[f,j]=t; titles[f,j]=jb['head'].split('\n')[0][:60]
            for b in jb['box']:
                k=b['key']
                if k[:2] in('s:','m:','g:','k:','p:'): pos.setdefault((f,k),j)
    for x in sema:
        ts=[tiers[x['fac'].split(':')[0],j] for j in range(len(x['jobs']))]
        if ts!=sorted(ts): bad(p,x['fac'],'Tier sırası bozuk',ts)
    made={} # eşya -> [(fabrika, anahtar)]
    for l,f in F.items():
        for s in f['steps']:
            for o in s['out']: made.setdefault(o['item'],[]).append((l,'s:'+s['id'],s['n'],o['rate']))
        for m in f['miners']: made.setdefault(m['item'],[]).append((l,'m:'+m['item'],None,m['rate']))
    late=[]
    for l,f in F.items():
        for s in f['steps']:
            j=pos.get((l,'s:'+s['id']))
            if j is None: bad(p,l,s['n'],s['recipe'],'hiçbir işte yok'); continue
            for i in s['in']:
                src=[(a,k,n) for a,k,n,r in made.get(i['item'],[]) if k!='s:'+s['id'] or a!=l]
                if not src: bad(p,'kaynağı yok',i['item']); continue
                ok=False
                for a,k,n in src:
                    q=pos.get((a,k))
                    if q is None: continue
                    if a==l and q<=j or a!=l and tiers[a,q]<=tiers[l,j]: ok=True
                if not ok: late.append((l,j+1,tiers[l,j],s['n'],s['recipe'],i['item'],[(a,pos.get((a,k),-1)+1,tiers.get((a,pos.get((a,k)))),n) for a,k,n in src]))
    txt={(x['fac'].split(':')[0],j):' '.join(jb['p']) for x in sema for j,jb in enumerate(x['jobs'])}
    for l,j,t,n,r,it,src in late:
        m=re.search(r'Sonradan bağlanır: (.*?)\. (?:Büyük|$)',txt[l,j-1]); w=m[1] if m else ''
        if not any(f'({q}. iş)' in w or a!=l for a,q,tt,n2 in src): bad(p,l,j,r,it,'gecikme sayfada yazmıyor',w,src)
    print(p,'girdisi sonra gelen adım:',len(late))
    for x in late: print('  ',x)
print('hata',err)
