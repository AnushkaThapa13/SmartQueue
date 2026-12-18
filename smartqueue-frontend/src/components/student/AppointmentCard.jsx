import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
const todayStr = () => new Date().toISOString().slice(0, 10);
export default function AppointmentCard({ appt, onCancel }) {
  const active = ['PENDING', 'APPROVED', 'CONFIRMED', 'BOOKED'].includes(appt.status);
  return <div className="rounded-2xl border border-slate-200 bg-white p-5">
    <div className="flex items-start justify-between gap-3">
      <div><p className="text-xs font-medium text-teal-700">{appt.department}</p>
        <h3 className="text-lg font-semibold text-slate-900">{appt.serviceName}</h3>
        <p className="mt-1 text-sm text-slate-600">{new Date(appt.date + 'T00:00').toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short' })} at {appt.time}</p>
        <p className="mt-1 text-xs text-slate-400">Ref: {appt.ref}</p></div>
      <StatusBadge status={appt.status === 'CONFIRMED' ? 'WAITING' : appt.status} />
    </div>
    {active && <div className="mt-4 flex flex-wrap gap-3">
      {appt.date === todayStr() && <Link to={`/student/services/${appt.serviceId}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Join queue now</Link>}
      <button onClick={() => onCancel(appt)} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700">Cancel appointment</button></div>}
  </div>;
}
