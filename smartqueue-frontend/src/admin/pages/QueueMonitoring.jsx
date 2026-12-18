import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card, FilterBar } from '../components/PageHeader'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import { btnGhost, inputCls } from '../components/ui'

export default function QueueMonitoring() {
  const [departmentId, setDepartmentId] = useState('')
  const [serviceId, setServiceId] = useState('')

  const depts = useAsync(() => adminApi.getDepartments(), [])
  const services = useAsync(() => adminApi.getServices({ departmentId }), [departmentId])
  const queues = useAsync(() => adminApi.getQueueSnapshot({ departmentId, serviceId }), [departmentId, serviceId])

  // Simple polling every 15s. TODO: replace with WebSocket/STOMP subscription once the backend publishes queue events.
  useEffect(() => {
    const t = setInterval(() => queues.reload(true), 15000)
    return () => clearInterval(t)
  }, [queues.reload])

  // Admin view shows tokens and counts only - no student personal data.
  const columns = [
    { key: 'departmentName', header: 'Department' },
    { key: 'serviceName', header: 'Service' },
    { key: 'nowServing', header: 'Now serving', render: (r) => <span className="font-semibold text-blue-700">{r.nowServing}</span> },
    { key: 'waiting', header: 'Waiting' },
    { key: 'eta', header: 'Approx. wait', render: (r) => (r.waiting ? `~${r.waiting * r.avgDuration} min` : '-') },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <>
      <PageHeader
        title="Queue monitoring"
        subtitle="Live view of every service queue. Refreshes automatically."
        action={<button className={btnGhost} onClick={() => queues.reload()}><RefreshCw className="h-4 w-4" /> Refresh</button>}
      />
      <FilterBar>
        <select aria-label="Filter by department" className={`${inputCls} sm:w-56`} value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setServiceId('') }}>
          <option value="">All departments</option>
          {(depts.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select aria-label="Filter by service" className={`${inputCls} sm:w-56`} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
          <option value="">All services</option>
          {(services.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </FilterBar>
      <Card>
        <DataTable columns={columns} rows={queues.data} loading={queues.loading} error={queues.error} onRetry={queues.reload} emptyTitle="No queues to show" emptyMessage="No services match these filters." />
      </Card>
      <p className="mt-3 text-xs text-slate-500">Waiting time is an estimate: people ahead x average service duration.</p>
    </>
  )
}
