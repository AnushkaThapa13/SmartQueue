import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { joinQueue } from '../../api/queueApi';
import { isAuthenticated } from '../../utils/authStorage';

export default function ServiceCard({ service }) {
  const navigate = useNavigate();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  const openDetails = () => navigate(`/student/services/${service.id}`);

  const join = async (event) => {
    event.stopPropagation();
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }
    setError('');
    setJoining(true);
    try {
      await joinQueue(service.id);
      navigate('/student/token');
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not join the queue.');
    } finally {
      setJoining(false);
    }
  };

  const book = (event) => {
    event.stopPropagation();
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }
    navigate(`/student/book/${service.id}`);
  };

  return <article
    role="link"
    tabIndex={0}
    onClick={openDetails}
    onKeyDown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') openDetails();
    }}
    className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-400">
    <p className="text-xs font-medium text-teal-700">{service.department}</p>
    <h3 className="mt-1 text-lg font-semibold text-slate-900">{service.name}</h3>
    <p className="mt-1 text-sm text-slate-500">{service.description}</p>
    <p className={`mt-3 text-sm font-medium ${service.open ? 'text-emerald-600' : 'text-slate-400'}`}>{service.open ? `Open, ${service.hours}` : 'Closed right now'}</p>
    {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={join} disabled={!service.open || joining} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">
        {joining ? 'Requesting…' : 'Get Token'}
      </button>
      <button type="button" onClick={book} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Book appointment</button>
    </div>
  </article>;
}
