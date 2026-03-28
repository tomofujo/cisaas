import { useState, useMemo } from 'react'
import {
  DndContext,
  closestCorners,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { TaskCard } from './TaskCard'
import { TaskDetail } from './TaskDetail'
import { cn } from '@/lib/utils'
import type { Task, TaskStatus } from '@/types'

interface KanbanBoardProps {
  projectId: string
}

interface Column {
  id: TaskStatus | 'backlog' | 'blocked'
  title: string
  color: string
}

const COLUMNS: Column[] = [
  { id: 'backlog', title: 'Backlog', color: 'bg-gray-400' },
  { id: 'todo', title: 'To Do', color: 'bg-blue-400' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-yellow-400' },
  { id: 'blocked', title: 'Blocked', color: 'bg-red-400' },
  { id: 'review', title: 'Review', color: 'bg-purple-400' },
  { id: 'done', title: 'Done', color: 'bg-green-400' },
]

const DEMO_TASKS: Task[] = [
  {
    id: 'task-1', projectId: 'proj-1', title: 'Deploy endpoint detection agents',
    description: 'Roll out CrowdStrike Falcon to all endpoints',
    status: 'in_progress', priority: 'high', assignedTo: 'Alex Chen',
    dueDate: '2026-04-15', safeguardId: '10.1', tags: ['endpoint'],
    createdBy: 'Sarah Kim', createdAt: '2026-03-01T10:00:00Z', updatedAt: '2026-03-20T14:00:00Z', order: 0,
  },
  {
    id: 'task-2', projectId: 'proj-1', title: 'Configure MFA for all admin accounts',
    description: 'Enable MFA on Microsoft Entra ID for all privileged accounts',
    status: 'todo', priority: 'critical', assignedTo: 'Jordan Patel',
    dueDate: '2026-04-01', safeguardId: '6.5', tags: ['identity'],
    createdBy: 'Alex Chen', createdAt: '2026-03-05T09:00:00Z', updatedAt: '2026-03-05T09:00:00Z', order: 0,
  },
  {
    id: 'task-3', projectId: 'proj-1', title: 'Complete asset inventory spreadsheet',
    description: 'Document all hardware and virtual assets',
    status: 'done', priority: 'medium', assignedTo: 'Casey Williams',
    dueDate: '2026-03-20', safeguardId: '1.1', tags: ['inventory'],
    createdBy: 'Alex Chen', createdAt: '2026-02-15T08:00:00Z', updatedAt: '2026-03-18T16:00:00Z', order: 0,
  },
  {
    id: 'task-4', projectId: 'proj-1', title: 'Review firewall rules',
    description: 'Audit and document all firewall rules across network segments',
    status: 'review', priority: 'medium', assignedTo: 'Sarah Kim',
    dueDate: '2026-04-10', safeguardId: '4.4', tags: ['network'],
    createdBy: 'Alex Chen', createdAt: '2026-03-10T11:00:00Z', updatedAt: '2026-03-22T09:00:00Z', order: 0,
  },
  {
    id: 'task-5', projectId: 'proj-1', title: 'Set up vulnerability scanning schedule',
    description: 'Configure weekly automated vulnerability scans',
    status: 'todo', priority: 'high', assignedTo: 'Jordan Patel',
    dueDate: '2026-04-05', safeguardId: '7.5', tags: ['vulnerability'],
    createdBy: 'Sarah Kim', createdAt: '2026-03-12T10:00:00Z', updatedAt: '2026-03-12T10:00:00Z', order: 1,
  },
  {
    id: 'task-6', projectId: 'proj-1', title: 'Implement data classification policy',
    status: 'backlog' as TaskStatus, priority: 'low',
    dueDate: '2026-05-01', safeguardId: '3.1', tags: ['data'],
    createdBy: 'Alex Chen', createdAt: '2026-03-15T14:00:00Z', updatedAt: '2026-03-15T14:00:00Z', order: 0,
  },
  {
    id: 'task-7', projectId: 'proj-1', title: 'Waiting on vendor license key',
    description: 'Blocked until we receive the SIEM license from vendor',
    status: 'blocked' as TaskStatus, priority: 'high', assignedTo: 'Alex Chen',
    dueDate: '2026-04-20', safeguardId: '8.2', tags: ['siem'],
    createdBy: 'Sarah Kim', createdAt: '2026-03-18T09:00:00Z', updatedAt: '2026-03-22T11:00:00Z', order: 0,
  },
]

function KanbanColumn({
  column,
  tasks,
  onTaskClick,
}: {
  column: Column
  tasks: Task[]
  onTaskClick: (task: Task) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      className={cn(
        'flex flex-col w-72 shrink-0 rounded-lg border bg-muted/30',
        isOver && 'ring-2 ring-primary/50'
      )}
    >
      <div className="flex items-center gap-2 p-3 border-b">
        <div className={cn('w-2.5 h-2.5 rounded-full', column.color)} />
        <h3 className="text-sm font-semibold flex-1">{column.title}</h3>
        <Badge variant="secondary" className="text-xs">
          {tasks.length}
        </Badge>
      </div>
      <ScrollArea className="flex-1 p-2">
        <div ref={setNodeRef} className="space-y-2 min-h-[100px]">
          <SortableContext
            items={tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
            ))}
          </SortableContext>
        </div>
      </ScrollArea>
    </div>
  )
}

export function KanbanBoard({ projectId }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<Task[]>(DEMO_TASKS)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [activeTask, setActiveTask] = useState<Task | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const tasksByColumn = useMemo(() => {
    const map: Record<string, Task[]> = {}
    for (const col of COLUMNS) {
      map[col.id] = tasks.filter((t) => t.status === col.id)
    }
    return map
  }, [tasks])

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id)
    setActiveTask(task ?? null)
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null)
    const { active, over } = event
    if (!over) return

    const taskId = active.id as string
    let targetColumn: string | undefined

    // Check if dropped over a column
    const col = COLUMNS.find((c) => c.id === over.id)
    if (col) {
      targetColumn = col.id
    } else {
      // Dropped over another task - find its column
      const overTask = tasks.find((t) => t.id === over.id)
      if (overTask) {
        targetColumn = overTask.status
      }
    }

    if (!targetColumn) return

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, status: targetColumn as TaskStatus } : t
      )
    )
  }

  function handleTaskClick(task: Task) {
    setSelectedTask(task)
    setDetailOpen(true)
  }

  function handleTaskUpdate(taskId: string, data: Partial<Task>) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, ...data } : t))
    )
    if (selectedTask?.id === taskId) {
      setSelectedTask((prev) => (prev ? { ...prev, ...data } : prev))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Project Board</h1>
          <p className="text-muted-foreground">
            Drag tasks between columns to update their status
          </p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={tasksByColumn[column.id] ?? []}
              onTaskClick={handleTaskClick}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} /> : null}
        </DragOverlay>
      </DndContext>

      <TaskDetail
        task={selectedTask}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onUpdate={handleTaskUpdate}
      />
    </div>
  )
}
