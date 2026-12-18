import { useState } from 'react'
import { Plus } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card, FilterBar } from '../components/PageHeader'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import Modal from '../components/Modal'
import Field from '../components/Field'
import { useToast } from '../components/Toast'
import { btnGhost, btnPrimary, inputCls, linkBtn } from '../components/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function StaffForm({ initial, departments, services, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    email: initial.email || '',
    phone: initial.phone || '',
    departmentId: initial.departmentId || '',
    serviceId: initial.serviceId || '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value, ...(k === 'departmentId' ? { serviceId: '' } : {}) })
  const deptServices = services.filter((s) => s.departmentId === Number(form.departmentId) && s.active)

  const submit = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!EMAIL_RE.test(form.email)) e.email = 'Enter a valid email address'
    if (form.phone && !/^\d{10}$/.test(form.phone)) e.phone = 'Phone number must be 10 digits'
    if (!form.departmentId) e.departmentId = 'Select a department'
    if (!form.serviceId) e.serviceId = 'Assign a service'
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await onSubmit({ ...form, name: form.name.trim(), departmentId: Number(form.departmentId), serviceId: Number(form.serviceId) })
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {errors.form && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>}
      <Field label="Full name" required error={errors.name}>
        <input className={inputCls} value={form.name} onChange={set('name')} />
      </Field>
      <Field label="College email" required error={errors.email}>
        <input type="email" className={inputCls} value={form.email} onChange={set('email')} />
      </Field>
      <Field label="Phone" error={errors.phone}>
        <input className={inputCls} value={form.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Department" required error={errors.departmentId}>
          <select className={inputCls} value={form.departmentId} onChange={set('departmentId')}>
            <option value="">Select</option>
            {departments.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field label="Assigned service" required error={errors.serviceId}>
          <select className={inputCls} value={form.serviceId} onChange={set('serviceId')} disabled={!form.departmentId}>
            <option value="">Select</option>
            {deptServices.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save staff'}</button>
      </div>
    </form>
  )
}

export default function Staff() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const staff = useAsync(() => adminApi.getStaff(), [])
  const lookups = useAsync(() => Promise.all([adminApi.getDepartments(), adminApi.getServices()]), [])
  const [editing, setEditing] = useState(null)

  const [departments, services] = lookups.data || [[], []]
  const q = search.trim().toLowerCase()
  const rows = (staff.data || []).filter((s) => !q || [s.name, s.email, s.departmentName].some((v) => v.toLowerCase().includes(q)))

  const save = async (values) => {
    if (editing.id) await adminApi.updateStaff(editing.id, values)
    else await adminApi.createStaff(values)
    toast(editing.id ? 'Staff updated' : 'Staff added')
    setEditing(null)
    staff.reload(true)
  }

  const toggle = async (r) => {
    try {
      await adminApi.updateStaff(r.id, { active: !r.active })
      toast(r.active ? 'Staff account deactivated' : 'Staff account activated')
      staff.reload(true)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const addBtn = (
    <button className={btnPrimary} onClick={() => setEditing({})} disabled={!lookups.data}>
      <Plus className="h-4 w-4" /> Add staff
    </button>
  )

  const columns = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'departmentName', header: 'Department' },
    { key: 'serviceName', header: 'Service' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-4">
          <button className={linkBtn} onClick={() => setEditing(r)}>Edit</button>
          <button className={linkBtn} onClick={() => toggle(r)}>{r.active ? 'Deactivate' : 'Activate'}</button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Staff" subtitle="Add staff and assign them to a department and service." action={addBtn} />
      <FilterBar>
        <input aria-label="Search staff" className={`${inputCls} sm:w-72`} placeholder="Search name, email or department" value={search} onChange={(e) => setSearch(e.target.value)} />
      </FilterBar>
      <Card>
        <DataTable columns={columns} rows={rows} loading={staff.loading} error={staff.error} onRetry={staff.reload} emptyTitle="No staff found" emptyMessage="Add a staff member and assign a service to let them run a queue." />
      </Card>

      <Modal open={!!editing} title={editing?.id ? 'Edit staff' : 'Add staff'} onClose={() => setEditing(null)}>
        {editing && <StaffForm initial={editing} departments={departments} services={services} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </>
  )
}
