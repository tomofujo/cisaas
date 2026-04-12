import { useState, useEffect } from 'react'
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
import { useAuthStore } from '@/stores/auth'
import { documentApi } from '@/lib/api'
import type { Document } from '@/types'

const typeColors: Record<string, string> = {
  policy: 'bg-blue-100 text-blue-700',
  procedure: 'bg-purple-100 text-purple-700',
  standard: 'bg-teal-100 text-teal-700',
}

export default function DocumentsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [documents, setDocuments] = useState<Document[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchDocuments() {
      if (!user?.organisationId) {
        setIsLoading(false)
        return
      }
      try {
        const data = await documentApi.list(user.organisationId)
        setDocuments(data)
      } catch {
        // API may return empty if no documents yet
      } finally {
        setIsLoading(false)
      }
    }
    fetchDocuments()
  }, [user?.organisationId])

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
            <h3 className="text-lg font-semibold mb-1">
              {isLoading ? 'Loading documents...' : 'No documents yet'}
            </h3>
            {!isLoading && (
              <>
                <p className="text-sm text-muted-foreground mb-1">
                  Create security policies, procedures, and standards mapped to CIS Controls.
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Use the AI assistant to generate document templates based on your technology stack.
                </p>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Generate Document
                </Button>
              </>
            )}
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
                  <Badge variant="outline" className={cn('text-xs', typeColors[doc.type] ?? '')}>
                    {doc.type}
                  </Badge>
                  <Badge variant="outline" className={cn('text-xs', getStatusColor(doc.status))}>
                    {doc.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">{doc.safeguardRef ?? '-'}</span>
                  <span className="text-xs text-muted-foreground">v{doc.version ?? 1}</span>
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
