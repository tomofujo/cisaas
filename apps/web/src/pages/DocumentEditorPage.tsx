import { useParams } from 'react-router-dom'
import { DocumentEditor } from '@/components/documents/DocumentEditor'

export default function DocumentEditorPage() {
  const { id } = useParams<{ id: string }>()

  if (!id) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Document not found.</p>
      </div>
    )
  }

  return <DocumentEditor docId={id} />
}
