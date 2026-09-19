import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Landing from './pages/public/Landing';
import EmergencyProfile from './pages/public/EmergencyProfile';
import AlertConfirm from './pages/public/AlertConfirm';
import AlertSent from './pages/public/AlertSent';
import Login from './pages/private/Login';
import Register from './pages/private/Register';
import Dashboard from './pages/private/Dashboard';
import MedicalProfilePage from './pages/private/MedicalProfile';
import Contacts from './pages/private/Contacts';
import Pets from './pages/private/Pets';
import PetDetail from './pages/private/PetDetail';
import Schedules from './pages/private/Schedules';
import QRView from './pages/private/QRView';
import AlertHistory from './pages/private/AlertHistory';
import AdminPatients from './pages/private/AdminPatients';
import AdminAlerts from './pages/private/AdminAlerts';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/e/:qrHash" element={<EmergencyProfile />} />
        <Route path="/e/:qrHash/confirm" element={<AlertConfirm />} />
        <Route path="/e/:qrHash/sent" element={<AlertSent />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/medical-profile" element={<MedicalProfilePage />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/pets" element={<Pets />} />
            <Route path="/pets/:petId" element={<PetDetail />} />
            <Route path="/schedules" element={<Schedules />} />
            <Route path="/qr" element={<QRView />} />
            <Route path="/alerts" element={<AlertHistory />} />
            <Route path="/admin/patients" element={<AdminPatients />} />
            <Route path="/admin/alerts" element={<AdminAlerts />} />
          </Route>
        </Route>

        <Route path="/" element={<Landing />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
