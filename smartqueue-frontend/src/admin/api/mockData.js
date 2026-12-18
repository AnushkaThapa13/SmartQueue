// In-memory mock backend so the UI works before Gayatri's APIs are ready.
const wait = (ms = 400) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))
const nextId = (list) => (list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1)
const respond = async (fn) => {
  await wait()
  return clone(fn())
}

const db = {
  departments: [
    { id: 1, name: 'Fee Cell', description: 'Fee payments, scholarships and refunds', active: true },
    { id: 2, name: 'Exam Cell', description: 'Exam forms, admit cards and certificates', active: true },
    { id: 3, name: 'Stationery', description: 'Books, forms and college supplies', active: true },
    { id: 4, name: 'Canteen', description: 'Canteen queue management', active: true },
    { id: 5, name: 'Student Help Desk', description: 'General student support', active: true },
  ],
  services: [
    { id: 1, departmentId: 1, name: 'Fee Payment Issue', description: 'Problems with fee payment', avgDuration: 5, active: true },
    { id: 2, departmentId: 1, name: 'Scholarship Query', description: 'Scholarship status and documents', avgDuration: 8, active: true },
    { id: 3, departmentId: 1, name: 'Refund Query', description: 'Refund requests', avgDuration: 6, active: true },
    { id: 4, departmentId: 2, name: 'Admit Card', description: 'Admit card collection', avgDuration: 4, active: true },
    { id: 5, departmentId: 2, name: 'Result Query', description: 'Result related queries', avgDuration: 7, active: true },
    { id: 6, departmentId: 3, name: 'Stationery Counter', description: 'Books and supplies', avgDuration: 3, active: true },
    { id: 7, departmentId: 4, name: 'Canteen Counter', description: 'Canteen queue', avgDuration: 2, active: true },
    { id: 8, departmentId: 5, name: 'General Support', description: 'Administrative queries', avgDuration: 6, active: true },
  ],
  staff: [
    { id: 1, name: 'Rakesh Verma', email: 'rakesh.verma@college.edu', phone: '9876543210', departmentId: 1, serviceId: 1, active: true },
    { id: 2, name: 'Neha Gupta', email: 'neha.gupta@college.edu', phone: '9876501234', departmentId: 2, serviceId: 4, active: true },
    { id: 3, name: 'Imran Khan', email: 'imran.khan@college.edu', phone: '9811122233', departmentId: 5, serviceId: 8, active: false },
  ],
  students: [
    { id: 1, name: 'Aarav Sharma', email: 'aarav.sharma@college.edu', rollNo: 'CS2101', course: 'B.Tech CSE', active: true },
    { id: 2, name: 'Isha Singh', email: 'isha.singh@college.edu', rollNo: 'CS2115', course: 'B.Tech CSE', active: true },
    { id: 3, name: 'Rohan Mehta', email: 'rohan.mehta@college.edu', rollNo: 'EC2108', course: 'B.Tech ECE', active: true },
    { id: 4, name: 'Priya Nair', email: 'priya.nair@college.edu', rollNo: 'ME2042', course: 'B.Tech ME', active: false },
    { id: 5, name: 'Kabir Joshi', email: 'kabir.joshi@college.edu', rollNo: 'CS2230', course: 'BCA', active: true },
    { id: 6, name: 'Ananya Rao', email: 'ananya.rao@college.edu', rollNo: 'BB2011', course: 'BBA', active: true },
  ],
  timings: {},
  profile: { name: 'Admin User', email: 'admin@college.edu' },
  settings: { defaultAvgDuration: 5, cancellationWindowHours: 2, priorityEnabled: false, alertPeopleAhead: 3 },
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const defaultTimings = () =>
  DAYS.map((day, i) => ({ day, open: i < 6, start: '10:00', end: '16:00' }))

const deptName = (id) => db.departments.find((d) => d.id === id)?.name || '-'

// ---------- Overview ----------
export const getOverview = () =>
  respond(() => ({
    totals: {
      students: db.students.length,
      staff: db.staff.length,
      services: db.services.filter((s) => s.active).length,
      activeQueues: db.services.filter((s) => s.active).length - 2,
      waiting: 23,
    },
    recent: [
      { id: 1, text: 'Token F-105 completed at Fee Cell', time: '2 min ago' },
      { id: 2, text: 'Token E-212 marked no-show at Exam Cell', time: '9 min ago' },
      { id: 3, text: 'New student registered: Kabir Joshi', time: '25 min ago' },
      { id: 4, text: 'Service hours updated for Refund Query', time: '1 hr ago' },
    ],
  }))

// ---------- Students ----------
export const getStudents = ({ search = '', status = 'all' } = {}) =>
  respond(() => {
    const q = search.trim().toLowerCase()
    return db.students.filter(
      (s) =>
        (!q || [s.name, s.email, s.rollNo].some((v) => v.toLowerCase().includes(q))) &&
        (status === 'all' || (status === 'active') === s.active)
    )
  })
export const setStudentActive = (id, active) =>
  respond(() => {
    const s = db.students.find((x) => x.id === id)
    s.active = active
    return s
  })

// ---------- Departments ----------
export const getDepartments = () => respond(() => db.departments)
export const createDepartment = (data) =>
  respond(() => {
    if (db.departments.some((d) => d.name.toLowerCase() === data.name.toLowerCase()))
      throw new Error('A department with this name already exists')
    const d = { ...data, id: nextId(db.departments), active: true }
    db.departments.push(d)
    return d
  })
export const updateDepartment = (id, data) =>
  respond(() => {
    const d = db.departments.find((x) => x.id === id)
    Object.assign(d, data)
    return d
  })
export const setDepartmentActive = (id, active) => updateDepartment(id, { active })

// ---------- Services ----------
export const getServices = ({ departmentId } = {}) =>
  respond(() =>
    db.services
      .filter((s) => !departmentId || s.departmentId === Number(departmentId))
      .map((s) => ({ ...s, departmentName: deptName(s.departmentId) }))
  )
export const createService = (data) =>
  respond(() => {
    const s = { ...data, id: nextId(db.services), active: true }
    db.services.push(s)
    return s
  })
export const updateService = (id, data) =>
  respond(() => {
    const s = db.services.find((x) => x.id === id)
    Object.assign(s, data)
    return s
  })
export const setServiceActive = (id, active) => updateService(id, { active })

// ---------- Staff ----------
export const getStaff = () =>
  respond(() =>
    db.staff.map((s) => ({
      ...s,
      departmentName: deptName(s.departmentId),
      serviceName: db.services.find((x) => x.id === s.serviceId)?.name || '-',
    }))
  )
export const createStaff = (data) =>
  respond(() => {
    if (db.staff.some((s) => s.email.toLowerCase() === data.email.toLowerCase()))
      throw new Error('A staff member with this email already exists')
    const s = { ...data, id: nextId(db.staff), active: true }
    db.staff.push(s)
    return s
  })
export const updateStaff = (id, data) =>
  respond(() => {
    const s = db.staff.find((x) => x.id === id)
    Object.assign(s, data)
    return s
  })

// ---------- Timings ----------
export const getTimings = (serviceId) =>
  respond(() => {
    if (!db.timings[serviceId]) db.timings[serviceId] = defaultTimings()
    return db.timings[serviceId]
  })
export const saveTimings = (serviceId, rows) =>
  respond(() => {
    db.timings[serviceId] = rows
    return rows
  })

// ---------- Queue monitoring ----------
export const getQueueSnapshot = ({ departmentId, serviceId } = {}) =>
  respond(() =>
    db.services
      .filter((s) => (!departmentId || s.departmentId === Number(departmentId)) && (!serviceId || s.id === Number(serviceId)))
      .map((s) => {
        const waiting = s.active ? (s.id * 3) % 9 + 1 : 0
        return {
          serviceId: s.id,
          serviceName: s.name,
          departmentName: deptName(s.departmentId),
          nowServing: s.active ? `${deptName(s.departmentId)[0]}-${100 + s.id}` : '-',
          waiting,
          avgDuration: s.avgDuration,
          status: !s.active ? 'Closed' : waiting > 6 ? 'Busy' : 'Open',
        }
      })
  )

// ---------- Analytics ----------
export const getAnalytics = ({ departmentId, days = 7 } = {}) =>
  respond(() => {
    const factor = days / 7
    const perService = db.services
      .filter((s) => !departmentId || s.departmentId === Number(departmentId))
      .map((s) => {
        const total = Math.round((40 + s.id * 13) * factor)
        return {
          service: s.name,
          department: deptName(s.departmentId),
          total,
          completed: Math.round(total * 0.88),
          noShow: Math.round(total * 0.07),
          avgDuration: s.avgDuration + (s.id % 3),
        }
      })
    const base = [34, 41, 38, 52, 47, 29, 12]
    const daily = Array.from({ length: Math.min(days, 14) }, (_, i) => ({
      day: `Day ${i + 1}`,
      tokens: base[i % 7] + (i % 3) * 4,
    }))
    return { perService, daily }
  })

// ---------- Settings ----------
export const getAdminSettings = () => respond(() => ({ profile: db.profile, settings: db.settings }))
export const saveAdminSettings = ({ profile, settings }) =>
  respond(() => {
    db.profile = profile
    db.settings = settings
    return { profile, settings }
  })
