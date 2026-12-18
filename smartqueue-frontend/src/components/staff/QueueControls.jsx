import { useState } from 'react';
import useConfirm from '../../hooks/useConfirm';
import { useToast } from '../common/Toast';
const btn = 'rounded-xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40';
export default function QueueControls({ current, waitingCount, onAction }) {
  const [busy, setBusy] = useState(false);
  const { confirm, dialog } = useConfirm();
  const toast = useToast();
  const run = async (fn, okMsg, confirmOpts) => {
    if (confirmOpts && !(await confirm(confirmOpts))) return;
    setBusy(true);
    try { await fn(); toast.success(okMsg); }
    catch (e) { toast.error(e?.response?.data?.message || 'That action failed. Please try again.'); }
    finally { setBusy(false); }
  };
  const c = current;
  return <>{dialog}<div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
    <button className={`${btn} bg-indigo-600 text-white`} disabled={busy || !!c || !waitingCount} onClick={() => run(() => onAction('callNext'), 'Next token called')}>Call next</button>
    <button className={`${btn} bg-teal-600 text-white`} disabled={busy || c?.status !== 'CALLED'} onClick={() => run(() => onAction('start', c.id), 'Service started')}>Start service</button>
    <button className={`${btn} bg-emerald-600 text-white`} disabled={busy || c?.status !== 'IN_SERVICE'} onClick={() => run(() => onAction('complete', c.id), 'Token completed')}>Complete</button>
    <button className={`${btn} bg-slate-200 text-slate-800`} disabled={busy || !c} onClick={() => run(() => onAction('skip', c.id), 'Token skipped', { title: `Skip ${c.token}?`, message: 'The student will be moved out of the queue.', confirmText: 'Skip token', danger: true })}>Skip</button>
    <button className={`${btn} bg-rose-100 text-rose-700`} disabled={busy || c?.status !== 'CALLED'} onClick={() => run(() => onAction('noShow', c.id), 'Marked as no-show', { title: `Mark ${c.token} as no-show?`, message: 'Use this when the student did not arrive after being called.', confirmText: 'Mark no-show', danger: true })}>No-show</button></div></>;
}
