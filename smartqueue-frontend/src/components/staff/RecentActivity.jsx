import StatusBadge from '../common/StatusBadge';
export default function RecentActivity({ items }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5">
    <h2 className="font-semibold text-slate-800">Recent activity</h2>
    {items.length ? <ul className="mt-3 divide-y divide-slate-100">{items.map(t =>
      <li key={t.id} className="flex items-center justify-between py-2 text-sm"><span className="font-semibold">{t.token}</span><StatusBadge status={t.status} /></li>)}</ul>
      : <p className="mt-3 text-sm text-slate-500">No finished tokens yet.</p>}</div>;
}
