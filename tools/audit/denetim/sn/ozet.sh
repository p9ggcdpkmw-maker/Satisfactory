#!/bin/bash
# Denetim günlüklerinden yalnız hata satırları: bash ozet.sh <ad...>
cd @DENET@
for p in "$@"; do [ -f sn/d_$p.log ] || nice -n 5 bash sn/denet.sh $p > sn/d_$p.log 2>&1 & while [ $(jobs -r | wc -l) -ge 3 ]; do sleep .3; done; done; wait
for p in "$@"; do echo "## $p: $(sed -n 2p sn/$p.log 2>/dev/null | cut -c1-170)"; sed -n 3p sn/$p.log | grep -v "ℹ [0-9]* not *$" | cut -c1-300; sed -n '4,$p' sn/$p.log | grep -v "bozuk yazı: 0\|hata: \[\]" | cut -c1-500; grep -i "HATA\|ek[s]ik {.\|fazlası {'\|^  (\|Traceback\|Error\|inşaat farkı" sn/d_$p.log | grep -v "hata 0$\|^hata \[\] *$\|eksik {} | sıvı fazlası {} \|Battery', 'çıkış', 'Water'\|Copper Sheet yazan\|Plastic yazan" | cut -c1-330; grep "gereken" sn/d_$p.log | cut -c1-300; done
