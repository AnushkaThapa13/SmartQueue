import { STATUS_STYLE } from '../../utils/constants';
export default function StatusBadge({ status }) {
  const [label, cls] = STATUS_STYLE[status] || [status, 'bg-slate-100 text-slate-700'];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}
