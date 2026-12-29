#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/Library/Frameworks/Python.framework/Versions/3.13/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:18761/
ready() { curl --max-time 2 -fsS "${url}state" >/dev/null 2>&1 }
if ! ready; then
  py=""
  for c in python3.13 python3.12 python3.11 python3.10 python3 /usr/bin/python3 "$HOME/.local/bin/python3.13" "$HOME/.local/bin/python3.12" "$HOME/.local/bin/python3.11" "$HOME/.local/bin/python3.10" "$HOME/.local/bin/python3"; do
    if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys;sys.exit(sys.version_info<(3,9))' 2>/dev/null; then py="$c"; break; fi
  done
  if [[ -z "$py" ]]; then echo "SEO Studio needs Python 3.9 or newer (every Mac has it once the Xcode command line tools are installed: run "xcode-select --install"), or install Python from python.org, then open this again." >&2; exit 1; fi
  nohup "$py" server.py </dev/null >studio.log 2>&1 &!
  for i in {1..40}; do ready && break; sleep .25; done
fi
if ! ready; then echo "Could not start SEO Studio. Check studio.log." >&2; exit 1; fi
if [[ "$1" != "--check" ]]; then open "${url}#new"; fi
