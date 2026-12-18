import { useEffect, useRef } from 'react';
export default function ConfirmModal({ open, title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onCancel}>
    <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={e => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
      <h2 id="confirm-title" className="text-lg font-bold text-slate-900">{title}</h2>
      {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button ref={cancelRef} onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">{cancelText}</button>
        <button onClick={onConfirm} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${danger ? 'bg-rose-600' : 'bg-indigo-600'}`}>{confirmText}</button></div></div></div>;
}
