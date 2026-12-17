#!/bin/sh
# 하위 에이전트가 다음 요청을 기다렸다가 받아 가는 곳. 9분 동안 요청이 없으면 NO REQUEST를 알린다.
cd "$(dirname "$0")/queue" || exit 1
end=$(( $(date +%s) + 540 ))
while [ "$(date +%s)" -lt "$end" ]; do
  for f in req-*.txt; do
    [ -f "$f" ] || continue
    w="work-${f#req-}"
    mv "$f" "$w" 2>/dev/null && { cat "$w"; exit 0; }
  done
  sleep 0.4
done
echo "NO REQUEST"
