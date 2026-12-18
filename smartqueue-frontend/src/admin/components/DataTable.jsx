import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { EmptyState, ErrorState, Loading } from './States'

/*
 * columns: [{ key, header, render?(row) }]
 * Handles loading, error, empty and pagination states.
 */
export default function DataTable({ columns, rows, loading, error, onRetry, emptyTitle, emptyMessage, emptyAction, pageSize = 8 }) {
  const [page, setPage] = useState(1)
  const total = rows?.length || 0
  const pages = Math.max(1, Math.ceil(total / pageSize))

  useEffect(() => {
    if (page > pages) setPage(pages)
  }, [page, pages])

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  if (!total) return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />

  const visible = rows.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((row, i) => (
              <tr key={row.id ?? i} className="hover:bg-slate-50/70">
                {columns.map((c) => (
                  <td key={c.key} className="whitespace-nowrap px-4 py-3 text-slate-800">
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
          <span>
            Page {page} of {pages} ({total} records)
          </span>
          <div className="flex gap-2">
            <button aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button aria-label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
