"""Second check of 'gap' pages: look for an existing page in the full sitemap, in section listings the sitemap misses, and at the obvious addresses."""
import re,html,urllib.request,concurrent.futures as cf
import site_map
import ssl
try:
    import certifi;CTX=ssl.create_default_context(cafile=certifi.where())
except Exception:CTX=ssl.create_default_context()
STOP={'the','a','an','for','in','of','and','to','with','software','tool','tools','app','platform','system','solution','page'}
slug=lambda t:re.sub(r'[^a-z0-9]+','-',t.lower()).strip('-')
toks=lambda t:[w for w in re.findall(r'[a-z0-9]+',t.lower()) if w not in STOP]
def status(url):
    """(final url, title) when the address really serves a page, else None."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers=site_map.UA),timeout=12,context=CTX) as r:
            if r.status!=200:return None
            body=r.read(200_000).decode('utf-8','replace');m=re.search(r'<title[^>]*>(.*?)</title>',body,re.S)
            return r.geturl(),html.unescape(m.group(1)).strip() if m else ''
    except Exception:return None
def listings(domain,paths,cap=25):
    """Links found on section index pages (blog, resources...) that sitemaps often leave out."""
    sections=[]
    for p in paths:
        top='/'+p.strip('/').split('/')[0]+'/'
        if re.match(r'^/(blog|resources|learn|compare|comparison|vs|alternatives|guides?|list)/$',top) and top not in sections:sections.append(top)
    for top in ('/blog/','/compare/','/alternatives/','/resources/'):
        if top not in sections:sections.append(top)
    found=set()
    def grab(path):
        try:page=site_map.get('https://'+domain+path,1_500_000)
        except Exception:return []
        return [u.split('#')[0].split('?')[0] for u in re.findall(r'href="((?:https?://[^"/]*'+re.escape(domain.replace('www.',''))+r')?/[^"]*)"',page)]
    with cf.ThreadPoolExecutor(6) as ex:
        for links in ex.map(grab,sections[:cap]):
            for u in links:
                found.add('/'+u.split('/',3)[3] if u.startswith('http') and u.count('/')>2 else u)
    return {u for u in found if u.startswith('/') and u!='/'}
def match(page,urls,brand):
    """A known address whose last part says the same thing as the keyword."""
    want=set(toks(page['keyword']));b=set(toks(brand))
    if not want:return None
    best=None;loose=None
    for u in urls:
        seg=[s for s in u.strip('/').split('/') if s]
        if not seg or re.match(r'^[a-z]{2}(-[a-z]{2})?$',seg[0]) or seg[0] in('videos','webinars','customers','city','middle-east','saudi-arabia','singapore'):continue
        have=set(toks(seg[-1].replace('-',' ')));folder=set(seg[:-1])
        if folder&{'alternatives','alternative'}:have|={'alternatives'}
        if folder&{'compare','comparison','vs'}:have|={'vs'}|b
        w={('alternatives' if x in('alternative','competitors') else x) for x in want};h={('alternatives' if x in('alternative','competitors') else x) for x in have}
        if w==h or (len(w)>=3 and w<=h and len(h)-len(w)<=1):
            if best is None or len(u)<len(best):best=u
        elif loose is None or len(u)<len(loose):
            # Same subject in other words (HRMS and HR software, top and best): still the same page.
            cw=canon(page['keyword']);ch=canon(seg[-1].replace('-',' '))
            if folder&{'alternatives','alternative'}:ch|={'alternatives'}
            if folder&{'compare','comparison','vs'}:ch|={'vs'}|canon(brand)
            if folder&{'list','lists'}:ch|={'best'}
            if cw and cw==ch:loose=u
    return best or loose
def recheck(c):
    """Upgrade gap pages to existing when a real page is found. Returns the list of upgrades."""
    domain=c['domain'];brand=(c.get('brand') or {}).get('company') or domain.split('.')[-2]
    urls=set(site_map.sitemap(domain,cap=8000))
    try:urls|={m.split(' | ')[0] for m in site_map.menu(domain)}
    except Exception:pass
    urls|=listings(domain,urls)
    prefixes=['/','/blog/','/compare/','/alternatives/','/list/','/resources/']
    gaps=[p for p in c['plan']['pages'] if not re.match(r'(?i)\s*(refresh|update|optimi[sz]e|expand|improve)',p.get('action',''))]
    found={}
    for p in gaps:
        u=match(p,urls,brand)
        if u:found[id(p)]=u
    def probe(p):
        k=p['keyword'];cands=[slug(k)]
        m=re.fullmatch(r'(.+?)\s+vs\.?\s+(.+)',k,re.I)
        if m:cands.append(slug(f'{m[2]} vs {m[1]}'))
        want=set(toks(k))
        for s in cands:
            for pre in prefixes:
                r=status('https://'+domain+pre+s+'/')
                if r and r[0].rstrip('/').endswith(s) and (not r[1] or want&set(toks(r[1]))):return '/'+r[0].split('/',3)[3]
        return None
    rest=[p for p in gaps if id(p) not in found]
    if status('https://'+domain+'/zz-no-such-page-check-9a1/'):rest=[]  # the site answers 200 for anything, so probing proves nothing
    with cf.ThreadPoolExecutor(8) as ex:
        for p,u in zip(rest,ex.map(probe,rest)):
            if u:found[id(p)]=u
    host='https://'+domain
    out=[]
    for p in gaps:
        if id(p) in found:
            out.append(dict(keyword=p['keyword'],url=host+found[id(p)],was=p['action'][:120]))
            p['action']='Refresh '+host+found[id(p)]
    c['existing_check']=dict(checked=len(gaps),upgraded=out,known_urls=len(urls))
    return out

GENERIC={'company','from','firm','size','sized','team','organisation','organization','provider','vendor','service'}
SAME={'hrms':'hr','hris':'hr','mid':'medium','midsize':'medium','smb':'small','sme':'small','agencies':'agency','price':'pricing','prices':'pricing','cost':'pricing','costs':'pricing','plans':'pricing','review':'reviews','alternative':'alternatives','competitors':'alternatives','competitor':'alternatives','versus':'vs','compare':'vs','comparison':'vs','compared':'vs','top':'best','companies':'company','businesses':'business','enterprises':'enterprise','startups':'startup','migrate':'migration','migrating':'migration','switch':'migration','switching':'migration'}
def canon(text):
    out=set()
    for w in re.findall(r'[a-z0-9]+',text.lower()):
        if w in STOP:continue
        w=SAME.get(w,w)
        out.add(w[:-1] if len(w)>4 and w.endswith('s') and w not in('reviews','alternatives','business') else w)
    return out
def page_words(url):
    """Words a page shows about its own subject: its address, title and main heading."""
    words=canon(' '.join(url.split('/')[3:]).replace('-',' '))
    try:
        body=site_map.get(url,400_000)
        for pat in (r'<title[^>]*>(.*?)</title>',r'<h1[^>]*>(.*?)</h1>',r'<meta[^>]+property="og:title"[^>]+content="([^"]*)"'):
            m=re.search(pat,body,re.S|re.I)
            if m:words|=canon(html.unescape(re.sub(r'<[^>]+>',' ',m.group(1))))
    except Exception:pass
    return words
def verify(c):
    """Keep 'already exists' only where the page is specifically about the primary keyword; otherwise it is a gap."""
    brand=canon((c.get('brand') or {}).get('company') or c['domain'].split('.')[-2])
    claimed=[(p,m.group(1)) for p in c['plan']['pages'] for m in [re.match(r'(?i)\s*(?:refresh|update|optimi[sz]e|expand|improve)\s+(https?://\S+)',p.get('action',''))] if m]
    with cf.ThreadPoolExecutor(8) as ex:words=list(ex.map(page_words,[u for _,u in claimed]))
    dropped=[]
    for (p,u),have in zip(claimed,words):
        need=canon(p['keyword'])-brand-GENERIC
        if not need<=have|brand:
            dropped.append(dict(keyword=p['keyword'],url=u,missing=sorted(need-have)))
            p['action']='New: a page specifically for "'+p['keyword']+'" (closest today: '+u+')'
    c['existing_verify']=dict(claimed=len(claimed),dropped=dropped)
    return dropped
