import { useState } from 'react'
import { Plus } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card, FilterBar } from '../components/PageHeader'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import Modal, { ConfirmDialog } from '../components/Modal'
import Field from '../components/Field'
import { useToast } from '../components/Toast'
import { btnGhost, btnPrimary, inputCls, linkBtn } from '../components/ui'

function ServiceForm({ initial, departments, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    departmentId: initial.departmentId || '',
    description: initial.description || '',
    avgDuration: initial.avgDuration ?? 5,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.name.trim()) e.name = 'Service name is required'
    if (!form.departmentId) e.departmentId = 'Select a department'
    const d = Number(form.avgDuration)
    if (!d || d < 1 || d > 120) e.avgDuration = 'Enter minutes between 1 and 120'
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await onSubmit({ ...form, name: form.name.trim(), departmentId: Number(form.departmentId), avgDuration: d })
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {errors.form && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>}
      <Field label="Service name" required error={errors.name}>
        <input className={inputCls} value={form.name} onChange={set('name')} placeholder="e.g. Refund Query" />
      </Field>
      <Field label="Department" required error={errors.departmentId}>
        <select className={inputCls} value={form.departmentId} onChange={set('departmentId')}>
          <option value="">Select department</option>
          {departments.filter((d) => d.active || d.id === initial.departmentId).map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Description">
        <textarea rows={3} className={inputCls} value={form.description} onChange={set('description')} />
      </Field>
      <Field label="Average service duration (minutes)" required error={errors.avgDuration} hint="Used as the starting point for the estimated waiting time.">
        <input type="number" min="1" max="120" className={inputCls} value={form.avgDuration} onChange={set('avgDuration')} />
      </Field>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save service'}</button>
      </div>
    </form>
  )
}

export default function Services() {
  const toast = useToast()
  const [deptFilter, setDeptFilter] = useState('')
  const depts = useAsync(() => adminApi.getDepartments(), [])
  const { data, loading, error, reload } = useAsync(() => adminApi.getServices({ departmentId: deptFilter }), [deptFilter])
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  const save = async (values) => {
    if (editing.id) await adminApi.updateService(editing.id, values)
    else await adminApi.createService(values)
    toast(editing.id ? 'Service updated' : 'Service created')
    setEditing(null)
    reload(true)
  }

  const toggle = async () => {
    setBusy(true)
    try {
      await adminApi.setServiceActive(confirm.id, !confirm.active)
      toast(confirm.active ? 'Service deactivated' : 'Service activated')
      setConfirm(null)
      reload(true)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const addBtn = (
    <button className={btnPrimary} onClick={() => setEditing({})} disabled={!depts.data}>
      <Plus className="h-4 w-4" /> Add service
    </button>
  )

  const columns = [
    { key: 'name', header: 'Service' },
    { key: 'departmentName', header: 'Department' },
    { key: 'avgDuration', header: 'Avg. duration', render: (r) => `${r.avgDuration} min` },
    { key: 'status', header: 'Availability', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-4">
          <button className={linkBtn} onClick={() => setEditing(r)}>Edit</button>
          <button className={linkBtn} onClick={() => setConfirm(r)}>{r.active ? 'Deactivate' : 'Activate'}</button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Services" subtitle="Services offered under each department." action={addBtn} />
      <FilterBar>
        <select aria-label="Filter by department" className={`${inputCls} sm:w-56`} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="">All departments</option>
          {(depts.data || []).map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </FilterBar>
      <Card>
        <DataTable columns={columns} rows={data} loading={loading} error={error} onRetry={reload} emptyTitle="No services found" emptyMessage="Add a service under a department so students can join its queue." />
      </Card>

      <Modal open={!!editing} title={editing?.id ? 'Edit service' : 'Add service'} onClose={() => setEditing(null)}>
        {editing && <ServiceForm initial={editing} departments={depts.data || []} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.active ? 'Deactivate service?' : 'Activate service?'}
        message={confirm?.active ? `Students will no longer be able to join the queue for ${confirm?.name}.` : `${confirm?.name} will be available to students again.`}
        confirmLabel={confirm?.active ? 'Deactivate' : 'Activate'}
        danger={confirm?.active}
        busy={busy}
        onConfirm={toggle}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
