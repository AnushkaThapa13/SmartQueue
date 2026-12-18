export default function EmptyState({ title, hint, children }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
    <p className="font-semibold text-slate-800">{title}</p>{hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}<div className="mt-4">{children}</div></div>;
}
