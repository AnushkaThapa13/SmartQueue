import { useEffect, useState } from 'react';
import { getServices } from '../../api/serviceApi';
import ServiceCard from '../../components/student/ServiceCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
export default function ServiceList() {
  const [d, setD] = useState({ loading:true, error:null, list:[] });
  const load = () => getServices().then(list => setD({ loading:false, error:null, list: Array.isArray(list) ? list : [] }))
    .catch(err => setD({ loading:false, error:`Could not load services (${err?.response?.status || 'network'}): ${err?.response?.data?.message || err?.message || 'Request failed'}.`, list:[] }));
  useEffect(() => { load(); }, []);
  if (d.loading) return <LoadingSpinner />;
  if (d.error) return <ErrorState message={d.error} onRetry={load} />;
  if (!d.list.length) return <EmptyState title="No services available" hint="Check back when the admin adds services." />;
  return <><h1 className="mb-6 text-2xl font-bold text-slate-900">Choose a service</h1>
    <div className="grid gap-4 sm:grid-cols-2">{d.list.map(s => <ServiceCard key={s.id} service={s} />)}</div></>;
}
