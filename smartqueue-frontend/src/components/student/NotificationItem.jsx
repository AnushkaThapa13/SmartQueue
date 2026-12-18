import { timeAgo } from '../../utils/formatters';
const DOT = { APPROACHING: 'bg-amber-400', CALLED: 'bg-indigo-500', APPOINTMENT: 'bg-teal-500', INFO: 'bg-slate-400' };
const LABEL = { APPROACHING: 'Turn approaching', CALLED: 'You are called', APPOINTMENT: 'Appointment', INFO: 'Update' };
export default function NotificationItem({ n, onRead }) {
  return <li className={`flex gap-3 rounded-2xl border p-4 ${n.read ? 'border-slate-200 bg-white' : 'border-indigo-200 bg-indigo-50'}`}>
    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[n.type] || DOT.INFO}`} aria-hidden="true" />
    <div className="flex-1">
      <p className="text-xs font-semibold text-slate-500">{LABEL[n.type] || LABEL.INFO} · {timeAgo(n.createdAt)}</p>
      <p className="mt-0.5 text-slate-900">{n.message}</p>
      {!n.read && <button onClick={() => onRead(n.id)} className="mt-2 text-sm font-medium text-indigo-700 underline">Mark as read</button>}</div></li>;
}
