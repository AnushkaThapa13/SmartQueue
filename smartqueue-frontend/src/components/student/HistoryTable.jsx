import StatusBadge from '../common/StatusBadge';
export default function HistoryTable({ rows }) {
  return <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left text-sm">
    <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Date</th><th>Service</th><th>Type</th><th>Reference</th><th>Final status</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.key} className="border-t border-slate-100">
      <td className="p-3 whitespace-nowrap">{r.when.toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' })}<span className="block text-xs text-slate-400">{r.when.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</span></td>
      <td className="font-medium text-slate-900">{r.service}</td><td>{r.type}</td><td className="text-slate-600">{r.ref}</td><td><StatusBadge status={r.status} /></td></tr>)}</tbody></table></div>;
}
