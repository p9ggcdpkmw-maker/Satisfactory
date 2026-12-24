#!/bin/bash
cd @DENET@; rm -f sn/d_*.log sn/[a-z]*_*.log sn/ana0.log sn/ek0.log
bash sn/kosk.sh sn/liste6.txt > sn_kos6.log 2>&1; bash sn/kos.sh sn/liste5.txt > sn_kos5.log 2>&1
