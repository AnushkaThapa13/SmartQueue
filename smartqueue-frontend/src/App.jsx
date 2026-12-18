import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import studentRoutes from './routes/studentRoutes';
import staffRoutes from './routes/staffRoutes';
import PublicPage from './pages/public/PublicPage';
import LoginPage from './pages/LoginPage';
import AdminLayout from './admin/layout/AdminLayout';
import AdminOverview from './admin/pages/Overview';
import PendingRequests from './admin/pages/PendingRequests';
import Students from './admin/pages/Students';
import Staff from './admin/pages/Staff';
import Departments from './admin/pages/Departments';
import AdminServices from './admin/pages/Services';
import Timings from './admin/pages/Timings';
import QueueMonitoring from './admin/pages/QueueMonitoring';
import Analytics from './admin/pages/Analytics';
import AdminSettings from './admin/pages/Settings';
import { isAuthenticated } from './utils/authStorage';

function RequireAuth({ children }) {
  const token = isAuthenticated();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

const router = createBrowserRouter([
  { path: '/', element: <PublicPage /> },
  { path: '/public', element: <PublicPage /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/admin',
    element: <RequireAuth><AdminLayout /></RequireAuth>,
    children: [
      { index: true, element: <Navigate to="overview" replace /> },
      { path: 'overview', element: <AdminOverview /> },
      { path: 'pending', element: <PendingRequests /> },
      { path: 'students', element: <Students /> },
      { path: 'staff', element: <Staff /> },
      { path: 'departments', element: <Departments /> },
      { path: 'services', element: <AdminServices /> },
      { path: 'timings', element: <Timings /> },
      { path: 'queue-monitoring', element: <QueueMonitoring /> },
      { path: 'analytics', element: <Analytics /> },
      { path: 'settings', element: <AdminSettings /> },
    ],
  },
  {
    ...studentRoutes,
    element: <RequireAuth>{studentRoutes.element}</RequireAuth>,
  },
  {
    ...staffRoutes,
    element: <RequireAuth>{staffRoutes.element}</RequireAuth>,
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}