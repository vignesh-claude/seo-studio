"""Connect Google Ads without pasting keys.
1. Reuse credentials already on this machine, looking only in the standard places Google's own tools use.
2. Get the refresh token with Sign in with Google (the person approves on Google's page).
3. Read the customer ID from the signed-in account.
Values are written to ads-config.json and are never sent to the browser."""
import json,os,re,secrets,time,urllib.parse,urllib.request
from pathlib import Path
import ads_volume as A
KEYS=['developer_token','client_id','client_secret','refresh_token','customer_id','login_customer_id']
SCOPE='https://www.googleapis.com/auth/adwords'
STATE={}
def _yaml(p):
    out={}
    for line in p.read_text(errors='ignore').splitlines():
        m=re.match(r'\s*([a-z_]+)\s*:\s*["\']?([^"\'#\s]+)',line)
        if m and m.group(1) in KEYS and 'INSERT' not in m.group(2):out[m.group(1)]=m.group(2)
    return out
def _client(p):
    j=json.loads(p.read_text());b=j.get('installed') or j.get('web') or {}
    return {k:b[k] for k in ('client_id','client_secret') if b.get(k)}
def sources():
    out=[]
    def add(label,fn):
        try:
            v={k:str(x).strip() for k,x in (fn() or {}).items() if k in KEYS and str(x).strip()}
            if v:out.append((label,v))
        except Exception:pass
    if A.CONF.exists():add('ads-config.json in the studio folder',lambda:json.loads(A.CONF.read_text()))
    add('GOOGLE_ADS settings on this Mac',A.from_env)
    # The agency's shared values, handed out privately with the team zip (never in the public repo).
    t=A.CONF.parent/'team-ads.json'
    if t.exists():add('the team file that came with the tool',lambda:json.loads(t.read_text()))
    # The same file, downloaded with the "Use team connection" button (browsers may name it "team-ads (1).json").
    for folder,name in download_dirs():
        try:files=sorted(folder.glob('team-ads*.json'),key=lambda f:f.stat().st_mtime,reverse=True)
        except Exception:files=[]
        for f in files[:3]:add('the team connection file in '+name,lambda f=f:json.loads(f.read_text()))
    y=Path.home()/'google-ads.yaml'
    if y.exists():add('google-ads.yaml in your home folder',lambda:_yaml(y))
    # The file Google Cloud gives for an OAuth client, wherever people usually leave it (one folder deep at most).
    for folder,name in ((A.CONF.parent,'the studio folder'),(A.CONF.parent.parent,'the folder above the studio'),(Path.home()/'Downloads','Downloads'),(Path.home()/'Desktop','Desktop'),(Path.home()/'Documents','Documents'),(Path.home(),'your home folder')):
        try:files=sorted(folder.glob('client_secret*.json'))+sorted(folder.glob('credentials*.json'))+(sorted(folder.glob('*/client_secret*.json')) if folder!=Path.home() else [])
        except Exception:files=[]
        for f in files[:6]:add('client_secret file in '+name,lambda f=f:_client(f))
    return out
def found():
    vals,where={},{}
    for label,v in sources():
        for k,x in v.items():
            if k not in vals:vals[k]=x;where[k]=label
    return vals,where
def status():
    vals,where=found()
    return dict(have=where,missing=[k for k in A.NEEDED if k not in vals],can_signin=all(k in vals for k in ('client_id','client_secret')),places=['ads-config.json in the studio folder','GOOGLE_ADS settings in a .env file','google-ads.yaml in your home folder','client_secret*.json in Downloads or Desktop'])
def save(new):
    old=json.loads(A.CONF.read_text()) if A.CONF.exists() else {}
    old.update({k:str(v).strip() for k,v in new.items() if k in KEYS and str(v).strip()})
    t=A.CONF.with_suffix('.tmp');t.write_text(json.dumps(old,indent=1));os.chmod(t,0o600);t.replace(A.CONF)
    A._token.update(value='',until=0)
def use_found():
    vals,_=found();save(vals);return status()
def start(host,email=''):
    vals,_=found()
    if not vals.get('client_id'):raise ValueError('No OAuth client found on this Mac yet.')
    s=secrets.token_urlsafe(24);STATE.clear();STATE[s]=time.time()
    q=dict(client_id=vals['client_id'],redirect_uri='http://'+host+'/oauth/done',response_type='code',scope=SCOPE,access_type='offline',prompt='consent',state=s)
    if email and re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email):q['login_hint']=email
    return 'https://accounts.google.com/o/oauth2/v2/auth?'+urllib.parse.urlencode(q)
def customers(vals):
    token=A.access_token(vals);last=None
    for v in ([A._version['v']] if A._version['v'] else ['v%d'%n for n in range(26,17,-1)]):
        try:
            req=urllib.request.Request(f'https://googleads.googleapis.com/{v}/customers:listAccessibleCustomers',headers={'Authorization':'Bearer '+token,'developer-token':vals['developer_token']})
            with urllib.request.urlopen(req,timeout=40,context=A.tls()) as r:return [x.split('/')[-1] for x in json.loads(r.read()).get('resourceNames',[])]
        except Exception as e:last=e
    raise last
def finish(host,code,state):
    if state not in STATE or time.time()-STATE.pop(state)>900:raise ValueError('This sign-in link has expired. Start again from the studio.')
    vals,_=found()
    out=A.post('https://oauth2.googleapis.com/token',dict(client_id=vals['client_id'],client_secret=vals['client_secret'],code=code,grant_type='authorization_code',redirect_uri='http://'+host+'/oauth/done'),{},form=True)
    if not out.get('refresh_token'):raise ValueError('Google did not return a refresh token. Remove the studio under myaccount.google.com/permissions and sign in again.')
    vals['refresh_token']=out['refresh_token'];save(vals);note=''
    if not vals.get('customer_id') and vals.get('developer_token'):
        try:
            ids=customers(vals)
            if ids:save(dict(customer_id=ids[0]));note='' if len(ids)==1 else f' This Gmail can see {len(ids)} Google Ads accounts; the first one was chosen. Change customer_id in ads-config.json to use another.'
        except Exception as e:note=' Signed in, but the Google Ads account could not be read: '+str(e)[:140]
    return 'Google Ads is connected.'+note

def team():
    """Where the team's shared Google Ads connection file can be downloaded, if the team set one."""
    try:
        d=json.loads((A.CONF.parent/'team.json').read_text());u=str(d.get('ads_file_url') or '')
        if not u.startswith('https://'):return None
        # When the browser's first Google account is a personal one, Drive refuses with a 403. The "pick" address
        # lets the person choose their team account first, then carries on to the download.
        import urllib.parse;dom=str(d.get('domain') or '')
        pick='https://accounts.google.com/AccountChooser?'+urllib.parse.urlencode(dict([('continue',u)]+([('hd',dom)] if dom else [])))
        return {'url':u,'pick':pick,'name':str(d.get('name') or 'team'),'domain':dom}
    except Exception:return None

def tidy():
    """After the connection is saved in the studio folder, move the downloaded team file out of Downloads to the Trash,
    so a copy of the connection is not left lying around."""
    import shutil,time
    try:
        for f in (Path.home()/'Downloads').glob('team-ads*.json'):
            try:shutil.move(str(f),str(Path.home()/'.Trash'/(f.stem+'-'+time.strftime('%H%M%S')+f.suffix)))
            except Exception:pass
    except Exception:pass

def download_dirs():
    """Where a browser may have saved the team file: the usual folders plus any download folder set in Chrome, Edge, Brave or Arc."""
    h=Path.home();out=[(h/'Downloads','Downloads'),(h/'Desktop','Desktop'),(h/'Documents','Documents'),(h,'your home folder')]
    seen={str(f) for f,_ in out}
    for app in('Google/Chrome','Microsoft Edge','BraveSoftware/Brave-Browser','Arc/User Data'):
        try:
            for pref in (h/'Library/Application Support'/app).glob('*/Preferences'):
                try:
                    d=(json.loads(pref.read_text(errors='ignore')).get('download') or {}).get('default_directory')
                    if d and d not in seen and Path(d).is_dir():seen.add(d);out.append((Path(d),'your browser download folder'))
                except Exception:pass
        except Exception:pass
    return out
def blocked():
    """True when macOS is not letting the studio look inside Downloads (a privacy setting), so a downloaded file cannot be seen."""
    try:next(iter((Path.home()/'Downloads').iterdir()),None);return False
    except PermissionError:return True
    except Exception:return False
def take_team_file(text):
    """The person chose the team file themselves on the card: keep it in the studio folder."""
    try:d=json.loads(text)
    except Exception:raise ValueError('That is not the team connection file. Choose the file named team-ads.json.')
    v={k:str(x).strip() for k,x in (d.items() if isinstance(d,dict) else []) if k in KEYS and str(x).strip()}
    if 'developer_token' not in v:raise ValueError('That is not the team connection file. Choose the file named team-ads.json.')
    t=A.CONF.parent/'team-ads.json';t.write_text(json.dumps(v,indent=1));t.chmod(0o600)
