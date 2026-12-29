import server as s, tempfile, json, threading
from pathlib import Path
import research
from types import SimpleNamespace
from unittest.mock import patch
from playwright.sync_api import sync_playwright
def fake(cmd,**kwargs):
    assert 'read-only' in cmd
    keys=json.loads(Path(cmd[cmd.index('--output-schema')+1]).read_text())['properties']
    v=dict(company='Sample',products=["Tool"],segments=[],industries=[],competitors=[],sources=['https://example.com'])
    if 'pages' in keys:
        v.update(summary='Test',pages=[dict(keyword='best tool',variants=['top tool'],type='Vs',priority='P1',intent='Buy',action='New',reason='Test',evidence='Hypothesis')])
    if 'outline' in keys:
        assert 'top tool' in kwargs['input'] and 'Vs' in kwargs['input']
        v=dict(outline='First option',brief='Test research',results=[dict(url='https://example.org')],ledger=[])
    if 'findings' in keys:
        assert 'Test research' in kwargs['input']
        v=dict(criteria='Fit',reviews='Unavailable',products=[dict(name='Demo',notes='Product research for a demo',sources=['https://example.org'])],costs='Unknown',findings='Demo evidence only',gaps='No customer sample',ledger=[dict(claim='Demo',value='demo product',url='https://example.org',read_date='2026-12-16',method='fixture',rechecked='pending')])
    if 'body' in keys:
        assert 'Product research for a demo' in kwargs['input'] and 'ledger.md' in kwargs['input']
        assert ('Edited outline' in kwargs['input'] or 'First option' in kwargs['input'])
        assert 'top tool' in kwargs['input']
        v=dict(body='# Draft\n\n## 1 Best Alpha Shortlist\n\n1. [Alpha](https://example.org) — Best for small teams',results=[dict(url='https://example.org')],brief='Test')
    Path(cmd[cmd.index('-o')+1]).write_text(json.dumps(v))
    return SimpleNamespace(returncode=0)
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    s.DATA=Path(tmp)/'clients';s.DATA.mkdir()
    http=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler)
    s.HOST='127.0.0.1:'+str(http.server_port)
    s.ENGINE='codex'
    threading.Thread(target=http.serve_forever,daemon=True).start()
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page();p.set_default_timeout(8500);p.on('pageerror',lambda e:print(e))
    with patch.object(s.subprocess,'run',fake):
        p.goto('http://'+s.HOST)
        p.fill('[name=domain]','example.com');p.fill('[name=market]','US')
        p.click('#setup button[type=submit]');p.click('#planbtn')
        p.wait_for_selector('#find',timeout=40000)
        p.fill('#find','top tool')
        assert p.input_value('#q0')=='best tool'
        p.get_by_role('tab',name='Traffic and leads projection').click();p.click('#volBox>summary');p.set_input_files('#upload',dict(name='metrics.csv',mimeType='text/csv',buffer=b'Keyword,Market,Language,Avg monthly searches\nbest tool,US,English,500'))
        p.wait_for_selector('.c-num:text-is("500")',state='attached');p.get_by_role('tab',name='Keywords by page type').click()
        p.fill('#find','top tool');p.click('#results button.primary');p.click('#quick button[value=brief]')
        p.click('#modeBtn');p.fill('#outline','Edited outline');p.click('#write');p.fill('.tiptap','Edited draft');p.click('#save')
        p.wait_for_selector('text=Saved locally');p.reload()
        print(repr(p.locator('.tiptap').inner_text()));assert p.locator('.tiptap').inner_text().strip()=='Edited draft'
        assert json.loads(next(s.DATA.glob('*/project.json')).read_text())['drafts'][0]['body'].strip().lstrip('# ')=='Edited draft'
        p.get_by_role('button',name='Sources',exact=True).click()
        p.locator('#side .documents summary').first.click()
        with p.expect_download() as event:
            p.locator('#side .documents button').first.click()
        assert 'Product research for a demo' in event.value.path().read_text()
        p.get_by_role('button',name='Keyword plan',exact=False).click()
        p.evaluate("run('pipeline',{target:'best tool'})")  # the one-click switch left the keyword screen; the server path is still covered
        p.wait_for_selector('#draft option:nth-child(2)',state='attached')
        assert len(json.loads(next(s.DATA.glob('*/project.json')).read_text())['drafts'])==2
        assert len(list((Path(tmp)/'clients').glob('*/pages/*/research/*/research.md')))==2
        p.get_by_role('button',name='Content requirements').click()
        assert p.locator('.articleCard').count()==2
        print('PASS')
    b.close();http.shutdown()
