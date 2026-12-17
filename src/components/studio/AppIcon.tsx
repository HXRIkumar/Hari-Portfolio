import {
  BriefcaseBusiness,
  FileText,
  Mail,
  Terminal,
  Info,
  UserRound,
  Settings,
} from 'lucide-react'
import type { AppId } from './desktop-model'

export function AppIcon({ app, small = false }: { app: AppId; small?: boolean }) {
  const icons = {
    start: UserRound,
    about: UserRound,
    projects: BriefcaseBusiness,
    experience: BriefcaseBusiness,
    resume: FileText,
    contact: Mail,
    terminal: Terminal,
    credits: Info,
    settings: Settings,
    notes: FileText,
  }
  const Icon = icons[app]
  return (
    <span
      className={`app-icon app-icon-${app} ${small ? 'app-icon-small' : ''}`}
      aria-hidden="true"
    >
      {app === 'projects' ? (
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M32 6H15a9 9 0 0 0-9 9v34a9 9 0 0 0 9 9h17V6Z" fill="#69c7ff" />
          <path d="M32 6h17a9 9 0 0 1 9 9v34a9 9 0 0 1-9 9H32V6Z" fill="#e5f5ff" />
          <path
            d="M23 24v4m20-4v4M19 39c7 7 20 7 27-1M34 11l-5 24h8v17"
            stroke="#0e3c6b"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : app === 'about' || app === 'start' ? (
        <span className="app-monogram">h.</span>
      ) : app === 'notes' ? (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          style={{ width: '100%', height: '100%', filter: 'none' }}
        >
          <path d="M0 0h64v64H0z" fill="#fffefa" />
          <path d="M0 0h64v19H0z" fill="#e7b53c" />
          <path d="M0 18h64" stroke="#c99520" />
          <path
            d="M13 30h38M13 40h38M13 50h27"
            stroke="#c6c6c1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <Icon strokeWidth={1.5} />
      )}
    </span>
  )
}
