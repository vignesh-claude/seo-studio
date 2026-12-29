"""Read a site's own menu and sitemap, so research starts from what the site really has."""
import re,html,ssl,urllib.request,gzip
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'}
def get(url,limit=3_000_000):
    try:ctx=ssl.create_default_context()
    except Exception:ctx=None
    try:
        import certifi;ctx=ssl.create_default_context(cafile=certifi.where())
    except Exception:pass
    with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=20,context=ctx) as r:
        data=r.read(limit)
        if url.endswith('.gz') or data[:2]==b'\x1f\x8b':
            try:data=gzip.decompress(data)
            except Exception:pass
        return data.decode('utf-8','replace')
SKIP=re.compile(r'^/(?:(?:de|fr|es|pt|ja|zh|ko|nl|ar|ru|pl|tr|sv|da|fi|no|cs|id|th|vi|he|el|hu|ro|uk)|[a-z]{2}-[a-z]{2})/|/(?:tag|author|category|page)/|\.(?:png|jpe?g|svg|pdf|webp)$|/(?:privacy|terms|cookie|legal|careers|login|signup|sign-up)',re.I)
def menu(domain):
    """Links in the home page, as 'path | label', in page order."""
    host=domain.replace('www.','')
    page=get('https://'+domain+'/')
    out={}
    for u,t in re.findall(r'<a[^>]+href="([^"#?]+)[^"]*"[^>]*>(.*?)</a>',page,re.S):
        if u.startswith('http'):
            if host not in u.split('/')[2]:continue
            u='/'+u.split('/',3)[3] if u.count('/')>2 else '/'
        if not u.startswith('/') or u=='/' or SKIP.search(u):continue
        t=re.sub(r'<(style|script|svg)\b.*?</\1>',' ',t,flags=re.S|re.I)
        t=' '.join(html.unescape(re.sub(r'<[^>]+>',' ',t)).split())[:70]
        if t and u not in out:out[u]=t
    return [f'{u} | {t}' for u,t in list(out.items())[:140]]
def sitemap(domain,cap=600):
    """Paths from the site's sitemaps, commercial pages first."""
    roots=[]
    try:roots=re.findall(r'(?im)^sitemap:\s*(\S+)',get('https://'+domain+'/robots.txt',200_000))
    except Exception:pass
    roots=roots or ['https://'+domain+'/sitemap.xml','https://'+domain+'/sitemap_index.xml']
    seen=set();urls=[];queue=list(roots)
    while queue and len(seen)<25 and len(urls)<6000:
        s=queue.pop(0)
        if s in seen:continue
        seen.add(s)
        try:x=get(s)
        except Exception:continue
        locs=[html.unescape(v.strip()) for v in re.findall(r'<loc>\s*(.*?)\s*</loc>',x,re.S)]
        if '<sitemapindex' in x:queue+=locs
        else:urls+=locs
    paths=[]
    for u in dict.fromkeys(urls):
        p='/'+u.split('/',3)[3] if u.count('/')>2 else '/'
        if p!='/' and not SKIP.search(p):paths.append(p)
    blog=lambda p:bool(re.match(r'^/(blog|learn|resources|guides?|glossary|news|podcast|webinars?|events?|case-stud|tutorial|videos?|ebooks?|help|docs|support)',p))
    paths.sort(key=lambda p:(blog(p),p.count('/'),p))
    return paths[:cap]
def read(domain):
    out={}
    for k,f in (('site_menu',menu),('site_pages',sitemap)):
        try:out[k]=f(domain)
        except Exception as e:out[k]=[];out[k+'_error']=str(e)[:160]
    return out
