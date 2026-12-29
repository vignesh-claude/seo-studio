"""Read an optional client questionnaire without storing the uploaded workbook."""
import base64, csv, io, zipfile
from contextlib import closing

def extract(name,content):
    raw=base64.b64decode(content,validate=True)
    if len(raw)>5*1024*1024:raise ValueError('Choose a file up to 5 MB.')
    rows=[]
    size=0
    def collect(values,sheet=''):
        nonlocal size
        for i,row in enumerate(values):
            if i>=5000 or len(row)>256:raise ValueError('Please export only the onboarding rows and columns.')
            cells=[str(v).strip() if v is not None else '' for v in row]
            if not any(cells):continue
            if sheet:
                rows.append([sheet])
                sheet=''
            while not cells[-1]:cells.pop()
            size+=sum(map(len,cells))+len(cells)
            if size>40000:raise ValueError('Use a shorter onboarding sheet (up to 40,000 characters).')
            rows.append(cells)
    if name.lower().endswith('.csv'):
        try:collect(csv.reader(io.StringIO(raw.decode('utf-8-sig')),strict=True))
        except (UnicodeError,csv.Error):raise ValueError('Export your sheet as a UTF-8 CSV and try again.')
    elif name.lower().endswith('.xlsx'):
        import openpyxl  # fetched on first use by the studio if this Python does not have it
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                if sum(e.file_size for e in z.infolist())>25000000:raise ValueError()
            book=openpyxl.load_workbook(io.BytesIO(raw),read_only=True,data_only=True,keep_links=False)
        except Exception:raise ValueError('Cannot read this workbook. Try an unlocked XLSX or a CSV export.')
        with closing(book):
            for sheet in book.worksheets:
                if sheet.sheet_state=='visible':
                    collect(sheet.values,'Worksheet — '+sheet.title)
    elif name.lower().endswith('.txt'):
        try:collect([line] for line in raw.decode('utf-8-sig').splitlines())
        except UnicodeError:raise ValueError('Cannot read this text file. Save it as UTF-8 and try again.')
    elif name.lower().endswith('.docx'):
        # A Word file is a zip of XML: read paragraphs and table cells directly, no library needed.
        import re,html
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                if sum(e.file_size for e in z.infolist())>25000000:raise ValueError()
                xml=z.read('word/document.xml').decode('utf-8')
        except Exception:raise ValueError('Cannot read this Word file. Try saving it again as .docx.')
        text=lambda x:html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>([^<]*)</w:t>',x)))
        body=re.sub(r'<w:tbl>.*?</w:tbl>',lambda m:'<w:p>'+'</w:p><w:p>'.join('<w:t>'+' | '.join(text(c) for c in re.findall(r'<w:tc>.*?</w:tc>',r,flags=re.S))+'</w:t>' for r in re.findall(r'<w:tr[ >].*?</w:tr>',m.group(0),flags=re.S))+'</w:p>',xml,flags=re.S)
        collect([text(para)] for para in re.findall(r'<w:p[ >].*?</w:p>',body,flags=re.S))
    else:raise ValueError('Choose an Excel, CSV, Word or text file.')
    if not rows:raise ValueError('No readable values found. Choose a populated sheet.')
    out=io.StringIO()
    csv.writer(out,lineterminator='\n').writerows(rows)
    return dict(text=out.getvalue(),rows=len(rows))


def google_export(url):
    """From a pasted Google Sheet or Google Doc link, the address that downloads it as a file, and that file's type."""
    import re
    m=re.match(r'https://docs\.google\.com/(spreadsheets|document)/(?:u/\d+/)?d/([A-Za-z0-9_-]{20,})',str(url).strip())
    if not m:raise ValueError('Paste a Google Sheet or Google Doc link (it starts with https://docs.google.com/).')
    kind,i=m.groups()
    return ('https://docs.google.com/spreadsheets/d/'+i+'/export?format=xlsx','.xlsx','Google Sheet') if kind=='spreadsheets' else ('https://docs.google.com/document/d/'+i+'/export?format=docx','.docx','Google Doc')
