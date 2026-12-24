#!/bin/bash
# usage: ship.sh "mesaj"
cd /home/user/Satisfactory || exit 1
git add -A -- shared planner tests HANDOFF.md && git commit -s -q -F - <<EOF && git push -q origin claude/keen-curie-i51rb3 && git fetch -q origin main && git merge-base --is-ancestor origin/main HEAD && git push -q origin claude/keen-curie-i51rb3:main
$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01HGMq2cTQPbqJ6jmrMihKzD
EOF
echo ship $?
