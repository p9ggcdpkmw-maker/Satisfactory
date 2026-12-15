import json,re
from bs4 import BeautifulSoup
s=BeautifulSoup(json.load(open('rec.json'))['parse']['text'],'lxml')
t=max(s.find_all('table'),key=lambda t:len(t.find_all('tr')))
def items(cell):
    txt=cell.get_text(' ',strip=True).replace(' ',' ').replace('\xa0',' ')
    out={}
    for m in re.finditer(r'([\d.,]+)\s*×\s*(.+?)\s+([\d.,]+)\s*(m 3|m³)?\s*/\s*min',txt):
        out[m.group(2).strip()]=float(m.group(3).replace(',',''))
    return out
R=[]
for r in t.find_all('tr')[1:]:
    c=r.find_all(['td','th'])
    if len(c)<4: continue
    prod=c[2].get_text(' ',strip=True).replace('\xa0',' ')
    m=re.match(r'(.+?)\s+([\d.]+)\s*sec(?:\s+(.*))?$',prod)
    R.append(dict(name=c[0].get_text(' ',strip=True),inputs=items(c[1]),machine=m.group(1) if m else prod,time=float(m.group(2)) if m else None,power=m.group(3) if m else None,outputs=items(c[3]),unlock=c[4].get_text(' ',strip=True) if len(c)>4 else ''))
json.dump(R,open('wiki.json','w'),indent=0,ensure_ascii=False)
print(len(R),sum(1 for x in R if not x['inputs']),sum(1 for x in R if not x['outputs']))
print(R[0]);print([x for x in R if x['name']=='Iron Plate'])
