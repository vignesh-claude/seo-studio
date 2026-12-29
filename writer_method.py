"""Load the SaaSReviewz listicle, vs and alternatives writer method from its own files, so the studio follows the live version."""
import os,re
from pathlib import Path

SITE=Path(os.environ.get('SAASREVIEWZ_DIR',Path.home()/'saasreviewz'))
KIT=Path(os.environ.get('SAAS_SEO_KIT_DIR',Path.home()/'Desktop/claude/saas-seo-kit-v0.2'))/'reference/saasreviewz'

def first(*paths):
    return next((p for p in paths if p.is_file()),None)

def body(path,start=None,end=None):
    """File text without front matter; optionally only the lines from heading `start` up to heading `end`."""
    text=path.read_text(encoding='utf8',errors='ignore')
    text=re.sub(r"\A---\n.*?\n---\n","",text,flags=re.S)
    if start:
        a=text.find(start)
        if a<0:return ''
        b=text.find(end,a+len(start)) if end else -1
        text=text[a:b if b>0 else None]
    return text.strip()

def sources(fmt,stage):
    listicle=first(SITE/'.claude/agents/saasreviewz-listicle-writer.md',KIT/'agents/saasreviewz-listicle-writer.md')
    picks=[('Method (research order, brief, page structure, headings, voice, never-list)',first(KIT/'METHOD.md'),None,None)]
    if fmt=='Vs':
        picks+=[('Vs page template (the nine checks)',first(SITE/'docs/VS-PAGE-TEMPLATE.md',KIT/'docs/VS-PAGE-TEMPLATE.md'),None,None),
                ('Vs writer',first(SITE/'.claude/agents/saasreviewz-vs-writer.md',KIT/'agents/saasreviewz-vs-writer.md'),None,None)]
    elif fmt in ('Listicle','Alternatives'):
        if fmt=='Listicle':picks.append(('Listicle workflow',first(SITE/'docs/LISTICLE-WORKFLOW.md',KIT/'docs/LISTICLE-WORKFLOW.md'),None,None))
        picks.append(('Listicle writer: rules',listicle,'## 1. Rules you never break','## 2. Inputs'))
        picks.append(('Listicle writer: how the page reads',listicle,'## 4. How the page reads','## 5. Page structure'))
        if False:picks.append(('Listicle writer: page structure',listicle,'## 5. Page structure','## 6. First-person experience'))
    if fmt=='Listicle':picks.insert(0,('PAGE STRUCTURE TO FOLLOW EXACTLY',first(Path(__file__).with_name('listicle-structure.md')),None,None))
    if stage=='draft':picks.append(('Voice skill',first(SITE/'.claude/skills/saasreviewz-voice/SKILL.md'),None,None))
    return [(label,path,a,b) for label,path,a,b in picks if path]

def load(fmt,stage):
    """(text for the model, names of the files used). Empty text when nothing is found."""
    if fmt=='Listicle' and GUIDE.is_file() and stage in ('brief','draft'):
        return guidance(stage),[GUIDE.name]
    parts=[];used=[]
    for label,path,a,b in sources(fmt,stage):
        text=body(path,a,b)
        if not text:continue
        parts.append('### '+label+' ('+path.name+')\n'+text)
        if path.name not in used:used.append(path.name)
    return '\n\n'.join(parts)[:60000],used

NOTE=""" Follow writer_method in the data: it is the SaaSReviewz research and writing method for this page type, and it overrides the shorter playbook where they differ. For a listicle the section named PAGE STRUCTURE TO FOLLOW EXACTLY fixes the section order and the tool card: the brief's outline and the article must both use it, with fresh content of your own. Use its research order, what the brief must hold, the page structure and section order, heading rules, voice rules, banned words and never-list. It was written for SaaSReviewz.com, so adapt, do not copy: this page is for the client in the profile, published on the client's site, with the client included fairly and disclosed. Ignore its repository paths, scripts, scaffolds, Hugo or front-matter fields, checker commands and browser-extension steps; return Markdown in the requested fields instead. Where a step needs a signed-in site, a tool or a platform you cannot open, do not pretend: record it as an access gap in the brief and leave the claim out. For a services company read "tool" as provider and seat pricing as engagement or rate models, and skip seat maths unless prices are published."""

GUIDE=Path.home()/'.codex/skills/saas-seo-writer/references/comparisons.md'

def guidance(stage):
    if not GUIDE.is_file():return ''
    sections=dict(re.findall(r'^## ([^\n]+)\n(.*?)(?=^## |\Z)',GUIDE.read_text(),re.M|re.S))
    # The studio's own structure file fixes the page order and tool card, whatever the skill file says.
    own=Path(__file__).with_name('listicle-structure.md')
    if own.is_file():sections['Listicle writing']=re.sub(r'\A# [^\n]*\n+','',own.read_text(encoding='utf8')).strip()+'\n'
    names={'brief':['Discovery','Brief','Listicle writing'],'vendors':['Vendor research'],
           'synthesis':['Brief','Listicle writing'],'draft':['Listicle writing','Verification'],
           'verify':['Verification'],'opening':['Listicle writing']}
    return '\n\n'.join('## '+k+'\n'+sections[k] for k in names[stage])
