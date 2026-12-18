import { useEffect, useState } from 'react';
import { getStaffHistory } from '../../api/queueApi';
import StaffGate from '../../components/staff/StaffGate';
import HistoryTable from '../../components/common/HistoryTable';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { STATUS_STYLE } from '../../utils/constants';

function History({ serviceId }) {
  const [d, setD] = useState({ loading:true, error:null, rows:[] });
  const [filter, setFilter] = useState('ALL');
  const load = () => getStaffHistory(serviceId).then(rows => setD({ loading:false, error:null, rows })).catch(() => setD({ loading:false, error:'Could not load history.', rows:[] }));
  useEffect(() => { load(); }, [serviceId]); // eslint-disable-line
  if (d.loading) return <LoadingSpinner />;
  if (d.error) return <ErrorState message={d.error} onRetry={load} />;
  const rows = filter === 'ALL' ? d.rows : d.rows.filter(r => r.status === filter);
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold text-slate-900">Queue history</h1>
      <select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
        <option value="ALL">All statuses</option>
        {['COMPLETED','SKIPPED','NO_SHOW','CANCELLED'].map(s => <option key={s} value={s}>{STATUS_STYLE[s][0]}</option>)}</select></div>
    <HistoryTable rows={rows} emptyTitle="No tokens match" emptyHint="Finished tokens appear here after you complete, skip or mark no-show." /></div>;
}
export default function StaffHistory() { return <StaffGate>{p => <History serviceId={p.serviceId} />}</StaffGate>; }
