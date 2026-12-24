#!/bin/bash
# senaryoları 4'lü koşturur: bash kos.sh <liste> [ad deseni]
cd @DENET@; export NODE_PATH=$(npm root -g)
grep -E "${2:-.}" "$1" | xargs -d '\n' -P 4 -I{} bash -c 'IFS="|" read -r ad tur js sav <<< "$1"; timeout 900 node senaryo.cjs "$ad" "$tur" "$js" $sav > sn/$ad.log 2>&1; echo "$ad bitti $?"' _ {}
