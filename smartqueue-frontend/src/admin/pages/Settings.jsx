import { useEffect, useState } from 'react'
import useAsync from '../hooks/useAsync'
import { adminApi } from '../api/adminApi'
import PageHeader, { Card } from '../components/PageHeader'
import Field from '../components/Field'
import { ErrorState, Loading } from '../components/States'
import { useToast } from '../components/Toast'
import { btnPrimary, inputCls } from '../components/ui'

export default function Settings() {
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => adminApi.getAdminSettings(), [])
  const [profile, setProfile] = useState({ name: '', email: '' })
  const [settings, setSettings] = useState({ defaultAvgDuration: 5, cancellationWindowHours: 2, priorityEnabled: false, alertPeopleAhead: 3 })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (data) {
      setProfile(data.profile)
      setSettings(data.settings)
    }
  }, [data])

  const num = (k) => (e) => setSettings({ ...settings, [k]: e.target.value })

  const save = async (ev) => {
    ev.preventDefault()
    const e = {}
    if (!profile.name.trim()) e.name = 'Name is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) e.email = 'Enter a valid email address'
    const d = Number(settings.defaultAvgDuration)
    if (!d || d < 1 || d > 120) e.defaultAvgDuration = 'Enter minutes between 1 and 120'
    const c = Number(settings.cancellationWindowHours)
    if (isNaN(c) || c < 0 || c > 72) e.cancellationWindowHours = 'Enter hours between 0 and 72'
    const a = Number(settings.alertPeopleAhead)
    if (!a || a < 1 || a > 20) e.alertPeopleAhead = 'Enter a number between 1 and 20'
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      await adminApi.saveAdminSettings({
        profile,
        settings: { ...settings, defaultAvgDuration: d, cancellationWindowHours: c, alertPeopleAhead: a },
      })
      toast('Settings saved')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Admin profile and system-level options." />
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <form onSubmit={save} noValidate className="max-w-2xl space-y-6">
          <Card className="space-y-4 p-5">
            <h2 className="font-semibold text-slate-900">Admin profile</h2>
            <Field label="Name" required error={errors.name}>
              <input className={inputCls} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </Field>
            <Field label="Email" required error={errors.email}>
              <input type="email" className={inputCls} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            </Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="font-semibold text-slate-900">System settings</h2>
            <Field label="Default average service duration (minutes)" required error={errors.defaultAvgDuration} hint="Used for new services until real averages are available.">
              <input type="number" className={inputCls} value={settings.defaultAvgDuration} onChange={num('defaultAvgDuration')} />
            </Field>
            <Field label="Appointment cancellation window (hours before)" error={errors.cancellationWindowHours}>
              <input type="number" className={inputCls} value={settings.cancellationWindowHours} onChange={num('cancellationWindowHours')} />
            </Field>
            <Field label="Alert student when people ahead is" required error={errors.alertPeopleAhead} hint="Students are told their turn is approaching at this point.">
              <input type="number" className={inputCls} value={settings.alertPeopleAhead} onChange={num('alertPeopleAhead')} />
            </Field>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={settings.priorityEnabled} onChange={(e) => setSettings({ ...settings, priorityEnabled: e.target.checked })} />
              Enable priority levels (emergency, assisted, normal)
            </label>
          </Card>

          <div className="flex justify-end">
            <button className={btnPrimary} disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</button>
          </div>
        </form>
      )}
    </>
  )
}
