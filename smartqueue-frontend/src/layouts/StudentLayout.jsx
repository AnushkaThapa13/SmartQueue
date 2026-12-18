import { NavLink, Outlet } from 'react-router-dom';
import useNotifications from '../hooks/useNotifications';
import { ToastProvider } from '../components/common/Toast';
const links = [['/student','Dashboard'],['/student/services','Services'],['/student/token','My token'],['/student/appointments','Appointments'],['/student/notifications','Notifications'],['/student/history','History']];
function Shell() {
  const notif = useNotifications(); // shared with pages through Outlet context
  return <div className="min-h-screen bg-slate-50 text-slate-800">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
      <span className="text-lg font-extrabold text-slate-900">Smart<span className="text-indigo-600">Queue</span></span>
      <nav className="flex flex-wrap gap-1 text-sm">{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/student'}
        className={({ isActive }) => `flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
        {l}{to.endsWith('notifications') && notif.unread > 0 && <span aria-label={`${notif.unread} unread`} className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{notif.unread}</span>}</NavLink>)}</nav></div></header>
    <main className="mx-auto max-w-5xl px-4 py-8"><Outlet context={notif} /></main></div>;
}
export default function StudentLayout() { return <ToastProvider><Shell /></ToastProvider>; }
