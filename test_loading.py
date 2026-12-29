"""Check visual state changes without sending a research request."""
import json, time, urllib.request
from playwright.sync_api import sync_playwright
from server import HOST
url='http://'+HOST
sample=next(v for v in json.load(urllib.request.urlopen(url+'/state')) if v.get('testWorkspace'))
sample['job']=dict(stage='brief',target='New keyword',start=time.time()-12,phase='research',detail='Checking each product',searches={'pricing plans':True,'reviews':False})
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    for width in (390,1320):
        p=browser.new_page(viewport=dict(width=width,height=900))
        p.set_default_timeout(4000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/state',lambda route:route.fulfill(json=[sample]))
        p.goto(url+'/#project='+sample['id']+'&overview=1')
        assert p.title()=='PipeRocket SEO Studio'
        assert 'Research products' in p.inner_text('.moving')
        assert '1 completed' in p.inner_text('.feedtitle')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.locator('.category summary').first.click()
        sample['job']['searches']['new query']=True
        p.evaluate('sync()')
        assert p.locator('.category[open]').count()==1
        if width<761:p.select_option('#mobileSteps',label='Editor')
        else:p.locator('#steps button').filter(has_text='Editor').click()
        p.locator('.tiptap').fill('Keep my edits')
        job=sample['job'];sample['job']={}
        p.evaluate('sync()')
        assert 'Keep my edits' in p.inner_text('.tiptap')
        assert not p.locator('[data-busy]').count()
        assert not errors,errors
        sample['job']=job;del job['searches']['new query']
        p.close()
        print(width,'PASS')
    browser.close()
