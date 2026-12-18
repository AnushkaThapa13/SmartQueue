import StaffLayout from '../layouts/StaffLayout';
import StaffDashboard from '../pages/staff/StaffDashboard';
import StaffQueue from '../pages/staff/StaffQueue';
import StaffHistory from '../pages/staff/StaffHistory';
import StaffProfile from '../pages/staff/StaffProfile';
// Wrap with the leader's <ProtectedRoute role="STAFF"> in App.jsx
export default { path:'/staff', element:<StaffLayout />, children:[
  { index:true, element:<StaffDashboard /> }, { path:'queue', element:<StaffQueue /> },
  { path:'history', element:<StaffHistory /> }, { path:'profile', element:<StaffProfile /> } ] };
