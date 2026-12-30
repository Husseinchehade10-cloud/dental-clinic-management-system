# Dental Clinic Management System

![React 19](https://img.shields.io/badge/React-19-087EA4?style=flat-square) ![Node.js](https://img.shields.io/badge/Node.js-35753B?style=flat-square) ![Express 4](https://img.shields.io/badge/Express-4-303846?style=flat-square) ![SQL Server](https://img.shields.io/badge/SQL_Server-B4232D?style=flat-square) ![Socket.IO 4](https://img.shields.io/badge/Socket.IO-4-303846?style=flat-square)

I built this web application for my Computer Science graduation project at Lebanese International University. Patients can book appointments and review their sessions and payments. Dentists can manage their schedules, record treatment for individual teeth and track clinic expenses.

[Screen gallery](#screenshots) · [Code walkthrough](#code-walkthrough) · [Local setup](#local-setup)

## Screenshots

Select a screen to open the full image.

| Doctor dashboard | Interactive dental chart |
| --- | --- |
| [![Doctor dashboard with appointment and colleague summaries](screenshots/Screenshot%202026-12-30%20110039.png)](screenshots/Screenshot%202026-12-30%20110039.png) | [![Tooth selection and treatment options](screenshots/Screenshot%202026-12-30%20110339.png)](screenshots/Screenshot%202026-12-30%20110339.png) |
| **Services and pricing** | **Clinic expenses and cash flow** |
| [![Dental procedures and service prices](screenshots/Screenshot%202026-12-30%20110126.png)](screenshots/Screenshot%202026-12-30%20110126.png) | [![Financial overview with expenses and cash flow](screenshots/Screenshot%202026-12-30%20110147.png)](screenshots/Screenshot%202026-12-30%20110147.png) |
| **Internal messaging** | **Portal sign-in** |
| [![Conversation in the clinic workspace](screenshots/Screenshot%202026-12-30%20110208.png)](screenshots/Screenshot%202026-12-30%20110208.png) | [![Dental clinic portal sign-in page](screenshots/Screenshot%202026-12-30%20110217.png)](screenshots/Screenshot%202026-12-30%20110217.png) |

## Code walkthrough

The project has two parts. The [React frontend](frontend/src) contains the clinic workspace and patient portal. The [Express backend](backend/src) handles API requests and connects to Microsoft SQL Server.

| Feature | Web interface | Server |
| --- | --- | --- |
| Appointments | Patients [choose an appointment](frontend/src/patient/pages/PatientBooking.jsx) and doctors manage their [calendar](frontend/src/pages/DoctorCalendar.jsx). | [Availability](backend/src/controllers/availability.controller.js) · [Bookings](backend/src/controllers/booking.controller.js) |
| Dental records | The [tooth chart](frontend/src/patient/components/PatientToothChart.jsx) displays dental information by tooth. | [Dental records](backend/src/controllers/dental.controller.js) · [Medical records](backend/src/controllers/medical.controller.js) |
| Patient follow-up | Patients can review their [sessions](frontend/src/patient/pages/PatientSessions.jsx), [lab information](frontend/src/patient/pages/PatientLab.jsx) and [payments](frontend/src/patient/pages/PatientPayments.jsx). | [Patient routes](backend/src/routes/patients.routes.js) |
| Messaging | The [chat screen](frontend/src/pages/DoctorChat.jsx) uses a [Socket.IO client](frontend/src/services/socket.js). | [Socket.IO setup](backend/src/config/socket.js) · [Chat controller](backend/src/controllers/chat.controller.js) |
| Clinic operations | Doctors manage [services](frontend/src/pages/DoctorServices.jsx) and [expenses](frontend/src/pages/DoctorExpenses.jsx). | [Services](backend/src/controllers/services.controller.js) · [Expenses](backend/src/controllers/expenses.controller.js) |

The [authentication middleware](backend/src/middleware/auth.middleware.js) supports role-based access. The backend uses bcrypt and JWT for authentication, Multer for uploads and Nodemailer for email.

## Local setup

You will need Node.js, npm and a SQL Server instance with the clinic schema already in place. The repository does not include a complete database setup script. Installing the npm packages alone will not create the tables.

### 1. Install dependencies

Open Windows Command Prompt in the repository root.

```bat
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure the application

If you are setting up a fresh copy, create your local environment file with this command.

```bat
if not exist backend\.env copy backend\.env.example backend\.env
```

Fill in the local values using the [environment template](backend/.env.example), [database configuration](backend/src/config/db.js) and [server entry point](backend/src/index.js). Check that the [API client](frontend/src/services/api.js) and [socket client](frontend/src/services/socket.js) point to your local server.

Use fictional records for demonstrations. Keep credentials, patient files and database backups out of version control.

### 3. Run the development servers

Start the API in one terminal at the repository root.

```bat
npm run dev --prefix backend
```

Start the web client in a second terminal at the same location.

```bat
npm run dev --prefix frontend
```

Open the local address printed by Vite.

## Author

**Hussein Chehadeh** · BSc in Computer Science, Lebanese International University · 2026  
[GitHub](https://github.com/Husseinchehade10-cloud) · [LinkedIn](https://www.linkedin.com/in/hussein-chehade-499996357)
