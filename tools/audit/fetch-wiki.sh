#!/usr/bin/env bash
# Wiki tarif tablosunu indirir (rec.json), pw.py ile wiki.json'a çevirir.
cd "$(dirname "$0")"
curl -sS -m 90 "https://satisfactory.wiki.gg/api.php?action=parse&page=Recipes&prop=text&format=json&formatversion=2" -o rec.json
python3 pw.py
