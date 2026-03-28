import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Quote,
  Undo,
  Redo,
  Save,
  CheckCircle,
  ArrowLeft,
  Code,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, getStatusColor, formatDate } from '@/lib/utils'
import type { DocumentStatus } from '@/types'

interface DocumentEditorProps {
  docId: string
}

const DEMO_CONTENT = `<h1>Acceptable Use Policy</h1>
<h2>1. Purpose</h2>
<p>This policy establishes acceptable and unacceptable use of electronic devices and network resources at Acme Corp in conjunction with its established culture of ethical and lawful behaviour, openness, trust, and integrity.</p>
<h2>2. Scope</h2>
<p>This policy applies to employees, contractors, consultants, temporary workers, and other workers at Acme Corp, including all personnel affiliated with third parties that access Acme Corp networks or systems.</p>
<h2>3. Policy</h2>
<h3>3.1 General Use</h3>
<p>Users are responsible for exercising good judgement regarding the reasonableness of personal use. All users must comply with this policy and any applicable laws and regulations.</p>
<ul>
<li>All devices must have approved endpoint protection software installed</li>
<li>Passwords must meet the minimum complexity requirements</li>
<li>Multi-factor authentication must be enabled for all remote access</li>
</ul>
<h3>3.2 Security Requirements</h3>
<p>Users must ensure that all computing devices are protected by strong passwords and that devices lock automatically after a period of inactivity.</p>`

export function DocumentEditor({ docId }: DocumentEditorProps) {
  const navigate = useNavigate()
  const [title, setTitle] = useState('Acceptable Use Policy')
  const [status, setStatus] = useState<DocumentStatus>('draft')
  const [isSaving, setIsSaving] = useState(false)
  const [docType, setDocType] = useState('policy')
  const [safeguardRef, setSafeguardRef] = useState('1.1')

  const editor = useEditor({
    extensions: [StarterKit],
    content: DEMO_CONTENT,
    editorProps: {
      attributes: {
        class:
          'prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[400px] px-6 py-4',
      },
    },
  })

  async function handleSave() {
    setIsSaving(true)
    // Simulate save
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsSaving(false)
  }

  async function handleSubmitForReview() {
    setStatus('review')
    await handleSave()
  }

  async function handleApprove() {
    setStatus('approved')
    await handleSave()
  }

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/documents')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-none text-lg font-bold h-auto p-0 focus-visible:ring-0 shadow-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={cn('text-xs', getStatusColor(status))}>
            {status}
          </Badge>
          <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4 mr-1" />
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
          {status === 'draft' && (
            <Button size="sm" onClick={handleSubmitForReview}>
              Submit for Review
            </Button>
          )}
          {status === 'review' && (
            <Button size="sm" variant="default" onClick={handleApprove}>
              <CheckCircle className="h-4 w-4 mr-1" />
              Approve
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-6">
        {/* Editor area */}
        <div className="flex-1 border rounded-lg overflow-hidden">
          {/* Toolbar */}
          <div className="flex items-center gap-1 p-2 border-b bg-muted/30 flex-wrap">
            <ToolbarButton
              active={editor.isActive('bold')}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic className="h-4 w-4" />
            </ToolbarButton>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <ToolbarButton
              active={editor.isActive('heading', { level: 1 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            >
              <Heading1 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={editor.isActive('heading', { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="h-4 w-4" />
            </ToolbarButton>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <ToolbarButton
              active={editor.isActive('bulletList')}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={editor.isActive('orderedList')}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={editor.isActive('blockquote')}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={editor.isActive('codeBlock')}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <Code className="h-4 w-4" />
            </ToolbarButton>
            <Separator orientation="vertical" className="h-6 mx-1" />
            <ToolbarButton
              active={false}
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
            >
              <Undo className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              active={false}
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
            >
              <Redo className="h-4 w-4" />
            </ToolbarButton>
          </div>

          {/* Editor content */}
          <EditorContent editor={editor} />
        </div>

        {/* Metadata sidebar */}
        <div className="w-64 shrink-0 space-y-4">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Document Type</Label>
            <Select value={docType} onValueChange={setDocType}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="policy">Policy</SelectItem>
                <SelectItem value="procedure">Procedure</SelectItem>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="guideline">Guideline</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Safeguard Reference</Label>
            <Input
              value={safeguardRef}
              onChange={(e) => setSafeguardRef(e.target.value)}
              placeholder="e.g. 1.1"
              className="h-9"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Badge variant="outline" className={cn('text-xs', getStatusColor(status))}>
              {status}
            </Badge>
          </div>

          <Separator />

          <div className="space-y-1 text-xs text-muted-foreground">
            <p>
              <span className="font-medium">Version:</span> 3
            </p>
            <p>
              <span className="font-medium">Created by:</span> Alex Chen
            </p>
            <p>
              <span className="font-medium">Created:</span> {formatDate('2026-01-10')}
            </p>
            <p>
              <span className="font-medium">Last modified:</span> {formatDate('2026-03-15')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ToolbarButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center rounded-md h-8 w-8 text-sm transition-colors',
        active
          ? 'bg-primary/10 text-primary'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        disabled && 'opacity-50 pointer-events-none'
      )}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
