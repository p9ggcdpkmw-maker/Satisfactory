#!/usr/bin/env bash
# Eşya sayfalarını wiki.gg'den yavaşça indirir (yığın boyutu için). Çıktı: $1 (varsayılan .cache/stacks), repoya girmez.
# Kaynak CC BY-SA; hız sınırı için istekler arası 2 sn, 429'da bekler.
set -u
D="${1:-.cache/stacks}"; mkdir -p "$D"
node -e '
const D=require("./shared/data/gamedata.js");
for (const [id,i] of Object.entries(D.items)) if (i.f==="Solid") console.log(id+"\t"+i.n.replace(/ /g,"_"));' | while IFS=$'\t' read -r id name; do
  [ -s "$D/h_$id.html" ] && continue
  for t in 1 2 3 4 5 6; do
    code=$(curl -sS -m 30 -L -o "$D/h_$id.html" -w '%{http_code}' "https://satisfactory.wiki.gg/wiki/$name")
    [ "$code" = 200 ] && break; rm -f "$D/h_$id.html"; sleep $((t*10))
  done; sleep 2
done
