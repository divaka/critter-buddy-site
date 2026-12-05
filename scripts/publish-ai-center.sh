#!/bin/bash
# 打包後複製到 AI 中心 software/critter/（網址 knowmad-tw.github.io/knowmad_ai_center/software/critter/）
# 之後到 AI 中心 repo 只 commit software/critter 再推（推之前切 gh 帳號到 Knowledge-Knowmad）
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
DEST="$HOME/Documents/Claude/ai_Projects/知識遊牧 AI 中心｜knowmad_ai_center/software/critter"
mkdir -p "$DEST"
rsync -a --delete --exclude robots.txt site/ "$DEST/"
echo "已複製到 $DEST"
