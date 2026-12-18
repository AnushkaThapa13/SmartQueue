import { useState } from 'react'
import { Plus } from 'lucide-react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card } from '../components/PageHeader'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import Modal, { ConfirmDialog } from '../components/Modal'
import Field from '../components/Field'
import { useToast } from '../components/Toast'
import { btnGhost, btnPrimary, inputCls, linkBtn } from '../components/ui'

function DepartmentForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({ name: initial.name || '', description: initial.description || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Department name is required'
    else if (form.name.trim().length < 3) e.name = 'Use at least 3 characters'
    if (form.description.length > 200) e.description = 'Keep the description under 200 characters'
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await onSubmit({ name: form.name.trim(), description: form.description.trim() })
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {errors.form && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.form}</p>}
      <Field label="Department name" required error={errors.name}>
        <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Fee Cell" />
      </Field>
      <Field label="Description" error={errors.description}>
        <textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save department'}</button>
      </div>
    </form>
  )
}

export default function Departments() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => adminApi.getDepartments(), [])
  const [editing, setEditing] = useState(null) // {} = new, object = edit
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  const save = async (values) => {
    if (editing.id) await adminApi.updateDepartment(editing.id, values)
    else await adminApi.createDepartment(values)
    toast(editing.id ? 'Department updated' : 'Department created')
    setEditing(null)
    reload(true)
  }

  const toggle = async () => {
    setBusy(true)
    try {
      await adminApi.setDepartmentActive(confirm.id, !confirm.active)
      toast(confirm.active ? 'Department deactivated' : 'Department activated')
      setConfirm(null)
      reload(true)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const addBtn = (
    <button className={btnPrimary} onClick={() => setEditing({})}>
      <Plus className="h-4 w-4" /> Add department
    </button>
  )

  const columns = [
    { key: 'name', header: 'Department' },
    { key: 'description', header: 'Description', render: (r) => <span className="text-slate-600">{r.description || '-'}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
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
      <PageHeader title="Departments" subtitle="College facilities such as Fee Cell, Exam Cell and Stationery." action={addBtn} />
      <Card>
        <DataTable columns={columns} rows={data} loading={loading} error={error} onRetry={reload} emptyTitle="No departments yet" emptyMessage="Add your first college facility to get started." emptyAction={addBtn} />
      </Card>

      <Modal open={!!editing} title={editing?.id ? 'Edit department' : 'Add department'} onClose={() => setEditing(null)}>
        {editing && <DepartmentForm initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.active ? 'Deactivate department?' : 'Activate department?'}
        message={confirm?.active ? `${confirm?.name} and its services will be hidden from students.` : `${confirm?.name} will be visible to students again.`}
        confirmLabel={confirm?.active ? 'Deactivate' : 'Activate'}
        danger={confirm?.active}
        busy={busy}
        onConfirm={toggle}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
