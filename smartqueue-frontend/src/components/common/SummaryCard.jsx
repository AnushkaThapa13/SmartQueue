import { Link } from 'react-router-dom';
export default function SummaryCard({ label, value, hint, tone = 'text-slate-900', to }) {
  const body = <><p className={`text-3xl font-extrabold ${tone}`}>{value}</p>
    <p className="mt-1 text-sm font-medium text-slate-600">{label}</p>
    {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}</>;
  const cls = 'block rounded-2xl border border-slate-200 bg-white p-5';
  return to ? <Link to={to} className={`${cls} transition hover:border-indigo-400`}>{body}</Link> : <div className={cls}>{body}</div>;
}
