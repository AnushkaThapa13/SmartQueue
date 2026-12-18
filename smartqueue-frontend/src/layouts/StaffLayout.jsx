import { NavLink, Outlet } from 'react-router-dom';
import { ToastProvider } from '../components/common/Toast';
const links = [['/staff','Dashboard'],['/staff/queue','Queue'],['/staff/history','History'],['/staff/profile','Profile']];
export default function StaffLayout() {
  return <ToastProvider><div className="min-h-screen bg-slate-50 md:flex">
    <aside className="bg-slate-900 p-4 text-slate-200 md:min-h-screen md:w-56">
      <p className="mb-4 text-lg font-extrabold text-white">Smart<span className="text-teal-300">Queue</span> Staff</p>
      <nav className="flex gap-1 md:flex-col">{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/staff'}
        className={({ isActive }) => `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`}>{l}</NavLink>)}</nav></aside>
    <main className="flex-1 p-4 md:p-8"><Outlet /></main></div></ToastProvider>;
}
