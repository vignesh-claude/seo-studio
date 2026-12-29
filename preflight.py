"""Connection check for SEO Studio: run before onboarding a client on a new machine.
Light checks are instant; deep=True also makes one small Claude call and one Google Ads lookup."""
import re,json,os,shutil,subprocess,sys,time,urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parent
SEEN=ROOT/'.preflight.json'
def passed():
    try:
        j=json.loads(SEEN.read_text());return time.time()-j['time']<7*86400
    except Exception:return False
PART={}
def row(key,name,state,detail,fix='',need='required'):return dict(key=key,name=name,state=state,detail=detail,fix=fix,need=need)
def run(deep=False):
    out=[]
    v=sys.version_info
    out.append(row('python','Python 3.9 or newer','ok' if v>=(3,9) else 'fail',f'Python {v.major}.{v.minor}.{v.micro}','Install Python from python.org.'))
    writable=True
    try:
        for d in ('clients','research'):
            (ROOT/d).mkdir(exist_ok=True);t=ROOT/d/'.write-test';t.write_text('x');t.unlink()
    except Exception:writable=False
    out.append(row('folder','Project folder is writable','ok' if writable else 'fail',str(ROOT),'Move the folder somewhere you can write, such as Desktop or Documents.'))
    try:
        import socket;socket.create_connection(('www.google.com',443),timeout=8).close();net=True
    except Exception:net=False
    out.append(row('internet','Internet connection','ok' if net else 'fail','Reached google.com' if net else 'Could not reach google.com','Check the network or VPN.'))
    import claude_env;where=claude_env.locate();cli=shutil.which('claude')
    if not cli:out.append(row('claude','Claude Code installed','fail','Claude Code was not found on this Mac','Install the Claude desktop app (or Claude Code from claude.com/claude-code), open it once, then press Check again.'))
    else:
        try:ver=subprocess.run([cli,'--version'],capture_output=True,text=True,timeout=15).stdout.strip().splitlines()[0]
        except Exception:ver='version unknown'
        out.append(row('claude','Claude Code installed','ok',ver+(' (the copy inside the Claude app)' if where=='app' else '')))
        if deep in (True,'claude'):
            try:
                import claude_env
                def ask():
                    r=subprocess.run([cli,'-p','Reply with the single word OK.','--model',os.environ.get('STUDIO_FAST_MODEL','claude-haiku-5-5'),'--output-format','json','--tools','','--strict-mcp-config','--no-session-persistence'],capture_output=True,text=True,timeout=90)
                    try:j=json.loads(r.stdout or '{}')
                    except Exception:j={}
                    return r.returncode==0 and not j.get('is_error') and 'ok' in str(j.get('result','')).lower(),str(j.get('result') or r.stderr or 'No answer')
                # First the sign-in saved on this Mac, then the one the chat handed down.
                claude_env.use_saved();good,why=ask();how='saved sign-in on this Mac'
                if good:claude_env.remember('saved')
                elif claude_env.SAVED:
                    claude_env.use_chat();good,why2=ask();how='sign-in from the Claude chat'
                    if good:claude_env.remember('chat')
                    else:claude_env.use_saved()
                login=False;low=why.lower();fix='Press the button, sign in in the Terminal window that opens, then press Check again. Or open Terminal yourself, run "claude", type /login and sign in with an account that has Claude Code access. Then press Check again.'
                if good:detail='Claude answered ('+how+')'
                elif any(w in low for w in('401','authenticat','token','login','log in','sign in','credential','api key')):detail='One sign-in needed. Your Claude chat is signed in, but programs it starts cannot use that sign-in, so the tool needs its own.';login=True
                elif any(w in low for w in('limit','quota','credit','billing','429')):detail='Claude Code is signed in, but the account has hit its usage limit.';fix='Wait for the limit to reset or switch to an account with usage left, then press Check again.'
                else:detail=why[:160]
                out.append(row('claude_login','Claude account signed in and answering','ok' if good else 'fail',detail,fix));out[-1]['login']=login
            except Exception as e:out.append(row('claude_login','Claude account signed in and answering','fail',str(e)[:160],'Open Terminal, run "claude" and sign in. Then press Check again.'))
        else:out.append(row('claude_login','Claude account signed in and answering','unknown','Not tested yet','Press "Run full check".'))
    try:
        import ads_volume
        try:
            ads_volume.config();src='ads-config.json' if ads_volume.CONF.exists() else 'GOOGLE_ADS_* keys';have=True;miss=''
        except Exception as e:
            have=False;miss=str(e)[:200];signin=False
            # Before saying "not connected", look for credentials already on this Mac.
            try:
                import ads_connect
                vals,_=ads_connect.found();st=ads_connect.status();need=st['missing']
                if not need:
                    ads_connect.save(vals);ads_volume.config();src='keys found on this Mac';have=True;miss='';ads_connect.tidy()
                elif st['can_signin'] and 'developer_token' in need:miss='Your Google sign-in file was found on this Mac. Still needed: the agency Google Ads developer token. Press Connect to add it and sign in with Google.'
                elif st['can_signin']:miss='One step left: sign in with Google, using the Gmail that can open the Google Ads account.';signin=True
                else:miss='No Google sign-in file was found on this Mac. Put the client_secret file from Google Cloud in Downloads or the tool folder, then press Check again, or press Connect.'
            except Exception:pass
        if not have:out.append(row('ads','Google Ads API keys (search volumes)','fail',miss,'Copy ads-config.example.json to ads-config.json in this folder and fill the five values. Each person needs their own; keys are never shipped in the zip.','needed for volumes'));out[-1]['signin']=bool(locals().get('signin'))
        if not have:
            try:
                import ads_connect as _ac;_t=_ac.team()
                if _t:out[-1]['team_url']=_t['pick'];out[-1]['team_name']=_t['name'];out[-1]['detail']='Not connected yet. Press the button and choose your '+(_t['domain'] or _t['name'])+' Google account. A personal Gmail will be refused.'
            except Exception:pass
        elif deep in (True,'ads'):
            try:
                found,_=ads_volume.volumes(['crm software'],'United States','English');n=next(iter(found.values()),None) if found else None
                out.append(row('ads','Google Ads API keys (search volumes)','ok' if found else 'fail',f'Live lookup worked ({src})' if found else 'Keys found but the lookup returned nothing','Check the developer token is approved and the customer ID is right.','needed for volumes'))
            except Exception as e:out.append(row('ads','Google Ads API keys (search volumes)','fail',str(e)[:200],'Check the developer token, refresh token and customer ID in ads-config.json.','needed for volumes'))
        else:out.append(row('ads','Google Ads API keys (search volumes)','unknown',f'Keys found in {src}; not tested yet','Press "Run full check".','needed for volumes'))
    except Exception as e:out.append(row('ads','Google Ads API keys (search volumes)','fail',str(e)[:160],'ads_volume.py is missing from the folder.','needed for volumes'))
    # Chrome: is Claude's Chrome connection installed, and is Chrome open? Session: was a Claude Code chat on this folder active recently?
    hosts=Path.home()/'Library/Application Support/Google/Chrome/NativeMessagingHosts'
    linked=any(hosts.glob('com.anthropic.claude*')) if hosts.is_dir() else False
    try:running=subprocess.run(['pgrep','-x','Google Chrome'],capture_output=True,timeout=5).returncode==0
    except Exception:running=False
    if linked and running:out.append(row('chrome','Claude in Chrome connected','ok','Extension linked and Chrome is open','','needed for AI answers'))
    elif linked:out.append(row('chrome','Claude in Chrome connected','fail','Chrome is not open','Open Google Chrome, then press Check again.','needed for AI answers'))
    else:out.append(row('chrome','Claude in Chrome connected','fail','The Claude extension is not linked to Chrome on this Mac','Install the Claude extension in Chrome and connect it to Claude Code, then press Check again.','needed for AI answers'))
    # Any Claude Code chat active on this Mac in the last hour counts: the chat that started the studio may be open on another folder.
    live=False
    try:live=any(time.time()-x.stat().st_mtime<3600 for x in (Path.home()/'.claude/projects').glob('*/*.jsonl'))
    except Exception:pass
    if live:out.append(row('session','Claude Code chat open','ok','A Claude Code chat is active on this Mac','','needed for AI answers'))
    else:out.append(row('session','Claude Code chat open','fail','No Claude Code chat has been active in the last hour','Open Claude Code, say hello in any chat, then press Check again.','needed for AI answers'))
    # Step-by-step checks: a result from the last two minutes fills in for a step not re-run in this call.
    for i,r in enumerate(out):
        if r['key'] in ('claude_login','ads'):
            if r['state'] in ('ok','fail') and not (r['key']=='ads' and 'not tested' in r['detail']):PART[r['key']]=(time.time(),r)
            elif r['state']=='unknown' and r['key'] in PART and time.time()-PART[r['key']][0]<120:out[i]=PART[r['key']][1]
    bad=[r for r in out if r['state']=='fail' and r['need']=='required']
    res=dict(rows=out,ready=not bad,deep=bool(deep),checked=time.strftime('%Y-%m-%d %H:%M'))
    # A full check that passed is remembered for a week, so the check screen only opens when it is needed.
    if deep and not bad and not any(r['state']=='unknown' for r in out):
        try:SEEN.write_text(json.dumps(dict(time=time.time(),ads=next(r['state'] for r in out if r['key']=='ads'))))
        except Exception:pass
    res['passed']=passed()
    return res
if __name__=='__main__':
    res=run(deep='--quick' not in sys.argv)
    mark={'ok':'PASS  ','fail':'FAIL  ','unknown':'?     ','manual':'MANUAL'}
    for r in res['rows']:
        print(mark[r['state']],r['name'],'-',r['detail'])
        if r['state'] in('fail','manual'):print('        Fix:',r['fix'])
    print('\nReady to onboard a client.' if res['ready'] else '\nNot ready: fix the FAIL lines above.')
