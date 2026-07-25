import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './stores/authStore';

// Pages
import LandingPage from './pages/LandingPage';
import SurveyPage from './pages/SurveyPage';
import AboutPage from './pages/AboutPage';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import UserGuide from './pages/UserGuide';
import FiturAnalitik from './pages/subpages/FiturAnalitik';
import FiturWhatsapp from './pages/subpages/FiturWhatsapp';
import FiturGamifikasi from './pages/subpages/FiturGamifikasi';
import FiturApi from './pages/subpages/FiturApi';
import TentangTerms from './pages/subpages/TentangTerms';
import TentangTanyaKami from './pages/subpages/TentangTanyaKami';
import VerifyExport from './pages/VerifyExport';

function PrivateRoute({ children, allowedRoles = [] }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" />;
  }
  
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/get-started" element={<Navigate to="/?openRegistration=1" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/panduan" element={<UserGuide />} />
        <Route path="/fitur/analitik" element={<FiturAnalitik />} />
        <Route path="/fitur/whatsapp" element={<FiturWhatsapp />} />
        <Route path="/fitur/gamifikasi" element={<FiturGamifikasi />} />
        <Route path="/fitur/api" element={<FiturApi />} />
        <Route path="/tentang/terms" element={<TentangTerms />} />
        <Route path="/tentang/tanya-kami" element={<TentangTanyaKami />} />
        <Route path="/verify/:exportId" element={<VerifyExport />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />

        {/* Admin Dashboard Route */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </PrivateRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
