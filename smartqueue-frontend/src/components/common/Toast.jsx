import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext({ success() {}, error() {}, info() {} });
export const useToast = () => useContext(ToastContext);

const STYLE = { success: 'bg-emerald-600', error: 'bg-rose-600', info: 'bg-slate-800' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);
  const push = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-2), { id, type, message }]); // keep at most 3
    setTimeout(() => dismiss(id), 4000);
  }, [dismiss]);
  const api = useMemo(() => ({ success: m => push('success', m), error: m => push('error', m), info: m => push('info', m) }), [push]);

  return <ToastContext.Provider value={api}>
    {children}
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map(t => <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'}
        className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${STYLE[t.type]}`}>
        <span>{t.message}</span>
        <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-white/80 hover:text-white">×</button></div>)}
    </div></ToastContext.Provider>;
}
