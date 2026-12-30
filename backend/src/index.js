const http = require('http');
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { initIO } = require('./config/socket');

const { init } = require('./config/init_services_db');

const authRoutes = require('./routes/auth.routes');
const settingsRoutes = require('./routes/settings.routes');
const doctorRoutes = require('./routes/doctor.routes');
const specialtiesRoutes = require('./routes/specialties.routes');
const secretaryRoutes = require('./routes/secretary.routes');
const availabilityRoutes = require('./routes/availability.routes');
const postsRoutes = require('./routes/posts.routes');
const expensesRoutes = require('./routes/expenses.routes');
const servicesRoutes = require('./routes/services.routes');
const patientsRoutes = require('./routes/patients.routes');
const medicalRoutes = require('./routes/medical.routes');
const bookingRoutes = require('./routes/booking.routes');
const dentalRoutes = require('./routes/dental.routes');
const chatRoutes   = require('./routes/chat.routes');
const offersRoutes = require('./routes/offers.routes');


const app = express();
const PORT = process.env.PORT || 3000;
const httpServer = http.createServer(app);
initIO(httpServer);

// Middleware
app.use(cors());
app.use(express.json());

// Serve static uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/auth', authRoutes);
app.use('/settings', settingsRoutes);
app.use('/doctor', doctorRoutes);
app.use('/specialties', specialtiesRoutes);
app.use('/secretaries', secretaryRoutes);
app.use('/availability', availabilityRoutes);
app.use('/posts', postsRoutes);
app.use('/expenses', expensesRoutes);
app.use('/services', servicesRoutes);
app.use('/patients', patientsRoutes);
app.use('/medical', medicalRoutes);
app.use('/bookings', bookingRoutes);
app.use('/dental', dentalRoutes);
app.use('/chat',   chatRoutes);
app.use('/offers', offersRoutes);


// Root endpoint for health check
app.get('/', (req, res) => {
  res.status(200).json({ message: 'DCMS Express API is running successfully' });
});

// Run DB Initialization
init().then(() => {

  httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server is running on http://0.0.0.0:${PORT}`);
});


  // app.listen(PORT, () => {
  //   console.log(`Backend server is running on http://localhost:${PORT}`);
  // });

}).catch(err => {
  console.error("DB Initializer failed, starting server anyway...", err);
  httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server is running on http://0.0.0.0:${PORT}`);
});


  // app.listen(PORT, () => {
  //   console.log(`Backend server is running on http://localhost:${PORT}`);
  // });


});
