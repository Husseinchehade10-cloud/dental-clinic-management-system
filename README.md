# Dental Clinic Management System

![React 19](https://img.shields.io/badge/React-19-087EA4?style=flat-square) ![Express 4](https://img.shields.io/badge/Express-4-303846?style=flat-square) ![SQL Server](https://img.shields.io/badge/SQL_Server-B4232D?style=flat-square) ![Socket.IO 4](https://img.shields.io/badge/Socket.IO-4-303846?style=flat-square)

I built this application for my Computer Science graduation project at Lebanese International University. It connects two sides of a dental visit. Patients can book appointments and review treatment sessions and payments. Dentists can manage availability, follow a patient's dental history and keep track of clinic expenses.

**[Doctor dashboard](frontend/src/pages/DoctorDashboard.jsx)** · **[Patient booking](frontend/src/patient/pages/PatientBooking.jsx)** · **[API routes](backend/src/routes)** · **[Local setup](#local-setup)**

<!-- gallery:start -->

## Screenshots

Select an image to open it at full size.

<table>
<tr>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20104849.png"><img src="screenshots/Screenshot%202026-12-30%20104849.png" alt="Screen 1" width="100%"></a><br><b>Screen 1</b></td>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20104859.png"><img src="screenshots/Screenshot%202026-12-30%20104859.png" alt="Screen 2" width="100%"></a><br><b>Screen 2</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110039.png"><img src="screenshots/Screenshot%202026-12-30%20110039.png" alt="Screen 3" width="100%"></a><br><b>Screen 3</b></td>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110115.png"><img src="screenshots/Screenshot%202026-12-30%20110115.png" alt="Screen 4" width="100%"></a><br><b>Screen 4</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110126.png"><img src="screenshots/Screenshot%202026-12-30%20110126.png" alt="Screen 5" width="100%"></a><br><b>Screen 5</b></td>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110147.png"><img src="screenshots/Screenshot%202026-12-30%20110147.png" alt="Screen 6" width="100%"></a><br><b>Screen 6</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110155.png"><img src="screenshots/Screenshot%202026-12-30%20110155.png" alt="Screen 7" width="100%"></a><br><b>Screen 7</b></td>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110208.png"><img src="screenshots/Screenshot%202026-12-30%20110208.png" alt="Screen 8" width="100%"></a><br><b>Screen 8</b></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110217.png"><img src="screenshots/Screenshot%202026-12-30%20110217.png" alt="Screen 9" width="100%"></a><br><b>Screen 9</b></td>
<td width="50%" valign="top"><a href="screenshots/Screenshot%202026-12-30%20110339.png"><img src="screenshots/Screenshot%202026-12-30%20110339.png" alt="Screen 10" width="100%"></a><br><b>Screen 10</b></td>
</tr>
</table>

<!-- gallery:end -->

## From booking to follow-up

| Stage | Patient portal | Clinic workspace |
| --- | --- | --- |
| Before the visit | Browse services and book an appointment. | Set availability and organize the calendar. |
| During treatment | View dental information on a tooth chart. | Manage patient records and treatment details. |
| After the visit | Review sessions, lab information and payments. | Follow patient history and track expenses. |

The clinic workspace also includes chat, service offers, posts and secretary management.

## Inside the code

| Layer | Implementation |
| --- | --- |
| Web interface | React 19, Vite and React Router 7. The [clinic pages](frontend/src/pages) and [patient portal](frontend/src/patient) share a frontend. |
| API | Node.js and Express 4. [Routes](backend/src/routes) group requests by feature, with separate [controllers](backend/src/controllers) for booking, dental records and other operations. |
| Data | Microsoft SQL Server with the `mssql` and `msnodesqlv8` packages. |
| Authentication | JWT, bcrypt and [authentication middleware](backend/src/middleware/auth.middleware.js). |
| Communication | Socket.IO for real-time messaging, Nodemailer for email and Multer for file uploads. |

### Explore a feature

- **Appointment booking** — [Booking screen](frontend/src/patient/pages/PatientBooking.jsx) · [Availability](backend/src/controllers/availability.controller.js) · [Booking controller](backend/src/controllers/booking.controller.js)
- **Dental chart** — [Tooth chart](frontend/src/patient/components/PatientToothChart.jsx) · [Dental utilities](frontend/src/utils/dentalUtils.jsx) · [Dental controller](backend/src/controllers/dental.controller.js)
- **Chat** — [Doctor chat](frontend/src/pages/DoctorChat.jsx) · [Socket client](frontend/src/services/socket.js) · [Server configuration](backend/src/config/socket.js)

## Local setup

Use Node.js with npm and a SQL Server instance configured for the application. These instructions assume you already have a compatible database schema and local settings. Installing the packages alone will not create the clinic tables.

### 1. Install dependencies

Run these commands from the repository root in Windows Command Prompt.

```bat
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure local services

- Review the [database configuration](backend/src/config/db.js) and [server entry point](backend/src/index.js). Supply the required local settings in `backend/.env`.
- Check the [API client](frontend/src/services/api.js) and [socket client](frontend/src/services/socket.js) against your local server address.
- Use test accounts and fictional patient records. Keep credentials, uploaded files and database backups out of version control.

### 3. Start the application

<!-- start:start -->

Open two terminals at the repository root.

**Terminal 1 — API**

```bat
npm run dev --prefix backend
```

**Terminal 2 — Web client**

```bat
npm run dev --prefix frontend
```

Open the local address printed by Vite.

<!-- start:end -->

## Author

**Hussein Chehadeh** · BSc in Computer Science, Lebanese International University · 2026  
[GitHub](https://github.com/Husseinchehade10-cloud) · [LinkedIn](https://www.linkedin.com/in/hussein-chehade-499996357)
