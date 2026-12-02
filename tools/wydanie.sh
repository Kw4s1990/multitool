#!/bin/bash
# Wydanie nowej wersji: buduje skrypt z części, sprawdza numery wersji, puszcza testy i robi paczki do dist/.
# Użycie: bash tools/wydanie.sh            (wersja z nagłówka @version)
#         bash tools/wydanie.sh --bez-testow
set -e; cd "$(dirname "$0")/.."
node tools/zbuduj.js            # składa skrypt z src/czesci/ (sprawdza też @version = wersja zapasowa w SCRIPT_VERSION)
F=OGame_Live_Monitor_PRO.user.js
V=$(grep -m1 '^// @version' $F | awk '{print $3}')
git rev-parse -q --verify "refs/tags/v$V" >/dev/null && { echo "✖ tag v$V już istnieje — podbij wersję"; exit 1; }
[ "$1" = "--bez-testow" ] || node tests/run.js
mkdir -p dist; N=OGame_Live_Monitor_PRO-$V
cp $F dist/$N.user.js; (cd dist && rm -f $N.zip && zip -q $N.zip $N.user.js)
L=$(wc -l < $F); H=$(( (L+1)/2 )); head -n $H $F > dist/$V-czesc1-z-2.txt; tail -n +$((H+1)) $F > dist/$V-czesc2-z-2.txt
cat dist/$V-czesc1-z-2.txt dist/$V-czesc2-z-2.txt | cmp - $F
node tools/wariant-github.js >/dev/null; echo "✔ Wariant GitHub → dist-gh/ (wydanie: git tag v$V && git push origin v$V)"
echo "✔ Paczki $V ($L linii) → dist/$N.zip oraz 2 części .txt"
