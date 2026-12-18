import { AlertCircle, Inbox, Loader2 } from 'lucide-react'
import { btnGhost } from './ui'

export function Loading({ label = 'Loading...' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  )
}

export function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <Inbox className="mb-3 h-8 w-8 text-slate-400" />
      <p className="font-medium text-slate-800">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center py-12 text-center">
      <AlertCircle className="mb-3 h-8 w-8 text-red-500" />
      <p className="font-medium text-slate-800">Could not load data</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>
      {onRetry && (
        <button onClick={() => onRetry()} className={`${btnGhost} mt-4`}>
          Try again
        </button>
      )}
    </div>
  )
}
