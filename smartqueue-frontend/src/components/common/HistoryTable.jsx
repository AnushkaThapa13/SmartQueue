import StatusBadge from './StatusBadge';
import EmptyState from './EmptyState';
import { PRIORITY } from '../../utils/constants';
import { timeOnly } from '../../utils/formatters';
export default function HistoryTable({ rows, emptyTitle = 'Nothing here yet', emptyHint }) {
  if (!rows.length) return <EmptyState title={emptyTitle} hint={emptyHint} />;
  return <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left text-sm">
    <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Token</th><th>Priority</th><th>Joined</th><th>Final status</th></tr></thead>
    <tbody>{rows.map(t => <tr key={t.id} className="border-t border-slate-100">
      <td className="p-3 font-semibold">{t.token}</td><td>{PRIORITY[t.priority]}</td><td>{timeOnly(t.joinedAt)}</td><td><StatusBadge status={t.status} /></td></tr>)}</tbody></table></div>;
}
