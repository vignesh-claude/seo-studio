from playwright.sync_api import sync_playwright
from openpyxl import Workbook
from io import BytesIO
from server import HOST
book=Workbook()
book.active.append(['Audience','Finance teams'])
book.create_sheet('Extra').append(['Competitors','Example'])
book.create_sheet('Hidden').sheet_state='hidden'
stream=BytesIO();book.save(stream)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    for width in [390,1366]:
        p=browser.new_page(viewport=dict(width=width,height=890),device_scale_factor=.55)
        p.set_default_timeout(3500)
        submitted=[]
        def inspect(route):
            data=route.request.post_data_json
            if data['op']=='onboarding':return route.continue_()
            submitted.append(data)
            route.fulfill(json={'error':'Test intercepted'})
        p.route('**/run',inspect)
        p.goto('http://'+HOST+'/#new')
        p.wait_for_selector('#sheetFile',state='attached')
        p.screenshot(path=f'/private/tmp/claude-501/s/444796999101/scratchpad/audit/logs/upload{width}.png')
        p.fill('[name=domain]','example.com');p.fill('[name=market]','India')
        def upload(name,raw):
            p.set_input_files('#sheetFile',dict(name=name,mimeType='application/octet-stream',buffer=raw))
            p.wait_for_selector('#sheetInfo button')
        upload('bad.xlsx',b'bad')
        assert p.is_disabled('#setup [type=submit]')
        p.click('#sheetInfo button')
        p.click('#setup [type=submit]')
        assert submitted[-1]['notes']==''
        for name,buf in [('test.csv',b'Audience,Finance teams'),('test.xlsx',stream.getvalue())]:
            upload(name,buf)
            assert 'Finance teams' in p.text_content('#sheetInfo pre')
            p.click('#setup [type=submit]')
            assert 'Finance teams' in submitted[-1]['notes']
        assert 'Competitors' in submitted[-1]['notes'] and 'Hidden' not in submitted[-1]['notes']
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print(width,'PASS')
        p.close()
    browser.close()
