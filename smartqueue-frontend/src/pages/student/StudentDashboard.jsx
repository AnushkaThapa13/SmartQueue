import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useActiveToken from '../../hooks/useActiveToken';
import { getMyAppointments } from '../../api/appointmentApi';
import { getMyTokenHistory } from '../../api/queueApi';
import SummaryCard from '../../components/common/SummaryCard';
import StatusBadge from '../../components/common/StatusBadge';

export default function StudentDashboard() {
  const { loading, token, ahead } = useActiveToken();
  const [extra, setExtra] = useState({ next: null, completed: 0 });
  useEffect(() => {
    const load = () => Promise.all([getMyAppointments(), getMyTokenHistory()]).then(([appts, tokens]) => {
      const next = appts.filter(a => ['PENDING', 'APPROVED', 'CONFIRMED', 'BOOKED'].includes(a.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] || null;
      setExtra({ next, completed: tokens.filter(t => t.status === 'COMPLETED').length });
    }).catch(() => {}); // cards simply show their empty values if this fails
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, []);

  return <div className="space-y-6"><h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
    <div className="grid gap-4 sm:grid-cols-3">
      <SummaryCard label="Active token" value={token ? token.token : '-'} hint={token ? `${ahead} ahead of you` : 'None right now'} tone="text-indigo-700" to="/student/token" />
      <SummaryCard label="Next appointment" value={extra.next ? extra.next.time : '-'} hint={extra.next ? `${extra.next.date}, ${extra.next.serviceName}` : 'None booked'} tone="text-teal-700" to="/student/appointments" />
      <SummaryCard label="Completed visits" value={extra.completed} hint="All time" to="/student/history" />
    </div>
    <div className="rounded-2xl bg-slate-900 p-6 text-white">
      {loading ? <p className="text-slate-400">Checking your queue…</p> : token
        ? <><div className="flex items-center justify-between"><p className="text-sm text-slate-300">Active token</p><StatusBadge status={token.status} /></div>
            <p className="text-4xl font-extrabold text-teal-300">{token.token}</p><p className="text-sm text-slate-300">{ahead} ahead of you</p>
            <Link to="/student/token" className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900">Track live</Link></>
        : <><p className="text-lg font-semibold">No active token</p><Link to="/student/services" className="mt-3 inline-block rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold">Join a queue or book</Link></>}</div></div>;
}
