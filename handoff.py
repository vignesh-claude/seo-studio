#!/usr/bin/env python3
"""Chrome reading hand-off between SEO Studio and the Claude Code chat.

Some steps need pages only a real browser shows (Google AI Overview, ChatGPT,
Perplexity, G2, Capterra). The studio pauses and waits; the Claude Code chat
reads them with the Claude in Chrome extension and hands the text back here.

  python3 handoff.py                      show what the studio is waiting for
  python3 handoff.py --wait               wait until it asks for something, then show it
  python3 handoff.py submit ID KIND FILE  hand back the reading (FILE is JSON)
  python3 handoff.py skip ID KIND         carry on without this reading
"""
import sys,json,time,urllib.request
HOST='127.0.0.1:18761';URL='http://'+HOST
def state():
    with urllib.request.urlopen(URL+'/state',timeout=10) as r:return json.load(r)
def post(body):
    q=urllib.request.Request(URL+'/run',data=json.dumps(body).encode(),headers={'Content-Type':'application/json','Origin':URL,'Host':HOST})
    try:
        with urllib.request.urlopen(q,timeout=30) as r:return json.load(r)
    except urllib.error.HTTPError as e:
        try:return json.load(e)
        except Exception:return {'error':'The studio refused this ('+str(e.code)+').'}
def waiting():
    return [(p['id'],(p.get('brand') or {}).get('company') or p.get('domain') or p['id'],p['job']['needs']) for p in state() if ((p.get('job') or {}).get('needs') or {}).get('kind') and not p['job']['needs'].get('skip')]
RULES='''Rules for the chat doing this reading:
- Use the Claude in Chrome tools in the person's own Chrome. Open only the pages listed here.
- Copy what the page says. Do not add brands, ratings or quotes from memory.
- If a page shows a CAPTCHA or "verify you are human", do not attempt it. Leave that source out.
- If a site needs a sign-in the person has not done, leave that source out and tell them.
- Hand back whatever you could read. If you could read nothing, run the skip command.
- When done, run "python3 handoff.py --wait" in the background again for the next request.'''
def show(i,name,n):
    left=max(0,int(n.get('since',0)+n.get('wait',0)-time.time()))
    print(f'SEO Studio is waiting for a Chrome reading.\nProject: {name}  (id {i})\nKind: {n["kind"]}\nThe studio carries on without it in about {left//60} min {left%60} s.\n')
    if n['kind']=='aio':
        if n.get('want'):print('What is wanted: '+str(n['want'])+'\n')
        print('Read the answer on each of these pages:')
        for s in n.get('sources',[]):print(f'  - {s["name"]}: {s["url"]}'+(f'\n      {s["note"]}' if s.get('note') else ''))
        print('\nWrite a JSON file like this, with the answer text and the brands it names, one key per source you could read:')
        print('  {"AI Overview": "...", "ChatGPT": "...", "Perplexity": "..."}')
    else:
        print('What is wanted: '+str(n.get('want','')))
        print('Brands: '+', '.join(n.get('names',[])))
        if n.get('urls'):print('Known pages: '+json.dumps(n['urls'],ensure_ascii=False)[:1500])
        print('Fields per brand: '+', '.join(n.get('fields',[])))
        print('\nWrite a JSON file with one entry per brand name, for example:')
        print('  {"Brand name": {"g2_rating": 4.5, "g2_reviews": 1200, "g2_url": "...", "quotes": [...]}}')
        print('You can submit more than once; each submit adds the brands it contains.')
    print(f'\nThen hand it back:\n  python3 handoff.py submit {i} {n["kind"]} reading.json\nOr carry on without it:\n  python3 handoff.py skip {i} {n["kind"]}\n\n'+RULES)
def main(a):
    try:
        if a[:1]==['submit'] and len(a)==4:
            r=post({'op':'evidence','id':a[1],'kind':a[2],'data':json.load(open(a[3],encoding='utf-8'))})
            print('Handed back. The studio is carrying on.' if not r.get('error') else 'Not accepted: '+str(r['error']));return 0 if not r.get('error') else 1
        if a[:1]==['skip'] and len(a)==3:
            r=post({'op':'evidence','id':a[1],'kind':a[2],'skip':True})
            print('Skipped. The studio is carrying on without it.' if not r.get('error') else 'Not accepted: '+str(r['error']));return 0 if not r.get('error') else 1
        if a[:1]==['--wait']:
            end=time.time()+int(a[1]) if len(a)>1 else None
            while not waiting():
                if end and time.time()>end:print('Nothing asked for yet.');return 0
                time.sleep(3)
        w=waiting()
        if not w:print('Nothing is waiting. The studio is not asking for a Chrome reading right now.');return 0
        for x in w:show(*x)
        return 0
    except (urllib.error.URLError,ConnectionError):
        print('SEO Studio is not running. Start it with "Open SEO Studio.command".');return 1
if __name__=='__main__':sys.exit(main(sys.argv[1:]))
