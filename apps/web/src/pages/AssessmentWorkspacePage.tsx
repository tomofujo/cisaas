import { useParams } from 'react-router-dom'
import { AssessmentWorkspace } from '@/components/assessment/AssessmentWorkspace'

export default function AssessmentWorkspacePage() {
  const { id } = useParams<{ id: string }>()

  if (!id) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Assessment not found.</p>
      </div>
    )
  }

  return <AssessmentWorkspace assessmentId={id} />
}
