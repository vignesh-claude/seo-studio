"""Which sign-in the tool's background Claude Code runs use.

When a Claude chat starts the studio, the chat hands down its own temporary
sign-in settings. Those belong to that chat and can be refused for the tool's
own runs. So the tool drops them and uses the sign-in saved on this Mac
(the one "claude" in Terminal uses). If only the chat's sign-in works on a
Mac, the connection check switches back to it and remembers that choice."""
import os
from pathlib import Path
MODE=Path(__file__).resolve().parent/'.claude-signin'
SAVED={}
def _chat(k):return k.startswith(('CLAUDE_','CLAUDECODE')) or k in('ANTHROPIC_BASE_URL','ANTHROPIC_AUTH_TOKEN','USE_STAGING_OAUTH','USE_LOCAL_OAUTH')
def from_chat():return bool(SAVED) or any(_chat(k) for k in os.environ)
def use_saved():
    """Drop the chat's settings so child runs use this Mac's saved sign-in."""
    for k in [k for k in os.environ if _chat(k)]:SAVED[k]=os.environ.pop(k)
def use_chat():
    """Put the chat's settings back (only when the saved sign-in does not work)."""
    os.environ.update(SAVED)
def remember(mode):
    try:
        if mode=='chat':MODE.write_text('chat')
        elif MODE.exists():MODE.unlink()
    except Exception:pass
def start():
    use_saved()
    try:
        if MODE.exists() and MODE.read_text().strip()=='chat':use_chat()
    except Exception:pass
