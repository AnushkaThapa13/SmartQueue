// Temporary in-memory backend. Delete when real APIs are connected.
const wait = (v) => new Promise(r => setTimeout(() => r(structuredClone(v)), 250));
export const mock = { wait };
export const services = [
  { id:1, department:'Fee Cell', name:'Fee Payment Issue', description:'Payment failures and receipts.', hours:'10:00 - 16:00', open:true, avgMinutes:5 },
  { id:2, department:'Fee Cell', name:'Scholarship Query', description:'Scholarship status and documents.', hours:'10:00 - 16:00', open:true, avgMinutes:7 },
  { id:3, department:'Exam Cell', name:'Admit Card', description:'Admit card and exam forms.', hours:'09:30 - 15:30', open:true, avgMinutes:4 },
  { id:4, department:'Student Help Desk', name:'General Query', description:'Any student support query.', hours:'09:00 - 17:00', open:false, avgMinutes:3 } ];
let seq = 100; const now = Date.now();
export const queue = [ 'Aman','Riya','Kabir','Sana' ].map((n,i) => ({ id:++seq, serviceId:1, token:`F-${seq}`, student:n, priority: i===2?2:1, status: i===0?'CALLED':'WAITING', joinedAt:new Date(now - (10-i)*60000).toISOString() }));
export const nextSeq = () => ++seq;
// Seed: two finished tokens so staff history is not empty in demo mode
queue.push(
  { id:90, serviceId:1, token:'F-090', student:'x', priority:1, status:'COMPLETED', joinedAt:new Date(now - 40*60000).toISOString() },
  { id:91, serviceId:1, token:'F-091', student:'x', priority:2, status:'NO_SHOW', joinedAt:new Date(now - 35*60000).toISOString() });
// Seed: one finished token for the demo student so History is not empty
queue.push({ id:92, serviceId:2, token:'F-092', student:'me', priority:1, status:'COMPLETED', joinedAt:new Date(now - 26*3600000).toISOString() });
