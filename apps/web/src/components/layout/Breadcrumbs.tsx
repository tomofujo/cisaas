import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Crumb {
  label: string
  href?: string
}

function getCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split('/').filter(Boolean)
  const crumbs: Crumb[] = [{ label: 'Home', href: '/' }]

  const labels: Record<string, string> = {
    assessments: 'Assessments',
    documents: 'Documents',
    projects: 'Projects',
    reports: 'Reports',
    reference: 'Reference Library',
    ai: 'AI Assistant',
    settings: 'Settings',
    onboarding: 'Onboarding',
  }

  let path = ''
  segments.forEach((seg, i) => {
    path += `/${seg}`
    const label = labels[seg] ?? seg.charAt(0).toUpperCase() + seg.slice(1)
    const isLast = i === segments.length - 1
    crumbs.push({ label, href: isLast ? undefined : path })
  })

  return crumbs
}

export function Breadcrumbs() {
  const location = useLocation()
  const crumbs = getCrumbs(location.pathname)

  if (crumbs.length <= 1) return null

  return (
    <nav className="flex items-center text-sm text-muted-foreground" aria-label="Breadcrumb">
      {crumbs.map((crumb, i) => (
        <div key={i} className="flex items-center">
          {i > 0 && <ChevronRight className="mx-1.5 h-3.5 w-3.5" />}
          {i === 0 ? (
            <Link to="/" className="hover:text-foreground transition-colors">
              <Home className="h-3.5 w-3.5" />
            </Link>
          ) : crumb.href ? (
            <Link to={crumb.href} className={cn('hover:text-foreground transition-colors')}>
              {crumb.label}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{crumb.label}</span>
          )}
        </div>
      ))}
    </nav>
  )
}
