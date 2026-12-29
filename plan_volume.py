"""Measure a keyword plan in the target market and keep the most-searched wording of each page's keyword."""
import re,time
import ads_volume
norm=lambda x:' '.join(x.lower().split())
NOUNS=['software','tools','platform','system','solution','app']
def forms(keyword):
    """The keyword plus close rewordings a buyer would type for the same page."""
    k=' '.join(keyword.split());out=[k]
    m=re.fullmatch(r'(.+?)\s+vs\.?\s+(.+)',k,re.I)
    if m:out.append(f'{m[2]} vs {m[1]}')
    m=re.fullmatch(r'(.+?)\s+alternatives?',k,re.I) or re.fullmatch(r'alternatives?\s+to\s+(.+)',k,re.I)
    if m:out+= [f'{m[1]} alternatives',f'alternatives to {m[1]}',f'{m[1]} competitors']
    m=re.fullmatch(r'(.+?)\s+(pricing|price|cost)',k,re.I)
    if m:out+=[f'{m[1]} pricing',f'{m[1]} price',f'{m[1]} cost']
    m=re.fullmatch(r'(.+?)\s+reviews?',k,re.I)
    if m:out+=[f'{m[1]} reviews',f'{m[1]} review']
    if re.match(r'(best|top)\s',k,re.I):
        rest=re.sub(r'^(best|top)\s+','',k,flags=re.I)
        out+=[f'best {rest}']
        for a in NOUNS:
            if re.search(rf'\b{a}\b',rest,re.I):
                out+=[re.sub(rf'\b{a}\b',b,f'best {rest}',count=1,flags=re.I) for b in NOUNS if b!=a]
                break
    seen={};[seen.setdefault(norm(f),f) for f in out]
    return list(seen.values())
def best_only(pages):
    """Every Listicle keyword starts with 'best'."""
    for p in pages:
        if 'listicle' in p.get('type','').lower():
            k=re.sub(r'^(?:(?:top|leading)\s+(?:\d+\s+)?|best\s+)','',' '.join(p['keyword'].split()),flags=re.I)
            p['keyword']='best '+k
    seen=set();pages[:]=[p for p in pages if not ((n:=' '.join(p['keyword'].lower().split())) in seen or seen.add(n))]
def measure(c):
    """Fetch volumes for every page and its rewordings; switch a page to a rewording only when it is searched more."""
    pages=c['plan']['pages'];best_only(pages);table={id(p):forms(p['keyword']) for p in pages}
    found,skipped=ads_volume.volumes([norm(f) for fs in table.values() for f in fs],c['market'],c['language'])
    taken={norm(p['keyword']) for p in pages};changed=[];metrics={}
    for p in pages:
        base=found.get(norm(p['keyword']));best,vol=p['keyword'],base
        for f in table[id(p)][1:]:
            v=found.get(norm(f))
            if 'listicle' in p.get('type','').lower() and not norm(f).startswith('best '):continue
            if v is not None and v>(vol or 0) and norm(f) not in taken:best,vol=f,v
        if best!=p['keyword']:
            changed.append(dict(old=p['keyword'],new=best,old_volume=base,volume=vol))
            taken.discard(norm(p['keyword']));taken.add(norm(best));p['keyword']=best
        if vol is not None:metrics[norm(p['keyword'])]=vol
        p['secondary']=sorted([dict(keyword=f,volume=found[norm(f)]) for f in table[id(p)] if norm(f)!=norm(p['keyword']) and found.get(norm(f))],key=lambda r:-r['volume'])[:8]
    c['metrics']=metrics
    c['metrics_meta']=dict(source='Google Ads Keyword Planner',market=c['market'],language=c['language'],fetched=time.time(),skipped=len(skipped),matched=len(metrics),reworded=changed)
    return c
