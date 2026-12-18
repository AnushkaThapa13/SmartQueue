import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card, FilterBar } from '../components/PageHeader'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import Modal, { ConfirmDialog } from '../components/Modal'
import { useToast } from '../components/Toast'
import { inputCls, linkBtn } from '../components/ui'

export default function Students() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('all')
  const [viewing, setViewing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const { data, loading, error, reload } = useAsync(() => adminApi.getStudents({ search: debounced, status }), [debounced, status])

  const toggle = async () => {
    setBusy(true)
    try {
      await adminApi.setStudentActive(confirm.id, !confirm.active)
      toast(confirm.active ? 'Student account deactivated' : 'Student account activated')
      setConfirm(null)
      reload(true)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'name', header: 'Name' },
    { key: 'rollNo', header: 'Roll no.' },
    { key: 'email', header: 'Email' },
    { key: 'course', header: 'Course' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-4">
          <button className={linkBtn} onClick={() => setViewing(r)}>View</button>
          <button className={linkBtn} onClick={() => setConfirm(r)}>{r.active ? 'Deactivate' : 'Activate'}</button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Students" subtitle="Search student records and manage account status." />
      <FilterBar>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input aria-label="Search students" className={`${inputCls} pl-9`} placeholder="Search name, email or roll no." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select aria-label="Filter by status" className={`${inputCls} sm:w-44`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </FilterBar>
      <Card>
        <DataTable columns={columns} rows={data} loading={loading} error={error} onRetry={reload} emptyTitle="No students found" emptyMessage="Try a different search or filter." />
      </Card>

      <Modal open={!!viewing} title="Student details" onClose={() => setViewing(null)}>
        {viewing && (
          <dl className="grid grid-cols-3 gap-y-3 text-sm">
            {[['Name', viewing.name], ['Roll no.', viewing.rollNo], ['Email', viewing.email], ['Course', viewing.course], ['Status', viewing.active ? 'Active' : 'Inactive']].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-slate-500">{k}</dt>
                <dd className="col-span-2 text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.active ? 'Deactivate student?' : 'Activate student?'}
        message={confirm ? `${confirm.name} will ${confirm.active ? 'no longer be able to log in or join queues' : 'be able to log in and join queues again'}.` : ''}
        confirmLabel={confirm?.active ? 'Deactivate' : 'Activate'}
        danger={confirm?.active}
        busy={busy}
        onConfirm={toggle}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
