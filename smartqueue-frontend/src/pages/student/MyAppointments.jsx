import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyAppointments, cancelAppointment } from '../../api/appointmentApi';
import useConfirm from '../../hooks/useConfirm';
import { useToast } from '../../components/common/Toast';
import AppointmentCard from '../../components/student/AppointmentCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';

export default function MyAppointments() {
  const [d, setD] = useState({ loading: true, error: null, list: [] });
  const { confirm, dialog } = useConfirm();
  const toast = useToast();
  const load = () => getMyAppointments().then(list => setD({ loading: false, error: null, list: Array.isArray(list) ? list : [] }))
    .catch(err => setD({ loading: false, error:`Could not load your appointments (${err?.response?.status || 'network'}): ${err?.response?.data?.message || err?.message || 'Request failed'}.`, list: [] }));
  useEffect(() => {
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, []);

  const onCancel = async (a) => {
    const ok = await confirm({ title: 'Cancel this appointment?', message: `${a.serviceName} on ${a.date} at ${a.time}`, confirmText: 'Yes, cancel', cancelText: 'Keep it', danger: true });
    if (!ok) return;
    try { await cancelAppointment(a.id); toast.success('Appointment cancelled.'); load(); }
    catch (e) { toast.error(e?.response?.data?.message || 'This appointment can no longer be cancelled.'); }
  };

  if (d.loading) return <LoadingSpinner />;
  if (d.error) return <ErrorState message={d.error} onRetry={load} />;
  if (!d.list.length) return <EmptyState title="No appointments yet" hint="Pick a service and choose a time that suits you.">
    <Link to="/student/services" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Browse services</Link></EmptyState>;

  const sorted = [...d.list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = sorted.filter(a => ['PENDING', 'APPROVED', 'CONFIRMED', 'BOOKED'].includes(a.status));
  const past = sorted.filter(a => !['PENDING', 'APPROVED', 'CONFIRMED', 'BOOKED'].includes(a.status));
  return <div className="space-y-8">{dialog}
    <h1 className="text-2xl font-bold text-slate-900">My appointments</h1>
    <section><h2 className="mb-3 font-semibold text-slate-800">Upcoming</h2>
      {upcoming.length ? <div className="grid gap-4 sm:grid-cols-2">{upcoming.map(a => <AppointmentCard key={a.id} appt={a} onCancel={onCancel} />)}</div>
        : <p className="text-sm text-slate-500">Nothing upcoming.</p>}</section>
    {past.length > 0 && <section><h2 className="mb-3 font-semibold text-slate-800">Past and cancelled</h2>
      <div className="grid gap-4 sm:grid-cols-2">{past.map(a => <AppointmentCard key={a.id} appt={a} onCancel={onCancel} />)}</div></section>}
  </div>;
}
