#!/bin/bash
# UI testini üç bağımsız parça halinde aynı anda koşar (ayrı kopya $S/wt, ayrı portlar). Kontroller tests/browser/planner-ui.cjs ile aynı satırlardır.
S=@DENET@; cd $S/wt || exit 1; export NODE_PATH=$(npm root -g)
python3 - <<'PY'
import re
P='tests/browser/planner-ui.cjs'; L=open(P,encoding='utf8').read().split('\n')
at=lambda t: next(i for i,x in enumerate(L) if t in x)
bas=at("await pg.goto('http://localhost:8099/planner/index.html');"); b2=at("{ // madenci hızı kutusu kartta var ve değer korunur"); b3=at("{ // aynı sayı her yerde aynı"); son=at("const bad = errs.filter")
H=L[:bas]; F=L[son:]
giris=["  await pg.goto('http://localhost:8099/planner/index.html'); await pg.setViewportSize({ width: 390, height: 800 }); await oto();"]
for n,(g,x) in enumerate([([],L[bas:b2]),(giris,L[b2:b3]),([],L[b3:son])],1):
    open(f'tests/browser/_parca{n}.cjs','w',encoding='utf8').write('\n'.join(H+g+x+F).replace('8099',str(8100+n)))
print('satır',bas,b2,b3,son,'toplam ok çağrısı',sum(len(re.findall(r'\bok\(',x)) for x in L[bas:son]))
PY
for n in 1 2 3; do ( T0=$(date +%s); (node tests/browser/_parca$n.cjs 2>&1; echo "cikis $?") | while IFS= read -r l; do echo "$(( $(date +%s) - T0 )) $l"; done > $S/ui$n.log ) & done; wait
rm -f tests/browser/_parca?.cjs; echo "ok $(cat $S/ui?.log | grep -c ' ok   ') FAIL $(cat $S/ui?.log | grep -c 'FAIL') bitis $(grep -h ' cikis' $S/ui?.log | tr '\n' ';')"
