import useStaffQueue from '../../hooks/useStaffQueue';
import * as q from '../../api/queueApi';
import StaffGate from '../../components/staff/StaffGate';
import CurrentTokenPanel from '../../components/staff/CurrentTokenPanel';
import QueueControls from '../../components/staff/QueueControls';
import WaitingListTable from '../../components/staff/WaitingListTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { useEffect, useState } from 'react';
const FN = { callNext:'callNext', start:'startService', complete:'completeToken', skip:'skipToken', noShow:'markNoShow' };

function Queue({ serviceId, title }) {
  const { loading, error, snap, reload } = useStaffQueue(serviceId);
  const [pending, setPending] = useState([]);
  const loadPending = () => q.getStaffTokens(serviceId).then(rows =>
    setPending((Array.isArray(rows) ? rows : []).filter(t => t.status === 'PENDING')));
  useEffect(() => {
    loadPending();
    const interval = setInterval(loadPending, 7000);
    return () => clearInterval(interval);
  }, [serviceId]);
  const onAction = async (name, id) => { await q[FN[name]](name === 'callNext' ? serviceId : id); reload(); };
  const approve = async (id) => { await q.approveToken(id); await Promise.all([reload(), loadPending()]); };
  const reject = async (id, reason) => { await q.rejectToken(id, reason); await Promise.all([reload(), loadPending()]); };
  const call = async (id) => { await q.callToken(id); await Promise.all([reload(), loadPending()]); };
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return <div className="space-y-6"><h1 className="text-2xl font-bold text-slate-900">Live queue: {title}</h1>
    <CurrentTokenPanel current={snap.current} />
    <QueueControls current={snap.current} waitingCount={snap.waiting.length} onAction={onAction} />
    <WaitingListTable waiting={snap.waiting} pending={pending} onApprove={approve} onReject={reject} onCall={call} /></div>;
}
export default function StaffQueue() { return <StaffGate>{p => <Queue serviceId={p.serviceId} title={p.serviceName} />}</StaffGate>; }
