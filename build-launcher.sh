#!/bin/zsh
set -e
cd "${0:A:h}"
app="$HOME/Desktop/PipeRocket SEO Studio.app"
if [[ -e "$app" ]]; then echo 'Launcher already exists'; exit 1; fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
osacompile -o "$tmp/PipeRocket SEO Studio.app" -e "do shell script quoted form of \"$PWD/Open SEO Studio.command\""
mkdir "$tmp/PipeRocket.iconset"
DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib python3 - "$tmp/PipeRocket.iconset" <<'PY'
import sys,cairosvg,re
from pathlib import Path
import base64
logo=base64.b64encode(Path('piperocket-logo.png').read_bytes()).decode()
svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 120 120"><clipPath id="tile"><rect x="6" y="6" width="108" height="108" rx="25"/></clipPath><g clip-path="url(#tile)"><rect width="120" height="120" fill="#F6F6F1"/><clipPath id="mark"><rect width="104" height="120"/></clipPath><image clip-path="url(#mark)" x="0" y="3" width="428" height="114" xlink:href="data:image/png;base64,'+logo+'"/></g></svg>'
for n in [16,32,128,256,512]:
 for k in [1,2]:
  f=Path(sys.argv[1])/('icon_%dx%d%s.png'%(n,n,'@2x' if k==2 else ''))
  cairosvg.svg2png(bytestring=svg.encode(),write_to=str(f),output_width=n*k,output_height=n*k)
PY
iconutil -c icns "$tmp/PipeRocket.iconset" -o "$tmp/PipeRocket SEO Studio.app/Contents/Resources/applet.icns"
codesign --force --sign - "$tmp/PipeRocket SEO Studio.app"
mv "$tmp/PipeRocket SEO Studio.app" "$app"
