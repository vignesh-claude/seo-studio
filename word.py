from io import BytesIO
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from urllib.parse import urlsplit

def prop(parent,name,**attrs):
    tag=OxmlElement('w:'+name)
    for k,v in attrs.items(): tag.set(qn('w:'+k),str(v))
    parent.append(tag)
    return tag

def inline(p,node,cell=False,head=False):
    for bit in node.get('content',[]):
        if bit['type']=='hardBreak':
            p.add_run().add_break()
            continue
        marks={m['type']:m.get('attrs',{}) for m in bit.get('marks',[])}
        r=p.add_run(bit.get('text',''))
        if cell:r.font.size=Pt(10.5)
        if head or 'bold' in marks:r.bold=True
        if head:r.font.color.rgb=RGBColor.from_string('FFFFFF')
        if 'italic' in marks:r.italic=True
        if 'underline' in marks:r.underline=True
        if 'strike' in marks:r.font.strike=True
        url=marks.get('link',{}).get('href','')
        if url and urlsplit(url).scheme in ('http','https','mailto'):
            h=prop(p._p,'hyperlink')
            h.set(qn('r:id'),p.part.relate_to(url,RT.HYPERLINK,is_external=True))
            h.append(r._r);r.underline=True
            if not head:r.font.color.rgb=RGBColor.from_string('105B65')

def build(tree):
    doc=Document()
    sec=doc.sections[0]
    sec.page_width=Inches(8.5);sec.page_height=Inches(11)
    sec.left_margin=sec.right_margin=sec.top_margin=sec.bottom_margin=Inches(1)
    for name,size in [('Normal',12),('Heading 1',18),('Heading 2',15),('Heading 3',13),('Heading 4',12),('Heading 5',12),('Heading 6',12)]:
        style=doc.styles[name];style.font.name='Times New Roman';style.font.size=Pt(size)
        style.font.color.rgb=RGBColor(0,0,0)
        for key in ['asciiTheme','hAnsiTheme']:
            style.element.rPr.rFonts.attrib.pop(qn('w:'+key),None)
        pf=style.paragraph_format;pf.space_after=Pt(6);pf.line_spacing=1.1;pf.widow_control=True
        if name!='Normal':pf.keep_with_next=True;pf.space_before=Pt(12)
    def block(node,style='Normal',depth=0,number=None):
        kind=node['type'];children=node.get('content',[])
        if kind=='heading':style='Heading '+str(node['attrs']['level'])
        if kind=='table':
            if not children:return
            cols=max(len(row['content']) for row in children)
            # Keep product names visible across narrow, printable comparison tables.
            if cols>5:
                import math
                width=math.ceil((cols-1)/math.ceil((cols-1)/4))
                for start in range(1,cols,width):
                    if start>1:
                        gap=doc.add_paragraph()
                        gap.paragraph_format.keep_with_next=True
                        gap.paragraph_format.line_spacing=Pt(4)
                    block(dict(node,content=[dict(row,content=row['content'][:1]+row['content'][start:start+width]) for row in children]))
                return
            t=doc.add_table(rows=0,cols=cols);t.autofit=False
            borders=prop(t._tbl.tblPr,'tblBorders')
            for side in ['top','left','bottom','right','insideH','insideV']:prop(borders,side,val='single',sz=5,color='D9D9D9')
            for i,row in enumerate(children):
                tr=t.add_row();pr=tr._tr.get_or_add_trPr();prop(pr,'cantSplit')
                if not i:prop(pr,'tblHeader')
                for cell,data in zip(tr.cells,row['content']):
                    prop(cell._tc.get_or_add_tcPr(),'shd',fill='214D61' if not i else ('F1F5F7' if i%2 else 'FFFFFF'))
                    for j,item in enumerate(data.get('content',[])):
                        p=cell.paragraphs[0] if j==0 else cell.add_paragraph()
                        p.paragraph_format.space_before=Pt(4);p.paragraph_format.keep_with_next=not i
                        inline(p,item,True,not i)
            return
        if kind in ('bulletList','orderedList'):
            ordered=kind=='orderedList'
            num=None
            if ordered:
                numbering=doc.part.numbering_part.element
                abstract=doc.styles['List Number'].element.xpath('./w:pPr/w:numPr/w:numId')[0].get(qn('w:val'))
                aid=numbering.xpath('./w:num[@w:numId="'+abstract+'"]/w:abstractNumId')[0].get(qn('w:val'))
                entry=numbering.add_num(int(aid));num=entry.numId
                entry.add_lvlOverride(ilvl=0).add_startOverride(val=int(node.get('attrs',{}).get('start',1)))
            for item in children:
                for i,child in enumerate(item.get('content',[])):
                    block(child,'Normal' if i else ('List Number' if ordered else 'List Bullet'),depth+1,None if i else num)
            return
        if kind=='blockquote':
            for part in children:block(part,'Quote',depth)
            return
        if kind=='horizontalRule':return
        p=doc.add_paragraph(style=style)
        if depth:p.paragraph_format.left_indent=Inches(.25*depth)
        if number is not None:p._p.get_or_add_pPr().get_or_add_numPr().get_or_add_numId().val=number
        inline(p,node)
    for n in tree.get('content',[]):block(n)
    p=sec.footer.paragraphs[0];p.alignment=1
    prop(p._p,'fldSimple',instr='PAGE')
    buf=BytesIO();doc.save(buf);return buf.getvalue()
