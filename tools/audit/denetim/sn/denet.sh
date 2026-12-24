#!/bin/bash
# Bir senaryonun bütün denetimleri: bash denet.sh <ad...>
cd @DENET@; R=/home/user/Satisfactory
for p in "$@"; do echo "#### $p"; python3 -I $R/tools/audit/plan-denet.py dok_$p.json 2>&1 | tail -12 | cut -c1-420; echo "-- kart"; python3 -I kart_denet.py sema_$p.json 2>&1 | head -9 | cut -c1-260; for d in maden denge insaat sira; do echo "-- $d"; python3 -I ${d}_denet.py $p 2>&1 | grep -v "^ham verim\|^\[\|^bant \|^{" | tail -9 | cut -c1-260; done; done
