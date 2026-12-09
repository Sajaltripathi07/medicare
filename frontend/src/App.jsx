import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import Dashboard from './pages/common/Dashboard.jsx';
import NotFound from './pages/common/NotFound.jsx';
import Doctors from './pages/patient/Doctors.jsx';
import DoctorProfile from './pages/patient/DoctorProfile.jsx';
import MyAppointments from './pages/patient/MyAppointments.jsx';
import Queue from './pages/doctor/Queue.jsx';
import Prescribe from './pages/doctor/Prescribe.jsx';
import Prescriptions from './pages/shared/Prescriptions.jsx';
import PrescriptionView from './pages/shared/PrescriptionView.jsx';
import Orders from './pages/shared/Orders.jsx';
import Medicines from './pages/patient/Medicines.jsx';
import Cart from './pages/patient/Cart.jsx';
import Inventory from './pages/shared/Inventory.jsx';
import Labs from './pages/shared/Labs.jsx';
import Profile from './pages/shared/Profile.jsx';
import Users from './pages/admin/Users.jsx';
import AdminAppointments from './pages/admin/Appointments.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route element={<ProtectedRoute roles={['PATIENT']} />}>
            <Route path="doctors" element={<Doctors />} />
            <Route path="doctors/:id" element={<DoctorProfile />} />
            <Route path="appointments" element={<MyAppointments />} />
            <Route path="medicines" element={<Medicines />} />
            <Route path="cart" element={<Cart />} />
          </Route>
          <Route element={<ProtectedRoute roles={['DOCTOR']} />}>
            <Route path="queue" element={<Queue />} />
            <Route path="prescribe/:appointmentId" element={<Prescribe />} />
            <Route path="prescriptions/:id/edit" element={<Prescribe />} />
          </Route>
          <Route path="profile" element={<Profile />} />
          <Route element={<ProtectedRoute roles={['PATIENT', 'DOCTOR', 'ADMIN']} />}><Route path="labs" element={<Labs />} /></Route>
          <Route element={<ProtectedRoute roles={['PHARMACIST', 'ADMIN']} />}><Route path="inventory" element={<Inventory />} /></Route>
          <Route element={<ProtectedRoute roles={['ADMIN']} />}><Route path="users" element={<Users />} /><Route path="all-appointments" element={<AdminAppointments />} /></Route>
          <Route path="prescriptions" element={<Prescriptions />} />
          <Route path="prescriptions/:id" element={<PrescriptionView />} />
          <Route element={<ProtectedRoute roles={['PATIENT', 'PHARMACIST', 'ADMIN']} />}>
            <Route path="orders" element={<Orders />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>);
}
