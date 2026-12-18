import StudentLayout from '../layouts/StudentLayout';
import StudentDashboard from '../pages/student/StudentDashboard';
import ServiceList from '../pages/student/ServiceList';
import ServiceDetails from '../pages/student/ServiceDetails';
import ActiveToken from '../pages/student/ActiveToken';
import BookAppointment from '../pages/student/BookAppointment';
import MyAppointments from '../pages/student/MyAppointments';
import History from '../pages/student/History';
import Notifications from '../pages/student/Notifications';
// Wrap with the leader's <ProtectedRoute role="STUDENT"> in App.jsx
export default { path:'/student', element:<StudentLayout />, children:[
  { index:true, element:<StudentDashboard /> }, { path:'services', element:<ServiceList /> },
  { path:'services/:id', element:<ServiceDetails /> }, { path:'token', element:<ActiveToken /> },
  { path:'book/:id', element:<BookAppointment /> }, { path:'appointments', element:<MyAppointments /> }, { path:'history', element:<History /> }, { path:'notifications', element:<Notifications /> } ] };
