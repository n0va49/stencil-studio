#!/usr/bin/env bash
# Baut Stencil-Studio-Setup.exe (Windows-Installer). Läuft unter Linux ohne Wine.
# Voraussetzung: einmal "npm install" ausgeführt; Version steht in package.json.
set -e
cd "$(dirname "$0")"
VER=$(node -p "require('./package.json').version")
npx electron-builder --win --x64 --dir
NSIS=$(ls -d "$HOME"/.cache/electron-builder/nsis/nsis-3.0.4.1)
NSISDIR="$NSIS" "$NSIS/linux/makensis" -V2 -DVER="$VER" installer.nsi
echo "Fertig: dist/Stencil-Studio-Setup.exe (Version $VER)"
