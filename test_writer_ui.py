"""Run the actual Studio UI against disposable, offline comparison evidence."""
import tempfile, threading,time
from pathlib import Path
from unittest.mock import patch
from playwright.sync_api import sync_playwright
from docx import Document
import server as s
from test_comparison import fake, names, query, calls, wait
sections=['Quick summary','Features','Security and compliance','Integrations','Pricing','Pros and cons','Reviews']
link='[Source](https://example.org/pricing)'
table='\n\n| Check | Result |\n|---|---|\n| Access | Included |\n'
body='# Checked\n\n## Best Tools Shortlist\n\n'+'\n'.join(f'{n}. [{v}](https://example.org) — Best for team {n}' for n,v in enumerate(names,1))+'\n\n## Detailed comparisons\n'
for v in names:
    body+='\n### '+v+'\n'+''.join('\n#### '+h+'\n\n'+link+(table if h in sections[1:5] else '')+'\n' for h in sections)
def response(i,stage,ctx):
    if stage in ('draft','verify'):
        assert 'buyer' in ctx.get('saved_markdown',{}).get('research.md','buyer').lower()
        return dict(fake(i,stage,ctx),body=body)
    return fake(i,stage,ctx)
with tempfile.TemporaryDirectory() as tmp,patch.object(s,'DATA',Path(tmp)/'clients'),patch.object(s,'model',response),sync_playwright() as pw:
    s.DATA.mkdir()
    i='c'*32
    s.save(dict(id=i,created=time.time(),brand=dict(company='Example',category='Workspace'),domain='example.org',notes='',market='US',language='English',drafts=[],plan=dict(pages=[dict(keyword=query,type='Listicle',variants=[],priority='P1',intent='Buy')])))
    with s.lock:s.action(dict(id=i,op='brief',target=query))
    c=wait(i)
    assert c.get('_awaiting') and not c.get('briefs') and not c.get('_error'),c.get('_error')
    with s.lock:s.action(dict(id=i,op='approve'))
    c=wait(i)
    assert not c.get('_error') and c['briefs'],c.get('_error')
    http=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler)
    s.HOST='127.0.0.1:'+str(http.server_port)
    threading.Thread(target=http.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(viewport=dict(width=1440,height=970))
    p.set_default_timeout(6000)
    p.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
    p.goto('http://'+s.HOST+'/#project='+i+'&compare=1&brief=1')
    assert p.get_by_label('Outline line 2',exact=True).input_value()=='Best Picks Shortlist'
    assert p.locator('[data-insight]').all_inner_texts()==['Research','Sources']
    assert p.locator('.rsSteps li').count()>=2
    assert p.locator('#outlineRows .outRow.level0').count()==0
    p.click('#write')
    p.wait_for_selector('.tiptap h1')
    assert p.locator('.tiptap h4').count()==21
    assert p.locator('.tiptap table').count()==12
    assert p.locator('.tiptap ol li').count()==3
    p.click('#save')
    p.click('#export')
    with p.expect_download() as down:p.click('[data-format=docx]')
    doc=Document(down.value.path())
    assert len(doc.tables)==12 and sum(x.style.name=='Heading 4' for x in doc.paragraphs)==21
    browser.close()
    http.shutdown()
    print('PASS tabs, outline, editor, save, Word tables and headings')
