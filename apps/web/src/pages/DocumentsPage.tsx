import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FileText, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, formatDate, getStatusColor } from '@/lib/utils'
import type { Document as CISDocument, DocumentStatus } from '@/types'

interface DemoDoc {
  id: string
  title: string
  type: string
  status: DocumentStatus
  safeguardRef?: string
  version: number
  updatedAt: string
}

const DEMO_DOCUMENTS: DemoDoc[] = [
  { id: 'doc-1', title: 'Acceptable Use Policy', type: 'policy', status: 'approved', safeguardRef: '1.1', version: 3, updatedAt: '2026-03-15T10:00:00Z' },
  { id: 'doc-2', title: 'Incident Response Plan', type: 'procedure', status: 'review', safeguardRef: '17.1', version: 2, updatedAt: '2026-03-10T14:30:00Z' },
  { id: 'doc-3', title: 'Data Classification Standard', type: 'standard', status: 'draft', safeguardRef: '3.1', version: 1, updatedAt: '2026-03-05T09:00:00Z' },
  { id: 'doc-4', title: 'Backup and Recovery Procedure', type: 'procedure', status: 'approved', safeguardRef: '11.1', version: 2, updatedAt: '2026-02-20T11:00:00Z' },
  { id: 'doc-5', title: 'Access Control Policy', type: 'policy', status: 'draft', safeguardRef: '6.1', version: 1, updatedAt: '2026-03-22T16:00:00Z' },
  { id: 'doc-6', title: 'Vulnerability Management Procedure', type: 'procedure', status: 'archived', safeguardRef: '7.1', version: 4, updatedAt: '2025-12-01T08:00:00Z' },
]

const typeColors: Record<string, string> = {
  policy: 'bg-blue-100 text-blue-700',
  procedure: 'bg-purple-100 text-purple-700',
  standard: 'bg-teal-100 text-teal-700',
}

export default function DocumentsPage() {
  const navigate = useNavigate()
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [documents] = useState<DemoDoc[]>(DEMO_DOCUMENTS)

  const filtered = documents.filter((doc) => {
    if (typeFilter !== 'all' && doc.type !== typeFilter) return false
    if (statusFilter !== 'all' && doc.status !== statusFilter) return false
    if (search && !doc.title.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">Manage policies, procedures, and standards</p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Generate Document
        </Button>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Document type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="policy">Policy</SelectItem>
            <SelectItem value="procedure">Procedure</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="review">Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">No documents found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first document or adjust your filters.
            </p>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Generate Document
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="hidden md:grid grid-cols-[1fr_100px_100px_80px_60px_120px] gap-4 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>Title</span>
            <span>Type</span>
            <span>Status</span>
            <span>Safeguard</span>
            <span>Ver.</span>
            <span>Updated</span>
          </div>
          {filtered.map((doc) => (
            <Card
              key={doc.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/documents/${doc.id}`)}
            >
              <CardContent className="p-4">
                <div className="md:grid md:grid-cols-[1fr_100px_100px_80px_60px_120px] md:gap-4 md:items-center space-y-2 md:space-y-0">
                  <span className="font-medium text-sm">{doc.title}</span>
                  <Badge variant="outline" className={cn('text-xs', typeColors[doc.type])}>
                    {doc.type}
                  </Badge>
                  <Badge variant="outline" className={cn('text-xs', getStatusColor(doc.status))}>
                    {doc.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">{doc.safeguardRef ?? '-'}</span>
                  <span className="text-xs text-muted-foreground">v{doc.version}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(doc.updatedAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
