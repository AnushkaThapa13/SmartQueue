import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CheckCircle2, Clock, Ticket } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card, FilterBar } from '../components/PageHeader'
import StatCard from '../components/StatCard'
import DataTable from '../components/DataTable'
import { EmptyState, ErrorState, Loading } from '../components/States'
import { inputCls } from '../components/ui'

export default function Analytics() {
  const [departmentId, setDepartmentId] = useState('')
  const [days, setDays] = useState(7)
  const depts = useAsync(() => adminApi.getDepartments(), [])
  const { data, loading, error, reload } = useAsync(() => adminApi.getAnalytics({ departmentId, days }), [departmentId, days])

  const per = data?.perService || []
  const totalTokens = per.reduce((a, r) => a + r.total, 0)
  const completed = per.reduce((a, r) => a + r.completed, 0)
  const avg = per.length ? (per.reduce((a, r) => a + r.avgDuration, 0) / per.length).toFixed(1) : 0

  const columns = [
    { key: 'service', header: 'Service' },
    { key: 'department', header: 'Department' },
    { key: 'total', header: 'Tokens' },
    { key: 'completed', header: 'Completed' },
    { key: 'noShow', header: 'No-show' },
    { key: 'avgDuration', header: 'Avg. duration', render: (r) => `${r.avgDuration} min` },
  ]

  return (
    <>
      <PageHeader title="Analytics" subtitle="Queue volume and service performance from saved records." />
      <FilterBar>
        <select aria-label="Filter by department" className={`${inputCls} sm:w-56`} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
          <option value="">All departments</option>
          {(depts.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select aria-label="Date range" className={`${inputCls} sm:w-44`} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </FilterBar>

      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && per.length === 0 && <EmptyState title="No data yet" message="Statistics appear once students start using the queues." />}
      {data && per.length > 0 && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total tokens" value={totalTokens} icon={Ticket} />
            <StatCard label="Completed tokens" value={completed} icon={CheckCircle2} hint={`${Math.round((completed / totalTokens) * 100)}% completion rate`} />
            <StatCard label="Avg. service duration" value={`${avg} min`} icon={Clock} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-4 font-semibold text-slate-900">Tokens by service</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={per}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="service" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="mb-4 font-semibold text-slate-900">Daily queue volume</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="tokens" name="Tokens" stroke="#2563eb" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Service-wise comparison</h2>
            <DataTable columns={columns} rows={per.map((r, i) => ({ ...r, id: i }))} />
          </Card>
        </div>
      )}
    </>
  )
}
