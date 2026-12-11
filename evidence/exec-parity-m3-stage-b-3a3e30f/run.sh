#!/bin/bash
cd /tmp/ep3a
E=/var/tmp/m3-stage-b-3a3e30f
status=0
for recipe in MR RM; do
  for width in 400 1400; do
    date -u +"%FT%TZ start $recipe-$width" >> $E/timeline.txt
    W=$width H=850 EP_M3_MODE=matrix EP_M3_RECIPE=$recipe EP_M3_PLANT= \
      EP_M3_OUT=$E/m3-stage-b-$recipe-$width node tests/serve.js tests/v_exec_parity_m3.js > $E/$recipe-$width.log 2>&1
    rc=$?
    printf "%s-%s exit %s\n" "$recipe" "$width" "$rc" | tee -a $E/exits.txt
    date -u +"%FT%TZ end $recipe-$width" >> $E/timeline.txt
    if [ "$rc" -ne 0 ]; then status=1; fi
  done
done
echo $status > $E/aggregate.exit
