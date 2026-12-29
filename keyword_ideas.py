"""Turn Keyword Planner ideas into buyer-intent page suggestions for a project."""
import re

BUYER=re.compile(r"\b(services?|consult\w*|compan(?:y|ies)|firms?|providers?|agenc(?:y|ies)|vendors?|partners?|outsourc\w*|pricing|prices?|costs?|rates?|fees|alternatives?|vs|versus|competitors?|best|top|hire|solutions?|platforms?|software|tools?|reviews?|implementation|migration|managed)\b")
NOISE=re.compile(r"\b(jobs?|salary|salaries|careers?|courses?|certifications?|certificate|training|internships?|degrees?|masters?|bootcamp|tutorials?|meaning|definition|what is|how to|examples?|interview|resume|books?|pdf|free|login|wiki|reddit|quora|youtube)\b")
GENERIC={'best','top','services','service','company','companies','firm','firms','provider','providers','agency','agencies','consulting','consultants','consultant','consultancy','solutions','solution','software','tools','tool','platform','platforms','pricing','cost','for','and','the','in','of','usa','us','with','near','me','to','a','vs','alternatives','alternative','management','enterprise','business'}
SAME={'companies':'company','firm':'company','firms':'company','providers':'company','provider':'company','agency':'company','agencies':'company','vendors':'company','vendor':'company','consultancy':'consulting','consultants':'consulting','consultant':'consulting','service':'services','solution':'services','solutions':'services','prices':'pricing','price':'pricing','cost':'pricing','costs':'pricing','rates':'pricing','versus':'vs','alternative':'alternatives','&':'and'}

SERVICE=re.compile(r"\b(services?|consult\w*|compan(?:y|ies)|firms?|providers?|agenc(?:y|ies)|vendors?|partners?|outsourc\w*|hire|implementation|managed|experts?|specialists?)\b")
PRODUCT=re.compile(r"\b(software|tools?|platforms?|apps?|systems?|solutions?)\b")
DEAL=re.compile(r"\b(pricing|prices?|costs?|rates?|fees|alternatives?|vs|versus|competitors?|reviews?)\b")

def mode_of(brand):
    kind=(brand.get('offering_type') or '').lower()
    if kind in ('services','products','hybrid'):return kind
    return 'services' if re.search(r"consult|services|agency|outsourc",(brand.get('category','')+' '+brand.get('description','')[:300]).lower()) else 'products'

def fits(text,mode,rival):
    """Buyer intent that matches what the client sells."""
    if rival and DEAL.search(text):return True
    if mode=='services':return bool(SERVICE.search(text)) and not PRODUCT.search(text.replace('solutions','').replace('solution',''))
    if mode=='products':return bool(PRODUCT.search(text) or DEAL.search(text)) and not re.search(r"\b(consult\w*|agenc(?:y|ies)|outsourc\w*)\b",text)
    return bool(SERVICE.search(text) or PRODUCT.search(text) or DEAL.search(text))

def words(text):return re.findall(r"[a-z0-9&]+",text.lower())

def key(text):
    """Close variants share a key: synonyms folded, plurals trimmed, filler dropped, order ignored."""
    out=set()
    for w in words(text):
        w=SAME.get(w,w)
        if w in ('and','the','in','of','for','a','to','usa','us'):continue
        out.add(w[:-1] if len(w)>4 and w.endswith('s') and not w.endswith('ss') and w not in ('services','alternatives','analytics') else w)
    return ' '.join(sorted(out))

def kind(text):
    if re.search(r"\balternatives?\b|\bcompetitors?\b",text):return 'Alternatives'
    if re.search(r"\bvs\b|\bversus\b",text):return 'Vs'
    if re.search(r"\bpricing\b|\bprices?\b|\bcosts?\b|\brates?\b|\bfees\b",text):return 'Pricing'
    if re.search(r"\breviews?\b",text):return 'Reviews'
    if re.search(r"\bmigrat\w*",text):return 'Migration'
    if re.search(r"\b(best|top)\b",text):return 'Listicle'
    return 'Category'

def seeds(brand,scope,pages,metrics,limit=80):
    """Seed phrases in the buyer's own words: each offering with the modifiers that fit the business model."""
    pick=lambda k:(scope or {}).get(k) or brand.get(k) or []
    name=lambda v:re.sub(r"^and\s+","",re.split(r"\s+[–—-]\s+|:\s+",v)[0].strip(),flags=re.I)
    mode=mode_of(brand)
    tails=dict(services=['consulting','services','companies'],products=['software','tools'],hybrid=['services','software'])[mode]
    bare=lambda v:re.sub(r"\b(consulting|services?|solutions?|software|tools?|platforms?)\b","",v,flags=re.I).strip()
    cats=[v.strip() for v in re.split(r",\s*",brand.get('category','')) if v.strip()]
    offers=[name(v) for v in pick('products') if not re.search(r"\s+[–—-]\s+",v)][:16]
    out=[name(c) for c in cats]
    for v in [name(c) for c in cats]+offers:
        if bare(v):out+=[bare(v)+' '+t for t in tails]
    for c in pick('competitors')[:8]:out+=[name(c)+' alternatives',name(c)+' competitors']
    ranked=sorted(pages,key=lambda p:-(metrics.get(' '.join(p['keyword'].lower().split())) or 0))
    out+=[p['keyword'] for p in ranked[:10]]
    return list(dict.fromkeys(' '.join(v.lower().split()) for v in out if v))[:limit]

def suggest(found,brand,scope,pages,domain,min_volume=10,limit=250):
    """Group ideas into page suggestions: [{keyword, volume, variants, type, page}] where page is an index into pages or None."""
    pick=lambda k:(scope or {}).get(k) or brand.get(k) or []
    name=lambda v:re.split(r"\s+[–—-]\s+|:\s+",v)[0].strip().lower()
    vocab={w for v in [brand.get('category','')]+[name(x) for x in pick('products')] for w in words(v) if len(w)>2 and w not in GENERIC}
    rivals=[name(c) for c in pick('competitors')]
    own={w for w in words(brand.get('company','')+' '+domain.split('.')[-2 if domain.count('.') else 0]) if len(w)>3}
    own={w for w in own if w not in GENERIC}
    mode=mode_of(brand)
    existing={}
    for i,p in enumerate(pages):
        for q in [p['keyword'],*p.get('variants',[])]:existing.setdefault(key(q),i)
    have={' '.join(q.lower().split()) for p in pages for q in [p['keyword'],*p.get('variants',[])]}
    groups={}
    for text,vol in found.items():
        if vol<min_volume or text in have or NOISE.search(text) or not BUYER.search(text):continue
        ws=set(words(text))
        if ws&own:continue
        rival=any(r and r in text for r in rivals)
        if not rival and not ws&vocab:continue
        if not fits(text,mode,rival):continue
        groups.setdefault(key(text),[]).append((vol,text))
    out=[]
    for k,forms in groups.items():
        forms.sort(key=lambda f:(-f[0],len(f[1])))
        vol,text=forms[0]
        out.append(dict(keyword=text,volume=vol,variants=[dict(keyword=t,volume=v) for v,t in forms[1:4]],type=kind(text),page=existing.get(k)))
    out.sort(key=lambda r:-r['volume'])
    return out[:limit]
