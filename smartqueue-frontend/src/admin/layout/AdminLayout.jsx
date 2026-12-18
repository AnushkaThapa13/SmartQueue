import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, Building2, Clock, LayoutDashboard, ListOrdered, Menu, Settings as SettingsIcon, UserCog, Users, Wrench, X, ClipboardCheck } from 'lucide-react'
import { ToastProvider } from '../components/Toast'

const nav = [
  { to: 'overview', label: 'Overview', icon: LayoutDashboard },
  { to: 'pending', label: 'Pending requests', icon: ClipboardCheck },
  { to: 'students', label: 'Students', icon: Users },
  { to: 'staff', label: 'Staff', icon: UserCog },
  { to: 'departments', label: 'Departments', icon: Building2 },
  { to: 'services', label: 'Services', icon: Wrench },
  { to: 'timings', label: 'Timings', icon: Clock },
  { to: 'queue-monitoring', label: 'Queue Monitoring', icon: ListOrdered },
  { to: 'analytics', label: 'Analytics', icon: BarChart3 },
  { to: 'settings', label: 'Settings', icon: SettingsIcon },
]

export default function AdminLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const current = nav.find((n) => pathname.includes(n.to))?.label || 'Admin'

  const sidebar = (
    <nav className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex h-16 items-center justify-between px-5">
        <span className="text-lg font-semibold text-white">
          Smart<span className="text-teal-400">Queue</span>
        </span>
        <button className="lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}>
          <X className="h-5 w-5" />
        </button>
      </div>
      <ul className="flex-1 space-y-1 px-3 py-2">
        {nav.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`
              }
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="px-5 py-4 text-xs text-slate-500">Admin console</p>
    </nav>
  )

  return (
    <ToastProvider>
      <div className="min-h-screen lg:pl-64">
        <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
          </div>
        )}

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-medium text-slate-700">{current}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <p className="text-sm font-medium text-slate-900">Admin User</p>
              <p className="text-xs text-slate-500">Administrator</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">A</span>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-8">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  )
}
