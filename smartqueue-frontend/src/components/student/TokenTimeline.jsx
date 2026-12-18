const STEPS = [['WAITING','Waiting'],['CALLED','Called'],['IN_SERVICE','In service'],['COMPLETED','Completed']];
export default function TokenTimeline({ status }) {
  const at = STEPS.findIndex(s => s[0] === status);
  return <ol className="flex justify-between text-xs">{STEPS.map(([k, label], i) =>
    <li key={k} className={`flex-1 border-t-4 pt-2 ${i <= at ? 'border-teal-400 text-white' : 'border-slate-600 text-slate-400'}`}>{label}</li>)}</ol>;
}
