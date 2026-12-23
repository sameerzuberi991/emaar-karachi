#!/bin/zsh
# Quick low-resolution set for building the site.
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender; export DRAFT=1
run() { "$B" -b --factory-startup -P "$@" 2>&1 | grep -E --line-buffered "RENDER|MAP|Error|Traceback"; }
run scripts/film.py -- map
jobs=(); for r in living kitchen bedroom balcony dining; do for t in 1 3 2 0; do jobs+=($r:$t); done; done
run scripts/interior.py -- 2048 20 draft/panos $jobs
STEP=3 run scripts/interior.py -- 720 16 draft/tour tour
STEP=5 run scripts/film.py -- film
run scripts/film.py -- views
STEP=5 run scripts/film.py -- fly
echo DRAFT-DONE
