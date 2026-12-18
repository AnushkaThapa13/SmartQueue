// Set VITE_USE_MOCK=false in .env once the backend is ready.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const STATUS = { PENDING:'PENDING', APPROVED:'APPROVED', REJECTED:'REJECTED', SERVING:'SERVING',
  WAITING:'WAITING', CALLED:'CALLED', IN_SERVICE:'IN_SERVICE', COMPLETED:'COMPLETED', SKIPPED:'SKIPPED', NO_SHOW:'NO_SHOW', CANCELLED:'CANCELLED' };
export const STATUS_STYLE = {
  PENDING:['Pending','bg-amber-100 text-amber-800'], APPROVED:['Approved','bg-emerald-100 text-emerald-800'],
  REJECTED:['Rejected','bg-rose-100 text-rose-800'], SERVING:['Serving','bg-teal-100 text-teal-800'],
  WAITING:['Waiting','bg-amber-100 text-amber-800'], CALLED:['Called','bg-indigo-100 text-indigo-800'],
  IN_SERVICE:['In service','bg-teal-100 text-teal-800'], COMPLETED:['Completed','bg-emerald-100 text-emerald-800'],
  SKIPPED:['Skipped','bg-slate-200 text-slate-700'], NO_SHOW:['No-show','bg-rose-100 text-rose-800'], CANCELLED:['Cancelled','bg-slate-200 text-slate-600'] };
export const PRIORITY = { 3:'Emergency', 2:'Assisted', 1:'Normal' }; // students never set this
export const topicFor = (serviceId) => `/topic/queue/${serviceId}`; // assumption: confirm with team leader
// Students get an in-app alert when their estimated wait drops to this many minutes (decided by the team).
// The backend sends it; this value is only used by the demo (mock) mode.
export const APPROACHING_MINUTES = 10;
export const NOTIFICATION_TOPIC = '/user/queue/notifications'; // assumption: confirm with team leader
