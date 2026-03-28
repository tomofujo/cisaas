import { useNavigate } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn, formatDate, getStatusColor } from '@/lib/utils'
import type { DocumentStatus } from '@/types'

interface DocumentItem {
  id: string
  title: string
  type: string
  status: DocumentStatus
  version: number
  updatedAt: string
}

interface DocumentListProps {
  documents: DocumentItem[]
}

const typeColors: Record<string, string> = {
  policy: 'bg-blue-100 text-blue-700',
  procedure: 'bg-purple-100 text-purple-700',
  standard: 'bg-teal-100 text-teal-700',
  guideline: 'bg-amber-100 text-amber-700',
}

export function DocumentList({ documents }: DocumentListProps) {
  const navigate = useNavigate()

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-1">No documents</h3>
          <p className="text-sm text-muted-foreground">
            No documents match the current filters.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <Card
          key={doc.id}
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate(`/documents/${doc.id}`)}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted shrink-0">
                <FileText className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{doc.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    variant="outline"
                    className={cn('text-xs capitalize', typeColors[doc.type])}
                  >
                    {doc.type}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn('text-xs', getStatusColor(doc.status))}
                  >
                    {doc.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">v{doc.version}</span>
                </div>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">
                {formatDate(doc.updatedAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
