# usage: par.sh test1 test2 ... : her dosya ayrı süreçte, en çok 2 aynı anda
cd /home/user/Satisfactory
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'o=$(node --test tests/{}.test.js 2>&1); echo "{} $(echo "$o" | grep -E "^# (pass|fail)" | tr "\n" " ")"; echo "$o" | grep -E "^ *not ok" | head -8'
