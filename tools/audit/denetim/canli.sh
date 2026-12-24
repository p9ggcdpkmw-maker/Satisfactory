#!/bin/bash
# Yayındaki dosyalar yerel commit ile aynı mı? (en çok ~55 sn dener)
cd /home/user/Satisfactory || exit 1
B=https://p9ggcdpkmw-maker.github.io/Satisfactory
F="planner/index.html planner/app.js planner/ficsit.css shared/core/lines.js shared/core/chain.js shared/core/infra.js shared/core/world.js shared/core/guide.js shared/core/roadmap.js shared/data/hazir-plan.js shared/data/ek-plan.js"
for i in 1 2 3 4 5; do bad=""; for f in $F; do a=$(git show HEAD:$f | sha1sum | cut -c1-40); b=$(curl -fsS --max-time 8 "$B/$f?t=$(date +%s)" | sha1sum | cut -c1-40); [ "$a" = "$b" ] || bad="$bad $f"; done; [ -z "$bad" ] && { echo "canlı = yerel ($(echo $F | wc -w) dosya)"; exit 0; }; sleep 8; done
echo "FARKLI:$bad"; exit 1
