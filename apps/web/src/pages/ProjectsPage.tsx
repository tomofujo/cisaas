import { useState } from 'react'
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
import type { Project } from '@/types'

const DEMO_PROJECTS: (Project & { priority: string; progress: number; tasksDone: number; tasksTotal: number })[] = [
  {
    id: 'proj-1',
    organisationId: 'org-1',
    name: 'IG2 Compliance Remediation',
    description: 'Close gaps identified in Q1 assessment to achieve IG2 compliance',
    status: 'active',
    startDate: '2026-01-15T00:00:00Z',
    dueDate: '2026-06-30T00:00:00Z',
    createdBy: 'user-1',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-03-20T14:00:00Z',
    tasks: [],
    members: ['user-1', 'user-2', 'user-3'],
    priority: 'high',
    progress: 45,
    tasksDone: 9,
    tasksTotal: 20,
  },
  {
    id: 'proj-2',
    organisationId: 'org-1',
    name: 'SIEM Deployment',
    description: 'Deploy and configure Microsoft Sentinel across all environments',
    status: 'active',
    startDate: '2026-02-01T00:00:00Z',
    dueDate: '2026-05-15T00:00:00Z',
    createdBy: 'user-1',
    createdAt: '2026-01-25T10:00:00Z',
    updatedAt: '2026-03-18T11:00:00Z',
    tasks: [],
    members: ['user-1', 'user-3'],
    priority: 'critical',
    progress: 30,
    tasksDone: 3,
    tasksTotal: 10,
  },
  {
    id: 'proj-3',
    organisationId: 'org-1',
    name: 'Policy Documentation',
    description: 'Create and update all required security policies and procedures',
    status: 'planning',
    startDate: '2026-04-01T00:00:00Z',
    dueDate: '2026-07-31T00:00:00Z',
    createdBy: 'user-2',
    createdAt: '2026-03-01T08:00:00Z',
    updatedAt: '2026-03-15T09:00:00Z',
    tasks: [],
    members: ['user-2'],
    priority: 'medium',
    progress: 0,
    tasksDone: 0,
    tasksTotal: 15,
  },
  {
    id: 'proj-4',
    organisationId: 'org-1',
    name: 'Endpoint Protection Rollout',
    description: 'Complete deployment of Microsoft Defender to all workstations',
    status: 'completed',
    startDate: '2025-10-01T00:00:00Z',
    dueDate: '2025-12-31T00:00:00Z',
    createdBy: 'user-1',
    createdAt: '2025-09-15T09:00:00Z',
    updatedAt: '2025-12-20T16:00:00Z',
    tasks: [],
    members: ['user-1', 'user-3'],
    priority: 'high',
    progress: 100,
    tasksDone: 8,
    tasksTotal: 8,
  },
]

export default function ProjectsPage() {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [projects] = useState(DEMO_PROJECTS)

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false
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
            <h3 className="text-lg font-semibold mb-1">No projects found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create a project to start tracking your remediation work.
            </p>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => (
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
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className={cn('text-xs', getPriorityColor(project.priority))}>
                    {project.priority}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {project.tasksDone}/{project.tasksTotal} tasks
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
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
          ))}
        </div>
      )}
    </div>
  )
}
