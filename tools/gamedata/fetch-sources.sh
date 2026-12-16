#!/usr/bin/env bash
# Oyun verisi türevlerini indirir (ham oyun dosyası değildir). Kaynak: rockfactory/satisfactory-logistics (MIT),
# bu veri oyunun Docs.json dosyasından üretilmiş. Çıktı: $1 (varsayılan .cache/rf), repoya girmez.
set -e
D="${1:-.cache/rf}"; mkdir -p "$D"
B=https://raw.githubusercontent.com/rockfactory/satisfactory-logistics/main/src/recipes
for f in FactoryRecipes FactoryItems FactoryBuildings FactorySchematics WorldResourceNodes; do
  curl -fsS -m 60 -o "$D/$f.json" "$B/$f.json"; echo "$f $(wc -c <"$D/$f.json")"
done
