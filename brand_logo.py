"""Find a site's square brand mark, with a bounded local cache."""
import base64,ipaddress,re,socket,subprocess,time
from html.parser import HTMLParser
from urllib.parse import urlsplit,urljoin

cache={}

def fetch(url,deadline):
    for _ in range(4):
        u=urlsplit(url)
        host=u.hostname or ''
        if u.scheme!='https' or u.port not in (None,443) or u.username is not None or not re.fullmatch('[a-z0-9.-]+',host):break
        ip=ipaddress.ip_address(socket.gethostbyname(host))
        if not ip.is_global or ip.is_multicast:break
        remaining=deadline-time.monotonic()
        if remaining<=0:break
        response=subprocess.run(['curl','-q','-s','-g','--noproxy','*','--resolve',f'{host}:443:{ip}',
            '--max-time',str(round(min(4,remaining),3) or 0.1),'--max-filesize','2097152','--compressed','-A','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36','-H','Accept: text/html,image/*,*/*;q=0.8',
            '-w','\n%{http_code}\n%{redirect_url}', '--url','https://'+host+(u.path or '/')+('?' +u.query if u.query else '')],
            capture_output=True,timeout=remaining+1,check=True)
        data,status,location=response.stdout.rsplit(b'\n',2)
        if status==b'200':return data,url
        if not location:break
        url=location.decode()
    raise ValueError('Unavailable logo source')

class Icons(HTMLParser):
    def __init__(self,brand='',square=False):
        super().__init__()
        self.square=square
        self.links=[]
        self.brand=brand
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and a.get('href'):
            rel=(a.get('rel') or '').lower().split()
            if 'icon' in rel or 'apple-touch-icon' in rel:
                href=a['href']
                size=re.match(r'\d+',a.get('sizes') or '')
                rank=512 if '.svg' in href.lower() else int(size[0]) if size else 128 if 'apple-touch-icon' in rel else 16
                self.links.append((rank,href))
        if tag=='img' and not self.square:
            src=a.get('data-lazy-src') or a.get('src') or ''
            if src.startswith('data:') or not src:return
            low=src.lower()
            if 'logo' in (a.get('alt') or '').lower() or 'logo' in low:
                bad=re.search(r'white|light|inverse|negative|reverse|footer',low)
                # A logo image counts only when it names the brand; otherwise it is usually a customer or partner logo.
                named=self.brand and (self.brand in low.split('?')[0].rsplit('/',1)[-1] or self.brand in (a.get('alt') or '').lower())
                score=-100 if bad or not named else 610
                if 'color' in low or 'colour' in low:score+=20
                if score>0:self.links.append((score,src))

def lookup(domain,square=False):
    now=time.monotonic()
    key=(domain,square)
    if key in cache and cache[key][0]>now:return cache[key][1]
    base='https://'+domain+'/'
    parser=Icons('' if square else domain.removeprefix('www.').split('.')[0].lower(),square)
    try:
        html,base=fetch(base,now+5)
        parser.feed(html.decode('utf8','ignore'))
    except Exception:pass
    paths=[v for _,v in sorted(parser.links,reverse=True)[:5]]+['/apple-touch-icon.png','/favicon.svg','/favicon.ico']
    result={}
    paths.append('https://www.google.com/s2/favicons?domain='+domain+'&sz=128')
    if square and domain=='confluence.atlassian.com':
        paths.insert(0,'https://cdn.simpleicons.org/confluence/1868DB')
    for url in dict.fromkeys(urljoin(base,p) for p in paths):
        try:
            raw,source=fetch(url,now+12)
            if len(raw)>512000:continue
            kind=next((t for sig,t in [(b'\x89PNG','png'),(b'\xff\xd8\xff','jpeg'),(b'\0\0\1\0','x-icon'),(b'GIF8','gif')] if raw.startswith(sig)),None)
            if raw[8:12]==b'WEBP':kind='webp'
            if re.search(br'<svg[ >\n]',raw[:1024]):kind='svg+xml'
            if kind:
                result=dict(image='data:image/'+kind+';base64,'+base64.b64encode(raw).decode(),source=source)
                break
        except Exception:continue
    if len(cache)>=100:cache.pop(next(iter(cache),None),None)
    cache[key]=(now+(86400 if result else 300),result)
    return result
