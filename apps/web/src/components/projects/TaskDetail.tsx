import { useState } from 'react'
import { X, Clock, User, Tag } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, getPriorityColor, getStatusColor, formatRelativeTime } from '@/lib/utils'
import type { Task, TaskStatus, TaskPriority } from '@/types'

interface TaskDetailProps {
  task: Task | null
  open: boolean
  onClose: () => void
  onUpdate: (taskId: string, data: Partial<Task>) => void
}

interface Comment {
  id: string
  author: string
  content: string
  timestamp: string
}

const DEMO_COMMENTS: Comment[] = [
  {
    id: 'c1',
    author: 'Alex Chen',
    content: 'Started working on this. Will need access to the endpoint management console.',
    timestamp: '2026-03-25T10:00:00Z',
  },
  {
    id: 'c2',
    author: 'Sarah Kim',
    content: 'Access granted. Let me know if you need anything else.',
    timestamp: '2026-03-25T11:30:00Z',
  },
]

export function TaskDetail({ task, open, onClose, onUpdate }: TaskDetailProps) {
  const [newComment, setNewComment] = useState('')
  const [comments] = useState<Comment[]>(DEMO_COMMENTS)

  if (!task) return null

  function handleStatusChange(status: string) {
    onUpdate(task!.id, { status: status as TaskStatus })
  }

  function handlePriorityChange(priority: string) {
    onUpdate(task!.id, { priority: priority as TaskPriority })
  }

  function handleAddComment() {
    if (!newComment.trim()) return
    // In production this would call an API
    setNewComment('')
  }

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-lg pr-6">{task.title}</SheetTitle>
          <SheetDescription>
            Task in project - created {formatRelativeTime(task.createdAt)}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Status and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Select value={task.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Priority</Label>
              <Select value={task.priority} onValueChange={handlePriorityChange}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Metadata */}
          <div className="space-y-3">
            {task.assignedTo && (
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Assignee:</span>
                <span className="font-medium">{task.assignedTo}</span>
              </div>
            )}
            {task.dueDate && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Due:</span>
                <span className="font-medium">
                  {new Date(task.dueDate).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
            {task.safeguardId && (
              <div className="flex items-center gap-2 text-sm">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Safeguard:</span>
                <Badge variant="outline" className="text-xs font-mono">
                  {task.safeguardId}
                </Badge>
              </div>
            )}
            {task.tags.length > 0 && (
              <div className="flex items-center gap-2 text-sm flex-wrap">
                <Tag className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground shrink-0">Tags:</span>
                {task.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Description</Label>
            <p className="text-sm leading-relaxed">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <Separator />

          {/* Comments */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold">Comments ({comments.length})</h4>
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium">
                      {comment.author
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <span className="text-sm font-medium">{comment.author}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(comment.timestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground ml-8">{comment.content}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Textarea
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="min-h-[60px] text-sm"
              />
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={!newComment.trim()}
                onClick={handleAddComment}
              >
                Comment
              </Button>
            </div>
          </div>

          <Separator />

          {/* Activity Timeline */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Activity</h4>
            <div className="space-y-2">
              {[
                { action: 'Status changed to In Progress', time: '2026-03-25T09:00:00Z', actor: 'Alex Chen' },
                { action: 'Task created', time: task.createdAt, actor: 'Sarah Kim' },
              ].map((activity, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                  <div>
                    <span className="text-foreground">{activity.actor}</span>{' '}
                    <span className="text-muted-foreground">{activity.action}</span>
                    <span className="text-muted-foreground block">
                      {formatRelativeTime(activity.time)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
