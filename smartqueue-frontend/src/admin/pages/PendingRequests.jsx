import { useEffect, useState } from 'react'
import { adminApi } from '../api/adminApi'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { btnGhost, btnPrimary } from '../components/ui'

export default function PendingRequests() {
  const [appointments, setAppointments] = useState([])
  const [tokens, setTokens] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const load = async () => {
    setError('')
    try {
      const [appointmentRows, tokenRows] = await Promise.all([
        adminApi.getPendingAppointments(),
        adminApi.getPendingTokens(),
      ])
      setAppointments(Array.isArray(appointmentRows) ? appointmentRows : [])
      setTokens(Array.isArray(tokenRows) ? tokenRows : [])
    } catch (err) {
      setError(err.message || 'Could not load pending requests.')
    }
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 7000)
    return () => clearInterval(interval)
  }, [])

  const act = async (type, id, action) => {
    setBusy(`${type}-${id}`)
    setError('')
    try {
      if (type === 'appointment') {
        await (action === 'approve'
          ? adminApi.approveAppointment(id)
          : adminApi.rejectAppointment(id))
      } else {
        await (action === 'approve'
          ? adminApi.approveToken(id)
          : adminApi.rejectToken(id))
      }
      await load()
    } catch (err) {
      setError(err.message || 'Could not update the request.')
    } finally {
      setBusy('')
    }
  }

  const actions = (type, row) => (
    <div className="flex gap-2">
      <button className={btnPrimary} disabled={busy === `${type}-${row.id}`} onClick={() => act(type, row.id, 'approve')}>Approve</button>
      <button className={btnGhost} disabled={busy === `${type}-${row.id}`} onClick={() => act(type, row.id, 'reject')}>Reject</button>
    </div>
  )

  return (
    <>
      <PageHeader title="Pending requests" subtitle="Approve or reject student appointments and token requests." />
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}

      <section className="mb-8">
        <h2 className="mb-3 font-semibold text-slate-900">Appointment requests</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {appointments.length === 0 ? <p className="p-5 text-sm text-slate-500">No pending appointments.</p> :
            appointments.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-4 border-b p-4 last:border-0">
                <div><p className="font-medium text-slate-900">{row.studentName} - {row.serviceName}</p><p className="text-sm text-slate-500">{row.slotDateTime}</p></div>
                <div className="flex items-center gap-3"><StatusBadge status={row.status} />{actions('appointment', row)}</div>
              </div>
            ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-slate-900">Token requests</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {tokens.length === 0 ? <p className="p-5 text-sm text-slate-500">No pending tokens.</p> :
            tokens.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-4 border-b p-4 last:border-0">
                <div><p className="font-medium text-slate-900">{row.studentName} - {row.serviceName}</p><p className="text-sm text-slate-500">Token: {row.tokenCode}</p></div>
                <div className="flex items-center gap-3"><StatusBadge status={row.status} />{actions('token', row)}</div>
              </div>
            ))}
        </div>
      </section>
    </>
  )
}
