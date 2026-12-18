import { Activity, Building2, ListOrdered, UserCog, Users } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card } from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { EmptyState, ErrorState, Loading } from '../components/States'

export default function Overview() {
  const { data, loading, error, reload } = useAsync(() => adminApi.getOverview(), [])

  return (
    <>
      <PageHeader title="Overview" subtitle="Live summary of students, staff, services and queues." />
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Total students" value={data.totals.students} icon={Users} />
            <StatCard label="Total staff" value={data.totals.staff} icon={UserCog} />
            <StatCard label="Active services" value={data.totals.services} icon={Building2} />
            <StatCard label="Active queues" value={data.totals.activeQueues} icon={ListOrdered} />
            <StatCard label="Currently waiting" value={data.totals.waiting} icon={Activity} hint="Across all queues" />
          </div>
          <Card className="mt-6">
            <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Recent activity</h2>
            {data.recent.length === 0 ? (
              <EmptyState title="No recent activity" message="Queue and account activity will appear here." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.recent.map((r) => (
                  <li key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
                    <span className="text-slate-800">{r.text}</span>
                    <span className="ml-4 whitespace-nowrap text-slate-500">{r.time}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  )
}
