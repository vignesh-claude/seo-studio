"""Competitor sitemap analysis for keyword research.

Reads each competitor's public sitemap, keeps the commercial pages that relate to the client's
category, and sorts them into the same page types the keyword plan uses. The result is used twice:
as evidence for the keyword research run, and as the "Competitor coverage" panel on the plan screen.
Nothing here is brand-specific: topic words come from the client's own product list.
"""
import re,collections
from concurrent.futures import ThreadPoolExecutor,wait
import site_map

TYPES=[('vs',r'(?:^|[-/_])(?:vs|versus)(?:[-/_]|$)|/compare|comparison'),
       ('alternatives',r'alternative|competitor'),
       ('migration',r'migrat|switch(?:ing)?-(?:from|to)|moving-from|replace-'),
       ('pricing',r'pricing|(?:^|[-/_])(?:price|prices|cost|plans)(?:[-/_]|$)'),
       ('reviews',r'review'),
       ('listicle',r'(?:^|[-/_])(?:best|top)(?:[-/_]|$)'),
       ('company type',r'small-business|startup|enterprise|(?:^|[-/_])(?:sme|smb|msme)s?(?:[-/_]|$)|mid-?siz|mid-market|large-business'),
       ('industry',r'/industr(?:y|ies)/|/sectors?/|-industry(?:[-/]|$)|/for-[a-z]'),
       ('product',r'/(?:features?|products?|solutions?|modules?|platform)/|-(?:software|system|tool|app|platform)(?:[-/]|$)')]
TYPES=[(k,re.compile(v,re.I)) for k,v in TYPES]
CONTENT=re.compile(r'^/(?:blog|learn|resources?|guides?|glossary|news|press|podcast|webinars?|events?|case-stud|customers?|tutorial|videos?|ebooks?|help|docs|support|careers?|legal|privacy|terms|author|tag|category|hr-glossary|templates?|calculators?|tools)(?:/|$)',re.I)
STOP={'the','a','an','for','in','of','and','to','with','software','tool','tools','app','platform','system','solution','solutions','management','best','top','india','online','cloud','free','vs','by','on','your','how','what','is','page','features','feature','products','product'}
BRANDY=('vs','alternatives','pricing','reviews','migration')

def words(text):return [w for w in re.split(r'[^a-z0-9]+',str(text).lower()) if len(w)>1]
def topics(brand):
    """Words that mark a page as being about the client's category, taken from its own products."""
    src=list(brand.get('product_names') or [])+list(brand.get('products') or [])+[brand.get('category') or '']
    t={w for s in src for w in words(s) if w not in STOP and len(w)>2}
    t|={w[:-1] for w in t if w.endswith('s') and len(w)>4}
    return t
def kind(path):
    for k,rx in TYPES:
        if rx.search(path):return k
    return ''
def label(path):
    """A readable topic from the last meaningful part of a path."""
    parts=[p for p in path.strip('/').split('/') if p and not re.fullmatch(r'\d+|index|[a-z]{2}(?:-[a-z]{2})?',p)]
    s=re.sub(r'\.(?:html?|php|aspx?)$','',parts[-1] if parts else '')
    return ' '.join(re.sub(r'[-_]+',' ',s).split())[:70]
def one(name,domain,topic):
    out=dict(name=name,domain=domain,total=0,relevant=0,counts={},pages={})
    try:paths=site_map.sitemap(domain,cap=6000)
    except Exception as e:
        out['error']=str(e)[:120];return out
    out['total']=len(paths)
    if not paths:out['error']='No sitemap found';return out
    seen=set();own={w for w in words(name)+words(domain.split('.')[0]) if w not in STOP and len(w)>2};every={}
    for p in paths:
        k=kind(p)
        if not k:continue
        blog=bool(CONTENT.match(p))
        if blog and k not in ('listicle','vs','alternatives'):continue   # articles count only when they are buyer pages
        w=set(words(p))
        if k not in BRANDY and not (w&topic):continue                    # keeps a large vendor's unrelated products out
        if k in BRANDY and not (w&(topic|own)) and p.strip('/').count('/')>0:continue  # a multi-product vendor's other lines
        t=label(p)
        if not t or t in seen:continue
        seen.add(t);out['relevant']+=1
        out['counts'][k]=out['counts'].get(k,0)+1
        every.setdefault(k,[]).append(t)
        rows=out['pages'].setdefault(k,[])
        if len(rows)<14:rows.append([t,p[:160]])
    out['_all']=every
    return out
NOUN=r'(?:software|systems?|tools?|apps?|platforms?|solutions?|services?|providers?|compan(?:y|ies)|agenc(?:y|ies)|vendors?)'
def keyword(kind_,topic,category=()):
    """Turn a competitor page topic into the search a buyer would type; '' when it is not a buyer search.
    category holds the client's own category words (from its brand profile), so a short name for the category counts
    as naming it, whatever the industry."""
    t=' '.join(words(topic))
    t=re.sub(r'\b(?:19|20)\d\d\b','',t)
    if re.match(r'^(?:the\s+)?(?:top|best)?\s*\d+',t):t=re.sub(r'^(?:the\s+)?(?:top|best)?\s*\d+\s*(?:top|best)?\b','best ',t)
    t=re.sub(r'^(?:the\s+)?top\b','best',t)
    t=re.sub(r'\b(?:in|for)\s+(?:india|usa|us|uk|uae|the uk|the us)\b|\b(?:india|indian)\b','',t)
    t=re.sub(r'\b(?:you should (?:know|try|use|follow)|to (?:try|use|consider|know|watch)|compared|comparison|reviewed|ranked|guide|list|updated|free and paid|this year|right now|a complete|complete|ultimate)\b.*$','',t)
    t=' '.join(t.split())
    if re.search(r'\b(?:benefits of|trends?|what is|how to|why|vs|versus|statistics|examples?|templates?|blogs?|books?|podcasts?|courses?|certifications?)\b',t):return ''
    if not re.search(r'\b'+NOUN+r'\b',t) and not (set(t.split())&set(category)):return ''
    if kind_=='listicle':
        if not t.startswith('best '):return ''
        t=re.sub(r'^best (?:best )+','best ',t)
    return t if 3<=len(t.split())<=8 else ''
PLACES=set("""afghanistan argentina australia austria bahrain bangladesh belgium brazil canada chile china colombia denmark dubai egypt europe finland france germany ghana greece hong kong india indonesia ireland israel italy japan kenya kuwait malaysia mexico nepal netherlands nigeria norway oman pakistan philippines poland portugal qatar russia saudi arabia singapore spain sri lanka sweden switzerland taiwan thailand turkey uae uk usa us vietnam zealand africa asia apac emea gcc america american african asian european""".split())
PROVIDER=r'(?:compan(?:y|ies)|agenc(?:y|ies)|providers?|vendors?|firms?|consultants?|consultanc(?:y|ies)|services?)'
SOFT=r'(?:software|systems?|tools?|apps?|platforms?|solutions?)'
SAME={'enterprise':'large','enterprises':'large','big':'large','midsize':'mid','medium':'mid','midsized':'mid','sized':'','size':'','smb':'small','smbs':'small','sme':'small','smes':'small','business':'','businesses':'','company':'','companies':'','organization':'','organizations':'','team':'','teams':'','department':'','departments':''}
def _stem(w):return re.sub(r'(?<=[a-z]{3})(?:es|s)+$','',w)
def key(x):
    """Meaning of a keyword as a word set: filler, software nouns and size synonyms folded together."""
    stop={_stem(w) for w in STOP};out=set()
    for w in words(x):
        w=SAME.get(w,w)
        if w and _stem(w) not in stop:out.add(_stem(w))
    return frozenset(out)
def same(a,b):
    """Same search in other words: equal word sets, or one word apart where one is the short form of the other (crm / crms)."""
    if a==b:return True
    x,y=a-b,b-a
    if len(x)==1 and len(y)==1:
        u,v=sorted([next(iter(x)),next(iter(y))],key=len)
        return len(u)>=2 and v.startswith(u)
    return False
def off_market(kw,market=''):
    """Names a country, region or city other than the target market."""
    mk=set(words(market or ''));ws=words(kw)
    if any(w in PLACES and w not in mk for w in ws):return True
    m=re.search(r'\bin ([a-z ]+)$',' '.join(ws))   # "… in mumbai": a local page, not a market-wide buyer search
    return bool(m) and not set(m.group(1).split())<=mk
def provider(kw):
    """A search for a service company, not for software."""
    head=re.split(r'\b(?:for|in|with)\b',' '.join(words(kw)))[0]
    return bool(re.search(r'\b'+PROVIDER+r'\b',head)) and not re.search(r'\b'+SOFT+r'\b',head)
SIZES={'small','mid','large','enterprise','startup','business','company','smb','sme','b2b','b2c'}
_FORM=re.compile(r'^(?:'+PROVIDER+'|'+SOFT+')$')
def _sig(text):
    """The words that carry a phrase's meaning: no filler and no 'agency' / 'software' style nouns."""
    return {_stem(w) for w in words(str(text).split('(')[0]) if w not in STOP and not _FORM.match(w) and not w.isdigit()}
def fit(brand):
    """A test for 'is this competitor keyword about what this client sells?', built only from the client's profile.
    A keyword fits when it names one of the client's own offerings in full ('link building', 'google ads'), or carries a
    niche word: a word of the client's category that is also one of its industries ('saas' for a SaaS marketing agency), together
    with words from its own offerings and nothing foreign to them.
    A brand with a niche therefore gets 'best saas seo agencies' and not the broad 'best seo agency'."""
    b=brand or {}
    offers=[x for x in (_sig(p) for p in list(b.get('products') or [])+list(b.get('product_names') or [])) if x]
    cat=_sig(b.get('category') or '')
    niche=cat&{_stem(w) for x in b.get('industries') or [] for w in words(x)}   # industries, not job titles
    if not offers and cat:offers=[cat]
    core=set().union(*offers)-niche if offers else set()
    def ok(keyword):
        k=_sig(keyword)-{'best'}
        if not offers:return True
        if niche:return bool(k&niche and k&core and k<=core|niche|SIZES) or any(len(o-niche)>1 and o<=k for o in offers)
        return any(o<=k for o in offers)
    return ok
def missing(m,pages,brand=None,market=''):
    """Competitor keywords the plan does not cover yet, strongest first. Leaves out other markets, service searches for a software brand, software searches for a services firm, keywords outside what the client sells, and rewordings."""
    products=(brand or {}).get('offering_type','')=='products'
    services=(brand or {}).get('offering_type','')=='services';ok=fit(brand)
    have=[key(q) for p in pages if p.get('source')!='competitors' for q in [p.get('keyword','')]+list(p.get('variants') or [])]
    out=[]
    for r in m.get('topics',[]):
        k=key(r['keyword'])
        if not k or off_market(r['keyword'],market) or (products and provider(r['keyword'])):continue
        if services and re.search(r'\b'+SOFT+r'\b',r['keyword']) and not provider(r['keyword']):continue   # a services firm does not target software searches
        if not ok(r['keyword']):continue
        if any(same(k,h) for h in have):continue
        out.append(r)
    return out
def dedupe(rows):
    """rows = [(volume, topic)] strongest first: keep one keyword per meaning."""
    kept=[];keys=[]
    for vol,r in rows:
        k=key(r['keyword'])
        if any(same(k,h) for h in keys):continue
        keys.append(k);kept.append((vol,r))
    return kept
def sites(brand,chosen=None):
    rows=[]
    for r in brand.get('competitor_sites') or []:
        name,_,dom=str(r).partition('|');name,dom=name.strip(),re.sub(r'^https?://|^www\.|/.*$','',dom.strip().lower())
        if not dom or '.' not in dom:continue
        if chosen is not None and name not in chosen:continue
        rows.append((name,dom))
    return rows[:12]
def analyse(brand,chosen=None,budget=75):
    """Read every competitor sitemap side by side; a slow site is left out rather than holding up research."""
    topic=topics(brand);rows=sites(brand,chosen)
    if not rows:return dict(competitors=[],shared=[],types=[k for k,_ in TYPES])
    pool=ThreadPoolExecutor(max_workers=6)
    futs={pool.submit(one,n,d,topic):(n,d) for n,d in rows}
    done,late=wait(futs,timeout=budget)
    pool.shutdown(wait=False,cancel_futures=True)
    res={futs[f]:f.result() for f in done if not f.exception()}
    comp=[res.get(k) or dict(name=k[0],domain=k[1],total=0,relevant=0,counts={},pages={},error='Sitemap took too long to read') for k in rows]
    # Topics that more than one competitor has a page for are the strongest candidates.
    tally=collections.defaultdict(set)
    for c in comp:
        for k,pages in c.pop('_all',{}).items():
            if k in BRANDY:continue
            for t in pages:
                ks=sorted(set(re.sub(r'(?<=[a-z]{3})(?:es|s)+$','',w) for w in words(t) if w not in STOP and not w.isdigit()))
                if len(ks)>1 or (ks and k!='listicle'):tally[(k,' '.join(ks))].add((c['name'],t))
    shared=[dict(type=k,topic=sorted(v,key=lambda x:len(x[1]))[0][1],competitors=sorted({n for n,_ in v})) for (k,key),v in tally.items() if len({n for n,_ in v})>1]
    shared.sort(key=lambda r:(-len(r['competitors']),r['type'],r['topic']))
    shared=[r for r in shared if r['type']!='product'][:40]
    # Every buyer topic, grouped across competitors, so keyword research can add the ones the plan lacks.
    found=[]
    for (k,key),v in tally.items():
        if k=='product':continue
        kw=keyword(k,sorted(v,key=lambda x:len(x[1]))[0][1],topic)
        if kw:found.append(dict(type=k,keyword=kw,competitors=sorted({n for n,_ in v})))
    found.sort(key=lambda r:(-len(r['competitors']),r['keyword']))
    seen=set();kws=[r for r in found if not (r['keyword'] in seen or seen.add(r['keyword']))][:300]
    return dict(competitors=comp,shared=shared,topics=kws,types=[k for k,_ in TYPES])
def evidence(m,per=16,cap=170):
    """Compact lines for the research run: 'Competitor | page type | topic'."""
    out=[]
    for c in m.get('competitors',[]):
        n=0
        for k in m.get('types',[]):
            for t,_ in c['pages'].get(k,[]):
                if n>=per:break
                out.append(f"{c['name']} | {k} | {t}");n+=1
    return out[:cap]

if __name__=='__main__':
    import sys,json
    m=analyse(json.load(open(sys.argv[1]))['brand'])
    for c in m['competitors']:print(c['name'],c['total'],c['relevant'],c['counts'],c.get('error',''))
    print('shared',len(m['shared']),[(s['type'],s['topic'],len(s['competitors'])) for s in m['shared'][:8]])
