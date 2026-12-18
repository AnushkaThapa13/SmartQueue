How to run: unzip, then run npm install and npm run dev. Open http://localhost:5173.
Demo mode: it runs on mock data. Set VITE_USE_MOCK=false in .env to use the real API. Create .env with:
VITE_USE_MOCK=true
VITE_WS_URL=ws://localhost:8080/ws
Student pages: /student, /student/services, /student/token, /student/appointments, /student/notifications, /student/history
Staff pages: /staff, /staff/queue, /staff/history, /staff/profile
Files you own that I changed or created temporarily: main.jsx, App.jsx, index.css, api/axiosInstance.js. Please replace them with yours.