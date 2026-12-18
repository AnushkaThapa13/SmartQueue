import StatusBadge from '../common/StatusBadge';
import EmptyState from '../common/EmptyState';
import { PRIORITY } from '../../utils/constants';
import { timeOnly } from '../../utils/formatters';
export default function WaitingListTable({ waiting, pending = [], onApprove, onReject, onCall }) {
  if (!waiting.length && !pending.length) return <EmptyState title="No one is waiting" hint="New tokens appear here instantly." />;
  const reject = (t) => {
    if (!onReject) return;
    const reason = window.prompt(`Reason for rejecting ${t.token}?`);
    if (reason === null) return;
    onReject(t.id, reason);
  };
  return <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left text-sm">
    <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">#</th><th>Token</th><th>Priority</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>
      {pending.map((t, i) => <tr key={`pending-${t.id}`} className="border-t border-slate-100">
        <td className="p-3">{i + 1}</td><td className="font-semibold">{t.token}</td>
        <td>{PRIORITY[t.priority] || 'Normal'}</td><td>{timeOnly(t.joinedAt)}</td><td><StatusBadge status={t.status} /></td>
        <td className="flex gap-2 p-2"><button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white" onClick={() => onApprove?.(t.id)}>Approve</button><button className="rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700" onClick={() => reject(t)}>Reject</button></td></tr>)}
      {waiting.map((t, i) => <tr key={t.id} className="border-t border-slate-100">
        <td className="p-3">{pending.length + i + 1}</td><td className="font-semibold">{t.token}</td>
        <td className={t.priority > 1 ? 'font-semibold text-indigo-700' : ''}>{PRIORITY[t.priority]}</td><td>{timeOnly(t.joinedAt)}</td><td><StatusBadge status={t.status} /></td>
        <td className="p-2"><button className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white" onClick={() => onCall?.(t.id)}>Call</button></td></tr>)}
    </tbody></table></div>;
}
