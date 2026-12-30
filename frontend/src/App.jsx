import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DoctorDashboard from './pages/DoctorDashboard';
import DoctorSettings from './pages/DoctorSettings';
import DoctorSchedule from './pages/DoctorSchedule';
import DoctorPosts from './pages/DoctorPosts';
import DoctorExpenses from './pages/DoctorExpenses';
import DoctorServices from './pages/DoctorServices';
import DoctorPatients from './pages/DoctorPatients';
import DoctorCalendar from './pages/DoctorCalendar';
import DoctorChat    from './pages/DoctorChat';
import DoctorOffers  from './pages/DoctorOffers';
import PatientLayout from './patient/components/PatientLayout';
import { ThemeLangProvider } from './context/ThemeLangContext';
import { UserProvider, useUser } from './context/UserContext';

const ProtectedRoute = ({ element, allowedRoles }) => {
  const { role } = useUser();
  if (!role) return <Navigate to="/" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return element;
};

function App() {
  return (
    <UserProvider>
      <ThemeLangProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Login />} />

            {/* Doctor + Secretary shared pages */}
            <Route path="/doctor-dashboard" element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorDashboard />} />} />
            <Route path="/doctor-calendar"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorCalendar />} />} />
            <Route path="/doctor-patients"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorPatients />} />} />
            <Route path="/doctor-settings"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorSettings />} />} />

            {/* Doctor + Secretary shared pages */}
            <Route path="/doctor-schedule"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorSchedule />} />} />
            <Route path="/doctor-posts"     element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorPosts />} />} />
            <Route path="/doctor-expenses"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorExpenses />} />} />
            <Route path="/doctor-services"  element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorServices />} />} />

            <Route path="/doctor-chat"   element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorChat />} />} />
            <Route path="/doctor-offers" element={<ProtectedRoute allowedRoles={['Doctor', 'Secretary']} element={<DoctorOffers />} />} />

            {/* Secretary entry point → redirect to shared dashboard */}
            <Route path="/secretary-dashboard" element={<Navigate to="/doctor-dashboard" replace />} />


{/* Patient portal */}
<Route path="/patient-dashboard" element={<ProtectedRoute allowedRoles={['Patient']} element={<PatientLayout />} />} />
           
           
            {/* Patient portal */}
            <Route path="/patient-dashboard" element={<ProtectedRoute allowedRoles={['Patient']} element={<PatientLayout />} />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ThemeLangProvider>
    </UserProvider>
  );
}

export default App;
