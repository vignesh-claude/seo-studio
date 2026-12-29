"""Monthly search volume for a target country and language via the Google Ads API (Keyword Planner).

Credentials live only in ads-config.json next to this file (never sent anywhere except Google).
"""
import json,ssl,time,urllib.request,urllib.parse,urllib.error
from pathlib import Path

CONF=Path(__file__).resolve().parent/'ads-config.json'
NEEDED=['developer_token','client_id','client_secret','refresh_token','customer_id']
_token={'value':None,'until':0}
_version={'v':None}
_geo={}
_lang={}

ENV_FILES=[CONF.parent/'.env',Path.home()/'gojournal/pythonfiles/.env']
ENV_KEYS=dict(developer_token='GOOGLE_ADS_DEVELOPER_TOKEN',client_id='GOOGLE_ADS_CLIENT_ID',client_secret='GOOGLE_ADS_CLIENT_SECRET',refresh_token='GOOGLE_ADS_REFRESH_TOKEN',customer_id='GOOGLE_ADS_CUSTOMER_ID',login_customer_id='GOOGLE_ADS_LOGIN_CUSTOMER_ID')

def from_env():
    """The same GOOGLE_ADS_* keys the SaaS SEO kit uses: process environment first, then the env files."""
    import os
    values={k:os.environ.get(v,'') for k,v in ENV_KEYS.items()}
    for path in ENV_FILES:
        if not path.is_file():continue
        for line in path.read_text(encoding='utf8',errors='ignore').splitlines():
            name,sep,value=line.strip().partition('=')
            name=name.replace('export ','').strip()
            for k,v in ENV_KEYS.items():
                if sep and name==v and not values[k]:values[k]=value.strip().strip('"').strip("'")
    return values

def config():
    c=json.loads(CONF.read_text()) if CONF.exists() else from_env()
    missing=[k for k in NEEDED if not str(c.get(k,'')).strip()]
    if missing:
        raise ValueError('Google Ads is not connected yet. Missing: '+', '.join(missing)+'. Fill ads-config.json or set the GOOGLE_ADS_* keys.')
    c['customer_id']=''.join(ch for ch in str(c['customer_id']) if ch.isdigit())
    # The kit sends the same account as login-customer-id; do the same unless one is given.
    c['login_customer_id']=''.join(ch for ch in str(c.get('login_customer_id') or c['customer_id']) if ch.isdigit())
    return c

def tls():
    # python.org builds ship without system roots: use certifi when present, else the macOS bundle.
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else ssl.create_default_context()

def post(url,data,headers,form=False):
    body=urllib.parse.urlencode(data).encode() if form else json.dumps(data).encode()
    req=urllib.request.Request(url,body,dict(headers,**{'Content-Type':'application/x-www-form-urlencoded' if form else 'application/json'}),method='POST')
    try:
        with urllib.request.urlopen(req,timeout=60,context=tls()) as r:return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raw=e.read().decode('utf8','ignore')
        try:detail=json.loads(raw)
        except ValueError:detail={}
        message=(detail.get('error') or {}).get('message') if isinstance(detail.get('error'),dict) else detail.get('error_description') or detail.get('error')
        err=ValueError(message or f'HTTP {e.code}')
        err.code=e.code
        raise err

def access_token(c):
    if _token['value'] and _token['until']>time.time()+60:return _token['value']
    out=post('https://oauth2.googleapis.com/token',dict(client_id=c['client_id'],client_secret=c['client_secret'],refresh_token=c['refresh_token'],grant_type='refresh_token'),{},form=True)
    _token.update(value=out['access_token'],until=time.time()+int(out.get('expires_in',3600)))
    return _token['value']

def api(c,path,body):
    headers={'Authorization':'Bearer '+access_token(c),'developer-token':c['developer_token']}
    if c.get('login_customer_id'):headers['login-customer-id']=c['login_customer_id']
    versions=[_version['v']] if _version['v'] else [c['api_version']] if c.get('api_version') else ['v%d'%n for n in range(26,17,-1)]
    last=None
    for v in versions:
        try:
            out=post(f'https://googleads.googleapis.com/{v}/{path}',body,headers)
            _version['v']=v
            return out
        except ValueError as e:
            last=e
            if getattr(e,'code',0)==404 and not _version['v']:continue
            raise
    raise last or ValueError('No supported Google Ads API version found.')

def geo(c,market):
    key=market.strip().lower()
    if key in _geo:return _geo[key]
    out=api(c,'geoTargetConstants:suggest',{'locale':'en','locationNames':{'names':[market]}})
    options=[s['geoTargetConstant'] for s in out.get('geoTargetConstantSuggestions',[]) if s.get('geoTargetConstant')]
    pick=next((g for g in options if g.get('targetType')=='Country' and g.get('name','').lower()==key),None) or next((g for g in options if g.get('targetType')=='Country'),None)
    if not pick:raise ValueError(f'Google Ads could not match the country "{market}".')
    _geo[key]=pick['resourceName']
    return _geo[key]

def language(c,name):
    key=name.strip().lower()
    if not _lang:
        out=api(c,f"customers/{c['customer_id']}/googleAds:search",{'query':'SELECT language_constant.resource_name, language_constant.name, language_constant.code FROM language_constant'})
        for row in out.get('results',[]):
            lc=row['languageConstant']
            _lang[lc.get('name','').lower()]=lc['resourceName']
            _lang[lc.get('code','').lower()]=lc['resourceName']
    if key not in _lang:raise ValueError(f'Google Ads could not match the language "{name}".')
    return _lang[key]

def volumes(keywords,market,lang_name):
    """Return ({keyword: monthly searches}, skipped keywords, region label)."""
    c=config()
    place=geo(c,market);lang=language(c,lang_name)
    usable=[k for k in dict.fromkeys(keywords) if 0<len(k)<=80 and len(k.split())<=10]
    skipped=[k for k in dict.fromkeys(keywords) if k not in usable]
    found={}
    for i in range(0,len(usable),700):
        chunk=usable[i:i+700]
        out=api(c,f"customers/{c['customer_id']}:generateKeywordHistoricalMetrics",dict(keywords=chunk,geoTargetConstants=[place],language=lang,keywordPlanNetwork='GOOGLE_SEARCH',includeAdultKeywords=False))
        for row in out.get('results',[]):
            m=row.get('keywordMetrics') or {}
            found[' '.join(row.get('text','').lower().split())]=int(m.get('avgMonthlySearches') or 0)
    return found,skipped

def ideas(seeds,market,lang_name,per_call=8,max_calls=10):
    """Keyword Planner ideas for the seeds in the target country: {keyword: monthly searches}."""
    c=config()
    place=geo(c,market);lang=language(c,lang_name)
    seeds=[s for s in dict.fromkeys(' '.join(s.lower().split()) for s in seeds) if 0<len(s)<=80 and len(s.split())<=10]
    found={}
    for n,i in enumerate(range(0,len(seeds),per_call)):
        if n>=max_calls:break
        body=dict(language=lang,geoTargetConstants=[place],keywordPlanNetwork='GOOGLE_SEARCH',includeAdultKeywords=False,keywordSeed={'keywords':seeds[i:i+per_call]},pageSize=1000)
        out=api(c,f"customers/{c['customer_id']}:generateKeywordIdeas",body)
        for row in out.get('results',[]):
            m=row.get('keywordIdeaMetrics') or {}
            text=' '.join(row.get('text','').lower().split())
            if text:found[text]=max(found.get(text,0),int(m.get('avgMonthlySearches') or 0))
        if n:time.sleep(1.1)
    return found
