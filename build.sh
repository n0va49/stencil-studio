#!/usr/bin/env bash
# Baut Stencil-Studio-Setup.exe (Windows-Installer). Läuft unter Linux ohne Wine.
# Voraussetzung: einmal "npm ci" bzw. "npm install" ausgeführt; Version steht in package.json.
set -e
cd "$(dirname "$0")"
VER=$(node -p "require('./package.json').version")
npx electron-builder --win --x64 --dir
NSIS="$HOME/.cache/electron-builder/nsis/nsis-3.0.4.1"
if [ ! -d "$NSIS" ]; then
  # electron-builder lädt dabei die NSIS-Werkzeuge; der anschließende Wine-Fehler ist erwartet
  npx electron-builder --win nsis --x64 || true
fi
[ -d "$NSIS" ] || { echo "NSIS-Werkzeuge fehlen"; exit 1; }
NSISDIR="$NSIS" "$NSIS/linux/makensis" -V2 -DVER="$VER" installer.nsi
echo "Fertig: dist/Stencil-Studio-Setup.exe (Version $VER)"
