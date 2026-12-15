import json
W=json.load(open('wiki.json'))
for w in W:
    for k in ('inputs','outputs'):
        w[k]={('Screw' if n=='Screws' else n):v for n,v in w[k].items()}
D=json.load(open('app.json'))
byout={}
for w in W:
    for o in w['outputs']: byout.setdefault(o,[]).append(w)
def diff(w,item,machine,out,inputs):
    d=abs(w['outputs'][item]-out)+sum(abs(w['inputs'][k]-v) for k,v in inputs.items())
    return d+(0 if w['machine']==machine else 0.5)
res={'nomatch':[],'mismatch':[],'ok':0}
def chk(src,item,rid,machine,out,inputs):
    c=[w for w in byout.get(item,[]) if set(w['inputs'])==set(inputs)]
    if not c: res['nomatch'].append([src,item,rid,machine,out,inputs]);return
    w=min(c,key=lambda w:diff(w,item,machine,out,inputs))
    p=[]
    if w['machine']!=machine:p.append(f"machine app={machine} wiki={w['machine']}")
    if abs(w['outputs'][item]-out)>0.01:p.append(f"out app={out} wiki={w['outputs'][item]}")
    for k,v in inputs.items():
        if abs(w['inputs'][k]-v)>0.01:p.append(f"in {k} app={v} wiki={w['inputs'][k]}")
    if p:res['mismatch'].append([src,item,rid,w['name'],p])
    else:res['ok']+=1
for item,o in D['ap']['RECIPES_MULTI'].items():
    for r in o['recipes']:chk('AP',item,r['id'],r['machine'],r['out'],r['inputs'])
for item,l in D['ck'].items():
    for r in l:chk('CK',item,r['id'],r['machine'],r['out'],r['inputs'])
print('ok',res['ok'],'nomatch',len(res['nomatch']),'mismatch',len(res['mismatch']))
for m in res['mismatch']:print(m)
print('--- nomatch')
for m in res['nomatch']:print(m)
json.dump(res,open('res.json','w'),ensure_ascii=False)
