import {Editor} from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import {Markdown} from '@tiptap/markdown'
import {TableKit} from '@tiptap/extension-table'
import {createElement,ScanSearch,BookOpen,PenLine,Layers,Globe,ArrowRight,Search,ArrowDownToLine,Check,Plus,FileText,Undo2,Redo2,Bold,Italic,Underline,Link,List,ListOrdered,Table,PanelRight,ChevronDown,Clipboard,AlignLeft,Building2} from 'lucide'
window.icons={createElement,ScanSearch,BookOpen,PenLine,Layers,Globe,ArrowRight,Search,ArrowDownToLine,Check,Plus,FileText,Undo2,Redo2,Bold,Italic,Underline,Link,List,ListOrdered,Table,PanelRight,ChevronDown,Clipboard,AlignLeft,Building2}
window.createEditor=(opts)=>new Editor({extensions:[StarterKit.configure({link:{openOnClick:false}}),TableKit,Markdown],...opts})
