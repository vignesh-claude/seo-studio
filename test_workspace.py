"""Live UI with deterministic model responses in a disposable project."""
import json,tempfile,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from test_comparison import fake, row, checks
import server as s
calls=[]
def model(i,stage,ctx):
    calls.append(stage)
    if stage.startswith('brand_'):
        return {**{k:'' if v['type']=='string' else [] for k,v in s.profiles['properties'].items()},'company':'Example','category':'HR','sources':['https://example.com']}
    if stage=='plan':
        assert ctx['profile']['competitors']==['A','B']
        return dict(summary='Research',pages=[dict(keyword='Best HR',variants=[],type='Listicle',priority='P1',intent='Buy',action='New',reason='Test',evidence='Hypothesis')],sources=['https://example.com'])
    if stage=='brief' and ctx.get('playbook')==s.FORMATS['Listicle']:
        return fake(i,stage,ctx)
    if stage in ('vendors','synthesis','verify'):
        if stage=='vendors':return dict(products=[dict(name=n,checks=['a']*len(checks),notes='A',costs='C',reviews='R',gaps='G',sources=[row['url']],ledger=[row],fit='S',avoid='L') for n in ctx['assigned']])
        return fake(i,stage,ctx)
    if stage=='draft' and ctx.get('playbook')==s.FORMATS['Listicle']:
        return dict(title='Test',description='Desc',slug='test',brief='Short',ledger=[row],body='# Article\n\n## 1 Best HR Shortlist\n\n1. [Alpha](https://example.org) — Best for small teams')
    if stage=='brief':
        return dict(outline='Compare',brief='Search test',results=[dict(url='https://example.com/test',intent='Buy',format='Review',evidence='Test')],ledger=[])
    if stage=='deep':
        if calls.count(stage)==1:raise RuntimeError('test interruption')
        return dict(criteria='Fit',reviews='Unknown',products=[dict(name='A',notes='Deep test',sources=['https://example.com'])],costs='Unknown',findings='None',gaps='Unknown',ledger=[dict(url='https://example.com')])
    if stage=='draft':
        assert 'Deep test' in ctx['saved_markdown']['research.md']
        return dict(title='Test',description='Desc',slug='test',brief='Short',body='# Article',ledger=[])
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    s.DATA=Path(tmp)/'clients';s.DATA.mkdir()
    s.model=model
    http=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler)
    s.HOST='127.0.0.1:'+str(http.server_port)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport=dict(width=390,height=840));p.set_default_timeout(9000)
    errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto('http://'+s.HOST+'/#new')
    p.fill('[name=domain]','example.com');p.fill('[name=market]','India')
    p.click('#setup button[type=submit]');p.get_by_text('Edit profile',exact=True).click()
    p.fill('[name=competitors]','A\nB');p.click('.profileEdit .primary')
    p.click('#planbtn');p.wait_for_selector('#find',timeout=60000)
    for q,fmt in [('A vs B','Vs'),('B alternatives','Alternatives'),('Best HR','Listicle')]:
        p.select_option("#mobileSteps",label="Content requirements");p.fill('#targetQuery',q)
        assert p.get_attribute('[data-mode='+fmt+']','aria-pressed')=='true'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        # The screen now only builds the outline; the full run is still a server action, so the test starts it directly.
        p.evaluate("(()=>{const f=document.getElementById('quick'),b=document.createElement('button');b.value='pipeline';b.hidden=true;f.append(b);f.requestSubmit(b)})()")
        if fmt=='Vs':
            p.wait_for_selector('.error button');p.reload();p.click('.error button')
        p.wait_for_selector('.tiptap h1')
        assert json.loads(next(s.DATA.glob('*/project.json')).read_text())['drafts'][-1]['format']==fmt
    assert calls.count('brief')==3 and calls.count('deep')==3 and calls.count('vendors')==2 and calls.count('draft')==3,calls
    assert not errors,errors
    b.close();http.shutdown()
    print('PASS',calls)
