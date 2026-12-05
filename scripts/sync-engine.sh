#!/bin/sh
# 把小怪獸 mod 的畫圖引擎（純函式，不含個人資料）複製進來，網頁跟終端機畫的一模一樣
set -e
M="$HOME/.claude/mods/board-critter-term/hooks"
D="$(dirname "$0")/../src/engine"
mkdir -p "$D"
for f in sprites.ts acts.ts events.ts places.ts places-taipei.ts places-taipei2.ts places-world.ts critter.ts almanac.ts; do cp "$M/$f" "$D/$f"; done
cp "$HOME/.claude/mods/board-critter-term/voice/lines/"*.wav "$(dirname "$0")/../site/assets/voice/"
echo "已同步引擎"
