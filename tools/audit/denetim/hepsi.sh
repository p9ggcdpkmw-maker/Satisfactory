#!/bin/bash
# Bütün dökümler ve denetimler: bash hepsi.sh  (R=depo kökü)
cd @DENET@; export NODE_PATH=$(npm root -g); R=/home/user/Satisfactory
(node $R/tools/audit/plan-dok.cjs dok_ana.json; node plan_dom.cjs pd_ana.json) > h1.log 2>&1 &
(node $R/tools/audit/plan-dok.cjs dok_ek.json ek; node plan_dom.cjs pd_ek.json ek) > h2.log 2>&1 &
(node zincir_dok.cjs zin_ana.json; node zincir_dok.cjs zin_ek.json ek) > h3.log 2>&1 &
wait
(node sema_dok.cjs sema_ana.json) > h4.log 2>&1 & (node sema_dok.cjs sema_ek.json ek) > h5.log 2>&1 & wait
cat h1.log h2.log h3.log h4.log h5.log | grep -v "hata \[\]" | head
echo "== plan-denet"; for p in ana ek; do python3 -I $R/tools/audit/plan-denet.py dok_$p.json | tail -4; done
echo "== kart"; for p in ana ek; do python3 -I kart_denet.py sema_$p.json | head -8 | cut -c1-240; done
echo "== tier"; for p in ana ek; do python3 -I tier_denet.py sema_$p.json | tail -n +2 | grep -c "" ; done
echo "== maden"; python3 -I maden_denet.py | grep -v "^ham verim\|^\[" 
echo "== denge"; python3 -I denge_denet.py | tail -n +2
echo "== çıktı"; python3 -I cikti_denet.py | grep -v "MAM ister\|^  ek\|^   not"
