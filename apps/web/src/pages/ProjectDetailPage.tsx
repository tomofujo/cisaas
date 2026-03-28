import { useParams } from 'react-router-dom'
import { KanbanBoard } from '@/components/projects/KanbanBoard'

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()

  if (!id) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Project not found.</p>
      </div>
    )
  }

  return <KanbanBoard projectId={id} />
}
