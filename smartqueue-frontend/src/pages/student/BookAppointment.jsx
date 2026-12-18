import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getService } from '../../api/serviceApi';
import { getSlots, bookAppointment } from '../../api/appointmentApi';
import TimeSlotPicker from '../../components/student/TimeSlotPicker';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';

const iso = (d) => d.toISOString().slice(0, 10);
const MAX_DAYS_AHEAD = 14; // assumption: confirm the booking window with the team

export default function BookAppointment() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [error, setError] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(null);

  const today = new Date(); const max = new Date(); max.setDate(max.getDate() + MAX_DAYS_AHEAD);

  useEffect(() => {
    getService(id).then(setService).catch((err) => setError(
      `Could not load this service (${err?.response?.status || 'network'}): ${err?.response?.data?.message || err?.message || 'Request failed'}`
    ));
  }, [id]);

  const pickDate = async (value) => {
    setDate(value); setTime(''); setMsg(''); setSlots([]);
    if (!value) return;
    setSlotsLoading(true);
    try { setSlots(await getSlots(id, value)); } catch (err) {
      setMsg(err?.response?.data?.message
        ? `${err.response.status}: ${err.response.data.message}`
        : err?.message || 'Could not load time slots. Try again.');
    }
    setSlotsLoading(false);
  };

  const confirm = async () => {
    if (!date || !time) {
      setMsg('Choose a date and time before confirming.');
      return;
    }
    setSaving(true); setMsg('');
    try { setDone(await bookAppointment({ serviceId: +id, date, time })); }
    catch (e) {
      const status = e?.response?.status;
      const backendMessage = e?.response?.data?.message || e?.response?.data?.error || e?.message;
      setMsg(status ? `${status}: ${backendMessage || 'Could not book the appointment.'}` : (backendMessage || 'Could not book the appointment.'));
      pickDate(date);
    }
    setSaving(false);
  };

  if (error) return <ErrorState message={error} />;
  if (!service) return <LoadingSpinner />;

  if (done) return <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-emerald-50 p-6" role="status">
    <h1 className="text-xl font-bold text-emerald-900">Appointment requested</h1>
    <p className="mt-2 text-emerald-900">{done.serviceName || service.name}, {done.date} at {done.time}</p>
    <p className="text-sm text-emerald-800">Reference: {done.ref}</p>
    <Link to="/student/appointments" className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">View my appointments</Link></div>;

  return <div className="mx-auto max-w-xl space-y-6">
    <div><p className="text-sm font-medium text-teal-700">{service.department}</p>
      <h1 className="text-2xl font-bold text-slate-900">Book: {service.name}</h1>
      <p className="text-sm text-slate-500">Service hours: {service.hours}</p></div>

    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <label htmlFor="date" className="block text-sm font-semibold text-slate-800">Choose a date</label>
      <input id="date" type="date" value={date} min={iso(today)} max={iso(max)} onChange={e => pickDate(e.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 sm:w-auto" />
      {date && <div className="mt-5"><p className="mb-2 text-sm font-semibold text-slate-800">Choose a time</p>
        {slotsLoading ? <LoadingSpinner label="Loading slots" /> : <TimeSlotPicker slots={slots} value={time} onChange={setTime} />}</div>}
    </div>

    {date && time && <div className="rounded-2xl bg-slate-900 p-5 text-white">
      <p className="text-sm text-slate-300">Your booking</p>
      <p className="mt-1 text-lg font-semibold">{service.name}</p>
      <p className="text-slate-300">{date} at {time}</p>
      {msg && <p role="alert" className="mt-3 text-sm text-rose-300">{msg}</p>}
      <button onClick={confirm} disabled={saving} className="mt-4 rounded-xl bg-indigo-500 px-5 py-2.5 font-semibold disabled:opacity-50">{saving ? 'Booking…' : 'Confirm appointment'}</button></div>}
    {!(date && time) && msg && <p role="alert" className="text-sm text-rose-600">{msg}</p>}
  </div>;
}
