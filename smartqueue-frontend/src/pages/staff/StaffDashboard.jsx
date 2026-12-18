import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useStaffQueue from '../../hooks/useStaffQueue';
import { getStaffHistory } from '../../api/queueApi';
import Card from '../../components/common/SummaryCard';
import StaffGate from '../../components/staff/StaffGate';
import RecentActivity from '../../components/staff/RecentActivity';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';

function Dashboard({ profile }) {
  const { loading, error, snap, reload } = useStaffQueue(profile.serviceId);
  const [history, setHistory] = useState([]);
  useEffect(() => { getStaffHistory(profile.serviceId).then(setHistory).catch(() => {}); }, [snap, profile.serviceId]);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const count = (st) => history.filter(h => h.status === st).length;
  return <div className="space-y-6">
    <div><p className="text-sm font-medium text-teal-700">{profile.department}</p>
      <h1 className="text-2xl font-bold text-slate-900">{profile.serviceName}</h1></div>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card label="Waiting now" value={snap.waiting.length} tone="text-indigo-700" />
      <Card label="Now serving" value={snap.current?.token || '-'} tone="text-teal-700" />
      <Card label="Completed" value={count('COMPLETED')} tone="text-emerald-700" />
      <Card label="Skipped / no-show" value={count('SKIPPED') + count('NO_SHOW')} tone="text-rose-700" />
    </div>
    <Link to="/staff/queue" className="inline-block rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">Open live queue</Link>
    <RecentActivity items={history.slice(0, 5)} />
  </div>;
}
export default function StaffDashboard() { return <StaffGate>{p => <Dashboard profile={p} />}</StaffGate>; }
