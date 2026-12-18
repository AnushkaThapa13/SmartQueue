import { useEffect, useState } from 'react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card } from '../components/PageHeader'
import { EmptyState, ErrorState, Loading } from '../components/States'
import { useToast } from '../components/Toast'
import { btnGhost, btnPrimary, inputCls } from '../components/ui'

export default function Timings() {
  const toast = useToast()
  const [serviceId, setServiceId] = useState('')
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const services = useAsync(() => adminApi.getServices(), [])
  const timings = useAsync(() => (serviceId ? adminApi.getTimings(serviceId) : Promise.resolve(null)), [serviceId])

  useEffect(() => {
    if (timings.data) {
      setRows(timings.data)
      setErrors({})
    }
  }, [timings.data])

  const update = (i, patch) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  const save = async () => {
    const e = {}
    rows.forEach((r, i) => {
      if (r.open && (!r.start || !r.end)) e[i] = 'Set both start and end time'
      else if (r.open && r.end <= r.start) e[i] = 'End time must be after start time'
    })
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await adminApi.saveTimings(serviceId, rows)
      toast('Service timings saved')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const grouped = (services.data || []).reduce((acc, s) => {
    ;(acc[s.departmentName] ||= []).push(s)
    return acc
  }, {})

  return (
    <>
      <PageHeader title="Timings" subtitle="Set operating days and hours for each service." />
      <div className="mb-4 sm:w-80">
        <select aria-label="Select service" className={inputCls} value={serviceId} onChange={(e) => setServiceId(e.target.value)} disabled={services.loading}>
          <option value="">{services.loading ? 'Loading services...' : 'Select a service'}</option>
          {Object.entries(grouped).map(([dept, list]) => (
            <optgroup key={dept} label={dept}>
              {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      {services.error && <ErrorState message={services.error} onRetry={services.reload} />}

      <Card>
        {!serviceId && !services.error && <EmptyState title="Select a service" message="Choose a service above to view and edit its operating hours." />}
        {serviceId && timings.loading && <Loading />}
        {serviceId && timings.error && <ErrorState message={timings.error} onRetry={timings.reload} />}
        {serviceId && !timings.loading && !timings.error && rows.length > 0 && (
          <div>
            <ul className="divide-y divide-slate-100">
              {rows.map((r, i) => (
                <li key={r.day} className="grid items-center gap-3 px-5 py-4 sm:grid-cols-[10rem_8rem_1fr]">
                  <span className="font-medium text-slate-800">{r.day}</span>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={r.open} onChange={(e) => update(i, { open: e.target.checked })} />
                    {r.open ? 'Open' : 'Closed'}
                  </label>
                  <div>
                    <div className="flex items-center gap-2">
                      <input aria-label={`${r.day} start time`} type="time" className={`${inputCls} w-32`} value={r.start} disabled={!r.open} onChange={(e) => update(i, { start: e.target.value })} />
                      <span className="text-slate-500">to</span>
                      <input aria-label={`${r.day} end time`} type="time" className={`${inputCls} w-32`} value={r.end} disabled={!r.open} onChange={(e) => update(i, { end: e.target.value })} />
                    </div>
                    {errors[i] && <p className="mt-1 text-xs text-red-600">{errors[i]}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
              <button className={btnGhost} onClick={() => timings.reload()} disabled={saving}>Reset</button>
              <button className={btnPrimary} onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save timings'}</button>
            </div>
          </div>
        )}
      </Card>
    </>
  )
}
