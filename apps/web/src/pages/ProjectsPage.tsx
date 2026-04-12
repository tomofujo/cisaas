import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, KanbanSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, formatDate, getStatusColor, getPriorityColor } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'
import { projectApi } from '@/lib/api'
import type { Project } from '@/types'

export default function ProjectsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchProjects() {
      if (!user?.organisationId) {
        setIsLoading(false)
        return
      }
      try {
        const data = await projectApi.list(user.organisationId)
        setProjects(data)
      } catch {
        // API may return empty if no projects yet
      } finally {
        setIsLoading(false)
      }
    }
    fetchProjects()
  }, [user?.organisationId])

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    if (priorityFilter !== 'all' && (p as { priority?: string }).priority !== priorityFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">Track remediation and implementation projects</p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="planning">Planning</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="on_hold">On Hold</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <KanbanSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">
              {isLoading ? 'Loading projects...' : 'No projects yet'}
            </h3>
            {!isLoading && (
              <>
                <p className="text-sm text-muted-foreground mb-1">
                  Create projects to track remediation work identified in your assessments.
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Each project has a Kanban board, task assignments, and progress tracking.
                </p>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  New Project
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const proj = project as Project & { priority?: string; progress?: number; tasksDone?: number; tasksTotal?: number }
            return (
              <Card
                key={project.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base font-semibold leading-tight">
                      {project.name}
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className={cn('shrink-0 text-xs', getStatusColor(project.status))}
                    >
                      {project.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  {project.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {project.description}
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  {proj.priority && (
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className={cn('text-xs', getPriorityColor(proj.priority))}>
                        {proj.priority}
                      </Badge>
                      {proj.tasksTotal != null && (
                        <span className="text-sm text-muted-foreground">
                          {proj.tasksDone ?? 0}/{proj.tasksTotal} tasks
                        </span>
                      )}
                    </div>
                  )}
                  {proj.progress != null && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span>
                        <span>{proj.progress}%</span>
                      </div>
                      <Progress value={proj.progress} className="h-2" />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    {project.startDate && (
                      <div>
                        <span className="font-medium">Start:</span> {formatDate(project.startDate)}
                      </div>
                    )}
                    {project.dueDate && (
                      <div>
                        <span className="font-medium">Due:</span> {formatDate(project.dueDate)}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
