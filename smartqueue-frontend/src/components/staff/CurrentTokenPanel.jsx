import StatusBadge from '../common/StatusBadge';
export default function CurrentTokenPanel({ current }) {
  return <div className="rounded-2xl bg-slate-900 p-6 text-white">
    <p className="text-sm text-slate-300">Currently serving</p>
    {current ? <><p className="mt-1 text-5xl font-extrabold text-teal-300">{current.token}</p><div className="mt-2"><StatusBadge status={current.status} /></div></>
      : <p className="mt-2 text-xl text-slate-400">No token called yet</p>}</div>;
}
