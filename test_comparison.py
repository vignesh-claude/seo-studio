"""Exercise listicle research, failure recovery, synthesis, writing and recheck offline."""
import server as s, tempfile, time
from pathlib import Path
from unittest.mock import patch
names=['Alpha','Beta','Gamma']
checks=['Seats','Workflow','Trial','Support','Export','Cost','Permissions','Setup']
query='best workspace tools'
questions=[dict(id=str(i),group=g,question='Which tool for '+g+'?',signal='Inferred') for i,g in enumerate(s.comparison.GROUPS)]
calls=[]
row=dict(url='https://example.org/pricing',value='20',claim='Subscription',read_date='test',method='fixture',rechecked='pending')
def fake(i,stage,x):
    calls.append(stage)
    if stage=='brief':
        return dict(brief='Initial sample',outline='# Test',results=[dict(url='https://example.org',format='List',intent='Comparison',evidence='Example')],selectionBasis='Search results',aiOverview='',aiSources=[],questions=questions,shortlist=names,criteria=checks,decisionQuestion='When is the add-on needed?',ledger=[])
    if stage=='vendors':
        if calls.count('vendors')==2:raise ValueError('Interrupted')
        return dict(products=[dict(name=n,checks=['a']*len(checks),notes='A plan',costs='Cost',reviews='No reviews',gaps='Unknown',sources=[row['url']],ledger=[row],fit='Small',avoid='Large') for n in x['assigned']])
    if stage=='synthesis':
        assert len(x['products'])==3 and x['questions']==questions
        return dict(brief='Final decision',outline='# Test\n## Shared limits\n### Alpha\n### Beta\n### Gamma',findings='The threshold',gaps='Missing',answers=[dict(id=q['id'],picks=['Alpha'],sources=[row['url']] if q['group']!='Industry' else [],reason='Fits team') for q in questions])
    if stage=='draft':
        assert 'Which tool for Budget?' in x['saved_markdown']['research.md']
        assert 'Final decision' in x['saved_markdown']['research.md']
        assert x['saved_markdown']['outline.md'].splitlines()[1].startswith('## Best Picks Shortlist — ')
        assert 'Shared limits' in x['saved_markdown']['outline.md']
        return dict(title='Title',description='Desc',slug='slug',body='# Draft',brief='Draft',ledger=[row])
    if stage=='verify':
        return dict(body='# Checked\n\n## 1 Best Alpha Shortlist\n\n1. [Alpha](https://example.org) — Best for teams\n\n## Tools\n### Alpha\n[Link](https://example.org)\n| A | B |\n|---|---|',ledger=[dict(row,rechecked='checked')],gaps='Access')
    raise AssertionError(stage)
def wait(i):
    for _ in range(500):
        with s.lock:
            if i not in s.jobs:return s.read(i)
        time.sleep(.01)
    raise AssertionError('timeout')
with tempfile.TemporaryDirectory() as tmp,patch.object(s,'model',fake),patch.object(s,'DATA',Path(tmp)/'clients'):
    s.DATA.mkdir()
    i='a'*32
    s.save(dict(id=i,brand=dict(company='Example'),domain='example.org',notes='',market='US',language='English',drafts=[],plan=dict(pages=[dict(keyword=query,type='Listicle',variants=[])])))
    with s.lock:s.action(dict(id=i,op='pipeline',target=query))
    assert wait(i)['_error']=='Interrupted'
    with s.lock:s.action(dict(id=i,op='resume'))
    c=wait(i)
    assert '_error' not in c,c.get('_error')
    assert c['drafts'][0]['body'].startswith('# Checked')
    assert len(c['briefs'][0]['comparison'])==3
    assert len(c['drafts'][0]['comparisonWarnings'])==3
    assert calls==['brief','vendors','vendors','vendors','synthesis','draft','verify'],calls
    b=c['briefs'][0]
    assert b['buyerPicks'][0]['picks']==['Alpha'] and not b['buyerPicks'][-1]['picks']
    assert 'buyer-questions.md' in b['files']
    try:s.comparison.validate(dict(b,criteria=checks[:6]+['SEATS']))
    except ValueError:pass
    else:raise AssertionError('Accepted fewer than seven checks')
    print('PASS',calls)
