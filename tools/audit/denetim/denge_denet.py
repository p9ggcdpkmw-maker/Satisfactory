# Fabrika dengesi: her fabrikada her eşya için giren = çıkan; bağlantıların iki ucu aynı; bant/boru sayısı kapasiteye yetiyor
import sys
import json,math,collections as c
S='@DENET@/'
docs=json.loads(open('/home/user/Satisfactory/veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={x['ClassName']:x for g in docs for x in g['Classes']}
liq={k for k,x in C.items() if x.get('mForm') in('RF_LIQUID','RF_GAS')}
belt={k:float(x['mSpeed'])/2 for k,x in C.items() if k.startswith('Build_ConveyorBeltMk') and 'mSpeed' in x}; pipe={k:float(x['mFlowLimit'])*60 for k,x in C.items() if k in('Build_Pipeline_C','Build_PipelineMK2_C')}
print('bant',belt,'boru',pipe); err=0
def bad(*a):
    global err; err+=1; print('HATA',*a)
for p in (sys.argv[1:] or ['ana','ek']):
    d=json.load(open(S+f'zin_{p}.json')); L=d['links']; out=c.Counter(); inn=c.Counter()
    for l in L: out[l['from'],l['item']]+=l['rate']; inn[l['to'],l['item']]+=l['rate']
    for f in d['factories']:
        q=f['letter']; pro=c.Counter(); con=c.Counter()
        for s in f['steps']+(f.get('packSteps') or []):
            for x in s.get('in') or []: con[x['item']]+=x['rate']
            for x in s.get('out') or []: pro[x['item']]+=x['rate']
            con['Desc_Water_C']+=s.get('water',0); pro['Desc_Water_C']+=s.get('waterOut',0)
        for m in f['miners']: pro[m['item']]+=m['rate']
        for x in f['ins']:
            pro[x['item']]+=x['rate']
            if abs(x['rate']-inn[q,x['item']])>.001: bad(p,q,'gelen satırı bağlantıyla farklı',x['item'],x['rate'],inn[q,x['item']])
        for g in d['grid']['plants']:
            if g['factory']==q and g['fuel']: con[g['fuel']]+=g['rate']; con['Desc_Water_C']+=g['water']
        snd={x['item']:x for x in f['sends']}; by={x['item']:x['rate'] for x in (f['sink'] or {}).get('byProducts',[])}
        for it in set(pro)|set(con):
            s=snd.get(it); to=sum(t['rate'] for t in s['to']) if s else 0; dep=s['depot'] if s else 0; ov=s['overToSink'] if s else 0; left=s.get('left',0) if s else 0
            if abs(to-out[q,it])>.001: bad(p,q,'giden satırı bağlantıyla farklı',it,to,out[q,it])
            rest=pro[it]-con[it]-to-dep-ov-left
            if abs(rest)>.005+1e-6*pro[it]: bad(p,q,it,'giren',round(pro[it],4),'kullanılan',round(con[it],4),'giden',round(to,4),'Depot',round(dep,4),'Sink',round(ov,4),'kalan',round(left,4),'by',by.get(it),'fark',round(rest,5))
            if it in liq and (dep>1e-6 or ov>1e-6 or left>1e-3): bad(p,q,'sıvı Depot/Sink',it,dep,ov,left)
            if s and s['made'] and abs(s['made']-sum(x['rate'] for y in f['steps'] for x in y.get('out') or [] if x['item']==it)-sum(m['rate'] for m in f['miners'] if m['item']==it))>.01: bad(p,q,'yapılan yazısı',it,s['made'])
            if s and s['depot']>0 and s['depotCap'] and abs(s['fillMin']-s['depotCap']/s['depot'])>.01: bad(p,q,'dolma süresi',it,s['fillMin'])
    for l in L:
        t=l['transport']; o=next(x for x in t['options'] if x['mode']==t['pick']); k=o.get('belt') or None
        if t['pick'] not in('bant','boru'): continue
        cap=(belt[k] if k else {'Pipeline Mk.1 (300 m³/dk)':300,'Pipeline Mk.2 (600 m³/dk)':600}.get(o['detail'],600 if 'tek boru yetmez' in o['detail'] else 1200 if 'tek bant yetmez' in o['detail'] else None))
        if cap is None: bad(p,'kapasite okunamadı',l['item'],o['detail']); continue
        if l['rate']>cap*o['count']+1e-6: bad(p,'bağlantı kapasitesi',l['item'],l['rate'],cap,o['count'])
        if (l['item'] in liq)!=(t['pick']=='boru'): bad(p,'sıvı/katı taşıma',l['item'],t['pick'])
    for f in d['factories']:
        for r in f['rawIn'] or []:
            if r['item'] in liq: lim=600*r['count']
            else: lim=1200*r['count']
            for s in r['stations']:
                if s['pick'] not in('bant','boru'): continue
                lim=(600 if r['item'] in liq else 1200)*s['count']
                if s['rate']>lim+1e-6: bad(p,'hammadde bandı',r['item'],s['rate'],s['count'])
            if abs(sum(s['rate'] for s in r['stations'])-r['rate'])>.01: bad(p,'istasyon toplamı',r['item'])
print('hata',err)
