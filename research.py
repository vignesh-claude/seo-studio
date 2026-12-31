"""Markdown interchange between search research, product research and the writer."""
import re, time, uuid, hashlib
from pathlib import Path

def slug(name):
    return re.sub(r'[^\w-]+','-',name.lower()).strip('-')[:78] or 'keyword'

RESOLVE=None
def path(root,client,target,rid):
    if not re.fullmatch('[a-f0-9]{32}',client) or not re.fullmatch('[a-f0-9]{32}',rid):raise ValueError('Invalid research reference')
    d=RESOLVE(client) if RESOLVE else None
    # Inside the project's own folder: pages/<keyword>/research/<run>/
    if d:return d/'pages'/slug(target)/'research'/rid[:12]
    return root.parent/'research'/client/(slug(target)+'-'+rid[:12])

def write(folder,name,body):
    folder.mkdir(parents=True,exist_ok=True)
    local=folder/name
    part=local.with_suffix('.tmp')
    part.write_text(body.strip()+'\n',encoding='utf8')
    part.replace(local)

def table(cols,rows):
    def line(row):
        return '| '+' | '.join(str(s).replace('|',r'\|').replace('\n',' ') for s in row)+' |'
    return '\n'.join([line(cols),line(['---']*len(cols)),*[line(row) for row in rows]])

def ledger(rows):
    return table(['Claim','Value','Source','Read date','Method','Second check'],([r.get(k,'') for k in ('claim','value','url','read_date','method','rechecked')] for r in rows))

def search(folder,b,context):
    if not b.get('results') or not b.get('outline','').strip():raise ValueError('No usable search sample or outline. Please retry.')
    t=context['target']
    findings=table(['URL','Format','Reader intent','Evidence'],([r.get(k,'') for k in ('url','format','intent','evidence')] for r in b['results']))
    write(folder,'01-search.md',f"# Search research for {t}\n\n{context['domain']} / {context['market']} / {context['language']}\n\n{b['brief']}\n\n## Search sample\n\n{findings}\n\n## Initial evidence\n\n"+ledger(b.get('ledger',[])))
    if context.get('browserEvidence'):
        write(folder,'browser-evidence.md',context['browserEvidence'])
    write(folder,'outline.md',b['outline'])

def finish(folder,b,notes):
    if not notes.get('products') or not any(str(v.get('url','')).startswith(('http://','https://')) for v in notes.get('ledger',[])):raise ValueError('No sourced product research returned. Initial search notes retained.')
    sections=['# Research for '+b['target'],(folder/'01-search.md').read_text().replace('# Search research for ','## Search research for ',1)]
    sections+=['## Selection and criteria',notes['criteria'],'## Buyer pain points and review access',notes['reviews']]
    files=[]
    for idx,item in enumerate(notes['products'],1):
        name='product-%02d-%s.md'%(idx,slug(item['name']))
        text='## '+item['name']+'\n\n'+item['notes']+'\n\n'+'\n'.join('- '+u for u in item['sources'])
        write(folder,name,text);files.append(name);sections.append(text)
    sections+=['## Price calculations and assumptions',notes['costs'],'## Conflicts and missing evidence',notes['gaps'],'## Format-specific findings',notes['findings']]
    write(folder,'research.md','\n\n'.join(sections))
    b['ledger']=notes['ledger']
    write(folder,'ledger.md','# Evidence before drafting\n\n'+ledger(b['ledger']))
    b['files']=['research.md','ledger.md','outline.md','01-search.md']+files
    if (folder/'browser-evidence.md').is_file():b['files'].append('browser-evidence.md')
    if (folder/'reviews.md').is_file():b['files'].append('reviews.md')
    b['products']=[p['name'] for p in notes['products']]
    b['gaps']=notes['gaps']

def writer_input(folder,outline):
    write(folder,'outline.md',outline)
    names=['research.md','ledger.md','outline.md']
    if (folder/'browser-evidence.md').is_file():names.append('browser-evidence.md')
    if (folder/'reviews.md').is_file():names.append('reviews.md')
    if (folder/'versus.md').is_file():names.append('versus.md')
    if (folder/'seo.md').is_file():names.append('seo.md')
    docs={k:(folder/k).read_text(encoding='utf8') for k in names}
    if not all(v.strip() for v in docs.values()):raise ValueError('Research, ledger and outline are required before drafting.')
    return docs

def save_draft(folder,d,docs):
    if not d['body'].strip():raise ValueError('Empty draft')
    prefix='draft-'+d['id'][:10]
    d['files']=[prefix+'.md',prefix+'-ledger.md',prefix+'-checks.md']
    write(folder,d['files'][0],d['body'])
    write(folder,d['files'][1],'# Evidence after drafting\n\n'+ledger(d.get('ledger',[])))
    body=d['body']
    warnings=list(d.get('comparisonWarnings',[]))
    if len(re.findall(r'^# ',body,re.M))!=1:warnings.append('Review the main heading.')
    if re.search(r'\b(?:TODO|TBD|FIXME)\b|\[NEEDS ',body):warnings.append('Resolve placeholders.')
    if re.search(r'(?<!no )(?<!not )(?<!without )\b(?:we tested|hands-on testing|I tested)\b',body,re.I):warnings.append('Check any testing language against first-hand evidence.')
    tokens=set(re.findall(r'(?:[$₹€£][\d,.]+|\b\d+(?:\.\d+)?%)',body))
    evidence=re.sub(r'(?<=\d),(?=\d)','',ledger(d.get('ledger',[]))+'\n'+docs['ledger.md'])
    for number in sorted({t.rstrip('.,') for t in tokens}):
        n=re.sub(r'[^\d.%]','',number).strip('.')
        if n and not re.search(r'(?<![\d.])'+re.escape(n)+r'(?:\.0+)?(?![\d])',evidence):warnings.append('Review unmatched figure '+number)
    d['warnings']=warnings
    write(folder,d['files'][2],'# Draft checks\n\n'+('\n'.join('- '+w for w in warnings) or 'No basic structural or figure flags. Human review still required.')+'\n\n## Research versions used\n\n'+'\n'.join('- '+k+' SHA256 '+hashlib.sha256(v.encode()).hexdigest() for k,v in docs.items()))
