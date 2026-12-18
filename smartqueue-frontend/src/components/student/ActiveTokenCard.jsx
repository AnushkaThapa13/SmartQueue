import StatusBadge from '../common/StatusBadge';
import TokenTimeline from './TokenTimeline';
import { etaText } from '../../utils/formatters';
export default function ActiveTokenCard({ token, snap, ahead }) {
  return <div className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
    <div className="flex items-start justify-between"><p className="text-sm text-slate-300">Your token</p><StatusBadge status={token.status} /></div>
    <p className="mt-2 text-6xl font-extrabold tracking-tight text-teal-300 sm:text-7xl">{token.token}</p>
    <div className="mt-6 grid grid-cols-3 gap-3 text-center">
      <div className="rounded-xl bg-slate-800 p-3"><p className="text-2xl font-bold">{ahead}</p><p className="text-xs text-slate-400">People ahead</p></div>
      <div className="rounded-xl bg-slate-800 p-3"><p className="text-2xl font-bold">{snap.current?.token || '-'}</p><p className="text-xs text-slate-400">Now serving</p></div>
      <div className="rounded-xl bg-slate-800 p-3"><p className="text-sm font-bold leading-8">{etaText(ahead, snap.avgMinutes)}</p><p className="text-xs text-slate-400">Estimated wait</p></div></div>
    <div className="mt-6"><TokenTimeline status={token.status} /></div>
    <p className="mt-4 text-sm text-slate-300">We will notify you when your turn is approaching.</p></div>;
}
