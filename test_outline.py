"""Read-only round trip using an isolated browser and an existing long outline."""
import json,urllib.request
from playwright.sync_api import sync_playwright
from server import HOST
url='http://'+HOST
c=next(c for c in json.load(urllib.request.urlopen(url+'/state')) if 'bamboohr' in c['domain'] and c.get('briefs'))
b=c['briefs'][0]
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True)
 for w in [390,1024,1366]:
  p=browser.new_page(viewport=dict(width=w,height=820))
  p.set_default_timeout(3800)
  p.route('**/run',lambda route:route.abort())
  p.goto(url+'/#project='+c['id']+'&item='+b['id']+'&brief=1')
  p.wait_for_selector('.outRow')
  assert p.input_value('#outline')==b['outline']
  assert p.inner_text('.briefHead h1')==b['target']
  t=p.get_by_label('Outline line 2',exact=True)
  v=t.input_value()
  t.fill('Local edit only')
  p.click('#modeBtn')
  assert p.input_value('#outline')==b['outline'].replace(v,'Local edit only',1)
  p.click('#modeBtn');t.fill(v)
  p.reload()
  p.wait_for_selector('.outRow')
  assert p.input_value('#outline')==b['outline']
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(w,'PASS',p.locator('.outRow').count())
  p.close()
 browser.close()
