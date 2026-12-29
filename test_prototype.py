"""Smoke test the local tour without launching live research."""
from playwright.sync_api import sync_playwright
import json,urllib.request
from server import HOST
url='http://'+HOST
def state():
    return {c['id']:c for c in json.load(urllib.request.urlopen(url+'/state')) if not c.get('job',{}).get('stage')}
before=state()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    for width in [1350,390]:
        page=browser.new_page(viewport=dict(width=width,height=850))
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'/prototype#start')
        page.click('#setup button[type=submit]')
        page.click('#panel button.primary')
        page.locator('.pick').first.click()
        assert '13 / 14' in page.inner_text('#total-products')
        page.click('#planbtn')
        page.click('.typeTile[data-type=Listicle]')
        page.locator('#results button.primary').first.click()
        page.click('#write')
        page.wait_for_selector('.tiptap h1')
        assert page.locator('.tiptap table').count()==5
        for ext in ('docx','txt'):
            page.click('#export')
            with page.expect_download() as dl:page.click('[data-format='+ext+']')
            assert dl.value.path().stat().st_size>5000
        for f in ('Vs','Alternatives'):
            page.goto(url+'/prototype#'+f)
            page.reload()
            page.wait_for_selector('#outline')
            assert ('How we evaluate' if f=='Vs' else 'Why teams look for an alternative') in page.input_value('#outline')
            page.click('#write')
            assert page.locator('.tiptap h2').count()>=7
        assert not errors,errors
        page.close()
        print(width,'passed')
    browser.close()
after=state()
assert all(after.get(k)==v for k,v in before.items())
