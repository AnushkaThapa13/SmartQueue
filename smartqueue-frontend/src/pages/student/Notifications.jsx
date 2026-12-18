import { useOutletContext } from 'react-router-dom';
import NotificationItem from '../../components/student/NotificationItem';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';

export default function Notifications() {
  const { loading, error, items, unread, markRead, markAllRead, reload } = useOutletContext(); // provided by StudentLayout
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!items.length) return <EmptyState title="No notifications yet" hint="We will alert you here when your turn is approaching." />;
  return <div className="mx-auto max-w-2xl space-y-4">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
      <button onClick={markAllRead} disabled={!unread} className="text-sm font-medium text-indigo-700 disabled:text-slate-400">Mark all as read</button></div>
    <ul className="space-y-3">{items.map(n => <NotificationItem key={n.id} n={n} onRead={markRead} />)}</ul></div>;
}
