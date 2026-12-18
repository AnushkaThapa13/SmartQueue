export default function TimeSlotPicker({ slots, value, onChange }) {
  if (!slots.length) return <p className="text-sm text-slate-500">No free slots on this date. Try another day.</p>;
  return <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Available time slots">
    {slots.map(s => <button key={s} type="button" role="radio" aria-checked={value === s} onClick={() => onChange(s)}
      className={`rounded-lg border px-4 py-2 text-sm font-medium ${value === s ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'}`}>{s}</button>)}
  </div>;
}
