#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/Library/Frameworks/Python.framework/Versions/3.13/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:18761/
ready() { curl --max-time 2 -fsS "${url}state" >/dev/null 2>&1 }
if ! ready; then
  nohup python3 server.py </dev/null >studio.log 2>&1 &!
  for i in {1..40}; do ready && break; sleep .25; done
fi
if ! ready; then echo "Could not start SEO Studio. Check studio.log." >&2; exit 1; fi
if [[ "$1" != "--check" ]]; then open "${url}#new"; fi
