"""Which sign-in the tool's background Claude Code runs use.

When a Claude chat starts the studio, the chat hands down its own temporary
sign-in settings. Those belong to that chat and can be refused for the tool's
own runs. So the tool drops them and uses the sign-in saved on this Mac
(the one "claude" in Terminal uses). If only the chat's sign-in works on a
Mac, the connection check switches back to it and remembers that choice."""
import os,shutil,glob
from pathlib import Path
MODE=Path(__file__).resolve().parent/'.claude-signin'
SAVED={}
WHERE=['']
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
def locate():
    """Make sure a "claude" command can be found. Looks in the usual install
    folders first, then at the copy the Claude desktop app keeps for itself.
    Returns 'path', 'app' or '' (not found)."""
    if shutil.which('claude'):WHERE[0]=WHERE[0] or 'path';return WHERE[0]
    home=str(Path.home())
    for d in(home+'/.local/bin',home+'/.claude/local','/opt/homebrew/bin','/usr/local/bin',home+'/.npm-global/bin'):
        if os.access(d+'/claude',os.X_OK):os.environ['PATH']=d+os.pathsep+os.environ.get('PATH','');return 'path'
    base=home+'/Library/Application Support/Claude/'
    hits=[f for pat in('claude-code/*/*/claude.app/Contents/MacOS/claude','claude-code/*/claude.app/Contents/MacOS/claude','claude-code-fixed/*/claude.app/Contents/MacOS/claude') for f in glob.glob(base+pat) if os.access(f,os.X_OK)]
    if hits:
        best=max(hits,key=os.path.getmtime);os.environ['PATH']=os.path.dirname(best)+os.pathsep+os.environ.get('PATH','');WHERE[0]='app';return 'app'
    return ''
def login_script():
    """A small Terminal script that runs Claude Code's own sign-in. The person
    signs in themselves; the tool never sees the password."""
    locate();cli=shutil.which('claude')
    if not cli:return None
    f=Path(__file__).resolve().parent/'.claude-signin.command'
    f.write_text('#!/bin/zsh\nclear\necho "Signing in to Claude Code for SEO Studio..."\n"'+cli+'" auth login\necho\necho "Done. Go back to SEO Studio and press Check again. You can close this window."\n');f.chmod(0o755);return f
def start():
    locate();use_saved()
    try:
        if MODE.exists() and MODE.read_text().strip()=='chat':use_chat()
    except Exception:pass
