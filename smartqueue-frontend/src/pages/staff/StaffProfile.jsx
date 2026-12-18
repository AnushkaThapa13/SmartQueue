import StaffGate from '../../components/staff/StaffGate';
const Row = ({ label, value }) => <div className="border-t border-slate-100 py-3 first:border-t-0"><dt className="text-sm text-slate-500">{label}</dt><dd className="font-medium text-slate-900">{value}</dd></div>;
export default function StaffProfile() {
  return <StaffGate>{p => <div className="max-w-lg space-y-4"><h1 className="text-2xl font-bold text-slate-900">Your profile</h1>
    <dl className="rounded-2xl border border-slate-200 bg-white px-5 py-2">
      <Row label="Name" value={p.name} /><Row label="Email" value={p.email} /><Row label="Assigned service" value={`${p.serviceName} (${p.department})`} /></dl>
    <p className="text-sm text-slate-500">To change these details, contact an administrator.</p></div>}</StaffGate>;
}
