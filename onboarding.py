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
        import openpyxl
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                if sum(e.file_size for e in z.infolist())>25000000:raise ValueError()
            book=openpyxl.load_workbook(io.BytesIO(raw),read_only=True,data_only=True,keep_links=False)
        except Exception:raise ValueError('Cannot read this workbook. Try an unlocked XLSX or a CSV export.')
        with closing(book):
            for sheet in book.worksheets:
                if sheet.sheet_state=='visible':
                    collect(sheet.values,'Worksheet — '+sheet.title)
    else:raise ValueError('Choose an XLSX or CSV file.')
    if not rows:raise ValueError('No readable values found. Choose a populated sheet.')
    out=io.StringIO()
    csv.writer(out,lineterminator='\n').writerows(rows)
    return dict(text=out.getvalue(),rows=len(rows))
