import { Link } from 'react-router-dom';
import useActiveToken from '../../hooks/useActiveToken';
import useConfirm from '../../hooks/useConfirm';
import { useToast } from '../../components/common/Toast';
import { cancelToken } from '../../api/queueApi';
import ActiveTokenCard from '../../components/student/ActiveTokenCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
export default function ActiveToken() {
  const { loading, error, token, snap, ahead, reload } = useActiveToken();
  const { confirm, dialog } = useConfirm();
  const toast = useToast();
  if (loading) return <LoadingSpinner label="Loading your token" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!token) return <EmptyState title="You have no active token" hint="Pick a service to join its queue."><Link to="/student/services" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Browse services</Link></EmptyState>;
  const leave = async () => {
    if (!(await confirm({ title: 'Leave this queue?', message: `You will lose your place (${token.token}).`, confirmText: 'Leave queue', cancelText: 'Stay', danger: true }))) return;
    try { await cancelToken(token.id); toast.success('You left the queue.'); reload(); }
    catch (e) { toast.error(e?.response?.data?.message || 'Could not leave the queue.'); }
  };
  return <div className="mx-auto max-w-xl">{dialog}<ActiveTokenCard token={token} snap={snap} ahead={ahead} />
    {['PENDING', 'APPROVED', 'WAITING', 'CALLED', 'IN_SERVICE', 'SERVING'].includes(token.status) && <button onClick={leave} className="mt-4 text-sm text-rose-600 underline">Leave queue</button>}</div>;
}
