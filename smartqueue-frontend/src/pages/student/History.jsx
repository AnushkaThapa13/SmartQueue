import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyTokenHistory } from '../../api/queueApi';
import { getMyAppointments } from '../../api/appointmentApi';
import HistoryTable from '../../components/student/HistoryTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';

const TABS = [['ALL', 'All'], ['Queue token', 'Queue tokens'], ['Appointment', 'Appointments']];

export default function History() {
  const [d, setD] = useState({ loading: true, error: null, rows: [] });
  const [tab, setTab] = useState('ALL');

  const load = async () => {
    setD(s => ({ ...s, loading: true, error: null }));
    try {
      const [tokens, appts] = await Promise.all([getMyTokenHistory(), getMyAppointments()]);
      const rows = [
        ...tokens.map(t => ({ key: `t${t.id}`, type: 'Queue token', service: t.serviceName, ref: t.token, status: t.status, when: new Date(t.joinedAt) })),
        // Only appointments that are no longer upcoming
        ...appts.filter(a => !['PENDING', 'APPROVED', 'CONFIRMED', 'BOOKED'].includes(a.status)).map(a => ({ key: `a${a.id}`, type: 'Appointment', service: a.serviceName, ref: a.ref, status: a.status, when: new Date(`${a.date}T${a.time}`) })),
      ].sort((a, b) => b.when - a.when);
      setD({ loading: false, error: null, rows });
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message || err?.message;
      setD({ loading: false, error:`Could not load your history (${status || 'network'}): ${message || 'Request failed'}.`, rows: [] });
    }
  };
  useEffect(() => {
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, []);

  if (d.loading) return <LoadingSpinner />;
  if (d.error) return <ErrorState message={d.error} onRetry={load} />;
  if (!d.rows.length) return <EmptyState title="No history yet" hint="Finished queue tokens and past appointments will show up here.">
    <Link to="/student/services" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Browse services</Link></EmptyState>;

  const rows = tab === 'ALL' ? d.rows : d.rows.filter(r => r.type === tab);
  return <div className="space-y-4">
    <h1 className="text-2xl font-bold text-slate-900">History</h1>
    <div className="flex gap-2" role="tablist">{TABS.map(([k, l]) =>
      <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
        className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{l}</button>)}</div>
    {rows.length ? <HistoryTable rows={rows} /> : <p className="text-sm text-slate-500">Nothing in this category yet.</p>}
  </div>;
}
