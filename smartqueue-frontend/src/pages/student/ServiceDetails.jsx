import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getService } from '../../api/serviceApi';
import { getSnapshot, joinQueue } from '../../api/queueApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { isAuthenticated } from '../../utils/authStorage';
export default function ServiceDetails() {
  const { id } = useParams(); const nav = useNavigate();
  const [d, setD] = useState({ loading:true, error:null }); const [joining, setJoining] = useState(false); const [msg, setMsg] = useState('');
  useEffect(() => {
    getService(id)
      .then(async (service) => {
        let snap = null;
        if (isAuthenticated()) {
          try {
            snap = await getSnapshot(id);
          } catch {
            snap = null;
          }
        }
        setD({ loading:false, error:null, service, snap });
      })
      .catch((err) => setD({
        loading:false,
        error:`Could not load this service (${err?.response?.status || 'network'}): ${err?.response?.data?.message || err?.message || 'Request failed'}`
      }));
  }, [id]);
  const join = async (event) => {
    event?.stopPropagation();
    setJoining(true);
    setMsg('');
    try {
      const result = await joinQueue(id);
      nav('/student/token', { state: { joinedToken: result?.token } });
    } catch (e) {
      const status = e?.response?.status;
      const backendMessage = e?.response?.data?.message || e?.response?.data?.error || e?.message;
      setMsg(status ? `${status}: ${backendMessage || 'Could not join the queue.'}` : (backendMessage || 'Could not join the queue.'));
    } finally {
      setJoining(false);
    }
  };
  if (d.loading) return <LoadingSpinner />;
  if (d.error) return <ErrorState message={d.error} />;
  const { service, snap } = d;
  return <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6">
    <p className="text-sm font-medium text-teal-700">{service.department}</p>
    <h1 className="text-2xl font-bold text-slate-900">{service.name}</h1>
    <p className="mt-2 text-slate-600">{service.description}</p>
    <p className="mt-4 text-sm text-slate-500">Hours: {service.hours}. {(snap?.waiting?.length ?? snap?.waitingCount ?? 0)} waiting now.</p>
    {msg && <p role="alert" className="mt-3 text-sm text-rose-600">{msg}</p>}
    <div className="mt-6 flex flex-wrap gap-3">
      <button onClick={join} disabled={!service.open || joining} className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-40">{joining ? 'Joining…' : 'Join queue'}</button>
      <Link to={`/student/book/${service.id}`} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700">Book appointment</Link></div>
    {!service.open && <p className="mt-3 text-sm text-slate-500">This service is closed right now.</p>}</div>;
}
