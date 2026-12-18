import { useEffect, useState } from 'react';
import { getStaffProfile } from '../../api/staffApi';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorState from '../common/ErrorState';
// Loads the staff member's profile (including assigned service), then renders children(profile).
export default function StaffGate({ children }) {
  const [s, setS] = useState({ loading:true, error:null, profile:null });
  const load = () => { setS({ loading:true, error:null, profile:null });
    getStaffProfile().then(profile => setS({ loading:false, error:null, profile })).catch(() => setS({ loading:false, error:'Could not load your staff profile.', profile:null })); };
  useEffect(load, []);
  if (s.loading) return <LoadingSpinner />;
  if (s.error) return <ErrorState message={s.error} onRetry={load} />;
  if (!s.profile.serviceId) return <ErrorState message="No service is assigned to you yet. Ask an admin to assign one." />;
  return children(s.profile);
}
