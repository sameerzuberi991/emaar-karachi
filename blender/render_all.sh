#!/bin/zsh
# Final-quality render of every asset (hours). Safe to stop and re-run: finished frames are skipped.
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender
run() { "$B" -b --factory-startup -P "$@" 2>&1 | grep -E --line-buffered "RENDER|MAP|Error|Traceback"; }
# refresh the website with whatever is finished
site() { (cd ../web && PATH="/opt/homebrew/bin:$PATH" npm run -s media); }
run scripts/film.py -- map
run scripts/film.py -- views; site
run scripts/film.py -- stills; site
jobs=(); for r in living kitchen bedroom balcony dining; do for t in 1 3 2 0; do jobs+=($r:$t); done; done
run scripts/interior.py -- 4096 40 panos $jobs; site
run scripts/interior.py -- 1440 40 tour tour; site
# every second frame first, so the site can use final quality early
run scripts/film.py -- film 2; site
STEP=2 run scripts/film.py -- fly; site
run scripts/film.py -- film 1; site
run scripts/film.py -- fly; site
echo ALL-RENDERS-DONE
