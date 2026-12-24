#!/bin/bash
# yapay haritalı senaryolar: bash kosk.sh <liste>   satır: ad|tur|js|sav|karis|once|mult
cd @DENET@; export NODE_PATH=$(npm root -g)
xargs -d '\n' -P 4 -I{} bash -c 'IFS="|" read -r ad tur js sav karis once mult <<< "$1"; export KARIS=$karis; [ -n "$once" ] && export ONCE=$once; [ -n "$mult" ] && export MULT="$mult"; timeout 900 node senaryo.cjs "$ad" "$tur" "$js" $sav > sn/$ad.log 2>&1; echo "$ad bitti $?"' _ {} < "$1"
