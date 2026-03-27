import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  })
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date()
  const diff = now.getTime() - d.getTime()

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)

  if (seconds < 60) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  if (weeks < 4) return `${weeks}w ago`
  if (months < 12) return `${months}mo ago`
  return formatDate(d)
}

export function getMaturityLabel(level: number): string {
  const labels: Record<number, string> = {
    0: 'Not Implemented',
    1: 'Initial',
    2: 'Managed',
    3: 'Defined',
    4: 'Quantitatively Managed',
    5: 'Optimizing',
  }
  return labels[level] ?? 'Unknown'
}

export function getMaturityColor(level: number): string {
  const colors: Record<number, string> = {
    0: 'hsl(0, 0%, 50%)',
    1: 'hsl(0, 84%, 60%)',
    2: 'hsl(25, 95%, 53%)',
    3: 'hsl(45, 93%, 47%)',
    4: 'hsl(142, 71%, 45%)',
    5: 'hsl(217, 91%, 60%)',
  }
  return colors[level] ?? 'hsl(0, 0%, 50%)'
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    not_started: 'bg-gray-100 text-gray-700',
    in_progress: 'bg-blue-100 text-blue-700',
    implemented: 'bg-green-100 text-green-700',
    not_applicable: 'bg-gray-100 text-gray-500',
    todo: 'bg-gray-100 text-gray-700',
    review: 'bg-yellow-100 text-yellow-700',
    done: 'bg-green-100 text-green-700',
    draft: 'bg-gray-100 text-gray-700',
    approved: 'bg-green-100 text-green-700',
    archived: 'bg-gray-100 text-gray-500',
  }
  return colors[status] ?? 'bg-gray-100 text-gray-700'
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'bg-blue-100 text-blue-700',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
  }
  return colors[priority] ?? 'bg-gray-100 text-gray-700'
}

export function scoreToGrade(score: number): { grade: string; color: string } {
  if (score >= 90) return { grade: 'A', color: 'text-green-600' }
  if (score >= 80) return { grade: 'B', color: 'text-blue-600' }
  if (score >= 70) return { grade: 'C', color: 'text-yellow-600' }
  if (score >= 60) return { grade: 'D', color: 'text-orange-600' }
  return { grade: 'F', color: 'text-red-600' }
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

export function calculateComplianceScore(
  implemented: number,
  total: number
): number {
  if (total === 0) return 0
  return Math.round((implemented / total) * 100)
}
